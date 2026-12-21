import os
import subprocess
import sys
import unittest
from pathlib import Path


class Serverless(unittest.TestCase):
    def test_vercel_cold_start(self):
        subprocess.run(
            [sys.executable, "-c", """
import runpy
from unittest.mock import patch
from fastapi.testclient import TestClient
with patch("app.db.init_db") as migrate, patch("apscheduler.schedulers.blocking.BlockingScheduler.start") as start:
    from main import app
    runpy.run_module("app.worker", run_name="__main__")
    with TestClient(app) as client:
        assert client.get("/health").status_code == 200
        assert client.get("/ready").status_code == 200
        assert client.get("/api/v1/auth/me").status_code == 401
    migrate.assert_not_called()
    start.assert_not_called()
"""],
            cwd=Path(__file__).resolve().parents[1],
            env=dict(os.environ, VERCEL="1", AUTO_MIGRATE="true",
                     DATABASE_URL="sqlite:///:memory:", APP_ENV="test"),
            check=True,
            timeout=30,
        )
