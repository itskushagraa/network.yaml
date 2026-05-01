from typing import Any
from datetime import datetime, timezone
import uuid

from app.models.requests import CreateEventRequest
from app.services.storage import Storage
from app.utilities.constants import LOCAL_BRANCH_EVENTS_INDEX
from app.utilities.exceptions import RecordNotFoundError


class EventService:
    def __init__(self, storage: Storage):
        self.storage = storage

    def create_event(self, request: CreateEventRequest) -> dict[str, Any]:
        """Create a new event in Elastic."""
        event_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc).isoformat()
        event_data = {
            "id": event_id,
            **request.model_dump(),
            "checkin_url": f"/checkin/{event_id}",
            "created_at": now,
            "updated_at": now,
        }
        return self._create_document(event_data)

    def get_event(self, event_id: str) -> dict[str, Any]:
        """Get event by ID."""
        event = self.storage.get_record(event_id, index=LOCAL_BRANCH_EVENTS_INDEX)
        if event is None:
            raise RecordNotFoundError(f"Event {event_id} not found")
        return event

    def list_events(self, limit: int = 100) -> dict[str, Any]:
        """List all events."""
        events = self.storage.list_records(limit=limit, index=LOCAL_BRANCH_EVENTS_INDEX)
        return {"count": len(events), "events": events}

    def _create_document(self, event_data: dict[str, Any]) -> dict[str, Any]:
        """Internal method to create a document in the events index."""
        return self.storage.create_record(
            event_data, index=LOCAL_BRANCH_EVENTS_INDEX
        )
