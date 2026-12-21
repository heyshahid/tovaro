"""Facebook Pages and Instagram Graph API using a Page access token."""
import hmac
import os
import re
from .common import Prepared, Preview, gate, post, public_parent, receipt


def verify_webhook(raw: bytes, signature: str | None) -> bool:
    """Validate X-Hub-Signature-256 against the unmodified request body."""
    secret = os.getenv("META_APP_SECRET")
    if not secret or not secret.strip() or not isinstance(signature, str):
        return False
    if not re.fullmatch(r"sha256=[0-9a-f]{64}", signature):
        return False
    expected = "sha256=" + hmac.digest(secret.encode(), raw, "sha256").hex()
    return hmac.compare_digest(expected, signature)


def prepare(payload, key, *, container_id=None):
    """An optional trusted media stage may supply a ready IG container with caption."""
    instagram = payload.content.channel == "instagram"
    owner = "INSTAGRAM_USER_ID" if instagram else "FACEBOOK_PAGE_ID"
    blocked = gate(payload, "META_PAGE_ACCESS_TOKEN", "META_GRAPH_VERSION", owner)
    if blocked:
        return blocked
    version, page = os.environ["META_GRAPH_VERSION"], os.environ[owner]
    if not re.fullmatch(r"v[0-9]+\.0", version) or not re.fullmatch(r"[0-9]+", page):
        return Preview("invalid_meta_settings")
    fields = {"message": payload.content.text}
    if payload.kind == "reply":
        parent = public_parent(payload.content, "comment", r"[0-9]+(?:_[0-9]+)?")
        if not parent:
            return Preview("public_comment_required")
        path = parent + ("/replies" if instagram else "/comments")
    elif instagram:
        if not container_id or not re.fullmatch(r"[0-9]+", container_id):
            return Preview("instagram_container_required")
        path, fields = page + "/media_publish", {"creation_id": container_id}
    else:
        path = page + "/feed"

    def send():
        response = post(f"https://graph.facebook.com/{version}/{path}",
                        os.environ["META_PAGE_ACCESS_TOKEN"], data=fields)
        return receipt(response.json()["id"])

    return Prepared(send)
