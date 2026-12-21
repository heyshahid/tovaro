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
        "role": "source",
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
            res = httpx.post(YOUTUBE_REVOKE_URL, data={"token": token}, timeout=5)
            return res.status_code in (200, 400)
        except Exception:
            return False

    def list_sources(self, access_token: str) -> list[dict[str, Any]]:
        result = (
            httpx.get(
                "https://www.googleapis.com/youtube/v3/channels",
                params={"part": "contentDetails,snippet", "mine": "true"},
                headers={"Authorization": "Bearer " + access_token},
                timeout=10,
            )
            .raise_for_status()
            .json()
        )
        return [
            {
                "id": c["contentDetails"]["relatedPlaylists"]["uploads"],
                "title": c["snippet"]["title"],
            }
            for c in result.get("items", [])
        ]

    def fetch_new_items(
        self, access_token: str, source_id: str
    ) -> list[dict[str, Any]]:
        result = (
            httpx.get(
                "https://www.googleapis.com/youtube/v3/playlistItems",
                params={"part": "snippet", "playlistId": source_id, "maxResults": 25},
                headers={"Authorization": "Bearer " + access_token},
                timeout=10,
            )
            .raise_for_status()
            .json()
        )
        entries = []
        for item in result.get("items", []):
            s = item["snippet"]
            video = s["resourceId"]["videoId"]
            entries.append(
                dict(
                    source_item_id=video,
                    title=s["title"],
                    caption=s.get("description", ""),
                    source_url="https://www.youtube.com/watch?v=" + video,
                )
            )
        return entries

    def publish(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        raise PermissionError(
            "Read-only YouTube connection. Publishing requires a configured delivery adapter."
        )

    def get_status(self, access_token: str) -> dict[str, Any]:
        return {"status": "connected"}

    def get_metrics(self, access_token: str) -> dict[str, Any]:
        return {"quota_limit": YOUTUBE_DAILY_QUOTA}
