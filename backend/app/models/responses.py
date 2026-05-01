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


class UserResponse(BaseModel):
    id: str
    user_type: str
    name: str
    email: str
    role: str
    company: str
    location: str
    skills: list[str]
    bio: str
    linkedin_url: str | None = None
    github_url: str | None = None
    events_attended: list[str]
    created_at: str
    updated_at: str
    score: float | None = None


class UserSearchResponse(BaseModel):
    query: str
    count: int
    users: list[UserResponse]


class EventResponse(BaseModel):
    id: str
    name: str
    description: str
    location: str
    date: str
    organizer_email: str
    checkin_url: str
    created_at: str
    updated_at: str


class EventsListResponse(BaseModel):
    count: int
    events: list[EventResponse]


class CheckinVerifyResponse(BaseModel):
    exists: bool
    user: dict[str, Any] | None = None
    event: dict[str, Any] | None = None


class CheckinConfirmResponse(BaseModel):
    user: UserResponse
    event: EventResponse
