@echo off
setlocal
cd /d "%~dp0"
if not defined PORT set "PORT=8000"
if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv || goto failed
)
".venv\Scripts\python.exe" -c "import flask, waitress" 2>nul
if errorlevel 1 ".venv\Scripts\python.exe" -m pip install -r requirements.txt || goto failed
echo Open http://127.0.0.1:%PORT% in your browser. Keep this window open.
".venv\Scripts\python.exe" app.py
if not errorlevel 1 exit /b 0
:failed
echo Check that Python is installed and the preview is not already running.
pause
exit /b 1
