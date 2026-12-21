from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Cookie
from pydantic import BaseModel
from app.db import get_conn
from app.routes.auth import get_current_user_id, require_workspace_role
from app.security import encrypt_secret, mask_secret, decrypt_secret

router = APIRouter(prefix="/api/v1", tags=["ai"])


class AiSettingsUpdate(BaseModel):
    workspace_id: str
    provider: str  # openai | anthropic | gemini | ollama
    model: str
    api_key: Optional[str] = None


class AiSettingsOut(BaseModel):
    workspace_id: str
    provider: str
    model: str
    has_api_key: bool
    masked_key: str = ""
    updated_at: str


@router.get(
    "/workspaces/{workspace_id}/ai-settings", response_model=Optional[AiSettingsOut]
)
def get_ai_settings(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    require_workspace_role(
        workspace_id, get_current_user_id(acc_session), {"Owner", "Admin"}
    )
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id, provider, model, api_key_enc, updated_at FROM ai_settings WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchone()
        if not row:
            return None
        enc = row["api_key_enc"]
        masked = mask_secret(decrypt_secret(enc)) if enc else ""
        return AiSettingsOut(
            workspace_id=row["workspace_id"],
            provider=row["provider"],
            model=row["model"],
            has_api_key=bool(enc),
            masked_key=masked,
            updated_at=row["updated_at"],
        )


@router.post("/ai-settings", response_model=AiSettingsOut)
def save_ai_settings(
    payload: AiSettingsUpdate, acc_session: str | None = Cookie(default=None)
):
    require_workspace_role(
        payload.workspace_id, get_current_user_id(acc_session), {"Owner", "Admin"}
    )
    now = datetime.now(timezone.utc).isoformat()
    enc_key = encrypt_secret(payload.api_key) if payload.api_key else None
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO ai_settings (workspace_id, provider, model, api_key_enc, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(workspace_id) DO UPDATE SET
                provider = excluded.provider,
                model = excluded.model,
                api_key_enc = CASE WHEN excluded.provider=ai_settings.provider THEN COALESCE(excluded.api_key_enc, ai_settings.api_key_enc) ELSE excluded.api_key_enc END,
                updated_at = excluded.updated_at
            """,
            (payload.workspace_id, payload.provider, payload.model, enc_key, now),
        )
    return AiSettingsOut(
        workspace_id=payload.workspace_id,
        provider=payload.provider,
        model=payload.model,
        has_api_key=bool(payload.api_key),
        masked_key=mask_secret(payload.api_key),
        updated_at=now,
    )
