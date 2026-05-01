import os
from typing import Any
from fastapi import APIRouter, Depends
from app.models.responses import HealthResponse, RootResponse
from app.services.storage import get_storage


router = APIRouter(tags=["health"])

APP_NAME = os.getenv("APP_NAME", "Hackathon API")
APP_ENV = os.getenv("APP_ENV", "local")


@router.get("/", include_in_schema=False)
@router.get("/backend/", include_in_schema=False)
def root() -> RootResponse:
    """Root endpoint"""
    return RootResponse(
        service=APP_NAME,
        environment=APP_ENV,
        docs="/docs"
    )


@router.get("/health")
@router.get("/backend/health")
def health(storage=Depends(get_storage)) -> HealthResponse:
    """Health check endpoint"""
    return HealthResponse(
        ok=True,
        service=APP_NAME,
        environment=APP_ENV,
        storage=storage.name
    )


@router.get("/backend/api/message")
@router.get("/api/message")
def message() -> dict[str, str]:
    """Connection check endpoint"""
    return {
        "title": "Backend connected",
        "message": "FastAPI is responding from the sample backend."
    }