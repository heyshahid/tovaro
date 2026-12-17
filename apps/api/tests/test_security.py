import unittest
import uuid
from fastapi.testclient import TestClient
from app.main import app
from app.db import get_conn
from app.security import decrypt_secret, encrypt_secret, mask_secret


class SecurityAndIdorTests(unittest.TestCase):
    def _register_user(self, client: TestClient, prefix: str) -> tuple[str, str]:
        email = f"{prefix}_{uuid.uuid4().hex[:8]}@example.com"
        res = client.post(
            "/api/v1/auth/register",
            json={"email": email, "name": prefix, "password": "StrongPassword123!"},
        )
        self.assertEqual(res.status_code, 200)
        return res.json()["id"], email

    def test_health_and_ready(self):
        client = TestClient(app)
        self.assertEqual(client.get("/health").status_code, 200)
        self.assertEqual(client.get("/ready").status_code, 200)

    def test_fernet_encryption_and_masking(self):
        raw = "sk-test-1234567890abcd"
        enc = encrypt_secret(raw)
        self.assertNotEqual(enc, raw)
        self.assertEqual(decrypt_secret(enc), raw)
        self.assertEqual(mask_secret(raw), "****abcd")

    def test_idor_workspace_isolation_and_roles(self):
        client_a = TestClient(app)
        client_b = TestClient(app)
        uid_a, _ = self._register_user(client_a, "userA")
        uid_b, _ = self._register_user(client_b, "userB")

        ws_a = client_a.post("/api/v1/workspaces", json={"name": "Workspace A"}).json()
        ws_id = ws_a["id"]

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
        ]:
            self.assertEqual(client_b.get(path).status_code, 403, f"IDOR read leak on {path}")

        # User B cannot write to Workspace A
        self.assertEqual(
            client_b.post(
                "/api/v1/accounts",
                json={
                    "workspace_id": ws_id,
                    "platform": "youtube",
                    "account_name": "Hack",
                    "handle": "@hack",
                },
            ).status_code,
            403,
        )

        # Add User B as Viewer: can read accounts, cannot write, cannot read audit-logs
        with get_conn() as conn:
            conn.execute(
                "INSERT INTO workspace_members (workspace_id, user_id, role, joined_at) VALUES (?, ?, 'Viewer', '2026-01-01')",
                (ws_id, uid_b),
            )
        self.assertEqual(client_b.get(f"/api/v1/workspaces/{ws_id}/accounts").status_code, 200)
        self.assertEqual(client_b.get(f"/api/v1/workspaces/{ws_id}/audit-logs").status_code, 403)
        self.assertEqual(
            client_b.post(
                "/api/v1/automations",
                json={"workspace_id": ws_id, "name": "X", "trigger": "new_dm", "action": "ai_reply"},
            ).status_code,
            403,
        )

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


if __name__ == "__main__":
    unittest.main()
