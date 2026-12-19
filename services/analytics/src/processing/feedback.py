from datetime import datetime, timezone

from fastapi import HTTPException

from src.events.feedback import FeedbackEventIn


# Every accepted event name and the one event type it may be sent with.
# The frontend's eventTypeByName in main.tsx must use the same types.
EXPECTED_EVENT_TYPES = {
    "feedback.opened": "click",
    "feedback.type_selected": "click",
    "feedback.started": "feature_use",
    "feedback.validation_failed": "feature_use",
    "feedback.submitted": "feature_use",
    "feedback.submission_failed": "feature_use",
    "feedback.confirmation_viewed": "view",
    "feedback.closed": "click",
}

# Only these metadata keys are kept. Names, emails and comment text are never
# accepted: only their length is.
ALLOWED_METADATA_FIELDS = {
    "type",
    "category",
    "rating",
    "npsScore",
    "commentLength",
    "fields",
    "reason",
    "lastStep",
    "source_route",
    "destination_route",
}

# Must match FEEDBACK_TYPES and FEEDBACK_CATEGORIES in the database schema.
FEEDBACK_TYPES = {"nps", "rating", "issue", "suggestion", "complaint"}
FEEDBACK_CATEGORIES = {"business", "platforms", "partners"}

# Form fields a validation_failed event may name.
FORM_FIELDS = (
    "type",
    "name",
    "email",
    "category",
    "rating",
    "npsScore",
    "comments",
)

# Why a submission_failed event may say sending failed.
FAILURE_REASONS = {
    "not_configured",
    "no_visitor",
    "visitor_not_found",
    "network",
    "timeout",
    "rejected",
    "unknown",
}

# Steps of the feedback form a visitor can leave from. Adjust these to match
# the screens of your feedback form.
FEEDBACK_STEPS = {"type", "details", "feedback", "confirmation"}

MAX_COMMENT_LENGTH = 5000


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


def _validate_integer(
    sanitized: dict,
    field: str,
    minimum: int,
    maximum: int,
) -> None:
    value = sanitized.get(field)

    if value is None:
        return

    if (
        not isinstance(value, int)
        or isinstance(value, bool)
        or not minimum <= value <= maximum
    ):
        raise HTTPException(
            status_code=422,
            detail=f"Invalid Feedback metadata field: {field}.",
        )


def _validate_choice(
    sanitized: dict,
    field: str,
    allowed: set[str],
    label: str,
) -> None:
    value = sanitized.get(field)

    if value is not None and value not in allowed:
        raise HTTPException(
            status_code=422,
            detail=f"Unsupported Feedback {label}.",
        )


def _sanitize_metadata(metadata: dict) -> dict:
    """Keep only approved, non-personal Feedback metadata."""

    sanitized = {
        key: value
        for key, value in metadata.items()
        if key in ALLOWED_METADATA_FIELDS
    }

    _validate_choice(sanitized, "type", FEEDBACK_TYPES, "type")
    _validate_choice(sanitized, "category", FEEDBACK_CATEGORIES, "category")
    _validate_choice(sanitized, "reason", FAILURE_REASONS, "failure reason")
    _validate_choice(sanitized, "lastStep", FEEDBACK_STEPS, "step")

    _validate_integer(sanitized, "rating", 1, 5)
    _validate_integer(sanitized, "npsScore", 0, 10)
    _validate_integer(sanitized, "commentLength", 0, MAX_COMMENT_LENGTH)

    if "rating" in sanitized and "npsScore" in sanitized:
        raise HTTPException(
            status_code=422,
            detail="A feedback event cannot carry both a rating and an NPS score.",
        )

    fields = sanitized.get("fields")

    if fields is not None:
        if not isinstance(fields, list) or any(
            field not in FORM_FIELDS for field in fields
        ):
            raise HTTPException(
                status_code=422,
                detail="Unsupported Feedback form field.",
            )

        # Keep each field once, in the order it was reported.
        sanitized["fields"] = list(dict.fromkeys(fields))

    return sanitized


def process_feedback_event(event: FeedbackEventIn) -> dict:
    """Validate and normalize Feedback analytics events."""

    expected_type = EXPECTED_EVENT_TYPES.get(event.event_name)

    if expected_type is None or event.event_type != expected_type:
        raise HTTPException(
            status_code=422,
            detail=(
                "Unsupported Feedback event name "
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

    metadata = _sanitize_metadata(event.metadata)
    metadata["source_route"] = source_route
    metadata["destination_route"] = destination_route

    return {
        "visitor_id": event.visitor_id,
        "session_id": event.session_id,
        "event_name": event.event_name,
        "event_type": event.event_type,
        "feature": "feedback",
        "journey": "feedback",
        "timestamp": timestamp,
        "metadata": metadata,
    }