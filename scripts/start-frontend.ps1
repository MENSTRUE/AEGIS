#!/usr/bin/env pwsh
# Start the AEGIS frontend development server.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

Write-Host "=== AEGIS Frontend ===" -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $Root "node_modules"))) {
    Write-Error "node_modules not found. Run scripts\setup.ps1 first."
    exit 1
}

Write-Host "Starting frontend dev server at http://localhost:5173" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop." -ForegroundColor Yellow

Set-Location $Root
& npm run dev
