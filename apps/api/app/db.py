import os
from contextlib import contextmanager
from pathlib import Path
from dotenv import dotenv_values
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from alembic.config import Config
from alembic.command import upgrade

ROOT = Path(__file__).resolve().parents[1]
# Explicit DB configuration isolates tests and deployed processes from local credentials.
local = {} if "DATABASE_URL" in os.environ else dotenv_values(
    ROOT.parents[1] / ".env.local", interpolate=False
)


def setting(name):
    return os.getenv(name, local.get(name)) or ""


def database_url(value):
    url = make_url(value)
    if url.drivername in ("postgres", "postgresql"):
        url = url.set(drivername="postgresql+psycopg")
    if (url.host or "").endswith(".neon.tech") and url.query.get("sslmode") not in (
        "verify-ca", "verify-full"
    ):
        url = url.update_query_dict({"sslmode": "require"})
    return url.render_as_string(hide_password=False)


if os.getenv("APP_ENV") == "production" and not setting("DATABASE_URL"):
    raise RuntimeError("Production requires DATABASE_URL")
DATABASE_URL = database_url(setting("DATABASE_URL") or f"sqlite:///{(ROOT / 'acc.db').as_posix()}")
MIGRATION_URL = database_url(setting("DATABASE_URL_UNPOOLED") or DATABASE_URL)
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
    config.set_main_option("sqlalchemy.url", MIGRATION_URL.replace("%", "%%"))
    upgrade(config, "head")
