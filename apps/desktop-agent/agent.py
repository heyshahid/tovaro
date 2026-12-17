"""
AI Command Center — Windows Voice & Screen Agent (Freefall-style).
Captures screen via mss, enforces safety guardrails, and executes actions via pyautogui.
"""

import os
import time
from pathlib import Path

try:
    import mss
    import pyautogui
    from PIL import Image
except ImportError:
    mss = None
    pyautogui = None
    Image = None

DANGEROUS_ACTIONS = {"delete", "pay", "purchase", "send_email", "publish"}
APP_ALLOWLIST = {"chrome.exe", "msedge.exe", "code.exe", "explorer.exe"}
SCREENSHOT_DIR = Path(__file__).resolve().parent / "screenshots"
LOG_FILE = Path(__file__).resolve().parent / "agent_actions.log"


def _log_action(action: str, details: str) -> None:
    with LOG_FILE.open("a", encoding="utf-8") as f:
        f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} | {action} | {details}\n")


def confirm_action(action_name: str, details: str) -> bool:
    if action_name.lower() in DANGEROUS_ACTIONS:
        ans = input(f"[SAFETY CHECK] Allow '{action_name}' ({details})? [y/N]: ")
        return ans.strip().lower() == "y"
    return True


def capture_screen(filename: str = "latest.png") -> Path | None:
    if mss is None or Image is None:
        print("Install dependencies first: pip install -r requirements.txt")
        return None
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    out_path = SCREENSHOT_DIR / filename
    with mss.mss() as sct:
        monitor = sct.monitors[1]
        raw = sct.grab(monitor)
        img = Image.frombytes("RGB", raw.size, raw.bgra, "raw", "BGRX")
        img.save(out_path)
    return out_path


def execute_action(action: str, **kwargs) -> None:
    if pyautogui is None:
        print("Install dependencies first: pip install -r requirements.txt")
        return
    pyautogui.FAILSAFE = True
    if not confirm_action(action, str(kwargs)):
        _log_action("BLOCKED", f"{action} {kwargs}")
        print(f"Blocked '{action}' by safety check.")
        return
    _log_action(action, str(kwargs))

    if action == "click":
        pyautogui.click(kwargs["x"], kwargs["y"])
    elif action == "type":
        pyautogui.write(kwargs["text"], interval=0.02)
    elif action == "press":
        pyautogui.press(kwargs["key"])
    elif action == "scroll":
        pyautogui.scroll(kwargs.get("amount", -300))
    else:
        print(f"Unknown action: {action}")


def main() -> None:
    print("AI Command Center — Windows Desktop Agent")
    print("Commands: 'snap' (capture screen), 'quit' (exit)")
    while True:
        try:
            cmd = input("agent> ").strip().lower()
            if cmd in {"quit", "exit"}:
                break
            elif cmd == "snap":
                path = capture_screen()
                if path:
                    print(f"Saved screenshot: {path}")
            elif cmd:
                print(f"Received command: {cmd} (connect LLM planner to execute)")
        except KeyboardInterrupt:
            break
    print("Agent stopped safely.")


if __name__ == "__main__":
    main()
