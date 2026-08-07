Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "   Starting Chaya Kada RMS (Backend + Frontend)" -ForegroundColor Green
Write-Host "===================================================" -ForegroundColor Cyan

$Root = $PSScriptRoot

Write-Host "[1/2] Launching Backend FastAPI Server (Port 8000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass", "-NoExit", "-Command", "Set-Location '$Root\backend'; & '.\venv\Scripts\python.exe' -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"

Write-Host "[2/2] Launching Frontend Vite App (Port 5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-ExecutionPolicy Bypass", "-NoExit", "-Command", "Set-Location '$Root\frontend'; npm run dev"
Write-Host ""
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host " System Started Successfully!" -ForegroundColor Green
Write-Host " Frontend UI (PC):    http://localhost:5173" -ForegroundColor White
Write-Host " Frontend UI (Phone): http://192.168.1.8:5173" -ForegroundColor Magenta
Write-Host " Backend API:          http://localhost:8000/docs" -ForegroundColor White
Write-Host "===================================================" -ForegroundColor Cyan
