import logging
from app.mail import notify
from pydantic import Field, EmailStr
import secrets
import time
from collections import defaultdict
from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Cookie, HTTPException, Request, Response
from pydantic import BaseModel
from app.db import get_conn
from app.security import (
    IS_PROD,
    SESSION_ABSOLUTE_TTL,
    SESSION_COOKIE_NAME,
    SESSION_IDLE_TTL,
    hash_password,
    hash_token,
    verify_password,
)

logger = logging.getLogger("acc.auth")
router = APIRouter(prefix="/api/v1/auth", tags=["auth"])

VALID_ROLES = {"Owner", "Admin", "Member", "Viewer", "Client"}
_LOGIN_ATTEMPTS: dict[str, list[float]] = defaultdict(list)


class RegisterRequest(BaseModel):
    email: EmailStr
    name: str
    password: str = Field(min_length=10, max_length=256)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ResetPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordConfirm(BaseModel):
    token: str
    new_password: str = Field(min_length=10, max_length=256)


class VerifyEmailConfirm(BaseModel):
    token: str


class UserOut(BaseModel):
    id: str
    email: EmailStr
    name: str
    is_verified: bool


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _create_session(user_id: str) -> str:
    sid = secrets.token_urlsafe(32)
    now = int(time.time())
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO sessions (id, user_id, expires_at, last_active_at, revoked) VALUES (?, ?, ?, ?, 0)",
            (sid, user_id, now + SESSION_ABSOLUTE_TTL, now),
        )
    return sid


def get_current_user_id(session_id: str | None) -> str | None:
    if not session_id:
        return None
    now = int(time.time())
    with get_conn() as conn:
        row = conn.execute(
            "SELECT user_id, expires_at, last_active_at, revoked FROM sessions WHERE id = ?",
            (session_id,),
        ).fetchone()
        if not row:
            return None
        if (
            row["revoked"]
            or row["expires_at"] < now
            or (row["last_active_at"] + SESSION_IDLE_TTL) < now
        ):
            return None
        conn.execute(
            "UPDATE sessions SET last_active_at = ? WHERE id = ?", (now, session_id)
        )
        return row["user_id"]


def require_workspace_role(
    workspace_id: str, user_id: str | None, allowed_roles: set[str] | None = None
) -> str:
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    with get_conn() as conn:
        row = conn.execute(
            "SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ?",
            (workspace_id, user_id),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=403, detail="Not a member of this workspace")
    role = row["role"]
    if role not in {"Owner", "Admin", "Member", "Client"} or (
        role == "Client" and not allowed_roles
    ):
        raise HTTPException(403, "Client portal only")
    if allowed_roles and role not in allowed_roles:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    return role


def require_verified_user(user_id: str | None) -> None:
    if not user_id:
        raise HTTPException(status_code=401, detail="Authentication required")
    with get_conn() as conn:
        row = conn.execute(
            "SELECT is_verified FROM users WHERE id = ?", (user_id,)
        ).fetchone()
    if not row or not row["is_verified"]:
        raise HTTPException(
            status_code=403,
            detail="Please verify your email before connecting accounts or publishing.",
        )


def log_audit(workspace_id: str, user_id: str, action: str, resource: str) -> None:
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO audit_logs (id, workspace_id, user_id, action, resource, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (str(uuid4()), workspace_id, user_id, action, resource, _now_iso()),
        )


def _issue_auth_token(user_id: str, purpose: str, ttl_seconds: int) -> str:
    raw = secrets.token_urlsafe(32)
    exp = int(time.time()) + ttl_seconds
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO auth_tokens (token_hash, user_id, purpose, expires_at, used) VALUES (?, ?, ?, ?, 0)",
            (hash_token(raw), user_id, purpose, exp),
        )
    return raw


def _consume_auth_token(raw_token: str, purpose: str) -> str:
    now = int(time.time())
    th = hash_token(raw_token)
    with get_conn() as conn:
        row = conn.execute(
            "SELECT user_id, expires_at, used FROM auth_tokens WHERE token_hash = ? AND purpose = ?",
            (th, purpose),
        ).fetchone()
        if not row or row["used"] or row["expires_at"] < now:
            raise HTTPException(status_code=400, detail="Invalid or expired token")
        if not conn.execute(
            "UPDATE auth_tokens SET used = 1 WHERE token_hash = ? AND used=0", (th,)
        ).rowcount:
            raise HTTPException(400, "Token already used")
        return row["user_id"]


@router.post("/register", response_model=UserOut)
def register(payload: RegisterRequest, response: Response):
    email = payload.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=422, detail="Invalid email")
    user_id = str(uuid4())
    pw_hash = hash_password(payload.password)
    with get_conn() as conn:
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
            raise HTTPException(status_code=409, detail="Email already registered")
        conn.execute(
            "INSERT INTO users (id, email, name, password_hash, is_verified, created_at) VALUES (?, ?, ?, ?, 0, ?)",
            (user_id, email, payload.name.strip(), pw_hash, _now_iso()),
        )
    verify_tok = _issue_auth_token(user_id, "verify_email", 60 * 60 * 24)
    notify(email, "verify-email", verify_tok)
    sid = _create_session(user_id)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=sid,
        httponly=True,
        samesite="lax",
        secure=IS_PROD,
        max_age=SESSION_ABSOLUTE_TTL,
    )
    return UserOut(
        id=user_id, email=email, name=payload.name.strip(), is_verified=False
    )


@router.post("/verify-email/confirm")
def verify_email_confirm(payload: VerifyEmailConfirm):
    uid = _consume_auth_token(payload.token, "verify_email")
    with get_conn() as conn:
        conn.execute("UPDATE users SET is_verified = 1 WHERE id = ?", (uid,))
    return {"status": "verified"}


@router.post("/login", response_model=UserOut)
def login(payload: LoginRequest, request: Request, response: Response):
    email = payload.email.strip().lower()
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    for key in (f"ip:{ip}", f"acct:{email}"):
        _LOGIN_ATTEMPTS[key] = [t for t in _LOGIN_ATTEMPTS[key] if now - t < 60]
        if len(_LOGIN_ATTEMPTS[key]) >= 5:
            log_audit("system", email, "login_locked", f"ip={ip}")
            raise HTTPException(
                status_code=429,
                detail="Too many login attempts. Try again in 1 minute.",
            )

    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, name, password_hash, is_verified FROM users WHERE email = ?",
            (email,),
        ).fetchone()
    if not row or not verify_password(payload.password, row["password_hash"]):
        _LOGIN_ATTEMPTS[f"ip:{ip}"].append(now)
        _LOGIN_ATTEMPTS[f"acct:{email}"].append(now)
        raise HTTPException(status_code=401, detail="Invalid email or password")

    sid = _create_session(row["id"])
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=sid,
        httponly=True,
        samesite="lax",
        secure=IS_PROD,
        max_age=SESSION_ABSOLUTE_TTL,
    )
    return UserOut(
        id=row["id"],
        email=row["email"],
        name=row["name"],
        is_verified=bool(row["is_verified"]),
    )


@router.post("/logout")
def logout(response: Response, acc_session: str | None = Cookie(default=None)):
    if acc_session:
        with get_conn() as conn:
            conn.execute("UPDATE sessions SET revoked = 1 WHERE id = ?", (acc_session,))
    response.delete_cookie(
        SESSION_COOKIE_NAME, httponly=True, samesite="lax", secure=IS_PROD
    )
    return {"status": "ok"}


@router.get("/me", response_model=UserOut)
def me(acc_session: str | None = Cookie(default=None)):
    uid = get_current_user_id(acc_session)
    if not uid:
        raise HTTPException(status_code=401, detail="Not authenticated")
    with get_conn() as conn:
        row = conn.execute(
            "SELECT id, email, name, is_verified FROM users WHERE id = ?", (uid,)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=401, detail="User not found")
    return UserOut(
        id=row["id"],
        email=row["email"],
        name=row["name"],
        is_verified=bool(row["is_verified"]),
    )


@router.post("/reset-password/request")
def reset_password_request(payload: ResetPasswordRequest):
    email = payload.email.strip().lower()
    with get_conn() as conn:
        row = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if row:
        tok = _issue_auth_token(row["id"], "reset_password", 60 * 15)
        notify(email, "reset-password", tok)
    return {"status": "ok", "message": "If the email exists, a reset token was issued."}


@router.post("/reset-password/confirm")
def reset_password_confirm(payload: ResetPasswordConfirm):
    uid = _consume_auth_token(payload.token, "reset_password")
    pw_hash = hash_password(payload.new_password)
    with get_conn() as conn:
        conn.execute("UPDATE users SET password_hash = ? WHERE id = ?", (pw_hash, uid))
        conn.execute("UPDATE sessions SET revoked = 1 WHERE user_id = ?", (uid,))
    return {"status": "password_reset"}
