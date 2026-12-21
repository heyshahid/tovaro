import secrets, json
from typing import Literal
from fastapi import Depends, HTTPException, APIRouter, Header
from app.db import get_conn
from app.policy import running, safety
from app.security import hash_token
from app.routes.access import access
from app.routes.studio import now, task, Text
from app.routes.auth import require_workspace_role, require_verified_user

router = APIRouter(prefix="/api/v1")


@router.post("/agent/claim")
def claim(p: Text):
    secret = secrets.token_urlsafe(40)
    with get_conn() as db:
        row = db.execute(
            "UPDATE devices SET secret=?,state='active',expires=? WHERE secret=? AND state='pairing' AND expires>? RETURNING id",
            (hash_token(secret), now() + 2592000, hash_token(p.text), now()),
        ).fetchone()
        if not row:
            raise HTTPException(403, "Expired or used code")
    return {"token": secret, "id": row["id"]}


@router.post("/w/{w}/devices/{device}/{action}")
def command(
    w: str,
    device: str,
    action: Literal["screenshot", "time", "stop"],
    review: bool = False,
    uid=Depends(access),
):
    require_workspace_role(w, uid, {"Owner", "Admin"})
    with get_conn() as db:
        if not db.execute(
            "SELECT id FROM devices WHERE workspace_id=? AND id=? AND state='active'",
            (w, device),
        ).fetchone():
            raise HTTPException(404)
        if action == "stop":
            db.execute(
                "UPDATE devices SET state='revoked' WHERE workspace_id=? AND id=?",
                (w, device),
            )
            for item in db.execute(
                "SELECT id,body FROM tasks WHERE workspace_id=? AND kind='device' AND state IN ('draft','approved','confirming')",
                (w,),
            ).fetchall():
                if json.loads(item["body"])["device"] == device:
                    db.execute(
                        "UPDATE tasks SET state='cancelled' WHERE id=? AND state IN ('draft','approved','confirming')",
                        (item["id"],),
                    )
            state = "revoked"
        else:
            require_verified_user(uid)
            running(db, w)
            state = "draft" if review else "approved"
        return {
            "id": task(
                db,
                w,
                "device",
                dict(device=device, action=action, approved_by=uid),
                state,
                now() + 90,
            )
        }


def device(authorization: str = Header()):
    with get_conn() as db:
        row = db.execute(
            "SELECT * FROM devices WHERE secret=? AND state='active' AND expires>?",
            (hash_token(authorization.removeprefix("Bearer ")), now()),
        ).fetchone()
    if not row:
        raise HTTPException(403, "Device stopped")
    return row


@router.get("/agent/poll")
def poll(d=Depends(device)):
    with get_conn() as db:
        if safety(db, d["workspace_id"]).mode == "paused":
            return {}
        db.execute(
            "UPDATE tasks SET state='expired' WHERE workspace_id=? AND kind='device' AND state IN ('draft','approved','confirming') AND due<?",
            (d["workspace_id"], now()),
        )
        for row in db.execute(
            "SELECT id,body FROM tasks WHERE workspace_id=? AND kind='device' AND state='approved' ORDER BY created",
            (d["workspace_id"],),
        ).fetchall():
            body = json.loads(row["body"])
            if (
                body["device"] == d["id"]
                and db.execute(
                    "UPDATE tasks SET state='confirming' WHERE id=? AND state='approved'",
                    (row["id"],),
                ).rowcount
            ):
                return {"id": row["id"], "action": body["action"]}
    return {}


@router.post("/agent/{key}/{state}")
def finish(
    key: str,
    state: Literal["executing", "completed", "denied", "failed"],
    d=Depends(device),
):
    with get_conn() as db:
        if state == "executing":
            running(db, d["workspace_id"])
        old = "executing" if state in ("completed", "failed") else "confirming"
        row = db.execute(
            "SELECT body FROM tasks WHERE workspace_id=? AND kind='device' AND id=?",
            (d["workspace_id"], key),
        ).fetchone()
        if (
            not row
            or json.loads(row["body"])["device"] != d["id"]
            or not db.execute(
                "UPDATE tasks SET state=? WHERE id=? AND state=? AND due>=? AND EXISTS(SELECT id FROM devices WHERE id=? AND state='active')",
                (state, key, old, now(), d["id"]),
            ).rowcount
        ):
            raise HTTPException(409, "Command expired")
    return {"state": state}
