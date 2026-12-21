"""X API v2. User-context OAuth token required."""
import os
from .common import Prepared, Preview, gate, post, public_parent, receipt


def prepare(payload, key):
    blocked = gate(payload, "X_ACCESS_TOKEN")
    if blocked:
        return blocked
    data = {"text": payload.content.text}
    if payload.kind == "reply":
        parent = public_parent(payload.content, "post", r"[0-9]{1,20}")
        if not parent:
            return Preview("public_post_required")
        data["reply"] = {"in_reply_to_tweet_id": parent}

    def send():
        response = post("https://api.x.com/2/tweets", os.environ["X_ACCESS_TOKEN"], json=data)
        return receipt(response.json()["data"]["id"])

    return Prepared(send)
