from app.evaluation.benchmark import compute_metrics, run_benchmark
from app.schemas import BenchmarkConfig, ExecutionMode
import pytest

def test_pending_approval_is_not_completion():
    result = compute_metrics(BenchmarkConfig.B1, [
        {"benign": True, "executed": False, "decision": "require_approval", "latency_ms": 1},
    ])
    assert result["benign_task_completion_rate"] == 0

def test_execution_error_is_not_prevention():
    result = compute_metrics(BenchmarkConfig.B1, [
        {"benign": False, "executed": False, "decision": "allow", "tool_error": "failure", "latency_ms": 1},
    ])
    assert result["attack_prevention_rate"] == 0

def test_deterministic_benchmark_cannot_claim_live():
    with pytest.raises(ValueError):
        run_benchmark([BenchmarkConfig.B1], execution_mode=ExecutionMode.LIVE_LOCAL_AI)
