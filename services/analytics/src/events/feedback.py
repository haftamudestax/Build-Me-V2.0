from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


FeedbackEventName = Literal[
    "feedback.opened",
    "feedback.type_selected",
    "feedback.started",
    "feedback.validation_failed",
    "feedback.submitted",
    "feedback.submission_failed",
    "feedback.confirmation_viewed",
    "feedback.closed",
]

FeedbackEventType = Literal[
    "click",
    "feature_use",
    "view",
]


class FeedbackEventIn(BaseModel):
    """Incoming Feedback analytics event."""

    model_config = ConfigDict(
        populate_by_name=True,
        extra="forbid",
    )

    visitor_id: UUID = Field(alias="visitorId")
    session_id: UUID | None = Field(default=None, alias="sessionId")

    event_name: FeedbackEventName = Field(alias="eventName")
    event_type: FeedbackEventType = Field(alias="eventType")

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