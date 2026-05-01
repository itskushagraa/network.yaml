import os
from typing import Annotated, Any

from fastapi import FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app.services.storage import get_storage


def _csv_env(name: str, default: str = "") -> list[str]:
    value = os.getenv(name, default)
    return [item.strip() for item in value.split(",") if item.strip()]


APP_NAME = os.getenv("APP_NAME", "Hackathon API")
APP_ENV = os.getenv("APP_ENV", "local")
ALLOWED_ORIGINS = _csv_env("ALLOWED_ORIGINS", "http://localhost:5173")

app = FastAPI(title=APP_NAME)
storage = get_storage()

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
        "storage": storage.health(),
    }


@app.get("/backend/api/message")
@app.get("/api/message")
def message() -> dict[str, str]:
    return {
        "title": "Backend connected",
        "message": "FastAPI is ready to store and search records with Elastic.",
    }


class RecordCreate(BaseModel):
    type: str = "record"
    title: str | None = None
    description: str | None = None
    tags: list[str] = Field(default_factory=list)
    data: dict[str, Any] = Field(default_factory=dict)


@app.post("/backend/api/seed")
@app.post("/api/seed")
def seed_records() -> dict[str, Any]:
    return storage.seed_records()


@app.post("/backend/api/records", status_code=status.HTTP_201_CREATED)
@app.post("/api/records", status_code=status.HTTP_201_CREATED)
def create_record(record: RecordCreate) -> dict[str, Any]:
    payload = record.model_dump(exclude_none=True)
    extra_data = payload.pop("data", {})
    payload.update(extra_data)
    return storage.create_record(payload)


@app.get("/backend/api/records")
@app.get("/api/records")
def list_records(limit: Annotated[int, Query(ge=1, le=100)] = 25) -> dict[str, Any]:
    return {
        "storage": storage.name,
        "records": storage.list_records(limit=limit),
    }


@app.get("/backend/api/search")
@app.get("/api/search")
def search_records(
    q: str = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
) -> dict[str, Any]:
    records = storage.search_records(q, limit=limit)
    return {
        "storage": storage.name,
        "query": q,
        "count": len(records),
        "records": records,
    }


@app.get("/backend/api/records/{record_id}")
@app.get("/api/records/{record_id}")
def get_record(record_id: str) -> dict[str, Any]:
    record = storage.get_record(record_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found")
    return record


@app.delete("/backend/api/records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
@app.delete("/api/records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(record_id: str) -> None:
    deleted = storage.delete_record(record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Record not found")
