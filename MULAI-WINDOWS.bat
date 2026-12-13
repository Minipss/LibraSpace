@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js belum terpasang.
  echo Instal Node.js LTS dari https://nodejs.org/ lalu jalankan lagi.
  pause
  exit /b 1
)
start "" cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:3000"
node server.js
pause
