"""LinkedIn Posts API. Comments use a different API and are not dispatched here."""
import os
import re
from .common import Prepared, Preview, gate, post, receipt


def prepare(payload, key):
    blocked = gate(payload, "LINKEDIN_ACCESS_TOKEN", "LINKEDIN_AUTHOR_URN", "LINKEDIN_VERSION")
    if blocked:
        return blocked
    if payload.kind != "publish":
        return Preview("unsupported_reply")
    author = os.environ["LINKEDIN_AUTHOR_URN"]
    version = os.environ["LINKEDIN_VERSION"]
    if not (re.fullmatch(r"urn:li:(person|organization):[A-Za-z0-9_-]+", author)
            and re.fullmatch(r"[0-9]{4}(0[1-9]|1[0-2])", version)):
        return Preview("invalid_linkedin_settings")

    def send():
        response = post(
            "https://api.linkedin.com/rest/posts", os.environ["LINKEDIN_ACCESS_TOKEN"],
            headers={"LinkedIn-Version": version, "X-Restli-Protocol-Version": "2.0.0"},
            json={"author": author, "commentary": payload.content.text,
                  "visibility": "PUBLIC", "lifecycleState": "PUBLISHED",
                  "distribution": {"feedDistribution": "MAIN_FEED",
                                   "targetEntities": [], "thirdPartyDistributionChannels": []}},
        )
        if response.status_code != 201:
            raise ValueError("Post not confirmed")
        return receipt(response.headers.get("x-restli-id"))

    return Prepared(send)
