from uuid import uuid4
from datetime import datetime
from fastapi import APIRouter, Cookie, HTTPException
from pydantic import BaseModel, Field
from app.routes.auth import get_current_user_id, require_workspace_role

router = APIRouter(prefix="/api/v1", tags=["seo-sales"])


class SeoAuditCreate(BaseModel):
    workspace_id: str
    domain: str
    target_keyword: str


class SeoAudit(SeoAuditCreate):
    id: str
    geo_score: int = 82
    status: str = "ready"
    created_at: datetime = Field(default_factory=datetime.utcnow)


class LeadCreate(BaseModel):
    workspace_id: str
    company: str
    contact_email: str
    channel: str = "email"  # email | linkedin | whatsapp


class Lead(LeadCreate):
    id: str
    verified: bool = True
    stage: str = "new"  # new | contacted | replied | booked
    created_at: datetime = Field(default_factory=datetime.utcnow)


class CompetitorTrackCreate(BaseModel):
    workspace_id: str
    domain: str
    ad_platforms: str = "Meta, Google"
    tracked_tags: str = ""


class CompetitorTrack(CompetitorTrackCreate):
    id: str
    active_ads_count: int = 12
    estimated_monthly_traffic: str = "24.5K"
    created_at: datetime = Field(default_factory=datetime.utcnow)


class RepurposeWorkflowCreate(BaseModel):
    workspace_id: str
    name: str
    source_platform: str
    source_content_type: str = "Reels / Shorts"
    destination_platform: str
    publish_mode: str = "auto"  # auto | scheduled
    remove_watermark: bool = True
    burn_captions: bool = True


class RepurposeWorkflow(RepurposeWorkflowCreate):
    id: str
    is_active: bool = True
    queue_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)


SEO_AUDITS: dict[str, SeoAudit] = {}
LEADS: dict[str, Lead] = {}
COMPETITORS: dict[str, CompetitorTrack] = {}
REPURPOSE_WORKFLOWS: dict[str, RepurposeWorkflow] = {}


@router.get("/workspaces/{workspace_id}/seo", response_model=list[SeoAudit])
def list_seo_audits(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    return [s for s in SEO_AUDITS.values() if s.workspace_id == workspace_id]


@router.post("/seo", response_model=SeoAudit)
def create_seo_audit(payload: SeoAuditCreate, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(payload.workspace_id, get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
    audit = SeoAudit(id=str(uuid4()), **payload.model_dump())
    SEO_AUDITS[audit.id] = audit
    return audit


@router.get("/workspaces/{workspace_id}/leads", response_model=list[Lead])
def list_leads(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    return [l for l in LEADS.values() if l.workspace_id == workspace_id]


@router.post("/leads", response_model=Lead)
def create_lead(payload: LeadCreate, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(payload.workspace_id, get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
    lead = Lead(id=str(uuid4()), **payload.model_dump())
    LEADS[lead.id] = lead
    return lead


@router.get(
    "/workspaces/{workspace_id}/analytics/competitors",
    response_model=list[CompetitorTrack],
)
def list_competitors(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    return [c for c in COMPETITORS.values() if c.workspace_id == workspace_id]


@router.post("/analytics/competitors", response_model=CompetitorTrack)
def track_competitor(payload: CompetitorTrackCreate, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(payload.workspace_id, get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
    comp = CompetitorTrack(id=str(uuid4()), **payload.model_dump())
    COMPETITORS[comp.id] = comp
    return comp


@router.get(
    "/workspaces/{workspace_id}/repurpose",
    response_model=list[RepurposeWorkflow],
)
def list_repurpose_workflows(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(workspace_id, get_current_user_id(acc_session))
    return [r for r in REPURPOSE_WORKFLOWS.values() if r.workspace_id == workspace_id]


@router.post("/repurpose", response_model=RepurposeWorkflow)
def create_repurpose_workflow(payload: RepurposeWorkflowCreate, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(payload.workspace_id, get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
    wf = RepurposeWorkflow(id=str(uuid4()), **payload.model_dump())
    REPURPOSE_WORKFLOWS[wf.id] = wf
    return wf


@router.patch("/repurpose/{workflow_id}/toggle", response_model=RepurposeWorkflow)
def toggle_repurpose_workflow(workflow_id: str, acc_session: str | None = Cookie(default=None)):
    if workflow_id not in REPURPOSE_WORKFLOWS:
        raise HTTPException(status_code=404, detail="Workflow not found")
    wf = REPURPOSE_WORKFLOWS[workflow_id]
    require_workspace_role(wf.workspace_id, get_current_user_id(acc_session), {"Owner", "Admin", "Editor"})
    wf.is_active = not wf.is_active
    return wf
