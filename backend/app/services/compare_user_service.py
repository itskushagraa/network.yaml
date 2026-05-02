import json
import os
import urllib.error
import urllib.request
from typing import Any

from fastapi import HTTPException, status

from app.models.requests import CompareUsersRequest
from app.services.storage import Storage
from app.services.user_service import UserService
from app.utilities.constants import USER_PROFILE_FIELDS
from app.utilities.exceptions import RecordNotFoundError


class CompareUserService:
    def __init__(self, storage: Storage):
        self.storage = storage
        self.user_service = UserService(storage)
        self.llm_api_key = os.getenv("LLM_API_KEY") or os.getenv("OPENAI_API_KEY")
        self.llm_api_url = (
            os.getenv("LLM_API_URL")
            or os.getenv("OPENAI_API_URL")
            or "https://api.openai.com/v1/chat/completions"
        )
        self.llm_model = os.getenv("LLM_MODEL") or os.getenv("OPENAI_MODEL") or "gpt-4o-mini"

    def compare_users(self, request: CompareUsersRequest) -> dict[str, Any]:
        user_a = self.user_service.get_user_by_email(request.user_a_email)
        user_b = self.user_service.get_user_by_email(request.user_b_email)

        if user_a is None:
            raise RecordNotFoundError(f"User with email {request.user_a_email} not found")
        if user_b is None:
            raise RecordNotFoundError(f"User with email {request.user_b_email} not found")

        return {
            "user_a_email": request.user_a_email,
            "user_b_email": request.user_b_email,
            "summary": self._compare_with_llm(user_a, user_b),
        }

    def _compare_with_llm(self, user_a: dict[str, Any], user_b: dict[str, Any]) -> str:
        if not self.llm_api_key:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="LLM API key is not configured.",
            )

        request = urllib.request.Request(
            self.llm_api_url,
            data=json.dumps(self._llm_payload(user_a, user_b)).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {self.llm_api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=20) as response:
                payload = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8") or str(exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"LLM request failed: {detail}",
            ) from exc
        except urllib.error.URLError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"LLM request failed: {exc.reason}",
            ) from exc
        except json.JSONDecodeError as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="LLM returned an invalid JSON response.",
            ) from exc

        try:
            summary = payload["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="LLM response did not include a summary.",
            ) from exc

        return _single_line(summary)

    def _llm_payload(self, user_a: dict[str, Any], user_b: dict[str, Any]) -> dict[str, Any]:
        return {
            "model": self.llm_model,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You compare Local Branch user profiles. "
                        "Return exactly one concise sentence and no markdown."
                    ),
                },
                {
                    "role": "user",
                    "content": self._build_prompt(user_a, user_b),
                },
            ],
            "temperature": 0.2,
        }

    def _build_prompt(self, user_a: dict[str, Any], user_b: dict[str, Any]) -> str:
        payload = {
            "user_a": _profile_for_llm(user_a),
            "user_b": _profile_for_llm(user_b),
        }
        return (
            "Compare these two users and summarize the main differences in one line. Make the line funny and use tech/cloud references. To appeal to an a developer audience.\n\n"
            f"{json.dumps(payload, ensure_ascii=True, indent=2)}"
        )


def _profile_for_llm(user: dict[str, Any]) -> dict[str, Any]:
    fields = ["id", "email", *USER_PROFILE_FIELDS, "events_attended"]
    return {field: user.get(field) for field in fields}


def _single_line(value: str) -> str:
    return " ".join(str(value).strip().split())
