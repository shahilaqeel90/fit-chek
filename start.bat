@echo off
title FitTrack
echo ===== FitTrack: first-time setup and start =====
where node >nul 2>nul || (echo Node.js is not installed. Install it from https://nodejs.org and run this file again. & pause & exit /b 1)

cd /d "%~dp0frontend"
if not exist node_modules (echo Installing frontend packages... & call npm install || (pause & exit /b 1))
echo Building frontend...
call npm run build || (pause & exit /b 1)

cd /d "%~dp0backend"
if not exist node_modules (echo Installing backend packages... & call npm install || (pause & exit /b 1))
if not exist .env copy .env.example .env >nul

echo.
echo Starting FitTrack at http://localhost:5000 (keep this window open)
start "" http://localhost:5000
call npm start
pause
