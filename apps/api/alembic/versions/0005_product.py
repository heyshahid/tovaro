from alembic import op
import sqlalchemy as sa

revision = "0005_product"
down_revision = "0004_workflow_queue_and_clips"

schemas = {
    "identities": "provider TEXT, subject TEXT, user_id TEXT NOT NULL, PRIMARY KEY(provider,subject), UNIQUE(provider,user_id)",
    "invites": "digest TEXT PRIMARY KEY, workspace_id TEXT, email TEXT, role TEXT, expires BIGINT",
    "plans": "workspace_id TEXT PRIMARY KEY, customer TEXT UNIQUE, subscription TEXT, tier TEXT DEFAULT 'free', brand TEXT, updated BIGINT DEFAULT 0",
    "threads": "workspace_id TEXT, id TEXT, external_id TEXT, assigned TEXT, status TEXT DEFAULT 'Open', tags TEXT, notes TEXT, PRIMARY KEY(workspace_id,id)",
    "tasks": "id TEXT PRIMARY KEY, workspace_id TEXT NOT NULL, kind TEXT, body TEXT, state TEXT, due BIGINT, tries INTEGER DEFAULT 0, result TEXT, created BIGINT, UNIQUE(workspace_id,id)",
    "events": "id TEXT PRIMARY KEY, workspace_id TEXT, kind TEXT, created BIGINT",
    "blocks": "workspace_id TEXT, email TEXT, reason TEXT, PRIMARY KEY(workspace_id,email)",
    "devices": "id TEXT PRIMARY KEY, workspace_id TEXT, secret TEXT UNIQUE, expires BIGINT, state TEXT",
    "switches": "workspace_id TEXT PRIMARY KEY, paused INTEGER DEFAULT 1",
    "receipts": "id TEXT PRIMARY KEY, created BIGINT",
}


def upgrade():
    for name, fields in schemas.items():
        op.execute(f"CREATE TABLE {name} ({fields})")
    op.execute("CREATE INDEX task_due ON tasks(state,due)")
    op.execute("CREATE INDEX task_scope ON tasks(workspace_id,kind)")
    op.execute("UPDATE workspace_members SET role='Member' WHERE role='Editor'")
    op.execute("UPDATE workspace_members SET role='Client' WHERE role='Viewer'")
    op.execute("ALTER TABLE inbox_messages ADD COLUMN thread_id TEXT")
    op.execute("UPDATE inbox_messages SET thread_id=id")
    op.execute(
        "INSERT INTO threads(workspace_id,id) SELECT workspace_id,id FROM inbox_messages"
    )
    for table, col, typ in [
        ("seo_audits", "geo_score", sa.Integer()),
        ("competitors", "active_ads_count", sa.Integer()),
        ("competitors", "estimated_monthly_traffic", sa.Text()),
    ]:
        with op.batch_alter_table(table) as batch:
            batch.alter_column(
                col, existing_type=typ, nullable=True, server_default=None
            )
        op.execute(f"UPDATE {table} SET {col}=NULL")
    op.execute("UPDATE seo_audits SET status='pending'")
    with op.batch_alter_table("leads") as batch:
        batch.alter_column("verified", existing_type=sa.Integer(), server_default="0")
    op.execute("UPDATE leads SET verified=0")


def downgrade():
    raise RuntimeError(
        "Restore the pre-upgrade backup to preserve workflow and membership data"
    )
