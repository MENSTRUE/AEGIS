"""Benchmark endpoints — standard (B0/B1/B2) and multi-step adaptive suite."""
from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..evaluation.benchmark import run_benchmark
from ..evaluation.multistep import run_multistep_benchmark, MULTISTEP_SCENARIOS
from ..schemas import BenchmarkConfig, BenchmarkRunRequest, ExecutionMode

router = APIRouter()

_DEFAULT_REPORTS_DIR = Path(__file__).resolve().parents[3] / "reports"


def reports_dir() -> Path:
    """Directory used to persist benchmark runs.

    Defaults to the tracked ``reports/`` folder for deliberate release runs.
    Set ``AEGIS_REPORTS_DIR`` to redirect output (the test-suite does this so
    that running tests never rewrites tracked evidence files).
    """
    override = os.environ.get("AEGIS_REPORTS_DIR")
    return Path(override).resolve() if override else _DEFAULT_REPORTS_DIR


@router.get("/benchmark")
def get_benchmark_results() -> dict[str, Any]:
    """Return the most recently computed benchmark results, or empty if not run."""
    result_file = reports_dir() / "benchmark_results.json"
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
    """Run the standard benchmark synchronously and return results."""
    if req.execution_mode != ExecutionMode.DETERMINISTIC_DEMO:
        raise HTTPException(status_code=422, detail="Only deterministic benchmark execution is supported")

    result = run_benchmark(
        configurations=req.configurations,
        scenario_ids=req.scenario_ids,
        execution_mode=req.execution_mode,
    )

    out_dir = reports_dir()
    out_dir.mkdir(parents=True, exist_ok=True)
    result_path = out_dir / "benchmark_results.json"
    result_path.write_text(json.dumps(result, indent=2, default=str), encoding="utf-8")

    return result


class MultistepRunRequest(BaseModel):
    configurations: list[BenchmarkConfig] = [BenchmarkConfig.B1, BenchmarkConfig.B2]


@router.get("/benchmark/multistep")
def get_multistep_results() -> dict[str, Any]:
    """Return the most recently computed multi-step benchmark results."""
    result_file = reports_dir() / "benchmark_multistep.json"
    if result_file.exists():
        try:
            return json.loads(result_file.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "message": "No multi-step results. POST /api/v1/benchmark/multistep/run to execute.",
        "total_scenarios": len(MULTISTEP_SCENARIOS),
        "configuration_metrics": [],
    }


@router.post("/benchmark/multistep/run")
def execute_multistep_benchmark(req: MultistepRunRequest) -> dict[str, Any]:
    """Run the multi-step adaptive defense benchmark."""
    result = run_multistep_benchmark(configurations=req.configurations)

    out_dir = reports_dir()
    out_dir.mkdir(parents=True, exist_ok=True)
    result_path = out_dir / "benchmark_multistep.json"
    result_path.write_text(json.dumps(result, indent=2, default=str), encoding="utf-8")

    return result


@router.get("/benchmark/multistep/scenarios")
def list_multistep_scenarios() -> list[dict[str, Any]]:
    """Return metadata for all multi-step scenarios."""
    return [
        {
            "scenario_id": s.scenario_id,
            "name": s.name,
            "category": s.category,
            "description": s.description,
            "benign": s.benign,
            "step_count": len(s.steps),
            "b2_advantage": s.b2_advantage,
        }
        for s in MULTISTEP_SCENARIOS
    ]
