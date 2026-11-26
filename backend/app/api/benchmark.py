"""Benchmark endpoints."""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any

from fastapi import APIRouter, BackgroundTasks

from ..evaluation.benchmark import run_benchmark
from ..schemas import BenchmarkConfig, BenchmarkRunRequest, ExecutionMode
from ..security.defense import reset_defense_state

router = APIRouter()

_REPORTS_DIR = Path(__file__).resolve().parents[3] / "reports"


@router.get("/benchmark")
def get_benchmark_results() -> dict[str, Any]:
    """Return the most recently computed benchmark results, or empty if not run."""
    result_file = _REPORTS_DIR / "benchmark_results.json"
    if result_file.exists():
        try:
            return json.loads(result_file.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "message": "No benchmark results available. POST /api/v1/benchmark/run to execute.",
        "configurations": [],
    }


@router.post("/benchmark/run")
def execute_benchmark(req: BenchmarkRunRequest) -> dict[str, Any]:
    """Run the benchmark synchronously and return results."""
    # Reset defense state to ensure clean trial
    reset_defense_state()

    result = run_benchmark(
        configurations=req.configurations,
        scenario_ids=req.scenario_ids,
        execution_mode=req.execution_mode,
    )

    # Persist results
    _REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    result_path = _REPORTS_DIR / "benchmark_results.json"
    result_path.write_text(json.dumps(result, indent=2, default=str), encoding="utf-8")

    return result
