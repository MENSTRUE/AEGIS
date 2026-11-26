#!/usr/bin/env pwsh
# Start Ollama for AEGIS (isolated port option).
# Default: port 11435 for isolated AEGIS startup.
# Does NOT stop the currently running Ollama instance or interrupt model downloads.

param(
    [int]$Port = 11434
)

$ErrorActionPreference = "Stop"

Write-Host "=== AEGIS Ollama ===" -ForegroundColor Cyan
Write-Host "Checking Ollama at http://127.0.0.1:$Port ..."

# Check if Ollama is already responding
try {
    $resp = Invoke-WebRequest -Uri "http://127.0.0.1:$Port/api/tags" -UseBasicParsing -TimeoutSec 3
    if ($resp.StatusCode -eq 200) {
        Write-Host "Ollama is already running at port $Port." -ForegroundColor Green
        $data = $resp.Content | ConvertFrom-Json
        $models = $data.models | ForEach-Object { $_.name }
        Write-Host "Available models: $($models -join ', ')" -ForegroundColor Green

        $model = "qwen2.5:1.5b"
        if ($models -contains $model) {
            Write-Host "Required model '$model' is available." -ForegroundColor Green
        } else {
            Write-Host "Required model '$model' not found. Pull it with: ollama pull $model" -ForegroundColor Yellow
        }
        exit 0
    }
} catch {
    # Ollama not running — start it
}

# Check if ollama executable exists
$ollamaExe = Get-Command ollama -ErrorAction SilentlyContinue
if (-not $ollamaExe) {
    Write-Error "Ollama executable not found on PATH. Install Ollama from https://ollama.com/"
    exit 1
}

Write-Host "Starting Ollama on port $Port ..." -ForegroundColor Yellow
Write-Host "IMPORTANT: This will not stop existing Ollama processes or interrupt downloads." -ForegroundColor Yellow

# Set OLLAMA_HOST for this session only (not global)
$env:OLLAMA_HOST = "127.0.0.1:$Port"
& ollama serve
