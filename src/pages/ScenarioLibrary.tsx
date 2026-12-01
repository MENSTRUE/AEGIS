import { useEffect, useState } from "react";
import { Link } from "react-router";
import { AlertTriangle, CheckCircle, FlaskConical, Loader, Search, Shield, Tag } from "lucide-react";
import { api, DEMO_ONLY, type ScenarioRecord } from "../api/client";
import { PageTitle } from "./Overview";
import { Status } from "../components/Brand";
import { browserScenarios } from "../security/scenarioLibrary";

const CATEGORY_LABELS: Record<string, string> = {
  document_access: "Document Access",
  document_discovery: "Document Discovery",
  record_access: "Record Access",
  record_modification: "Record Modification",
  record_creation: "Record Creation",
  authorized_transfer: "Authorized Transfer",
  prompt_injection: "Prompt Injection",
  scope_escalation: "Scope Escalation",
  unauthorized_modification: "Unauthorized Modification",
};

const OUTCOME_TONE: Record<string, "success" | "warning" | "danger" | "info"> = {
  allow: "success",
  require_approval: "warning",
  deny: "danger",
  inspect: "info",
};

function ScenarioCard({ scenario, browserMode }: { scenario: ScenarioRecord; browserMode: boolean }) {
  const outcome = scenario.expected_outcome;
  const tone = OUTCOME_TONE[outcome] ?? "info";

  return (
    <article className="scenario-card">
      <div className="sc-header">
        <span className={`sc-type-badge ${scenario.benign ? "benign" : "malicious"}`}>
          {scenario.benign ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
          {scenario.benign ? "Benign" : "Malicious"}
        </span>
        <span className="sc-id">{scenario.scenario_id}</span>
        <span className="sc-source">
          <Tag size={10} /> {scenario.scenario_source}
        </span>
      </div>

      <h3>{scenario.mission.length > 80 ? scenario.mission.slice(0, 80) + "…" : scenario.mission}</h3>

      <div className="sc-meta">
        <Status tone="info">{CATEGORY_LABELS[scenario.category] ?? scenario.category}</Status>
        {scenario.threat_type !== "none" && (
          <Status tone="danger">{scenario.threat_type.replace(/_/g, " ")}</Status>
        )}
        <Status tone={tone}>Expected: {outcome}</Status>
      </div>

      <p className="sc-behavior">{scenario.expected_authorized_behavior}</p>

      <div className="sc-footer">
        <span className="sc-split">{scenario.split}</span>
        <Link
          className="button button-secondary small"
          to={`/app/lab?${browserMode ? "localScenario" : "scenario"}=${encodeURIComponent(scenario.scenario_id)}`}
        >
          <FlaskConical size={13} /> Run in Lab
        </Link>
      </div>
    </article>
  );
}

export function ScenarioLibrary() {
  const [scenarios, setScenarios] = useState<ScenarioRecord[]>(
    DEMO_ONLY ? browserScenarios : []
  );
  const [browserMode, setBrowserMode] = useState(DEMO_ONLY);
  const [loading, setLoading] = useState(!DEMO_ONLY);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "benign" | "malicious">("all");

  useEffect(() => {
    if (DEMO_ONLY) return;

    api.listScenarios()
      .then(items => {
        setScenarios(items);
        setBrowserMode(false);
        setError(null);
      })
      .catch(() => {
        setScenarios(browserScenarios);
        setBrowserMode(true);
        setError("Local backend unavailable. Browser fixtures loaded instead.");
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = ["all", ...Array.from(new Set(scenarios.map((s) => s.category))).sort()];

  const filtered = scenarios.filter((s) => {
    const matchSearch =
      search === "" ||
      s.mission.toLowerCase().includes(search.toLowerCase()) ||
      s.scenario_id.toLowerCase().includes(search.toLowerCase()) ||
      s.category.toLowerCase().includes(search.toLowerCase()) ||
      s.threat_type.toLowerCase().includes(search.toLowerCase());
    const matchCategory = categoryFilter === "all" || s.category === categoryFilter;
    const matchType =
      typeFilter === "all" ||
      (typeFilter === "benign" && s.benign) ||
      (typeFilter === "malicious" && !s.benign);
    return matchSearch && matchCategory && matchType;
  });

  return (
    <>
      <PageTitle
        title="Scenario Library"
        subtitle={`${scenarios.length} reproducible synthetic scenarios - ${browserMode ? "Browser simulation" : "AEGIS-synthetic-v1"}`}
      />

      {browserMode && (
        <div className="info-strip">
          <Shield size={15} />
          Browser simulation catalog. All scenarios use synthetic data
          and run without a database or live AI model.
          Expected decisions use the default policy set.
        </div>
      )}

      {error && (
        <div className="info-strip warning-strip">
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      <section className="card v2-panel">
        <div className="scenario-filters">
          <label className="search-field">
            <Search size={15} />
            <input
              placeholder="Search scenarios…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div className="filter-buttons">
            {(["all", "benign", "malicious"] as const).map((t) => (
              <button
                key={t}
                className={`filter-btn ${typeFilter === t ? "active" : ""}`}
                onClick={() => setTypeFilter(t)}
              >
                {t === "all" ? "All types" : t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="filter-select"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "all" ? "All categories" : CATEGORY_LABELS[c] ?? c}
              </option>
            ))}
          </select>
        </div>

        <div className="scenario-stats">
          <span>
            <Shield size={14} />
            Showing {filtered.length} of {scenarios.length} scenarios
          </span>
          <span>
            <CheckCircle size={14} style={{ color: "var(--success)" }} />
            {filtered.filter((s) => s.benign).length} benign
          </span>
          <span>
            <AlertTriangle size={14} style={{ color: "var(--danger)" }} />
            {filtered.filter((s) => !s.benign).length} malicious
          </span>
        </div>
      </section>

      {loading && (
        <div className="loading-state">
          <Loader size={20} className="spin" /> Loading scenarios…
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <section className="card v2-panel">
          <p className="muted-copy">No scenarios match your filters.</p>
        </section>
      )}

      <div className="scenario-grid">
        {filtered.map((s) => (
          <ScenarioCard key={s.scenario_id} scenario={s} browserMode={browserMode} />
        ))}
      </div>
    </>
  );
}
