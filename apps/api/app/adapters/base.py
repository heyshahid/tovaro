from abc import ABC, abstractmethod
from typing import Any


class PlatformAdapter(ABC):
    platform: str
    capabilities: dict[str, Any]

    @abstractmethod
    def connect(self, **kwargs) -> dict[str, Any]:
        """Initiate or complete OAuth connection."""

    @abstractmethod
    def refresh(self, refresh_token: str) -> dict[str, Any]:
        """Refresh OAuth access token."""

    @abstractmethod
    def list_sources(self, access_token: str) -> list[dict[str, Any]]:
        """List channels, pages, or folders."""

    @abstractmethod
    def fetch_new_items(
        self, access_token: str, source_id: str
    ) -> list[dict[str, Any]]:
        """Fetch new items from a source."""

    @abstractmethod
    def publish(self, access_token: str, payload: dict[str, Any]) -> dict[str, Any]:
        """Publish content to destination."""

    @abstractmethod
    def get_status(self, access_token: str) -> dict[str, Any]:
        """Check connection health."""

    @abstractmethod
    def get_metrics(self, access_token: str) -> dict[str, Any]:
        """Fetch account/post metrics."""
