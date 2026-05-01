from typing import Any

from app.models.requests import CreateRecordRequest
from app.services.storage import Storage
from app.utilities.exceptions import RecordNotFoundError


class RecordService:
    def __init__(self, storage: Storage):
        self.storage = storage

    def seed_records(self) -> dict[str, Any]:
        return self.storage.seed_records()

    def create_record(self, request: CreateRecordRequest) -> dict[str, Any]:
        payload = request.model_dump(exclude_none=True)
        extra_data = payload.pop("data", {})
        payload.update(extra_data)
        return self.storage.create_record(payload)

    def list_records(self, limit: int = 25) -> list[dict[str, Any]]:
        return self.storage.list_records(limit=limit)

    def search_records(self, query: str, limit: int = 25) -> list[dict[str, Any]]:
        return self.storage.search_records(query=query, limit=limit)

    def get_record(self, record_id: str) -> dict[str, Any]:
        record = self.storage.get_record(record_id)
        if record is None:
            raise RecordNotFoundError(f"Record {record_id} not found")
        return record

    def delete_record(self, record_id: str) -> None:
        deleted = self.storage.delete_record(record_id)
        if not deleted:
            raise RecordNotFoundError(f"Record {record_id} not found")
