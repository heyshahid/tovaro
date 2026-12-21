"""Interactive local-only planner. Screenshots never leave this computer."""

import threading, queue, datetime, pathlib, logging
import tkinter as tk
from tkinter import simpledialog, messagebox
from urllib.parse import urlsplit
import keyboard, requests
from PIL import ImageGrab
import speech_recognition as sr
import actions
import voice

root = tk.Tk()
root.title("Tovaro · Windows Assistant")
folder = pathlib.Path.home() / "Tovaro"
folder.mkdir(exist_ok=True)
logging.basicConfig(
    filename=folder / "actions.log",
    format="%(asctime)s %(message)s",
    level=logging.INFO,
)
stop = threading.Event()
keyboard.add_hotkey("ctrl+alt+esc", stop.set)
work = queue.Queue()
status = tk.StringVar(value="Local mode · Ctrl+Alt+Esc stops all actions")
tk.Label(root, textvariable=status, wraplength=420).pack(padx=20, pady=12)
tk.Button(root, text="STOP", bg="firebrick", fg="white", command=stop.set).pack(
    fill="x"
)
entry = tk.Entry(root, width=40)
entry.pack(pady=8)
tk.Button(
    root,
    text="Review command (time or screenshot)",
    command=lambda: work.put((entry.get(), None)),
).pack()


def listen(provider, consent):
    try:
        recognizer = sr.Recognizer()
        with sr.Microphone() as mic:
            audio = recognizer.listen(mic, timeout=5, phrase_time_limit=5)
        transcript = voice.transcribe(recognizer, audio, provider, stop, consent=consent)
        if transcript and not stop.is_set():
            work.put((transcript, None))
    except Exception:
        work.put(("Voice unavailable", None))


def start_voice():
    provider = voice.selected()
    consent = False
    if provider in voice.CLOUD:
        consent = messagebox.askyesno(
            "Voice privacy", f"Record and send one short audio clip to {provider}?",
            default="no",
        )
        if not consent:
            return
    if not stop.is_set():
        threading.Thread(target=listen, args=(provider, consent), daemon=True).start()


tk.Button(root, text=f"Listen once · {voice.selected()}", command=start_voice).pack()


def local_tool(kind):
    if not messagebox.askyesno(
        "Tovaro preview",
        "Inspect the active window in 3 seconds? Switch to it and hover over "
        "the intended control. No input will be sent.", default="no",
    ) or stop.is_set():
        return
    text = entry.get() if kind == "type" else ""
    root.withdraw()
    root.after(3000, lambda: preview(kind, text))


def preview(kind, text):
    if stop.is_set():
        return
    try:
        if kind == "inspect":
            status.set(actions.inspect_window())
            return
        driver = actions.WindowsControls()
        plan = actions.Plan(kind, driver.capture(), text)
        if actions.execute(plan, stop, driver=driver, confirm=None) != "Preview only":
            return
        if not stop.is_set() and messagebox.askyesno(
            "Local preview", plan.preview() + "\nProceed to final confirmation?",
            default="no",
        ):
            def confirm(summary):
                return messagebox.askyesno(
                    "Tovaro approval", summary + "\nExecute now?", default="no"
                )
            result = actions.execute(plan, stop, driver=driver, confirm=confirm, dry_run=False)
            logging.info("Local %s: %s", kind, result)
            status.set(result)
        else:
            status.set("Preview only")
    except Exception:
        status.set("Unavailable or unsupported control. Check optional dependencies.")
        logging.warning("Local tool unavailable: %s", kind)
    finally:
        if not stop.is_set():
            root.deiconify()


for kind, label in (("inspect", "Inspect active window"), ("click", "Preview button click"),
                    ("type", "Preview typing entry text")):
    tk.Button(root, text=label, command=lambda k=kind: local_tool(k)).pack()


def bridge(url, code):
    session = requests.Session()
    try:
        claim = session.post(url + "/claim", json={"text": code}, timeout=5)
        claim.raise_for_status()
        token = claim.json()["token"]
        session.headers["Authorization"] = "Bearer " + token
        while not stop.wait(1):
            response = session.get(url + "/poll", timeout=4)
            response.raise_for_status()
            item = response.json()
            if item:

                def report(state, key=item["id"]):
                    session.post(
                        url + "/" + key + "/" + state, timeout=4
                    ).raise_for_status()

                work.put((item["action"], report))
    except Exception:
        stop.set()


def pair():
    url = (simpledialog.askstring("Pair", "HTTPS site origin") or "").rstrip("/")
    if urlsplit(url).scheme != "https" and url not in (
        "http://localhost:3000",
        "http://localhost:8000",
    ):
        return
    code = simpledialog.askstring("Pair", "Single-use pairing code", show="*")
    if code:
        pairing.config(state="disabled")
        status.set("Connecting · connection failure stops the assistant")
        threading.Thread(
            target=bridge, args=(url + "/api/v1/agent", code), daemon=True
        ).start()


pairing = tk.Button(root, text="Pair computer", command=pair)
pairing.pack()


def process():
    if stop.is_set():
        logging.info("Stopped")
        root.destroy()
        return
    if not work.empty():
        command, report = work.get()
        action = {
            "take a screenshot": "screenshot",
            "what time is it": "time",
            "time": "time",
            "screenshot": "screenshot",
        }.get(command.strip().lower())
        try:
            if not action:
                status.set("Use time or screenshot")
            elif not messagebox.askyesno(
                "Tovaro approval",
                "Allow " + action + " on this computer?",
                default="no",
            ):
                logging.info("Denied %s", action)
                if report:
                    report("denied")
            elif not stop.is_set():
                if report:
                    report("executing")
                if not stop.is_set():
                    date = datetime.datetime.now()
                    if action == "screenshot":
                        path = folder / date.strftime("%Y%m%d-%H%M%S.png")
                        image = ImageGrab.grab()
                        if not stop.is_set():
                            image.save(path)
                        status.set(str(path))
                    else:
                        status.set(date.strftime("%H:%M:%S"))
                    logging.info("Completed %s", action)
                    if report:
                        report("completed")
        except Exception:
            logging.error("Failed %s", action)
            stop.set()
    root.after(100, process)


root.protocol("WM_DELETE_WINDOW", stop.set)
process()
root.mainloop()
