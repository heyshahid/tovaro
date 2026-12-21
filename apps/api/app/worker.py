"""Run one scheduler per deployment. SQL owns durable job state."""

import json, os
import httpx
from apscheduler.schedulers.blocking import BlockingScheduler
from app.policy import AgentConfig, working, matches, reply_text, safety, within
from app.db import get_conn, init_db
from app.mail import send, SITE
from app.routes.studio import verification, sign, now, adapter, live, local_adapter


def deliver(row):
    w, key, kind = row["workspace_id"], row["id"], row["kind"]
    body = json.loads(row["body"])
    with get_conn() as db:
        policy = safety(db, w)
    if policy.mode == "paused":
        return "deferred", "Workspace paused"
    if (
        kind in ("mail", "publish", "reply")
        and policy.quiet
        and within(policy.quiet_start, policy.quiet_end)
    ):
        return "deferred", "Quiet hours"
    if kind == "suggest":
        with get_conn() as db:
            rule = db.execute(
                "SELECT config FROM automations WHERE id=? AND workspace_id=? AND is_active=1",
                (body["rule"], w),
            ).fetchone()
            if not rule:
                return "cancelled", "Rule disabled"
            cfg = AgentConfig.model_validate_json(rule["config"])
            if not matches(cfg, body["channel"]):
                return "cancelled", "Channel disabled"
            if not working(cfg):
                return "deferred", "Outside working hours"
            messages = db.execute(
                "SELECT content FROM inbox_messages WHERE workspace_id=? AND thread_id=? ORDER BY received_at DESC LIMIT 8",
                (w, body["thread"]),
            ).fetchall()
        if not messages:
            return "cancelled", "Deleted conversation"
        body["text"] = reply_text(
            w,
            cfg,
            "\n".join(m["content"] for m in reversed(messages)),
        )
        with get_conn() as db:
            if db.execute(
                "UPDATE tasks SET kind='reply',body=?,state='draft' WHERE workspace_id=? AND id=? AND state='running'",
                (json.dumps(body), w, key),
            ).rowcount:
                db.execute(
                    "UPDATE automations SET runs_count=runs_count+1 WHERE workspace_id=? AND id=?",
                    (w, body["rule"]),
                )
        return "draft", "Review required"
    if kind == "verify":
        stage = verification(body["email"])
        with get_conn() as db:
            db.execute(
                "UPDATE leads SET stage=?,verified=? WHERE workspace_id=? AND id=? AND NOT EXISTS (SELECT 1 FROM blocks WHERE workspace_id=? AND email=?)",
                (stage, int(stage == "verified"), w, body["lead"], w, body["email"]),
            )
        return "complete", stage
    if kind == "mail":
        if not live():
            return "blocked", "Sending disabled"
        with get_conn() as db:
            if not db.execute(
                "SELECT paused FROM switches WHERE workspace_id=? AND paused=0", (w,)
            ).fetchone():
                return "deferred", "Paused"
            if not db.execute(
                "SELECT id FROM leads WHERE workspace_id=? AND contact_email=? AND verified=1 AND NOT EXISTS(SELECT 1 FROM blocks WHERE workspace_id=? AND email=?)",
                (w, body["email"], w, body["email"]),
            ).fetchone():
                return "blocked", "Suppressed"
            # Reserve before SMTP. Never retry an ambiguous SMTP acceptance.
            limit = max(1, min(int(os.getenv("DAILY_MAIL_LIMIT", "25")), policy.limit))
            for slot in range(limit):
                if db.execute(
                    "INSERT INTO events VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
                    (f"mail:{now() // 86400}:{slot}", "mailbox", "mail_slot", now()),
                ).rowcount:
                    break
            else:
                return "deferred", "Daily limit"
        link = f"{SITE}/api/v1/unsubscribe/{key}/{sign(key)}"
        send(
            body["email"],
            body["subject"],
            body["text"] + "\n\nUnsubscribe: " + link,
            link,
            "<" + key + "@" + os.environ["MAIL_FROM"].split("@")[-1] + ">",
        )
    else:
        if not adapter():
            return "blocked", "Delivery unavailable"
        if kind == "reply":
            with get_conn() as db:
                thread = db.execute(
                    "SELECT external_id FROM threads WHERE workspace_id=? AND id=?",
                    (w, body["thread"]),
                ).fetchone()
                if not thread or not thread["external_id"]:
                    return "blocked", "Missing provider thread"
                body["thread"] = thread["external_id"]
        result = (
            httpx.post(
                os.environ["DELIVERY_URL"],
                trust_env=not local_adapter(),
                json=dict(kind=kind, workspace=w, content=body),
                headers={
                    "Authorization": "Bearer " + os.environ["DELIVERY_TOKEN"],
                    "Idempotency-Key": key,
                },
                timeout=25,
            )
            .raise_for_status()
            .json()
        )
        if not result.get("delivered") or not result.get("id"):
            raise ValueError("Missing receipt")
        return "sent", str(result["id"])
    return "sent", "SMTP accepted"


def tick(scope=""):
    with get_conn() as db:
        db.execute(
            "UPDATE tasks SET state=CASE WHEN kind='mail' THEN 'review' ELSE 'queued' END WHERE state='running' AND due<? AND (?='' OR workspace_id=?)",
            (now() - 600, scope, scope),
        )
        row = db.execute(
            "UPDATE tasks SET state='running',tries=tries+1,due=? WHERE id=(SELECT id FROM tasks WHERE state IN ('queued','deferred') AND kind IN ('publish','reply','mail','verify','suggest') AND due<=? AND (?='' OR workspace_id=?) ORDER BY due LIMIT 1) AND state IN ('queued','deferred') RETURNING *",
            (now(), now(), scope, scope),
        ).fetchone()
    if not row:
        return
    try:
        state, result = deliver(row)
    except Exception as exc:
        state = (
            "review"
            if row["kind"] == "mail"
            else "failed"
            if row["tries"] >= 4
            else "queued"
        )
        result = type(exc).__name__
    due = now() + (
        300
        if state == "deferred"
        else 15 * 2 ** min(row["tries"], 5)
        if state == "queued"
        else 0
    )
    with get_conn() as db:
        db.execute(
            "UPDATE tasks SET state=?,result=?,due=? WHERE id=? AND state='running'",
            (state, result, due, row["id"]),
        )


if __name__ == "__main__" and os.getenv("VERCEL") != "1":
    if os.getenv("AUTO_MIGRATE", "true") == "true":
        init_db()
    scheduler = BlockingScheduler(timezone="UTC")
    scheduler.add_job(tick, "interval", seconds=2, max_instances=1, coalesce=True)
    scheduler.start()
