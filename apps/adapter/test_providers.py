import hashlib
import hmac
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch

import httpx
from fastapi.testclient import TestClient

from main import Delivery, app, handlers
from providers import linkedin, meta, x, youtube
from providers.common import Prepared, Preview


class ConnectorTests(unittest.TestCase):
    def setUp(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, {
            "ADAPTER_DB": str(Path(folder) / "test.db"),
            "DELIVERY_TOKEN": "test-bearer",
            "LIVE_SENDING_ENABLED": "false",
        }, clear=True))
        self.client = self.enterContext(TestClient(app))
        self.http = self.enterContext(patch("providers.common.httpx.post"))
        self.http.side_effect = AssertionError("Unexpected external HTTP request")
        self.config = dict(
            ADAPTER_WORKSPACE_ID="studio", YOUTUBE_ACCESS_TOKEN="test",
            META_PAGE_ACCESS_TOKEN="test", META_GRAPH_VERSION="v23.0",
            FACEBOOK_PAGE_ID="123", INSTAGRAM_USER_ID="456",
            LINKEDIN_ACCESS_TOKEN="test", LINKEDIN_AUTHOR_URN="urn:li:organization:123",
            LINKEDIN_VERSION="202601", X_ACCESS_TOKEN="test",
        )

    def payload(self, channel, kind="publish", **fields):
        return dict(workspace="studio", kind=kind, content=dict(
            channel=channel, text="Fixture post", approved_by="editor", **fields
        ))

    def send(self, channel, key="request"):
        return self.client.post("/delivery", json=self.payload(channel), headers={
            "Authorization": "Bearer test-bearer", "Idempotency-Key": key
        })

    def test_routing_and_missing_credentials(self):
        for channel, module in (("youtube", youtube), ("instagram", meta),
                                ("facebook", meta), ("linkedin", linkedin), ("x", x)):
            with self.subTest(channel=channel):
                self.assertIs(handlers[channel], module.prepare)
                with patch.dict(os.environ, ADAPTER_DRY_RUN="false"):
                    result = self.send(channel)
                self.assertEqual(result.status_code, 503)
                data = result.json()
                self.assertEqual(data["channel"], channel)
                self.assertTrue(data["dry_run"])
                self.assertFalse(data["delivered"])
                self.assertNotIn("id", data)
                self.assertEqual(data["reason"], "missing_credentials")
                self.assertTrue(data["missing"])
        self.http.assert_not_called()

    def test_dry_run_with_credentials_default_and_explicit(self):
        os.environ.update(self.config)
        for mode in (None, "true", "false"):
            if mode:
                os.environ["ADAPTER_DRY_RUN"] = mode
            for channel in ("youtube", "instagram", "facebook", "linkedin", "x"):
                data = self.send(channel).json()
                self.assertEqual(data["reason"], "live_sending_disabled" if mode == "false" else "dry_run")
                self.assertFalse(data["delivered"])
        self.http.assert_not_called()

    def test_explicit_acceptance_replays_even_after_configuration_change(self):
        with patch.dict(os.environ, STUB_ACCEPT_DELIVERY="true"):
            result = self.send("Instagram Reels")
        self.assertTrue(result.json()["id"].startswith("stub-instagram-"))
        replay = self.send("Instagram Reels")
        self.assertEqual(result.content, replay.content)
        self.assertEqual(replay.headers["X-Delivery-Mode"], "dry-run")
        self.http.assert_not_called()

    def test_provider_reservation_and_failure(self):
        send = Mock(return_value="provider-123")
        with patch.dict(handlers, x=lambda *_: Prepared(send)):
            self.assertEqual(self.send("x").json(), {"delivered": True, "id": "provider-123"})
            self.assertEqual(self.send("x").json()["id"], "provider-123")
            send.assert_called_once()
            send.reset_mock()
            send.side_effect = httpx.ReadTimeout("unknown")
            self.assertEqual(self.send("x", "timeout").status_code, 502)
            self.assertEqual(self.send("x", "timeout").status_code, 409)
            send.assert_called_once()

    def test_account_specific_publish_requires_binding(self):
        os.environ.update(self.config)
        for channel in ("youtube", "facebook", "instagram", "linkedin", "x"):
            payload = Delivery.model_validate(self.payload(channel, account="local-account"))
            plan = handlers[channel](payload, "key")
            self.assertEqual(plan.reason, "missing_credentials")
            self.assertIn(channel.upper() + "_ACCOUNT_ID", plan.missing)
        self.http.assert_not_called()

    def test_pending_response_is_not_a_delivery_receipt(self):
        os.environ.update(self.config)
        self.http.side_effect = None
        self.http.return_value = httpx.Response(
            202, json={"data": {"id": "pending-job"}},
            request=httpx.Request("POST", "https://example.com"),
        )
        with patch.object(x, "gate", return_value=None):
            result = self.send("x")
            self.assertEqual(result.status_code, 502)
            self.assertNotIn("id", result.json())
            self.assertEqual(self.send("x").status_code, 409)
        self.http.assert_called_once()

    def test_clients_with_mock_transport(self):
        # Exercise request construction without enabling live sending.
        os.environ.update(self.config)
        self.http.side_effect = None
        self.http.return_value = httpx.Response(
            201, json={"id": "123", "data": {"id": "123"}},
            headers={"x-restli-id": "123"}, request=httpx.Request("POST", "https://example.com")
        )
        for channel, module, endpoint, media in (
            ("youtube", youtube, "/upload/youtube/v3/videos", {"video": b"video fixture"}),
            ("facebook", meta, "/123/feed", {}),
            ("instagram", meta, "/456/media_publish", {"container_id": "77"}),
            ("linkedin", linkedin, "/rest/posts", {}),
            ("x", x, "/2/tweets", {}),
        ):
            with self.subTest(channel=channel), patch.object(module, "gate", return_value=None):
                payload = Delivery.model_validate(self.payload(channel))
                plan = module.prepare(payload, "key", **media)
                self.assertEqual(plan.send(), "123")
                self.assertTrue(self.http.call_args.args[0].endswith(endpoint))
                self.assertFalse(self.http.call_args.kwargs["follow_redirects"])
                if media:
                    self.assertIsInstance(module.prepare(payload, "key"), Preview)

    def test_public_reply_targets(self):
        os.environ.update(self.config)
        for channel, module, parent in (
            ("youtube", youtube, "comment:abc"),
            ("instagram", meta, "comment:123"),
            ("facebook", meta, "comment:123_456"),
            ("x", x, "post:123"),
        ):
            with self.subTest(channel=channel), patch.object(module, "gate", return_value=None):
                os.environ[channel.upper() + "_ACCOUNT_ID"] = "a"
                for thread, account, expected in [
                    ("private-thread", "a", Preview), (parent, "other", Preview),
                    (parent, "a", Prepared)
                ]:
                    payload = Delivery.model_validate(self.payload(
                        channel, "reply", thread=thread, account=account
                    ))
                    self.assertIsInstance(module.prepare(payload, "key"), expected)
        self.http.assert_not_called()

    def test_reply_request_shapes(self):
        os.environ.update(self.config)
        self.http.side_effect = None
        self.http.return_value = httpx.Response(
            201, json={"id": "published", "data": {"id": "published"}},
            request=httpx.Request("POST", "https://example.com"),
        )
        for channel, module, parent, path in (
            ("youtube", youtube, "comment:abc", "/youtube/v3/comments"),
            ("facebook", meta, "comment:123_456", "/123_456/comments"),
            ("instagram", meta, "comment:123", "/123/replies"),
            ("x", x, "post:123", "/2/tweets"),
        ):
            with self.subTest(channel=channel), patch.object(module, "gate", return_value=None):
                os.environ[channel.upper() + "_ACCOUNT_ID"] = "local"
                payload = Delivery.model_validate(self.payload(
                    channel, "reply", thread=parent, account="local"
                ))
                self.assertEqual(module.prepare(payload, "reply").send(), "published")
                args, kwargs = self.http.call_args
                self.assertTrue(args[0].endswith(path))
                if module is youtube:
                    self.assertEqual(kwargs["json"]["snippet"]["parentId"], "abc")
                elif module is x:
                    self.assertEqual(kwargs["json"]["reply"]["in_reply_to_tweet_id"], "123")
                else:
                    self.assertEqual(kwargs["data"]["message"], "Fixture post")

    def test_meta_raw_webhook_signature(self):
        raw = json.dumps({"message": "Hi 👋"}, ensure_ascii=False).encode()
        signature = "sha256=" + hmac.new(b"fixture", raw, hashlib.sha256).hexdigest()
        self.assertFalse(meta.verify_webhook(raw, signature))
        os.environ["META_APP_SECRET"] = "fixture"
        self.assertTrue(meta.verify_webhook(raw, signature))
        self.assertFalse(meta.verify_webhook(raw + b" ", signature))
        for invalid in (None, "", signature.encode(), signature[7:], "sha1=foo", "sha256=" + "0" * 64):
            self.assertFalse(meta.verify_webhook(raw, invalid))
        self.http.assert_not_called()
