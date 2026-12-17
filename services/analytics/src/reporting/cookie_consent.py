from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder

from database import get_connection
from src.processing.cookie_consent import EXPECTED_EVENT_TYPES
from src.reporting.cookie_consent_metrics import build_choices, build_kpis
from src.tracking.navbar import require_admin


router = APIRouter(
    prefix="/api/analytics/cookie-consent",
    tags=["Cookie Consent Analytics"],
)

# One source of truth: every event the service accepts can be filtered on.
SUPPORTED_EVENT_NAMES = set(EXPECTED_EVENT_TYPES)

DECISION_EVENTS = (
    "cookie_consent.accepted_all",
    "cookie_consent.rejected_all",
    "cookie_consent.preferences_saved",
)


def _period(days: int) -> tuple[datetime, datetime]:
    end_time = datetime.now(timezone.utc)

    return end_time - timedelta(days=days), end_time


async def _count_by_metadata(
    connection,
    event_name: str,
    key: str,
    start_time: datetime,
    end_time: datetime,
) -> dict[str, int]:
    """Count one event, grouped by a value in its metadata."""

    rows = await connection.fetch(
        """
        SELECT
            metadata->>$1::text AS value,
            COUNT(*)::int AS events
        FROM events
        WHERE journey = 'cookie_consent'
          AND event_name = $2
          AND timestamp >= $3
          AND timestamp < $4
        GROUP BY 1
        """,
        key,
        event_name,
        start_time,
        end_time,
    )

    return {row["value"]: row["events"] for row in rows if row["value"]}


@router.get("/summary")
async def get_cookie_consent_summary(
    _: Annotated[None, Depends(require_admin)],
    days: int = Query(default=30, ge=1, le=365),
):
    """How visitors answered the cookie banner."""

    start_time, end_time = _period(days)

    try:
        async with get_connection() as connection:
            # Each visitor counts once, by their latest cookie decision in the
            # period. Notifications are a separate choice, counted below.
            decisions = await connection.fetchrow(
                """
                WITH latest AS (
                    SELECT DISTINCT ON (visitor_id)
                        visitor_id,
                        event_name,
                        metadata::jsonb AS meta
                    FROM events
                    WHERE journey = 'cookie_consent'
                      AND event_name = ANY($3::text[])
                      AND timestamp >= $1
                      AND timestamp < $2
                    ORDER BY visitor_id, timestamp DESC
                )
                SELECT
                    COUNT(*)::int AS decided,
                    COUNT(*) FILTER (
                        WHERE event_name = 'cookie_consent.accepted_all'
                    )::int AS accepted_all,
                    COUNT(*) FILTER (
                        WHERE event_name = 'cookie_consent.rejected_all'
                    )::int AS rejected_all,
                    COUNT(*) FILTER (
                        WHERE event_name = 'cookie_consent.preferences_saved'
                    )::int AS custom,
                    COUNT(*) FILTER (
                        WHERE meta->>'analytics' = 'true'
                    )::int AS analytics_opt_in
                FROM latest
                """,
                start_time,
                end_time,
                list(DECISION_EVENTS),
            )

            # Each visitor counts once, by their latest notification
            # preference in the period.
            push = await connection.fetchrow(
                """
                WITH latest AS (
                    SELECT DISTINCT ON (visitor_id)
                        visitor_id,
                        metadata::jsonb AS meta
                    FROM events
                    WHERE journey = 'cookie_consent'
                      AND event_name = 'cookie_consent.push_preference_changed'
                      AND timestamp >= $1
                      AND timestamp < $2
                    ORDER BY visitor_id, timestamp DESC
                )
                SELECT
                    COUNT(*)::int AS push_responded,
                    COUNT(*) FILTER (
                        WHERE meta->>'enabled' = 'true'
                    )::int AS push_opt_in
                FROM latest
                """,
                start_time,
                end_time,
            )

            activity = await connection.fetchrow(
                """
                SELECT
                    COUNT(*)::int AS total_events,
                    COUNT(*) FILTER (
                        WHERE event_name = 'cookie_consent.banner_shown'
                    )::int AS banner_views,
                    COUNT(DISTINCT visitor_id) FILTER (
                        WHERE event_name = 'cookie_consent.banner_shown'
                    )::int AS banner_viewers,
                    COUNT(*) FILTER (
                        WHERE event_name = 'cookie_consent.preferences_opened'
                    )::int AS preferences_opened,
                    COUNT(*) FILTER (
                        WHERE event_name = 'cookie_consent.policy_viewed'
                    )::int AS policy_views
                FROM events
                WHERE journey = 'cookie_consent'
                  AND timestamp >= $1
                  AND timestamp < $2
                """,
                start_time,
                end_time,
            )

        totals = {**dict(decisions), **dict(push), **dict(activity)}

        return {
            "feature": "cookie_consent",
            "journey": "cookie_consent",
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "totals": totals,
            "choices": build_choices(totals),
            "kpis": build_kpis(totals),
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Cookie consent reporting is unavailable.",
        ) from exc


@router.get("/breakdown")
async def get_cookie_consent_breakdown(
    _: Annotated[None, Depends(require_admin)],
    days: int = Query(default=30, ge=1, le=365),
):
    """Why the banner showed, where preferences were opened, push permissions,
    policy versions and a daily trend.

    Reads values from the event metadata, so it needs the metadata column to be
    json or jsonb.
    """

    start_time, end_time = _period(days)

    try:
        async with get_connection() as connection:
            banner_reasons = await _count_by_metadata(
                connection,
                "cookie_consent.banner_shown",
                "reason",
                start_time,
                end_time,
            )
            opened_from = await _count_by_metadata(
                connection,
                "cookie_consent.preferences_opened",
                "source",
                start_time,
                end_time,
            )
            push_permissions = await _count_by_metadata(
                connection,
                "cookie_consent.push_permission_changed",
                "pushPermission",
                start_time,
                end_time,
            )

            version_rows = await connection.fetch(
                """
                SELECT
                    metadata->>'policyVersion' AS version,
                    COUNT(*)::int AS decisions
                FROM events
                WHERE journey = 'cookie_consent'
                  AND event_name = ANY($3::text[])
                  AND timestamp >= $1
                  AND timestamp < $2
                GROUP BY 1
                ORDER BY 1 DESC
                """,
                start_time,
                end_time,
                list(DECISION_EVENTS),
            )

            daily_rows = await connection.fetch(
                """
                SELECT
                    (timestamp AT TIME ZONE 'UTC')::date AS day,
                    COUNT(*) FILTER (
                        WHERE event_name = 'cookie_consent.banner_shown'
                    )::int AS banner_views,
                    COUNT(*) FILTER (
                        WHERE event_name = ANY($3::text[])
                    )::int AS decisions
                FROM events
                WHERE journey = 'cookie_consent'
                  AND timestamp >= $1
                  AND timestamp < $2
                GROUP BY 1
                ORDER BY 1
                """,
                start_time,
                end_time,
                list(DECISION_EVENTS),
            )

        return {
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "banner_reasons": banner_reasons,
            "preferences_opened_from": opened_from,
            "push_permissions": push_permissions,
            "policy_versions": {
                row["version"]: row["decisions"]
                for row in version_rows
                if row["version"]
            },
            "daily": [
                {
                    "day": row["day"].isoformat(),
                    "banner_views": row["banner_views"],
                    "decisions": row["decisions"],
                }
                for row in daily_rows
            ],
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Cookie consent reporting is unavailable.",
        ) from exc


@router.get("/events")
async def list_cookie_consent_events(
    _: Annotated[None, Depends(require_admin)],
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    event_name: str | None = Query(default=None, max_length=100),
):
    """List Cookie Consent events."""

    if event_name is not None and event_name not in SUPPORTED_EVENT_NAMES:
        raise HTTPException(
            status_code=422,
            detail="Unsupported Cookie Consent event name.",
        )

    conditions = ["journey = $1"]
    params: list = ["cookie_consent"]

    if event_name:
        params.append(event_name)
        conditions.append(f"event_name = ${len(params)}")

    where_clause = " AND ".join(conditions)

    try:
        async with get_connection() as connection:
            total = await connection.fetchval(
                f"SELECT COUNT(*) FROM events WHERE {where_clause}",
                *params,
            )

            rows = await connection.fetch(
                f"""
                SELECT
                    id,
                    visitor_id,
                    session_id,
                    event_name,
                    event_type,
                    feature,
                    journey,
                    timestamp,
                    metadata
                FROM events
                WHERE {where_clause}
                ORDER BY timestamp DESC
                LIMIT ${len(params) + 1}
                OFFSET ${len(params) + 2}
                """,
                *params,
                limit,
                offset,
            )

        return {
            "items": [jsonable_encoder(dict(row)) for row in rows],
            "limit": limit,
            "offset": offset,
            "total": total,
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve Cookie Consent events.",
        ) from exc