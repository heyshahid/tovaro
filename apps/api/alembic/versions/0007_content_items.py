"""Persist Studio pages and their blocks."""
import sqlalchemy as sa
from alembic import op

revision = "0007_content_items"
down_revision = "0006_command"


def upgrade():
    op.create_table(
        "content_items",
        sa.Column("id", sa.String(), primary_key=True),
        sa.Column("workspace_id", sa.Text(), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("channel", sa.String(), nullable=False),
        sa.Column("status", sa.String(), nullable=False),
        sa.Column("scheduled_date", sa.String()),
        sa.Column("scheduled_time", sa.String()),
        sa.Column("blocks", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("channel IN ('youtube','instagram','linkedin','x','tiktok','facebook')", name="ck_content_channel"),
        sa.CheckConstraint("status IN ('idea','draft','review','scheduled','published')", name="ck_content_status"),
    )
    op.create_index("ix_content_items_workspace_id", "content_items", ["workspace_id"])


def downgrade():
    op.drop_table("content_items")
