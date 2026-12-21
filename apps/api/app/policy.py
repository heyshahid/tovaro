import os
from datetime import datetime, timezone
from typing import Literal
from pydantic import BaseModel, Field
from fastapi import HTTPException

Clock = r"^([01][0-9]|2[0-3]):[0-5][0-9]$"


class Safety(BaseModel):
    mode: Literal["ask", "auto", "paused"] = "ask"
    limit: int = Field(default=25, ge=20, le=30)
    quiet_start: str = Field(default="22:00", pattern=Clock)
    quiet_end: str = Field(default="07:00", pattern=Clock)
    quiet: bool = False
    bounce: bool = True


class AgentConfig(BaseModel):
    instructions: str = Field(default="", max_length=3000)
    tone: Literal["Friendly", "Professional", "Concise", "Empathetic"] = "Professional"
    model: str = Field(default="", max_length=100, pattern=r"^[\w.:-]*$")
    channels: list[
        Literal[
            "youtube",
            "instagram",
            "tiktok",
            "linkedin",
            "facebook",
            "x",
            "whatsapp",
            "email",
        ]
    ] = Field(default_factory=list)
    start: str = Field(default="00:00", pattern=Clock)
    end: str = Field(default="00:00", pattern=Clock)
    handoff: str = Field(default="", max_length=1000)


def safety(db, w):
    row = db.execute(
        "SELECT policy FROM supervisor_policy WHERE workspace_id=?", (w,)
    ).fetchone()
    return (
        Safety.model_validate_json(row["policy"])
        if row
        else Safety(limit=max(20, min(30, int(os.getenv("DAILY_MAIL_LIMIT", "25")))))
    )


def running(db, w):
    if safety(db, w).mode == "paused":
        raise HTTPException(409, "Workspace paused")


def within(start, end, at=None):
    clock = (at or datetime.now(timezone.utc)).strftime("%H:%M")
    return (
        start <= clock < end
        if start < end
        else (clock >= start or clock < end)
        if start > end
        else False
    )


def matches(cfg, channel):
    return not cfg.channels or channel.lower() in cfg.channels


def working(cfg):
    return cfg.start == cfg.end or within(cfg.start, cfg.end)


def reply_text(w, cfg, source):
    from app.analysis import generate

    instructions = f"Draft a helpful reply for review. Do not invent commitments. Tone: {cfg.tone}. Instructions: {cfg.instructions}. Escalate to a human when: {cfg.handoff or 'uncertain'}."
    return generate(w, instructions, source, override=cfg.model)
