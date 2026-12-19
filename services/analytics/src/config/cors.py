import os

DEFAULT_ORIGINS = [
    "https://haftamu-desta.vercel.app",
]

LOCAL_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "http://localhost:5177",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5175",
    "http://127.0.0.1:5176",
    "http://127.0.0.1:5177",
]

# Vercel makes a new address for every preview deployment of this project.
ALLOWED_ORIGIN_REGEX = (
    r"^https://haftamu-desta-[a-z0-9]+-haftamudestaxs-projects\.vercel\.app$"
)


def _split(raw: str) -> list[str]:
    """Addresses separated by commas, without spaces or a trailing slash."""

    return [
        origin.strip().rstrip("/")
        for origin in raw.split(",")
        if origin.strip()
    ]


def build_allowed_origins(
    environment: str,
    configured: str,
    *,
    legacy: str = "",
) -> list[str]:
    """The addresses allowed to call this service from a browser.

    The built-in addresses are always allowed. ALLOWED_ORIGINS (and the shorter
    CORS_ORIGINS) only add to them, so setting one can never lock the site out.
    Local addresses are left out in production.
    """

    origins = [*DEFAULT_ORIGINS]

    if environment != "production":
        origins.extend(LOCAL_ORIGINS)

    origins.extend(_split(configured))
    origins.extend(_split(legacy))

    # Remove repeats, keeping the order.
    return list(dict.fromkeys(origins))


ENVIRONMENT = os.getenv("APP_ENV", "development").lower()

ALLOWED_ORIGINS = build_allowed_origins(
    ENVIRONMENT,
    os.getenv("ALLOWED_ORIGINS", ""),
    legacy=os.getenv("CORS_ORIGINS", ""),
)