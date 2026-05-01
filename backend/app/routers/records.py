from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query, status

from app.models.requests import CreateRecordRequest
from app.models.responses import RecordsListResponse, SearchResponse
from app.services.record_service import RecordService
from app.services.storage import get_storage


router = APIRouter(tags=["records"])


def get_record_service(storage=Depends(get_storage)) -> RecordService:
    return RecordService(storage)


@router.post("/backend/api/seed")
@router.post("/api/seed")
def seed_records(
    service: RecordService = Depends(get_record_service),
) -> dict[str, Any]:
    return service.seed_records()


@router.post("/backend/api/records", status_code=status.HTTP_201_CREATED)
@router.post("/api/records", status_code=status.HTTP_201_CREATED)
def create_record(
    request: CreateRecordRequest,
    service: RecordService = Depends(get_record_service),
) -> dict[str, Any]:
    return service.create_record(request)


@router.get("/backend/api/records")
@router.get("/api/records")
def list_records(
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    service: RecordService = Depends(get_record_service),
) -> RecordsListResponse:
    records = service.list_records(limit=limit)
    return RecordsListResponse(
        storage=service.storage.name,
        records=records,
    )


@router.get("/backend/api/search")
@router.get("/api/search")
def search_records(
    q: str = "",
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    service: RecordService = Depends(get_record_service),
) -> SearchResponse:
    records = service.search_records(query=q, limit=limit)
    return SearchResponse(
        storage=service.storage.name,
        query=q,
        count=len(records),
        records=records,
    )


@router.get("/backend/api/records/{record_id}")
@router.get("/api/records/{record_id}")
def get_record(
    record_id: str,
    service: RecordService = Depends(get_record_service),
) -> dict[str, Any]:
    return service.get_record(record_id)


@router.delete("/backend/api/records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
@router.delete("/api/records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(
    record_id: str,
    service: RecordService = Depends(get_record_service),
) -> None:
    service.delete_record(record_id)
