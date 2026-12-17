"""Add module tables (automations, seo_audits, leads, competitors, repurpose_workflows)

Revision ID: 0002_module_tables
Revises: 0001_baseline
Create Date: 2026-12-17
"""
from alembic import op

revision = "0002_module_tables"
down_revision = "0001_baseline"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS automations (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            name TEXT NOT NULL,
            trigger TEXT NOT NULL,
            action TEXT NOT NULL,
            is_active INTEGER NOT NULL DEFAULT 1,
            runs_count INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );
        """
    )
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS seo_audits (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            domain TEXT NOT NULL,
            target_keyword TEXT NOT NULL,
            geo_score INTEGER NOT NULL DEFAULT 82,
            status TEXT NOT NULL DEFAULT 'ready',
            created_at TEXT NOT NULL
        );
        """
    )
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS leads (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            company TEXT NOT NULL,
            contact_email TEXT NOT NULL,
            channel TEXT NOT NULL DEFAULT 'email',
            verified INTEGER NOT NULL DEFAULT 1,
            stage TEXT NOT NULL DEFAULT 'new',
            created_at TEXT NOT NULL
        );
        """
    )
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS competitors (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            domain TEXT NOT NULL,
            ad_platforms TEXT NOT NULL,
            tracked_tags TEXT NOT NULL,
            active_ads_count INTEGER NOT NULL DEFAULT 12,
            estimated_monthly_traffic TEXT NOT NULL DEFAULT '24.5K',
            created_at TEXT NOT NULL
        );
        """
    )
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS repurpose_workflows (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            name TEXT NOT NULL,
            source_platform TEXT NOT NULL,
            source_content_type TEXT NOT NULL,
            destination_platform TEXT NOT NULL,
            publish_mode TEXT NOT NULL,
            remove_watermark INTEGER NOT NULL DEFAULT 1,
            burn_captions INTEGER NOT NULL DEFAULT 1,
            is_active INTEGER NOT NULL DEFAULT 1,
            queue_count INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );
        """
    )


def downgrade() -> None:
    for tbl in [
        "repurpose_workflows",
        "competitors",
        "leads",
        "seo_audits",
        "automations",
    ]:
        op.execute(f"DROP TABLE IF EXISTS {tbl};")
