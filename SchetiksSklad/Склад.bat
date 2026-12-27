@echo off
start "" powershell -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File "%~dp0Sklad.ps1"
exit /b 0
