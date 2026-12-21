"""
Plugin SDK Adapter Template
Copy this file to `apps/api/app/adapters/<platform>.py` and implement each method.
"""

from typing import Any
from app.adapters.base import PlatformAdapter


class CustomPlatformAdapter(PlatformAdapter):
    platform = "custom_platform"
    capabilities = {
        "role": "both",  # source | destination | both
        "media": ["video", "photo"],
        "implemented": True,
    }

    def connect(self, **kwargs) -> dict[str, Any]:
        raise NotImplementedError

    def refresh(self, refresh_token: str) -> dict[str, Any]:
        raise NotImplementedError

    def list_sources(self, access_token: str) -> list[dict[str, Any]]:
        return []

    def fetch_new_items(
        self, access_token: str, source_id: str
    ) -> list[dict[str, Any]]:
        return []

    def publish(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError

    def get_status(self, access_token: str) -> dict[str, Any]:
        return {"status": "connected"}

    def get_metrics(self, access_token: str) -> dict[str, Any]:
        return {}
