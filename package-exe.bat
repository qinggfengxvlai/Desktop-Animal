@echo off
setlocal
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\package-exe.ps1"
if errorlevel 1 (
  echo.
  echo Package failed. Press any key to close.
  pause >nul
  exit /b 1
)
echo.
echo Package complete. Press any key to close.
pause >nul
