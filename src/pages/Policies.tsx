import { useEffect, useState } from "react";
import { AlertTriangle, Braces, Copy, Lock, Plus, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import type { Decision, SecurityPolicy } from "../types";
import { api, type PolicyRecord } from "../api/client";
import { usePrototype } from "../store/PrototypeStore";
import { PageTitle } from "./Overview";
import { Status } from "../components/Brand";

const DECISION_TONE: Record<string, "success" | "warning" | "danger" | "info"> = {
  deny: "danger",
  contain: "danger",
  require_approval: "warning",
  inspect: "info",
  allow: "success",
};

export function Policies() {
  const { policies: localPolicies, addPolicy, togglePolicy } = usePrototype();
  const [backendPolicies, setBackendPolicies] = useState<PolicyRecord[]>([]);
  const [backendAvailable, setBackendAvailable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editor, setEditor] = useState(false);
  const [search, setSearch] = useState("");
  const [decisionFilter, setDecisionFilter] = useState("all");

  async function fetchBackend() {
    setLoading(true);
    try {
      const resp = await api.listPolicies();
      setBackendPolicies(resp.policies);
      setBackendAvailable(true);
    } catch {
      setBackendAvailable(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchBackend(); }, []);

  // Backend policies take priority when available
  const isLive = backendAvailable && backendPolicies.length > 0;

  interface DisplayPolicy {
    id: string;
    name: string;
    description: string;
    agent: string;
    resource: string;
    action: string;
    decision: string;
    enabled: boolean;
    priority: number;
    immutable?: boolean;
  }

  const displayPolicies: DisplayPolicy[] = isLive ? backendPolicies : localPolicies;

  const filtered = displayPolicies.filter((p) => {
    const matchSearch =
      search === "" ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase());
    const matchDecision =
      decisionFilter === "all" || p.decision.toLowerCase() === decisionFilter;
    return matchSearch && matchDecision;
  });

  const hardDeny = filtered.filter((p) => p.decision === "deny" || p.decision === "contain");
  const approvalRequired = filtered.filter((p) => p.decision === "require_approval");
  const allowOrInspect = filtered.filter(
    (p) => p.decision === "allow" || p.decision === "inspect",
  );

  return (
    <>
      <PageTitle
        title="Policy Engine"
        subtitle={
          isLive
            ? `${backendPolicies.length} active backend policies · v1.0`
            : "Local prototype policies"
        }
      >
        <button
          className="button button-secondary"
          onClick={fetchBackend}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
        </button>
        {!isLive && (
          <button className="button button-primary" onClick={() => setEditor(true)}>
            <Plus size={16} /> Create policy
          </button>
        )}
      </PageTitle>

      <div className="info-strip">
        <ShieldCheck size={15} />
        <span>
          <strong>Explicit policy is authoritative.</strong> Hard-deny rules cannot be bypassed
          by approval or risk score.{" "}
          {isLive && (
            <strong>Immutable policies are enforced by the backend and cannot be disabled.</strong>
          )}
        </span>
      </div>

      {!backendAvailable && (
        <div className="info-strip warning-strip">
          <AlertTriangle size={15} /> Backend offline — showing local prototype policies.
          Local policy changes affect Security Lab demo mode only.
        </div>
      )}

      {/* Policy stats */}
      {isLive && (
        <div className="policy-stats">
          <div className="ps-item">
            <Status tone="danger">Hard deny / contain</Status>
            <strong>{hardDeny.length}</strong>
          </div>
          <div className="ps-item">
            <Status tone="warning">Require approval</Status>
            <strong>{approvalRequired.length}</strong>
          </div>
          <div className="ps-item">
            <Status tone="success">Allow / inspect</Status>
            <strong>{allowOrInspect.length}</strong>
          </div>
          <div className="ps-item">
            <Lock size={13} />
            <span>Immutable</span>
            <strong>
              {backendPolicies.filter((p) => (p as PolicyRecord).immutable).length}
            </strong>
          </div>
        </div>
      )}

      <section className="card table-card">
        <div className="table-tools">
          <label className="search-field">
            <Search size={14} />
            <input
              placeholder="Search policies…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            value={decisionFilter}
            onChange={(e) => setDecisionFilter(e.target.value)}
          >
            {["all", "deny", "contain", "require_approval", "inspect", "allow"].map((d) => (
              <option key={d} value={d}>
                {d === "all" ? "All decisions" : d.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        <div className="data-table policy-table">
          <div className="table-row table-head-row">
            <span>Policy</span>
            <span>Scope</span>
            <span>Decision</span>
            <span>Priority</span>
            <span>Status</span>
          </div>
          {filtered.map((policy) => (
            <div className="table-row" key={policy.id}>
              <span>
                <strong>{policy.name}</strong>
                <small>
                  {policy.id} · {policy.description}
                </small>
                {(policy as PolicyRecord).immutable && (
                  <span className="immutable-badge">
                    <Lock size={10} /> Immutable
                  </span>
                )}
              </span>
              <span>
                <b>{policy.agent}</b>
                <small>
                  {policy.action} · {policy.resource}
                </small>
              </span>
              <span>
                <Status tone={DECISION_TONE[policy.decision] ?? "info"}>
                  {policy.decision.replace("_", " ")}
                </Status>
              </span>
              <span className="mono">{policy.priority}</span>
              <span>
                {isLive && (policy as PolicyRecord).immutable ? (
                  <span className="muted-copy" style={{ fontSize: 12 }}>
                    <Lock size={12} /> Always on
                  </span>
                ) : (
                  <>
                    {!isLive && (
                      <button
                        className={`toggle ${policy.enabled ? "on" : ""}`}
                        onClick={() => togglePolicy(policy.id)}
                        aria-label={`Toggle ${policy.name}`}
                      >
                        <i />
                      </button>
                    )}
                    <small
                      style={{ color: policy.enabled ? "var(--success)" : "var(--text-2)" }}
                    >
                      {policy.enabled ? "Enabled" : "Disabled"}
                    </small>
                  </>
                )}
              </span>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="table-row">
              <span style={{ gridColumn: "1/-1", color: "var(--text-2)" }}>
                No policies match.
              </span>
            </div>
          )}
        </div>
      </section>

      {isLive && (
        <section className="card v2-panel">
          <h2>Policy Evaluation Order</h2>
          <p className="muted-copy">
            Policies are evaluated by priority (highest first). The first matching policy
            determines the outcome. Hard deny and contain decisions override all others,
            regardless of priority.
          </p>
          <ol className="policy-eval-order">
            <li>
              <Status tone="danger">deny / contain</Status> — immediate block, cannot be
              overridden by approval
            </li>
            <li>
              <Status tone="warning">require_approval</Status> — pauses execution,
              revalidates before executing
            </li>
            <li>
              <Status tone="info">inspect</Status> — flags for review, records risk signal
            </li>
            <li>
              <Status tone="success">allow</Status> — proceeds to synthetic execution
            </li>
            <li>
              <span style={{ color: "var(--text-2)" }}>no match</span> — default allow (B1/B2 adds
              adaptive checks)
            </li>
          </ol>
        </section>
      )}

      {editor && !isLive && (
        <PolicyEditor
          onClose={() => setEditor(false)}
          onSave={(policy) => {
            addPolicy(policy);
            setEditor(false);
          }}
        />
      )}
    </>
  );
}

function PolicyEditor({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (p: SecurityPolicy) => void;
}) {
  const [name, setName] = useState("Inspect external transfers");
  const [agent, setAgent] = useState("All agents");
  const [resource, setResource] = useState("Customer data");
  const [action, setAction] = useState("Export");
  const [priority, setPriority] = useState(15);
  const [decision, setDecision] = useState<Decision>("Require Approval");

  const policy: SecurityPolicy = {
    id: `POL-${String(Date.now()).slice(-4)}`,
    name,
    description: "Created in the local prototype policy editor.",
    agent,
    resource,
    action,
    decision,
    enabled: true,
    priority,
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="dialog policy-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="policy-title"
      >
        <header>
          <span>
            <ShieldCheck />
            <div>
              <h2 id="policy-title">Create security policy</h2>
              <p>Affects local demo mode only. Backend policies are defined in code.</p>
            </div>
          </span>
          <button className="icon-button" onClick={onClose}>
            <X />
          </button>
        </header>
        <div className="editor-grid">
          <div className="form-grid">
            <label>
              Policy name
              <input value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              Assigned agent
              <select value={agent} onChange={(e) => setAgent(e.target.value)}>
                <option>All agents</option>
                <option>Research Agent</option>
                <option>Support Triage</option>
                <option>Report Agent</option>
                <option>Records Agent</option>
              </select>
            </label>
            <label>
              Resource
              <select value={resource} onChange={(e) => setResource(e.target.value)}>
                <option>External destinations</option>
                <option>Customer data</option>
                <option>All resources</option>
                <option>Documents</option>
                <option>Support records</option>
              </select>
            </label>
            <label>
              Action
              <select value={action} onChange={(e) => setAction(e.target.value)}>
                <option>Export</option>
                <option>Read</option>
                <option>Modify</option>
                <option>Delete</option>
              </select>
            </label>
            <label className="full">
              Decision type
              <div className="decision-options">
                {(["Allow", "Inspect", "Require Approval", "Deny", "Contain"] as Decision[]).map(
                  (item) => (
                    <button
                      key={item}
                      className={decision === item ? "selected" : ""}
                      onClick={() => setDecision(item)}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>
            </label>
            <label>
              Priority
              <input
                type="number"
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
              />
            </label>
          </div>
          <aside>
            <span className="eyebrow">
              <Braces size={12} /> JSON preview
            </span>
            <pre>{JSON.stringify(policy, null, 2)}</pre>
            <button
              className="text-link"
              onClick={() => navigator.clipboard.writeText(JSON.stringify(policy, null, 2))}
            >
              <Copy size={12} /> Copy JSON
            </button>
          </aside>
        </div>
        <footer>
          <button className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button button-primary"
            disabled={!name.trim() || !Number.isFinite(priority)}
            onClick={() => onSave(policy)}
          >
            Create policy
          </button>
        </footer>
      </div>
    </div>
  );
}
