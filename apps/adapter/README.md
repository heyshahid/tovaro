# Tovaro adapter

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
