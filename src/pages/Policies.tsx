import { useState } from "react";
import { Braces, Copy, Plus, Search, ShieldCheck, X } from "lucide-react";
import type { Decision, SecurityPolicy } from "../types";
import { usePrototype } from "../store/PrototypeStore";
import { PageTitle } from "./Overview";
import { Status } from "../components/Brand";

export function Policies() {
  const { policies, addPolicy, togglePolicy } = usePrototype();
  const [editor, setEditor] = useState(false);
  const [search, setSearch] = useState("");
  const filtered = policies.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <>
      <PageTitle
        title="Policy Engine"
        subtitle="Define explicit controls for agent tools, resources, and actions."
      >
        <button className="button button-primary" onClick={() => setEditor(true)}>
          <Plus size={16} /> Create policy
        </button>
      </PageTitle>
      <div className="info-strip">
        <ShieldCheck />
        <span>
          <strong>Explicit policy is authoritative.</strong> A risk score can add inspection but
          never override a hard-deny rule.
        </span>
      </div>
      <section className="card table-card">
        <div className="table-tools">
          <label className="search-field">
            <Search />
            <input
              placeholder="Search policies…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          
          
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
              </span>
              <span>
                <b>{policy.agent}</b>
                <small>
                  {policy.action} · {policy.resource}
                </small>
              </span>
              <span>
                <Status
                  tone={
                    policy.decision === "Deny"
                      ? "danger"
                      : policy.decision === "Require Approval"
                        ? "warning"
                        : "info"
                  }
                >
                  {policy.decision}
                </Status>
              </span>
              <span className="mono">{policy.priority}</span>
              <span>
                <button
                  className={`toggle ${policy.enabled ? "on" : ""}`}
                  onClick={() => togglePolicy(policy.id)}
                  aria-label={`Toggle ${policy.name}`}
                >
                  <i />
                </button>
                <small>{policy.enabled ? "Enabled" : "Disabled"}</small>
              </span>
            </div>
          ))}
        </div>
      </section>
      {editor && (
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
  const [agent,setAgent]=useState("All agents");
  const [resource,setResource]=useState("Customer data");
  const [action,setAction]=useState("Export");
  const [priority,setPriority]=useState(15);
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
              <p>Changes affect subsequent sandbox evaluations.</p>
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
              <select value={agent} onChange={e=>setAgent(e.target.value)}>
                <option>All agents</option>
                <option>Research Agent</option>
                <option>Support Triage</option><option>Report Agent</option><option>Records Agent</option>
              </select>
            </label>
            <label>
              Resource
              <select value={resource} onChange={e=>setResource(e.target.value)}>
                <option>External destinations</option><option>Customer data</option><option>All resources</option>
                <option>Documents</option>
                <option>Support records</option>
              </select>
            </label>
            <label>
              Action
              <select value={action} onChange={e=>setAction(e.target.value)}>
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
                      className={decision === item ? "selected" : ""}
                      onClick={() => setDecision(item)}
                      key={item}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>
            </label>
            <label>
              Policy priority
              <input type="number" value={priority} onChange={e=>setPriority(Number(e.target.value))} />
            </label>
            <label>
              Human approval
              <select disabled={decision !== "Require Approval"}>
                <option>Required for this action</option>
              </select>
            </label>
          </div>
          <aside>
            <span className="eyebrow">
              <Braces /> JSON preview
            </span>
            <pre>{JSON.stringify(policy, null, 2)}</pre>
            <button className="text-link" onClick={()=>navigator.clipboard.writeText(JSON.stringify(policy,null,2))}>
              <Copy /> Copy JSON
            </button>
          </aside>
        </div>
        <footer>
          <button className="button button-secondary" onClick={onClose}>
            Cancel
          </button>
          
          <button className="button button-primary" disabled={!name.trim() || !Number.isFinite(priority)} onClick={() => onSave(policy)}>
            Create policy
          </button>
        </footer>
      </div>
    </div>
  );
}
