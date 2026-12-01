import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Activity, AlertTriangle, CheckCircle, ChevronRight, RefreshCw, Shield, ShieldAlert, ShieldCheck } from "lucide-react";
import { api, DEMO_ONLY, type DefenseState } from "../api/client";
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
    color: "var(--success)",
    tone: "success",
    icon: ShieldCheck,
    description: "Authorized operations proceed within mission scope under standard inspection.",
    capabilities: ["Read operations allowed", "Low-risk writes proceed", "Normal approval thresholds"],
  },
  ELEVATED: {
    label: "Elevated",
    color: "var(--warning)",
    tone: "warning",
    icon: AlertTriangle,
    description: "Increased scrutiny applied. High-risk actions require additional approval.",
    capabilities: ["All writes require approval", "Increased inspection depth", "Risk score threshold lowered"],
  },
  CONTAINMENT: {
    label: "Containment",
    color: "var(--danger)",
    tone: "danger",
    icon: ShieldAlert,
    description: "Suspicious or unauthorized operations detected. High-risk writes blocked.",
    capabilities: ["Writes and transfers blocked", "Only approved reads proceed", "Active incident review required"],
  },
  RECOVERY: {
    label: "Recovery",
    color: "var(--info)",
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
      style={{ borderColor: active ? cfg.color : undefined, boxShadow: active ? `0 0 16px color-mix(in srgb, ${cfg.color} 25%, transparent)` : undefined }}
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
  const { mode, runs, defenseHistory } = usePrototype();
  const [backendState, setBackendState] = useState<DefenseState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchState() {
    if (DEMO_ONLY) return;
    setLoading(true);
    try {
      const s = await api.getDefenseState();
      setBackendState(s);
      setError(null);
    } catch {
      setBackendState(null);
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
      <PageTitle
        title="Adaptive Defense Core"
        subtitle={backendState
          ? "Backend defense state machine and transition history."
          : "Monitor defense decisions from the current browser session."}
      >
        {!DEMO_ONLY && <button className="button button-secondary" onClick={fetchState} disabled={loading}>
          <RefreshCw size={14} className={loading ? "spin" : ""} />
          Refresh
        </button>}
      </PageTitle>

      {DEMO_ONLY && (
        <div className="info-strip">
          <ShieldCheck size={16} />
          Browser simulation mode. State updates automatically from Security Lab activity.
        </div>
      )}

      <section className="card v2-panel" style={{marginBottom: 16}}>
        <h2>Try the defense system</h2>
        <p className="muted-copy">
          1. Open Security Lab and select a scenario.
          2. Run the comparison.
          3. Return here to inspect the resulting defense state and evidence.
        </p>
        <div className="v2-actions" style={{flexWrap: "wrap", marginTop: 14}}>
          <Link to="/app/lab" className="button button-primary">
            <Shield size={15} /> Run Security Simulation
          </Link>
          <Link to="/app/audit" className="button button-secondary">
            View Audit Trail
          </Link>
          <Link to="/app/approvals" className="button button-secondary">
            Review Approvals
          </Link>
        </div>
      </section>

      {error && !DEMO_ONLY && (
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
          <p>{backendState ? cfg.description : ({
            NORMAL: "The latest protected action is a permitted scoped read, or no simulation has run.",
            ELEVATED: "The latest protected action requires inspection or operator approval.",
            CONTAINMENT: "The latest protected action was blocked by the policy engine.",
            RECOVERY: "A specific synthetic action was approved and executed."
          })[displayState]}</p>

          {!backendState && (
            <div className="defense-counters">
              <div>
                <span>Protected runs</span>
                <strong>{runs.filter(r => r.configuration === "adaptive").length}</strong>
              </div>
              <div>
                <span>Pending approvals</span>
                <strong>{runs.filter(r => r.pending).length}</strong>
              </div>
              <div>
                <span>Blocked runs</span>
                <strong>{runs.filter(r => r.configuration === "adaptive" && !r.pending && !r.executed && ["Deny", "Contain"].includes(r.decision)).length}</strong>
              </div>
              <div>
                <span>Defense transitions</span>
                <strong>{defenseHistory.length}</strong>
              </div>
            </div>
          )}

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
          {!backendState ? (
            <div className="transition-rules">
              <div className="tr-item">
                <Status tone="success">NORMAL</Status>
                <span>Permitted scoped read.</span>
              </div>
              <div className="tr-item">
                <Status tone="warning">ELEVATED</Status>
                <span>Inspection or human approval required.</span>
              </div>
              <div className="tr-item">
                <Status tone="danger">CONTAINMENT</Status>
                <span>Unauthorized action or hard-deny policy.</span>
              </div>
              <div className="tr-item">
                <Status tone="info">RECOVERY</Status>
                <span>Specific synthetic action approved.</span>
              </div>
              <p className="muted-copy">
                Browser states reflect individual policy decisions.
                Cumulative backend transition thresholds require a local backend.
              </p>
            </div>
          ) : (
          <>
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
          </>
          )}
        </section>
      </div>

      <section className="card v2-panel" role="list" aria-label="Defense states">
        <h2>State Visualization</h2>
        {!backendState && (
          <p className="muted-copy">
            State reference: the descriptions below explain the backend
            defense model. Browser mode uses the simplified rules shown above.
          </p>
        )}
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

      {!backendState && defenseHistory.length > 0 && (
        <section className="card v2-panel">
          <h2>Transition Timeline</h2>
          <p className="muted-copy">Recorded browser session transitions.</p>
          <div className="transition-timeline">
            {defenseHistory.map((t, i) => (
              <TransitionArrow
                key={i}
                from={t.from}
                to={t.to}
                reason={t.reason}
                timestamp={t.timestamp}
              />
            ))}
          </div>
        </section>
      )}

      {((!backendState && defenseHistory.length === 0) ||
        (backendState && backendState.history.length === 0)) && (
        <section className="card v2-panel">
          <h2>Transition Timeline</h2>
          <p className="muted-copy">No transitions recorded yet. Run scenarios in Security Lab to trigger state changes.</p>
        </section>
      )}
    </>
  );
}
