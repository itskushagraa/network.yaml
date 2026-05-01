"""Utility helper functions"""
import os
from typing import Any


def csv_env(name: str, default: str = "") -> list[str]:
    """Parse comma-separated environment variable into list"""
    value = os.getenv(name, default)
    return [item.strip() for item in value.split(",") if item.strip()]


def get_env_bool(name: str, default: bool = False) -> bool:
    """Get boolean value from environment variable"""
    value = os.getenv(name, str(default)).lower()
    return value in ("true", "1", "yes", "on")


def safe_get(data: dict[str, Any], key: str, default: Any = None) -> Any:
    """Safely get value from dictionary"""
    return data.get(key, default)


def validate_required(data: dict[str, Any], required_fields: list[str]) -> None:
    """Validate that required fields are present in data"""
    missing = [field for field in required_fields if field not in data]
    if missing:
        raise ValueError(f"Missing required fields: {', '.join(missing)}")