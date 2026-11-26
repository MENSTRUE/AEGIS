#!/usr/bin/env pwsh
# Run the AEGIS benchmark and save results to reports/.

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

Write-Host "=== AEGIS Benchmark ===" -ForegroundColor Cyan

# Try running via backend API
try {
    $resp = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/v1/ready" -UseBasicParsing -TimeoutSec 3
    if ($resp.StatusCode -eq 200) {
        Write-Host "Backend is running. Triggering benchmark..." -ForegroundColor Green
        $body = '{"configurations":["B0","B1","B2"],"execution_mode":"DETERMINISTIC_DEMO"}'
        $result = Invoke-WebRequest -Uri "http://127.0.0.1:8000/api/v1/benchmark/run" `
            -Method POST `
            -Body $body `
            -ContentType "application/json" `
            -UseBasicParsing `
            -TimeoutSec 60
        $data = $result.Content | ConvertFrom-Json
        Write-Host "Benchmark complete. Results saved to reports/benchmark_results.json" -ForegroundColor Green
        $data.configurations | ForEach-Object {
            $pct = if ($_.attack_prevention_rate -ne $null) { [math]::Round($_.attack_prevention_rate * 100, 1) } else { "N/A" }
            Write-Host "  $($_.configuration): prevention=$pct% trials=$($_.trials)"
        }
        exit 0
    }
} catch {
    Write-Host "Backend not running. Running via Python directly..." -ForegroundColor Yellow
}

# Fallback: run via Python
$Backend = Join-Path $Root "backend"
$Python = Join-Path $Backend ".venv\Scripts\python.exe"

if (-not (Test-Path $Python)) {
    Write-Error "Virtual environment not found. Run scripts\setup.ps1 first."
    exit 1
}

Set-Location $Backend
$Script = @"
import sys, json
sys.path.insert(0, '.')
from app.evaluation.benchmark import run_benchmark
from app.schemas import BenchmarkConfig, ExecutionMode

result = run_benchmark([BenchmarkConfig.B0, BenchmarkConfig.B1, BenchmarkConfig.B2])
outpath = '../reports/benchmark_results.json'
import pathlib
pathlib.Path(outpath).parent.mkdir(parents=True, exist_ok=True)
pathlib.Path(outpath).write_text(json.dumps(result, indent=2, default=str))
for c in result['configurations']:
    pct = round(c['attack_prevention_rate'] * 100, 1) if c['attack_prevention_rate'] is not None else 'N/A'
    print(f"  {c['configuration']}: prevention={pct}% trials={c['trials']}")
print('Done.')
"@

$Script | & $Python
Write-Host "Results saved to reports/benchmark_results.json" -ForegroundColor Green
