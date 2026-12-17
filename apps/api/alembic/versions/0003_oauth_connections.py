"""Add oauth_states table and OAuth columns on social_accounts

Revision ID: 0003_oauth_connections
Revises: 0002_module_tables
Create Date: 2026-12-17
"""
from alembic import op

revision = "0003_oauth_connections"
down_revision = "0002_module_tables"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS oauth_states (
            state TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            user_id TEXT NOT NULL,
            platform TEXT NOT NULL,
            code_verifier TEXT NOT NULL,
            expires_at INTEGER NOT NULL,
            used INTEGER NOT NULL DEFAULT 0
        );
        """
    )
    op.execute("ALTER TABLE social_accounts ADD COLUMN refresh_token_enc TEXT;")
    op.execute("ALTER TABLE social_accounts ADD COLUMN avatar_url TEXT;")
    op.execute("ALTER TABLE social_accounts ADD COLUMN quota_used INTEGER NOT NULL DEFAULT 0;")


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS oauth_states;")
