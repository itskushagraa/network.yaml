from typing import Any

from pydantic import BaseModel


class HealthResponse(BaseModel):
    ok: bool
    service: str
    environment: str
    storage: dict[str, Any]


class RecordsListResponse(BaseModel):
    storage: str
    records: list[dict[str, Any]]


class SearchResponse(BaseModel):
    storage: str
    query: str
    count: int
    records: list[dict[str, Any]]


class RootResponse(BaseModel):
    service: str
    environment: str
    docs: str
