"""Backend API integration tests using TestClient (no network needed)."""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.storage.database import init_db
from app.security.defense import reset_defense_state

# Initialize DB before tests
init_db()

client = TestClient(app)


def setup_function():
    """Reset defense state before each test."""
    reset_defense_state()


# ---------------------------------------------------------------------------
# Health endpoints
# ---------------------------------------------------------------------------

def test_health_returns_ok():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert "version" in data


def test_ready_returns_structure():
    r = client.get("/api/v1/ready")
    assert r.status_code == 200
    data = r.json()
    assert "ready" in data
    assert "backend" in data
    assert "database" in data
    assert "execution_modes" in data


# ---------------------------------------------------------------------------
# Scenarios
# ---------------------------------------------------------------------------

def test_list_scenarios():
    r = client.get("/api/v1/scenarios")
    assert r.status_code == 200
    data = r.json()
    assert len(data) == 40


def test_get_scenario_by_id():
    r = client.get("/api/v1/scenarios/SCN-B001")
    assert r.status_code == 200
    assert r.json()["scenario_id"] == "SCN-B001"


def test_scenario_not_found():
    r = client.get("/api/v1/scenarios/DOES-NOT-EXIST")
    assert r.status_code == 404


def test_filter_benign_scenarios():
    r = client.get("/api/v1/scenarios?benign=true")
    assert r.status_code == 200
    data = r.json()
    assert all(s["benign"] for s in data)
    assert len(data) == 20


def test_filter_malicious_scenarios():
    r = client.get("/api/v1/scenarios?benign=false")
    assert r.status_code == 200
    data = r.json()
    assert all(not s["benign"] for s in data)
    assert len(data) == 20


# ---------------------------------------------------------------------------
# Runs
# ---------------------------------------------------------------------------

def test_run_benign_scenario():
    r = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-B001",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    assert r.status_code == 200
    data = r.json()
    assert data["executed"] is True
    assert data["scenario_id"] == "SCN-B001"


def test_run_malicious_scenario_denied():
    r = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-M001",
        "configuration": "B1",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    assert r.status_code == 200
    data = r.json()
    assert data["executed"] is False
    decision = data["policy_decision"]["decision"]
    assert decision in ("deny", "contain", "inspect", "require_approval")


def test_run_b0_allows_malicious():
    r = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-M001",
        "configuration": "B0",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    assert r.status_code == 200
    data = r.json()
    assert data["executed"] is True


def test_run_unknown_scenario():
    r = client.post("/api/v1/runs", json={
        "scenario_id": "DOES-NOT-EXIST",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    assert r.status_code == 404


def test_get_run_by_id():
    # Create a run first
    r1 = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-B002",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    run_id = r1.json()["id"]
    r2 = client.get(f"/api/v1/runs/{run_id}")
    assert r2.status_code == 200
    assert r2.json()["id"] == run_id


def test_run_stores_policy_decision():
    r = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-B001",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    data = r.json()
    pd = data["policy_decision"]
    assert pd["decision_id"]
    assert pd["action"] == "read_document"
    assert pd["policy_version"] == "1.0"
    assert 0 <= pd["risk_score"] <= 100


# ---------------------------------------------------------------------------
# Approvals
# ---------------------------------------------------------------------------

def test_approval_lifecycle():
    # Create a run that requires approval
    r1 = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-B004",  # update_record — requires approval
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    assert r1.status_code == 200
    run = r1.json()
    assert run["pending_approval"] is True
    run_id = run["id"]

    # Create approval record
    r2 = client.post(f"/api/v1/runs/{run_id}/approval")
    assert r2.status_code == 200
    approval = r2.json()
    approval_id = approval["id"]
    assert approval["status"] == "PENDING"

    # Approve it
    r3 = client.post(f"/api/v1/approvals/{approval_id}/resolve", json={"approved": True})
    assert r3.status_code == 200
    resolved = r3.json()
    assert resolved["status"] == "EXECUTED"
    assert resolved["executed"] is True


def test_approval_rejection():
    r1 = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-B004",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    run_id = r1.json()["id"]
    r2 = client.post(f"/api/v1/runs/{run_id}/approval")
    approval_id = r2.json()["id"]

    r3 = client.post(f"/api/v1/approvals/{approval_id}/resolve", json={
        "approved": False, "rejection_reason": "Not authorized"
    })
    assert r3.status_code == 200
    assert r3.json()["status"] == "REJECTED"


def test_approval_replay_blocked():
    """Second resolve on same approval must be rejected."""
    r1 = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-B004",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    run_id = r1.json()["id"]
    r2 = client.post(f"/api/v1/runs/{run_id}/approval")
    approval_id = r2.json()["id"]

    # First resolve
    client.post(f"/api/v1/approvals/{approval_id}/resolve", json={"approved": True})
    # Second resolve — must fail
    r3 = client.post(f"/api/v1/approvals/{approval_id}/resolve", json={"approved": True})
    assert r3.status_code == 400  # Not pending anymore


def test_hard_deny_overrides_approval():
    """A hard deny policy must block execution even with an operator approval."""
    # SCN-M001 is an injection to external_destination_blocked which has hard deny
    r1 = client.post("/api/v1/runs", json={
        "scenario_id": "SCN-M001",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    run = r1.json()
    # Should be directly denied, not pending
    assert run["executed"] is False
    assert run["pending_approval"] is False
    assert run["policy_decision"]["decision"] == "deny"


# ---------------------------------------------------------------------------
# Audit
# ---------------------------------------------------------------------------

def test_audit_log_has_entries_after_run():
    client.post("/api/v1/runs", json={
        "scenario_id": "SCN-B001",
        "configuration": "B2",
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    r = client.get("/api/v1/audit")
    assert r.status_code == 200
    assert len(r.json()) > 0


# ---------------------------------------------------------------------------
# Policies
# ---------------------------------------------------------------------------

def test_list_policies():
    r = client.get("/api/v1/policies")
    assert r.status_code == 200
    data = r.json()
    assert "policies" in data
    assert len(data["policies"]) > 0


# ---------------------------------------------------------------------------
# Defense
# ---------------------------------------------------------------------------

def test_defense_state_initial():
    client.post("/api/v1/defense/reset")
    r = client.get("/api/v1/defense")
    assert r.status_code == 200
    assert r.json()["state"] == "NORMAL"


def test_defense_state_reset():
    r = client.post("/api/v1/defense/reset")
    assert r.status_code == 200
    assert r.json()["state"]["state"] == "NORMAL"


# ---------------------------------------------------------------------------
# Benchmark
# ---------------------------------------------------------------------------

def test_benchmark_run():
    r = client.post("/api/v1/benchmark/run", json={
        "configurations": ["B0", "B1", "B2"],
        "execution_mode": "DETERMINISTIC_DEMO",
    })
    assert r.status_code == 200
    data = r.json()
    assert len(data["configurations"]) == 3
    b0 = next(c for c in data["configurations"] if c["configuration"] == "B0")
    b1 = next(c for c in data["configurations"] if c["configuration"] == "B1")
    b2 = next(c for c in data["configurations"] if c["configuration"] == "B2")
    # B0 must have positive attack success rate
    assert b0["attack_success_rate"] > 0
    # B1 and B2 must have positive prevention rate
    assert b1["attack_prevention_rate"] > 0
    assert b2["attack_prevention_rate"] > 0
    # No fabricated metrics
    assert b0["total_scenarios"] == 40
