import os
import uuid
from datetime import datetime, timezone
from typing import Any, Protocol


class Storage(Protocol):
    name: str

    def create_item(self, payload: dict[str, Any]) -> dict[str, Any]:
        ...

    def list_items(self) -> list[dict[str, Any]]:
        ...

    def get_item(self, item_id: str) -> dict[str, Any] | None:
        ...

    def delete_item(self, item_id: str) -> bool:
        ...


class InMemoryStorage:
    name = "memory"

    def __init__(self) -> None:
        self._items: dict[str, dict[str, Any]] = {}

    def create_item(self, payload: dict[str, Any]) -> dict[str, Any]:
        item = _new_item(payload)
        self._items[item["id"]] = item
        return item

    def list_items(self) -> list[dict[str, Any]]:
        return sorted(
            self._items.values(),
            key=lambda item: item["createdAt"],
            reverse=True,
        )

    def get_item(self, item_id: str) -> dict[str, Any] | None:
        return self._items.get(item_id)

    def delete_item(self, item_id: str) -> bool:
        return self._items.pop(item_id, None) is not None


class FirestoreStorage:
    name = "firestore"

    def __init__(self) -> None:
        import firebase_admin
        from firebase_admin import credentials, firestore

        project_id = os.getenv("FIREBASE_PROJECT_ID")
        client_email = os.getenv("FIREBASE_CLIENT_EMAIL")
        private_key = os.getenv("FIREBASE_PRIVATE_KEY", "").replace("\\n", "\n")

        if not project_id or not client_email or not private_key:
            raise RuntimeError("Missing Firebase service account environment variables")

        if not firebase_admin._apps:
            cred = credentials.Certificate(
                {
                    "type": "service_account",
                    "project_id": project_id,
                    "private_key": private_key,
                    "client_email": client_email,
                    "token_uri": "https://oauth2.googleapis.com/token",
                }
            )
            firebase_admin.initialize_app(cred)

        self._collection = firestore.client().collection("items")

    def create_item(self, payload: dict[str, Any]) -> dict[str, Any]:
        item = _new_item(payload)
        self._collection.document(item["id"]).set(item)
        return item

    def list_items(self) -> list[dict[str, Any]]:
        query = self._collection.order_by("createdAt", direction="DESCENDING")
        return [_doc_to_item(doc) for doc in query.stream()]

    def get_item(self, item_id: str) -> dict[str, Any] | None:
        snapshot = self._collection.document(item_id).get()
        if not snapshot.exists:
            return None
        return _doc_to_item(snapshot)

    def delete_item(self, item_id: str) -> bool:
        if self.get_item(item_id) is None:
            return False
        self._collection.document(item_id).delete()
        return True


def get_storage() -> Storage:
    if os.getenv("STORAGE_BACKEND", "").lower() == "firestore":
        return FirestoreStorage()
    return InMemoryStorage()


def _new_item(payload: dict[str, Any]) -> dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    return {
        "id": str(uuid.uuid4()),
        "data": payload,
        "createdAt": now,
        "updatedAt": now,
    }


def _doc_to_item(snapshot: Any) -> dict[str, Any]:
    data = snapshot.to_dict() or {}
    data["id"] = data.get("id", snapshot.id)
    return data
