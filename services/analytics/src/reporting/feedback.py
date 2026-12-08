from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.encoders import jsonable_encoder

from database import get_connection
from src.processing.feedback import EXPECTED_EVENT_TYPES
from src.reporting.feedback_metrics import (
    build_engagement_funnel,
    build_engagement_kpis,
    build_kpis,
)
from src.tracking.navbar import require_admin


router = APIRouter(
    prefix="/api/analytics/feedback",
    tags=["Feedback Analytics"],
)

# One source of truth: every event the service accepts can be filtered on.
SUPPORTED_EVENT_NAMES = set(EXPECTED_EVENT_TYPES)

RATING_VALUES = (1, 2, 3, 4, 5)


def _period(days: int) -> tuple[datetime, datetime]:
    end_time = datetime.now(timezone.utc)

    return end_time - timedelta(days=days), end_time


# ---------------------------------------------------------------------------
# Submitted feedback: what customers said (reads the feedback table)
# ---------------------------------------------------------------------------


@router.get("/summary")
async def get_feedback_summary(
    _: Annotated[None, Depends(require_admin)],
    days: int = Query(default=30, ge=1, le=365),
):
    """Return Net Promoter Score, ratings and workload for customer feedback."""

    start_time, end_time = _period(days)

    try:
        async with get_connection() as connection:
            row = await connection.fetchrow(
                """
                SELECT
                    COUNT(*)::int AS total_feedback,
                    COUNT(DISTINCT visitor_id)::int AS unique_visitors,

                    COUNT(*) FILTER (WHERE type = 'nps')::int AS nps_responses,
                    COUNT(*) FILTER (WHERE type = 'rating')::int AS rating_responses,
                    COUNT(*) FILTER (WHERE type = 'issue')::int AS issues,
                    COUNT(*) FILTER (WHERE type = 'suggestion')::int AS suggestions,
                    COUNT(*) FILTER (WHERE type = 'complaint')::int AS complaints,

                    COUNT(*) FILTER (
                        WHERE type = 'nps' AND nps_score >= 9
                    )::int AS promoters,
                    COUNT(*) FILTER (
                        WHERE type = 'nps' AND nps_score BETWEEN 7 AND 8
                    )::int AS passives,
                    COUNT(*) FILTER (
                        WHERE type = 'nps' AND nps_score <= 6
                    )::int AS detractors,

                    ROUND(
                        AVG(rating) FILTER (WHERE type = 'rating'),
                        2
                    )::float8 AS average_rating,

                    COUNT(*) FILTER (WHERE status = 'submitted')::int AS submitted,
                    COUNT(*) FILTER (WHERE status = 'reviewed')::int AS reviewed,
                    COUNT(*) FILTER (WHERE status = 'approved')::int AS approved,
                    COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected,
                    COUNT(*) FILTER (WHERE status = 'resolved')::int AS resolved
                FROM feedback
                WHERE created_at >= $1
                  AND created_at < $2
                """,
                start_time,
                end_time,
            )

        totals = dict(row)

        return {
            "feature": "feedback",
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "totals": totals,
            "kpis": build_kpis(totals),
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Feedback analytics reporting is unavailable.",
        ) from exc


@router.get("/breakdown")
async def get_feedback_breakdown(
    _: Annotated[None, Depends(require_admin)],
    days: int = Query(default=30, ge=1, le=365),
):
    """Return feedback by category, the 1-5 rating spread and a daily trend."""

    start_time, end_time = _period(days)

    try:
        async with get_connection() as connection:
            category_rows = await connection.fetch(
                """
                SELECT
                    COALESCE(category, 'uncategorised') AS category,
                    COUNT(*)::int AS total
                FROM feedback
                WHERE created_at >= $1 AND created_at < $2
                GROUP BY 1
                """,
                start_time,
                end_time,
            )

            rating_rows = await connection.fetch(
                """
                SELECT rating, COUNT(*)::int AS total
                FROM feedback
                WHERE type = 'rating'
                  AND rating IS NOT NULL
                  AND created_at >= $1 AND created_at < $2
                GROUP BY rating
                """,
                start_time,
                end_time,
            )

            daily_rows = await connection.fetch(
                """
                SELECT
                    (created_at AT TIME ZONE 'UTC')::date AS day,
                    COUNT(*)::int AS total
                FROM feedback
                WHERE created_at >= $1 AND created_at < $2
                GROUP BY 1
                ORDER BY 1
                """,
                start_time,
                end_time,
            )

        by_rating = {row["rating"]: row["total"] for row in rating_rows}

        return {
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "by_category": {row["category"]: row["total"] for row in category_rows},
            # Every star from 1 to 5, including the ones nobody chose.
            "rating_distribution": {
                str(value): by_rating.get(value, 0) for value in RATING_VALUES
            },
            "daily": [
                {"day": row["day"].isoformat(), "total": row["total"]}
                for row in daily_rows
            ],
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Feedback analytics reporting is unavailable.",
        ) from exc


# ---------------------------------------------------------------------------
# Engagement: how visitors use the feedback form (reads website events)
# ---------------------------------------------------------------------------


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
        WHERE journey = 'feedback'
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


@router.get("/engagement/summary")
async def get_feedback_engagement_summary(
    _: Annotated[None, Depends(require_admin)],
    days: int = Query(default=30, ge=1, le=365),
):
    """Return the funnel and rates for the feedback form."""

    start_time, end_time = _period(days)

    try:
        async with get_connection() as connection:
            row = await connection.fetchrow(
                """
                SELECT
                    COUNT(*)::int AS total_events,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.opened'
                    )::int AS opens,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.type_selected'
                    )::int AS type_selections,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.started'
                    )::int AS starts,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.validation_failed'
                    )::int AS validation_failures,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.submitted'
                    )::int AS submissions,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.submission_failed'
                    )::int AS submission_failures,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.confirmation_viewed'
                    )::int AS confirmation_views,

                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.closed'
                    )::int AS closes,

                    COUNT(DISTINCT visitor_id) FILTER (
                        WHERE event_name = 'feedback.opened'
                    )::int AS unique_openers,

                    COUNT(DISTINCT visitor_id) FILTER (
                        WHERE event_name = 'feedback.started'
                    )::int AS unique_starters,

                    COUNT(DISTINCT visitor_id) FILTER (
                        WHERE event_name = 'feedback.submitted'
                    )::int AS unique_submitters,

                    COUNT(DISTINCT visitor_id) FILTER (
                        WHERE event_name = 'feedback.confirmation_viewed'
                    )::int AS unique_confirmers

                FROM events
                WHERE journey = 'feedback'
                  AND timestamp >= $1
                  AND timestamp < $2
                """,
                start_time,
                end_time,
            )

        totals = dict(row)

        return {
            "feature": "feedback",
            "journey": "feedback",
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "totals": totals,
            "funnel": build_engagement_funnel(totals),
            "kpis": build_engagement_kpis(totals),
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Feedback engagement reporting is unavailable.",
        ) from exc


@router.get("/engagement/breakdown")
async def get_feedback_engagement_breakdown(
    _: Annotated[None, Depends(require_admin)],
    days: int = Query(default=30, ge=1, le=365),
):
    """Return which kinds of feedback people start, why sending fails, which
    fields trip them up, where they leave, and a daily trend.

    Reads values from the event metadata, so it needs the metadata column to be
    json or jsonb.
    """

    start_time, end_time = _period(days)

    try:
        async with get_connection() as connection:
            types_chosen = await _count_by_metadata(
                connection, "feedback.type_selected", "type", start_time, end_time
            )
            types_submitted = await _count_by_metadata(
                connection, "feedback.submitted", "type", start_time, end_time
            )
            categories_submitted = await _count_by_metadata(
                connection, "feedback.submitted", "category", start_time, end_time
            )
            failure_reasons = await _count_by_metadata(
                connection,
                "feedback.submission_failed",
                "reason",
                start_time,
                end_time,
            )
            closed_at_step = await _count_by_metadata(
                connection, "feedback.closed", "lastStep", start_time, end_time
            )

            field_rows = await connection.fetch(
                """
                SELECT
                    field,
                    COUNT(*)::int AS events
                FROM events,
                     jsonb_array_elements_text(
                         CASE
                             WHEN jsonb_typeof(metadata::jsonb->'fields') = 'array'
                             THEN metadata::jsonb->'fields'
                             ELSE '[]'::jsonb
                         END
                     ) AS field
                WHERE journey = 'feedback'
                  AND event_name = 'feedback.validation_failed'
                  AND timestamp >= $1
                  AND timestamp < $2
                GROUP BY 1
                """,
                start_time,
                end_time,
            )

            daily_rows = await connection.fetch(
                """
                SELECT
                    (timestamp AT TIME ZONE 'UTC')::date AS day,
                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.opened'
                    )::int AS opens,
                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.submitted'
                    )::int AS submissions,
                    COUNT(*) FILTER (
                        WHERE event_name = 'feedback.submission_failed'
                    )::int AS failures
                FROM events
                WHERE journey = 'feedback'
                  AND timestamp >= $1
                  AND timestamp < $2
                GROUP BY 1
                ORDER BY 1
                """,
                start_time,
                end_time,
            )

        return {
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "types_chosen": types_chosen,
            "types_submitted": types_submitted,
            "categories_submitted": categories_submitted,
            "failure_reasons": failure_reasons,
            "invalid_fields": {row["field"]: row["events"] for row in field_rows},
            "closed_at_step": closed_at_step,
            "daily": [
                {
                    "day": row["day"].isoformat(),
                    "opens": row["opens"],
                    "submissions": row["submissions"],
                    "failures": row["failures"],
                }
                for row in daily_rows
            ],
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Feedback engagement reporting is unavailable.",
        ) from exc


@router.get("/events")
async def list_feedback_events(
    _: Annotated[None, Depends(require_admin)],
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    event_name: str | None = Query(default=None, max_length=100),
):
    """List Feedback analytics events."""

    if event_name is not None and event_name not in SUPPORTED_EVENT_NAMES:
        raise HTTPException(
            status_code=422,
            detail="Unsupported Feedback event name.",
        )

    conditions = ["journey = $1"]
    params: list = ["feedback"]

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
            "items": [
                jsonable_encoder(dict(row))
                for row in rows
            ],
            "limit": limit,
            "offset": offset,
            "total": total,
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve Feedback analytics events.",
        ) from exc