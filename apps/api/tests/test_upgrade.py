import tempfile, unittest
from pathlib import Path
from sqlalchemy import create_engine, inspect
from alembic.config import Config
from alembic.command import upgrade
from app.db import ROOT


class Migration(unittest.TestCase):
    def test_existing_editor(self):
        with tempfile.TemporaryDirectory() as folder:
            url = "sqlite:///" + (Path(folder) / "upgrade.db").as_posix()
            c = Config()
            c.set_main_option("script_location", str(ROOT / "alembic"))
            c.set_main_option("sqlalchemy.url", url)
            upgrade(c, "0004_workflow_queue_and_clips")
            engine = create_engine(url)
            with engine.begin() as db:
                db.exec_driver_sql(
                    "INSERT INTO workspace_members VALUES('w','u','Editor','2026')"
                )
                db.exec_driver_sql(
                    "INSERT INTO leads(id,workspace_id,company,contact_email,created_at) VALUES('l','w','firm','person@example.com','2026')"
                )
            upgrade(c, "head")
            upgrade(c, "head")
            with engine.begin() as db:
                self.assertEqual(
                    db.exec_driver_sql("SELECT role FROM workspace_members").scalar(),
                    "Member",
                )
                self.assertEqual(
                    db.exec_driver_sql("SELECT verified FROM leads").scalar(), 0
                )
                self.assertTrue(
                    {
                        "oauth_states",
                        "automations",
                        "repurpose_workflows",
                        "tasks",
                        "devices",
                    }.issubset(inspect(db).get_table_names())
                )
            engine.dispose()
