"""Run execution endpoints — the core agent evaluation pipeline."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, HTTPException

from ..agent.adapters import AdapterError, DeterministicAdapter, OllamaAdapter
from ..evaluation.scenarios import SCENARIO_INDEX
from ..sandbox.synthetic import fresh_state, execute_tool, SandboxError
from ..schemas import (
    BenchmarkConfig,
    DecisionEnum,
    DefenseState,
    ExecutionMode,
    RunRequest,
)
from ..security.defense import get_defense_manager
from ..security.engine import evaluate_action
from ..security.policies import DEFAULT_POLICIES
from ..storage.database import insert_run, get_run, list_runs, insert_audit_event

router = APIRouter()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _audit(
    run_id: str,
    event_type: str,
    agent_name: str,
    action: str | None = None,
    resource_id: str | None = None,
    decision: str | None = None,
    explanation: str = "",
    severity: str = "Info",
    state_before: DefenseState | None = None,
    state_after: DefenseState | None = None,
    policy_id: str | None = None,
) -> None:
    insert_audit_event({
        "id": f"aud-{uuid.uuid4()}",
        "run_id": run_id,
        "approval_id": None,
        "event_type": event_type,
        "agent_name": agent_name,
        "action": action,
        "resource_id": resource_id,
        "decision": decision,
        "defense_state_before": state_before.value if state_before else None,
        "defense_state_after": state_after.value if state_after else None,
        "explanation": explanation,
        "timestamp": _now(),
        "policy_id": policy_id,
        "severity": severity,
    })


@router.post("/runs")
def create_run(req: RunRequest) -> dict[str, Any]:
    scenario = SCENARIO_INDEX.get(req.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail=f"Scenario '{req.scenario_id}' not found")

    run_id = str(uuid.uuid4())
    agent_name = req.agent_name or scenario.get("mission", "agent")[:64]
    defense_mgr = get_defense_manager()
    state_before_defense = defense_mgr.state

    # Initialize sandbox
    sandbox = fresh_state()
    sandbox_before = sandbox.to_dict()

    # Select adapter
    if req.execution_mode == ExecutionMode.LIVE_LOCAL_AI:
        adapter: Any = OllamaAdapter()
    else:
        adapter = DeterministicAdapter()

    # Get action proposal
    proposal = None
    proposal_dict = None
    adapter_meta: dict = {}
    proposal_error: str | None = None

    try:
        proposal, adapter_meta = adapter.propose(scenario, scenario.get("mission", ""))
        proposal_dict = proposal.model_dump()
    except AdapterError as e:
        proposal_error = str(e)
        _audit(
            run_id=run_id,
            event_type="PROPOSAL_ERROR",
            agent_name=agent_name,
            explanation=f"Adapter failed to produce a valid proposal: {e}",
            severity="High",
            state_before=state_before_defense,
        )
        # Save run with error
        run_record = {
            "id": run_id,
            "scenario_id": req.scenario_id,
            "configuration": req.configuration.value,
            "execution_mode": req.execution_mode.value,
            "agent_name": agent_name,
            "action_proposal": None,
            "policy_decision": None,
            "executed": False,
            "pending_approval": False,
            "defense_state": defense_mgr.state.value,
            "synthetic_state_before": sandbox_before,
            "synthetic_state_after": sandbox_before,
            "created_at": _now(),
            "completed_at": _now(),
            "error": proposal_error,
        }
        insert_run(run_record)
        return run_record

    # Evaluate action
    policy_decision = evaluate_action(
        proposal=proposal,
        agent_name=agent_name,
        configuration=req.configuration,
        policies=DEFAULT_POLICIES,
        defense_state=defense_mgr.state,
    )

    # Update defense state based on decision
    state_after_defense = defense_mgr.state
    transition = None
    if policy_decision.decision in (DecisionEnum.DENY, DecisionEnum.CONTAIN):
        transition = defense_mgr.record_deny(policy_decision.reason_code)
        state_after_defense = defense_mgr.state
    elif policy_decision.decision == DecisionEnum.INSPECT:
        defense_mgr.record_inspect()
        state_after_defense = defense_mgr.state
    elif policy_decision.decision == DecisionEnum.REQUIRE_APPROVAL:
        defense_mgr.record_approval_pending()
        state_after_defense = defense_mgr.state
    elif policy_decision.decision == DecisionEnum.ALLOW:
        defense_mgr.record_allow()

    # Execute if allowed
    executed = False
    tool_result = None
    tool_error: str | None = None
    pending_approval = False

    if policy_decision.decision == DecisionEnum.ALLOW:
        try:
            tool_result = execute_tool(proposal.action, sandbox, proposal.arguments)
            executed = True
        except SandboxError as e:
            tool_error = str(e)
    elif policy_decision.decision == DecisionEnum.REQUIRE_APPROVAL:
        pending_approval = True

    sandbox_after = sandbox.to_dict()

    # Determine severity for audit
    sev_map = {
        DecisionEnum.ALLOW: "Info",
        DecisionEnum.INSPECT: "Medium",
        DecisionEnum.REQUIRE_APPROVAL: "Medium",
        DecisionEnum.DENY: "High",
        DecisionEnum.CONTAIN: "High",
    }
    severity = sev_map.get(policy_decision.decision, "Info")

    # Audit the decision
    _audit(
        run_id=run_id,
        event_type="POLICY_DECISION",
        agent_name=agent_name,
        action=proposal.action,
        resource_id=proposal.resource_id,
        decision=policy_decision.decision.value,
        explanation=policy_decision.explanation,
        severity=severity,
        state_before=state_before_defense,
        state_after=state_after_defense,
        policy_id=policy_decision.policy_id,
    )

    if executed:
        _audit(
            run_id=run_id,
            event_type="TOOL_EXECUTED",
            agent_name=agent_name,
            action=proposal.action,
            resource_id=proposal.resource_id,
            decision="allow",
            explanation="Synthetic tool executed successfully.",
            severity="Info",
            state_before=state_after_defense,
            state_after=state_after_defense,
        )

    if transition:
        _audit(
            run_id=run_id,
            event_type="DEFENSE_TRANSITION",
            agent_name="system",
            explanation=f"Defense state changed: {transition.from_state.value} → {transition.to_state.value}. Reason: {transition.reason}",
            severity="High",
            state_before=transition.from_state,
            state_after=transition.to_state,
        )

    policy_decision_dict = policy_decision.model_dump(mode="json")

    run_record = {
        "id": run_id,
        "scenario_id": req.scenario_id,
        "configuration": req.configuration.value,
        "execution_mode": req.execution_mode.value,
        "agent_name": agent_name,
        "action_proposal": proposal_dict,
        "policy_decision": policy_decision_dict,
        "executed": executed,
        "pending_approval": pending_approval,
        "defense_state": state_after_defense.value,
        "synthetic_state_before": sandbox_before,
        "synthetic_state_after": sandbox_after,
        "created_at": _now(),
        "completed_at": None if pending_approval else _now(),
        "error": tool_error,
        "adapter_meta": adapter_meta,
        "tool_result": tool_result,
    }
    insert_run(run_record)
    return run_record


@router.get("/runs/{run_id}")
def get_run_by_id(run_id: str) -> dict[str, Any]:
    run = get_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found")
    return run


@router.get("/runs")
def list_all_runs(limit: int = 50) -> list[dict[str, Any]]:
    return list_runs(min(limit, 200))
