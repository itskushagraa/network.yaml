from typing import Any

from app.services.storage import Storage
from app.services.user_service import UserService
from app.services.event_service import EventService
from app.utilities.exceptions import RecordNotFoundError


class CheckinService:
    def __init__(self, storage: Storage):
        self.storage = storage
        self.user_service = UserService(storage)
        self.event_service = EventService(storage)

    def verify_email(self, email: str, event_id: str) -> dict[str, Any]:
        """Verify if user exists and return event details."""
        user = self.user_service.get_user_by_email(email)
        event = self.event_service.get_event(event_id)

        if user is None:
            return {"exists": False, "user": None, "event": event}

        return {"exists": True, "user": user, "event": event}

    def confirm_checkin(self, email: str, event_id: str) -> dict[str, Any]:
        """Confirm checkin: add event to user's events_attended."""
        user = self.user_service.get_user_by_email(email)
        if user is None:
            raise RecordNotFoundError(f"User with email {email} not found")

        event = self.event_service.get_event(event_id)

        # Add event to user's events_attended
        updated_user = self.user_service.update_user_events(user["id"], event_id)

        return {"user": updated_user, "event": event}
