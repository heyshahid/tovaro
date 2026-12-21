import os, time, stripe
from typing import Literal
from fastapi import APIRouter, Depends, Request, HTTPException
from pydantic import BaseModel, Field
from app.routes.access import access, plan
from app.routes.auth import require_workspace_role, require_verified_user
from app.db import get_conn
from app.mail import SITE

router = APIRouter(prefix="/api/v1")
limits = {"free": 30, "pro": 500, "agency": 3000}


def config():
    stripe.api_key = os.getenv("STRIPE_SECRET_KEY")
    prices = {k: os.getenv("STRIPE_" + k.upper() + "_PRICE") for k in ("pro", "agency")}
    if (
        not stripe.api_key
        or not all(prices.values())
        or not os.getenv("STRIPE_WEBHOOK_SECRET")
    ):
        raise HTTPException(503, "Stripe unavailable")
    return prices


@router.get("/w/{w}/billing")
def billing(w: str, uid=Depends(access)):
    with get_conn() as db:
        row = plan(db, w)
        return {
            "tier": row["tier"],
            "brand": row["brand"],
            "quota": limits[row["tier"]],
            "customer": bool(row["customer"]),
        }


class Brand(BaseModel):
    name: str = Field(min_length=1, max_length=70)


@router.post("/w/{w}/brand")
def brand(w: str, p: Brand, uid=Depends(access)):
    require_workspace_role(w, uid, {"Owner", "Admin"})
    with get_conn() as db:
        if not db.execute(
            "UPDATE plans SET brand=? WHERE workspace_id=? AND tier='agency'",
            (p.name, w),
        ).rowcount:
            raise HTTPException(403, "Agency required")
    return {"status": "Saved"}


@router.post("/w/{w}/billing/{tier}")
def checkout(w: str, tier: Literal["pro", "agency", "portal"], uid=Depends(access)):
    require_workspace_role(w, uid, {"Owner"})
    require_verified_user(uid)
    prices = config()
    url = SITE + "/account/billing"
    with get_conn() as db:
        row = plan(db, w)
        customer = row["customer"]
        if tier == "portal":
            if not customer:
                raise HTTPException(409, "No billing customer")
            return {
                "url": stripe.billing_portal.Session.create(
                    customer=customer, return_url=url
                ).url
            }
        if row["tier"] != "free":
            raise HTTPException(409, "Use the billing portal")
        if not customer:
            customer = stripe.Customer.create(
                metadata={"workspace": w}, idempotency_key="customer-" + w
            ).id
            db.execute(
                "INSERT INTO plans(workspace_id,customer) VALUES(?,?) ON CONFLICT(workspace_id) DO UPDATE SET customer=excluded.customer",
                (w, customer),
            )
    return {
        "url": stripe.checkout.Session.create(
            mode="subscription",
            customer=customer,
            line_items=[{"price": prices[tier], "quantity": 1}],
            success_url=url,
            cancel_url=url,
            subscription_data={"metadata": {"workspace": w}},
            idempotency_key=f"{w}-{tier}-{int(time.time()) // 1800}",
        ).url
    }


@router.post("/stripe/webhook")
async def webhook(request: Request):
    prices = config()
    try:
        event = stripe.Webhook.construct_event(
            await request.body(),
            request.headers.get("stripe-signature", ""),
            os.environ["STRIPE_WEBHOOK_SECRET"],
        )
    except Exception:
        raise HTTPException(400, "Invalid signature")
    if event.type in (
        "customer.subscription.created",
        "customer.subscription.updated",
        "customer.subscription.deleted",
    ):
        sub = event.data.object
        with get_conn() as db:
            row = db.execute(
                "SELECT workspace_id FROM plans WHERE customer=?", (sub.customer,)
            ).fetchone()
            if not row:
                return {"received": True}
            w = row["workspace_id"]
            if db.execute(
                "INSERT INTO events VALUES(?,?,?,?) ON CONFLICT DO NOTHING",
                (event.id, w, "stripe", event.created),
            ).rowcount:
                tier = next(
                    (
                        k
                        for k, v in prices.items()
                        if sub.status in ("active", "trialing")
                        and v == sub["items"]["data"][0]["price"]["id"]
                    ),
                    "free",
                )
                db.execute(
                    "UPDATE plans SET tier=?,subscription=?,updated=? WHERE workspace_id=? AND updated<=?",
                    (tier, sub.id, event.created, w, event.created),
                )
    return {"received": True}
