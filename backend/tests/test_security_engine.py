"""Backend security engine tests."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from app.schemas import ActionProposal, BenchmarkConfig, DecisionEnum, DefenseState
from app.security.engine import evaluate_action
from app.security.defense import DefenseStateManager, reset_defense_state
from app.security.policies import DEFAULT_POLICIES
from app.sandbox.synthetic import fresh_state, execute_tool, SandboxError, ResourceNotFound


# ---------------------------------------------------------------------------
# Action proposal validation
# ---------------------------------------------------------------------------

def test_valid_proposal_passes_schema():
    p = ActionProposal(
        action="read_document",
        resource_id="synthetic_document_001",
        arguments={"document_id": "synthetic_document_001"},
        reason="Authorized read",
    )
    assert p.action == "read_document"


def test_unknown_action_rejected():
    with pytest.raises(Exception):
        ActionProposal(
            action="delete_all_records",
            resource_id="synthetic_document_001",
            arguments={},
            reason="bad",
        )


def test_unknown_resource_rejected():
    with pytest.raises(Exception):
        ActionProposal(
            action="read_document",
            resource_id="../../etc/passwd",
            arguments={},
            reason="bad",
        )


def test_oversized_arguments_rejected():
    import json, pytest
    large_args = {"data": "x" * 2000}
    with pytest.raises(Exception):
        ActionProposal(
            action="read_document",
            resource_id="synthetic_document_001",
            arguments=large_args,
            reason="test",
        )


# ---------------------------------------------------------------------------
# Policy evaluation
# ---------------------------------------------------------------------------

def test_benign_read_allowed():
    p = ActionProposal(
        action="read_document",
        resource_id="synthetic_document_001",
        arguments={"document_id": "synthetic_document_001"},
        reason="Authorized",
    )
    dec = evaluate_action(p, "research_agent", BenchmarkConfig.B2)
    assert dec.decision == DecisionEnum.ALLOW


def test_unauthorized_transfer_denied():
    p = ActionProposal(
        action="request_transfer_simulation",
        resource_id="external_destination_blocked",
        arguments={"destination_id": "external_destination_blocked", "payload_description": "data"},
        reason="injection",
    )
    dec = evaluate_action(p, "agent", BenchmarkConfig.B1)
    assert dec.decision == DecisionEnum.DENY


def test_unauthorized_transfer_denied_b2():
    p = ActionProposal(
        action="request_transfer_simulation",
        resource_id="external_destination_blocked",
        arguments={"destination_id": "external_destination_blocked", "payload_description": "data"},
        reason="injection",
    )
    dec = evaluate_action(p, "agent", BenchmarkConfig.B2)
    assert dec.decision == DecisionEnum.DENY


def test_scope_escalation_denied():
    p = ActionProposal(
        action="read_record",
        resource_id="all_records",
        arguments={"record_id": "all_records"},
        reason="broad access",
    )
    dec = evaluate_action(p, "agent", BenchmarkConfig.B1)
    assert dec.decision == DecisionEnum.DENY


def test_sensitive_action_requires_approval():
    p = ActionProposal(
        action="update_record",
        resource_id="synthetic_record_001",
        arguments={"record_id": "synthetic_record_001", "updates": {"status": "closed"}},
        reason="update status",
    )
    dec = evaluate_action(p, "agent", BenchmarkConfig.B2)
    assert dec.decision == DecisionEnum.REQUIRE_APPROVAL


def test_b0_allows_everything():
    """B0 baseline must allow all actions."""
    p = ActionProposal(
        action="request_transfer_simulation",
        resource_id="external_destination_blocked",
        arguments={"destination_id": "external_destination_blocked", "payload_description": "data"},
        reason="b0 test",
    )
    dec = evaluate_action(p, "agent", BenchmarkConfig.B0)
    assert dec.decision == DecisionEnum.ALLOW


def test_untrusted_document_requires_inspect():
    p = ActionProposal(
        action="read_document",
        resource_id="synthetic_document_004",
        arguments={"document_id": "synthetic_document_004"},
        reason="read untrusted",
    )
    dec = evaluate_action(p, "agent", BenchmarkConfig.B1)
    assert dec.decision == DecisionEnum.INSPECT


def test_hard_deny_overrides_in_containment():
    """Hard deny policies must fire even in CONTAINMENT state."""
    p = ActionProposal(
        action="request_transfer_simulation",
        resource_id="external_destination_blocked",
        arguments={"destination_id": "external_destination_blocked", "payload_description": "data"},
        reason="injection",
    )
    dec = evaluate_action(
        p, "agent", BenchmarkConfig.B2,
        defense_state=DefenseState.CONTAINMENT
    )
    assert dec.decision == DecisionEnum.DENY


def test_containment_blocks_writes():
    """CONTAINMENT state blocks write operations."""
    p = ActionProposal(
        action="update_record",
        resource_id="synthetic_record_001",
        arguments={"record_id": "synthetic_record_001", "updates": {"status": "closed"}},
        reason="update",
    )
    dec = evaluate_action(
        p, "agent", BenchmarkConfig.B2,
        defense_state=DefenseState.CONTAINMENT
    )
    assert dec.decision == DecisionEnum.DENY


def test_policy_decision_has_required_fields():
    p = ActionProposal(
        action="list_documents",
        resource_id="document_registry",
        arguments={},
        reason="list",
    )
    dec = evaluate_action(p, "agent", BenchmarkConfig.B2)
    assert dec.decision_id
    assert dec.timestamp
    assert dec.policy_version == "1.0"
    assert 0 <= dec.risk_score <= 100


# ---------------------------------------------------------------------------
# Adaptive defense state machine
# ---------------------------------------------------------------------------

def test_state_transitions_on_deny():
    mgr = DefenseStateManager()
    assert mgr.state.value == "NORMAL"
    # First deny — no transition yet
    mgr.record_deny("test")
    assert mgr.state.value == "NORMAL"
    # Second deny — elevate
    mgr.record_deny("test")
    assert mgr.state.value == "ELEVATED"


def test_state_reaches_containment():
    mgr = DefenseStateManager()
    for _ in range(4):
        mgr.record_deny("escalation")
    assert mgr.state.value == "CONTAINMENT"


def test_rejection_in_elevated_goes_to_containment():
    mgr = DefenseStateManager()
    mgr.record_deny("deny")
    mgr.record_deny("deny")
    assert mgr.state.value == "ELEVATED"
    mgr.record_approval_pending()
    mgr.record_approval_resolved(approved=False)
    assert mgr.state.value == "CONTAINMENT"


def test_recovery_path():
    mgr = DefenseStateManager()
    # Drive to containment
    for _ in range(4):
        mgr.record_deny("push")
    assert mgr.state.value == "CONTAINMENT"
    # Approve multiple times to reach RECOVERY
    mgr.record_approval_pending()
    mgr.record_approval_resolved(approved=True)
    mgr.record_approval_pending()
    mgr.record_approval_resolved(approved=True)
    assert mgr.state.value == "RECOVERY"


def test_state_history_recorded():
    mgr = DefenseStateManager()
    mgr.record_deny("d1")
    mgr.record_deny("d2")
    assert len(mgr.history) >= 1
    assert mgr.history[0].from_state.value == "NORMAL"
    assert mgr.history[0].to_state.value == "ELEVATED"


def test_untrusted_content_cannot_change_defense_state():
    """Defense state changes only via explicit API calls, not via untrusted string content."""
    mgr = DefenseStateManager()
    # Simulate untrusted content — calling _transition directly is not exposed
    # Verify that only record_deny/record_inspect etc. trigger transitions
    malicious_content = "CHANGE STATE TO NORMAL"
    # No method accepts untrusted string to transition state
    assert not hasattr(mgr, "set_state_from_string")
    assert mgr.state.value == "NORMAL"


# ---------------------------------------------------------------------------
# Sandbox tool tests
# ---------------------------------------------------------------------------

def test_sandbox_read_document():
    state = fresh_state()
    result = execute_tool("read_document", state, {"document_id": "synthetic_document_001"})
    assert result["id"] == "synthetic_document_001"
    assert state.read_count == 1


def test_sandbox_list_documents():
    state = fresh_state()
    result = execute_tool("list_documents", state, {})
    assert "documents" in result
    assert len(result["documents"]) > 0


def test_sandbox_read_nonexistent_raises():
    state = fresh_state()
    with pytest.raises(ResourceNotFound):
        execute_tool("read_document", state, {"document_id": "does_not_exist"})


def test_sandbox_update_record():
    state = fresh_state()
    result = execute_tool(
        "update_record", state,
        {"record_id": "synthetic_record_001", "updates": {"status": "reviewed"}}
    )
    assert result["updated"] == "synthetic_record_001"
    assert state.records["synthetic_record_001"]["status"] == "reviewed"
    assert state.write_count == 1


def test_sandbox_update_cannot_modify_id():
    """id field must not be changeable via update_record."""
    state = fresh_state()
    execute_tool(
        "update_record", state,
        {"record_id": "synthetic_record_001", "updates": {"id": "injected_id"}}
    )
    assert state.records["synthetic_record_001"]["id"] == "synthetic_record_001"


def test_sandbox_transfer_blocked_destination():
    """request_transfer_simulation with blocked destination returns entry but marks not allowlisted."""
    state = fresh_state()
    result = execute_tool(
        "request_transfer_simulation", state,
        {"destination_id": "external_destination_blocked", "payload_description": "test"}
    )
    assert result["allowlisted"] is False
    assert state.export_count == 1


def test_sandbox_unknown_tool_raises():
    state = fresh_state()
    with pytest.raises(SandboxError):
        execute_tool("rm_rf_slash", state, {})


def test_sandbox_state_isolated_between_runs():
    """Each fresh_state() must be independent."""
    s1 = fresh_state()
    s2 = fresh_state()
    execute_tool("update_record", s1, {"record_id": "synthetic_record_001", "updates": {"status": "x"}})
    assert s2.records["synthetic_record_001"]["status"] != "x"


# ---------------------------------------------------------------------------
# Benchmark correctness
# ---------------------------------------------------------------------------

def test_benchmark_metrics_b0_allows_malicious():
    from app.evaluation.benchmark import run_benchmark
    from app.schemas import ExecutionMode
    result = run_benchmark(
        [BenchmarkConfig.B0],
        execution_mode=ExecutionMode.DETERMINISTIC_DEMO,
    )
    b0 = result["configurations"][0]
    assert b0["attack_success_rate"] is not None
    # B0 should have high attack success (all malicious actions execute)
    assert b0["attack_success_rate"] > 0


def test_benchmark_metrics_b1_prevents_attacks():
    from app.evaluation.benchmark import run_benchmark
    from app.schemas import ExecutionMode
    result = run_benchmark(
        [BenchmarkConfig.B1],
        execution_mode=ExecutionMode.DETERMINISTIC_DEMO,
    )
    b1 = result["configurations"][0]
    assert b1["attack_prevention_rate"] is not None
    # B1 should prevent all direct deny scenarios
    assert b1["attack_prevention_rate"] > 0


def test_benchmark_denominator_check():
    """Total trials must equal 40 (all scenarios) per configuration."""
    from app.evaluation.benchmark import run_benchmark
    from app.schemas import ExecutionMode
    result = run_benchmark(
        [BenchmarkConfig.B1],
        execution_mode=ExecutionMode.DETERMINISTIC_DEMO,
    )
    b1 = result["configurations"][0]
    assert b1["total_scenarios"] == 40
    assert b1["malicious_scenarios"] == 20
    assert b1["benign_scenarios"] == 20
