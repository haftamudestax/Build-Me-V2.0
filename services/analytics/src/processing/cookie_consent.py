import re
from datetime import datetime, timezone

from fastapi import HTTPException

from src.events.cookie_consent import CookieConsentEventIn


# Every accepted event name and the one event type it may be sent with.
# The frontend's eventTypeByName in main.tsx must use the same types.
EXPECTED_EVENT_TYPES = {
    "cookie_consent.banner_shown": "view",
    "cookie_consent.preferences_opened": "click",
    "cookie_consent.accepted_all": "click",
    "cookie_consent.rejected_all": "click",
    "cookie_consent.preferences_saved": "click",
    "cookie_consent.push_permission_changed": "feature_use",
    "cookie_consent.policy_viewed": "view",
    "cookie_consent.push_preference_changed": "feature_use",
}

# Only these metadata keys are kept. Nothing personal is ever accepted: these
# are choices and labels, never a name or an email.
ALLOWED_METADATA_FIELDS = {
    "source",
    "analytics",
    "push",
    "enabled",
    "pushPermission",
    "policyVersion",
    "reason",
    "source_route",
    "destination_route",
}

SOURCES = {
    "banner",
    "preferences",
    "footer",
    "policy_page",
    "floating_button",
    "push_settings",
}

PUSH_PERMISSIONS = {"default", "granted", "denied", "unsupported"}
BANNER_REASONS = {"first_visit", "expired", "policy_updated"}
POLICY_VERSION_PATTERN = re.compile(r"^\d{1,3}\.\d{1,3}$")


def _validate_route(route: str | None, field_name: str) -> str | None:
    if route is None:
        return None

    normalized = route.strip()

    if not normalized or not normalized.startswith("/"):
        raise HTTPException(
            status_code=422,
            detail=f"{field_name} must be a valid application path.",
        )

    if normalized.startswith("//"):
        raise HTTPException(
            status_code=422,
            detail=f"{field_name} must be a local application path.",
        )

    return normalized


def _validate_choice(sanitized: dict, field: str, allowed: set[str]) -> None:
    value = sanitized.get(field)

    if value is not None and value not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported Cookie Consent {field}.",
        )


def _validate_boolean(sanitized: dict, field: str) -> None:
    value = sanitized.get(field)

    if value is not None and not isinstance(value, bool):
        raise HTTPException(
            status_code=422,
            detail=f"Invalid Cookie Consent metadata field: {field}.",
        )


def _sanitize_metadata(metadata: dict, event_name: str) -> dict:
    """Keep only approved, non-personal Cookie Consent metadata."""

    sanitized = {
        key: value
        for key, value in metadata.items()
        if key in ALLOWED_METADATA_FIELDS
    }

    _validate_choice(sanitized, "source", SOURCES)
    _validate_choice(sanitized, "pushPermission", PUSH_PERMISSIONS)
    _validate_choice(sanitized, "reason", BANNER_REASONS)
    _validate_boolean(sanitized, "analytics")
    _validate_boolean(sanitized, "push")

    version = sanitized.get("policyVersion")

    if version is not None and (
        not isinstance(version, str) or not POLICY_VERSION_PATTERN.match(version)
    ):
        raise HTTPException(
            status_code=422,
            detail="Invalid Cookie Consent metadata field: policyVersion.",
        )

    # The event name and the choices it carries must agree.
    if event_name == "cookie_consent.accepted_all" and (
        sanitized.get("analytics") is False or sanitized.get("push") is False
    ):
        raise HTTPException(
            status_code=422,
            detail="An accept-all decision cannot switch a category off.",
        )

    if event_name == "cookie_consent.rejected_all" and (
        sanitized.get("analytics") is True or sanitized.get("push") is True
    ):
        raise HTTPException(
            status_code=422,
            detail="A reject-all decision cannot switch a category on.",
        )
        _validate_boolean(sanitized, "enabled")

    if event_name == "cookie_consent.push_preference_changed":
        if not isinstance(sanitized.get("enabled"), bool):
            raise HTTPException(
                status_code=422,
                detail="A push preference event must say whether notifications are enabled.",
            )

        # Notifications can only be on when the browser allows them.
        if sanitized["enabled"] and sanitized.get("pushPermission") not in (
            None,
            "granted",
        ):
            raise HTTPException(
                status_code=422,
                detail="Notifications cannot be enabled when the browser does not allow them.",
            )

    return sanitized


def process_cookie_consent_event(event: CookieConsentEventIn) -> dict:
    """Validate and normalize Cookie Consent analytics events."""

    expected_type = EXPECTED_EVENT_TYPES.get(event.event_name)

    if expected_type is None or event.event_type != expected_type:
        raise HTTPException(
            status_code=422,
            detail=(
                "Unsupported Cookie Consent event name "
                "and event type combination."
            ),
        )

    source_route = _validate_route(event.source_route, "sourceRoute")
    destination_route = _validate_route(
        event.destination_route,
        "destinationRoute",
    )

    timestamp = event.timestamp or datetime.now(timezone.utc)

    if timestamp.utcoffset() is None:
        raise HTTPException(
            status_code=422,
            detail="timestamp must include a timezone.",
        )

    timestamp = timestamp.astimezone(timezone.utc)

    metadata = _sanitize_metadata(event.metadata, event.event_name)
    metadata["source_route"] = source_route
    metadata["destination_route"] = destination_route

    return {
        "visitor_id": event.visitor_id,
        "session_id": event.session_id,
        "event_name": event.event_name,
        "event_type": event.event_type,
        "feature": "cookie_consent",
        "journey": "cookie_consent",
        "timestamp": timestamp,
        "metadata": metadata,
    }