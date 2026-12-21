import os
import unittest
from unittest.mock import patch

from app.routes.studio import adapter, adapter_url, verification


class LocalAdapterTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(patch.dict(os.environ, {
            "APP_ENV": "development", "LOCAL_ADAPTER": "true",
            "LIVE_SENDING_ENABLED": "false", "DELIVERY_TOKEN": "fixture",
            "DELIVERY_URL": "http://127.0.0.1:8010/delivery",
            "VERIFY_TOKEN": "fixture", "VERIFY_URL": "http://127.0.0.1:8010/verify",
        }, clear=True))

    def test_local_only(self):
        self.assertTrue(adapter())
        for key, value in [
            ("APP_ENV", "production"), ("VERCEL", "1"), ("LOCAL_ADAPTER", "false"),
            ("DELIVERY_URL", "http://127.0.0.1:8010/delivery?redirect=1"),
            ("DELIVERY_URL", "https://provider.example/delivery"),
        ]:
            with patch.dict(os.environ, {key: value}):
                self.assertFalse(adapter())
        self.assertFalse(adapter_url("VERIFY_URL", "delivery"))

    def test_local_verification_skips_dns(self):
        with patch("app.routes.studio.dns.resolver.resolve") as dns, patch(
            "app.routes.studio.httpx.post"
        ) as post:
            post.return_value.raise_for_status.return_value.json.return_value = {
                "deliverable": False
            }
            self.assertEqual(verification("check@example.com"), "unconfirmed")
            dns.assert_not_called()
            post.assert_called_once()
