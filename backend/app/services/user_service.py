from typing import Any
from datetime import datetime, timezone
import uuid

from app.models.requests import CreateUserRequest
from app.services.storage import Storage
from app.utilities.constants import (
    LOCAL_BRANCH_USERS_INDEX,
    USER_PROFILE_FIELDS,
    USER_SEARCH_FIELDS,
    SEARCH_FUZZINESS,
)
from app.utilities.exceptions import ConflictError, RecordNotFoundError


class UserService:
    def __init__(self, storage: Storage):
        self.storage = storage

    def create_user(self, request: CreateUserRequest) -> dict[str, Any]:
        """Create a new user in Elastic."""
        self._ensure_user_index()
        payload = request.model_dump(exclude_none=True)
        payload["email"] = payload["email"].strip().lower()
        for field in USER_PROFILE_FIELDS:
            payload[field] = str(payload.get(field, "")).strip()

        existing_user = self.get_user_by_email(payload["email"])
        if existing_user is not None:
            raise ConflictError("A Local Branch profile already exists for this email.")

        now = datetime.now(timezone.utc).isoformat()
        user_data = {
            "id": str(uuid.uuid4()),
            **payload,
            "events_attended": [],
            "created_at": now,
            "updated_at": now,
        }
        return self._create_document(user_data)

    def get_user(self, user_id: str) -> dict[str, Any]:
        """Get user by ID."""
        user = self.storage.get_record(user_id, index=LOCAL_BRANCH_USERS_INDEX)
        if user is None:
            raise RecordNotFoundError(f"User {user_id} not found")
        return user

    def get_user_by_email(self, email: str) -> dict[str, Any] | None:
        """Get user by email."""
        self._ensure_user_index()
        normalized_email = email.strip().lower()
        # For Elastic, we need direct access to search with term query
        if hasattr(self.storage, "_client"):
            response = self.storage._client.search(
                index=LOCAL_BRANCH_USERS_INDEX,
                query={"term": {"email": normalized_email}},
                size=1,
            )
            hits = response["hits"]["hits"]
            if not hits and normalized_email != email.strip():
                response = self.storage._client.search(
                    index=LOCAL_BRANCH_USERS_INDEX,
                    query={"term": {"email": email.strip()}},
                    size=1,
                )
                hits = response["hits"]["hits"]
            if not hits:
                return None
            return hits[0]["_source"]
        else:
            # For InMemoryStorage, search through _users dict
            if hasattr(self.storage, "_users"):
                for user in self.storage._users.values():
                    if str(user.get("email", "")).strip().lower() == normalized_email:
                        return user
            return None

    def search_users(self, query: str, limit: int = 20) -> dict[str, Any]:
        """Search users with relevance scoring."""
        self._ensure_user_index()
        if not query.strip():
            users = self.storage.list_records(limit=limit, index=LOCAL_BRANCH_USERS_INDEX)
            return {"query": "", "count": len(users), "users": users}

        if hasattr(self.storage, "_client"):
            response = self.storage._client.search(
                index=LOCAL_BRANCH_USERS_INDEX,
                size=limit,
                query={
                    "multi_match": {
                        "query": query,
                        "fields": USER_SEARCH_FIELDS,
                        "fuzziness": SEARCH_FUZZINESS,
                    }
                },
            )
            users = [
                {**hit["_source"], "score": hit.get("_score")}
                for hit in response["hits"]["hits"]
            ]
        else:
            users = [
                {**user, "score": 1}
                for user in self.storage.list_records(limit=100, index=LOCAL_BRANCH_USERS_INDEX)
                if _matches_profile_query(user, query)
            ][:limit]
            
        return {"query": query, "count": len(users), "users": users}

    def get_related_users(self, user_id: str, limit: int = 30) -> dict[str, Any]:
        """Return users that share at least one public profile attribute."""
        current_user = self.get_user(user_id)
        users = self.storage.list_records(limit=100, index=LOCAL_BRANCH_USERS_INDEX)
        related_users: list[dict[str, Any]] = []

        for user in users:
            if user.get("id") == user_id:
                continue

            shared_attributes = _shared_profile_attributes(current_user, user)
            if not shared_attributes:
                continue

            related_users.append(
                {
                    **user,
                    "shared_count": len(shared_attributes),
                    "shared_attributes": shared_attributes,
                    "score": len(shared_attributes),
                }
            )

        related_users.sort(
            key=lambda user: (
                user.get("shared_count", 0),
                str(user.get("updated_at") or user.get("updatedAt") or ""),
            ),
            reverse=True,
        )
        return {
            "user_id": user_id,
            "count": len(related_users[:limit]),
            "users": related_users[:limit],
        }

    def update_user_events(
        self, user_id: str, event_id: str
    ) -> dict[str, Any]:
        """Add event to user's events_attended list."""
        user = self.get_user(user_id)
        if event_id not in user.get("events_attended", []):
            user["events_attended"].append(event_id)
            user["updated_at"] = datetime.now(timezone.utc).isoformat()
            
            # Update in storage
            if hasattr(self.storage, "_client"):
                self.storage._client.index(
                    index=LOCAL_BRANCH_USERS_INDEX,
                    id=user_id,
                    document=user,
                    refresh=True,
                )
            else:
                # For InMemoryStorage
                self.storage._users[user_id] = user
        return user

    def _create_document(self, user_data: dict[str, Any]) -> dict[str, Any]:
        """Internal method to create a document in the users index."""
        return self.storage.create_record(
            user_data, index=LOCAL_BRANCH_USERS_INDEX
        )

    def _ensure_user_index(self) -> None:
        """Create the explicit users index before read-first flows hit Elastic."""
        if hasattr(self.storage, "_ensure_index"):
            self.storage._ensure_index(LOCAL_BRANCH_USERS_INDEX)


def _normalize_match_value(value: Any) -> str:
    return str(value or "").strip().lower()


def _matches_profile_query(user: dict[str, Any], query: str) -> bool:
    terms = [term for term in query.lower().split() if term]
    if not terms:
        return True

    values = [_normalize_match_value(user.get(field)) for field in USER_PROFILE_FIELDS]
    return any(term in value for term in terms for value in values)


def _shared_profile_attributes(first: dict[str, Any], second: dict[str, Any]) -> list[str]:
    shared_attributes: list[str] = []
    for field in USER_PROFILE_FIELDS:
        first_value = _normalize_match_value(first.get(field))
        second_value = _normalize_match_value(second.get(field))
        if first_value and first_value == second_value:
            shared_attributes.append(field)
    return shared_attributes
