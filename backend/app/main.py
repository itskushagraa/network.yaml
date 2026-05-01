import os
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


def _csv_env(name: str, default: str = "") -> list[str]:
    value = os.getenv(name, default)
    return [item.strip() for item in value.split(",") if item.strip()]


APP_NAME = os.getenv("APP_NAME", "Hackathon API")
APP_ENV = os.getenv("APP_ENV", "local")
ALLOWED_ORIGINS = _csv_env("ALLOWED_ORIGINS", "http://localhost:5173")

app = FastAPI(title=APP_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/backend/")
@app.get("/")
def root() -> dict[str, str]:
    return {
        "service": APP_NAME,
        "environment": APP_ENV,
        "docs": "/docs",
    }


@app.get("/backend/health")
@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "ok": True,
        "service": APP_NAME,
        "environment": APP_ENV,
    }


@app.get("/backend/api/message")
@app.get("/api/message")
def message() -> dict[str, str]:
    return {
        "title": "Backend connected",
        "message": "FastAPI is responding from the sample backend.",
    }
