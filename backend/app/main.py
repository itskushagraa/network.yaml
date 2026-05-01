import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import health, items


def _csv_env(name: str, default: str = "") -> list[str]:
    value = os.getenv(name, default)
    return [item.strip() for item in value.split(",") if item.strip()]


APP_NAME = os.getenv("APP_NAME", "Hackathon API")
ALLOWED_ORIGINS = _csv_env("ALLOWED_ORIGINS", "http://localhost:5173")

app = FastAPI(title=APP_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router)
app.include_router(items.router)
