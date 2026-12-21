# Tovaro

MIT-licensed Next.js, FastAPI and Windows workspace. Support and privacy requests go to sam@zotirlabs.com.

## Start locally

Use Node 22+, Python 3.13 and a dedicated environment. The API reads exported variables. See [.env.example](.env.example). Use the same settings for migrations, web origin, API and worker. Never deploy the development keys. From apps/api run the following, activating your environment after creation.

```sh
python -m venv .venv
# Windows PowerShell
.venv/Scripts/Activate.ps1
python -m pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --no-access-log
```

In a second activated terminal in apps/api run `python -m app.worker`. In apps/web run `npm ci` then `npm run dev`. Open http://localhost:3000. Next proxies /api and /health. Use /docs on the web origin for setup and /docs on the API origin for OpenAPI. Configure SMTP before registering. Use Account to resend verification and create a workspace, Dashboard → Automations to configure a model, and Studio to manage drafts, threads, devices and delivery.

## Compose and cloud

Create a private root .env from the example, generate fresh independent keys, set POSTGRES_PASSWORD and run `docker compose up --build`. Use a fresh PostgreSQL volume. Back up existing databases and confirm database names and credentials before migrating older installations. Do not point a new stack at a database you have not backed up. Old SQLite data requires an explicit export and PostgreSQL import. Migration 0005 replaces legacy simulated measurements with unknown values and resets lead verification. Restore a backup for rollback.

For cloud use APP_ENV=production, managed PostgreSQL, HTTPS, canonical CORS and APP_URL origins, secure keys, mail and a reverse proxy with a 10 MB body limit, access-log redaction and rate limiting. Block private-network and metadata egress from public-page fetches. Run one migration job before starting processes with AUTO_MIGRATE=false. Run one persistent APScheduler worker. Task leases, retries and deduplication are SQL-backed. The web/API Vercel configuration alone cannot host that worker. Check /health and /ready. Keep server logs and backups access-controlled.

## Connections

Register exact public HTTPS callback URLs under the site origin.

- Google login uses /api/v1/auth/oauth/google with openid, profile and email.
- GitHub login uses /api/v1/auth/oauth/github with read:user and user:email. Link an existing account in Account → Security while signed in.
- Enable YouTube Data API and use /api/v1/connections/youtube/callback with youtube.readonly. Only upload playlist metadata is imported. Provide transcripts separately. Posting requires an external adapter.
- Publish /privacy-policy, /terms-of-service and /data-deletion. Configure /api/v1/meta/deletion for signed form callbacks. Matching numeric account handles must be the Meta app-scoped subject. Validate mappings and revocation with the actual provider before enabling Meta.
- Stripe uses two monthly USD recurring prices ($29 Pro and $79 Agency). Enable the customer portal, subscribe /api/v1/stripe/webhook to customer.subscription.created, updated and deleted, and set the endpoint signing secret. The publishing quotas are 30/500/3000 approvals per rolling 30 days. Agency enables portal branding and clients.
- AI keys live in encrypted workspace settings. Supply a model name and key for OpenAI, Gemini or Anthropic, or a local Ollama model. Media transcription uses OpenAI. Media is submitted to the configured processor. Generated deliverables are text and scripts, not rendered clips.

## Integration contracts

Adapters below require a separately operated HTTPS service. Set each URL and corresponding bearer token together. Do not point these at arbitrary user-supplied URLs. Use one trusted integration per deployment.

- DELIVERY_URL accepts POST JSON with kind (publish or reply), workspace and content (channel, text, approved_by, scheduled and, for replies, account and thread). Resolve the workspace and channel to authorized provider credentials. Deduplicate by Idempotency-Key. Return delivered=true and an id only after provider acceptance. Failed requests are retried up to four attempts. Review uncertain SMTP deliveries manually.
- VERIFY_URL accepts POST JSON containing email. Return deliverable=true only for confirmed recipients. Syntax and MX checks alone never allow sending.
- AD_SOURCE_URL accepts GET with domain and returns integer active_ads and optional traffic. Snapshot history and source are displayed in Studio.
- POST /api/v1/events with X-Signature equal to the lowercase hex HMAC-SHA256 of raw JSON using EVENT_SECRET. Supply unique id, workspace and kind. For dm/comment include local account ID, thread, sender and content. For reply/bounce/complaint include task (message ID local part). Translate and verify upstream signatures in the trusted adapter before forwarding. Repeated events are ignored.
- Leave LIVE_SENDING_ENABLED=false until sender identity, consent, event forwarding and unsubscribe tests are complete. Mail defaults to paused. Owner/Admin must enable each workspace separately. One SMTP mailbox per installation, capped at 25 daily UTC reservations by default, maximum 30. A pause prevents subsequent deliveries and cannot recall accepted messages.

## Windows

Extract the source on Windows with Python 3.13 and Tk. Run apps/desktop-agent/build.ps1. Optionally run install.ps1 for a per-user Start menu shortcut. Regenerate the public source ZIP, license and environment reference with apps/desktop-agent/package-source.ps1 after changing these files. Launch dist/Tovaro.exe, generate a five-minute code in Studio and enter the site origin and code locally. Pairing credentials stay in memory. Re-pair after restart. Use time or screenshot by text or offline speech. Local confirmation is mandatory. Remote requests additionally require dashboard approval. Files stay under the user's Tovaro directory. Ctrl+Alt+Esc stops locally. Remote revocation blocks authorization immediately and is observed on the next poll. An action already completed cannot be reversed. Build artifacts are unsigned.

## Regression

Use a separate disposable DATABASE_URL, no production credentials and LIVE_SENDING_ENABLED=false. From apps/api run `python -m unittest discover tests`. Check both SQLite and PostgreSQL. Tests create workspaces and exercise migrations and delivery with test doubles. From apps/web run `npm run build`, `npx tsc --noEmit` and `npm run lint`. Test provider sandboxes and physical Windows hotkeys before releasing.
