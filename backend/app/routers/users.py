from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, status

from app.models.requests import CreateUserRequest
from app.models.responses import RelatedUsersResponse, UserSearchResponse
from app.services.user_service import UserService
from app.services.storage import get_storage


router = APIRouter(tags=["users"])


def get_user_service(storage=Depends(get_storage)) -> UserService:
    return UserService(storage)


@router.post("/backend/api/users", status_code=status.HTTP_201_CREATED)
@router.post("/api/users", status_code=status.HTTP_201_CREATED)
def create_user(
    request: CreateUserRequest,
    service: UserService = Depends(get_user_service),
) -> dict[str, Any]:
    """Create a new user."""
    return service.create_user(request)


@router.get("/backend/api/users/by-email")
@router.get("/api/users/by-email")
def get_user_by_email(
    email: str,
    service: UserService = Depends(get_user_service),
) -> dict[str, Any]:
    """Get user by email."""
    user = service.get_user_by_email(email)
    if user is None:
        return {"error": "User not found"}
    return user


@router.get("/backend/api/users/search")
@router.get("/api/users/search")
def search_users(
    q: str = Query(..., description="Search query"),
    limit: Annotated[int, Query(ge=1, le=100)] = 20,
    service: UserService = Depends(get_user_service),
) -> UserSearchResponse:
    """Search users by query with relevance scoring."""
    result = service.search_users(q, limit=limit)
    return UserSearchResponse(
        query=result["query"],
        count=result["count"],
        users=result["users"],
    )


@router.get("/backend/api/users/{user_id}/related")
@router.get("/api/users/{user_id}/related")
def get_related_users(
    user_id: str,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
    service: UserService = Depends(get_user_service),
) -> RelatedUsersResponse:
    """Get users with one or more shared public profile attributes."""
    result = service.get_related_users(user_id, limit=limit)
    return RelatedUsersResponse(
        user_id=result["user_id"],
        count=result["count"],
        users=result["users"],
    )


@router.get("/backend/api/users/{user_id}")
@router.get("/api/users/{user_id}")
def get_user(
    user_id: str,
    service: UserService = Depends(get_user_service),
) -> dict[str, Any]:
    """Get user by ID."""
    return service.get_user(user_id)
