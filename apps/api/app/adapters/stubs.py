from typing import Any
from app.adapters.base import PlatformAdapter


class StubAdapter(PlatformAdapter):
    def __init__(
        self, platform: str, role: str = "both", media: list[str] | None = None
    ):
        self.platform = platform
        self.capabilities = {
            "role": role,
            "media": media or ["video", "photo"],
            "implemented": False,
        }

    def connect(self, **kwargs) -> dict[str, Any]:
        return {
            "status": "not_available_yet",
            "detail": f"{self.platform} is not available yet.",
        }

    def refresh(self, refresh_token: str) -> dict[str, Any]:
        return {"status": "not_available_yet"}

    def list_sources(self, access_token: str) -> list[dict[str, Any]]:
        return []

    def fetch_new_items(
        self, access_token: str, source_id: str
    ) -> list[dict[str, Any]]:
        return []

    def publish(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        return {"status": "not_available_yet"}

    def get_status(self, access_token: str) -> dict[str, Any]:
        return {"status": "not_available_yet"}

    def get_metrics(self, access_token: str) -> dict[str, Any]:
        return {}


STUB_PLATFORMS = [
    ("facebook", "both", ["video", "photo"]),
    ("instagram", "both", ["video", "photo", "story"]),
    ("tiktok", "both", ["video"]),
    ("linkedin", "destination", ["video", "photo", "text"]),
    ("x", "destination", ["video", "photo", "text"]),
    ("pinterest", "destination", ["photo", "video"]),
    ("whatsapp", "destination", ["text", "photo"]),
    ("google_drive", "both", ["video", "photo", "audio"]),
    ("dropbox", "both", ["video", "photo", "audio"]),
]
