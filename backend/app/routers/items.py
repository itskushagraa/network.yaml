from fastapi import APIRouter, status, Depends
from app.models.requests import CreateItemRequest
from app.models.responses import ItemResponse, ItemsListResponse
from app.services.item_service import ItemService
from app.services.storage import get_storage
from typing import Any


router = APIRouter(prefix="/api/items", tags=["items"])


def get_item_service(storage=Depends(get_storage)) -> ItemService:
    """Dependency: inject ItemService"""
    return ItemService(storage)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_item(
    request: CreateItemRequest,
    service: ItemService = Depends(get_item_service),
) -> dict[str, Any]:
    """Create a new item"""
    return service.create_item(request.data)


@router.get("")
def list_items(
    service: ItemService = Depends(get_item_service),
) -> ItemsListResponse:
    """List all items"""
    return ItemsListResponse(
        storage=service.storage.name,
        items=service.list_items()
    )


@router.get("/{item_id}")
def get_item(
    item_id: str,
    service: ItemService = Depends(get_item_service),
) -> dict[str, Any]:
    """Get item by ID"""
    return service.get_item(item_id)


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_item(
    item_id: str,
    service: ItemService = Depends(get_item_service),
) -> None:
    """Delete item by ID"""
    service.delete_item(item_id)