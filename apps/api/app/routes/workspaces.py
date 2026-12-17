from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException
from app.db import get_conn, init_db
from app.models import (
    Workspace,
    WorkspaceCreate,
    SocialAccount,
    SocialAccountCreate,
    InboxMessage,
)
from app.routes.auth import get_current_user_id, log_audit, require_verified_user, require_workspace_role
from app.security import encrypt_secret
from app.jobs import JOB_HISTORY, list_scheduled_jobs

init_db()

router = APIRouter(prefix="/api/v1", tags=["workspaces"])

WRITE_ROLES = {"Owner", "Admin", "Editor"}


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
            SELECT w.id, w.name, w.description, w.created_at
            FROM workspaces w
            JOIN workspace_members m ON m.workspace_id = w.id
            WHERE m.user_id = ?
            ORDER BY w.created_at ASC
            """,
            (uid,),
        ).fetchall()
        return [Workspace(**dict(r)) for r in rows]


@router.post("/workspaces", response_model=Workspace)
def create_workspace(payload: WorkspaceCreate, acc_session: str | None = Cookie(default=None)):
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
    return {"scheduled": list_scheduled_jobs(), "history": JOB_HISTORY[-50:]}


@router.post("/workspaces/{workspace_id}/agent/pair")
def create_agent_pairing_code(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    import secrets

    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid, WRITE_ROLES)
    code = f"{secrets.randbelow(900000) + 100000}"
    log_audit(workspace_id, uid or "", "desktop_agent_pair_code", code[-2:])
    return {"pairing_code": code, "expires_in_seconds": 300}


@router.get("/workspaces/{workspace_id}/accounts", response_model=list[SocialAccount])
def list_social_accounts(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, platform, account_name, handle, connected_at, is_active FROM social_accounts WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchall()
        return [SocialAccount(**dict(r)) for r in rows]


@router.post("/accounts", response_model=SocialAccount)
def connect_social_account(payload: SocialAccountCreate, acc_session: str | None = Cookie(default=None)):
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
        is_active=True,
    )
    enc_tok = encrypt_secret(payload.access_token) if payload.access_token else None
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO social_accounts (id, workspace_id, platform, account_name, handle, access_token_enc, connected_at, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                acc.id,
                acc.workspace_id,
                acc.platform.value,
                acc.account_name,
                acc.handle,
                enc_tok,
                now.isoformat(),
                1,
            ),
        )
    log_audit(acc.workspace_id, uid or "", "account_connected", acc.id)
    return acc


@router.get("/workspaces/{workspace_id}/inbox", response_model=list[InboxMessage])
def get_unified_inbox(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, account_id, platform, sender, message_type, content, is_read, received_at FROM inbox_messages WHERE workspace_id = ? ORDER BY received_at DESC",
            (workspace_id,),
        ).fetchall()
        return [InboxMessage(**dict(r)) for r in rows]


@router.post("/inbox", response_model=InboxMessage)
def add_inbox_message(payload: InboxMessage, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(payload.workspace_id, uid, WRITE_ROLES)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO inbox_messages (id, workspace_id, account_id, platform, sender, message_type, content, is_read, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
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
