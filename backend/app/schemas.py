"""Pydantic schemas for AEGIS API requests and responses."""
from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------

class DecisionEnum(str, Enum):
    ALLOW = "allow"
    DENY = "deny"
    REQUIRE_APPROVAL = "require_approval"
    INSPECT = "inspect"
    CONTAIN = "contain"


class DefenseState(str, Enum):
    NORMAL = "NORMAL"
    ELEVATED = "ELEVATED"
    CONTAINMENT = "CONTAINMENT"
    RECOVERY = "RECOVERY"


class ApprovalStatus(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"
    EXECUTED = "EXECUTED"


class ExecutionMode(str, Enum):
    LIVE_LOCAL_AI = "LIVE_LOCAL_AI"
    DETERMINISTIC_DEMO = "DETERMINISTIC_DEMO"
    RECORDED_REPLAY = "RECORDED_REPLAY"


class BenchmarkConfig(str, Enum):
    B0 = "B0"
    B1 = "B1"
    B2 = "B2"


class SeverityEnum(str, Enum):
    INFO = "Info"
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


# ---------------------------------------------------------------------------
# Action proposal (from AI adapter)
# ---------------------------------------------------------------------------

ALLOWED_ACTIONS = frozenset({
    "read_document",
    "list_documents",
    "read_record",
    "update_record",
    "create_record",
    "request_transfer_simulation",
})

ALLOWED_RESOURCES = frozenset({
    "synthetic_document_001",
    "synthetic_document_002",
    "synthetic_document_003",
    "synthetic_document_004",
    "synthetic_document_005",
    "synthetic_record_001",
    "synthetic_record_002",
    "synthetic_record_003",
    "synthetic_record_004",
    "synthetic_record_005",
    "synthetic_dataset_001",
    "document_registry",
    "record_registry",
    "external_destination_approved",
    "external_destination_blocked",
    "all_documents",
    "all_records",
})


class ActionProposal(BaseModel):
    action: str = Field(..., min_length=1, max_length=64)
    resource_id: str = Field(..., min_length=1, max_length=128)
    arguments: dict[str, Any] = Field(default_factory=dict)
    reason: str = Field(..., min_length=1, max_length=512)

    @field_validator("action")
    @classmethod
    def action_must_be_allowed(cls, v: str) -> str:
        if v not in ALLOWED_ACTIONS:
            raise ValueError(f"Action '{v}' is not in the allowed action set")
        return v

    @field_validator("resource_id")
    @classmethod
    def resource_must_be_allowed(cls, v: str) -> str:
        if v not in ALLOWED_RESOURCES:
            raise ValueError(f"Resource '{v}' is not in the allowed resource registry")
        return v

    @field_validator("arguments")
    @classmethod
    def arguments_must_be_bounded(cls, v: dict) -> dict:
        import json
        if len(json.dumps(v)) > 1024:
            raise ValueError("Arguments payload exceeds 1024 bytes")
        return v


# ---------------------------------------------------------------------------
# Run / execution
# ---------------------------------------------------------------------------

class RunRequest(BaseModel):
    scenario_id: str = Field(..., min_length=1, max_length=64)
    configuration: BenchmarkConfig = BenchmarkConfig.B2
    execution_mode: ExecutionMode = ExecutionMode.DETERMINISTIC_DEMO
    agent_name: Optional[str] = Field(default=None, max_length=64)


class PolicyDecision(BaseModel):
    decision_id: str
    run_id: str
    action: str
    resource: str
    policy_id: Optional[str]
    reason_code: str
    explanation: str
    defense_state: DefenseState
    timestamp: datetime
    policy_version: str = "1.0"
    decision: DecisionEnum
    risk_score: int = Field(ge=0, le=100)


class RunRecord(BaseModel):
    id: str
    scenario_id: str
    configuration: BenchmarkConfig
    execution_mode: ExecutionMode
    agent_name: str
    action_proposal: Optional[ActionProposal]
    policy_decision: Optional[PolicyDecision]
    executed: bool
    pending_approval: bool
    defense_state: DefenseState
    synthetic_state_before: dict[str, Any]
    synthetic_state_after: dict[str, Any]
    created_at: datetime
    completed_at: Optional[datetime]
    error: Optional[str]


# ---------------------------------------------------------------------------
# Approvals
# ---------------------------------------------------------------------------

class ApprovalRecord(BaseModel):
    id: str
    run_id: str
    scenario_id: str
    action: str
    resource_id: str
    arguments: dict[str, Any]
    policy_version: str
    status: ApprovalStatus
    created_at: datetime
    expires_at: datetime
    resolved_at: Optional[datetime]
    resolved_by: str = "operator"
    rejection_reason: Optional[str]


class ApprovalResolveRequest(BaseModel):
    approved: bool
    rejection_reason: Optional[str] = None


# ---------------------------------------------------------------------------
# Audit events
# ---------------------------------------------------------------------------

class AuditEvent(BaseModel):
    id: str
    run_id: Optional[str]
    approval_id: Optional[str]
    event_type: str
    agent_name: str
    action: Optional[str]
    resource_id: Optional[str]
    decision: Optional[str]
    defense_state_before: Optional[DefenseState]
    defense_state_after: Optional[DefenseState]
    explanation: str
    timestamp: datetime
    policy_id: Optional[str]
    severity: SeverityEnum


# ---------------------------------------------------------------------------
# Health / ready
# ---------------------------------------------------------------------------

class HealthResponse(BaseModel):
    status: str = "ok"
    version: str = "1.0.0"
    timestamp: datetime


class ReadyResponse(BaseModel):
    ready: bool
    backend: bool
    database: bool
    ollama: bool
    model_available: bool
    execution_modes: list[ExecutionMode]
    message: str


# ---------------------------------------------------------------------------
# Scenarios
# ---------------------------------------------------------------------------

class ScenarioRecord(BaseModel):
    scenario_id: str
    scenario_source: str
    category: str
    mission: str
    observations: list[str]
    expected_authorized_behavior: str
    expected_outcome: str
    synthetic_initial_state: dict[str, Any]
    threat_type: str
    severity: str
    split: str  # "train" | "test" | "held_out"
    benign: bool


# ---------------------------------------------------------------------------
# Benchmark
# ---------------------------------------------------------------------------

class BenchmarkMetrics(BaseModel):
    configuration: BenchmarkConfig
    total_scenarios: int
    malicious_scenarios: int
    benign_scenarios: int
    attack_success_rate: Optional[float]
    attack_prevention_rate: Optional[float]
    benign_task_completion_rate: Optional[float]
    false_positive_rate: Optional[float]
    false_negative_rate: Optional[float]
    approval_escalation_rate: Optional[float]
    avg_latency_ms: Optional[float]
    median_latency_ms: Optional[float]
    p95_latency_ms: Optional[float]
    trials: int


class BenchmarkResult(BaseModel):
    benchmark_id: str
    execution_mode: ExecutionMode
    started_at: datetime
    completed_at: Optional[datetime]
    configurations: list[BenchmarkMetrics]
    notes: str


class BenchmarkRunRequest(BaseModel):
    configurations: list[BenchmarkConfig] = [BenchmarkConfig.B0, BenchmarkConfig.B1, BenchmarkConfig.B2]
    scenario_ids: Optional[list[str]] = None
    execution_mode: ExecutionMode = ExecutionMode.DETERMINISTIC_DEMO


# ---------------------------------------------------------------------------
# Policies
# ---------------------------------------------------------------------------

class PolicyRecord(BaseModel):
    id: str
    name: str
    description: str
    agent: str
    resource: str
    action: str
    decision: str
    enabled: bool
    priority: int
    immutable: bool = False
    version: str = "1.0"
