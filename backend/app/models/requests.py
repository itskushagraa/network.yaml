from typing import Any

from pydantic import BaseModel, Field, field_validator, model_validator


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


class CompareUsersRequest(BaseModel):
    user_a_email: str = Field(..., min_length=3)
    user_b_email: str = Field(..., min_length=3)

    @field_validator("user_a_email", "user_b_email", mode="before")
    @classmethod
    def normalize_email(cls, value: Any) -> Any:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @model_validator(mode="after")
    def users_must_be_different(self):
        if self.user_a_email == self.user_b_email:
            raise ValueError("Cannot compare a user with themselves.")
        return self
