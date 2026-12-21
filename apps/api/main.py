"""ASGI entrypoint for the Vercel FastAPI service."""

from app.main import app

__all__ = ["app"]
