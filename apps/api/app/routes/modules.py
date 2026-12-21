from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException
from pydantic import BaseModel, Field, EmailStr
from app.db import get_conn
from app.routes.auth import get_current_user_id, require_workspace_role

router = APIRouter(prefix="/api/v1", tags=["seo-sales"])
WRITE_ROLES = {"Owner", "Admin", "Member"}


class SeoAuditCreate(BaseModel):
    workspace_id: str
    domain: str
    target_keyword: str


class SeoAudit(SeoAuditCreate):
    id: str
    geo_score: int | None = None
    status: str = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class LeadCreate(BaseModel):
    workspace_id: str
    company: str
    contact_email: EmailStr
    channel: str = "email"


class Lead(LeadCreate):
    id: str
    verified: bool = False
    stage: str = "new"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CompetitorTrackCreate(BaseModel):
    workspace_id: str
    domain: str
    ad_platforms: str = "Meta, Google"
    tracked_tags: str = ""


class CompetitorTrack(CompetitorTrackCreate):
    id: str
    active_ads_count: int | None = None
    estimated_monthly_traffic: str | None = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class RepurposeWorkflowCreate(BaseModel):
    workspace_id: str
    name: str
    source_platform: str
    source_content_type: str = "Reels / Shorts"
    destination_platform: str
    publish_mode: str = "auto"
    remove_watermark: bool = True
    burn_captions: bool = True


class RepurposeWorkflow(RepurposeWorkflowCreate):
    id: str
    is_active: bool = True
    queue_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


@router.get("/workspaces/{workspace_id}/seo", response_model=list[SeoAudit])
def list_seo_audits(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, domain, target_keyword, geo_score, status, created_at FROM seo_audits WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchall()
        return [SeoAudit(**dict(r)) for r in rows]


@router.post("/seo", response_model=SeoAudit)
def create_seo_audit(
    payload: SeoAuditCreate, acc_session: str | None = Cookie(default=None)
):
    require_workspace_role(
        payload.workspace_id, get_current_user_id(acc_session), WRITE_ROLES
    )
    audit = SeoAudit(id=str(uuid4()), **payload.model_dump())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO seo_audits (id, workspace_id, domain, target_keyword, geo_score, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (
                audit.id,
                audit.workspace_id,
                audit.domain,
                audit.target_keyword,
                audit.geo_score,
                audit.status,
                audit.created_at.isoformat(),
            ),
        )
    return audit


@router.delete("/seo/{audit_id}")
def delete_seo_audit(audit_id: str, acc_session: str | None = Cookie(default=None)):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id FROM seo_audits WHERE id = ?", (audit_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Audit not found")
        require_workspace_role(
            row["workspace_id"], get_current_user_id(acc_session), WRITE_ROLES
        )
        conn.execute("DELETE FROM seo_audits WHERE id = ?", (audit_id,))
        return {"status": "deleted"}


@router.get("/workspaces/{workspace_id}/leads", response_model=list[Lead])
def list_leads(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, company, contact_email, channel, verified, stage, created_at FROM leads WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchall()
        return [Lead(**dict(r)) for r in rows]


@router.post("/leads", response_model=Lead)
def create_lead(payload: LeadCreate, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(
        payload.workspace_id, get_current_user_id(acc_session), WRITE_ROLES
    )
    payload.contact_email = payload.contact_email.lower()
    lead = Lead(id=str(uuid4()), **payload.model_dump())
    with get_conn() as conn:
        conn.execute(
            "UPDATE workspaces SET name=name WHERE id=?", (payload.workspace_id,)
        )
        if conn.execute(
            "SELECT id FROM leads WHERE workspace_id=? AND lower(contact_email)=?",
            (payload.workspace_id, payload.contact_email),
        ).fetchone():
            raise HTTPException(409, "Lead already exists")
        conn.execute(
            "INSERT INTO leads (id, workspace_id, company, contact_email, channel, verified, stage, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                lead.id,
                lead.workspace_id,
                lead.company,
                lead.contact_email,
                lead.channel,
                0,
                lead.stage,
                lead.created_at.isoformat(),
            ),
        )
        from app.routes.studio import task

        task(
            conn,
            payload.workspace_id,
            "verify",
            dict(email=lead.contact_email.lower(), lead=lead.id),
            "queued",
        )
    return lead


@router.delete("/leads/{lead_id}")
def delete_lead(lead_id: str, acc_session: str | None = Cookie(default=None)):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id FROM leads WHERE id = ?", (lead_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Lead not found")
        require_workspace_role(
            row["workspace_id"], get_current_user_id(acc_session), WRITE_ROLES
        )
        conn.execute("DELETE FROM leads WHERE id = ?", (lead_id,))
        return {"status": "deleted"}


@router.get(
    "/workspaces/{workspace_id}/analytics/competitors",
    response_model=list[CompetitorTrack],
)
def list_competitors(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, domain, ad_platforms, tracked_tags, active_ads_count, estimated_monthly_traffic, created_at FROM competitors WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchall()
        return [CompetitorTrack(**dict(r)) for r in rows]


@router.post("/analytics/competitors", response_model=CompetitorTrack)
def track_competitor(
    payload: CompetitorTrackCreate, acc_session: str | None = Cookie(default=None)
):
    require_workspace_role(
        payload.workspace_id, get_current_user_id(acc_session), WRITE_ROLES
    )
    comp = CompetitorTrack(id=str(uuid4()), **payload.model_dump())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO competitors (id, workspace_id, domain, ad_platforms, tracked_tags, active_ads_count, estimated_monthly_traffic, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                comp.id,
                comp.workspace_id,
                comp.domain,
                comp.ad_platforms,
                comp.tracked_tags,
                comp.active_ads_count,
                comp.estimated_monthly_traffic,
                comp.created_at.isoformat(),
            ),
        )
    return comp


@router.delete("/analytics/competitors/{comp_id}")
def delete_competitor(comp_id: str, acc_session: str | None = Cookie(default=None)):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id FROM competitors WHERE id = ?", (comp_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Competitor not found")
        require_workspace_role(
            row["workspace_id"], get_current_user_id(acc_session), WRITE_ROLES
        )
        conn.execute("DELETE FROM competitors WHERE id = ?", (comp_id,))
        return {"status": "deleted"}


@router.get(
    "/workspaces/{workspace_id}/repurpose", response_model=list[RepurposeWorkflow]
)
def list_repurpose_workflows(
    workspace_id: str, acc_session: str | None = Cookie(default=None)
):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, workspace_id, name, source_platform, source_content_type, destination_platform, publish_mode, remove_watermark, burn_captions, is_active, queue_count, created_at FROM repurpose_workflows WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchall()
        return [RepurposeWorkflow(**dict(r)) for r in rows]


@router.post("/repurpose", response_model=RepurposeWorkflow)
def create_repurpose_workflow(
    payload: RepurposeWorkflowCreate, acc_session: str | None = Cookie(default=None)
):
    require_workspace_role(
        payload.workspace_id, get_current_user_id(acc_session), WRITE_ROLES
    )
    wf = RepurposeWorkflow(id=str(uuid4()), **payload.model_dump())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO repurpose_workflows (id, workspace_id, name, source_platform, source_content_type, destination_platform, publish_mode, remove_watermark, burn_captions, is_active, queue_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                wf.id,
                wf.workspace_id,
                wf.name,
                wf.source_platform,
                wf.source_content_type,
                wf.destination_platform,
                wf.publish_mode,
                1 if wf.remove_watermark else 0,
                1 if wf.burn_captions else 0,
                1,
                0,
                wf.created_at.isoformat(),
            ),
        )
    return wf


@router.patch("/repurpose/{workflow_id}/toggle", response_model=RepurposeWorkflow)
def toggle_repurpose_workflow(
    workflow_id: str, acc_session: str | None = Cookie(default=None)
):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, workspace_id, name, source_platform, source_content_type, destination_platform, publish_mode, remove_watermark, burn_captions, is_active, queue_count, created_at FROM repurpose_workflows WHERE id = ?",
            (workflow_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Workflow not found")
        require_workspace_role(
            row["workspace_id"], get_current_user_id(acc_session), WRITE_ROLES
        )
        new_val = 0 if row["is_active"] else 1
        conn.execute(
            "UPDATE repurpose_workflows SET is_active = ? WHERE id = ?",
            (new_val, workflow_id),
        )
        data = dict(row)
        data["is_active"] = bool(new_val)
        return RepurposeWorkflow(**data)


@router.delete("/repurpose/{workflow_id}")
def delete_repurpose_workflow(
    workflow_id: str, acc_session: str | None = Cookie(default=None)
):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id FROM repurpose_workflows WHERE id = ?", (workflow_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Workflow not found")
        require_workspace_role(
            row["workspace_id"], get_current_user_id(acc_session), WRITE_ROLES
        )
        conn.execute("DELETE FROM repurpose_workflows WHERE id = ?", (workflow_id,))
        return {"status": "deleted"}
