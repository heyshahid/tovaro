"""Prepare a delivery without network I/O. Only dispatch after durable reservation."""
from collections.abc import Callable
from dataclasses import dataclass
import os
import re

import httpx


@dataclass(frozen=True)
class Preview:
    reason: str
    missing: tuple[str, ...] = ()


@dataclass(frozen=True)
class Prepared:
    send: Callable[[], str]


def gate(payload, *required):
    """One adapter deployment is bound to one workspace for live operations."""
    names = ("ADAPTER_WORKSPACE_ID", *required)
    account_key = payload.content.channel.upper() + "_ACCOUNT_ID"
    if payload.content.account or payload.kind == "reply":
        names += (account_key,)
    missing = tuple(name for name in names if not os.getenv(name, "").strip())
    if missing:
        return Preview("missing_credentials", missing)
    if os.getenv("ADAPTER_DRY_RUN", "true") != "false":
        return Preview("dry_run")
    if os.getenv("LIVE_SENDING_ENABLED") != "true":
        return Preview("live_sending_disabled")
    if os.getenv("STUB_ACCEPT_DELIVERY") == "true":
        return Preview("stub_mode")
    if os.environ["ADAPTER_WORKSPACE_ID"] != payload.workspace:
        return Preview("workspace_mismatch")
    if account_key in names and os.environ[account_key] != payload.content.account:
        return Preview("account_mismatch")
    return None


def public_parent(content, prefix, pattern):
    # A raw inbox thread can be a DM. Require an explicitly typed public ID
    # and a local account binding before creating a public reply.
    account = os.getenv(content.channel.upper() + "_ACCOUNT_ID")
    if not account or content.account != account:
        return None
    tag, _, parent = (content.thread or "").partition(":")
    if tag == prefix and re.fullmatch(pattern, parent):
        return parent
    return None


def post(url, token, *, headers=None, **kwargs):
    response = httpx.post(
        url, headers={"Authorization": "Bearer " + token, **(headers or {})},
        timeout=12, follow_redirects=False, trust_env=False, **kwargs,
    )
    response.raise_for_status()
    if response.status_code not in (200, 201):
        raise ValueError("Provider did not confirm creation")
    return response


def receipt(value):
    if not isinstance(value, str) or not value.strip():
        raise ValueError("Provider did not return an identifier")
    return value.strip()
