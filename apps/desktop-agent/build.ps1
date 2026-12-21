$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
py -3.13 -m venv .venv
if ($LASTEXITCODE) { throw "Python 3.13 required" }
.venv/Scripts/python.exe -m pip install -r requirements.txt
if ($LASTEXITCODE) { throw "Install failed" }
.venv/Scripts/python.exe -m PyInstaller --clean --onefile --windowed --collect-all pocketsphinx --collect-all speech_recognition --name Tovaro agent.py
if ($LASTEXITCODE) { throw "Packaging failed" }
