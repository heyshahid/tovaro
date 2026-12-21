"""Interactive local-only planner. Screenshots never leave this computer."""

import threading, queue, datetime, pathlib, logging
import tkinter as tk
from tkinter import simpledialog, messagebox
from urllib.parse import urlsplit
import keyboard, requests
from PIL import ImageGrab
import speech_recognition as sr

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
tk.Label(root, textvariable=status).pack(padx=20, pady=12)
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


def listen():
    try:
        recognizer = sr.Recognizer()
        with sr.Microphone() as mic:
            audio = recognizer.listen(mic, timeout=5, phrase_time_limit=5)
        work.put((recognizer.recognize_sphinx(audio), None))
    except Exception:
        work.put(("Voice unavailable", None))


tk.Button(
    root,
    text="Listen once · offline",
    command=lambda: threading.Thread(target=listen, daemon=True).start(),
).pack()


def bridge(url, code):
    session = requests.Session()
    try:
        token = (
            session.post(url + "/claim", json={"text": code}, timeout=5)
            .raise_for_status()
            .json()["token"]
        )
        session.headers["Authorization"] = "Bearer " + token
        while not stop.wait(1):
            item = session.get(url + "/poll", timeout=4).raise_for_status().json()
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
