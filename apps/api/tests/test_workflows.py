import unittest
import uuid
from fastapi.testclient import TestClient
from app.main import app


class WorkflowsAndClipsTests(unittest.TestCase):
    def setUp(self):
        from unittest.mock import patch
        # Exercise token issuance without using a developer's SMTP account.
        self.enterContext(patch("app.mail.send"))


    def _setup(self) -> tuple[TestClient, str, str]:
        client = TestClient(app)
        email = f"wf_{uuid.uuid4().hex[:8]}@example.com"
        client.post(
            "/api/v1/auth/register",
            json={"email": email, "name": "WF User", "password": "StrongPassword123!"},
        )
        ws = client.post("/api/v1/workspaces", json={"name": "WF WS"}).json()
        wf = client.post(
            "/api/v1/repurpose",
            json={
                "workspace_id": ws["id"],
                "name": "YT to IG",
                "source_platform": "youtube",
                "destination_platform": "instagram",
            },
        ).json()
        return client, ws["id"], wf["id"]

    def test_manual_fetch_deduplicates_items(self):
        client, _, wf_id = self._setup()
        items = [
            {"source_item_id": "vid_1", "title": "First Video", "caption": "Hi"},
            {"source_item_id": "vid_1", "title": "First Video Dup", "caption": "Hi"},
        ]
        r1 = client.post(f"/api/v1/workflows/{wf_id}/fetch", json=items)
        self.assertEqual(r1.status_code, 200)
        self.assertEqual(r1.json()["inserted"], 1)

        r2 = client.post(f"/api/v1/workflows/{wf_id}/fetch", json=items)
        self.assertEqual(r2.json()["inserted"], 0)

        queue = client.get(f"/api/v1/workflows/{wf_id}/items").json()
        self.assertEqual(len(queue), 1)
        item_id = queue[0]["id"]

        # Skip & Retry
        self.assertEqual(
            client.patch(f"/api/v1/workflow-items/{item_id}", json={"action": "skip"}).json()["status"],
            "skipped",
        )
        self.assertEqual(
            client.patch(f"/api/v1/workflow-items/{item_id}", json={"action": "retry"}).json()["status"],
            "pending",
        )

    def test_duplicate_workflow_and_clips(self):
        client, ws_id, wf_id = self._setup()
        dup = client.post(f"/api/v1/workflows/{wf_id}/duplicate")
        self.assertEqual(dup.status_code, 200)
        self.assertIn("(Copy)", dup.json()["name"])

        clip = client.post(
            "/api/v1/clips",
            json={"workspace_id": ws_id, "source_item_id": "vid_1", "title": "Hook", "start_sec": 0, "end_sec": 55},
        )
        self.assertEqual(clip.status_code, 200)
        clips = client.get(f"/api/v1/workspaces/{ws_id}/clips/vid_1").json()
        self.assertEqual(len(clips), 1)


if __name__ == "__main__":
    unittest.main()
