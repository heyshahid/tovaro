"""Add workflow_items (with dedup constraint) and video_clips tables

Revision ID: 0004_workflow_queue_and_clips
Revises: 0003_oauth_connections
Create Date: 2026-12-17
"""
from alembic import op

revision = "0004_workflow_queue_and_clips"
down_revision = "0003_oauth_connections"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS workflow_items (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            workflow_id TEXT NOT NULL,
            source_item_id TEXT NOT NULL,
            destination_platform TEXT NOT NULL,
            title TEXT NOT NULL,
            caption TEXT NOT NULL DEFAULT '',
            thumbnail_url TEXT,
            source_url TEXT,
            destination_url TEXT,
            status TEXT NOT NULL DEFAULT 'pending',
            error_reason TEXT,
            scheduled_for TEXT,
            created_at TEXT NOT NULL,
            UNIQUE(workflow_id, source_item_id, destination_platform)
        );
        """
    )
    op.execute(
        """
        CREATE TABLE IF NOT EXISTS video_clips (
            id TEXT PRIMARY KEY,
            workspace_id TEXT NOT NULL,
            source_item_id TEXT NOT NULL,
            title TEXT NOT NULL,
            start_sec INTEGER NOT NULL,
            end_sec INTEGER NOT NULL,
            created_at TEXT NOT NULL
        );
        """
    )


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS video_clips;")
    op.execute("DROP TABLE IF EXISTS workflow_items;")
