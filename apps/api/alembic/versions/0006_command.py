"""Persist workspace safety policy and per-rule configuration."""

from alembic import op

revision = "0006_command"
down_revision = "0005_product"


def upgrade():
    op.execute("ALTER TABLE automations ADD COLUMN config TEXT NOT NULL DEFAULT '{}'")
    op.execute(
        "CREATE TABLE supervisor_policy(workspace_id TEXT PRIMARY KEY, policy TEXT NOT NULL)"
    )
    op.execute("CREATE INDEX command_history ON tasks(workspace_id,created)")


def downgrade():
    op.drop_index("command_history", table_name="tasks")
    op.drop_table("supervisor_policy")
    with op.batch_alter_table("automations") as table:
        table.drop_column("config")
