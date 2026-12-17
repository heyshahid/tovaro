import os
from typing import Any
import httpx
from app.adapters.base import PlatformAdapter

YOUTUBE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
YOUTUBE_TOKEN_URL = "https://oauth2.googleapis.com/token"
YOUTUBE_REVOKE_URL = "https://oauth2.googleapis.com/revoke"
YOUTUBE_READONLY_SCOPE = "https://www.googleapis.com/auth/youtube.readonly"
YOUTUBE_DAILY_QUOTA = 10_000


class YouTubeAdapter(PlatformAdapter):
    platform = "youtube"
    capabilities = {
        "role": "both",
        "media": ["video"],
        "implemented": True,
        "scopes": [
            {
                "scope": YOUTUBE_READONLY_SCOPE,
                "reason": "Read your YouTube channel info and playlists as workflow sources.",
            }
        ],
    }

    def connect(self, **kwargs) -> dict[str, Any]:
        code = kwargs["code"]
        code_verifier = kwargs["code_verifier"]
        client_id = os.getenv("YOUTUBE_CLIENT_ID", "")
        client_secret = os.getenv("YOUTUBE_CLIENT_SECRET", "")
        redirect_uri = os.getenv(
            "YOUTUBE_REDIRECT_URI",
            "http://localhost:8000/api/v1/connections/youtube/callback",
        )
        res = httpx.post(
            YOUTUBE_TOKEN_URL,
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "code": code,
                "code_verifier": code_verifier,
                "grant_type": "authorization_code",
                "redirect_uri": redirect_uri,
            },
            timeout=10,
        )
        res.raise_for_status()
        return res.json()

    def refresh(self, refresh_token: str) -> dict[str, Any]:
        client_id = os.getenv("YOUTUBE_CLIENT_ID", "")
        client_secret = os.getenv("YOUTUBE_CLIENT_SECRET", "")
        res = httpx.post(
            YOUTUBE_TOKEN_URL,
            data={
                "client_id": client_id,
                "client_secret": client_secret,
                "refresh_token": refresh_token,
                "grant_type": "refresh_token",
            },
            timeout=10,
        )
        res.raise_for_status()
        return res.json()

    def revoke(self, token: str) -> bool:
        try:
            res = httpx.post(YOUTUBE_REVOKE_URL, params={"token": token}, timeout=5)
            return res.status_code in (200, 400)
        except Exception:
            return False

    def list_sources(self, access_token: str) -> list[dict[str, Any]]:
        return []

    def fetch_new_items(self, access_token: str, source_id: str) -> list[dict[str, Any]]:
        return []

    def publish(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError("YouTube upload scope will be added in Phase C.")

    def get_status(self, access_token: str) -> dict[str, Any]:
        return {"status": "connected"}

    def get_metrics(self, access_token: str) -> dict[str, Any]:
        return {"quota_limit": YOUTUBE_DAILY_QUOTA}
