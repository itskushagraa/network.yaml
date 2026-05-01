from typing import Any

from pydantic import BaseModel, Field


class CreateRecordRequest(BaseModel):
    type: str = "record"
    title: str | None = None
    description: str | None = None
    tags: list[str] = Field(default_factory=list)
    data: dict[str, Any] = Field(default_factory=dict)


class CreateUserRequest(BaseModel):
    name: str
    email: str
    role: str
    company: str
    education: str
    editor: str
    os: str
    first_programming_language: str
    country_of_origin: str


class CreateEventRequest(BaseModel):
    name: str
    description: str
    location: str
    date: str
    organizer_email: str


class VerifyEmailRequest(BaseModel):
    email: str
    event_id: str


class ConfirmCheckinRequest(BaseModel):
    email: str
    event_id: str
