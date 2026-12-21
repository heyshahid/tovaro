"""Channel registry. TikTok remains a local stub."""
from . import linkedin, meta, x, youtube
from .common import Preview


def tiktok(payload, key):
    return Preview("provider_unavailable")


handlers = {
    "youtube": youtube.prepare,
    "facebook": meta.prepare,
    "instagram": meta.prepare,
    "linkedin": linkedin.prepare,
    "x": x.prepare,
    "tiktok": tiktok,
}
