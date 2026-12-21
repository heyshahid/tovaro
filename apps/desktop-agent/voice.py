"""Speech providers. No recording, key or transcript is persisted."""
import base64
from functools import lru_cache
from io import BytesIO
import os
from pathlib import Path
import re


@lru_cache(maxsize=1)
def load_whisper():
    from faster_whisper import WhisperModel
    folder = (Path.home() / "Tovaro" / "whisper").resolve()
    if not folder.is_relative_to((Path.home() / "Tovaro").resolve()) or not folder.is_dir():
        raise ValueError("Missing local model")
    return WhisperModel(str(folder), device="cpu", compute_type="int8", local_files_only=True)


def whisper(wav):
    segments, _ = load_whisper().transcribe(BytesIO(wav), beam_size=1)
    return " ".join(part.text.strip() for part in segments)


def gemini(wav):
    import requests
    model = os.environ["GEMINI_STT_MODEL"]
    if not re.fullmatch(r"[A-Za-z0-9.-]+", model):
        raise ValueError("Invalid model")
    response = requests.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]},
        json={"contents": [{"parts": [
            {"text": "Transcribe the spoken words verbatim. Return only the transcript."},
            {"inlineData": {"mimeType": "audio/wav", "data": base64.b64encode(wav).decode()}},
        ]}]}, timeout=(4, 15), allow_redirects=False,
    )
    response.raise_for_status()
    return response.json()["candidates"][0]["content"]["parts"][0]["text"]


def deepgram(wav):
    import requests
    response = requests.post(
        "https://api.deepgram.com/v1/listen?model=nova-3",
        headers={"Authorization": "Token " + os.environ["DEEPGRAM_API_KEY"],
                 "Content-Type": "audio/wav"},
        data=wav, timeout=(4, 15), allow_redirects=False,
    )
    response.raise_for_status()
    return response.json()["results"]["channels"][0]["alternatives"][0]["transcript"]


PROVIDERS = {"whisper": whisper, "gemini": gemini, "deepgram": deepgram}
CLOUD = {"gemini", "deepgram"}


def selected():
    return os.getenv("TOVARO_STT_PROVIDER", "sphinx").strip().lower()


def transcribe(recognizer, audio, provider, stop, *, consent=False):
    if stop.is_set():
        return ""
    if provider in PROVIDERS and (provider not in CLOUD or consent is True):
        try:
            wav = audio.get_wav_data(convert_rate=16000, convert_width=2)
            if stop.is_set():
                return ""
            result = PROVIDERS[provider](wav).strip()
            if result:
                return "" if stop.is_set() else result
        except Exception:
            # A failed provider must never cause another cloud upload.
            pass
    if stop.is_set():
        return ""
    text = recognizer.recognize_sphinx(audio)
    return "" if stop.is_set() else text
