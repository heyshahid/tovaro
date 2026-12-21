import logging
import os
import time
from collections import defaultdict
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.db import get_conn, init_db
from app.api.v1.content_items import router as content_router
from app.routes.auth import router as auth_router
from app.routes.workspaces import router as workspaces_router
from app.routes.automations import router as automations_router
from app.routes.modules import router as modules_router
from app.routes.ai import router as ai_router
from app.routes.connections import router as connections_router
from app.routes.workflows import router as workflows_router

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

logging.getLogger("httpx").setLevel(logging.WARNING)
# Apply Alembic separately on Vercel, never during a function cold start.
if os.getenv("VERCEL") != "1" and os.getenv("AUTO_MIGRATE", "true") == "true":
    init_db()

app = FastAPI(
    title="Tovaro API",
    version="0.4.0",
    description="Unified Social, SEO/GEO, Sales Outreach & AI Agent Orchestrator",
)

cors_origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_RATE_BUCKET: dict[str, list[float]] = defaultdict(list)


@app.middleware("http")
async def harden_requests(request: Request, call_next):
    # CSRF Origin check for cookie-authenticated state-changing requests
    if (
        request.method in {"POST", "PUT", "PATCH", "DELETE"}
        and "acc_session" in request.cookies
    ):
        origin = request.headers.get("origin")
        if origin and origin not in cors_origins:
            return JSONResponse(
                status_code=403, content={"detail": "CSRF origin rejected"}
            )

    # Request size limit (10 MB)
    content_length = request.headers.get("content-length")
    if content_length and (not content_length.isdecimal() or len(content_length) > 10):
        return JSONResponse(status_code=400, content={"detail": "Invalid length"})
    if content_length and int(content_length) > 10 * 1024 * 1024:
        return JSONResponse(status_code=413, content={"detail": "Request too large"})

    # Simple per-IP rate limit (120 req/min)
    ip = request.client.host if request.client else "unknown"
    now = time.time()
    _RATE_BUCKET[ip] = [t for t in _RATE_BUCKET[ip] if now - t < 60]
    if len(_RATE_BUCKET[ip]) >= 120:
        return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded"})
    _RATE_BUCKET[ip].append(now)

    return await call_next(request)


from app.routes import access
from app.routes import billing
from app.routes import studio
from app.routes import devices

from app.routes import command

app.include_router(content_router)
app.include_router(command.router)
app.include_router(devices.router)
app.include_router(studio.router)
app.include_router(billing.router)
app.include_router(access.router)
app.include_router(auth_router)
app.include_router(workspaces_router)
app.include_router(automations_router)
app.include_router(modules_router)
app.include_router(ai_router)
app.include_router(connections_router)
app.include_router(workflows_router)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "ai-command-center-api"}


@app.get("/ready")
def readiness_check():
    with get_conn() as conn:
        conn.execute("SELECT 1").fetchone()
    return {"status": "ready"}
