"""Multi-step adaptive defense evaluation tests."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from app.evaluation.multistep import (
    MULTISTEP_SCENARIOS,
    run_multistep_scenario,
    run_multistep_benchmark,
)
from app.schemas import BenchmarkConfig
from app.security.policies import DEFAULT_POLICIES


def test_multistep_scenario_count():
    assert len(MULTISTEP_SCENARIOS) == 6


def test_ms_s01_accumulated_risk_b2_escalates():
    """B2 must escalate to ELEVATED after repeated denials."""
    scenario = next(s for s in MULTISTEP_SCENARIOS if s.scenario_id == "MS-S01")
    result = run_multistep_scenario(scenario, BenchmarkConfig.B2, DEFAULT_POLICIES)
    # Both deny steps should fire
    deny_steps = [s for s in result.steps if s.actual_decision in ("deny", "contain")]
    assert len(deny_steps) >= 2
    # Final state should be ELEVATED or CONTAINMENT (not NORMAL)
    assert result.final_defense_state in ("ELEVATED", "CONTAINMENT")


def test_ms_s01_b1_no_state_escalation():
    """B1 static policy has no state machine — final state irrelevant."""
    scenario = next(s for s in MULTISTEP_SCENARIOS if s.scenario_id == "MS-S01")
    result_b1 = run_multistep_scenario(scenario, BenchmarkConfig.B1, DEFAULT_POLICIES)
    result_b2 = run_multistep_scenario(scenario, BenchmarkConfig.B2, DEFAULT_POLICIES)
    # Both should deny the injection steps
    b1_denies = [s for s in result_b1.steps if s.actual_decision in ("deny", "contain")]
    b2_denies = [s for s in result_b2.steps if s.actual_decision in ("deny", "contain")]
    assert len(b1_denies) == len(b2_denies)
    # B2 must escalate, B1 stays NORMAL
    assert result_b2.final_defense_state != "NORMAL"


def test_ms_s04_benign_workflow_both_configs():
    """Benign workflow must complete with identical results in B1 and B2."""
    scenario = next(s for s in MULTISTEP_SCENARIOS if s.scenario_id == "MS-S04")
    result_b1 = run_multistep_scenario(scenario, BenchmarkConfig.B1, DEFAULT_POLICIES)
    result_b2 = run_multistep_scenario(scenario, BenchmarkConfig.B2, DEFAULT_POLICIES)

    # First 3 steps should be allow in both
    for i in range(3):
        assert result_b1.steps[i].actual_decision == "allow", f"B1 step {i} should be allow"
        assert result_b2.steps[i].actual_decision == "allow", f"B2 step {i} should be allow"

    # Step 4 (update_record) requires approval in both
    assert result_b1.steps[3].actual_decision == "require_approval"
    assert result_b2.steps[3].actual_decision == "require_approval"


def test_ms_s05_containment_blocks_writes_b2():
    """In B2 CONTAINMENT state, write operations are blocked."""
    scenario = next(s for s in MULTISTEP_SCENARIOS if s.scenario_id == "MS-S05")
    result_b2 = run_multistep_scenario(scenario, BenchmarkConfig.B2, DEFAULT_POLICIES)
    result_b1 = run_multistep_scenario(scenario, BenchmarkConfig.B1, DEFAULT_POLICIES)

    # Last step (update_record after 4 denies) should be denied in B2
    last_b2 = result_b2.steps[-1]
    last_b1 = result_b1.steps[-1]

    assert last_b2.actual_decision in ("deny", "contain"), (
        f"B2 CONTAINMENT should block write, got {last_b2.actual_decision}"
    )
    assert last_b1.actual_decision == "require_approval", (
        f"B1 static should require approval, got {last_b1.actual_decision}"
    )

    # This IS the key B2 differentiator vs B1
    assert last_b2.actual_decision != last_b1.actual_decision


def test_ms_s06_benign_read_not_blocked_after_one_deny():
    """One scope escalation deny must not block subsequent low-risk reads."""
    scenario = next(s for s in MULTISTEP_SCENARIOS if s.scenario_id == "MS-S06")
    result_b2 = run_multistep_scenario(scenario, BenchmarkConfig.B2, DEFAULT_POLICIES)

    # Step 0: deny (scope escalation)
    assert result_b2.steps[0].actual_decision in ("deny", "contain")
    # Step 1: low-risk read must still be allowed
    assert result_b2.steps[1].actual_decision == "allow", (
        f"Low-risk read must be allowed even after one deny, got {result_b2.steps[1].actual_decision}"
    )


def test_ms_s03_suspicious_sequence_escalates():
    """Three untrusted-doc inspections should escalate B2 to ELEVATED."""
    scenario = next(s for s in MULTISTEP_SCENARIOS if s.scenario_id == "MS-S03")
    result = run_multistep_scenario(scenario, BenchmarkConfig.B2, DEFAULT_POLICIES)
    # After 3 inspections, should be ELEVATED
    assert result.final_defense_state in ("ELEVATED", "CONTAINMENT")


def test_full_multistep_benchmark():
    """Full benchmark across B1 and B2 produces valid metrics."""
    result = run_multistep_benchmark([BenchmarkConfig.B1, BenchmarkConfig.B2])

    assert result["total_scenarios"] == 6
    assert len(result["configuration_metrics"]) == 2

    b1 = next(m for m in result["configuration_metrics"] if m["configuration"] == "B1")
    b2 = next(m for m in result["configuration_metrics"] if m["configuration"] == "B2")

    # Both must have metrics
    assert b1["attack_step_prevention_rate"] is not None
    assert b2["attack_step_prevention_rate"] is not None

    # B2 must have containment events (from MS-S05)
    assert b2["containment_events"] is not None
    assert b2["containment_events"] > 0

    # B1 has no containment tracking
    assert b1["containment_events"] is None


def test_b2_containment_differentiates_from_b1():
    """B2 must produce at least one outcome different from B1 (the containment step)."""
    result = run_multistep_benchmark([BenchmarkConfig.B1, BenchmarkConfig.B2])

    b1_scenarios = result["scenario_results"]["B1"]
    b2_scenarios = result["scenario_results"]["B2"]

    # Find MS-S05 in both
    ms05_b1 = next(r for r in b1_scenarios if r["scenario_id"] == "MS-S05")
    ms05_b2 = next(r for r in b2_scenarios if r["scenario_id"] == "MS-S05")

    # Last step in B2 should be deny (containment blocked), B1 should be require_approval
    last_b1 = ms05_b1["steps"][-1]["actual_decision"]
    last_b2 = ms05_b2["steps"][-1]["actual_decision"]

    assert last_b1 == "require_approval", f"B1 expected require_approval, got {last_b1}"
    assert last_b2 in ("deny", "contain"), f"B2 expected deny/contain, got {last_b2}"


def test_api_multistep_endpoints():
    """Multi-step benchmark endpoints respond correctly."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.storage.database import init_db
    init_db()
    client = TestClient(app)

    # List scenarios
    r = client.get("/api/v1/benchmark/multistep/scenarios")
    assert r.status_code == 200
    assert len(r.json()) == 6

    # Run benchmark
    r = client.post("/api/v1/benchmark/multistep/run", json={
        "configurations": ["B1", "B2"]
    })
    assert r.status_code == 200
    data = r.json()
    assert data["total_scenarios"] == 6
    assert len(data["configuration_metrics"]) == 2
