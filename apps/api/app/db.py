import os
from contextlib import contextmanager
from pathlib import Path
from sqlalchemy import create_engine
from alembic.config import Config
from alembic.command import upgrade

ROOT = Path(__file__).resolve().parents[1]
if os.getenv("APP_ENV") == "production" and not os.getenv("DATABASE_URL"):
    raise RuntimeError("Production requires DATABASE_URL")
DATABASE_URL = os.environ.get(
    "DATABASE_URL", f"sqlite:///{(ROOT / 'acc.db').as_posix()}"
)
for prefix in ("postgres://", "postgresql://"):
    if DATABASE_URL.startswith(prefix):
        DATABASE_URL = "postgresql+psycopg://" + DATABASE_URL[len(prefix) :]
engine = create_engine(DATABASE_URL, pool_pre_ping=True)


class Connection:
    def __init__(self, db):
        self.db = db

    def execute(self, sql, args=()):
        if self.db.dialect.name == "postgresql":
            sql = sql.replace("?", "%s")
        result = self.db.exec_driver_sql(sql, tuple(args))
        return result.mappings() if result.returns_rows else result


@contextmanager
def get_conn():
    with engine.begin() as db:
        yield Connection(db)


def init_db():
    config = Config()
    config.set_main_option("script_location", str(ROOT / "alembic"))
    config.set_main_option("sqlalchemy.url", DATABASE_URL.replace("%", "%%"))
    upgrade(config, "head")
