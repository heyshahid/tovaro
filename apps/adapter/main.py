"""Local integration contract adapter. No live social clients are installed."""
import hashlib
import hmac
import json
import os
import sqlite3
from contextlib import closing
from typing import Annotated, Literal
from uuid import uuid4

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field, StringConstraints, field_validator

app = FastAPI(title="Tovaro integration adapter")
bearer = HTTPBearer(auto_error=False)
Identifier = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=256)]


def authorize(name):
    def check(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)):
        expected = os.getenv(name)
        if not expected:
            raise HTTPException(503, "Adapter credential not configured")
        if not credentials or not hmac.compare_digest(
            credentials.credentials.encode(), expected.encode()
        ):
            raise HTTPException(401, "Invalid bearer token", headers={"WWW-Authenticate": "Bearer"})
    return Depends(check)


class Content(BaseModel):
    channel: Literal["youtube", "instagram", "linkedin", "x", "tiktok", "facebook"]
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100000)]
    approved_by: Identifier
    scheduled: int | str | None = None
    account: Identifier | None = None
    thread: Identifier | None = None

    @field_validator("channel", mode="before")
    @classmethod
    def normalize(cls, value):
        name = str(value).strip().lower()
        return {"youtube shorts": "youtube", "instagram reels": "instagram"}.get(name, name)


class Delivery(BaseModel):
    kind: Literal["publish", "reply"]
    workspace: Identifier
    content: Content


def stub(channel: str):
    # Replace each registry entry with a client that returns a provider receipt
    # only after acceptance and passes the same idempotency key downstream.
    def accept(payload: Delivery, key: str) -> str:
        if os.getenv("STUB_ACCEPT_DELIVERY") != "true":
            raise HTTPException(503, f"{channel} provider not configured")
        return f"stub-{channel}-{uuid4()}"
    return accept


handlers = {name: stub(name) for name in (
    "youtube", "instagram", "linkedin", "x", "tiktok", "facebook"
)}


@app.post("/delivery", dependencies=[authorize("DELIVERY_TOKEN")])
def delivery(payload: Delivery, key: Annotated[Identifier, Header(alias="Idempotency-Key")]):
    raw = json.dumps(payload.model_dump(), sort_keys=True, separators=(",", ":")).encode()
    digest = hashlib.sha256(raw).hexdigest()
    # Keep the local stub acceptance and receipt insert under one writer lock.
    with closing(sqlite3.connect(os.getenv("ADAPTER_DB", "adapter.db"))) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS receipts (
            workspace TEXT NOT NULL, request_key TEXT NOT NULL, digest TEXT NOT NULL,
            receipt TEXT NOT NULL, PRIMARY KEY (workspace, request_key))""")
        db.execute("BEGIN IMMEDIATE")
        row = db.execute(
            "SELECT digest, receipt FROM receipts WHERE workspace=? AND request_key=?",
            (payload.workspace, key),
        ).fetchone()
        if row:
            if row[0] != digest:
                raise HTTPException(409, "Idempotency key reused with different content")
            receipt = row[1]
        else:
            receipt = handlers[payload.content.channel](payload, key)
            if not receipt:
                raise HTTPException(502, "Missing provider receipt")
            db.execute("INSERT INTO receipts VALUES (?,?,?,?)",
                       (payload.workspace, key, digest, receipt))
    return {"delivered": True, "id": receipt}


class Verification(BaseModel):
    email: EmailStr


@app.post("/verify", dependencies=[authorize("VERIFY_TOKEN")])
def verify(payload: Verification):
    # Validation alone never proves mailbox deliverability.
    return {"deliverable": os.getenv("STUB_DELIVERABLE") == "true"}


@app.get("/ad-source", dependencies=[authorize("AD_SOURCE_TOKEN")])
def ad_source(domain: Annotated[Identifier, Query()]):
    traffic = os.getenv("STUB_TRAFFIC", "")
    try:
        count = int(os.getenv("STUB_ACTIVE_ADS", "0"))
        visits = int(traffic) if traffic else None
        if count < 0 or (visits is not None and visits < 0):
            raise ValueError
    except ValueError:
        raise HTTPException(503, "Invalid ad fixture settings") from None
    return {"active_ads": count, "traffic": visits}


class Inbound(BaseModel):
    workspace: Identifier
    account: Identifier
    id: Identifier = Field(default_factory=lambda: str(uuid4()))
    kind: Literal["dm", "comment"] = "dm"
    thread: Identifier = Field(default_factory=lambda: str(uuid4()))
    sender: Identifier = "Studio visitor"
    content: str = Field(default="Can I get the studio checklist?", min_length=1, max_length=10000)


def forward_event(event: Inbound):
    secret = os.getenv("EVENT_SECRET")
    if not secret:
        raise HTTPException(503, "Event signing is not configured")
    raw = event.model_dump_json().encode("utf-8")
    signature = hmac.digest(secret.encode(), raw, "sha256").hex()
    base = os.getenv("TOVARO_API_URL", "http://127.0.0.1:8000").rstrip("/")
    try:
        response = httpx.post(
            base + "/api/v1/events", content=raw, timeout=8, trust_env=False,
            headers={"Content-Type": "application/json", "X-Signature": signature},
        )
        response.raise_for_status()
        result = response.json()
        if not isinstance(result, dict) or result.get("status") not in ("received", "duplicate"):
            raise ValueError
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Tovaro did not acknowledge the event") from None
    return {"id": event.id, "thread": event.thread, "status": result["status"]}


@app.post("/simulate-inbound", dependencies=[authorize("DELIVERY_TOKEN")])
def simulate(event: Inbound):
    if os.getenv("ENABLE_SIMULATION") != "true":
        raise HTTPException(403, "Simulation disabled")
    return forward_event(event)
