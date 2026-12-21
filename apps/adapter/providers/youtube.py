"""YouTube Data API v3 comment replies and private MP4 upload interface."""
import json
import os
from uuid import uuid4
from .common import Prepared, Preview, gate, post, public_parent, receipt


def prepare(payload, key, *, video: bytes | None = None):
    """Only accept media from a trusted local integration, never a caller-supplied URL."""
    blocked = gate(payload, "YOUTUBE_ACCESS_TOKEN")
    if blocked:
        return blocked
    token = os.environ["YOUTUBE_ACCESS_TOKEN"]
    if payload.kind == "reply":
        parent = public_parent(payload.content, "comment", r"[A-Za-z0-9_-]{1,200}")
        if not parent:
            return Preview("public_comment_required")

        def reply():
            response = post("https://youtube.googleapis.com/youtube/v3/comments",
                            token, params={"part": "snippet"},
                            json={"snippet": {"parentId": parent,
                                              "textOriginal": payload.content.text}})
            return receipt(response.json()["id"])

        return Prepared(reply)

    if not video:
        return Preview("video_required")

    def upload():
        boundary = uuid4().hex
        metadata = {"snippet": {"title": payload.content.text.splitlines()[0][:100],
                                "description": payload.content.text},
                    "status": {"privacyStatus": "private"}}
        body = (f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n"
                f"{json.dumps(metadata)}\r\n--{boundary}\r\nContent-Type: video/mp4\r\n\r\n")
        response = post(
            "https://www.googleapis.com/upload/youtube/v3/videos", token,
            params={"uploadType": "multipart", "part": "snippet,status"},
            headers={"Content-Type": "multipart/related; boundary=" + boundary},
            content=body.encode() + video + f"\r\n--{boundary}--\r\n".encode(),
        )
        return receipt(response.json()["id"])

    return Prepared(upload)
