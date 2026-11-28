@echo off
setlocal
cd /d "%~dp0"
set "PY=C:\Users\Asus\AppData\Local\hermes\hermes-agent\venv\Scripts\python.exe"
set "PATH=C:\Program Files\nodejs;C:\Users\Asus\AppData\Local\hermes\tools\git-2.56.1+1-win32-x64\ucrt64\bin;%PATH%"
if /I "%~1"=="start" goto start
if /I "%~1"=="check" goto check
if /I "%~1"=="seal" goto seal
echo Usage: reference.cmd start ^| check ^| seal
exit /b 2
:start
"%PY%" -B serve_reference.py
exit /b %errorlevel%
:check
"%PY%" -B verify_reference.py --check
exit /b %errorlevel%
:seal
"%PY%" -B seal_package.py verify
if errorlevel 1 exit /b %errorlevel%
"%PY%" -B dependency_guard.py --check
exit /b %errorlevel%
