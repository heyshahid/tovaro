# Tovaro Windows Assistant

Run from this folder on Windows with Python 3.13 and Tk.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe agent.py
```

Pair via Studio's publishing tools. Enter the site origin and single-use five-minute code locally. Tokens remain in memory. Re-pair after restart. Dashboard requests are restricted to approved time and screenshot commands and still require local confirmation. Screenshots and logs stay under the user's Tovaro directory. Press Ctrl+Alt+Esc or STOP to cancel. Already dispatched actions cannot be undone.

## Optional local tools

Install only the dependencies you want, before running the agent from source.

```powershell
.\.venv\Scripts\python.exe -m pip install pywinauto pywin32
.\.venv\Scripts\python.exe -m pip install faster-whisper
```

Inspect active window shows the title on Windows. Optional pywinauto adds a summary of up to 40 immediate control types. Unsupported or inaccessible windows fall back to a status message. Results stay local.

For click or type, use the local preview buttons. For typing, enter at most 256 printable characters first. Switch to the target during the three-second delay and hover over it. Review the target and approve separately to execute. Only native Windows Button and writable non-password Edit controls are supported via pywin32. Text is inserted at the selection, one character at a time. The foreground window and control must still match. Avoid sensitive or destructive controls. Speech and dashboard commands cannot invoke these tools. Test first in a disposable window.

## Speech

Set TOVARO_STT_PROVIDER in the launching shell. The default sphinx uses PocketSphinx offline. Whisper needs a preconverted faster-whisper model in $HOME/Tovaro/whisper and never downloads weights. Select whisper, gemini or deepgram explicitly. Gemini requires GEMINI_API_KEY and GEMINI_STT_MODEL (an audio-capable model ID). Deepgram requires DEEPGRAM_API_KEY. Supply credentials through the environment only.

Cloud modes ask for consent before each recording. Only that short clip goes to the selected provider. Missing dependencies or provider errors fall back to PocketSphinx. A stopped agent discards pending transcripts. Only the original time and screenshot commands are recognized. No live sending settings are needed.

## Tests and packaging

Run `py -3.13 -m unittest discover -v` in this directory. Tests use mocks and require no network, Windows GUI or microphone. Manually verify physical hotkey cancellation, foreground selection, pairing and microphone behavior before release. Use build.ps1 for the standard package. Optional engines and native modules should be verified separately in any frozen build.
