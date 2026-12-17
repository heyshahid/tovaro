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

## Architecture

```mermaid
flowchart LR
  Web["Next.js Web (apps/web)"] -->|/api/v1/*| API["FastAPI (apps/api)"]
  API --> DB["SQLite / PostgreSQL (Alembic)"]
  API --> Jobs["APScheduler (DB JobStore)"]
  API -->|OAuth 2.0 PKCE| YT["YouTube / Social Adapters"]
  Agent["Windows Desktop Agent (apps/desktop-agent)"] -->|Pairing Code| API
```

## Connecting YouTube in Testing Mode
1. Create a Google Cloud project and enable **YouTube Data API v3**.
2. Configure OAuth Consent Screen in **Testing** mode and add your Gmail as a test user.
3. Create a Web OAuth Client with redirect URI `http://localhost:8000/api/v1/connections/youtube/callback`.
4. Set `YOUTUBE_CLIENT_ID` and `YOUTUBE_CLIENT_SECRET` in `.env`.

See [ROADMAP.md](./ROADMAP.md) for the full plan.
