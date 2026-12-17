# AI Command Center

All-in-one Notion-style workspace for **Multi-Account Social Media**, **Unified Inbox**, **SEO / AEO / GEO**, **AI Sales & Outreach**, **Video Automation**, and **Windows Voice + Screen Agent**.

## Structure
- `apps/web` — Next.js + Tailwind + Notion-style Workspace & Dashboard
- `apps/api` — Python FastAPI + AI Orchestrator + Social Connectors
- `apps/desktop-agent` — Windows Voice + Screen Agent (Freefall-style)
- `packages/shared` — Shared schemas & types

## Quick Start (Backend)
```bash
docker compose up -d
cd apps/api
uv venv && uv pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

## Generating Secrets (`.env`)
```bash
python -c "import secrets; print('SECRET_KEY=' + secrets.token_hex(32))"
python -c "from cryptography.fernet import Fernet; print('ENCRYPTION_KEY=' + Fernet.generate_key().decode())"
```

See [ROADMAP.md](./ROADMAP.md) for the full plan.
