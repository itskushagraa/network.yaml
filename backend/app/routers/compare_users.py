from fastapi import APIRouter, Depends, status

from app.models.requests import CompareUsersRequest
from app.models.responses import CompareUsersResponse
from app.services.compare_user_service import CompareUserService
from app.services.storage import get_storage


router = APIRouter(tags=["compare-users"])


def get_compare_user_service(storage=Depends(get_storage)) -> CompareUserService:
    return CompareUserService(storage)


@router.post("/backend/api/users/compare", status_code=status.HTTP_200_OK)
@router.post("/api/users/compare", status_code=status.HTTP_200_OK)
def compare_users(
    request: CompareUsersRequest,
    service: CompareUserService = Depends(get_compare_user_service),
) -> CompareUsersResponse:
    result = service.compare_users(request)
    return CompareUsersResponse(
        user_a_email=result["user_a_email"],
        user_b_email=result["user_b_email"],
        summary=result["summary"],
    )
