from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException
from app.db import get_conn
from app.models import (
    Workspace,
    WorkspaceCreate,
    SocialAccount,
    SocialAccountCreate,
    InboxMessage,
)
from app.routes.auth import (
    get_current_user_id,
    log_audit,
    require_verified_user,
    require_workspace_role,
)
from app.security import encrypt_secret


router = APIRouter(prefix="/api/v1", tags=["workspaces"])

WRITE_ROLES = {"Owner", "Admin", "Member"}


def _workspace_exists(workspace_id: str) -> bool:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT 1 FROM workspaces WHERE id = ?", (workspace_id,)
        ).fetchone()
        return row is not None


@router.get("/workspaces", response_model=list[Workspace])
def list_workspaces(acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    if not uid:
        raise HTTPException(status_code=401, detail="Authentication required")
    with get_conn() as conn:
        rows = conn.execute(
            """
            SELECT w.id, w.name, w.description, w.created_at,m.role
            FROM workspaces w
            JOIN workspace_members m ON m.workspace_id = w.id
            WHERE m.user_id = ?
            ORDER BY w.created_at ASC
            """,
            (uid,),
        ).fetchall()
        return [Workspace(**dict(r)) for r in rows]


@router.post("/workspaces", response_model=Workspace)
def create_workspace(
    payload: WorkspaceCreate, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    if not uid:
        raise HTTPException(status_code=401, detail="Authentication required")
    now = datetime.now(timezone.utc)
    ws = Workspace(
        id=str(uuid4()),
        name=payload.name,
        description=payload.description,
        created_at=now,
    )
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO workspaces (id, name, description, created_at) VALUES (?, ?, ?, ?)",
            (ws.id, ws.name, ws.description, now.isoformat()),
        )
        conn.execute(
            "INSERT INTO workspace_members (workspace_id, user_id, role, joined_at) VALUES (?, ?, 'Owner', ?)",
            (ws.id, uid, now.isoformat()),
        )
    log_audit(ws.id, uid, "workspace_created", ws.id)
    return ws


@router.get("/workspaces/{workspace_id}/audit-logs")
def get_audit_logs(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid, {"Owner"})
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, user_id, action, resource, created_at FROM audit_logs WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 100",
            (workspace_id,),
        ).fetchall()
        return [dict(r) for r in rows]


@router.get("/workspaces/{workspace_id}/jobs")
def get_jobs(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid, {"Owner"})
    with get_conn() as db:
        records = [
            dict(i)
            for i in db.execute(
                "SELECT id,state,kind,due,result,tries FROM tasks WHERE workspace_id=? ORDER BY created DESC LIMIT 100",
                (workspace_id,),
            ).fetchall()
        ]
    return {
        "scheduled": [i for i in records if i["state"] in ("queued", "deferred")],
        "history": [i for i in records if i["state"] not in ("queued", "deferred")],
    }


@router.post("/workspaces/{workspace_id}/agent/pair")
def create_agent_pairing_code(
    workspace_id: str, acc_session: str | None = Cookie(default=None)
):
    import secrets

    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid, WRITE_ROLES)
    import time
    from app.security import hash_token

    require_verified_user(uid)
    require_workspace_role(workspace_id, uid, {"Owner", "Admin"})
    code = secrets.token_urlsafe(18)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO devices VALUES(?,?,?,?,'pairing')",
            (str(uuid4()), workspace_id, hash_token(code), int(time.time()) + 300),
        )
    log_audit(workspace_id, uid or "", "desktop_agent_pair_code", "issued")
    return {"pairing_code": code, "expires_in_seconds": 300}


@router.get("/workspaces/{workspace_id}/accounts", response_model=list[SocialAccount])
def list_social_accounts(
    workspace_id: str, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, platform, account_name, handle, connected_at, is_active FROM social_accounts WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchall()
        return [SocialAccount(**dict(r)) for r in rows]


@router.post("/accounts", response_model=SocialAccount)
def connect_social_account(
    payload: SocialAccountCreate, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    require_workspace_role(payload.workspace_id, uid, WRITE_ROLES)
    require_verified_user(uid)
    now = datetime.now(timezone.utc)
    acc = SocialAccount(
        id=str(uuid4()),
        workspace_id=payload.workspace_id,
        platform=payload.platform,
        account_name=payload.account_name,
        handle=payload.handle,
        access_token=None,
        connected_at=now,
        is_active=False,
    )
    enc_tok = encrypt_secret(payload.access_token) if payload.access_token else None
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO social_accounts (id, workspace_id, platform, account_name, handle, access_token_enc, connected_at, is_active,status) VALUES (?, ?, ?, ?, ?, ?, ?, ?,'registered')",
            (
                acc.id,
                acc.workspace_id,
                acc.platform.value,
                acc.account_name,
                acc.handle,
                enc_tok,
                now.isoformat(),
                0,
            ),
        )
    log_audit(acc.workspace_id, uid or "", "account_connected", acc.id)
    return acc


@router.get("/workspaces/{workspace_id}/inbox", response_model=list[InboxMessage])
def get_unified_inbox(
    workspace_id: str, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, account_id, platform, sender, message_type, content, is_read, received_at FROM inbox_messages WHERE workspace_id = ? ORDER BY received_at DESC",
            (workspace_id,),
        ).fetchall()
        return [InboxMessage(**dict(r)) for r in rows]


@router.post("/inbox", response_model=InboxMessage)
def add_inbox_message(
    payload: InboxMessage, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    require_workspace_role(payload.workspace_id, uid, WRITE_ROLES)
    with get_conn() as conn:
        if not conn.execute(
            "SELECT id FROM social_accounts WHERE id=? AND workspace_id=? AND platform=?",
            (payload.account_id, payload.workspace_id, payload.platform.value),
        ).fetchone():
            raise HTTPException(403, "Account mismatch")
        conn.execute(
            "INSERT INTO threads(workspace_id,id) VALUES(?,?)",
            (payload.workspace_id, payload.id),
        )
        conn.execute(
            "INSERT INTO inbox_messages (id, workspace_id, account_id, platform, sender, message_type, content, is_read, received_at,thread_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?,?)",
            (
                payload.id,
                payload.workspace_id,
                payload.account_id,
                payload.platform.value,
                payload.sender,
                payload.message_type,
                payload.content,
                1 if payload.is_read else 0,
                payload.received_at.isoformat(),
                payload.id,
            ),
        )
    return payload


@router.patch("/inbox/{message_id}/read", response_model=InboxMessage)
def mark_message_read(message_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, workspace_id, account_id, platform, sender, message_type, content, is_read, received_at FROM inbox_messages WHERE id = ?",
            (message_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Message not found")
        require_workspace_role(row["workspace_id"], uid, WRITE_ROLES)
        conn.execute(
            "UPDATE inbox_messages SET is_read = 1 WHERE id = ?", (message_id,)
        )
        data = dict(row)
        data["is_read"] = True
        return InboxMessage(**data)
