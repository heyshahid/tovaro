import hashlib
import hmac
import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

import httpx
from fastapi.testclient import TestClient

from main import app, handlers


class AdapterTests(unittest.TestCase):
    def setUp(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, {
            "ADAPTER_DB": str(Path(folder) / "test.db"),
            "DELIVERY_TOKEN": "delivery-test",
            "VERIFY_TOKEN": "verify-test",
            "AD_SOURCE_TOKEN": "ads-test",
            "EVENT_SECRET": "fixture",
            "TOVARO_API_URL": "http://localhost:8000",
        }, clear=True))
        self.client = self.enterContext(TestClient(app))
        self.headers = {"Authorization": "Bearer delivery-test", "Idempotency-Key": "job1"}
        self.post = dict(kind="publish", workspace="w", content=dict(
            channel="YouTube Shorts", text="Hello", approved_by="owner", scheduled=1234
        ))

    def deliver(self):
        return self.client.post("/delivery", headers=self.headers, json=self.post)

    def test_bearer(self):
        for path, data in (("/delivery", self.post), ("/verify", {"email": "a@example.com"}),
                           ("/simulate-inbound", {"workspace": "w", "account": "a"})):
            self.assertEqual(self.client.post(path, json=data).status_code, 401)
        self.assertEqual(self.client.get("/ad-source?domain=a.org", headers=self.headers).status_code, 401)
        del os.environ["DELIVERY_TOKEN"]
        self.assertEqual(self.deliver().status_code, 503)

    def test_acceptance_and_deduplication(self):
        self.assertEqual(self.deliver().status_code, 503)
        accept = Mock(return_value="provider-1")
        with patch.dict(handlers, youtube=accept):
            first = self.deliver()
            self.assertEqual(first.json(), {"delivered": True, "id": "provider-1"})
            self.assertEqual(first.json(), self.deliver().json())
            accept.assert_called_once()
            self.post["content"]["text"] = "Different"
            self.assertEqual(self.deliver().status_code, 409)
            self.post["workspace"] = "another"
            self.assertEqual(self.deliver().status_code, 200)
            self.assertEqual(accept.call_count, 2)
            del self.headers["Idempotency-Key"]
            self.assertEqual(self.deliver().status_code, 422)

    def test_reply_channels(self):
        os.environ["STUB_ACCEPT_DELIVERY"] = "true"
        self.post["kind"] = "reply"
        for channel in handlers:
            self.post["content"].update(channel=channel, account="a", thread="thread")
            self.headers["Idempotency-Key"] = channel
            self.assertTrue(self.deliver().json()["id"].startswith(f"stub-{channel}-"))

    def test_fixtures(self):
        def check():
            return self.client.post("/verify", headers={"Authorization": "Bearer verify-test"},
                                    json={"email": "user@example.com"}).json()
        self.assertEqual(check(), {"deliverable": False})
        os.environ["STUB_DELIVERABLE"] = "true"
        self.assertEqual(check(), {"deliverable": True})
        ads = self.client.get("/ad-source?domain=example.com",
                              headers={"Authorization": "Bearer ads-test"})
        self.assertEqual(ads.json(), {"active_ads": 0, "traffic": None})

    @patch("main.httpx.post")
    def test_signed_event(self, post):
        payload = dict(workspace="w", account="a", content="Hello 👋", kind="comment")
        def simulate():
            return self.client.post("/simulate-inbound", headers=self.headers, json=payload)
        self.assertEqual(simulate().status_code, 403)
        post.assert_not_called()
        os.environ["ENABLE_SIMULATION"] = "true"
        post.return_value = httpx.Response(200, json={"status": "received"},
                                           request=httpx.Request("POST", "http://localhost"))
        result = simulate()
        self.assertEqual(result.status_code, 200)
        self.assertEqual(post.call_args.args[0], "http://localhost:8000/api/v1/events")
        args = post.call_args.kwargs
        raw = args["content"]
        event = json.loads(raw)
        self.assertEqual(event["content"], payload["content"])
        self.assertEqual(event["id"], result.json()["id"])
        self.assertEqual(set(event), {"id", "workspace", "account", "thread", "kind", "sender", "content"})
        expected = hmac.new(b"fixture", raw, hashlib.sha256).hexdigest()
        self.assertEqual(args["headers"]["X-Signature"], expected)
        post.side_effect = httpx.ConnectError("offline")
        self.assertEqual(simulate().status_code, 502)
