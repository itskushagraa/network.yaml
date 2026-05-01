from typing import Any
from datetime import datetime, timezone
import uuid

from app.models.domain import User
from app.models.requests import CreateUserRequest
from app.services.storage import Storage
from app.utilities.constants import (
    LOCAL_BRANCH_USERS_INDEX,
    USER_SEARCH_FIELDS,
    SEARCH_FUZZINESS,
)
from app.utilities.exceptions import ConflictError, RecordNotFoundError


class UserService:
    def __init__(self, storage: Storage):
        self.storage = storage

    def create_user(self, request: CreateUserRequest) -> dict[str, Any]:
        """Create a new user in Elastic."""
        payload = request.model_dump(exclude_none=True)
        payload["email"] = payload["email"].strip().lower()

        existing_user = self.get_user_by_email(payload["email"])
        if existing_user is not None:
            raise ConflictError("A Local Branch profile already exists for this email.")

        now = datetime.now(timezone.utc).isoformat()
        user_data = {
            "id": str(uuid.uuid4()),
            "user_type": "attendee",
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
            # For InMemoryStorage, do basic search
            users = self.storage.search_records(query, limit=limit, index=LOCAL_BRANCH_USERS_INDEX)
            
        return {"query": query, "count": len(users), "users": users}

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
