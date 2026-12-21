import unittest
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.db import get_conn
from app.security import decrypt_secret, encrypt_secret, mask_secret


class SecurityAndIdorTests(unittest.TestCase):
    def setUp(self):
        from unittest.mock import patch
        # Exercise token issuance without using a developer's SMTP account.
        self.enterContext(patch("app.mail.send"))


    def _register_user(self, client: TestClient, prefix: str, verified: bool = True) -> tuple[str, str]:
        email = f"{prefix}_{uuid.uuid4().hex[:8]}@example.com"
        res = client.post(
            "/api/v1/auth/register",
            json={"email": email, "name": prefix, "password": "StrongPassword123!"},
        )
        self.assertEqual(res.status_code, 200)
        uid = res.json()["id"]
        if verified:
            with get_conn() as conn:
                conn.execute("UPDATE users SET is_verified = 1 WHERE id = ?", (uid,))
        return uid, email

    def test_health_and_ready(self):
        client = TestClient(app)
        self.assertEqual(client.get("/health").status_code, 200)
        self.assertEqual(client.get("/ready").status_code, 200)

    def test_fernet_encryption_and_masking(self):
        raw = "sk-test-1234567890abcd"
        enc = encrypt_secret(raw)
        self.assertTrue(enc.startswith("gAAAAA"))
        self.assertEqual(decrypt_secret(enc), raw)
        self.assertEqual(mask_secret(raw), "****abcd")

    def test_email_verification_required_for_connect_account(self):
        client = TestClient(app)
        self._register_user(client, "unverified", verified=False)
        ws = client.post("/api/v1/workspaces", json={"name": "Unverified WS"}).json()
        res = client.post(
            "/api/v1/accounts",
            json={
                "workspace_id": ws["id"],
                "platform": "youtube",
                "account_name": "My Channel",
                "handle": "@mychannel",
            },
        )
        self.assertEqual(res.status_code, 403)
        self.assertIn("verify your email", res.json()["detail"].lower())

    def test_idor_workspace_isolation_read_create_and_delete(self):
        client_a = TestClient(app)
        client_b = TestClient(app)
        uid_a, _ = self._register_user(client_a, "userA")
        uid_b, _ = self._register_user(client_b, "userB")

        ws_a = client_a.post("/api/v1/workspaces", json={"name": "Workspace A"}).json()
        ws_id = ws_a["id"]

        # Create items in Workspace A
        auto_a = client_a.post(
            "/api/v1/automations",
            json={"workspace_id": ws_id, "name": "Rule A", "trigger": "new_dm", "action": "ai_reply"},
        ).json()
        seo_a = client_a.post(
            "/api/v1/seo",
            json={"workspace_id": ws_id, "domain": "a.com", "target_keyword": "ai"},
        ).json()
        lead_a = client_a.post(
            "/api/v1/leads",
            json={"workspace_id": ws_id, "company": "Acme", "contact_email": "ceo@acme.com"},
        ).json()
        comp_a = client_a.post(
            "/api/v1/analytics/competitors",
            json={"workspace_id": ws_id, "domain": "comp.com"},
        ).json()
        rep_a = client_a.post(
            "/api/v1/repurpose",
            json={"workspace_id": ws_id, "name": "WF A", "source_platform": "instagram", "destination_platform": "youtube"},
        ).json()

        # User B cannot read Workspace A data
        for path in [
            f"/api/v1/workspaces/{ws_id}/accounts",
            f"/api/v1/workspaces/{ws_id}/inbox",
            f"/api/v1/workspaces/{ws_id}/automations",
            f"/api/v1/workspaces/{ws_id}/seo",
            f"/api/v1/workspaces/{ws_id}/leads",
            f"/api/v1/workspaces/{ws_id}/analytics/competitors",
            f"/api/v1/workspaces/{ws_id}/repurpose",
            f"/api/v1/workspaces/{ws_id}/audit-logs",
            f"/api/v1/workspaces/{ws_id}/jobs",
        ]:
            self.assertEqual(client_b.get(path).status_code, 403, f"IDOR read leak on {path}")

        # User B cannot update/delete Workspace A data
        self.assertEqual(client_b.patch(f"/api/v1/automations/{auto_a['id']}/toggle").status_code, 403)
        self.assertEqual(client_b.delete(f"/api/v1/automations/{auto_a['id']}").status_code, 403)
        self.assertEqual(client_b.delete(f"/api/v1/seo/{seo_a['id']}").status_code, 403)
        self.assertEqual(client_b.delete(f"/api/v1/leads/{lead_a['id']}").status_code, 403)
        self.assertEqual(client_b.delete(f"/api/v1/analytics/competitors/{comp_a['id']}").status_code, 403)
        self.assertEqual(client_b.patch(f"/api/v1/repurpose/{rep_a['id']}/toggle").status_code, 403)
        self.assertEqual(client_b.delete(f"/api/v1/repurpose/{rep_a['id']}").status_code, 403)

    def test_logout_revokes_session_server_side(self):
        client = TestClient(app)
        self._register_user(client, "logoutuser")
        self.assertEqual(client.get("/api/v1/auth/me").status_code, 200)
        self.assertEqual(client.post("/api/v1/auth/logout").status_code, 200)
        self.assertEqual(client.get("/api/v1/auth/me").status_code, 401)

    def test_reset_password_requires_valid_token(self):
        client = TestClient(app)
        res = client.post(
            "/api/v1/auth/reset-password/confirm",
            json={"token": "bogus-token", "new_password": "NewPassword123!"},
        )
        self.assertEqual(res.status_code, 400)

    def test_data_persists_across_app_restart(self):
        client1 = TestClient(app)
        self._register_user(client1, "persist")
        ws = client1.post("/api/v1/workspaces", json={"name": "Persist WS"}).json()
        ws_id = ws["id"]
        client1.post("/api/v1/automations", json={"workspace_id": ws_id, "name": "P-Auto", "trigger": "new_dm", "action": "ai_reply"})
        client1.post("/api/v1/seo", json={"workspace_id": ws_id, "domain": "p.com", "target_keyword": "kw"})
        client1.post("/api/v1/leads", json={"workspace_id": ws_id, "company": "P-Co", "contact_email": "p@p.com"})
        client1.post("/api/v1/analytics/competitors", json={"workspace_id": ws_id, "domain": "c.com"})
        client1.post("/api/v1/repurpose", json={"workspace_id": ws_id, "name": "P-Rep", "source_platform": "instagram", "destination_platform": "youtube"})

        # Simulate fresh app process with same login cookie
        client2 = TestClient(app)
        client2.cookies.update(client1.cookies)
        self.assertEqual(len(client2.get(f"/api/v1/workspaces/{ws_id}/automations").json()), 1)
        self.assertEqual(len(client2.get(f"/api/v1/workspaces/{ws_id}/seo").json()), 1)
        self.assertEqual(len(client2.get(f"/api/v1/workspaces/{ws_id}/leads").json()), 1)
        self.assertEqual(len(client2.get(f"/api/v1/workspaces/{ws_id}/analytics/competitors").json()), 1)
        self.assertEqual(len(client2.get(f"/api/v1/workspaces/{ws_id}/repurpose").json()), 1)


if __name__ == "__main__":
    unittest.main()
