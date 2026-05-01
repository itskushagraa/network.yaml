from typing import Any
from app.services.storage import Storage
from app.utilities.exceptions import ItemNotFoundError


class ItemService:
    """Handles item business logic"""

    def __init__(self, storage: Storage):
        self.storage = storage

    def create_item(self, data: dict[str, Any]) -> dict[str, Any]:
        """Create a new item in storage"""
        return self.storage.create_item(data)

    def list_items(self) -> list[dict[str, Any]]:
        """Get all items"""
        return self.storage.list_items()

    def get_item(self, item_id: str) -> dict[str, Any]:
        """Get item by ID, raise 404 if not found"""
        item = self.storage.get_item(item_id)
        if item is None:
            raise ItemNotFoundError(f"Item {item_id} not found")
        return item

    def delete_item(self, item_id: str) -> None:
        """Delete item by ID, raise 404 if not found"""
        deleted = self.storage.delete_item(item_id)
        if not deleted:
            raise ItemNotFoundError(f"Item {item_id} not found")