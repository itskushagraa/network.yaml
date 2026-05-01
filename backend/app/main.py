import os
from typing import Any

from fastapi import FastAPI, HTTPException, status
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
        "storage": storage.name,
    }


@app.get("/backend/api/message")
@app.get("/api/message")
def message() -> dict[str, str]:
    return {
        "title": "Backend connected",
        "message": "FastAPI is responding from the sample backend.",
    }


class ItemCreate(BaseModel):
    data: dict[str, Any] = Field(default_factory=dict)


@app.post("/backend/api/items", status_code=status.HTTP_201_CREATED)
@app.post("/api/items", status_code=status.HTTP_201_CREATED)
def create_item(item: ItemCreate) -> dict[str, Any]:
    return storage.create_item(item.data)


@app.get("/backend/api/items")
@app.get("/api/items")
def list_items() -> dict[str, Any]:
    return {
        "storage": storage.name,
        "items": storage.list_items(),
    }


@app.get("/backend/api/items/{item_id}")
@app.get("/api/items/{item_id}")
def get_item(item_id: str) -> dict[str, Any]:
    item = storage.get_item(item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@app.delete("/backend/api/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
@app.delete("/api/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(item_id: str) -> None:
    deleted = storage.delete_item(item_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Item not found")
