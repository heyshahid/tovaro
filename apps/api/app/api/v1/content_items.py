from datetime import date, datetime, timezone
from typing import Annotated, Literal

from fastapi import APIRouter, Cookie, Depends, Header, HTTPException
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import engine, get_conn
from app.models.content_item import ContentItem
from app.routes.auth import get_current_user_id, require_workspace_role
from app.routes.workspaces import WRITE_ROLES

router = APIRouter(prefix="/api/v1/content-items", tags=["Studio"])

Channel = Literal["youtube", "instagram", "linkedin", "x", "tiktok", "facebook"]
Status = Literal["idea", "draft", "review", "scheduled", "published"]


class Block(BaseModel):
    model_config = ConfigDict(extra="forbid")
    id: str = Field(min_length=1, max_length=128)
    type: Literal["h1", "h2", "text", "checklist", "callout"]
    content: str = Field(max_length=100000)
    checked: bool = False


class Fields(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(default="", max_length=1000)
    channel: Channel = "youtube"
    status: Status = "idea"
    scheduled_date: str | None = Field(default=None, pattern=r"^[0-9]{4}-[0-9]{2}-[0-9]{2}$")
    scheduled_time: str | None = Field(default=None, pattern=r"^([01][0-9]|2[0-3]):[0-5][0-9]$")
    blocks: list[Block] = Field(default_factory=list, max_length=500)

    @field_validator("scheduled_date")
    @classmethod
    def calendar_date(cls, value):
        if value is not None:
            date.fromisoformat(value)
        return value

    @field_validator("blocks")
    @classmethod
    def unique_ids(cls, blocks):
        if len({b.id for b in blocks}) != len(blocks):
            raise ValueError("Duplicate block IDs")
        return blocks


class Create(Fields):
    workspace_id: str | None = None


class Page(Fields):
    id: str
    workspace_id: str
    created_at: datetime
    updated_at: datetime

    @field_validator("created_at", "updated_at")
    @classmethod
    def utc(cls, value):
        # SQLite drops timezone information on round trip.
        return value.astimezone(timezone.utc) if value.tzinfo else value.replace(tzinfo=timezone.utc)


def scope(
    workspace_id: str | None = None,
    x_workspace_id: str | None = Header(default=None),
    acc_session: str | None = Cookie(default=None),
):
    uid = get_current_user_id(acc_session)
    if not uid:
        raise HTTPException(401, "Authentication required")

    def resolve(body_workspace=None):
        choices = {v for v in (workspace_id, x_workspace_id, body_workspace) if v is not None}
        if not choices:
            with get_conn() as db:
                choices = {r["workspace_id"] for r in db.execute(
                    "SELECT workspace_id FROM workspace_members WHERE user_id=? LIMIT 2", (uid,)
                )}
        if len(choices) != 1:
            raise HTTPException(400, "Specify one workspace")
        workspace = choices.pop()
        require_workspace_role(workspace, uid, WRITE_ROLES)
        return workspace

    return resolve


def workspace(resolve=Depends(scope)):
    return resolve()


WorkspaceId = Annotated[str, Depends(workspace)]


def find(db, workspace_id, item_id):
    item = db.scalar(select(ContentItem).filter_by(workspace_id=workspace_id, id=item_id))
    if item is None:
        raise HTTPException(404, "Page not found")
    return item


@router.get("", response_model=list[Page])
def list_pages(w: WorkspaceId):
    with Session(engine) as db:
        return db.scalars(select(ContentItem).filter_by(workspace_id=w).order_by(
            ContentItem.created_at, ContentItem.id
        )).all()


@router.post("", response_model=Page, status_code=201)
def create_page(payload: Create, resolve=Depends(scope)):
    item = ContentItem(workspace_id=resolve(payload.workspace_id),
                       **payload.model_dump(exclude={"workspace_id"}))
    with Session(engine, expire_on_commit=False) as db, db.begin():
        db.add(item)
    return item


@router.get("/{item_id}", response_model=Page)
def get_page(item_id: str, w: WorkspaceId):
    with Session(engine) as db:
        return find(db, w, item_id)


@router.patch("/{item_id}", response_model=Page)
def update_page(item_id: str, payload: Fields, w: WorkspaceId):
    with Session(engine, expire_on_commit=False) as db, db.begin():
        item = find(db, w, item_id)
        for key, value in payload.model_dump(exclude_unset=True).items():
            setattr(item, key, value)
    return item


@router.delete("/{item_id}", status_code=204)
def delete_page(item_id: str, w: WorkspaceId):
    with Session(engine) as db, db.begin():
        db.delete(find(db, w, item_id))
