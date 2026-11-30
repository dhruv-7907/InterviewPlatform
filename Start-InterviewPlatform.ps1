# ============================================================
# Start-InterviewPlatform.ps1
# One-click launcher for AI-Powered Interview Preparation Platform
# ============================================================

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Starting AI-Powered Interview Preparation Platform" -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

$scriptRoot = $PSScriptRoot

# 1. Check SQL Server
Write-Host "`n[1/3] Checking SQL Server instance DHRUV\SQLEXPRESS02..." -ForegroundColor Yellow
try {
    sqlcmd -S "DHRUV\SQLEXPRESS02" -Q "SELECT @@SERVERNAME" | Out-Null
    Write-Host "SQL Server instance (DHRUV\SQLEXPRESS02) is connected." -ForegroundColor Green
} catch {
    Write-Host "Warning: Could not connect to DHRUV\SQLEXPRESS02. Please ensure SQL Server is running." -ForegroundColor Yellow
}

# 2. Start Backend API
Write-Host "`n[2/3] Launching ASP.NET Core Web API (http://localhost:5066)..." -ForegroundColor Yellow
$backendPath = Join-Path $scriptRoot "backend\InterviewPrep.API"
$backendProcess = Start-Process dotnet -ArgumentList "run --launch-profile http" -WorkingDirectory $backendPath -PassThru

# 3. Start Frontend Vite Dev Server
Write-Host "`n[3/3] Launching React Vite Frontend (http://localhost:5173)..." -ForegroundColor Yellow
$frontendPath = Join-Path $scriptRoot "frontend\interview-prep-ui"
$frontendProcess = Start-Process npm -ArgumentList "run dev" -WorkingDirectory $frontendPath -PassThru

Start-Sleep -Seconds 3

Write-Host "`n========================================================" -ForegroundColor Green
Write-Host "  Platform is ready!" -ForegroundColor Green
Write-Host "  Backend API:  http://localhost:5066" -ForegroundColor Cyan
Write-Host "  Frontend App: http://localhost:5173" -ForegroundColor Cyan
Write-Host "========================================================`n" -ForegroundColor Green

# Open browser
Start-Process "http://localhost:5173"

Write-Host "Press Ctrl+C to terminate both servers..." -ForegroundColor Yellow
try {
    Wait-Process -Id $backendProcess.Id, $frontendProcess.Id
} finally {
    Stop-Process -Id $backendProcess.Id -ErrorAction SilentlyContinue
    Stop-Process -Id $frontendProcess.Id -ErrorAction SilentlyContinue
}
