CHOICES = ("accepted_all", "rejected_all", "custom")


def percentage(numerator: int, denominator: int | None) -> float:
    """Percentage rounded to 2 places, 0 when undefined, capped at 100."""

    if not denominator:
        return 0.0

    return min(100.0, round(numerator / denominator * 100, 2))


def build_choices(totals: dict) -> list[dict]:
    """How the visitors who decided chose, as a share of those who decided."""

    decided = totals.get("decided", 0)

    return [
        {
            "choice": choice,
            "visitors": totals.get(choice, 0),
            "share_pct": percentage(totals.get(choice, 0), decided),
        }
        for choice in CHOICES
    ]


def build_kpis(totals: dict) -> dict:
    decided = totals.get("decided", 0)

    return {
        # Visitors who chose, out of visitors who saw the banner.
        "decision_rate": percentage(decided, totals.get("banner_viewers", 0)),
        # Of everyone who chose, how many allowed analytics. This is also the
        # share of visitors that every analytics figure on the dashboard covers.
        "analytics_opt_in_rate": percentage(
            totals.get("analytics_opt_in", 0), decided
        ),
        "push_opt_in_rate": percentage(totals.get("push_opt_in", 0), decided),
    }