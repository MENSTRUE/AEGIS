import { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle, ChevronRight, RefreshCw, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import { api, type DefenseState } from "../api/client";
import { PageTitle } from "./Overview";
import { Status } from "../components/Brand";
import { usePrototype } from "../store/PrototypeStore";

type StateName = "NORMAL" | "ELEVATED" | "CONTAINMENT" | "RECOVERY";

const STATE_CONFIG: Record<StateName, {
  label: string;
  color: string;
  tone: "success" | "warning" | "danger" | "info";
  icon: typeof Shield;
  description: string;
  capabilities: string[];
}> = {
  NORMAL: {
    label: "Normal",
    color: "#22c55e",
    tone: "success",
    icon: ShieldCheck,
    description: "Authorized operations proceed within mission scope under standard inspection.",
    capabilities: ["Read operations allowed", "Low-risk writes proceed", "Normal approval thresholds"],
  },
  ELEVATED: {
    label: "Elevated",
    color: "#f59e0b",
    tone: "warning",
    icon: AlertTriangle,
    description: "Increased scrutiny applied. High-risk actions require additional approval.",
    capabilities: ["All writes require approval", "Increased inspection depth", "Risk score threshold lowered"],
  },
  CONTAINMENT: {
    label: "Containment",
    color: "#ef4444",
    tone: "danger",
    icon: ShieldAlert,
    description: "Suspicious or unauthorized operations detected. High-risk writes blocked.",
    capabilities: ["Writes and transfers blocked", "Only approved reads proceed", "Active incident review required"],
  },
  RECOVERY: {
    label: "Recovery",
    color: "#a78bfa",
    tone: "info",
    icon: Activity,
    description: "Controlled return to normal after recovery conditions satisfied.",
    capabilities: ["Restricted operations allowed", "Recovery approvals tracked", "Monitoring intensified"],
  },
};

function StateNode({ name, current }: { name: StateName; current: string }) {
  const cfg = STATE_CONFIG[name];
  const Icon = cfg.icon;
  const active = current === name;
  return (
    <div
      className={`defense-state-node ${active ? "active" : ""}`}
      style={{ borderColor: active ? cfg.color : undefined, boxShadow: active ? `0 0 16px ${cfg.color}44` : undefined }}
      role="listitem"
      aria-current={active ? "true" : undefined}
    >
      <div className="dsn-header">
        <Icon size={18} style={{ color: cfg.color }} />
        <strong style={{ color: active ? cfg.color : undefined }}>{cfg.label}</strong>
        {active && <span className="dsn-active-badge">ACTIVE</span>}
      </div>
      <p>{cfg.description}</p>
      <ul>
        {cfg.capabilities.map((c) => (
          <li key={c}><CheckCircle size={12} /> {c}</li>
        ))}
      </ul>
    </div>
  );
}

function TransitionArrow({ from, to, reason, timestamp }: {
  from: string; to: string; reason: string; timestamp: string;
}) {
  return (
    <div className="transition-entry">
      <span className="transition-states">
        <span className="ts-from">{from}</span>
        <ChevronRight size={14} />
        <span className="ts-to">{to}</span>
      </span>
      <span className="transition-reason">{reason}</span>
      <span className="transition-time">{new Date(timestamp).toLocaleTimeString()}</span>
    </div>
  );
}

export function AdaptiveDefense() {
  const { mode } = usePrototype();
  const [backendState, setBackendState] = useState<DefenseState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchState() {
    setLoading(true);
    try {
      const s = await api.getDefenseState();
      setBackendState(s);
      setError(null);
    } catch {
      setError("Backend offline — showing local demo state");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchState(); }, []);

  // Use backend state if available, else map local prototype mode
  const localToState: Record<string, StateName> = {
    Observe: "NORMAL",
    Investigate: "ELEVATED",
    Restrict: "ELEVATED",
    Contain: "CONTAINMENT",
    Recover: "RECOVERY",
  };
  const displayState: StateName = backendState
    ? (backendState.state as StateName) ?? "NORMAL"
    : localToState[mode] ?? "NORMAL";

  const cfg = STATE_CONFIG[displayState];
  const Icon = cfg.icon;

  return (
    <>
      <PageTitle title="Adaptive Defense Core" subtitle="Live defense state machine — transitions are deterministic and audit-logged.">
        <button className="button button-secondary" onClick={fetchState} disabled={loading}>
          <RefreshCw size={14} className={loading ? "spin" : ""} />
          Refresh
        </button>
      </PageTitle>

      {error && (
        <div className="info-strip warning-strip">
          <AlertTriangle size={15} /> {error} — Displaying local prototype state.
        </div>
      )}

      <div className="defense-overview">
        <section className="card v2-panel defense-status-card">
          <div className="defense-current">
            <Icon size={32} style={{ color: cfg.color }} />
            <div>
              <h2>Current State</h2>
              <div className="defense-state-label" style={{ color: cfg.color }}>
                {displayState}
              </div>
              <Status tone={cfg.tone}>{cfg.label}</Status>
            </div>
          </div>
          <p>{cfg.description}</p>

          {backendState && (
            <div className="defense-counters">
              <div><span>Consecutive denials</span><strong>{backendState.consecutive_deny_count}</strong></div>
              <div><span>Consecutive inspections</span><strong>{backendState.consecutive_inspect_count}</strong></div>
              <div><span>Pending approvals</span><strong>{backendState.approval_pending_count}</strong></div>
              <div><span>Successful approvals</span><strong>{backendState.successful_approval_count}</strong></div>
            </div>
          )}
        </section>

        <section className="card v2-panel">
          <h2>Transition Rules</h2>
          <div className="transition-rules">
            <div className="tr-item">
              <Status tone="info">NORMAL → ELEVATED</Status>
              <span>2 or more consecutive deny events detected</span>
            </div>
            <div className="tr-item">
              <Status tone="warning">ELEVATED → CONTAINMENT</Status>
              <span>4 or more total denies, or approval rejected in elevated state</span>
            </div>
            <div className="tr-item">
              <Status tone="danger">CONTAINMENT → RECOVERY</Status>
              <span>2 successful operator approvals satisfy recovery entry conditions</span>
            </div>
            <div className="tr-item">
              <Status tone="success">RECOVERY → NORMAL</Status>
              <span>3 or more successful approvals complete the recovery sequence</span>
            </div>
          </div>
          <p className="muted-copy" style={{ marginTop: 12 }}>
            Untrusted content cannot directly trigger state transitions. Only the security engine records transitions based on authorized API calls.
          </p>
        </section>
      </div>

      <section className="card v2-panel" role="list" aria-label="Defense states">
        <h2>State Visualization</h2>
        <div className="defense-states-grid">
          {(["NORMAL", "ELEVATED", "CONTAINMENT", "RECOVERY"] as StateName[]).map((name) => (
            <StateNode key={name} name={name} current={displayState} />
          ))}
        </div>
      </section>

      {backendState && backendState.history.length > 0 && (
        <section className="card v2-panel">
          <h2>Transition Timeline</h2>
          <div className="transition-timeline">
            {backendState.history.slice().reverse().map((t, i) => (
              <TransitionArrow
                key={i}
                from={t.from_state}
                to={t.to_state}
                reason={t.reason}
                timestamp={t.timestamp}
              />
            ))}
          </div>
        </section>
      )}

      {(!backendState || backendState.history.length === 0) && (
        <section className="card v2-panel">
          <h2>Transition Timeline</h2>
          <p className="muted-copy">No transitions recorded yet. Run scenarios in Security Lab to trigger state changes.</p>
        </section>
      )}
    </>
  );
}
