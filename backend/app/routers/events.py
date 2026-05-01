from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, status

from app.models.requests import CreateEventRequest
from app.models.responses import EventResponse, EventsListResponse
from app.services.event_service import EventService
from app.services.storage import get_storage


router = APIRouter(tags=["events"])


def get_event_service(storage=Depends(get_storage)) -> EventService:
    return EventService(storage)


@router.post("/backend/api/events", status_code=status.HTTP_201_CREATED)
@router.post("/api/events", status_code=status.HTTP_201_CREATED)
def create_event(
    request: CreateEventRequest,
    service: EventService = Depends(get_event_service),
) -> dict[str, Any]:
    """Create a new event."""
    return service.create_event(request)


@router.get("/backend/api/events")
@router.get("/api/events")
def list_events(
    limit: Annotated[int, Query(ge=1, le=100)] = 100,
    service: EventService = Depends(get_event_service),
) -> EventsListResponse:
    """List all events."""
    result = service.list_events(limit=limit)
    return EventsListResponse(
        count=result["count"],
        events=result["events"],
    )


@router.get("/backend/api/events/{event_id}")
@router.get("/api/events/{event_id}")
def get_event(
    event_id: str,
    service: EventService = Depends(get_event_service),
) -> dict[str, Any]:
    """Get event by ID."""
    return service.get_event(event_id)
