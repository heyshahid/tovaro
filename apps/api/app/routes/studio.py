import csv, io, json, os, time, hmac
from typing import Literal
from uuid import uuid4
import dns.resolver, httpx
from bs4 import BeautifulSoup
from email_validator import validate_email, EmailNotValidError
from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field
from app.db import get_conn
from app.policy import running, safety, AgentConfig, matches
from app.routes.access import access, plan
from app.routes.auth import require_verified_user, require_workspace_role, _now_iso
from app.routes.billing import limits
from app.analysis import generate, analyze, public, transcribe
from app.security import hash_token, SECRET_KEY

router = APIRouter(prefix="/api/v1")
channels = ["YouTube Shorts", "Instagram Reels", "TikTok", "LinkedIn", "Facebook", "X"]


def now():
    return int(time.time())


def task(db, w, kind, body, state="draft", due=None):
    key = str(uuid4())
    db.execute(
        "INSERT INTO tasks(id,workspace_id,kind,body,state,due,created) VALUES(?,?,?,?,?,?,?)",
        (key, w, kind, json.dumps(body), state, due or now(), now()),
    )
    return key


def local_adapter():
    return (
        os.getenv("LOCAL_ADAPTER") == "true"
        and os.getenv("APP_ENV") == "development"
        and os.getenv("LIVE_SENDING_ENABLED") == "false"
        and os.getenv("VERCEL") != "1"
    )


def adapter_url(name, path):
    url = os.getenv(name, "")
    if os.getenv("LOCAL_ADAPTER") == "true":
        return local_adapter() and url == f"http://127.0.0.1:8010/{path}"
    return url.startswith("https://")


def adapter():
    return bool(adapter_url("DELIVERY_URL", "delivery") and os.getenv("DELIVERY_TOKEN"))


def live():
    return (
        os.getenv("LIVE_SENDING_ENABLED") == "true"
        and all(
            os.getenv(k)
            for k in (
                "SMTP_HOST",
                "SMTP_USER",
                "SMTP_PASSWORD",
                "MAIL_FROM",
                "EVENT_SECRET",
            )
        )
        and os.getenv("APP_URL", "").startswith("https://")
    )


@router.get("/w/{w}/studio")
def read(w: str, uid=Depends(access)):
    with get_conn() as db:

        def rows(sql):
            return [dict(i) for i in db.execute(sql, (w,)).fetchall()]

        tasks = rows("SELECT * FROM tasks WHERE workspace_id=? ORDER BY created DESC")
        for t in tasks:
            t["body"] = json.loads(t["body"])
            if t["kind"] == "publish" and t["body"].get("scheduled"):
                t["due"] = t["body"]["scheduled"]
        return dict(
            tasks=tasks,
            delivery=adapter(),
            live=bool(live()),
            paused=not rows(
                "SELECT paused FROM switches WHERE workspace_id=? AND paused=0"
            ),
            threads=rows("SELECT * FROM threads WHERE workspace_id=?"),
            messages=rows(
                "SELECT * FROM inbox_messages WHERE workspace_id=? ORDER BY received_at DESC"
            ),
            devices=rows(
                "SELECT id,state FROM devices WHERE workspace_id=? AND state!='pairing'"
            ),
            leads=rows("SELECT * FROM leads WHERE workspace_id=?"),
        )


class Text(BaseModel):
    keyword: str = ""
    text: str = Field(min_length=1, max_length=60000)


@router.post("/w/{w}/transcribe")
def transcript(w: str, file: UploadFile, uid=Depends(access)):
    require_verified_user(uid)
    return {"text": transcribe(w, file.file.read(9500001), file.content_type)}


@router.post("/w/{w}/generate")
def variants(w: str, p: Text, uid=Depends(access)):
    require_verified_user(uid)
    with get_conn() as db:
        running(db, w)
    source = p.text.strip()
    if source.startswith(("http://", "https://")):
        _, status, html = public(source)
        if status != 200:
            raise HTTPException(422, "Page unavailable")
        source = BeautifulSoup(html, "html.parser").get_text(" ", strip=True)
    if not source:
        raise HTTPException(422, "Empty source")
    raw = generate(
        w,
        "Analyze the source. Write one distinct native post or short video script per channel, keep X below 280 characters. Return only JSON mapping these exact keys to strings: "
        + json.dumps(channels),
        source,
    )
    try:
        drafts = json.loads(raw.strip().removeprefix("```json").removesuffix("```"))
        if not all(isinstance(drafts[c], str) and drafts[c].strip() for c in channels):
            raise ValueError
    except (KeyError, ValueError, TypeError):
        raise HTTPException(502, "Model returned incomplete variants")
    with get_conn() as db:
        for c in channels:
            task(db, w, "publish", dict(channel=c, text=drafts[c]))
    return {"status": "Drafts saved"}


class Approval(Text):
    due: int


@router.post("/w/{w}/approve/{key}")
def approve(w: str, key: str, p: Approval, uid=Depends(access)):
    require_verified_user(uid)
    with get_conn() as db:
        running(db, w)
    if not adapter():
        raise HTTPException(409, "Delivery adapter not configured")
    with get_conn() as db:
        db.execute("UPDATE workspaces SET name=name WHERE id=?", (w,))
        row = db.execute(
            "SELECT * FROM tasks WHERE workspace_id=? AND id=? AND kind IN ('publish','reply') AND state='draft'",
            (w, key),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Draft unavailable")
        if (
            row["kind"] == "publish"
            and db.execute(
                "SELECT COUNT(*) AS n FROM tasks WHERE workspace_id=? AND kind='publish' AND state NOT IN ('draft','declined') AND created>=?",
                (w, now() - 2592000),
            ).fetchone()["n"]
            >= limits[plan(db, w)["tier"]]
        ):
            raise HTTPException(403, "Publishing quota reached")
        body = json.loads(row["body"])
        body.update(text=p.text, approved_by=uid, scheduled=max(p.due, now()))
        if not db.execute(
            "UPDATE tasks SET body=?,state='queued',due=?,created=? WHERE id=? AND workspace_id=? AND state='draft'",
            (json.dumps(body), max(p.due, now()), now(), key, w),
        ).rowcount:
            raise HTTPException(409, "Draft already handled")
    return {"status": "Scheduled"}


class Thread(BaseModel):
    status: Literal["Open", "Pending", "Resolved"]
    assigned: str = ""
    notes: str = ""
    tags: str = ""


@router.post("/w/{w}/thread/{key}")
def thread(w: str, key: str, p: Thread, uid=Depends(access)):
    with get_conn() as db:
        if p.assigned:
            require_workspace_role(w, p.assigned, {"Owner", "Admin", "Member"})
        if not db.execute(
            "UPDATE threads SET status=?,assigned=?,notes=?,tags=? WHERE workspace_id=? AND id=?",
            (p.status, p.assigned, p.notes, p.tags, w, key),
        ).rowcount:
            raise HTTPException(404)
        db.execute(
            "UPDATE inbox_messages SET is_read=1 WHERE workspace_id=? AND thread_id=?",
            (w, key),
        )
    return {"status": "Saved"}


@router.post("/w/{w}/reply/{key}")
def draft(w: str, key: str, uid=Depends(access)):
    require_verified_user(uid)
    with get_conn() as db:
        running(db, w)
        rows = db.execute(
            "SELECT * FROM inbox_messages WHERE workspace_id=? AND thread_id=? ORDER BY received_at DESC LIMIT 12",
            (w, key),
        ).fetchall()
    if not rows:
        raise HTTPException(404)
    reply = generate(
        w,
        "Draft a concise helpful reply to this conversation. Do not invent commitments.",
        "\n".join(r["content"] for r in reversed(rows)),
    )
    with get_conn() as db:
        task(
            db,
            w,
            "reply",
            dict(
                text=reply,
                thread=key,
                account=rows[0]["account_id"],
                channel=rows[0]["platform"],
            ),
        )
    return {"status": "Review draft before delivery"}


def verification(email):
    if local_adapter():
        # The local fixture never needs an external DNS lookup.
        return verify_with_provider(email)
    try:
        records = dns.resolver.resolve(email.split("@")[-1], "MX", lifetime=4)
        if not any(str(r.exchange) != "." for r in records):
            return "no_mx"
    except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer):
        return "no_mx"
    except dns.exception.DNSException:
        return "dns_pending"
    return verify_with_provider(email)


def verify_with_provider(email):
    if not adapter_url("VERIFY_URL", "verify") or not os.getenv("VERIFY_TOKEN"):
        return "mx_only"
    try:
        result = (
            httpx.post(
                os.environ["VERIFY_URL"],
                headers={"Authorization": "Bearer " + os.environ["VERIFY_TOKEN"]},
                trust_env=not local_adapter(),
                json={"email": email},
                timeout=6,
            )
            .raise_for_status()
            .json()
        )
        return "verified" if result.get("deliverable") is True else "unconfirmed"
    except (httpx.HTTPError, ValueError):
        return "provider_pending"


@router.post("/w/{w}/import")
def leads(w: str, p: Text, uid=Depends(access)):
    require_verified_user(uid)
    records = list(csv.DictReader(io.StringIO(p.text.lstrip("\ufeff"))))
    if not records or len(records) > 500 or "email" not in records[0]:
        raise HTTPException(422, "Use email,company headers and 1–500 rows")
    counts = dict(invalid=0, duplicate=0, added=0)
    with get_conn() as db:
        db.execute("UPDATE workspaces SET name=name WHERE id=?", (w,))
        for row in records:
            try:
                email = validate_email(
                    (row["email"] or "").strip(), check_deliverability=False
                ).normalized.lower()
            except EmailNotValidError:
                counts["invalid"] += 1
                continue
            if db.execute(
                "SELECT id FROM leads WHERE workspace_id=? AND lower(contact_email)=?",
                (w, email),
            ).fetchone():
                counts["duplicate"] += 1
                continue
            key = str(uuid4())
            db.execute(
                "INSERT INTO leads(id,workspace_id,contact_email,company,verified,stage,created_at) VALUES(?,?,?,?,0,'pending',?)",
                (key, w, email, row.get("company") or "", _now_iso()),
            )
            task(db, w, "verify", dict(email=email, lead=key), "queued")
            counts["added"] += 1
    return counts


class Campaign(Text):
    subject: str = Field(min_length=1, max_length=160, pattern=r"^[^\r\n]+$")
    recipients: list[str] = Field(min_length=1, max_length=500)


@router.post("/w/{w}/campaign")
def campaign(w: str, p: Campaign, uid=Depends(access)):
    require_verified_user(uid)
    require_workspace_role(w, uid, {"Owner", "Admin"})
    if not live():
        raise HTTPException(409, "Sending disabled")
    with get_conn() as db:
        if not db.execute(
            "SELECT paused FROM switches WHERE workspace_id=? AND paused=0", (w,)
        ).fetchone():
            raise HTTPException(409, "Sending paused")
        targets = set()
        for key in set(p.recipients):
            r = db.execute(
                "SELECT contact_email FROM leads WHERE workspace_id=? AND id=? AND verified=1 AND NOT EXISTS (SELECT 1 FROM blocks WHERE workspace_id=? AND email=lower(leads.contact_email))",
                (w, key, w),
            ).fetchone()
            if r:
                targets.add(r["contact_email"].lower())
        running(db, w)
        if targets and safety(db, w).mode == "ask":
            task(
                db,
                w,
                "batch",
                dict(recipients=sorted(targets), subject=p.subject, text=p.text),
            )
            return {"queued": 0, "status": "Awaiting approval in AI Supervisor"}
        for email in targets:
            task(
                db,
                w,
                "mail",
                dict(email=email, text=p.text, subject=p.subject),
                "queued",
            )
        return {"queued": len(targets)}


@router.post("/w/{w}/pause/{paused}")
def pause(w: str, paused: bool, uid=Depends(access)):
    require_workspace_role(w, uid, {"Owner", "Admin"})
    if not paused and not live():
        raise HTTPException(409, "Configure and enable mail first")
    with get_conn() as db:
        if not paused:
            running(db, w)
        db.execute(
            "INSERT INTO switches VALUES(?,?) ON CONFLICT(workspace_id) DO UPDATE SET paused=excluded.paused",
            (w, int(paused)),
        )
    return {"paused": paused}


def block(db, w, email, reason):
    db.execute(
        "INSERT INTO blocks VALUES(?,?,?) ON CONFLICT DO NOTHING",
        (w, email.lower(), reason),
    )
    db.execute(
        "UPDATE leads SET verified=0,stage=? WHERE workspace_id=? AND lower(contact_email)=?",
        (reason, w, email.lower()),
    )


def sign(key):
    return hmac.digest(SECRET_KEY.encode(), key.encode(), "sha256").hex()


@router.get("/unsubscribe/{key}/{signature}")
def unsubscribe_page(key: str, signature: str):
    from fastapi.responses import HTMLResponse

    if not hmac.compare_digest(sign(key), signature):
        raise HTTPException(403)
    return HTMLResponse(
        '<title>Tovaro</title><form method="post"><button>Unsubscribe from these messages</button></form>'
    )


@router.post("/unsubscribe/{key}/{signature}")
def unsubscribe(key: str, signature: str):
    if not hmac.compare_digest(sign(key), signature):
        raise HTTPException(403)
    with get_conn() as db:
        row = db.execute(
            "SELECT * FROM tasks WHERE id=? AND kind='mail'", (key,)
        ).fetchone()
        if row:
            block(
                db,
                row["workspace_id"],
                json.loads(row["body"])["email"],
                "unsubscribed",
            )
    return {"status": "Unsubscribed"}


class Event(BaseModel):
    id: str
    workspace: str
    kind: Literal["dm", "comment", "bounce", "reply", "complaint"]
    account: str = ""
    sender: str = ""
    thread: str = ""
    content: str = ""
    task: str = ""


@router.post("/events")
async def event(request: Request):
    raw = await request.body()
    secret = os.getenv("EVENT_SECRET")
    if not secret or not hmac.compare_digest(
        hmac.digest(secret.encode(), raw, "sha256").hex(),
        request.headers.get("x-signature", ""),
    ):
        raise HTTPException(403)
    try:
        p = Event.model_validate_json(raw)
    except ValueError:
        raise HTTPException(422)
    w = p.workspace
    with get_conn() as db:
        if not db.execute(
            "INSERT INTO events VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
            (hash_token(w + ":" + p.id), w, p.kind, now()),
        ).rowcount:
            return {"status": "duplicate"}
        if p.kind in ("reply", "bounce", "complaint"):
            row = db.execute(
                "SELECT body FROM tasks WHERE workspace_id=? AND id=? AND kind='mail'",
                (w, p.task),
            ).fetchone()
            if not row:
                raise HTTPException(404)
            email = json.loads(row["body"])["email"]
            block(db, w, email, p.kind)
            if p.kind in ("bounce", "complaint") and safety(db, w).bounce:
                db.execute(
                    "INSERT INTO switches VALUES(?,1) ON CONFLICT(workspace_id) DO UPDATE SET paused=1",
                    (w,),
                )
            if p.kind == "reply" and p.content:
                thread = hash_token(w + ":email:" + email)
                db.execute(
                    "INSERT INTO threads(workspace_id,id,external_id) VALUES(?,?,?) ON CONFLICT(workspace_id,id) DO UPDATE SET status='Open'",
                    (w, thread, p.task),
                )
                db.execute(
                    "INSERT INTO inbox_messages(id,workspace_id,account_id,platform,sender,message_type,content,is_read,received_at,thread_id) VALUES(?,?,?,'email',?,'dm',?,0,?,?)",
                    (str(uuid4()), w, p.task, email, p.content, _now_iso(), thread),
                )
            db.execute(
                "UPDATE tasks SET result=? WHERE id=? AND workspace_id=?",
                (p.kind, p.task, w),
            )
        else:
            account = db.execute(
                "SELECT platform FROM social_accounts WHERE workspace_id=? AND id=?",
                (w, p.account),
            ).fetchone()
            if not account or not p.thread:
                raise HTTPException(422)
            key = hash_token(p.account + ":" + p.thread)
            db.execute(
                "INSERT INTO threads(workspace_id,id) VALUES(?,?) ON CONFLICT(workspace_id,id) DO UPDATE SET status='Open'",
                (w, key),
            )
            db.execute(
                "INSERT INTO inbox_messages(id,workspace_id,account_id,platform,sender,message_type,content,is_read,received_at,thread_id) VALUES(?,?,?,?,?,?,?,0,?,?)",
                (
                    str(uuid4()),
                    w,
                    p.account,
                    account["platform"],
                    p.sender,
                    p.kind,
                    p.content,
                    _now_iso(),
                    key,
                ),
            )
            db.execute(
                "UPDATE threads SET external_id=? WHERE workspace_id=? AND id=?",
                (p.thread, w, key),
            )
        if p.kind in ("dm", "comment") or (p.kind == "reply" and p.content):
            channel = "email" if p.kind == "reply" else account["platform"]
            trigger = "new_comment" if p.kind == "comment" else "new_dm"
            for rule in db.execute(
                "SELECT id,config FROM automations WHERE workspace_id=? AND is_active=1 AND action='ai_reply' AND trigger=? ORDER BY created_at DESC",
                (w, trigger),
            ).fetchall():
                if matches(AgentConfig.model_validate_json(rule["config"]), channel):
                    task(
                        db,
                        w,
                        "suggest",
                        dict(
                            rule=rule["id"],
                            thread=thread if channel == "email" else key,
                            account=p.task if channel == "email" else p.account,
                            channel=channel,
                        ),
                        "queued",
                    )
                    break
    return {"status": "received"}


@router.post("/w/{w}/audit")
def audit(w: str, p: Text, uid=Depends(access)):
    require_verified_user(uid)
    with get_conn() as db:
        running(db, w)
    report = analyze(p.text)
    with get_conn() as db:
        task(db, w, "audit", report, "complete")
        db.execute(
            "INSERT INTO seo_audits VALUES(?,?,?,?,?,?,?)",
            (
                str(uuid4()),
                w,
                p.text,
                p.keyword,
                report["score"],
                "complete",
                _now_iso(),
            ),
        )
    return report


@router.post("/w/{w}/snapshot")
def snapshot(w: str, p: Text, uid=Depends(access)):
    require_verified_user(uid)
    source = os.getenv("AD_SOURCE_URL", "")
    token = os.getenv("AD_SOURCE_TOKEN") or os.getenv("AD_TOKEN")
    if not adapter_url("AD_SOURCE_URL", "ad-source") or not token:
        raise HTTPException(409, "Ad data unavailable")
    data = (
        httpx.get(
            source,
            params={"domain": p.text},
            headers={"Authorization": "Bearer " + token},
            trust_env=not local_adapter(),
        )
        .raise_for_status()
        .json()
    )
    if not isinstance(data.get("active_ads"), int) or data["active_ads"] < 0:
        raise HTTPException(502, "Missing ad count")
    with get_conn() as db:
        task(
            db,
            w,
            "snapshot",
            dict(
                domain=p.text,
                source=source,
                active_ads=data["active_ads"],
                traffic=data.get("traffic"),
            ),
            "complete",
        )
        db.execute(
            "UPDATE competitors SET active_ads_count=?,estimated_monthly_traffic=? WHERE workspace_id=? AND domain=?",
            (
                data["active_ads"],
                str(data["traffic"]) if data.get("traffic") is not None else None,
                w,
                p.text,
            ),
        )
    return {"status": "Snapshot saved"}


@router.patch("/w/{w}/draft/{key}")
def edit(w: str, key: str, p: Text, uid=Depends(access)):
    with get_conn() as db:
        row = db.execute(
            "SELECT body FROM tasks WHERE workspace_id=? AND id=? AND kind IN ('publish','reply') AND state='draft'",
            (w, key),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Draft unavailable")
        body = json.loads(row["body"])
        body["text"] = p.text
        if not db.execute(
            "UPDATE tasks SET body=? WHERE id=? AND workspace_id=? AND state='draft'",
            (json.dumps(body), key, w),
        ).rowcount:
            raise HTTPException(409, "Approval already recorded")
    return {"status": "Draft saved"}
