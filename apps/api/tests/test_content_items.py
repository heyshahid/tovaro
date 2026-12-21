import unittest
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
from app.main import app, _RATE_BUCKET
from app.db import get_conn

URL = "/api/v1/content-items"


class StudioTests(unittest.TestCase):
    def setUp(self):
        _RATE_BUCKET.clear()
        self.client = TestClient(app)
        with patch("app.routes.auth.notify"):
            self.uid = self.client.post("/api/v1/auth/register", json={
                "name": "Writer", "email": f"{uuid4()}@example.com",
                "password": "test-content-password",
            }).json()["id"]
        self.w = self.client.post("/api/v1/workspaces", json={"name": "Studio"}).json()["id"]

    def test_crud(self):
        block = dict(id="a", type="checklist", content="Record clip", checked=True)
        result = self.client.post(URL, json=dict(title="Short", blocks=[block]))
        self.assertEqual(result.status_code, 201)
        page = result.json()
        path = URL + "/" + page["id"]
        self.assertEqual(self.client.get(URL).json(), [page])
        edit = dict(channel="linkedin", status="scheduled",
                    scheduled_date="2028-02-29", scheduled_time="08:45")
        updated = self.client.patch(path, json=edit).json()
        self.assertEqual(updated["blocks"], [block])
        self.assertEqual(updated["title"], "Short")
        self.assertEqual(self.client.get(path).json(), updated)
        for key, value in edit.items():
            self.assertEqual(updated[key], value)
        for bad in ({"scheduled_date": "2027-02-29"}, {"scheduled_time": "25:00"},
                    {"workspace_id": "other"}, {"status": "invalid"}, {"blocks": [block, block]}):
            self.assertEqual(self.client.patch(path, json=bad).status_code, 422)
        self.assertIsNone(self.client.patch(path, json={"scheduled_date": None}).json()["scheduled_date"])
        self.assertEqual(self.client.delete(path).status_code, 204)
        self.assertEqual(self.client.get(path).status_code, 404)
        self.assertEqual(self.client.get(URL).json(), [])

    def test_workspace_isolation(self):
        page = self.client.post(URL, json={"workspace_id": self.w}).json()
        other = self.client.post("/api/v1/workspaces", json={"name": "Other"}).json()["id"]
        self.assertEqual(self.client.get(URL).status_code, 400)
        self.client.headers["X-Workspace-Id"] = other
        self.assertEqual(self.client.get(URL).json(), [])
        path = URL + "/" + page["id"]
        for method in ("GET", "PATCH", "DELETE"):
            self.assertEqual(self.client.request(method, path, json={}).status_code, 404)
        self.client.headers["X-Workspace-Id"] = self.w
        self.assertEqual(self.client.get(path).status_code, 200)
        with get_conn() as db:
            db.execute("UPDATE workspace_members SET role='Client' WHERE workspace_id=?", (self.w,))
        self.assertEqual(self.client.get(URL).status_code, 403)
        self.assertEqual(self.client.post(URL, json={}).status_code, 403)
        self.client.headers["X-Workspace-Id"] = str(uuid4())
        self.assertEqual(self.client.get(path).status_code, 403)
        self.assertEqual(TestClient(app).get(URL).status_code, 401)
