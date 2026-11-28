@echo off
setlocal
set "PY=%LOCALAPPDATA%\hermes\hermes-agent\venv\Scripts\python.exe"
if not exist "%PY%" exit /b 1
"%PY%" -B -u "%~dp0replay.py" candidate %*
exit /b %errorlevel%
