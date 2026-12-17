from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException
from app.models import AutomationCreate, AutomationRule
from app.routes.auth import get_current_user_id, require_workspace_role

router = APIRouter(prefix="/api/v1", tags=["automations"])

AUTOMATIONS: dict[str, AutomationRule] = {}


@router.get("/workspaces/{workspace_id}/automations", response_model=list[AutomationRule])
def list_automations(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid)
    return [a for a in AUTOMATIONS.values() if a.workspace_id == workspace_id]


@router.post("/automations", response_model=AutomationRule)
def create_automation(payload: AutomationCreate, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(payload.workspace_id, uid, {"Owner", "Admin", "Editor"})
    rule = AutomationRule(id=str(uuid4()), **payload.model_dump())
    AUTOMATIONS[rule.id] = rule
    return rule


@router.patch("/automations/{rule_id}/toggle", response_model=AutomationRule)
def toggle_automation(rule_id: str, acc_session: str | None = Cookie(default=None)):
    if rule_id not in AUTOMATIONS:
        raise HTTPException(status_code=404, detail="Automation not found")
    rule = AUTOMATIONS[rule_id]
    uid = get_current_user_id(acc_session)
    require_workspace_role(rule.workspace_id, uid, {"Owner", "Admin", "Editor"})
    rule.is_active = not rule.is_active
    return rule
