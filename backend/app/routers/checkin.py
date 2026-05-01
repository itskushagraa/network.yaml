from typing import Any

from fastapi import APIRouter, Depends, status

from app.models.requests import VerifyEmailRequest, ConfirmCheckinRequest
from app.models.responses import CheckinVerifyResponse, CheckinConfirmResponse
from app.services.checkin_service import CheckinService
from app.services.storage import get_storage


router = APIRouter(tags=["checkin"])


def get_checkin_service(storage=Depends(get_storage)) -> CheckinService:
    return CheckinService(storage)


@router.post("/backend/api/checkin/verify-email")
@router.post("/api/checkin/verify-email")
def verify_email(
    request: VerifyEmailRequest,
    service: CheckinService = Depends(get_checkin_service),
) -> CheckinVerifyResponse:
    """Verify if email exists and return user and event details."""
    result = service.verify_email(request.email, request.event_id)
    return CheckinVerifyResponse(
        exists=result["exists"],
        user=result.get("user"),
        event=result.get("event"),
    )


@router.post("/backend/api/checkin/confirm", status_code=status.HTTP_200_OK)
@router.post("/api/checkin/confirm", status_code=status.HTTP_200_OK)
def confirm_checkin(
    request: ConfirmCheckinRequest,
    service: CheckinService = Depends(get_checkin_service),
) -> CheckinConfirmResponse:
    """Confirm checkin: add event to user's events_attended."""
    result = service.confirm_checkin(request.email, request.event_id)
    return CheckinConfirmResponse(
        user=result["user"],
        event=result["event"],
    )
