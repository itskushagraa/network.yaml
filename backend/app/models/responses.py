from typing import Any

from pydantic import BaseModel, Field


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
    name: str
    email: str
    role: str
    company: str
    education: str = ""
    editor: str = ""
    os: str = ""
    first_programming_language: str = ""
    country_of_origin: str = ""
    events_attended: list[str] = Field(default_factory=list)
    created_at: str
    updated_at: str
    score: float | None = None
    shared_count: int | None = None
    shared_attributes: list[str] = Field(default_factory=list)


class UserSearchResponse(BaseModel):
    query: str
    count: int
    users: list[UserResponse]


class RelatedUsersResponse(BaseModel):
    user_id: str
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


class CompareUsersResponse(BaseModel):
    user_a_email: str
    user_b_email: str
    summary: str
