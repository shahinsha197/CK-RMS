@echo off
title Chaya Kada RMS Launcher
echo ===================================================
echo    Starting Chaya Kada RMS (Backend + Frontend)
echo ===================================================

set ROOT_DIR=%~dp0

echo [1/2] Starting Backend FastAPI Server (Port 8000)...
start "CK RMS - Backend" cmd /k "cd /d "%ROOT_DIR%backend" && .\venv\Scripts\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

echo [2/2] Starting Frontend Vite App (Port 5173)...
start "CK RMS - Frontend" cmd /k "cd /d "%ROOT_DIR%frontend" && npm run dev"

echo.
echo ===================================================
echo  System Started Successfully!
echo  Frontend UI:  http://localhost:5173
echo  Backend API:   http://localhost:8000/docs
echo ===================================================
echo.
pause
