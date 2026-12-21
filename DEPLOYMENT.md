# Tovaro Studio deployment checklist

This runbook moves the existing repository-root Vercel Services deployment to a frontend-only Vercel project, a persistent FastAPI API, one APScheduler worker and managed PostgreSQL. No infrastructure is changed by this document.

## Before pushing main

- [ ] Hold automatic production deployment or use a staging project until the migration and routing checks pass. A push to main can trigger the existing unified deployment. Record the current release and routing for rollback.
- [ ] Review `git status -sb -uall` and `git diff --stat`. After selective staging, review `git diff --cached --stat`, `git diff --cached --check` and `git diff --cached`. Include the move from apps/api/app/models.py to apps/api/app/models/__init__.py.
- [ ] Exclude local environment values, credentials, project links, databases and journals. Only sanitized example templates belong in Git.
- [ ] Set a disposable DATABASE_URL explicitly, unset DATABASE_URL_UNPOOLED and set LIVE_SENDING_ENABLED=false. In apps/api run `alembic upgrade head` and `python -m unittest discover tests` for SQLite and PostgreSQL. Tests write data. In apps/web run `npm ci`, `npm run build`, `npx tsc --noEmit` and `npm run lint`.

## Managed PostgreSQL and backend settings

- [ ] Build one release from apps/api using its Dockerfile or Python 3.13 with `python -m pip install -r requirements.txt`. Use this revision for migrations, API and worker. Run commands from apps/api or /srv in the image.
- [ ] Verify the production organization, branch, database and schema. Require TLS. Use the pooled PostgreSQL URL for DATABASE_URL and the direct URL for DATABASE_URL_UNPOOLED on the migration job. Both must address the same database. SQLAlchemy supports `postgresql+psycopg://`. Limit schema privileges to the migration role.
- [ ] Inject APP_ENV=production, AUTO_MIGRATE=false and LIVE_SENDING_ENABLED=false through the service manager. Leave VERCEL unset on the API and worker. Preserve the existing SECRET_KEY and Fernet ENCRYPTION_KEY across replicas and releases to retain session and encrypted credential compatibility.
- [ ] Set APP_URL and CORS_ORIGINS to the public HTTPS frontend origin without a trailing slash. Review OAuth callbacks and backend-only AI and mail credentials. Leave social delivery endpoints disconnected until approved. The mail sending flag does not disable social delivery.
- [ ] **Back up Neon/PostgreSQL before migrating.** Record a restorable backup identifier, timestamp, retention and restore owner. Verify restoration in isolation. Stop if backup or restore verification fails.

## One migration job before startup

- [ ] Pause the previous worker, drain writes if needed, and prevent concurrent deployments. Run one migration job from the release image before starting the new API or worker.

```sh
alembic current
alembic upgrade head
alembic current
```

- [ ] Confirm the head is `0007_content_items` and the workspace index exists on content_items. Stop on failure. Do not stamp past an error or run migrations per replica.

## Persistent processes

- [ ] Start FastAPI behind the reverse proxy. Use the host-assigned port if different.

```sh
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --no-access-log
```

- [ ] Review pending external actions before starting exactly one supervised worker. Give it automatic restart, no public port and the same database as FastAPI. Prevent overlap during rolling deployments.

```sh
python -m app.worker
```

- [ ] Check scheduler startup and database connectivity. Studio page dates and statuses are planning metadata. Actual sends use the approved publishing queue.

## Vercel frontend and HTTPS proxy

- [ ] Set the frontend project's Root Directory to **apps/web** with the **Next.js** framework, `npm ci`, `npm run build` and default build output. The repository-root vercel.json targets the existing two-service deployment.
- [ ] Set NEXT_PUBLIC_SITE_URL to the canonical origin. Leave NEXT_PUBLIC_API_URL empty for same-origin requests. Keep backend secrets out of the frontend-only project. Preserve the previous deployment's settings securely for rollback.
- [ ] **Configure production routing before switching traffic.** Next.js skips local proxy rewrites when VERCEL=1. Studio uses relative URLs. Setting API_URL alone will not route these requests. For the Vercel hostname add reviewed frontend-project external rewrites to the persistent API. Alternatively, put an edge proxy in front of both origins on a custom domain. This checklist does not install those routes.

| Public path | Destination |
| --- | --- |
| /api and /api/* | FastAPI with the original prefix, path and query |
| /health and /ready | FastAPI |
| All other paths including /_next/* | Next.js on Vercel |

- [ ] Enforce HTTPS on both hops, a 10 MB body limit, bounded timeouts and shared rate limits on authentication, mutations and webhooks. Preserve methods, raw bodies, Cookie, Set-Cookie, Origin, X-Workspace-Id, Idempotency-Key and X-Signature. Disable caching for authenticated API responses.
- [ ] Restrict direct access to the API origin. Trust forwarded addresses only from known proxies. Redact authorization headers, cookies, OAuth codes, query strings, signatures, bodies and database URLs from access and error logs. Leave localhost:3000 and development proxies unchanged.

## Verify and promote

- [ ] Check through the public origin, substituting the staging or custom hostname as appropriate.

```sh
curl -fsS https://tovaro-app.vercel.app/health
curl -fsS https://tovaro-app.vercel.app/ready
```

- [ ] Expect HTTP 200 and JSON status ok and ready respectively. Readiness checks database connectivity only. Confirm signed-out GET /api/v1/content-items returns 401.
- [ ] Sign in to a designated test workspace. Create a page, edit blocks, drag it on Kanban, schedule it, refresh and verify persistence. Confirm another workspace cannot access it. Delete only the test page. Check /, /signin, /dashboard and /studio.
- [ ] Verify a harmless job completes in staging. Check worker count, queue age, API errors and database connections. Promote after checks pass. Keep live sending disabled.
- [ ] If the release fails, stop the new worker, restore previous routing and application versions together and repeat health checks. Leave the additive table intact during code rollback. Downgrading 0007 drops Studio pages. Review writes since backup before restoring data.

## Optional local integration adapter

From apps/adapter install requirements.txt in a virtual environment, copy .env.example to .env and configure test secrets. Run `python -m unittest discover` and `python -m uvicorn main:app --env-file .env --host 127.0.0.1 --port 8010`.

The API expects HTTPS adapter URLs by default. For local-only HTTP testing, follow the [adapter smoke test guide](apps/adapter/README.md) instead of copying the template. Match DELIVERY_TOKEN, VERIFY_TOKEN, AD_SOURCE_TOKEN and EVENT_SECRET on both sides. The API also accepts the legacy AD_TOKEN. POST /simulate-inbound requires the delivery bearer, ENABLE_SIMULATION=true, and valid workspace and social account IDs. It writes inbox events to the configured test API.

Stub receipts, ad counts and verification flags are fixtures. Keep them disconnected from production. Implement authenticated provider clients and durable downstream idempotency before permitting actual sends.
