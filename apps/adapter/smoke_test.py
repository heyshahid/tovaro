"""Exercise the two running loopback services using only local SQLite fixtures."""
import json
import os
import sqlite3
import sys
from contextlib import closing, contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

import httpx
from dotenv import dotenv_values

HERE = Path(__file__).resolve().parent
API = HERE.parent / "api"
BASE = "http://127.0.0.1:8010"
ORIGIN = "http://127.0.0.1:8000"


def check(ok, message):
    if not ok:
        raise RuntimeError(message)


def configure():
    api = dotenv_values(API / ".env", interpolate=False)
    adapter = dotenv_values(HERE / ".env", interpolate=False)
    for settings, required in (
        (api, dict(APP_ENV="development", LOCAL_ADAPTER="true",
                   DATABASE_URL="sqlite:///./studio-preview.db",
                   DELIVERY_URL=BASE + "/delivery", VERIFY_URL=BASE + "/verify",
                   AD_SOURCE_URL=BASE + "/ad-source")),
        (adapter, dict(TOVARO_API_URL=ORIGIN, ENABLE_SIMULATION="true",
                       STUB_ACCEPT_DELIVERY="true", STUB_DELIVERABLE="false",
                       ADAPTER_DB="adapter.db")),
    ):
        for key, value in (required | {"LIVE_SENDING_ENABLED": "false"}).items():
            check(settings.get(key) == value, f"Unsafe or missing local setting: {key}")
    for key in ("DELIVERY_TOKEN", "VERIFY_TOKEN", "AD_SOURCE_TOKEN", "EVENT_SECRET"):
        check(api.get(key) and api[key] == adapter.get(key), f"Missing or mismatched {key}")
    # Pin the worker process to the preview DB before importing any API modules.
    os.environ.update({k: api[k] for k in (
        "APP_ENV", "LOCAL_ADAPTER", "DELIVERY_URL", "DELIVERY_TOKEN", "VERIFY_URL",
        "VERIFY_TOKEN", "LIVE_SENDING_ENABLED"
    )})
    os.environ["DATABASE_URL"] = "sqlite:///" + (API / "studio-preview.db").as_posix()
    os.environ.pop("DATABASE_URL_UNPOOLED", None)
    os.environ["AUTO_MIGRATE"] = "false"
    sys.path.insert(0, str(API))
    return api


@contextmanager
def fixture(db):
    workspace, account = str(uuid4()), str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    with db:
        db.execute("INSERT INTO workspaces(id,name,created_at) VALUES(?,?,?)",
                   (workspace, "Adapter smoke test", now))
        db.execute("""INSERT INTO social_accounts
            (id,workspace_id,platform,account_name,handle,connected_at,is_active)
            VALUES(?,?,'instagram','Smoke','@local_fixture',?,0)""", (account, workspace, now))
    try:
        yield workspace, account
    finally:
        with db:
            for table in ("inbox_messages", "threads", "events", "social_accounts"):
                db.execute(f"DELETE FROM {table} WHERE workspace_id=?", (workspace,))
            db.execute("DELETE FROM workspaces WHERE id=?", (workspace,))
        receipts = HERE / "adapter.db"
        if receipts.is_file():
            with closing(sqlite3.connect(receipts)) as store, store:
                store.execute("DELETE FROM receipts WHERE workspace=?", (workspace,))


def run():
    settings = configure()
    from app.worker import deliver
    from app.routes.studio import verification

    def auth(key):
        return {"Authorization": "Bearer " + settings[key]}

    uri = (API / "studio-preview.db").as_uri() + "?mode=rw"
    with (
        closing(sqlite3.connect(uri, uri=True)) as db,
        httpx.Client(base_url=BASE, trust_env=False, timeout=12) as client,
        fixture(db) as (workspace, account),
    ):
        client.get(ORIGIN + "/ready").raise_for_status()
        headers = auth("DELIVERY_TOKEN")
        for kind in ("dm", "comment"):
            event = dict(id=str(uuid4()), workspace=workspace, account=account,
                         thread=str(uuid4()), kind=kind, sender="Local smoke",
                         content="Hello from the Studio 👋")
            for expected in ("received", "duplicate"):
                response = client.post("/simulate-inbound", json=event, headers=headers)
                check(response.status_code == 200 and response.json()["status"] == expected,
                      f"{kind} expected {expected}, got HTTP {response.status_code}")
            count = db.execute("""SELECT count(*) FROM inbox_messages
                WHERE workspace_id=? AND account_id=? AND message_type=? AND content=?""",
                (workspace, account, kind, event["content"])).fetchone()[0]
            check(count == 1, "Expected one persisted inbox message")
            print(f"PASS {kind}: HTTP 200 received, HTTP 200 duplicate, one inbox row")

        key = str(uuid4())
        content = dict(channel="Instagram Reels", text="Fixture only", approved_by="test", scheduled=1)
        # Call the actual worker delivery code once without starting the scheduler.
        state, receipt = deliver(dict(id=key, workspace_id=workspace,
                                      kind="publish", body=json.dumps(content)))
        check(state == "sent" and receipt.startswith("stub-instagram-"), "Expected stub receipt")
        payload = dict(workspace=workspace, kind="publish", content=content)
        headers["Idempotency-Key"] = key
        replay = client.post("/delivery", headers=headers, json=payload)
        check(replay.status_code == 200 and replay.json() == {"delivered": True, "id": receipt},
              "Replay returned a different receipt")
        with closing(sqlite3.connect((HERE / "adapter.db").as_uri() + "?mode=ro", uri=True)) as store:
            count = store.execute("SELECT count(*) FROM receipts WHERE workspace=? AND request_key=?",
                                  (workspace, key)).fetchone()[0]
            check(count == 1, "Expected one delivery receipt")
        print("PASS delivery: worker and replay returned the same stub receipt, one stored")

        email = "fixture@example.com"
        result = client.post("/verify", json={"email": email}, headers=auth("VERIFY_TOKEN"))
        check(result.status_code == 200 and result.json()["deliverable"] is False,
              "Verification must fail closed")
        check(verification(email) == "unconfirmed", "API incorrectly verified a fixture")
        print("PASS verify: deliverable=false, API unconfirmed")
        result = client.get("/ad-source", params={"domain": "example.com"},
                            headers=auth("AD_SOURCE_TOKEN"))
        check(result.status_code == 200 and result.json() == {"active_ads": 0, "traffic": None},
              "Unexpected ad fixture")
        print("PASS ad source: 0 ads, unknown traffic")


if __name__ == "__main__":
    run()
