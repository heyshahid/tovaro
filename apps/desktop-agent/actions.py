"""Local-only screen inspection and narrowly targeted native control actions."""
from collections import Counter
from dataclasses import dataclass
from itertools import islice
import sys


def inspect_window():
    if sys.platform != "win32":
        return "Window inspection requires Windows."
    import ctypes
    from ctypes import wintypes

    user = ctypes.windll.user32
    user.GetForegroundWindow.restype = wintypes.HWND
    window = user.GetForegroundWindow()
    if not window:
        return "No active window."
    title = ctypes.create_unicode_buffer(512)
    user.GetWindowTextW(wintypes.HWND(window), title, len(title))
    name = title.value or "Untitled window"
    try:
        from pywinauto import Desktop
        # Inspect control types only. Never collect field values or screenshots.
        element = Desktop(backend="uia").window(handle=window).wrapper_object()
        counts = Counter(child.element_info.control_type
                         for child in islice(element.children(), 40))
        summary = ", ".join(f"{n} {kind}" for kind, n in counts.items())
        return name + "\n" + (summary or "No accessible child controls")
    except Exception:
        return name + "\nUI summary unavailable. Check pywinauto and window permissions."


@dataclass(frozen=True)
class Target:
    window: int
    control: int
    pid: int
    title: str
    kind: str


@dataclass(frozen=True)
class Plan:
    action: str
    target: Target
    text: str = ""

    def __post_init__(self):
        if self.action == "click" and self.target.kind == "button" and not self.text:
            return
        if (self.action == "type" and self.target.kind == "edit"
                and 0 < len(self.text) <= 256 and self.text.isprintable()):
            return
        raise ValueError("Only native buttons or single-line plain text are supported.")

    def preview(self):
        detail = f"Type {self.text!r}" if self.action == "type" else "Click button"
        return f"{detail}\n{self.target.title}\nControl {self.target.control}"


def execute(plan, stop, *, confirm, driver, dry_run=True):
    """One approval for one immutable action. No commands, paths or hotkeys."""
    if stop.is_set():
        return "Stopped"
    if dry_run:
        return "Preview only"
    if confirm(plan.preview()) is not True:
        return "Denied"
    for unit in (plan.text if plan.action == "type" else [None]):
        if stop.is_set():
            return "Stopped"
        if not driver.matches(plan.target):
            return "Target changed"
        if stop.is_set():
            return "Stopped"
        driver.send(plan.target, unit)
    return "Stopped" if stop.is_set() else "Completed"


class WindowsControls:
    """Use native handles instead of injecting global mouse or keyboard events."""

    def __init__(self):
        import win32gui
        import win32process
        self.gui = win32gui
        self.process = win32process

    def target(self, handle):
        import os
        gui = self.gui
        window = gui.GetAncestor(handle, 2)  # GA_ROOT
        pid = self.process.GetWindowThreadProcessId(handle)[1]
        kind = gui.GetClassName(handle).lower()
        style = gui.GetWindowLong(handle, -16)
        if (pid == os.getpid() or gui.GetForegroundWindow() != window
                or not gui.IsWindowVisible(handle) or not gui.IsWindowEnabled(handle)
                or kind not in ("button", "edit")
                or (kind == "edit" and style & (0x20 | 0x800))):
            raise ValueError("Select a foreground button or writable non-password edit box.")
        title = gui.GetWindowText(window)[:160]
        if kind == "button":
            title += " / " + gui.GetWindowText(handle)[:100]
        return Target(window, handle, pid, title, kind)

    def capture(self):
        return self.target(self.gui.WindowFromPoint(self.gui.GetCursorPos()))

    def matches(self, target):
        try:
            return self.target(target.control) == target
        except Exception:
            return False

    def send(self, target, unit):
        import ctypes
        from ctypes import wintypes
        # BM_CLICK / EM_REPLACESEL. No shell, clipboard, Enter or global input.
        send = ctypes.windll.user32.SendMessageTimeoutW
        buffer = ctypes.create_unicode_buffer(unit) if unit else None
        address = ctypes.addressof(buffer) if buffer is not None else 0
        ok = send(wintypes.HWND(target.control), 0x00F5 if unit is None else 0x00C2,
                  0, ctypes.c_void_p(address), 0x0002, 250, None)
        if not ok:
            raise RuntimeError("Control did not respond")
