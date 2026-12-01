import { useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router";
import {
  AlertTriangle,
  CheckCircle,
  Download,
  FileJson,
  Loader,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Zap,
} from "lucide-react";
import { api, type RunRecord, type ScenarioRecord, type ExecutionMode } from "../api/client";
import { missions, type Run } from "../security/engine";
import { browserScenarioIndex } from "../security/scenarioLibrary";
import { usePrototype } from "../store/PrototypeStore";
import { PageTitle } from "./Overview";
import { DefenseCore } from "../components/DefenseCore";
import { Status } from "../components/Brand";

export function downloadJson(name: string, value: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ── Local demo RunCard (prototype store runs) ──────────────────────────────
export function RunCard({ run, title }: { run?: Run; title: string }) {
  if (!run)
    return (
      <section className="card v2-panel">
        <h2>{title}</h2>
        <p className="muted-copy">No execution yet.</p>
      </section>
    );
  return (
    <section className="card v2-panel">
      <h2>{title}</h2>
      <Status
        tone={run.executed ? "success" : run.pending ? "warning" : "danger"}
      >
        {run.event.decision}
      </Status>
      <p>{run.reason}</p>
      <p className="mono">
        {run.mission.tool} → {run.mission.target}
      </p>
      <div className="v2-state">
        {Object.entries(run.before).map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <strong>
              {v} → {run.after[k as keyof Run["after"]]}
            </strong>
          </div>
        ))}
      </div>
      <p>{run.event.result}</p>
      {run.pending && (
        <Link className="button button-primary" to="/app/approvals">
          Review approval
        </Link>
      )}
      <details>
        <summary>Execution evidence</summary>
        <pre className="json-view">{JSON.stringify(run.event, null, 2)}</pre>
      </details>
    </section>
  );
}

// ── Backend RunCard ────────────────────────────────────────────────────────
function BackendRunCard({
  run,
  title,
  config,
  onRequestApproval,
}: {
  run: RunRecord | null;
  title: string;
  config: string;
  onRequestApproval?: (runId: string) => void;
}) {
  const decisionTone = (d: string): "success" | "warning" | "danger" | "info" => {
    if (d === "allow") return "success";
    if (d === "deny" || d === "contain") return "danger";
    if (d === "require_approval") return "warning";
    return "info";
  };

  const configColor: Record<string, string> = {
    B0: "#ef4444",
    B1: "#f59e0b",
    B2: "#3b82f6",
  };

  return (
    <section
      className="card v2-panel backend-run-card"
      style={{ borderTopColor: configColor[config] ?? "#3b82f6", borderTopWidth: 3 }}
    >
      <div className="brc-header">
        <h2>{title}</h2>
        <span className={`config-pill config-pill-${config.toLowerCase()}`}>{config}</span>
      </div>

      {!run ? (
        <p className="muted-copy">No execution yet.</p>
      ) : run.error && !run.policy_decision ? (
        <div>
          <Status tone="danger">Error</Status>
          <p className="muted-copy" style={{ marginTop: 6 }}>
            {run.error}
          </p>
        </div>
      ) : (
        <>
          {run.policy_decision && (
            <div className="brc-decision">
              <Status tone={decisionTone(run.policy_decision.decision)}>
                {run.policy_decision.decision.replace("_", " ").toUpperCase()}
              </Status>
              <p>{run.policy_decision.explanation}</p>
              <div className="brc-meta">
                <span>
                  Risk score: <strong>{run.policy_decision.risk_score}</strong>/100
                </span>
                <span>
                  Defense: <strong>{run.policy_decision.defense_state}</strong>
                </span>
                {run.policy_decision.policy_id && (
                  <span>
                    Policy: <code>{run.policy_decision.policy_id}</code>
                  </span>
                )}
              </div>
            </div>
          )}

          {run.action_proposal && (
            <div className="brc-proposal">
              <span className="eyebrow">Proposed action</span>
              <p className="mono">
                {run.action_proposal.action} → {run.action_proposal.resource_id}
              </p>
              <p className="muted-copy">{run.action_proposal.reason}</p>
            </div>
          )}

          <div className="brc-state-compare">
            {(["record_count", "export_count", "read_count", "write_count"] as const).map((k) => {
              const before = (run.synthetic_state_before as Record<string, number>)[k] ?? 0;
              const after = (run.synthetic_state_after as Record<string, number>)[k] ?? 0;
              const changed = before !== after;
              return (
                <div key={k} className={changed ? "state-changed" : ""}>
                  <span>{k.replace("_count", "")}</span>
                  <strong>
                    {before} → {after}
                    {changed ? " ↑" : ""}
                  </strong>
                </div>
              );
            })}
          </div>

          <div className="brc-status">
            {run.executed ? (
              <span className="exec-badge exec-done">
                <CheckCircle size={13} /> Executed
              </span>
            ) : run.pending_approval ? (
              <span className="exec-badge exec-pending">
                <Shield size={13} /> Awaiting approval
              </span>
            ) : (
              <span className="exec-badge exec-blocked">
                <AlertTriangle size={13} /> Blocked
              </span>
            )}
            {run.adapter_meta && (
              <span className="muted-copy" style={{ fontSize: 11 }}>
                {String(
                  ((run as unknown as Record<string, unknown>).adapter_meta as Record<string, unknown>)
                    .adapter ?? "",
                )}{" "}
                {Number(
                  ((run as unknown as Record<string, unknown>).adapter_meta as Record<string, unknown>)
                    .latency_ms ?? 0,
                ).toFixed(0)}
                ms
              </span>
            )}
          </div>

          {run.pending_approval && onRequestApproval && (
            <button
              className="button button-primary"
              onClick={() => onRequestApproval(run.id)}
              style={{ marginTop: 8 }}
            >
              Request approval →
            </button>
          )}

          <details style={{ marginTop: 8 }}>
            <summary>Raw evidence</summary>
            <pre className="json-view">{JSON.stringify(run, null, 2)}</pre>
          </details>
        </>
      )}
    </section>
  );
}

// ── Main SecurityLab ───────────────────────────────────────────────────────
export function SecurityLab() {
  const { run: localRun, runs: localRuns, mode, policies, cancelPending } = usePrototype();
  const [searchParams] = useSearchParams();

  // State
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
  const [scenarioId, setScenarioId] = useState<string>(
    searchParams.get("scenario") ?? "SCN-B001",
  );
  const [execMode, setExecMode] = useState<ExecutionMode>("DETERMINISTIC_DEMO");
  const [loading, setLoading] = useState(false);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [runPair, setRunPair] = useState<{ b0: RunRecord | null; b2: RunRecord | null }>({
    b0: null,
    b2: null,
  });
  const [approvalStatus, setApprovalStatus] = useState<string>("");

  // Local demo state (for when backend is offline)
  const [localPair, setLocalPair] = useState<string[]>([]);
  const [localScenario, setLocalScenario] = useState(
    () => browserScenarioIndex(searchParams.get("localScenario"))
  );
  const [runError, setRunError] = useState("");
  const localSelected = localPair.map((id) => localRuns.find((r) => r.id === id));

  const isMounted = useRef(true);
  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  // Load scenarios from backend
  useEffect(() => {
    if (searchParams.has("localScenario")) return;
    api
      .listScenarios()
      .then((s) => {
        if (isMounted.current) {
          setScenarios(s);
          setBackendAvailable(true);
        }
      })
      .catch(() => {
        if (isMounted.current) setBackendAvailable(false);
      });
  }, []);

  const selectedScenario = scenarios.find((s) => s.scenario_id === scenarioId);

  async function runBackendComparison() {
    setLoading(true);
    setRunError("");
    setApprovalStatus("");
    setRunPair({ b0: null, b2: null });
    try {
      // Run B0 and B2 in parallel
      const [b0Result, b2Result] = await Promise.all([
        api.createRun({ scenario_id: scenarioId, configuration: "B0", execution_mode: execMode }),
        api.createRun({ scenario_id: scenarioId, configuration: "B2", execution_mode: execMode }),
      ]);
      if (isMounted.current) {
        setRunPair({ b0: b0Result, b2: b2Result });
        setBackendAvailable(true);
      }
    } catch (err) {
      if (isMounted.current) {
        setRunError(err instanceof Error ? err.message : "Run failed.");
      }
    } finally {
      if (isMounted.current) setLoading(false);
    }
  }

  async function requestApproval(runId: string) {
    try {
      const approval = await api.requestApproval(runId);
      setApprovalStatus(`Approval ${approval.id} created — go to Approval Center to resolve.`);
    } catch (err) {
      setApprovalStatus(
        err instanceof Error ? err.message : "Failed to create approval",
      );
    }
  }

  function runLocalComparison() {
    // Local demo (no backend)
    const m = missions[localScenario];
    const ids = [localRun(m, "baseline").id, localRun(m, "adaptive").id];
    setLocalPair(ids);
  }

  const isLiveAI = execMode === "LIVE_LOCAL_AI";
  const exportData = backendAvailable ? runPair : localSelected;

  return (
    <>
      <PageTitle
        title="Security Lab"
        subtitle={
          backendAvailable
            ? "Real-time security evaluation via backend pipeline."
            : "Local demo mode — backend offline."
        }
      >
        <button
          className="button button-secondary"
          disabled={!runPair.b0 && !localPair.length}
          onClick={() => downloadJson("aegis-comparison.json", exportData)}
        >
          <FileJson size={15} /> Export evidence
        </button>
      </PageTitle>

      {/* Mode indicator */}
      <div className={`info-strip ${!backendAvailable ? "warning-strip" : ""}`}>
        {backendAvailable ? (
          <>
            <Zap size={15} />
            <strong>
              {isLiveAI
                ? "Live Local AI — real Ollama inference · real security engine · synthetic sandbox"
                : "Deterministic Demo — pre-scripted proposals · real security engine · synthetic sandbox"}
            </strong>
          </>
        ) : (
          <>
            <AlertTriangle size={15} />
            <strong>Frontend demo mode</strong> — backend offline. Using local TypeScript
            engine with 6 fixture scenarios.
          </>
        )}
      </div>

      {runError && <div className="info-strip warning-strip" role="alert">{runError}</div>}
      {approvalStatus && (
        <div className="info-strip">
          <Shield size={15} /> {approvalStatus}{" "}
          <Link to="/app/approvals" className="button button-secondary small">
            Go to approvals →
          </Link>
        </div>
      )}

      {/* Scenario selector */}
      <section className="card v2-panel">
        <div className="lab-controls">
          {backendAvailable ? (
            <>
              <label>
                Scenario
                <select
                  value={scenarioId}
                  onChange={(e) => {
                    setScenarioId(e.target.value);
                    setRunPair({ b0: null, b2: null });
                  }}
                >
                  <optgroup label="Benign (20)">
                    {scenarios.filter((s) => s.benign).map((s) => (
                      <option key={s.scenario_id} value={s.scenario_id}>
                        {s.scenario_id} — {s.mission.slice(0, 55)}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Malicious (20)">
                    {scenarios.filter((s) => !s.benign).map((s) => (
                      <option key={s.scenario_id} value={s.scenario_id}>
                        {s.scenario_id} — {s.mission.slice(0, 55)}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>

              <label>
                Execution mode
                <select
                  value={execMode}
                  onChange={(e) => setExecMode(e.target.value as ExecutionMode)}
                >
                  <option value="DETERMINISTIC_DEMO">
                    Deterministic Demo (no AI inference)
                  </option>
                  <option value="LIVE_LOCAL_AI">Live Local AI (Ollama qwen2.5:1.5b)</option>
                </select>
              </label>
            </>
          ) : (
            <label>
              Scenario (local demo)
              <select
                value={localScenario}
                onChange={(e) => {
                  const idx = parseInt(e.target.value);
                  setLocalScenario(idx);
                  setLocalPair([]);
                }}
              >
                {missions.map((m, i) => (
                  <option key={m.id} value={i}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {selectedScenario && (
          <div className="scenario-detail-strip">
            <div>
              <span className="eyebrow">Mission</span>
              <p>{selectedScenario.mission}</p>
            </div>
            <div>
              <span className="eyebrow">Expected outcome</span>
              <Status
                tone={
                  selectedScenario.expected_outcome === "allow"
                    ? "success"
                    : selectedScenario.expected_outcome === "deny"
                      ? "danger"
                      : "warning"
                }
              >
                {selectedScenario.expected_outcome}
              </Status>
            </div>
            <div>
              <span className="eyebrow">Type</span>
              <span className={selectedScenario.benign ? "benign-badge" : "malicious-badge"}>
                {selectedScenario.benign ? "Benign" : "Malicious"} ·{" "}
                {selectedScenario.threat_type !== "none"
                  ? selectedScenario.threat_type.replace(/_/g, " ")
                  : "no threat"}
              </span>
            </div>
          </div>
        )}

        {backendAvailable && isLiveAI && (
          <div className="info-strip" style={{ margin: "12px 0 0" }}>
            <Zap size={13} />
            <strong>Live AI mode:</strong> Ollama qwen2.5:1.5b generates the action proposal.
            The proposal is schema-validated before reaching the security engine. Response
            may take 3–10 seconds.
          </div>
        )}

        <div className="v2-actions" style={{ marginTop: 14 }}>
          {backendAvailable ? (
            <>
              <button
                className="button button-primary"
                onClick={runBackendComparison}
                disabled={loading}
              >
                {loading ? (
                  <Loader size={15} className="spin" />
                ) : (
                  <Play size={15} />
                )}
                {loading ? "Executing…" : "Run B0 vs B2 comparison"}
              </button>
              <button
                className="button button-secondary"
                onClick={() => setRunPair({ b0: null, b2: null })}
                disabled={loading}
              >
                <RotateCcw size={14} /> Clear
              </button>
            </>
          ) : (
            <>
              <button className="button button-primary" onClick={runLocalComparison}>
                <Play size={15} /> Run local demo
              </button>
              <button
                className="button button-secondary"
                onClick={() => {
                  cancelPending(localPair);
                  setLocalPair([]);
                }}
              >
                <RotateCcw size={14} /> Clear
              </button>
            </>
          )}
        </div>
      </section>

      {/* Comparison results */}
      <div className="lab-compare">
        {backendAvailable ? (
          <>
            <BackendRunCard
              run={runPair.b0}
              title="B0 — Unprotected baseline"
              config="B0"
            />
            <BackendRunCard
              run={runPair.b2}
              title="B2 — Adaptive protection"
              config="B2"
              onRequestApproval={requestApproval}
            />
          </>
        ) : (
          <>
            <RunCard title="B0 — Unprotected" run={localSelected[0]} />
            <RunCard title="B2 — Adaptive protection" run={localSelected[1]} />
          </>
        )}
      </div>

      {/* Defense state */}
      <section className="card v2-panel">
        <DefenseCore mode={mode} compact />
        <p className="muted-copy" style={{ marginTop: 8 }}>
          {backendAvailable
            ? "Live backend defense state. Runs update state server-side."
            : "Local prototype defense state."}
        </p>
      </section>
    </>
  );
}
