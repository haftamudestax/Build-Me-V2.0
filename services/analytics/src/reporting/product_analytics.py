from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from database import get_connection
from src.config.products import (
    ABANDON_AFTER_MINUTES,
    PRODUCT_BY_KEY,
    PRODUCTS,
    mapping_rows,
)
from src.reporting.product_analytics_metrics import (
    build_counts,
    build_dropoff,
    build_funnel,
    build_leaks,
    build_product,
    build_rates,
    build_totals,
)
from src.tracking.navbar import require_admin


router = APIRouter(
    prefix="/api/analytics/product",
    tags=["Product Analytics"],
)

# One row for each visitor and product, whatever they did in the period.
#   $1 start, $2 end, $3 event names, $4 product keys, $5 stages
# "started" includes anyone who completed, and "clicked" includes anyone who
# started, so the stages can never contradict each other.
PER_VISITOR_CTE = """
WITH mapping AS (
    SELECT event_name, product, stage
    FROM unnest($3::text[], $4::text[], $5::text[])
        AS m(event_name, product, stage)
),
scoped AS (
    SELECT
        m.product,
        m.stage,
        e.visitor_id,
        e.event_name,
        e.timestamp AS occurred_at
    FROM events AS e
    JOIN mapping AS m ON m.event_name = e.event_name
    WHERE e.timestamp >= $1
      AND e.timestamp < $2
),
per_visitor AS (
    SELECT
        product,
        visitor_id,
        BOOL_OR(stage = 'viewed') AS viewed,
        BOOL_OR(stage = 'completed') AS completed,
        BOOL_OR(stage IN ('started', 'completed')) AS started,
        BOOL_OR(stage IN ('clicked', 'started', 'completed')) AS clicked,
        MIN(occurred_at) FILTER (WHERE stage = 'started') AS first_started_at,
        MIN(occurred_at) FILTER (WHERE stage = 'completed') AS first_completed_at,
        MAX(occurred_at) AS last_event_at,
        (ARRAY_AGG(event_name ORDER BY occurred_at DESC))[1] AS last_event_name
    FROM scoped
    GROUP BY product, visitor_id
)
"""

# $6 is the cutoff: started visitors quiet since before it have abandoned.
SUMMARY_SQL = (
    PER_VISITOR_CTE
    + """
SELECT
    product,
    COUNT(*) FILTER (WHERE viewed)::int AS viewed,
    COUNT(*) FILTER (WHERE clicked)::int AS clicked,
    COUNT(*) FILTER (WHERE started)::int AS started,
    COUNT(*) FILTER (WHERE completed)::int AS completed,
    COUNT(*) FILTER (
        WHERE started AND NOT completed AND last_event_at < $6
    )::int AS abandoned,
    COUNT(*) FILTER (
        WHERE started AND NOT completed AND last_event_at >= $6
    )::int AS in_progress
FROM per_visitor
GROUP BY product
"""
)

DROPOFF_SQL = (
    PER_VISITOR_CTE
    + """
SELECT last_event_name AS event_name, COUNT(*)::int AS visitors
FROM per_visitor
WHERE started AND NOT completed AND last_event_at < $6
GROUP BY last_event_name
ORDER BY visitors DESC, last_event_name
LIMIT 10
"""
)

DAILY_SQL = (
    PER_VISITOR_CTE
    + """
SELECT
    (COALESCE(first_started_at, last_event_at) AT TIME ZONE 'UTC')::date AS day,
    COUNT(*)::int AS started,
    COUNT(*) FILTER (WHERE completed)::int AS completed,
    COUNT(*) FILTER (
        WHERE NOT completed AND last_event_at < $6
    )::int AS abandoned
FROM per_visitor
WHERE started
GROUP BY 1
ORDER BY 1
"""
)

# Takes only $1 to $5, because it does not need the cutoff.
MEDIAN_SQL = (
    PER_VISITOR_CTE
    + """
SELECT
    PERCENTILE_CONT(0.5) WITHIN GROUP (
        ORDER BY EXTRACT(EPOCH FROM (first_completed_at - first_started_at))
    )::float8 AS median_seconds
FROM per_visitor
WHERE completed
  AND first_started_at IS NOT NULL
  AND first_completed_at >= first_started_at
"""
)


def _period(days: int) -> tuple[datetime, datetime, datetime]:
    end_time = datetime.now(timezone.utc)
    cutoff = end_time - timedelta(minutes=ABANDON_AFTER_MINUTES)

    return end_time - timedelta(days=days), end_time, cutoff


@router.get("/summary")
async def get_product_summary(
    _: Annotated[None, Depends(require_admin)],
    days: int = Query(default=30, ge=1, le=365),
):
    """Viewed, clicked, started, completed and abandoned for every product."""

    start_time, end_time, cutoff = _period(days)
    events, keys, stages = mapping_rows(PRODUCTS)

    try:
        async with get_connection() as connection:
            rows = await connection.fetch(
                SUMMARY_SQL, start_time, end_time, events, keys, stages, cutoff
            )

        by_key = {row["product"]: dict(row) for row in rows}

        # Every product is listed, including those nobody used.
        products = [
            build_product(product, by_key.get(product.key, {}))
            for product in PRODUCTS
        ]

        return {
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "abandon_after_minutes": ABANDON_AFTER_MINUTES,
            "totals": build_totals(products),
            "products": products,
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Product analytics reporting is unavailable.",
        ) from exc


@router.get("/detail")
async def get_product_detail(
    _: Annotated[None, Depends(require_admin)],
    product: str = Query(min_length=1, max_length=50, pattern=r"^[a-z_]+$"),
    days: int = Query(default=30, ge=1, le=365),
):
    """One product: its funnel, where visitors leave, and how it trends."""

    definition = PRODUCT_BY_KEY.get(product)

    if definition is None:
        raise HTTPException(status_code=404, detail="Unknown product.")

    start_time, end_time, cutoff = _period(days)
    events, keys, stages = mapping_rows([definition])
    base = (start_time, end_time, events, keys, stages)

    try:
        async with get_connection() as connection:
            summary_rows = await connection.fetch(SUMMARY_SQL, *base, cutoff)
            dropoff_rows = await connection.fetch(DROPOFF_SQL, *base, cutoff)
            daily_rows = await connection.fetch(DAILY_SQL, *base, cutoff)
            median_row = await connection.fetchrow(MEDIAN_SQL, *base)

        counts = build_counts(dict(summary_rows[0]) if summary_rows else {})
        viewed_tracked = bool(definition.viewed)

        return {
            "key": definition.key,
            "label": definition.label,
            "group": definition.group,
            "viewed_tracked": viewed_tracked,
            "period": {
                "days": days,
                "start": start_time.isoformat(),
                "end": end_time.isoformat(),
            },
            "abandon_after_minutes": ABANDON_AFTER_MINUTES,
            "counts": counts,
            "rates": build_rates(counts, viewed_tracked),
            "funnel": build_funnel(counts, viewed_tracked),
            "leaks": build_leaks(counts, viewed_tracked),
            "dropoff": build_dropoff(
                [dict(row) for row in dropoff_rows], counts["abandoned"]
            ),
            "median_seconds_to_complete": (
                median_row["median_seconds"] if median_row else None
            ),
            "daily": [
                {
                    "day": row["day"].isoformat(),
                    "started": row["started"],
                    "completed": row["completed"],
                    "abandoned": row["abandoned"],
                }
                for row in daily_rows
            ],
            "generated_at": end_time.isoformat(),
        }

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Product analytics reporting is unavailable.",
        ) from exc