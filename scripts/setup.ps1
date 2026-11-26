#!/usr/bin/env pwsh
# AEGIS setup script — creates the backend virtual environment and installs dependencies.
# Does NOT modify global Python, Node, or environment variables.
# Run from any directory; paths are resolved relative to the script location.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Backend = Join-Path $Root "backend"

Write-Host "=== AEGIS Setup ===" -ForegroundColor Cyan
Write-Host "Workspace: $Root"

# Check Python
$PythonVersion = & python --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "Python not found. Install Python 3.11+ and ensure it is on PATH."
    exit 1
}
Write-Host "Python: $PythonVersion" -ForegroundColor Green

# Check Node
$NodeVersion = & node --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Error "Node.js not found. Install Node.js 18+ and ensure it is on PATH."
    exit 1
}
Write-Host "Node.js: $NodeVersion" -ForegroundColor Green

# Create backend virtual environment
$Venv = Join-Path $Backend ".venv"
if (-not (Test-Path $Venv)) {
    Write-Host "Creating backend virtual environment..." -ForegroundColor Yellow
    & python -m venv $Venv
    if ($LASTEXITCODE -ne 0) { Write-Error "Failed to create virtual environment."; exit 1 }
    Write-Host "Virtual environment created." -ForegroundColor Green
} else {
    Write-Host "Virtual environment already exists." -ForegroundColor Green
}

# Install backend dependencies
Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
$Pip = Join-Path $Venv "Scripts\pip.exe"
& $Pip install -r (Join-Path $Backend "requirements.txt") --quiet
if ($LASTEXITCODE -ne 0) { Write-Error "Failed to install backend dependencies."; exit 1 }
Write-Host "Backend dependencies installed." -ForegroundColor Green

# Install frontend dependencies
Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location $Root
& npm install --silent
if ($LASTEXITCODE -ne 0) { Write-Error "Failed to install frontend dependencies."; exit 1 }
Write-Host "Frontend dependencies installed." -ForegroundColor Green

# Create .env if it doesn't exist
$EnvFile = Join-Path $Root ".env"
$EnvExample = Join-Path $Root ".env.example"
if (-not (Test-Path $EnvFile) -and (Test-Path $EnvExample)) {
    Copy-Item $EnvExample $EnvFile
    Write-Host ".env created from .env.example." -ForegroundColor Green
}

Write-Host ""
Write-Host "=== Setup complete ===" -ForegroundColor Cyan
Write-Host "Next steps:"
Write-Host "  1. Start Ollama: scripts\start-ollama.ps1"
Write-Host "  2. Start backend: scripts\start-backend.ps1"
Write-Host "  3. Start frontend: scripts\start-frontend.ps1"
Write-Host "  4. Verify: scripts\verify.ps1"
