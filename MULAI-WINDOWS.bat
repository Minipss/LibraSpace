@echo off
cd /d "%~dp0"
where npm >nul 2>&1
if errorlevel 1 (
  echo Instal Node.js LTS terlebih dahulu.
  pause
  exit /b 1
)
echo Lihat alamat server pada CMD setelah server aktif.
call npm start
pause
