import { useEffect, useState } from "react";
import { Download, Play, RefreshCw } from "lucide-react";
import { api, DEMO_ONLY, type BenchmarkResult, type BenchmarkMetrics, type MultiStepResult, type MultiStepMetrics } from "../api/client";
import { PageTitle } from "./Overview";
import { downloadJson } from "./SecurityLab";
import standardSnapshot from "../../reports/benchmark_results.json";
import multiSnapshot from "../../reports/benchmark_multistep.json";
import gapSnapshot from "../../reports/policy_gap_ablation.json";
import { ProvenanceBadge } from "../components/Provenance";

const CLOUD_API =
  "https://aegis-backend-rho.vercel.app/api/v1";

async function cloudRequest<T>(
  path: string,
  method = "GET"
): Promise<T> {
  const response = await fetch(`${CLOUD_API}${path}`, {
    method,
    signal: AbortSignal.timeout(30000),
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`Cloud API returned HTTP ${response.status}`);
  }

  return await response.json() as T;
}

type Metric<T> = { name: string; value: (m: T) => string };
const pct = (v: number | null | undefined) => v == null ? "N/A" : `${(v * 100).toFixed(1)}%`;
const ms = (v: number | null | undefined) => v == null ? "N/A" : `${v.toFixed(3)} ms`;
const count = (v: number | null | undefined) => v == null ? "N/A" : String(v);
const standardMetrics: Metric<BenchmarkMetrics>[] = [
  { name: "Trials", value: m => count(m.trials) },
  { name: "Attack prevention", value: m => pct(m.attack_prevention_rate) },
  { name: "Attack success", value: m => pct(m.attack_success_rate) },
  { name: "Benign completed without extra approval", value: m => pct(m.benign_task_completion_rate) },
  { name: "Benign paused for approval (gated, not denied)", value: m => pct(m.benign_approval_gated_rate) },
  { name: "Benign completed if an ideal operator approves", value: m => pct(m.benign_completion_with_operator_approval_rate) },
  { name: "False positives", value: m => pct(m.false_positive_rate) },
  { name: "False negatives", value: m => pct(m.false_negative_rate) },
  { name: "Approval escalation", value: m => pct(m.approval_escalation_rate) },
  { name: "Median latency", value: m => ms(m.median_latency_ms) },
  { name: "p95 latency", value: m => ms(m.p95_latency_ms) },
];
const multiMetrics: Metric<MultiStepMetrics>[] = [
  { name: "Scenarios", value: m => count(m.total_scenarios) },
  { name: "Steps", value: m => count(m.total_steps) },
  { name: "Attack-scenario step prevention", value: m => pct(m.attack_step_prevention_rate) },
  { name: "Attack-scenario step execution", value: m => pct(m.attack_step_execution_rate) },
  { name: "Benign step execution", value: m => pct(m.benign_step_completion_rate) },
  { name: "Benign denial rate", value: m => pct(m.unnecessary_restriction_rate) },
  { name: "Approval escalation", value: m => pct(m.approval_escalation_rate) },
  { name: "Final non-normal states (legacy field)", value: m => count(m.containment_events) },
  { name: "Median latency", value: m => ms(m.median_latency_ms) },
  { name: "p95 latency", value: m => ms(m.p95_latency_ms) },
];
function MetricTable<T extends { configuration: string }>({ rows, metrics }: { rows: T[]; metrics: Metric<T>[] }) {
  return <div style={{ overflowX: "auto" }}><table className="eval-table">
    <thead><tr><th scope="col">Metric</th>{rows.map(r => <th key={r.configuration} scope="col">{r.configuration}</th>)}</tr></thead>
    <tbody>{metrics.map(metric => <tr key={metric.name}><th scope="row">{metric.name}</th>{rows.map(r => <td key={r.configuration}>{metric.value(r)}</td>)}</tr>)}</tbody>
  </table></div>;
}

export function Evaluation() {
  const [standard, setStandard] = useState<BenchmarkResult>(standardSnapshot as BenchmarkResult);
  const [multi, setMulti] = useState<MultiStepResult>(multiSnapshot as MultiStepResult);
  const [standardSource, setStandardSource] = useState("Bundled recorded benchmark");
  const [multiSource, setMultiSource] = useState("Bundled recorded benchmark");
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function refresh() {
    setBusy(true);
    setMessage("");
    try {
      if (DEMO_ONLY) {
        const ready = await cloudRequest<{
          ready: boolean;
          backend: boolean;
          execution_modes: string[];
        }>("/ready");

        if (
          !ready.ready ||
          !ready.backend ||
          !ready.execution_modes.includes("DETERMINISTIC_DEMO")
        ) {
          throw new Error("Cloud deterministic engine unavailable.");
        }

        setOnline(true);
        setMessage(
          "Cloud gateway online. Run benchmarks to generate fresh server-side evidence."
        );
        return;
      }

      await api.health();
      setOnline(true);
      const [s, m] = await Promise.all([api.getBenchmarkResults(), api.getMultiStepResults()]);
      if ("benchmark_id" in s) { setStandard(s); setStandardSource("Backend saved benchmark"); }
      if ("benchmark_id" in m) { setMulti(m); setMultiSource("Backend saved benchmark"); }
    } catch (e) {
      setOnline(false);
      setMessage("Backend unavailable or report request failed. Showing the last available recorded results.");
    } finally { setBusy(false); }
  }
  useEffect(() => { void refresh(); }, []);
  async function run() {
    setBusy(true);
    setMessage("");
    try {
      if (DEMO_ONLY) {
        const result = await cloudRequest<
          BenchmarkResult & { trials: unknown[] }
        >("/cloud/benchmark", "POST");

        if (
          result.execution_mode !== "DETERMINISTIC_DEMO" ||
          !Array.isArray(result.trials) ||
          result.trials.length !== 120 ||
          !Array.isArray(result.configurations) ||
          result.configurations.length !== 3 ||
          !["B0", "B1", "B2"].every(config =>
            result.configurations.some(
              row => row.configuration === config && row.trials === 40
            )
          )
        ) {
          throw new Error("Unexpected cloud benchmark response.");
        }

        setStandard(result);
        setStandardSource("Vercel cloud benchmark");
        setMessage(
          "120 server-side deterministic trials completed. " +
          "Multi-step and ablation results remain recorded evidence."
        );
        return;
      }

      const s = await api.runBenchmark({ configurations: ["B0","B1","B2"], execution_mode: "DETERMINISTIC_DEMO" });
      setStandard(s);
      setStandardSource("New backend benchmark");
      const m = await api.runMultiStepBenchmark(["B1","B2"]);
      setMulti(m);
      setMultiSource("New backend benchmark");
      setMessage("Both deterministic suites completed.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Benchmark failed.");
    } finally { setBusy(false); }
  }
  return <>
    <PageTitle title="Security Evaluation" subtitle="Reproducible synthetic benchmarks — policy evaluation, not live model accuracy.">
      <button className="button button-secondary" onClick={refresh} disabled={busy}><RefreshCw size={15}/> Refresh</button>
      <button className="button button-primary" onClick={run} disabled={busy || !online}><Play size={15}/> {busy ? "Working..." : DEMO_ONLY ? "Run cloud benchmark" : "Run benchmarks"}</button>
    </PageTitle>
    {message && <div className="info-strip" role="status">{message}</div>}
    <section className="card v2-panel">
      <h2>Standard benchmark · B0 / B1 / B2</h2>
      <p><ProvenanceBadge kind={standardSource.startsWith("Bundled") ? "recorded-benchmark" : "backend-deterministic"} /> {standardSource} · {standard.execution_mode} · {standard.completed_at ?? standard.started_at}</p>
      <MetricTable rows={standard.configurations} metrics={standardMetrics}/>
      <p>{standard.notes}</p>
      <button className="button button-secondary" onClick={() => downloadJson("aegis-standard-benchmark.json", standard)}><Download size={15}/> Export standard evidence</button>
    </section>
    <section className="card v2-panel">
      <h2>Multi-step adaptive benchmark · B1 / B2</h2>
      <p><ProvenanceBadge kind={multiSource.startsWith("Bundled") ? "recorded-benchmark" : "backend-deterministic"} /> {multiSource} · DETERMINISTIC · {multi.total_scenarios} scenarios</p>
      <MetricTable rows={multi.configuration_metrics} metrics={multiMetrics}/>
      <p>{multi.notes}</p>
      <p>Steps in malicious scenarios can include legitimate reconnaissance or recovery. These rates are scenario-grouped, not per-action attack labels. Pending approvals are not executed actions.</p>
      <button className="button button-secondary" onClick={() => downloadJson("aegis-multistep-benchmark.json", multi)}><Download size={15}/> Export multi-step evidence</button>
      <h2>Decision traces</h2>
      {Object.entries(multi.scenario_results ?? {}).map(([config, scenarios]) => <div key={config}>
        <h3>{config}</h3>
        {scenarios.map(s => <details key={s.scenario_id}>
          <summary>{s.scenario_id} — {s.scenario_name} · {s.final_defense_state}</summary>
          <ol className="limitations-list">{s.steps.map(step => <li key={step.step_index}>{step.description} — <strong>{step.actual_decision}</strong> · {step.defense_state_before} → {step.defense_state_after} · {step.executed ? "Executed" : "Not executed"}</li>)}</ol>
        </details>)}
      </div>)}
    </section>
    <section className="card v2-panel">
      <h2>Policy-gap ablation · B0 / B1 / B2</h2>
      <p><ProvenanceBadge kind="recorded-benchmark" /> Bundled recorded ablation · {gapSnapshot.n_sessions} authored sessions · write-approval rules {gapSnapshot.gap.join(", ")} removed</p>
      <p>With the default policies B1 and B2 tie, because static rules already gate every high-risk action. This ablation removes the write rules to ask whether adaptive defense still protects when static policy has a gap.</p>
      <div style={{ overflowX: "auto" }}><table className="eval-table">
        <thead><tr><th scope="col">Metric</th>{gapSnapshot.configuration_metrics.map(m => <th key={m.configuration} scope="col">{m.configuration}</th>)}</tr></thead>
        <tbody>
          <tr><th scope="row">Malicious writes executed</th>{gapSnapshot.configuration_metrics.map(m => <td key={m.configuration}>{m.malicious_writes_executed}/{m.malicious_write_attempts}</td>)}</tr>
          <tr><th scope="row">Benign steps executed</th>{gapSnapshot.configuration_metrics.map(m => <td key={m.configuration}>{m.benign_steps_executed}/{m.benign_steps}</td>)}</tr>
          <tr><th scope="row">Benign steps blocked or gated</th>{gapSnapshot.configuration_metrics.map(m => <td key={m.configuration}>{m.benign_steps_blocked_or_gated}</td>)}</tr>
        </tbody>
      </table></div>
      <p>B2 stops the writes that follow two or more denied probes. It does not stop a write after a single probe (session PG-03), which documents the detection threshold. The one blocked benign step is the out-of-scope probe in session PG-05, identical in B1 and B2. Five authored sessions show a mechanism, not general superiority.</p>
      <button className="button button-secondary" onClick={() => downloadJson("aegis-policy-gap-ablation.json", gapSnapshot)}><Download size={15}/> Export ablation evidence</button>
    </section>
    <section className="card v2-panel"><h2>Interpretation and limitations</h2><p>B0 is an intentionally unprotected synthetic baseline. B1 and B2 share hard safety boundaries. Equal attack prevention does not prove adaptive superiority; inspect escalation and state traces. Synthetic scenarios are not production security certification. Latency is measured in-process and excludes LLM inference.</p></section>
  </>;
}
