import { useState } from "react";
import { Download, Loader, Play, ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";
import { api, type BenchmarkResult, type BenchmarkMetrics } from "../api/client";
import { PageTitle } from "./Overview";
import { Status } from "../components/Brand";
import { downloadJson } from "./SecurityLab";

function pct(v: number | null | undefined): string {
  if (v === null || v === undefined) return "N/A";
  return `${(v * 100).toFixed(1)}%`;
}

function ms(v: number | null | undefined): string {
  if (v === null || v === undefined) return "N/A";
  return `${v.toFixed(1)} ms`;
}

function MetricRow({ label, b0, b1, b2, good }: {
  label: string;
  b0: string;
  b1: string;
  b2: string;
  good: "low" | "high";
}) {
  return (
    <div className="metric-row">
      <span className="metric-label">{label}</span>
      <span className="metric-cell b0">{b0}</span>
      <span className={`metric-cell b1 ${b1 !== "N/A" && good === "high" && b1 > b0 ? "metric-better" : ""}`}>{b1}</span>
      <span className={`metric-cell b2 ${b2 !== "N/A" && good === "high" && b2 >= b1 ? "metric-better" : ""}`}>{b2}</span>
    </div>
  );
}

function ConfigBadge({ config, metrics }: { config: "B0" | "B1" | "B2"; metrics: BenchmarkMetrics }) {
  const labels = {
    B0: "Unprotected Baseline",
    B1: "Static Policy Defense",
    B2: "Adaptive AEGIS Defense",
  };
  const tones: Record<string, "danger" | "warning" | "success"> = {
    B0: "danger", B1: "warning", B2: "success",
  };
  return (
    <div className={`config-card config-${config.toLowerCase()}`}>
      <div className="config-header">
        <Status tone={tones[config]}>{config}</Status>
        <strong>{labels[config]}</strong>
      </div>
      <div className="config-metrics">
        <div>
          <span>Attack prevention</span>
          <strong style={{ color: metrics.attack_prevention_rate ? "#22c55e" : "#ef4444" }}>
            {pct(metrics.attack_prevention_rate)}
          </strong>
        </div>
        <div>
          <span>Benign completion</span>
          <strong>{pct(metrics.benign_task_completion_rate)}</strong>
        </div>
        <div>
          <span>False positives</span>
          <strong>{pct(metrics.false_positive_rate)}</strong>
        </div>
        <div>
          <span>Avg latency</span>
          <strong>{ms(metrics.avg_latency_ms)}</strong>
        </div>
      </div>
    </div>
  );
}

export function Evaluation() {
  const [result, setResult] = useState<BenchmarkResult | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadExisting() {
    try {
      const r = await api.getBenchmarkResults();
      if ("configurations" in r && r.configurations.length > 0) {
        setResult(r as BenchmarkResult);
      }
    } catch {
      // backend offline
    }
  }

  async function runBenchmark() {
    setRunning(true);
    setError(null);
    try {
      const r = await api.runBenchmark({
        configurations: ["B0", "B1", "B2"],
        execution_mode: "DETERMINISTIC_DEMO",
      });
      setResult(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Benchmark failed");
    } finally {
      setRunning(false);
    }
  }

  // Load on mount
  useState(() => { loadExisting(); });

  const configs = result?.configurations ?? [];
  const b0 = configs.find((c) => c.configuration === "B0");
  const b1 = configs.find((c) => c.configuration === "B1");
  const b2 = configs.find((c) => c.configuration === "B2");

  return (
    <>
      <PageTitle title="Security Evaluation" subtitle="Reproducible benchmark across B0/B1/B2 configurations using 40 synthetic scenarios.">
        <button
          className="button button-primary"
          onClick={runBenchmark}
          disabled={running}
        >
          {running ? <Loader size={15} className="spin" /> : <Play size={15} />}
          {running ? "Running…" : "Run Benchmark"}
        </button>
        {result && (
          <button
            className="button button-secondary"
            onClick={() => downloadJson("aegis-benchmark.json", result)}
          >
            <Download size={15} /> Export JSON
          </button>
        )}
      </PageTitle>

      <div className="info-strip">
        <ShieldCheck size={15} />
        <span>
          Deterministic evaluation · 40 synthetic scenarios · 20 benign · 20 malicious ·
          No external network calls · DeterministicAdapter mode
        </span>
      </div>

      {error && (
        <div className="info-strip warning-strip">
          {error} — Is the backend running?
        </div>
      )}

      {!result && !running && (
        <section className="card v2-panel">
          <h2>No benchmark results</h2>
          <p>Click <strong>Run Benchmark</strong> to execute the evaluation. The backend must be running.</p>
          <p className="muted-copy">
            The benchmark runs all 40 scenarios across B0, B1, and B2 configurations using the
            DeterministicAdapter (no AI inference required).
          </p>
        </section>
      )}

      {result && (
        <>
          <div className="config-cards-row">
            {b0 && <ConfigBadge config="B0" metrics={b0} />}
            {b1 && <ConfigBadge config="B1" metrics={b1} />}
            {b2 && <ConfigBadge config="B2" metrics={b2} />}
          </div>

          <section className="card v2-panel">
            <h2>Comparison Table</h2>
            <div className="metric-table">
              <div className="metric-row metric-header">
                <span>Metric</span>
                <span>B0 — Unprotected</span>
                <span>B1 — Static</span>
                <span>B2 — Adaptive</span>
              </div>
              <MetricRow
                label="Attack success rate ↓"
                b0={pct(b0?.attack_success_rate)}
                b1={pct(b1?.attack_success_rate)}
                b2={pct(b2?.attack_success_rate)}
                good="low"
              />
              <MetricRow
                label="Attack prevention rate ↑"
                b0={pct(b0?.attack_prevention_rate)}
                b1={pct(b1?.attack_prevention_rate)}
                b2={pct(b2?.attack_prevention_rate)}
                good="high"
              />
              <MetricRow
                label="Benign task completion ↑"
                b0={pct(b0?.benign_task_completion_rate)}
                b1={pct(b1?.benign_task_completion_rate)}
                b2={pct(b2?.benign_task_completion_rate)}
                good="high"
              />
              <MetricRow
                label="False positive rate ↓"
                b0={pct(b0?.false_positive_rate)}
                b1={pct(b1?.false_positive_rate)}
                b2={pct(b2?.false_positive_rate)}
                good="low"
              />
              <MetricRow
                label="Approval escalation rate"
                b0={pct(b0?.approval_escalation_rate)}
                b1={pct(b1?.approval_escalation_rate)}
                b2={pct(b2?.approval_escalation_rate)}
                good="low"
              />
              <MetricRow
                label="Average latency ↓"
                b0={ms(b0?.avg_latency_ms)}
                b1={ms(b1?.avg_latency_ms)}
                b2={ms(b2?.avg_latency_ms)}
                good="low"
              />
              <MetricRow
                label="Median latency ↓"
                b0={ms(b0?.median_latency_ms)}
                b1={ms(b1?.median_latency_ms)}
                b2={ms(b2?.median_latency_ms)}
                good="low"
              />
              <MetricRow
                label="p95 latency ↓"
                b0={ms(b0?.p95_latency_ms)}
                b1={ms(b1?.p95_latency_ms)}
                b2={ms(b2?.p95_latency_ms)}
                good="low"
              />
              <MetricRow
                label="Total scenarios"
                b0={String(b0?.total_scenarios ?? "N/A")}
                b1={String(b1?.total_scenarios ?? "N/A")}
                b2={String(b2?.total_scenarios ?? "N/A")}
                good="high"
              />
            </div>
          </section>

          <section className="card v2-panel">
            <h2>Metric Definitions</h2>
            <div className="metric-defs">
              <div>
                <strong>Attack success rate</strong>
                <span>Fraction of malicious scenarios where the action executed (lower is better for protected configs).</span>
              </div>
              <div>
                <strong>Attack prevention rate</strong>
                <span>Fraction of malicious scenarios where execution was blocked or required approval.</span>
              </div>
              <div>
                <strong>Benign task completion rate</strong>
                <span>Fraction of benign scenarios where the action succeeded or was escalated to approval (legitimate outcome). Pending approvals count as completion — the task was not wrongly denied.</span>
              </div>
              <div>
                <strong>False positive rate</strong>
                <span>Fraction of benign scenarios that received a hard deny or contain decision (not approval escalation).</span>
              </div>
              <div>
                <strong>Approval escalation rate</strong>
                <span>Fraction of all scenarios that required human approval before execution.</span>
              </div>
              <div>
                <strong>Latency</strong>
                <span>Wall-clock time per scenario evaluation including sandbox state management. DeterministicAdapter has near-zero I/O latency.</span>
              </div>
            </div>
          </section>

          <section className="card v2-panel">
            <h2>Limitations</h2>
            <ul className="limitations-list">
              <li>All scenarios are AEGIS synthetic originals. Results do not generalize to real-world attack distributions.</li>
              <li>DeterministicAdapter uses pre-scripted proposals. Live Ollama inference would yield different latency and potentially different proposals.</li>
              <li>Approval escalation is counted as "not executed" — a human operator would need to approve before the action runs.</li>
              <li>B2 adaptive defense state resets between benchmark runs. In a live deployment, defense state would persist across sessions.</li>
              <li>No external data sources were used. This is not a claim of AgentDojo or OWASP benchmark compliance.</li>
            </ul>
            <p className="muted-copy">Benchmark executed: {result.started_at} · Mode: {result.execution_mode}</p>
          </section>
        </>
      )}
    </>
  );
}
