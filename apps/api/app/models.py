from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class SocialPlatform(str, Enum):
    FACEBOOK = "facebook"
    INSTAGRAM = "instagram"
    YOUTUBE = "youtube"
    LINKEDIN = "linkedin"
    X = "x"
    TIKTOK = "tiktok"
    WHATSAPP = "whatsapp"


class WorkspaceCreate(BaseModel):
    name: str
    description: Optional[str] = None


class Workspace(WorkspaceCreate):
    id: str
    created_at: datetime = Field(default_factory=datetime.utcnow)


class SocialAccountCreate(BaseModel):
    workspace_id: str
    platform: SocialPlatform
    account_name: str
    handle: str
    access_token: Optional[str] = None


class SocialAccount(SocialAccountCreate):
    id: str
    connected_at: datetime = Field(default_factory=datetime.utcnow)
    is_active: bool = True


class InboxMessage(BaseModel):
    id: str
    workspace_id: str
    account_id: str
    platform: SocialPlatform
    sender: str
    message_type: str  # "dm" | "comment"
    content: str
    is_read: bool = False
    received_at: datetime = Field(default_factory=datetime.utcnow)


class AutomationCreate(BaseModel):
    workspace_id: str
    name: str
    trigger: str  # e.g. "new_comment", "new_dm", "new_lead", "schedule_daily"
    action: str   # e.g. "ai_reply", "send_email", "publish_post", "notify_whatsapp"
    is_active: bool = True


class AutomationRule(AutomationCreate):
    id: str
    runs_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
