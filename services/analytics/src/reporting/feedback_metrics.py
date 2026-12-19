# The visitor funnel for the feedback form, with the totals key holding the
# number of distinct visitors who reached each stage.
ENGAGEMENT_STAGES = [
    ("opened", "unique_openers"),
    ("started", "unique_starters"),
    ("submitted", "unique_submitters"),
    ("saw_confirmation", "unique_confirmers"),
]


def percentage(numerator: int, denominator: int | None) -> float:
    """Percentage rounded to 2 places, 0 when undefined, capped at 100."""

    if not denominator:
        return 0.0

    return min(100.0, round(numerator / denominator * 100, 2))


def nps_score(promoters: int, detractors: int, responses: int) -> float | None:
    """Net Promoter Score: % promoters minus % detractors, from -100 to 100.

    None when nobody has answered yet, so the dashboard shows a dash and not
    a misleading 0.
    """

    if not responses:
        return None

    return round((promoters - detractors) / responses * 100, 1)


def build_kpis(totals: dict) -> dict:
    responses = totals.get("nps_responses", 0)
    promoters = totals.get("promoters", 0)
    detractors = totals.get("detractors", 0)

    return {
        "nps_score": nps_score(promoters, detractors, responses),
        "promoter_pct": percentage(promoters, responses),
        "detractor_pct": percentage(detractors, responses),
        "average_rating": totals.get("average_rating"),
        # Share of all feedback you have marked resolved.
        "resolution_rate": percentage(
            totals.get("resolved", 0),
            totals.get("total_feedback", 0),
        ),
        # Feedback nobody has looked at yet.
        "open_items": totals.get("submitted", 0),
    }


def build_engagement_funnel(totals: dict) -> list[dict]:
    """Funnel from opening the feedback form to seeing the confirmation.

    Each stage is counted independently, so rates are capped at 100 when a
    visitor's earlier event was lost.
    """

    funnel: list[dict] = []
    first: int | None = None
    previous: int | None = None

    for stage, key in ENGAGEMENT_STAGES:
        visitors = totals.get(key, 0)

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


def build_engagement_kpis(totals: dict) -> dict:
    submitted = totals.get("submissions", 0)
    failed = totals.get("submission_failures", 0)
    invalid = totals.get("validation_failures", 0)

    return {
        # Visitors who started typing, out of those who opened the form.
        "start_rate": percentage(
            totals.get("unique_starters", 0),
            totals.get("unique_openers", 0),
        ),
        # Visitors who submitted, out of those who started.
        "submission_rate": percentage(
            totals.get("unique_submitters", 0),
            totals.get("unique_starters", 0),
        ),
        # Visitors who submitted, out of everyone who opened the form.
        "completion_rate": percentage(
            totals.get("unique_submitters", 0),
            totals.get("unique_openers", 0),
        ),
        # Of the attempts that passed validation, how many failed to send.
        "failure_rate": percentage(failed, submitted + failed),
        # Of all send attempts, how many stopped at a form error.
        "validation_failure_rate": percentage(invalid, invalid + submitted + failed),
    }