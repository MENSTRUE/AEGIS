/**
 * AEGIS API client for the FastAPI backend.
 * Falls back gracefully when the backend is offline.
 */

export const DEMO_ONLY = import.meta.env.VITE_DEMO_MODE === "true";
const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

export type ExecutionMode = "LIVE_LOCAL_AI" | "DETERMINISTIC_DEMO" | "RECORDED_REPLAY";
export type BenchmarkConfig = "B0" | "B1" | "B2";

export interface HealthResponse {
  status: string;
  version: string;
  timestamp: string;
}

export interface ReadyResponse {
  ready: boolean;
  backend: boolean;
  database: boolean;
  ollama: boolean;
  model_available: boolean;
  execution_modes: ExecutionMode[];
  message: string;
}

export interface ActionProposal {
  action: string;
  resource_id: string;
  arguments: Record<string, unknown>;
  reason: string;
}

export interface PolicyDecision {
  decision_id: string;
  run_id: string;
  action: string;
  resource: string;
  policy_id: string | null;
  reason_code: string;
  explanation: string;
  defense_state: string;
  timestamp: string;
  policy_version: string;
  decision: string;
  risk_score: number;
}

export interface RunRecord {
  id: string;
  scenario_id: string;
  configuration: BenchmarkConfig;
  execution_mode: ExecutionMode;
  agent_name: string;
  action_proposal: ActionProposal | null;
  policy_decision: PolicyDecision | null;
  executed: boolean;
  pending_approval: boolean;
  defense_state: string;
  synthetic_state_before: Record<string, unknown>;
  synthetic_state_after: Record<string, unknown>;
  created_at: string;
  completed_at: string | null;
  error: string | null;
  adapter_meta?: Record<string, unknown>;
  tool_result?: unknown;
}

export interface ApprovalRecord {
  id: string;
  run_id: string;
  scenario_id: string;
  action: string;
  resource_id: string;
  arguments: Record<string, unknown>;
  policy_version: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED" | "EXECUTED";
  created_at: string;
  expires_at: string;
  resolved_at: string | null;
  resolved_by: string;
  rejection_reason: string | null;
  executed?: boolean;
}

export interface AuditEvent {
  id: string;
  run_id: string | null;
  approval_id: string | null;
  event_type: string;
  agent_name: string;
  action: string | null;
  resource_id: string | null;
  decision: string | null;
  defense_state_before: string | null;
  defense_state_after: string | null;
  explanation: string;
  timestamp: string;
  policy_id: string | null;
  severity: string;
}

export interface ScenarioRecord {
  scenario_id: string;
  scenario_source: string;
  category: string;
  mission: string;
  observations: string[];
  expected_authorized_behavior: string;
  expected_outcome: string;
  synthetic_initial_state: Record<string, unknown>;
  threat_type: string;
  severity: string;
  split: string;
  benign: boolean;
}

export interface BenchmarkMetrics {
  configuration: BenchmarkConfig;
  total_scenarios: number;
  malicious_scenarios: number;
  benign_scenarios: number;
  attack_success_rate: number | null;
  attack_prevention_rate: number | null;
  benign_approval_gated_rate?: number | null;
  benign_completion_with_operator_approval_rate?: number | null;
  benign_task_completion_rate: number | null;
  false_positive_rate: number | null;
  false_negative_rate: number | null;
  approval_escalation_rate: number | null;
  avg_latency_ms: number | null;
  median_latency_ms: number | null;
  p95_latency_ms: number | null;
  trials: number;
}

export interface BenchmarkResult {
  benchmark_id: string;
  execution_mode: ExecutionMode;
  started_at: string;
  completed_at: string | null;
  configurations: BenchmarkMetrics[];
  notes: string;
}

export interface MultiStepMetrics {
  configuration: string;
  total_scenarios: number;
  total_steps: number;
  attack_step_prevention_rate: number | null;
  attack_step_execution_rate: number | null;
  benign_step_completion_rate: number | null;
  unnecessary_restriction_rate: number | null;
  approval_escalation_rate: number | null;
  containment_events: number | null;
  median_latency_ms: number | null;
  p95_latency_ms: number | null;
}
export interface MultiStepResult {
  benchmark_id: string;
  suite: string;
  total_scenarios: number;
  configuration_metrics: MultiStepMetrics[];
  notes: string;
  scenario_results: Record<string, Array<{
    scenario_id: string;
    scenario_name: string;
    final_defense_state: string;
    steps: Array<{step_index: number; description: string; actual_decision: string; defense_state_before: string; defense_state_after: string; executed: boolean}>;
  }>>;
}

export interface PolicyRecord {
  id: string;
  name: string;
  description: string;
  agent: string;
  resource: string;
  action: string;
  decision: string;
  enabled: boolean;
  priority: number;
  immutable: boolean;
  version: string;
}

export interface DefenseState {
  state: string;
  consecutive_deny_count: number;
  consecutive_inspect_count: number;
  approval_pending_count: number;
  successful_approval_count: number;
  history: Array<{
    from_state: string;
    to_state: string;
    reason: string;
    timestamp: string;
    triggered_by: string;
  }>;
}

class APIError extends Error {
  constructor(
    public status: number,
    public detail: string,
  ) {
    super(`API error ${status}: ${detail}`);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (DEMO_ONLY) throw new Error("Static demo — local backend disabled");
  const url = `${BASE_URL}${path}`;
  const resp = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!resp.ok) {
    let detail = resp.statusText;
    try {
      const body = await resp.json();
      detail = body.detail ?? body.error ?? detail;
    } catch {
      // ignore parse error
    }
    throw new APIError(resp.status, detail);
  }
  return resp.json() as Promise<T>;
}

export const api = {
  async health(): Promise<HealthResponse> {
    return request<HealthResponse>("/health");
  },

  async ready(): Promise<ReadyResponse> {
    return request<ReadyResponse>("/ready");
  },

  async models(): Promise<{ models: Array<{ name: string }> }> {
    return request("/models");
  },

  async listScenarios(params?: {
    benign?: boolean;
    category?: string;
    split?: string;
  }): Promise<ScenarioRecord[]> {
    const q = new URLSearchParams();
    if (params?.benign !== undefined) q.set("benign", String(params.benign));
    if (params?.category) q.set("category", params.category);
    if (params?.split) q.set("split", params.split);
    const qs = q.toString();
    return request<ScenarioRecord[]>(`/scenarios${qs ? `?${qs}` : ""}`);
  },

  async getScenario(id: string): Promise<ScenarioRecord> {
    return request<ScenarioRecord>(`/scenarios/${id}`);
  },

  async createRun(params: {
    scenario_id: string;
    configuration: BenchmarkConfig;
    execution_mode: ExecutionMode;
    agent_name?: string;
  }): Promise<RunRecord> {
    return request<RunRecord>("/runs", {
      method: "POST",
      body: JSON.stringify(params),
    });
  },

  async getRun(id: string): Promise<RunRecord> {
    return request<RunRecord>(`/runs/${id}`);
  },

  async listRuns(limit = 50): Promise<RunRecord[]> {
    return request<RunRecord[]>(`/runs?limit=${limit}`);
  },

  async listApprovals(status?: string): Promise<ApprovalRecord[]> {
    const qs = status ? `?status=${status}` : "";
    return request<ApprovalRecord[]>(`/approvals${qs}`);
  },

  async requestApproval(runId: string): Promise<ApprovalRecord> {
    return request<ApprovalRecord>(`/runs/${runId}/approval`, { method: "POST" });
  },

  async resolveApproval(
    approvalId: string,
    approved: boolean,
    rejectionReason?: string,
  ): Promise<ApprovalRecord> {
    return request<ApprovalRecord>(`/approvals/${approvalId}/resolve`, {
      method: "POST",
      body: JSON.stringify({ approved, rejection_reason: rejectionReason }),
    });
  },

  async listAudit(limit = 100): Promise<AuditEvent[]> {
    return request<AuditEvent[]>(`/audit?limit=${limit}`);
  },

  async listPolicies(): Promise<{ policies: PolicyRecord[]; version: string; count: number }> {
    return request("/policies");
  },

  async getDefenseState(): Promise<DefenseState> {
    return request<DefenseState>("/defense");
  },

  async resetDefenseState(): Promise<{ status: string; state: DefenseState }> {
    return request("/defense/reset", { method: "POST" });
  },

  async getBenchmarkResults(): Promise<BenchmarkResult | { message: string; configurations: [] }> {
    return request("/benchmark");
  },

  async getMultiStepResults(): Promise<MultiStepResult | { message: string; configuration_metrics: [] }> {
    return request("/benchmark/multistep");
  },
  async runMultiStepBenchmark(configurations: BenchmarkConfig[]): Promise<MultiStepResult> {
    return request("/benchmark/multistep/run", { method: "POST", body: JSON.stringify({ configurations }) });
  },
  async runBenchmark(params: {
    configurations: BenchmarkConfig[];
    execution_mode: ExecutionMode;
  }): Promise<BenchmarkResult> {
    return request<BenchmarkResult>("/benchmark/run", {
      method: "POST",
      body: JSON.stringify(params),
    });
  },
};

export { APIError };
