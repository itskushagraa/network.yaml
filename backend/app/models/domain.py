from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class Record(BaseModel):
    model_config = ConfigDict(extra="allow")

    id: str
    type: str = "record"
    title: str | None = None
    description: str | None = None
    tags: list[str] = Field(default_factory=list)
    data: dict[str, Any] = Field(default_factory=dict)
    createdAt: str
    updatedAt: str


class User(BaseModel):
    id: str
    name: str
    email: str
    role: str
    company: str
    education: str
    editor: str
    os: str
    first_programming_language: str
    country_of_origin: str
    events_attended: list[str] = Field(default_factory=list)
    created_at: str
    updated_at: str


class Event(BaseModel):
    id: str
    name: str
    description: str
    location: str
    date: str
    organizer_email: str
    checkin_url: str
    created_at: str
    updated_at: str
