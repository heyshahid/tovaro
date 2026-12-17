from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException
from app.db import get_conn
from app.models import AutomationCreate, AutomationRule
from app.routes.auth import get_current_user_id, require_workspace_role

router = APIRouter(prefix="/api/v1", tags=["automations"])


@router.get("/workspaces/{workspace_id}/automations", response_model=list[AutomationRule])
def list_automations(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, name, trigger, action, is_active, runs_count, created_at FROM automations WHERE workspace_id = ? ORDER BY created_at DESC",
            (workspace_id,),
        ).fetchall()
        return [AutomationRule(**dict(r)) for r in rows]


@router.post("/automations", response_model=AutomationRule)
def create_automation(payload: AutomationCreate, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(payload.workspace_id, get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
    now = datetime.now(timezone.utc)
    rule = AutomationRule(id=str(uuid4()), **payload.model_dump(), runs_count=0, created_at=now)
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO automations (id, workspace_id, name, trigger, action, is_active, runs_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (rule.id, rule.workspace_id, rule.name, rule.trigger, rule.action, 1 if rule.is_active else 0, 0, now.isoformat()),
        )
    return rule


@router.patch("/automations/{rule_id}/toggle", response_model=AutomationRule)
def toggle_automation(rule_id: str, acc_session: str | None = Cookie(default=None)):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, workspace_id, name, trigger, action, is_active, runs_count, created_at FROM automations WHERE id = ?",
            (rule_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Automation not found")
        require_workspace_role(row["workspace_id"], get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
        new_val = 0 if row["is_active"] else 1
        conn.execute("UPDATE automations SET is_active = ? WHERE id = ?", (new_val, rule_id))
        data = dict(row)
        data["is_active"] = bool(new_val)
        return AutomationRule(**data)


@router.delete("/automations/{rule_id}")
def delete_automation(rule_id: str, acc_session: str | None = Cookie(default=None)):
    with get_conn() as conn:
        row = conn.execute("SELECT workspace_id FROM automations WHERE id = ?", (rule_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Automation not found")
        require_workspace_role(row["workspace_id"], get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
        conn.execute("DELETE FROM automations WHERE id = ?", (rule_id,))
        return {"status": "deleted"}
