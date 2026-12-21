import os, secrets, time, base64, hashlib, json, hmac
from typing import Literal
from uuid import uuid4
from urllib.parse import urlencode
import httpx
from fastapi import APIRouter, Depends, Request, HTTPException, Form
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, EmailStr
from app.db import get_conn
from app.mail import SITE, notify
from app.routes import auth as a
from app.security import hash_token, hash_password, IS_PROD, decrypt_secret
from app.routes.connections import _yt

router = APIRouter(prefix="/api/v1")


def user(request: Request):
    uid = a.get_current_user_id(request.cookies.get("acc_session"))
    if not uid:
        raise HTTPException(401, "Sign in first")
    return uid


def access(w: str, uid=Depends(user)):
    a.require_workspace_role(w, uid, {"Owner", "Admin", "Member"})
    return uid


def plan(db, w):
    row = db.execute("SELECT * FROM plans WHERE workspace_id=?", (w,)).fetchone()
    return row or {"tier": "free", "brand": None, "customer": None}


@router.get("/auth/providers")
def providers():
    return [
        p
        for p in ("google", "github")
        if all(os.getenv(p.upper() + s) for s in ("_CLIENT_ID", "_CLIENT_SECRET"))
    ]


@router.post("/auth/resend")
def resend(uid=Depends(user)):
    with get_conn() as db:
        email = db.execute("SELECT email FROM users WHERE id=?", (uid,)).fetchone()[
            "email"
        ]
    if not notify(
        email, "verify-email", a._issue_auth_token(uid, "verify_email", 86400)
    ):
        raise HTTPException(503, "Configure transactional mail first")
    return {"status": "Sent"}


@router.get("/auth/oauth/{provider}")
def oauth(
    provider: Literal["google", "github"],
    request: Request,
    code: str = "",
    state: str = "",
    link: bool = False,
):
    if provider not in providers():
        raise HTTPException(503, "Provider unavailable")
    google = provider == "google"
    callback = f"{SITE}/api/v1/auth/oauth/{provider}"
    uid = a.get_current_user_id(request.cookies.get("acc_session"))
    client = os.environ[provider.upper() + "_CLIENT_ID"]
    if not code:
        if link:
            user(request)
        nonce = secrets.token_urlsafe()
        verifier = secrets.token_urlsafe(48)
        challenge = (
            base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest())
            .decode()
            .rstrip("=")
        )
        with get_conn() as db:
            db.execute(
                "INSERT INTO oauth_states VALUES(?,?,?,?,?,?,0)",
                (
                    hash_token(nonce),
                    "login",
                    uid if link else "",
                    provider,
                    verifier,
                    int(time.time()) + 600,
                ),
            )
        url = (
            "https://accounts.google.com/o/oauth2/v2/auth"
            if google
            else "https://github.com/login/oauth/authorize"
        )
        out = RedirectResponse(
            url
            + "?"
            + urlencode(
                dict(
                    client_id=client,
                    state=nonce,
                    redirect_uri=callback,
                    response_type="code",
                    scope="openid email profile" if google else "read:user user:email",
                    code_challenge=challenge,
                    code_challenge_method="S256",
                )
            )
        )
        out.set_cookie(
            "oauth", nonce, httponly=True, secure=IS_PROD, max_age=600, samesite="lax"
        )
        return out
    if not state or not secrets.compare_digest(request.cookies.get("oauth", ""), state):
        raise HTTPException(400, "Restart sign-in")
    with get_conn() as db:
        flow = db.execute(
            "DELETE FROM oauth_states WHERE workspace_id='login' AND state=? AND platform=? AND expires_at>? RETURNING *",
            (hash_token(state), provider, int(time.time())),
        ).fetchone()
    if not flow or (flow["user_id"] and uid != flow["user_id"]):
        raise HTTPException(403, "Invalid session")
    with httpx.Client(timeout=12, headers={"Accept": "application/json"}) as http:
        token = (
            http.post(
                "https://oauth2.googleapis.com/token"
                if google
                else "https://github.com/login/oauth/access_token",
                data=dict(
                    grant_type="authorization_code",
                    client_id=client,
                    client_secret=os.environ[provider.upper() + "_CLIENT_SECRET"],
                    redirect_uri=callback,
                    code=code,
                    code_verifier=flow["code_verifier"],
                ),
            )
            .json()
            .get("access_token")
        )
        if not token:
            raise HTTPException(400, "Authorization failed")
        http.headers["Authorization"] = "Bearer " + token
        profile = (
            http.get(
                "https://openidconnect.googleapis.com/v1/userinfo"
                if google
                else "https://api.github.com/user"
            )
            .raise_for_status()
            .json()
        )
        subject = str(profile["sub" if google else "id"])
        email = (
            (profile.get("email") if profile.get("email_verified") else None)
            if google
            else next(
                (
                    e["email"]
                    for e in http.get("https://api.github.com/user/emails")
                    .raise_for_status()
                    .json()
                    if e["verified"] and e["primary"]
                ),
                None,
            )
        )
    if not email:
        raise HTTPException(403, "Verified email required")
    email = email.lower()
    with get_conn() as db:
        match = db.execute(
            "SELECT user_id FROM identities WHERE provider=? AND subject=?",
            (provider, subject),
        ).fetchone()
        if match:
            if flow["user_id"] and uid != match["user_id"]:
                raise HTTPException(409, "Already linked")
            uid = match["user_id"]
        else:
            uid = flow["user_id"]
            if not uid:
                if db.execute(
                    "SELECT id FROM users WHERE email=?", (email,)
                ).fetchone():
                    raise HTTPException(
                        409, "Sign in with your existing method and link in Security"
                    )
                uid = str(uuid4())
                db.execute(
                    "INSERT INTO users(id,email,name,password_hash,is_verified,created_at) VALUES(?,?,?,?,1,?)",
                    (
                        uid,
                        email,
                        profile.get("name") or email,
                        hash_password(secrets.token_urlsafe()),
                        a._now_iso(),
                    ),
                )
            db.execute("INSERT INTO identities VALUES(?,?,?)", (provider, subject, uid))
    out = RedirectResponse(SITE + "/dashboard")
    out.delete_cookie("oauth")
    out.set_cookie(
        "acc_session",
        a._create_session(uid),
        httponly=True,
        secure=IS_PROD,
        max_age=a.SESSION_ABSOLUTE_TTL,
        samesite="lax",
    )
    return out


@router.get("/w/{w}/team")
def team(w: str, uid=Depends(access)):
    with get_conn() as db:
        return [
            dict(r)
            for r in db.execute(
                "SELECT u.name,u.id,m.role FROM users u JOIN workspace_members m ON u.id=m.user_id WHERE m.workspace_id=?",
                (w,),
            ).fetchall()
        ]


class Invite(BaseModel):
    email: EmailStr
    role: Literal["Admin", "Member", "Client"]


@router.post("/w/{w}/invite")
def invite(w: str, p: Invite, uid=Depends(access)):
    a.require_verified_user(uid)
    a.require_workspace_role(
        w, uid, {"Owner"} if p.role == "Admin" else {"Admin", "Owner"}
    )
    raw = secrets.token_urlsafe()
    with get_conn() as db:
        if p.role == "Client" and plan(db, w)["tier"] != "agency":
            raise HTTPException(403, "Agency required")
        db.execute(
            "INSERT INTO invites VALUES(?,?,?,?,?)",
            (hash_token(raw), w, p.email.lower(), p.role, int(time.time()) + 172800),
        )
        if not notify(p.email, "onboarding", raw):
            raise HTTPException(503, "Invitation could not be sent")
    return {"status": "Invited"}


@router.post("/accept")
def accept(p: a.VerifyEmailConfirm, uid=Depends(user)):
    a.require_verified_user(uid)
    with get_conn() as db:
        row = db.execute(
            "DELETE FROM invites WHERE digest=? AND expires>? AND email=(SELECT email FROM users WHERE id=?) RETURNING *",
            (hash_token(p.token), int(time.time()), uid),
        ).fetchone()
        if not row:
            raise HTTPException(400, "Invalid invitation or wrong email")
        db.execute(
            "INSERT INTO workspace_members VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
            (row["workspace_id"], uid, row["role"], a._now_iso()),
        )
        return {"workspace": row["workspace_id"]}


@router.delete("/w/{w}/team/{member}")
def remove(w: str, member: str, uid=Depends(access)):
    role = a.require_workspace_role(w, uid, {"Owner", "Admin"})
    with get_conn() as db:
        if not db.execute(
            "DELETE FROM workspace_members WHERE workspace_id=? AND user_id=? AND role!='Owner' AND (role!='Admin' OR ?='Owner')",
            (w, member, role),
        ).rowcount:
            raise HTTPException(403, "Member cannot be removed")
        db.execute(
            "DELETE FROM oauth_states WHERE workspace_id=? AND user_id=?", (w, member)
        )
        db.execute(
            "UPDATE threads SET assigned=NULL WHERE workspace_id=? AND assigned=?",
            (w, member),
        )
    return {"status": "Removed"}


@router.get("/w/{w}/portal")
def portal(w: str, uid=Depends(user)):
    a.require_workspace_role(w, uid, {"Owner", "Admin", "Member", "Client"})
    with get_conn() as db:
        sub = plan(db, w)
        if sub["tier"] != "agency":
            raise HTTPException(403, "Agency required")
        return {
            "brand": sub["brand"],
            "published": [
                {
                    "body": json.dumps(
                        {
                            k: v
                            for k, v in json.loads(i["body"]).items()
                            if k in ("text", "channel")
                        }
                    ),
                    "due": i["due"],
                }
                for i in db.execute(
                    "SELECT body,due FROM tasks WHERE workspace_id=? AND kind='publish' AND state='sent'",
                    (w,),
                ).fetchall()
            ],
        }


@router.post("/auth/delete/request")
def request_delete(uid=Depends(user)):
    with get_conn() as db:
        email = db.execute("SELECT email FROM users WHERE id=?", (uid,)).fetchone()[
            "email"
        ]
    if not notify(email, "data-deletion", a._issue_auth_token(uid, "delete", 900)):
        raise HTTPException(503, "Mail unavailable")
    return {"status": "Check your email to confirm"}


@router.post("/auth/delete")
def delete(p: a.VerifyEmailConfirm, uid=Depends(user)):
    if a._consume_auth_token(p.token, "delete") != uid:
        raise HTTPException(403, "Account mismatch")
    with get_conn() as db:
        for row in db.execute(
            "SELECT workspace_id FROM workspace_members WHERE user_id=? AND role='Owner'",
            (uid,),
        ).fetchall():
            w = row["workspace_id"]
            if plan(db, w)["tier"] != "free":
                raise HTTPException(409, "Cancel active subscription before deleting")
            for acc in db.execute(
                "SELECT COALESCE(refresh_token_enc,access_token_enc) AS access_token_enc FROM social_accounts WHERE workspace_id=? AND platform='youtube'",
                (w,),
            ).fetchall():
                if acc["access_token_enc"] and not _yt.revoke(
                    decrypt_secret(acc["access_token_enc"])
                ):
                    raise HTTPException(503, "Revocation failed. Retry deletion")
            for table in "content_items supervisor_policy workspace_members social_accounts inbox_messages ai_settings audit_logs automations seo_audits leads competitors repurpose_workflows oauth_states workflow_items video_clips invites plans threads tasks events blocks devices switches".split():
                db.execute(f"DELETE FROM {table} WHERE workspace_id=?", (w,))
            db.execute("DELETE FROM workspaces WHERE id=?", (w,))
        db.execute(
            "DELETE FROM invites WHERE email=(SELECT email FROM users WHERE id=?)",
            (uid,),
        )
        for table in "sessions auth_tokens workspace_members identities oauth_states audit_logs".split():
            db.execute(f"DELETE FROM {table} WHERE user_id=?", (uid,))
        db.execute("UPDATE threads SET assigned=NULL WHERE assigned=?", (uid,))
        db.execute("DELETE FROM users WHERE id=?", (uid,))
    return {"status": "Deleted"}


@router.post("/meta/deletion")
def meta(signed_request: str = Form()):
    secret = os.getenv("META_APP_SECRET")
    if not secret:
        raise HTTPException(503, "Meta unavailable")
    try:
        signature, data = signed_request.split(".")
        if not hmac.compare_digest(
            base64.urlsafe_b64decode(signature + "==="),
            hmac.digest(secret.encode(), data.encode(), "sha256"),
        ):
            raise ValueError
        payload = json.loads(base64.urlsafe_b64decode(data + "==="))
        subject = str(payload["user_id"])
        if not subject.isdigit() or payload["algorithm"].upper() != "HMAC-SHA256":
            raise ValueError
    except Exception:
        raise HTTPException(400, "Invalid request")
    receipt = secrets.token_urlsafe()
    with get_conn() as db:
        for row in db.execute(
            "SELECT id,workspace_id FROM social_accounts WHERE platform IN ('facebook','instagram') AND handle=?",
            (subject,),
        ).fetchall():
            for item in db.execute(
                "SELECT id,body FROM tasks WHERE workspace_id=? AND kind='reply'",
                (row["workspace_id"],),
            ).fetchall():
                if json.loads(item["body"]).get("account") == row["id"]:
                    db.execute("DELETE FROM tasks WHERE id=?", (item["id"],))
            db.execute(
                "DELETE FROM threads WHERE workspace_id=? AND id IN (SELECT thread_id FROM inbox_messages WHERE account_id=?)",
                (row["workspace_id"], row["id"]),
            )
            db.execute("DELETE FROM inbox_messages WHERE account_id=?", (row["id"],))
            db.execute("DELETE FROM social_accounts WHERE id=?", (row["id"],))
        db.execute(
            "INSERT INTO receipts VALUES(?,?)", (hash_token(receipt), int(time.time()))
        )
    return {
        "url": SITE + "/api/v1/meta/deletion/" + receipt,
        "confirmation_code": receipt,
    }


@router.get("/meta/deletion/{receipt}")
def receipt_status(receipt: str):
    with get_conn() as db:
        if not db.execute(
            "SELECT id FROM receipts WHERE id=?", (hash_token(receipt),)
        ).fetchone():
            raise HTTPException(404)
    return {"status": "Processed"}


@router.patch("/w/{w}/team/{member}/{role}")
def update_member(
    w: str, member: str, role: Literal["Admin", "Member", "Client"], uid=Depends(access)
):
    a.require_workspace_role(w, uid, {"Owner"})
    with get_conn() as db:
        if role == "Client" and plan(db, w)["tier"] != "agency":
            raise HTTPException(403, "Agency required")
        if not db.execute(
            "UPDATE workspace_members SET role=? WHERE workspace_id=? AND user_id=? AND role!='Owner'",
            (role, w, member),
        ).rowcount:
            raise HTTPException(403, "Cannot change this membership")
        if role == "Client":
            db.execute(
                "DELETE FROM oauth_states WHERE workspace_id=? AND user_id=?",
                (w, member),
            )
            db.execute(
                "UPDATE threads SET assigned=NULL WHERE workspace_id=? AND assigned=?",
                (w, member),
            )
    return {"status": "Role updated"}
