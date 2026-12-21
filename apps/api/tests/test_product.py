import unittest, uuid, json, hmac, os
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app, _RATE_BUCKET
from app.db import get_conn
from app.routes.auth import _issue_auth_token
from app.routes.studio import task
from app.analysis import analyze
from app.worker import tick


class Product(unittest.TestCase):
    def setUp(self):
        _RATE_BUCKET.clear()
        self.c = TestClient(app, base_url="http://testserver/api/v1/")
        with patch("app.routes.auth.notify"):
            self.uid = self.c.post(
                "auth/register",
                json=dict(
                    name="Tester",
                    email=uuid.uuid4().hex + "@example.com",
                    password="long-unique-password",
                ),
            ).json()["id"]
        token = _issue_auth_token(self.uid, "verify_email", 60)
        self.assertEqual(
            self.c.post("auth/verify-email/confirm", json={"token": token}).status_code,
            200,
        )
        self.assertEqual(
            self.c.post("auth/verify-email/confirm", json={"token": token}).status_code,
            400,
        )
        self.w = self.c.post("workspaces", json={"name": "Isolated"}).json()["id"]
        self.root = "w/" + self.w + "/"

    def test_client_isolation_and_entitlement(self):
        with get_conn() as db:
            db.execute(
                "UPDATE workspace_members SET role='Client' WHERE workspace_id=?",
                (self.w,),
            )
        for path in ("studio", "team", "billing", "portal"):
            self.assertEqual(self.c.get(self.root + path).status_code, 403)
        with get_conn() as db:
            db.execute(
                "INSERT INTO plans(workspace_id,tier) VALUES(?,'agency')", (self.w,)
            )
        self.assertEqual(self.c.get(self.root + "portal").status_code, 200)
        self.assertEqual(self.c.get("workspaces/" + self.w + "/leads").status_code, 403)
        self.assertEqual(
            self.c.get("w/" + str(uuid.uuid4()) + "/studio").status_code, 403
        )

    def test_one_use_and_revocation(self):
        code = self.c.post("workspaces/" + self.w + "/agent/pair").json()[
            "pairing_code"
        ]
        dev = self.c.post("agent/claim", json={"text": code}).json()
        self.assertEqual(
            self.c.post("agent/claim", json={"text": code}).status_code, 403
        )
        headers = {"Authorization": "Bearer " + dev["token"]}
        path = self.root + "devices/" + dev["id"] + "/"
        self.assertEqual(self.c.post(path + "shell").status_code, 422)
        key = self.c.post(path + "time").json()["id"]
        self.assertEqual(self.c.get("agent/poll", headers=headers).json()["id"], key)
        self.assertEqual(self.c.post(path + "stop").status_code, 200)
        self.assertEqual(
            self.c.post("agent/" + key + "/executing", headers=headers).status_code, 403
        )

    @patch.dict(os.environ, {"LIVE_SENDING_ENABLED": "false"})
    def test_leads_and_pause(self):
        result = self.c.post(
            self.root + "import",
            json={
                "text": "email,company\nperson@example.com,A\nPERSON@example.com,B\ninvalid,C"
            },
        )
        self.assertEqual(result.json(), dict(added=1, duplicate=1, invalid=1))
        row = self.c.get(self.root + "studio").json()["leads"][0]
        self.assertFalse(row["verified"])
        self.assertEqual(self.c.post(self.root + "pause/false").status_code, 409)
        self.assertEqual(
            self.c.post(
                self.root + "campaign",
                json=dict(text="Body", subject="Subject", recipients=[row["id"]]),
            ).status_code,
            409,
        )
        with get_conn() as db:
            db.execute("DELETE FROM tasks WHERE workspace_id=?", (self.w,))

    @patch.dict(os.environ, {"EVENT_SECRET": "test-secret"})
    def test_signed_inbox(self):
        account = self.c.post(
            "accounts",
            json=dict(
                workspace_id=self.w,
                platform="facebook",
                account_name="Page",
                handle="user",
            ),
        ).json()["id"]
        raw = json.dumps(
            dict(
                id="event",
                workspace=self.w,
                kind="comment",
                account=account,
                thread="post",
                content="Question",
            )
        ).encode()
        self.assertEqual(self.c.post("events", content=raw).status_code, 403)
        headers = {"x-signature": hmac.digest(b"test-secret", raw, "sha256").hex()}
        for _ in range(2):
            self.assertEqual(
                self.c.post("events", content=raw, headers=headers).status_code, 200
            )
        data = self.c.get(self.root + "studio").json()
        self.assertEqual(len(data["messages"]), 1)
        key = data["threads"][0]["id"]
        self.assertEqual(
            self.c.post(
                self.root + "thread/" + key,
                json=dict(status="Pending", assigned=self.uid),
            ).status_code,
            200,
        )
        self.assertTrue(
            self.c.get(self.root + "studio").json()["messages"][0]["is_read"]
        )

    def test_report_and_delete(self):
        with patch(
            "app.analysis.public",
            side_effect=[
                ("https://example.com", 200, "<title>Page</title><h1>Page</h1><img>"),
                ("", 200, "User-agent: *"),
                ("", 404, ""),
            ],
        ):
            report = analyze("https://example.com")
            self.assertTrue(report["checks"]["Title"])
            self.assertFalse(report["checks"]["Image alt attributes"])
            self.assertFalse(report["checks"]["sitemap.xml"])
        token = _issue_auth_token(self.uid, "delete", 60)
        self.assertEqual(
            self.c.post("auth/delete", json=dict(token=token)).status_code, 200
        )
        self.assertEqual(self.c.get("auth/me").status_code, 401)
        with get_conn() as db:
            self.assertIsNone(
                db.execute("SELECT * FROM workspaces WHERE id=?", (self.w,)).fetchone()
            )

    @patch.dict(
        os.environ, {"DELIVERY_URL": "https://example.com", "DELIVERY_TOKEN": "test"}
    )
    def test_delivery_requires_approval(self):
        with get_conn() as db:
            key = task(db, self.w, "publish", dict(text="draft", channel="X"))
        with patch("app.worker.httpx.post") as post:
            post.return_value.raise_for_status.return_value.json.return_value = dict(
                delivered=True, id="receipt"
            )
            tick(self.w)
            post.assert_not_called()
            path = self.root + "approve/" + key
            payload = dict(text="edited", due=1)
            self.assertEqual(self.c.post(path, json=payload).status_code, 200)
            self.assertEqual(self.c.post(path, json=payload).status_code, 404)
            tick(self.w)
            post.assert_called_once()
            self.assertEqual(post.call_args.kwargs["json"]["content"]["text"], "edited")

    @patch.dict(
        os.environ,
        {
            "STRIPE_SECRET_KEY": "test",
            "STRIPE_WEBHOOK_SECRET": "test-hook",
            "STRIPE_PRO_PRICE": "price_pro",
            "STRIPE_AGENCY_PRICE": "price_agency",
        },
    )
    def test_stripe_signature_replay_and_ordering(self):
        import time

        customer = "cus_" + self.w
        with get_conn() as db:
            db.execute(
                "INSERT INTO plans(workspace_id,customer) VALUES(?,?)",
                (self.w, customer),
            )
        now = int(time.time())

        def dispatch(created, tier):
            raw = json.dumps(
                {
                    "id": f"evt_{customer}_{created}",
                    "object": "event",
                    "created": created,
                    "type": "customer.subscription.updated",
                    "data": {
                        "object": {
                            "id": "sub_test",
                            "object": "subscription",
                            "customer": customer,
                            "status": "active",
                            "items": {"data": [{"price": {"id": "price_" + tier}}]},
                        }
                    },
                }
            ).encode()
            mac = hmac.digest(
                b"test-hook", str(now).encode() + b"." + raw, "sha256"
            ).hex()
            return self.c.post(
                "stripe/webhook",
                content=raw,
                headers={"Stripe-Signature": f"t={now},v1={mac}"},
            )

        self.assertEqual(self.c.post("stripe/webhook", content=b"{}").status_code, 400)
        for _ in range(2):
            self.assertEqual(dispatch(now, "agency").status_code, 200)
        self.assertEqual(dispatch(now - 1, "pro").status_code, 200)
        self.assertEqual(self.c.get(self.root + "billing").json()["tier"], "agency")
        with get_conn() as db:
            self.assertEqual(
                len(
                    db.execute(
                        "SELECT * FROM events WHERE workspace_id=? AND kind='stripe'",
                        (self.w,),
                    ).fetchall()
                ),
                2,
            )

    def test_team_invite_and_role_change(self):
        teammate = TestClient(app, base_url="http://testserver/api/v1/")
        email = uuid.uuid4().hex + "@example.com"
        with patch("app.routes.auth.notify") as mail:
            uid = teammate.post(
                "auth/register",
                json=dict(name="Member", email=email, password="Long-second-password"),
            ).json()["id"]
            teammate.post(
                "auth/verify-email/confirm", json={"token": mail.call_args.args[2]}
            )
        with patch("app.routes.access.notify", return_value=True) as delivery:
            self.assertEqual(
                self.c.post(
                    self.root + "invite", json=dict(email=email, role="Member")
                ).status_code,
                200,
            )
            token = delivery.call_args.args[2]
        self.assertEqual(
            teammate.post("accept", json=dict(token=token)).status_code, 200
        )
        self.assertEqual(
            teammate.post("accept", json=dict(token=token)).status_code, 400
        )
        self.assertEqual(teammate.get(self.root + "studio").status_code, 200)
        self.assertEqual(
            teammate.patch(self.root + "team/" + uid + "/Admin").status_code, 403
        )
        self.assertEqual(
            self.c.patch(self.root + "team/" + uid + "/Admin").status_code, 200
        )
        self.assertEqual(self.c.delete(self.root + "team/" + uid).status_code, 200)
        self.assertEqual(teammate.get(self.root + "studio").status_code, 403)

    @patch.dict(os.environ, {"META_APP_SECRET": "test-meta"})
    def test_meta_signed_deletion(self):
        import base64

        subject = str(uuid.uuid4().int)
        self.c.post(
            "accounts",
            json=dict(
                workspace_id=self.w,
                platform="facebook",
                account_name="Page",
                handle=subject,
            ),
        )
        payload = base64.urlsafe_b64encode(
            json.dumps({"user_id": subject, "algorithm": "HMAC-SHA256"}).encode()
        ).rstrip(b"=")
        sig = base64.urlsafe_b64encode(
            hmac.digest(b"test-meta", payload, "sha256")
        ).rstrip(b"=")
        self.assertEqual(
            self.c.post(
                "meta/deletion", data={"signed_request": "bad.data"}
            ).status_code,
            400,
        )
        res = self.c.post(
            "meta/deletion", data={"signed_request": (sig + b"." + payload).decode()}
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(
            self.c.get("meta/deletion/" + res.json()["confirmation_code"]).status_code,
            200,
        )
        self.assertEqual(self.c.get("workspaces/" + self.w + "/accounts").json(), [])

    def test_reset_revokes_sessions(self):
        token = _issue_auth_token(self.uid, "reset_password", 900)
        self.assertEqual(
            self.c.post(
                "auth/reset-password/confirm",
                json={"token": token, "new_password": "Replaced-password-221"},
            ).status_code,
            200,
        )
        self.assertEqual(self.c.get("auth/me").status_code, 401)

    @patch.dict(
        os.environ, {"GOOGLE_CLIENT_ID": "test", "GOOGLE_CLIENT_SECRET": "secret"}
    )
    def test_oauth_link_and_replay(self):
        from urllib.parse import urlsplit, parse_qs

        start = self.c.get("auth/oauth/google?link=true", follow_redirects=False)
        state = parse_qs(urlsplit(start.headers["location"]).query)["state"][0]
        url = "auth/oauth/google?code=one&state=" + state
        self.assertEqual(TestClient(app).get("/api/v1/" + url).status_code, 400)
        with patch("app.routes.access.httpx.Client") as factory:
            http = factory.return_value.__enter__.return_value
            http.post.return_value.json.return_value = {"access_token": "transient"}
            http.get.return_value.raise_for_status.return_value.json.return_value = {
                "email": "oauth@example.com",
                "email_verified": True,
                "sub": self.uid,
            }
            self.assertEqual(self.c.get(url, follow_redirects=False).status_code, 307)
        self.assertEqual(self.c.get(url).status_code, 400)
        self.assertEqual(self.c.get("auth/me").json()["id"], self.uid)

    def test_mail_limits_and_suppression(self):
        from app.routes.studio import sign
        from app.worker import deliver

        with get_conn() as db:
            email = "consent@example.com"
            db.execute(
                "INSERT INTO leads VALUES(?,?,?,?,?,?,?,?)",
                (
                    str(uuid.uuid4()),
                    self.w,
                    "Example",
                    email,
                    "email",
                    1,
                    "verified",
                    "2026",
                ),
            )
            db.execute("INSERT INTO switches VALUES(?,0)", (self.w,))
            key = task(
                db,
                self.w,
                "mail",
                dict(email=email, subject="Notice", text="Message"),
                "queued",
            )
            row = db.execute("SELECT * FROM tasks WHERE id=?", (key,)).fetchone()
        with (
            patch("app.worker.send") as send,
            patch("app.worker.live", return_value=True),
            patch.dict(
                os.environ, {"DAILY_MAIL_LIMIT": "1", "MAIL_FROM": "test@example.com"}
            ),
            patch("app.worker.now", return_value=int(uuid.uuid4().hex[:12], 16)),
        ):
            self.assertEqual(deliver(row)[0], "sent")
            self.assertEqual(deliver(row)[0], "deferred")
            path = "unsubscribe/" + key + "/" + sign(key)
            self.assertEqual(self.c.post(path).status_code, 200)
            self.assertEqual(deliver(row)[0], "blocked")
            send.assert_called_once()
        with get_conn() as db:
            db.execute("DELETE FROM tasks WHERE workspace_id=?", (self.w,))

    def test_review_and_emergency_stop(self):
        with get_conn() as db:
            post = task(db, self.w, "publish", dict(text="Waiting", channel="LinkedIn"))
            task(db, self.w, "publish", dict(text="Scheduled", channel="X"), "queued")
        data = self.c.get(self.root + "command").json()
        self.assertEqual(data["used"], 1)
        self.assertEqual(data["quota"], 30)
        self.assertEqual(
            self.c.post(self.root + "safety", json={"limit": 31}).status_code, 422
        )
        self.assertEqual(
            self.c.post(self.root + "safety", json={"mode": "paused"}).status_code, 200
        )
        with patch("app.worker.httpx.post") as send:
            tick(self.w)
            send.assert_not_called()
        self.assertEqual(
            self.c.post(
                self.root + "approve/" + post, json=dict(text="Post", due=0)
            ).status_code,
            409,
        )
        self.assertEqual(
            self.c.post(self.root + "review/" + post + "/decline").status_code, 200
        )
        result = self.c.get(self.root + "command").json()
        self.assertEqual(
            {t["state"] for t in result["tasks"]}, {"declined", "deferred"}
        )
        self.assertEqual(result["used"], 1)
        with get_conn() as db:
            db.execute(
                "UPDATE workspace_members SET role='Client' WHERE workspace_id=?",
                (self.w,),
            )
        self.assertEqual(self.c.get(self.root + "command").status_code, 403)
        self.assertEqual(
            self.c.post(self.root + "safety", json={"mode": "auto"}).status_code, 403
        )

    def test_agent_settings_and_dry_run(self):
        payload = dict(
            workspace_id=self.w,
            name="First",
            trigger="new_dm",
            action="ai_reply",
            config={
                "tone": "Concise",
                "channels": ["instagram"],
                "model": "example-model",
            },
        )
        rule = self.c.post("automations", json=payload).json()
        key = rule["id"]
        payload["name"] = "Updated"
        payload["config"]["handoff"] = "Account changes"
        self.assertEqual(
            self.c.patch("automations/" + key, json=payload).status_code, 200
        )
        url = self.root + "run/" + key
        self.assertEqual(
            self.c.post(url, json=dict(text="Hello", channel="email")).status_code, 409
        )
        with (
            patch("app.analysis.generate", return_value="Hello there") as model,
            patch("app.worker.httpx.post") as delivery,
        ):
            r = self.c.post(url, json=dict(text="Hi", channel="instagram"))
            self.assertEqual(r.status_code, 200)
            self.assertIn("Account changes", model.call_args.args[1])
            self.assertEqual(model.call_args.kwargs["override"], "example-model")
            delivery.assert_not_called()
        data = self.c.get(self.root + "command").json()
        self.assertEqual(data["rules"][0]["runs_count"], 1)
        self.assertEqual(data["rules"][0]["name"], "Updated")
        self.assertFalse(
            self.c.patch("automations/" + key + "/toggle").json()["is_active"]
        )
        self.assertEqual(
            self.c.post(url, json=dict(text="Hi", channel="instagram")).status_code, 409
        )

    def test_device_supervisor_review(self):
        code = self.c.post("workspaces/" + self.w + "/agent/pair").json()[
            "pairing_code"
        ]
        dev = self.c.post("agent/claim", json={"text": code}).json()
        headers = {"Authorization": "Bearer " + dev["token"]}
        key = self.c.post(
            self.root + "devices/" + dev["id"] + "/time?review=true"
        ).json()["id"]
        self.assertEqual(self.c.get("agent/poll", headers=headers).json(), {})
        url = self.root + "review/" + key + "/approve"
        self.assertEqual(self.c.post(url).status_code, 200)
        self.assertEqual(self.c.post(url).status_code, 409)
        self.assertEqual(self.c.get("agent/poll", headers=headers).json()["id"], key)
        self.c.post(self.root + "safety", json={"mode": "paused"})
        self.assertEqual(
            self.c.post("agent/" + key + "/executing", headers=headers).status_code, 409
        )

    @patch("app.routes.command.live", return_value=True)
    @patch("app.routes.studio.live", return_value=True)
    def test_batch_review_and_bounce(self, *_):
        lead = str(uuid.uuid4())
        with get_conn() as db:
            db.execute(
                "INSERT INTO leads VALUES(?,?,?,?,?,?,?,?)",
                (
                    lead,
                    self.w,
                    "Example",
                    "person@example.com",
                    "email",
                    1,
                    "verified",
                    "2026",
                ),
            )
        self.c.post(self.root + "pause/false")
        res = self.c.post(
            self.root + "campaign",
            json=dict(subject="Subject", text="Body", recipients=[lead]),
        )
        self.assertEqual(res.json()["queued"], 0)
        draft = self.c.get(self.root + "command").json()["tasks"][0]
        self.assertEqual(draft["kind"], "batch")
        self.assertEqual(
            self.c.post(self.root + "review/" + draft["id"] + "/approve").status_code,
            200,
        )
        mail = next(
            t
            for t in self.c.get(self.root + "command").json()["tasks"]
            if t["kind"] == "mail"
        )
        with patch.dict(os.environ, {"EVENT_SECRET": "fixture"}):
            raw = json.dumps(
                dict(id="bounce-1", kind="bounce", workspace=self.w, task=mail["id"])
            ).encode()
            result = self.c.post(
                "events",
                content=raw,
                headers={"x-signature": hmac.digest(b"fixture", raw, "sha256").hex()},
            )
            self.assertEqual(result.status_code, 200)
        self.assertTrue(self.c.get(self.root + "command").json()["paused"])
