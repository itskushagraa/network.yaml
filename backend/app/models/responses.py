from typing import Any
from pydantic import BaseModel


class HealthResponse(BaseModel):
    ok: bool
    service: str
    environment: str
    storage: str


class ItemResponse(BaseModel):
    id: str
    data: dict[str, Any]
    created_at: str  # ISO format


class ItemsListResponse(BaseModel):
    storage: str
    items: list[dict[str, Any]]


class RootResponse(BaseModel):
    service: str
    environment: str
    docs: str