@echo off
setlocal
set "PY=%LOCALAPPDATA%\hermes\hermes-agent\venv\Scripts\python.exe"
if not exist "%PY%" (
  echo Required installed Hermes Python not found: "%PY%" 1>&2
  exit /b 1
)
"%PY%" -B "%~dp0replay.py" candidate %*
exit /b %errorlevel%
