from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


CookieConsentEventName = Literal[
    "cookie_consent.banner_shown",
    "cookie_consent.preferences_opened",
    "cookie_consent.accepted_all",
    "cookie_consent.rejected_all",
    "cookie_consent.preferences_saved",
    "cookie_consent.push_permission_changed",
    "cookie_consent.policy_viewed",
    "cookie_consent.push_preference_changed",
]

CookieConsentEventType = Literal[
    "click",
    "feature_use",
    "view",
]


class CookieConsentEventIn(BaseModel):
    """Incoming Cookie Consent event: the record of a visitor's choice."""

    model_config = ConfigDict(
        populate_by_name=True,
        extra="forbid",
    )

    visitor_id: UUID = Field(alias="visitorId")
    session_id: UUID | None = Field(default=None, alias="sessionId")

    event_name: CookieConsentEventName = Field(alias="eventName")
    event_type: CookieConsentEventType = Field(alias="eventType")

    source_route: str = Field(
        alias="sourceRoute",
        min_length=1,
        max_length=2048,
    )
    destination_route: str | None = Field(
        default=None,
        alias="destinationRoute",
        max_length=2048,
    )

    timestamp: datetime | None = None
    metadata: dict = Field(default_factory=dict)

    # Accepted for compatibility, but not trusted for persistence.
    feature: str | None = None
    journey: str | None = None