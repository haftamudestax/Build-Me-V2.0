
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

ENVIRONMENT = os.getenv("APP_ENV", "development").lower()

configured_origins = os.getenv("ALLOWED_ORIGINS", "")

if configured_origins.strip():
    ALLOWED_ORIGINS = [
        origin.strip().rstrip("/")
        for origin in configured_origins.split(",")
        if origin.strip()
    ]
elif ENVIRONMENT == "production":
    ALLOWED_ORIGINS = DEFAULT_ORIGINS
else:
    ALLOWED_ORIGINS = DEFAULT_ORIGINS + LOCAL_ORIGINS
