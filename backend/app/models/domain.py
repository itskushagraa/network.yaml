from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


class Item(BaseModel):
    """Firestore item model"""
    id: str
    data: dict[str, Any]
    created_at: datetime = Field(alias="createdAt")

    class Config:
        populate_by_name = True