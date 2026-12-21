import base64
import hashlib
import os
import secrets
import time
from datetime import datetime, timezone
from urllib.parse import urlencode
from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException
from app.adapters.stubs import STUB_PLATFORMS, StubAdapter
from app.adapters.youtube import (
    YOUTUBE_AUTH_URL,
    YOUTUBE_READONLY_SCOPE,
    YouTubeAdapter,
)
from app.db import get_conn
from app.routes.auth import (
    get_current_user_id,
    log_audit,
    require_verified_user,
    require_workspace_role,
)
from app.security import decrypt_secret, encrypt_secret

router = APIRouter(prefix="/api/v1", tags=["connections"])
WRITE_ROLES = {"Owner", "Admin", "Member"}

_yt = YouTubeAdapter()
_stubs = {p: StubAdapter(p, role, media) for p, role, media in STUB_PLATFORMS}


def _pkce_challenge(verifier: str) -> str:
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")


@router.get("/workspaces/{workspace_id}/connections")
def list_connections(workspace_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, platform, account_name, handle, status, avatar_url, quota_used FROM social_accounts WHERE workspace_id = ?",
            (workspace_id,),
        ).fetchall()
    by_platform = {r["platform"]: dict(r) for r in rows}

    cards = []
    # YouTube (implemented)
    yt_row = by_platform.get("youtube")
    cards.append(
        {
            "platform": "youtube",
            "label": "YouTube",
            "implemented": True,
            "role": _yt.capabilities["role"],
            "status": yt_row["status"] if yt_row else "not_connected",
            "account_id": yt_row["id"] if yt_row else None,
            "account_name": yt_row["account_name"] if yt_row else None,
            "avatar_url": yt_row["avatar_url"] if yt_row else None,
            "quota_remaining": None,
            "scopes": _yt.capabilities["scopes"],
        }
    )
    # Stub platforms
    for p, adapter in _stubs.items():
        cards.append(
            {
                "platform": p,
                "label": p.replace("_", " ").title(),
                "implemented": False,
                "role": adapter.capabilities["role"],
                "status": "not_available_yet",
                "account_id": None,
                "account_name": None,
                "avatar_url": None,
                "quota_remaining": None,
                "scopes": [],
            }
        )
    return cards


@router.post("/connections/youtube/start")
def start_youtube_oauth(
    workspace_id: str, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    require_workspace_role(workspace_id, uid, WRITE_ROLES)
    require_verified_user(uid)

    client_id = os.getenv("YOUTUBE_CLIENT_ID", "")
    if not client_id or not os.getenv("YOUTUBE_CLIENT_SECRET"):
        raise HTTPException(503, "Configure YouTube OAuth credentials first")
    redirect_uri = os.getenv(
        "YOUTUBE_REDIRECT_URI",
        "http://localhost:8000/api/v1/connections/youtube/callback",
    )
    state = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(48)
    challenge = _pkce_challenge(verifier)
    exp = int(time.time()) + 600

    with get_conn() as conn:
        conn.execute(
            "INSERT INTO oauth_states (state, workspace_id, user_id, platform, code_verifier, expires_at, used) VALUES (?, ?, ?, 'youtube', ?, ?, 0)",
            (state, workspace_id, uid, verifier, exp),
        )

    params = urlencode(
        {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": YOUTUBE_READONLY_SCOPE,
            "access_type": "offline",
            "prompt": "consent",
            "state": state,
            "code_challenge": challenge,
            "code_challenge_method": "S256",
        }
    )
    return {
        "auth_url": f"{YOUTUBE_AUTH_URL}?{params}",
        "state": state,
        "scopes": _yt.capabilities["scopes"],
    }


@router.get("/connections/youtube/callback")
def youtube_oauth_callback(code: str, state: str):
    now = int(time.time())
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id, user_id, code_verifier, expires_at, used FROM oauth_states WHERE state = ? AND platform = 'youtube'",
            (state,),
        ).fetchone()
        if (
            not row
            or row["used"]
            or row["expires_at"] < now
            or not row["code_verifier"]
        ):
            raise HTTPException(
                status_code=400, detail="Invalid, expired, or replayed OAuth state"
            )
        require_workspace_role(row["workspace_id"], row["user_id"], WRITE_ROLES)
        if not conn.execute(
            "UPDATE oauth_states SET used=1 WHERE state=? AND used=0", (state,)
        ).rowcount:
            raise HTTPException(400, "Already used")

    tokens = _yt.connect(code=code, code_verifier=row["code_verifier"])
    access_tok = tokens.get("access_token", "")
    refresh_tok = tokens.get("refresh_token", "")
    if not access_tok:
        raise HTTPException(
            status_code=400, detail="Provider did not return an access token"
        )

    acc_id = str(uuid4())
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO social_accounts (id, workspace_id, platform, account_name, handle, access_token_enc, refresh_token_enc, status, connected_at, is_active, quota_used) VALUES (?, ?, 'youtube', ?, ?, ?, ?, 'connected', ?, 1, 0)",
            (
                acc_id,
                row["workspace_id"],
                "YouTube Channel",
                "@youtube",
                encrypt_secret(access_tok),
                encrypt_secret(refresh_tok) if refresh_tok else None,
                now_iso,
            ),
        )
    log_audit(row["workspace_id"], row["user_id"], "youtube_connected", acc_id)
    return {"status": "connected", "account_id": acc_id}


@router.post("/connections/{account_id}/refresh")
def refresh_connection(account_id: str, acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id, refresh_token_enc FROM social_accounts WHERE id = ?",
            (account_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Connection not found")
        require_workspace_role(row["workspace_id"], uid, WRITE_ROLES)
        rt = (
            decrypt_secret(row["refresh_token_enc"]) if row["refresh_token_enc"] else ""
        )
        try:
            if not rt:
                raise ValueError("Missing refresh token")
            tokens = _yt.refresh(rt)
            new_at = tokens.get("access_token", "")
            if not new_at:
                raise ValueError("No token")
            if not new_at:
                raise ValueError("Empty access token")
            conn.execute(
                "UPDATE social_accounts SET access_token_enc = ?, status = 'connected' WHERE id = ?",
                (encrypt_secret(new_at), account_id),
            )
            return {"status": "connected"}
        except Exception:
            conn.execute(
                "UPDATE social_accounts SET status = 'needs_reconnect' WHERE id = ?",
                (account_id,),
            )
            return {"status": "needs_reconnect"}


@router.post("/connections/{account_id}/disconnect")
def disconnect_connection(
    account_id: str, acc_session: str | None = Cookie(default=None)
):
    uid = get_current_user_id(acc_session)
    with get_conn() as conn:
        row = conn.execute(
            "SELECT workspace_id,platform, COALESCE(refresh_token_enc,access_token_enc) AS access_token_enc FROM social_accounts WHERE id = ?",
            (account_id,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Connection not found")
        require_workspace_role(row["workspace_id"], uid, WRITE_ROLES)
        if (
            row["platform"] == "youtube"
            and row["access_token_enc"]
            and not _yt.revoke(decrypt_secret(row["access_token_enc"]))
        ):
            raise HTTPException(503, "Revocation unavailable")
        conn.execute("DELETE FROM social_accounts WHERE id = ?", (account_id,))
    log_audit(row["workspace_id"], uid or "", "connection_disconnected", account_id)
    return {"status": "disconnected"}
