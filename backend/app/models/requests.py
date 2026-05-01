from typing import Any
from pydantic import BaseModel, Field


class CreateItemRequest(BaseModel):
    """Request to create a new item"""
    data: dict[str, Any] = Field(default_factory=dict)