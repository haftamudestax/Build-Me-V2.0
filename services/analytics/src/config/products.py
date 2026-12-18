from dataclasses import dataclass
from typing import Iterable

# A visitor who started and has been quiet for this long without completing
# counts as abandoned. Until then they are still "in progress".
ABANDON_AFTER_MINUTES = 30

@dataclass(frozen=True)
class Product:
    key: str
    label: str
    group: str
    clicked: tuple[str, ...]
    started: tuple[str, ...]
    completed: tuple[str, ...]
    # Empty means the website does not record a view for this product.
    viewed: tuple[str, ...] = ()
    # Other events of the flow. They never count as a stage, but the last one
    # a visitor did tells us where they left.
    steps: tuple[str, ...] = ()


def _booking(key: str, label: str) -> Product:
    """Deliver My Project, Mentor Me and Coffee With Me share one shape."""

    return Product(
        key=key,
        label=label,
        group="Work With Me",
        # The three paths are shown together when Work With Me opens.
        viewed=("work_with_me.opened",),
        clicked=(f"{key}.selected",),
        started=(f"{key}.started",),
        completed=(f"{key}.booking_submitted",),
        steps=(
            f"{key}.validation_failed",
            f"{key}.submission_failed",
            f"{key}.confirmation_viewed",
            f"{key}.back_to_paths",
            "work_with_me.closed",
        ),
    )


PRODUCTS: tuple[Product, ...] = (
    _booking("delivery_project", "Deliver My Project"),
    _booking("mentor_me", "Mentor Me"),
    _booking("coffee_with_me", "Coffee With Me"),
    Product(
        key="ownership_audit",
        label="Ownership Audit",
        group="Get Quick Wins",
        viewed=("get_quick_wins.opened",),
        clicked=("ownership_audit.selected",),
        started=("ownership_audit.started",),
        completed=("ownership_audit.completed",),
        steps=(
            "ownership_audit.answer_selected",
            "ownership_audit.step_completed",
            "ownership_audit.validation_failed",
            "ownership_audit.registration_completed",
            "ownership_audit.results_viewed",
            "ownership_audit.next_steps_viewed",
            "ownership_audit.path_selected",
            "ownership_audit.restarted",
            "ownership_audit.back_to_paths",
            "get_quick_wins.closed",
        ),
    ),
    Product(
        key="ownership_toolkit",
        label="Ownership Toolkit",
        group="Get Quick Wins",
        viewed=("get_quick_wins.opened",),
        clicked=("ownership_toolkit.selected",),
        started=("ownership_toolkit.started",),
        # The visitor has the toolkit once they have registered.
        completed=("ownership_toolkit.registration_completed",),
        steps=(
            "ownership_toolkit.step_completed",
            "ownership_toolkit.validation_failed",
            "ownership_toolkit.content_viewed",
            "ownership_toolkit.tool_opened",
            "ownership_toolkit.pdf_downloaded",
            "ownership_toolkit.back_to_paths",
            "get_quick_wins.closed",
        ),
    ),
    Product(
        key="ownership_learning_circle",
        label="Learning Circle",
        group="Get Quick Wins",
        viewed=("get_quick_wins.opened",),
        clicked=("ownership_learning_circle.selected",),
        started=("ownership_learning_circle.started",),
        completed=("ownership_learning_circle.join_clicked",),
        steps=(
            "ownership_learning_circle.explanation_viewed",
            "ownership_learning_circle.telegram_opened",
            "ownership_learning_circle.back_to_paths",
            "get_quick_wins.closed",
        ),
    ),
    Product(
        key="talk_to_us",
        label="Talk To Us",
        group="Contact",
        viewed=("talk_to_us.viewed",),
        clicked=("talk_to_us.opened",),
        started=("talk_to_us.message_selected",),
        # Sending a message, or reaching out by WhatsApp or phone.
        completed=(
            "talk_to_us.message_sent",
            "talk_to_us.whatsapp_clicked",
            "talk_to_us.call_clicked",
        ),
        steps=(
            "talk_to_us.step_completed",
            "talk_to_us.validation_failed",
            "talk_to_us.message_failed",
            "talk_to_us.message_blocked",
            "talk_to_us.closed",
        ),
    ),
    Product(
        key="feedback",
        label="Feedback",
        group="Feedback",
        clicked=("feedback.opened",),
        started=("feedback.started",),
        completed=("feedback.submitted",),
        steps=(
            "feedback.type_selected",
            "feedback.validation_failed",
            "feedback.submission_failed",
            "feedback.confirmation_viewed",
            "feedback.closed",
        ),
    ),
)

PRODUCT_BY_KEY: dict[str, Product] = {product.key: product for product in PRODUCTS}


def mapping_rows(
    products: Iterable[Product],
) -> tuple[list[str], list[str], list[str]]:
    """Three parallel lists (event name, product key, stage) for the query."""

    events: list[str] = []
    keys: list[str] = []
    stages: list[str] = []

    for product in products:
        for stage, names in (
            ("viewed", product.viewed),
            ("clicked", product.clicked),
            ("started", product.started),
            ("completed", product.completed),
            ("step", product.steps),
        ):
            for name in names:
                events.append(name)
                keys.append(product.key)
                stages.append(stage)

    return events, keys, stages