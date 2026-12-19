from src.config.products import Product

COUNT_KEYS = (
    "viewed",
    "clicked",
    "started",
    "completed",
    "abandoned",
    "in_progress",
)


def percentage(numerator: int, denominator: int | None) -> float:
    """Percentage rounded to 2 places, 0 when undefined, capped at 100."""

    if not denominator:
        return 0.0

    return min(100.0, round(numerator / denominator * 100, 2))


def build_counts(row: dict) -> dict:
    return {key: int(row.get(key) or 0) for key in COUNT_KEYS}


def build_rates(counts: dict, viewed_tracked: bool = True) -> dict:
    """Rates as shares of the visitors who started."""

    started = counts["started"]

    return {
        "completion_rate": percentage(counts["completed"], started),
        "abandonment_rate": percentage(counts["abandoned"], started),
        "in_progress_rate": percentage(counts["in_progress"], started),
        "click_rate": (
            percentage(counts["clicked"], counts["viewed"])
            if viewed_tracked
            else None
        ),
        "start_rate": percentage(started, counts["clicked"]),
        "conversion_rate": percentage(
            counts["completed"],
            counts["viewed"] if viewed_tracked else counts["clicked"],
        ),
    }


def build_product(product: Product, row: dict) -> dict:
    counts = build_counts(row)
    viewed_tracked = bool(product.viewed)

    return {
        "key": product.key,
        "label": product.label,
        "group": product.group,
        "viewed_tracked": viewed_tracked,
        **counts,
        "rates": build_rates(counts, viewed_tracked),
    }


def build_totals(products: list[dict]) -> dict:
    """Attempts added up across products. One visitor can count in several."""

    counts = {key: sum(product[key] for product in products) for key in COUNT_KEYS}

    return {**counts, "rates": build_rates(counts, viewed_tracked=False)}


def build_funnel(counts: dict, viewed_tracked: bool) -> list[dict]:
    """Viewed, clicked, started and completed, with where each step loses people."""

    stages = [
        ("viewed", counts["viewed"]),
        ("clicked", counts["clicked"]),
        ("started", counts["started"]),
        ("completed", counts["completed"]),
    ]

    if not viewed_tracked:
        stages = stages[1:]

    funnel: list[dict] = []
    first: int | None = None
    previous: int | None = None

    for stage, visitors in stages:
        if first is None:
            first = visitors

        funnel.append(
            {
                "stage": stage,
                "visitors": visitors,
                "from_previous_pct": (
                    None if previous is None else percentage(visitors, previous)
                ),
                "from_first_pct": percentage(visitors, first),
            }
        )

        previous = visitors

    return funnel


def build_leaks(counts: dict, viewed_tracked: bool) -> dict:
    """Where visitors drop out, from the top of the funnel to the end."""

    return {
        "left_before_clicking": (
            max(counts["viewed"] - counts["clicked"], 0) if viewed_tracked else None
        ),
        "left_before_starting": max(counts["clicked"] - counts["started"], 0),
        "abandoned": counts["abandoned"],
    }


def build_dropoff(rows: list[dict], abandoned: int) -> list[dict]:
    """What abandoning visitors did last, with each as a share of the total."""

    return [
        {
            "event_name": row["event_name"],
            "visitors": row["visitors"],
            "share_pct": percentage(row["visitors"], abandoned),
        }
        for row in rows
    ]