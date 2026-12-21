# Tovaro adapter

## Provider connectors

Keep `ADAPTER_DRY_RUN=true` (the default) and `LIVE_SENDING_ENABLED=false`. No provider credentials are needed for tests. Store real credentials only in the adapter's secret manager. The inbound bearer tokens are independent of outbound OAuth credentials.

| Module | Adapter environment variables | Supported operations |
| --- | --- | --- |
| YouTube | `YOUTUBE_ACCESS_TOKEN`, `YOUTUBE_ACCOUNT_ID` for replies | Data API v3 public comment replies and private MP4 upload interface |
| Facebook Pages | `META_PAGE_ACCESS_TOKEN`, `META_GRAPH_VERSION`, `FACEBOOK_PAGE_ID`, `FACEBOOK_ACCOUNT_ID` for replies | Page feed posts and public comment replies |
| Instagram | `META_PAGE_ACCESS_TOKEN`, `META_GRAPH_VERSION`, `INSTAGRAM_USER_ID`, `INSTAGRAM_ACCOUNT_ID` for replies | Publishing interface for a ready container and public comment replies |
| LinkedIn | `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_AUTHOR_URN`, `LINKEDIN_VERSION` | Text posts through the Posts API. Comment delivery is unsupported. |
| X | `X_ACCESS_TOKEN`, `X_ACCOUNT_ID` for replies | User-context API v2 posts and public replies |

The adapter binds one set of provider credentials to one `ADAPTER_WORKSPACE_ID`. Keep different workspaces' credentials separate. Set the Graph version in `vNN.0` format and the LinkedIn version in `YYYYMM` format using a supported version for the app. LinkedIn accepts a person or organization URN. Supply scoped OAuth access tokens externally and rotate them before expiry. TikTok remains stub-only.

The existing text delivery contract carries no media. YouTube uploads need a trusted caller to pass MP4 bytes to `youtube.prepare(..., video=...)`. Instagram requires a previously prepared media container with the approved caption via `meta.prepare(..., container_id=...)`. The HTTP endpoint cannot publish these media types until a trusted media stage is connected. It never fetches caller-provided file paths or media URLs.

For public replies and any publish request that specifies an account, the matching `*_ACCOUNT_ID` must equal the Tovaro social account ID in `content.account`. This includes `LINKEDIN_ACCOUNT_ID` for account-specific LinkedIn posts. A trusted inbound integration must supply `comment:<provider-id>` for YouTube and Meta or `post:<provider-id>` for X in `content.thread`. Untyped threads and DMs are never automatically converted into public replies.

### Receipts and retries

- Send the existing bearer token and `Idempotency-Key` to `POST /delivery`. A dry run without explicit acceptance returns HTTP 503 with `delivered: false`, `dry_run: true`, channel, kind, reason and missing setting names. No provider call is made and no successful ID is issued.
- Only isolated fixtures should use `STUB_ACCEPT_DELIVERY=true`. It forces simulated acceptance and returns the original worker body with `delivered: true`, a `stub-...` ID and the header `X-Delivery-Mode: dry-run`. The worker counts this as sent. Leave stub acceptance off for real workloads.
- A real dispatch requires all credentials, a matching workspace, dry run explicitly disabled, live sending explicitly authorized and stub acceptance off. Only a provider receipt can complete that path. No live configuration is needed for this guide.
- Identical accepted retries return the original receipt even after settings change. Reusing a key with a different payload in the same workspace returns 409. The local SQLite file must survive restarts. Live calls reserve a key before HTTP. A timeout, HTTP 202 pending response or malformed receipt leaves an unconfirmed reservation. Reconcile the provider record manually before retrying. Do not bypass the reservation with a new key.

### Meta inbound verification

Set `META_APP_SECRET` to the Meta app secret. Call `providers.meta.verify_webhook(raw_body, signature)` with the original request bytes and the full `X-Hub-Signature-256` header before parsing. Missing, malformed or mismatched signatures return false. This helper does not expose a public webhook route. Keep the separate `EVENT_SECRET` for the adapter-to-Tovaro HMAC signature.

## Local development

The adapter accepts stub deliveries on `http://127.0.0.1:8010` and signs inbox events for FastAPI on `http://127.0.0.1:8000`. Leave the Next.js process and its proxies running at [localhost:3000](http://localhost:3000) and [Studio](http://localhost:3000/studio).

Use PowerShell from the repository root in each terminal. The commands use the shared API virtual environment because the smoke test also exercises the API worker code. Use fresh shells without exported production settings. Uvicorn's `--env-file` does not override existing environment variables.

### 1. One-time setup

Skip installation if the shared environment already has both sets of dependencies. Skip the generator if the paired local files already exist.

```powershell
if (!(Test-Path .\apps\api\.venv-check\Scripts\python.exe)) {
    py -3.13 -m venv .\apps\api\.venv-check
}
$python = (Resolve-Path .\apps\api\.venv-check\Scripts\python.exe).Path
& $python -m pip install -r apps/api/requirements.txt -r apps/adapter/requirements.txt
& $python apps/adapter/setup_local.py
```

The generator creates both ignored files with four independent random credentials and refuses to overwrite either file. If configuring manually, replace the placeholders below with independent random secrets, using the same value for each matching key across the two files. Keep these files private.

**apps/api/.env**

```dotenv
APP_ENV=development
LOCAL_ADAPTER=true
LIVE_SENDING_ENABLED=false
DATABASE_URL=sqlite:///./studio-preview.db
DELIVERY_URL=http://127.0.0.1:8010/delivery
DELIVERY_TOKEN=<delivery secret>
VERIFY_URL=http://127.0.0.1:8010/verify
VERIFY_TOKEN=<verification secret>
AD_SOURCE_URL=http://127.0.0.1:8010/ad-source
AD_SOURCE_TOKEN=<ad source secret>
EVENT_SECRET=<event signing secret>
```

**apps/adapter/.env**

```dotenv
DELIVERY_TOKEN=<delivery secret>
VERIFY_TOKEN=<verification secret>
AD_SOURCE_TOKEN=<ad source secret>
EVENT_SECRET=<event signing secret>
TOVARO_API_URL=http://127.0.0.1:8000
LIVE_SENDING_ENABLED=false
ADAPTER_DRY_RUN=true
ENABLE_SIMULATION=true
STUB_ACCEPT_DELIVERY=true
STUB_DELIVERABLE=false
STUB_ACTIVE_ADS=0
STUB_TRAFFIC=
ADAPTER_DB=adapter.db
```

Only explicit development mode with live sending disabled accepts these exact loopback URLs. Keep VERCEL unset. Local verification skips external DNS. Stub acceptance creates a SQLite receipt only. Keep the adapter off public networks and never use these settings with production data.

### 2. Run the adapter

If the service is already running, go directly to testing. To start it in a separate terminal, run

```powershell
Set-Location apps/adapter
$env:LIVE_SENDING_ENABLED = 'false'
& ..\api\.venv-check\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8010 --env-file .env --no-access-log
```

### 3. Run the local API

Restart only the API if its settings have changed. The explicit SQLite URL prevents fallback to the repository's Neon configuration. The migration command uses the process environment directly.

```powershell
Set-Location apps/api
$env:LIVE_SENDING_ENABLED = 'false'
$env:DATABASE_URL = 'sqlite:///./studio-preview.db'
$env:DATABASE_URL_UNPOOLED = $null
$env:AUTO_MIGRATE = 'false'
& .\.venv-check\Scripts\python.exe -m alembic upgrade head
if ($LASTEXITCODE -ne 0) { throw 'Local migration failed' }
& .\.venv-check\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --env-file .env --no-access-log
```

### 4. Run the checks

```powershell
Set-Location apps/adapter
& ..\api\.venv-check\Scripts\python.exe -m unittest discover
& ..\api\.venv-check\Scripts\python.exe smoke_test.py
```

The script creates a temporary workspace and account in the local preview database. The adapter authenticates the simulation request with DELIVERY_TOKEN and signs the exact JSON bytes sent to `/api/v1/events` with HMAC-SHA256 using EVENT_SECRET. Expect two HTTP 200 responses per event type, first received and then duplicate, with one inbox row each.

The script calls the worker delivery function once without starting APScheduler, replays its key, checks the receipt count, and verifies the negative mailbox verdict and ad fixture. It removes its own workspace records and receipts on exit. A failed check exits nonzero. If tokens mismatch, correct both files and restart both Python processes. No real provider credentials are needed.
