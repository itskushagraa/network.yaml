import os
import uuid
from datetime import datetime, timezone
from functools import lru_cache
from typing import Any, Protocol


Record = dict[str, Any]

SEED_RECORDS: list[Record] = [
    {
        "id": "sample-record-1",
        "type": "profile",
        "title": "Sample community profile",
        "description": "A generic searchable record for validating Elastic indexing.",
        "tags": ["community", "search", "demo"],
    },
    {
        "id": "sample-record-2",
        "type": "event",
        "title": "Sample event activity",
        "description": "A generic event-style record that can be found through Elastic search.",
        "tags": ["event", "cloud", "template"],
    },
    {
        "id": "sample-record-3",
        "type": "resource",
        "title": "Sample resource",
        "description": "A flexible JSON document showing how future app data can be stored and searched.",
        "tags": ["resource", "elastic", "json"],
    },
]


class Storage(Protocol):
    name: str

    def health(self) -> dict[str, Any]:
        ...

    def seed_records(self) -> dict[str, Any]:
        ...

    def create_record(self, payload: Record, index: str | None = None) -> Record:
        ...

    def list_records(self, limit: int = 25, index: str | None = None) -> list[Record]:
        ...

    def search_records(self, query: str, limit: int = 25, index: str | None = None) -> list[Record]:
        ...

    def get_record(self, record_id: str, index: str | None = None) -> Record | None:
        ...

    def delete_record(self, record_id: str, index: str | None = None) -> bool:
        ...


class InMemoryStorage:
    name = "memory"

    def __init__(self) -> None:
        self._records: dict[str, Record] = {}
        self._users: dict[str, Record] = {}
        self._events: dict[str, Record] = {}
        self.seed_records()

    def health(self) -> dict[str, Any]:
        return {
            "backend": self.name,
            "configured": False,
            "records": len(self._records),
            "users": len(self._users),
            "events": len(self._events),
        }

    def seed_records(self) -> dict[str, Any]:
        for record in SEED_RECORDS:
            seeded = _new_record(record)
            self._records[seeded["id"]] = seeded
        return {"backend": self.name, "indexed": len(SEED_RECORDS)}

    def create_record(self, payload: Record, index: str | None = None) -> Record:
        record = _new_record(payload)
        if index and ("users" in index or "events" in index):
            record.pop("data", None)
        if index and "users" in index:
            self._users[record["id"]] = record
        elif index == "local-branch-events":
            self._events[record["id"]] = record
        else:
            self._records[record["id"]] = record
        return record

    def list_records(self, limit: int = 25, index: str | None = None) -> list[Record]:
        if index and "users" in index:
            records = self._users
        elif index == "local-branch-events":
            records = self._events
        else:
            records = self._records
        return sorted(
            records.values(),
            key=lambda record: record.get("created_at") or record.get("createdAt"),
            reverse=True,
        )[:limit]

    def search_records(self, query: str, limit: int = 25, index: str | None = None) -> list[Record]:
        if index and "users" in index:
            records = self._users
        elif index == "local-branch-events":
            records = self._events
        else:
            records = self._records
        terms = query.lower().split()
        if not terms:
            return self.list_records(limit=limit, index=index)

        matches = [
            record
            for record in records.values()
            if all(term in _search_blob(record) for term in terms)
        ]
        return matches[:limit]

    def get_record(self, record_id: str, index: str | None = None) -> Record | None:
        if index and "users" in index:
            return self._users.get(record_id)
        elif index == "local-branch-events":
            return self._events.get(record_id)
        return self._records.get(record_id)

    def delete_record(self, record_id: str, index: str | None = None) -> bool:
        if index and "users" in index:
            return self._users.pop(record_id, None) is not None
        elif index == "local-branch-events":
            return self._events.pop(record_id, None) is not None
        return self._records.pop(record_id, None) is not None


class ElasticStorage:
    name = "elastic"

    def __init__(self) -> None:
        from elasticsearch import Elasticsearch

        api_key = os.getenv("ELASTIC_API_KEY")
        cloud_id = os.getenv("ELASTIC_CLOUD_ID")
        url = os.getenv("ELASTICSEARCH_URL")

        if not api_key or not (cloud_id or url):
            raise RuntimeError("Missing Elastic environment variables")

        if cloud_id:
            self._client = Elasticsearch(cloud_id=cloud_id, api_key=api_key)
        else:
            self._client = Elasticsearch(hosts=[url], api_key=api_key)

        self._index = os.getenv("ELASTIC_INDEX", "hackathon-records")
        self._ensure_index()

    def health(self) -> dict[str, Any]:
        return {
            "backend": self.name,
            "configured": True,
            "index": self._index,
            "clusterReachable": self._client.ping(),
        }

    def seed_records(self) -> dict[str, Any]:
        from elasticsearch.helpers import bulk

        actions = [
            {
                "_op_type": "index",
                "_index": self._index,
                "_id": record["id"],
                "_source": _new_record(record),
            }
            for record in SEED_RECORDS
        ]
        indexed, _ = bulk(self._client, actions, refresh=True)
        return {"backend": self.name, "index": self._index, "indexed": indexed}

    def create_record(self, payload: Record, index: str | None = None) -> Record:
        record = _new_record(payload)
        if index and ("users" in index or "events" in index):
            record.pop("data", None)
        idx = index or self._index
        self._ensure_index(idx)
        self._client.index(
            index=idx,
            id=record["id"],
            document=record,
            refresh=True,
        )
        return record

    def list_records(self, limit: int = 25, index: str | None = None) -> list[Record]:
        idx = index or self._index
        self._ensure_index(idx)
        sort_field = "created_at" if index and ("users" in index or "events" in index) else "createdAt"
        response = self._client.search(
            index=idx,
            size=limit,
            query={"match_all": {}},
            sort=[{sort_field: {"order": "desc"}}],
        )
        return [_hit_to_record(hit) for hit in response["hits"]["hits"]]

    def search_records(self, query: str, limit: int = 25, index: str | None = None) -> list[Record]:
        idx = index or self._index
        self._ensure_index(idx)
        if not query.strip():
            return self.list_records(limit=limit, index=idx)

        response = self._client.search(
            index=idx,
            size=limit,
            query={
                "multi_match": {
                    "query": query,
                    "fields": [
                        "title^4",
                        "name^4",
                        "description^3",
                        "type^2",
                        "tags^2",
                        "data.*",
                    ],
                    "fuzziness": "AUTO",
                }
            },
        )
        return [_hit_to_record(hit) for hit in response["hits"]["hits"]]

    def get_record(self, record_id: str, index: str | None = None) -> Record | None:
        idx = index or self._index
        self._ensure_index(idx)
        response = self._client.options(ignore_status=404).get(
            index=idx,
            id=record_id,
        )
        if not response.get("found"):
            return None
        return response["_source"]

    def delete_record(self, record_id: str, index: str | None = None) -> bool:
        idx = index or self._index
        self._ensure_index(idx)
        response = self._client.options(ignore_status=404).delete(
            index=idx,
            id=record_id,
            refresh=True,
        )
        return response.get("result") == "deleted"

    def _ensure_index(self, index: str | None = None) -> None:
        idx = index or self._index
        if self._client.indices.exists(index=idx):
            return

        # Determine mappings based on index name
        if "users" in idx:
            mappings = {
                "dynamic": False,
                "properties": {
                    "id": {"type": "keyword"},
                    "name": {"type": "text"},
                    "email": {"type": "keyword"},
                    "role": {"type": "text"},
                    "company": {"type": "text"},
                    "education": {"type": "text"},
                    "editor": {"type": "text"},
                    "os": {"type": "text"},
                    "first_programming_language": {"type": "text"},
                    "country_of_origin": {"type": "text"},
                    "events_attended": {"type": "keyword"},
                    "created_at": {"type": "date"},
                    "updated_at": {"type": "date"},
                    "createdAt": {"type": "date"},
                    "updatedAt": {"type": "date"},
                },
            }
        elif "events" in idx:
            mappings = {
                "dynamic": True,
                "properties": {
                    "id": {"type": "keyword"},
                    "name": {"type": "text"},
                    "description": {"type": "text"},
                    "location": {"type": "text"},
                    "date": {"type": "date"},
                    "organizer_email": {"type": "keyword"},
                    "checkin_url": {"type": "keyword"},
                    "created_at": {"type": "date"},
                    "updated_at": {"type": "date"},
                },
            }
        else:
            # Default mappings for records
            mappings = {
                "dynamic": True,
                "properties": {
                    "createdAt": {"type": "date"},
                    "updatedAt": {"type": "date"},
                    "type": {"type": "keyword"},
                    "tags": {"type": "keyword"},
                },
            }

        self._client.indices.create(
            index=idx,
            mappings=mappings,
        )


@lru_cache
def get_storage() -> Storage:
    if os.getenv("ELASTIC_API_KEY") and (
        os.getenv("ELASTIC_CLOUD_ID") or os.getenv("ELASTICSEARCH_URL")
    ):
        return ElasticStorage()
    return InMemoryStorage()


def _new_record(payload: Record) -> Record:
    now = datetime.now(timezone.utc).isoformat()
    record = dict(payload)
    record.setdefault("id", str(uuid.uuid4()))
    record.setdefault("data", {})
    record.setdefault("createdAt", now)
    record["updatedAt"] = now
    return record


def _hit_to_record(hit: Record) -> Record:
    record = dict(hit["_source"])
    record["_score"] = hit.get("_score")
    return record


def _search_blob(record: Record) -> str:
    values: list[str] = []

    def collect(value: Any) -> None:
        if isinstance(value, dict):
            for nested in value.values():
                collect(nested)
        elif isinstance(value, list):
            for nested in value:
                collect(nested)
        else:
            values.append(str(value))

    collect(record)
    return " ".join(values).lower()
