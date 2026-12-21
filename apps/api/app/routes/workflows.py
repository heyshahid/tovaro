from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException
from pydantic import BaseModel
from app.db import get_conn
from app.routes.auth import get_current_user_id, require_workspace_role

router = APIRouter(prefix="/api/v1", tags=["workflows"])
WRITE_ROLES = {"Owner", "Admin", "Member"}


class WorkflowItemUpdate(BaseModel):
    action: str  # retry | skip | edit_caption
    caption: str | None = None


class ManualFetchItem(BaseModel):
    source_item_id: str
    title: str
    caption: str = ""
    source_url: str = ""


class ClipCreate(BaseModel):
    workspace_id: str
    source_item_id: str
    title: str
    start_sec: int = 0
    end_sec: int = 55


@router.post("/workflows/{workflow_id}/duplicate")
def duplicate_workflow(
    workflow_id: str, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM repurpose_workflows WHERE id = ?", (workflow_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Workflow not found")
        require_workspace_role(row["workspace_id"], uid, WRITE_ROLES)
        new_id = str(uuid4())
        now = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO repurpose_workflows
            (id, workspace_id, name, source_platform, source_content_type, destination_platform,
             publish_mode, remove_watermark, burn_captions, is_active, queue_count, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
            """,
            (
                new_id,
                row["workspace_id"],
                f"{row['name']} (Copy)",
                row["source_platform"],
                row["source_content_type"],
                row["destination_platform"],
                row["publish_mode"],
                row["remove_watermark"],
                row["burn_captions"],
                now,
            ),
        )
        return {"id": new_id, "name": f"{row['name']} (Copy)"}


@router.post("/workflows/{workflow_id}/fetch")
def manual_fetch(
    workflow_id: str,
    items: list[ManualFetchItem] | None = None,
    acc_session: str | None = Cookie(default=None),
):
    uid = get_current_user_id(acc_session)
    with get_conn() as conn:
        wf = conn.execute(
            "SELECT workspace_id,is_active, source_platform,destination_platform FROM repurpose_workflows WHERE id = ?",
            (workflow_id,),
        ).fetchone()
        if not wf:
            raise HTTPException(status_code=404, detail="Workflow not found")
        require_workspace_role(wf["workspace_id"], uid, WRITE_ROLES)

        if not wf["is_active"]:
            raise HTTPException(409, "Workflow paused")
        incoming = items or []
        if not incoming:
            from app.security import decrypt_secret
            from app.adapters.youtube import YouTubeAdapter

            if wf["source_platform"].lower() != "youtube":
                raise HTTPException(
                    409,
                    "Use Studio for text, URL or media intake. Automatic source fetch supports YouTube only.",
                )
            account = conn.execute(
                "SELECT access_token_enc FROM social_accounts WHERE workspace_id=? AND platform='youtube' AND status='connected'",
                (wf["workspace_id"],),
            ).fetchone()
            if not account or not account["access_token_enc"]:
                raise HTTPException(409, "Connect YouTube first")
            adapter = YouTubeAdapter()
            token = decrypt_secret(account["access_token_enc"])
            try:
                for source in adapter.list_sources(token):
                    incoming.extend(
                        ManualFetchItem(**i)
                        for i in adapter.fetch_new_items(token, source["id"])
                    )
            except Exception:
                raise HTTPException(
                    502, "YouTube fetch failed. Refresh the connection."
                )
        inserted = 0
        now = datetime.now(timezone.utc).isoformat()
        for it in incoming:
            result = conn.execute(
                """
                    INSERT INTO workflow_items
                    (id, workspace_id, workflow_id, source_item_id, destination_platform, title, caption, source_url, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?) ON CONFLICT DO NOTHING
                    """,
                (
                    str(uuid4()),
                    wf["workspace_id"],
                    workflow_id,
                    it.source_item_id,
                    wf["destination_platform"],
                    it.title,
                    it.caption,
                    it.source_url,
                    now,
                ),
            )
            inserted += result.rowcount
        return {"inserted": inserted}


@router.get("/workflows/{workflow_id}/items")
def list_workflow_items(
    workflow_id: str, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    with get_conn() as conn:
        wf = conn.execute(
            "SELECT workspace_id FROM repurpose_workflows WHERE id = ?", (workflow_id,)
        ).fetchone()
        if not wf:
            raise HTTPException(status_code=404, detail="Workflow not found")
        require_workspace_role(wf["workspace_id"], uid)
        rows = conn.execute(
            "SELECT * FROM workflow_items WHERE workflow_id = ? ORDER BY created_at DESC",
            (workflow_id,),
        ).fetchall()
        return [dict(r) for r in rows]


@router.patch("/workflow-items/{item_id}")
def update_workflow_item(
    item_id: str,
    payload: WorkflowItemUpdate,
    acc_session: str | None = Cookie(default=None),
):
    uid = get_current_user_id(acc_session)
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id FROM workflow_items WHERE id = ?", (item_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Item not found")
        require_workspace_role(row["workspace_id"], uid, WRITE_ROLES)

        if payload.action == "retry":
            conn.execute(
                "UPDATE workflow_items SET status = 'pending', error_reason = NULL WHERE id = ?",
                (item_id,),
            )
            return {"status": "pending"}
        if payload.action == "skip":
            conn.execute(
                "UPDATE workflow_items SET status = 'skipped' WHERE id = ?", (item_id,)
            )
            return {"status": "skipped"}
        if payload.action == "edit_caption" and payload.caption is not None:
            conn.execute(
                "UPDATE workflow_items SET caption = ? WHERE id = ?",
                (payload.caption, item_id),
            )
            return {"status": "updated"}
        raise HTTPException(status_code=400, detail="Invalid action")


@router.get("/workspaces/{workspace_id}/clips/{source_item_id}")
def list_clips(
    workspace_id: str,
    source_item_id: str,
    acc_session: str | None = Cookie(default=None),
):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM video_clips WHERE workspace_id = ? AND source_item_id = ? ORDER BY start_sec ASC",
            (workspace_id, source_item_id),
        ).fetchall()
        return [dict(r) for r in rows]


@router.post("/clips")
def create_clip(payload: ClipCreate, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(
        payload.workspace_id, get_current_user_id(acc_session), WRITE_ROLES
    )
    if payload.start_sec < 0 or payload.end_sec <= payload.start_sec:
        raise HTTPException(
            status_code=400, detail="end_sec must be greater than start_sec"
        )
    clip_id = str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO video_clips (id, workspace_id, source_item_id, title, start_sec, end_sec, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                clip_id,
                payload.workspace_id,
                payload.source_item_id,
                payload.title,
                payload.start_sec,
                payload.end_sec,
                now,
            ),
        )
    return {
        "id": clip_id,
        "title": payload.title,
        "start_sec": payload.start_sec,
        "end_sec": payload.end_sec,
    }
