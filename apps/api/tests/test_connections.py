import time
import unittest
import uuid
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from app.db import get_conn


class ConnectionsOAuthTests(unittest.TestCase):
    def setUp(self):
        from unittest.mock import patch
        # Exercise token issuance without using a developer's SMTP account.
        self.enterContext(patch("app.mail.send"))


    def _setup_user_and_ws(self, verified: bool = True) -> tuple[TestClient, str]:
        client = TestClient(app)
        email = f"conn_{uuid.uuid4().hex[:8]}@example.com"
        res = client.post(
            "/api/v1/auth/register",
            json={"email": email, "name": "Conn User", "password": "StrongPassword123!"},
        )
        uid = res.json()["id"]
        if verified:
            with get_conn() as conn:
                conn.execute("UPDATE users SET is_verified = 1 WHERE id = ?", (uid,))
        ws = client.post("/api/v1/workspaces", json={"name": "Conn WS"}).json()
        return client, ws["id"]

    def test_oauth_start_requires_verified_email(self):
        client, ws_id = self._setup_user_and_ws(verified=False)
        res = client.post(f"/api/v1/connections/youtube/start?workspace_id={ws_id}")
        self.assertEqual(res.status_code, 403)

    @patch.dict("os.environ",{"YOUTUBE_CLIENT_ID":"test","YOUTUBE_CLIENT_SECRET":"test"})
    def test_oauth_callback_bad_expired_replayed_and_valid(self):
        client, ws_id = self._setup_user_and_ws(verified=True)
        start = client.post(f"/api/v1/connections/youtube/start?workspace_id={ws_id}").json()
        state = start["state"]
        self.assertIn("code_challenge=", start["auth_url"])

        # Bad state
        self.assertEqual(
            client.get("/api/v1/connections/youtube/callback?code=c1&state=bad_state").status_code,
            400,
        )

        # Valid callback (mocked provider)
        with patch(
            "app.routes.connections._yt.connect",
            return_value={"access_token": "ya29.mock_access", "refresh_token": "1//mock_refresh"},
        ):
            cb = client.get(f"/api/v1/connections/youtube/callback?code=c1&state={state}")
        self.assertEqual(cb.status_code, 200)
        acc_id = cb.json()["account_id"]

        # Verify Fernet-encrypted tokens in DB
        with get_conn() as conn:
            row = conn.execute(
                "SELECT access_token_enc, refresh_token_enc FROM social_accounts WHERE id = ?",
                (acc_id,),
            ).fetchone()
        self.assertTrue(row["access_token_enc"].startswith("gAAAAA"))
        self.assertTrue(row["refresh_token_enc"].startswith("gAAAAA"))

        # Replayed state
        self.assertEqual(
            client.get(f"/api/v1/connections/youtube/callback?code=c1&state={state}").status_code,
            400,
        )

        # Expired state
        exp_state = "expired_" + uuid.uuid4().hex[:8]
        with get_conn() as conn:
            conn.execute(
                "INSERT INTO oauth_states (state, workspace_id, user_id, platform, code_verifier, expires_at, used) VALUES (?, ?, 'u', 'youtube', 'v', ?, 0)",
                (exp_state, ws_id, int(time.time()) - 10),
            )
        self.assertEqual(
            client.get(f"/api/v1/connections/youtube/callback?code=c1&state={exp_state}").status_code,
            400,
        )

        # Refresh failure marks needs_reconnect
        with patch("app.routes.connections._yt.refresh", side_effect=RuntimeError("revoked")):
            ref = client.post(f"/api/v1/connections/{acc_id}/refresh")
        self.assertEqual(ref.json()["status"], "needs_reconnect")

        # Workspace isolation: another user cannot disconnect
        other_client, _ = self._setup_user_and_ws(verified=True)
        self.assertEqual(other_client.post(f"/api/v1/connections/{acc_id}/disconnect").status_code, 403)

        # Disconnect revokes & deletes
        with patch("app.routes.connections._yt.revoke", return_value=True) as mock_rev:
            disc = client.post(f"/api/v1/connections/{acc_id}/disconnect")
        self.assertEqual(disc.status_code, 200)
        mock_rev.assert_called_once()


if __name__ == "__main__":
    unittest.main()
