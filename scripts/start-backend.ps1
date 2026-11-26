#!/usr/bin/env pwsh
# Start the AEGIS FastAPI backend.
# Does NOT modify global environment variables.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Backend = Join-Path $Root "backend"
$Venv = Join-Path $Backend ".venv"
$Python = Join-Path $Venv "Scripts\python.exe"

Write-Host "=== AEGIS Backend ===" -ForegroundColor Cyan

if (-not (Test-Path $Python)) {
    Write-Error "Virtual environment not found. Run scripts\setup.ps1 first."
    exit 1
}

# Read config from .env if present
$Host_ = "127.0.0.1"
$Port = "8000"
$EnvFile = Join-Path $Root ".env"
if (Test-Path $EnvFile) {
    Get-Content $EnvFile | ForEach-Object {
        if ($_ -match "^AEGIS_HOST=(.+)") { $Host_ = $Matches[1].Trim() }
        if ($_ -match "^AEGIS_PORT=(.+)") { $Port = $Matches[1].Trim() }
    }
}

Write-Host "Starting backend at http://$Host_:$Port" -ForegroundColor Green
Write-Host "API docs: http://$Host_:$Port/api/docs" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop." -ForegroundColor Yellow

Set-Location $Backend
& $Python -m uvicorn app.main:app --host $Host_ --port $Port --log-level info
