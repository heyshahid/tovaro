import json, os
from typing import Literal
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from app.db import get_conn
from app.policy import (
    AgentConfig,
    Safety,
    safety,
    running,
    working,
    matches,
    reply_text,
)
from app.routes.access import access, plan
from app.routes.auth import require_workspace_role, require_verified_user, log_audit
from app.routes.billing import limits
from app.routes.automations import list_rules
from app.routes.studio import now, read, live, task

router = APIRouter(prefix="/api/v1/w/{w}")
admins = {"Owner", "Admin"}


@router.get("/command")
def snapshot(w: str, uid=Depends(access)):
    data = read(w, uid)
    for item in data["tasks"]:
        if (
            item["kind"] == "device"
            and item["state"] in ("approved", "draft", "confirming")
            and item["due"] < now()
        ):
            item["state"] = "expired"
    with get_conn() as db:
        tier = plan(db, w)["tier"]
        role = require_workspace_role(w, uid)
        history = (
            [
                dict(row)
                for row in db.execute(
                    "SELECT id,action,created_at,resource FROM audit_logs WHERE workspace_id=? ORDER BY created_at DESC LIMIT 40",
                    (w,),
                ).fetchall()
            ]
            if role == "Owner"
            else []
        )
        model = db.execute(
            "SELECT provider,model FROM ai_settings WHERE workspace_id=?", (w,)
        ).fetchone()
        used = db.execute(
            "SELECT COUNT(*) AS n FROM tasks WHERE workspace_id=? AND kind='publish' AND state NOT IN ('draft','declined') AND created>=?",
            (w, now() - 2592000),
        ).fetchone()["n"]
        return dict(
            **data,
            rules=list_rules(db, w),
            history=history,
            policy=safety(db, w),
            tier=tier,
            quota=limits[tier],
            used=used,
            role=role,
            model=dict(model) if model else None,
            cap=min(30, max(1, int(os.getenv("DAILY_MAIL_LIMIT", "25")))),
            members=[
                dict(i)
                for i in db.execute(
                    "SELECT u.id,u.name FROM workspace_members m JOIN users u ON m.user_id=u.id WHERE m.workspace_id=? AND m.role IN ('Owner','Admin','Member')",
                    (w,),
                ).fetchall()
            ],
        )


@router.post("/safety")
def configure(w: str, p: Safety, uid=Depends(access)):
    require_workspace_role(w, uid, admins)
    if p.quiet and p.quiet_start == p.quiet_end:
        raise HTTPException(422, "Choose different quiet hours")
    with get_conn() as db:
        db.execute(
            "INSERT INTO supervisor_policy VALUES(?,?) ON CONFLICT(workspace_id) DO UPDATE SET policy=excluded.policy",
            (w, p.model_dump_json()),
        )
        if p.mode == "paused":
            db.execute(
                "INSERT INTO switches VALUES(?,1) ON CONFLICT(workspace_id) DO UPDATE SET paused=1",
                (w,),
            )
    log_audit(w, uid, "safety_changed", p.mode)
    return p


@router.post("/review/{key}/{decision}")
def review(
    w: str, key: str, decision: Literal["approve", "decline"], uid=Depends(access)
):
    with get_conn() as db:
        row = db.execute(
            "SELECT * FROM tasks WHERE id=? AND workspace_id=? AND state='draft'",
            (key, w),
        ).fetchone()
        if not row:
            raise HTTPException(409, "Already handled or unavailable")
        kind = row["kind"]
        if kind in ("batch", "device"):
            require_workspace_role(w, uid, admins)
        state = "declined"
        body = json.loads(row["body"])
        if decision == "approve":
            running(db, w)
            require_verified_user(uid)
            if kind == "device":
                if (
                    row["due"] < now()
                    or not db.execute(
                        "SELECT id FROM devices WHERE workspace_id=? AND id=? AND state='active' AND expires>?",
                        (w, body["device"], now()),
                    ).fetchone()
                ):
                    raise HTTPException(409, "Command expired or revoked")
                state = "approved"
            elif kind == "batch":
                if (
                    not live()
                    or not db.execute(
                        "SELECT paused FROM switches WHERE workspace_id=? AND paused=0",
                        (w,),
                    ).fetchone()
                ):
                    raise HTTPException(409, "Outreach is disabled or paused")
                state = "approved"
            else:
                raise HTTPException(409, "Use scheduled approval")
            body["approved_by"] = uid
        if not db.execute(
            "UPDATE tasks SET state=?,body=? WHERE id=? AND workspace_id=? AND state='draft'",
            (state, json.dumps(body), key, w),
        ).rowcount:
            raise HTTPException(409, "Already reviewed")
        if kind == "batch" and state == "approved":
            for address in body["recipients"]:
                task(
                    db,
                    w,
                    "mail",
                    dict(
                        email=address,
                        subject=body["subject"],
                        text=body["text"],
                        batch=key,
                    ),
                    "queued",
                )
    log_audit(w, uid, kind + "_" + state, key)
    return {"state": state}


class Trial(BaseModel):
    text: str = Field(min_length=1, max_length=6000)
    channel: str = Field(min_length=1, max_length=30)


@router.post("/run/{rule}")
def run(w: str, rule: str, p: Trial, uid=Depends(access)):
    require_verified_user(uid)
    with get_conn() as db:
        running(db, w)
        row = db.execute(
            "SELECT * FROM automations WHERE workspace_id=? AND id=?", (w, rule)
        ).fetchone()
        if not row:
            raise HTTPException(404, "Unknown workflow")
        cfg = AgentConfig.model_validate_json(row["config"])
        if not matches(cfg, p.channel):
            raise HTTPException(409, "Channel excluded by this rule")
        if not row["is_active"] or not working(cfg):
            raise HTTPException(409, "Rule disabled or outside working hours")
        key = task(db, w, "trial", dict(rule=rule, channel=p.channel), "running")
    try:
        suggestion = reply_text(w, cfg, p.text)
    except Exception:
        with get_conn() as db:
            db.execute("UPDATE tasks SET state='failed' WHERE id=?", (key,))
        raise HTTPException(502, "Check model settings and provider availability")
    with get_conn() as db:
        db.execute(
            "UPDATE tasks SET state='complete', result='Review only' WHERE id=?", (key,)
        )
        db.execute(
            "UPDATE automations SET runs_count=runs_count+1 WHERE workspace_id=? AND id=?",
            (w, rule),
        )
    return {
        "suggestion": suggestion,
        "outcome": "Review only · no message sent",
        "id": key,
    }
