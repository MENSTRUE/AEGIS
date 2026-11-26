#!/usr/bin/env pwsh
# Verify AEGIS installation: runs frontend tests, TypeScript check, and backend tests.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Backend = Join-Path $Root "backend"
$Python = Join-Path $Backend ".venv\Scripts\python.exe"

$Failed = 0

function Check([string]$Label, [scriptblock]$Block) {
    Write-Host "[$Label]" -ForegroundColor Cyan -NoNewline
    Write-Host " Running..." -NoNewline
    try {
        & $Block
        if ($LASTEXITCODE -ne 0) {
            Write-Host " FAILED (exit $LASTEXITCODE)" -ForegroundColor Red
            $script:Failed++
        } else {
            Write-Host " PASS" -ForegroundColor Green
        }
    } catch {
        Write-Host " ERROR: $_" -ForegroundColor Red
        $script:Failed++
    }
}

Write-Host "=== AEGIS Verification ===" -ForegroundColor Cyan
Set-Location $Root

Check "Frontend tests" {
    & npm test 2>&1 | Select-Object -Last 5
}

Check "TypeScript check" {
    & npm run check 2>&1 | Select-Object -Last 3
}

Check "Frontend build" {
    & npm run build 2>&1 | Select-Object -Last 5
}

if (Test-Path $Python) {
    Check "Backend unit tests" {
        Set-Location $Backend
        & $Python -m pytest tests/test_security_engine.py -q 2>&1 | Select-Object -Last 5
        Set-Location $Root
    }

    Check "Backend API tests" {
        Set-Location $Backend
        & $Python -m pytest tests/test_api.py -q 2>&1 | Select-Object -Last 5
        Set-Location $Root
    }
} else {
    Write-Host "[Backend tests] SKIPPED — virtual environment not found. Run setup.ps1 first." -ForegroundColor Yellow
}

# Check Ollama
Write-Host "[Ollama]" -ForegroundColor Cyan -NoNewline
try {
    $resp = Invoke-WebRequest -Uri "http://127.0.0.1:11434/api/tags" -UseBasicParsing -TimeoutSec 3
    $data = $resp.Content | ConvertFrom-Json
    $model = $data.models | Where-Object { $_.name -like "qwen2.5:1.5b*" }
    if ($model) {
        Write-Host " qwen2.5:1.5b available — LIVE AI mode ready" -ForegroundColor Green
    } else {
        Write-Host " Ollama running but qwen2.5:1.5b not found — demo mode only" -ForegroundColor Yellow
    }
} catch {
    Write-Host " Ollama offline — demo mode only" -ForegroundColor Yellow
}

Write-Host ""
if ($Failed -eq 0) {
    Write-Host "=== All checks passed ===" -ForegroundColor Green
} else {
    Write-Host "=== $Failed check(s) failed ===" -ForegroundColor Red
    exit 1
}
