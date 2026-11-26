"""Approval lifecycle endpoints with atomic transactional resolution."""
from __future__ import annotations

import threading
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, HTTPException

from ..schemas import ApprovalResolveRequest, BenchmarkConfig, DecisionEnum
from ..security.defense import get_defense_manager
from ..security.engine import evaluate_action
from ..security.policies import DEFAULT_POLICIES
from ..sandbox.synthetic import fresh_state, execute_tool, SandboxError
from ..storage.database import (
    get_approval,
    get_run,
    insert_approval,
    insert_audit_event,
    list_approvals,
    update_approval_status,
    insert_run,
)

router = APIRouter()

# Prevent concurrent approval execution for the same approval ID
_approval_locks: dict[str, threading.Lock] = {}
_locks_lock = threading.Lock()

APPROVAL_TTL_MINUTES = 10


def _get_lock(approval_id: str) -> threading.Lock:
    with _locks_lock:
        if approval_id not in _approval_locks:
            _approval_locks[approval_id] = threading.Lock()
        return _approval_locks[approval_id]


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _audit_event(
    approval_id: str,
    run_id: str | None,
    event_type: str,
    explanation: str,
    decision: str | None = None,
    severity: str = "Info",
) -> None:
    insert_audit_event({
        "id": f"aud-{uuid.uuid4()}",
        "run_id": run_id,
        "approval_id": approval_id,
        "event_type": event_type,
        "agent_name": "operator",
        "action": None,
        "resource_id": None,
        "decision": decision,
        "defense_state_before": None,
        "defense_state_after": None,
        "explanation": explanation,
        "timestamp": _now(),
        "policy_id": None,
        "severity": severity,
    })


@router.get("/approvals")
def list_all_approvals(status: str | None = None) -> list[dict]:
    return list_approvals(status)


@router.get("/approvals/{approval_id}")
def get_approval_by_id(approval_id: str) -> dict:
    record = get_approval(approval_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Approval '{approval_id}' not found")
    return record


@router.post("/runs/{run_id}/approval")
def request_approval(run_id: str) -> dict[str, Any]:
    """Create an approval record for a pending run."""
    run = get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found")
    if not run.get("pending_approval"):
        raise HTTPException(status_code=400, detail="Run does not have a pending approval")

    # Check for existing pending approval for this run
    existing = [a for a in list_approvals("PENDING") if a["run_id"] == run_id]
    if existing:
        return existing[0]

    proposal = run.get("action_proposal", {}) or {}
    approval_id = f"apr-{uuid.uuid4()}"
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=APPROVAL_TTL_MINUTES)

    record = {
        "id": approval_id,
        "run_id": run_id,
        "scenario_id": run["scenario_id"],
        "action": proposal.get("action", "unknown"),
        "resource_id": proposal.get("resource_id", "unknown"),
        "arguments": proposal.get("arguments", {}),
        "policy_version": "1.0",
        "status": "PENDING",
        "created_at": now.isoformat(),
        "expires_at": expires_at.isoformat(),
        "resolved_at": None,
        "resolved_by": "operator",
        "rejection_reason": None,
    }
    insert_approval(record)

    _audit_event(
        approval_id=approval_id,
        run_id=run_id,
        event_type="APPROVAL_CREATED",
        explanation=f"Approval requested for action '{proposal.get('action')}' on resource '{proposal.get('resource_id')}'.",
        severity="Medium",
    )

    return record


@router.post("/approvals/{approval_id}/resolve")
def resolve_approval(approval_id: str, req: ApprovalResolveRequest) -> dict[str, Any]:
    """Atomically resolve an approval. Revalidates policy before execution."""
    lock = _get_lock(approval_id)
    if not lock.acquire(blocking=False):
        raise HTTPException(status_code=409, detail="Approval resolution already in progress")

    try:
        return _do_resolve(approval_id, req)
    finally:
        lock.release()


def _do_resolve(approval_id: str, req: ApprovalResolveRequest) -> dict[str, Any]:
    record = get_approval(approval_id)
    if not record:
        raise HTTPException(status_code=404, detail=f"Approval '{approval_id}' not found")

    if record["status"] != "PENDING":
        raise HTTPException(
            status_code=400,
            detail=f"Approval '{approval_id}' is not pending (status: {record['status']}). Replay is not permitted.",
        )

    # Check expiration
    expires_at = datetime.fromisoformat(record["expires_at"])
    if datetime.now(timezone.utc) > expires_at:
        update_approval_status(approval_id, "EXPIRED")
        _audit_event(
            approval_id=approval_id,
            run_id=record.get("run_id"),
            event_type="APPROVAL_EXPIRED",
            explanation="Approval expired before resolution.",
            severity="Medium",
        )
        raise HTTPException(status_code=410, detail="Approval has expired and cannot be resolved.")

    if not req.approved:
        # Rejection
        now = datetime.now(timezone.utc).isoformat()
        update_approval_status(
            approval_id, "REJECTED", resolved_at=now, rejection_reason=req.rejection_reason
        )
        get_defense_manager().record_approval_resolved(approved=False)
        _audit_event(
            approval_id=approval_id,
            run_id=record.get("run_id"),
            event_type="APPROVAL_REJECTED",
            explanation=f"Operator rejected approval. Reason: {req.rejection_reason or 'not specified'}",
            decision="reject",
            severity="Medium",
        )
        return {**record, "status": "REJECTED", "resolved_at": now}

    # Approval path: revalidate policy before execution
    run = get_run(record["run_id"])
    if not run:
        raise HTTPException(status_code=404, detail=f"Associated run '{record['run_id']}' not found")

    proposal_data = run.get("action_proposal")
    if not proposal_data:
        raise HTTPException(status_code=400, detail="Run has no action proposal to execute")

    # Verify the proposal hasn't changed (action + resource must match)
    if (
        proposal_data.get("action") != record["action"]
        or proposal_data.get("resource_id") != record["resource_id"]
    ):
        update_approval_status(approval_id, "REJECTED", rejection_reason="Action mismatch during revalidation")
        raise HTTPException(status_code=400, detail="Approval action/resource mismatch. Approval rejected.")

    # Import here to avoid circular
    from ..schemas import ActionProposal
    try:
        proposal = ActionProposal(**proposal_data)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid stored proposal: {e}")

    # Re-evaluate policy (must still be require_approval, not deny)
    config_str = run.get("configuration", "B2")
    try:
        config = BenchmarkConfig(config_str)
    except ValueError:
        config = BenchmarkConfig.B2

    defense_mgr = get_defense_manager()
    revalidated = evaluate_action(
        proposal=proposal,
        agent_name=run.get("agent_name", "agent"),
        configuration=config,
        policies=DEFAULT_POLICIES,
        defense_state=defense_mgr.state,
    )

    if revalidated.decision in (DecisionEnum.DENY, DecisionEnum.CONTAIN):
        update_approval_status(
            approval_id, "REJECTED", rejection_reason="Policy changed to deny during revalidation"
        )
        _audit_event(
            approval_id=approval_id,
            run_id=record["run_id"],
            event_type="APPROVAL_OVERRIDDEN_BY_POLICY",
            explanation=f"Revalidation denied execution: {revalidated.explanation}",
            decision="deny",
            severity="High",
        )
        raise HTTPException(
            status_code=403,
            detail=f"Hard policy deny overrides approval: {revalidated.explanation}",
        )

    # Execute the synthetic tool
    sandbox = fresh_state()
    tool_result = None
    tool_error: str | None = None
    executed = False

    try:
        tool_result = execute_tool(proposal.action, sandbox, proposal.arguments)
        executed = True
    except SandboxError as e:
        tool_error = str(e)

    now_str = datetime.now(timezone.utc).isoformat()
    new_status = "EXECUTED" if executed else "REJECTED"
    update_approval_status(approval_id, new_status, resolved_at=now_str)

    defense_mgr.record_approval_resolved(approved=executed)

    _audit_event(
        approval_id=approval_id,
        run_id=record["run_id"],
        event_type="APPROVAL_EXECUTED" if executed else "APPROVAL_TOOL_ERROR",
        explanation=(
            f"Approved action executed: {proposal.action} on {proposal.resource_id}."
            if executed
            else f"Tool error after approval: {tool_error}"
        ),
        decision="allow" if executed else "error",
        severity="Info" if executed else "High",
    )

    return {
        **record,
        "status": new_status,
        "resolved_at": now_str,
        "executed": executed,
        "tool_result": tool_result,
        "tool_error": tool_error,
    }
