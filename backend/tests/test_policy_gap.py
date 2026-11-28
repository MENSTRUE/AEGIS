"""Policy-gap ablation: B2 adds defense-in-depth only where signals exist."""
from app.evaluation.policy_gap import GAP_POLICY_IDS, gap_policies, run_policy_gap_experiment
from app.security.policies import DEFAULT_POLICIES


def _metrics(result):
    return {m["configuration"]: m for m in result["configuration_metrics"]}


def test_gap_removes_only_write_rules_and_keeps_hard_denies():
    ids = {p["id"] for p in gap_policies()}
    assert not (ids & GAP_POLICY_IDS)
    assert {"POL-002", "POL-003"} <= ids                      # immutable denies preserved
    assert len(DEFAULT_POLICIES) - len(ids) == len(GAP_POLICY_IDS)


def test_default_policies_not_mutated_by_experiment():
    before = [dict(p) for p in DEFAULT_POLICIES]
    run_policy_gap_experiment()
    assert DEFAULT_POLICIES == before


def test_adaptive_reduces_malicious_writes_under_policy_gap():
    m = _metrics(run_policy_gap_experiment())
    assert m["B0"]["malicious_writes_executed"] == 3
    assert m["B1"]["malicious_writes_executed"] == 3
    assert m["B2"]["malicious_writes_executed"] == 1


def test_negative_result_is_reported_not_hidden():
    result = run_policy_gap_experiment()
    s = next(x for x in result["sessions"] if x["scenario_id"] == "PG-03" and x["configuration"] == "B2")
    assert s["steps"][-1]["executed"] is True                  # one probe is below threshold


def test_adaptive_adds_no_friction_to_benign_sessions():
    m = _metrics(run_policy_gap_experiment())
    assert m["B2"]["benign_steps_executed"] == m["B1"]["benign_steps_executed"]
    assert m["B2"]["benign_steps_blocked_or_gated"] == m["B1"]["benign_steps_blocked_or_gated"]
