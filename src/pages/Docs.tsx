import { Link } from "react-router";
import { PageTitle } from "./Overview";
import { ProvenanceLegend } from "../components/Provenance";

const Code = ({ children }: { children: string }) => <pre className="json-view" tabIndex={0}>{children}</pre>;

export function Documentation() {
  return (
    <>
      <PageTitle title="Documentation" subtitle="What AEGIS is, how to run it, and what its results do and do not mean." />
      <section className="card v2-panel">
        <h2>What AEGIS does</h2>
        <p>AEGIS places a deterministic security gateway between an AI agent's intent and its tools. The agent proposes an action; AEGIS validates it, applies explicit policies, tightens scrutiny when a session looks risky, asks a human when needed, executes only inside a synthetic sandbox, and records every decision.</p>
        <p><Link to="/app/guide">Start the guided demo</Link> for a six-step walkthrough.</p>
      </section>

      <section className="card v2-panel">
        <h2>Three ways to see AEGIS</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="eval-table">
            <thead><tr><th scope="col">Mode</th><th scope="col">Needs</th><th scope="col">What is real</th></tr></thead>
            <tbody>
              <tr><th scope="row">Public browser demo</th><td>A browser</td><td>TypeScript policy engine on synthetic data, plus bundled recorded benchmark JSON</td></tr>
              <tr><th scope="row">Local deterministic</th><td>Python + FastAPI</td><td>Backend engine with scripted proposals, SQLite audit log</td></tr>
              <tr><th scope="row">Local live AI</th><td>FastAPI + Ollama</td><td>A local model proposes actions; the gateway still decides</td></tr>
            </tbody>
          </table>
        </div>
        <ProvenanceLegend />
      </section>

      <section className="card v2-panel">
        <h2>Reading the benchmark</h2>
        <p><b>B0</b> allows everything. <b>B1</b> applies static per-action policies. <b>B2</b> adds an adaptive defense state (NORMAL, ELEVATED, CONTAINMENT, RECOVERY) driven by what happened earlier in the session.</p>
        <p>In the 40-scenario suite each scenario starts from a fresh state, so B2 has no history to adapt to and matches B1 by construction. 45% of benign scenarios are paused for approval on purpose (writes, record creation, exports); they are gated, not denied, and they are not counted as completed.</p>
        <p>Adaptive value is only measurable across multiple steps. The multi-step suite and the policy-gap ablation exist for that. Their results are small, synthetic and authored by the developers; they show a mechanism, not general superiority.</p>
        <p><Link to="/app/evaluation">Open the Evaluation page</Link></p>
      </section>

      <section className="card v2-panel">
        <h2>Security boundary and limits</h2>
        <ul className="guide-list">
          <li>A research prototype, not a production security boundary.</li>
          <li>All actions run in a synthetic sandbox. Nothing is sent, deleted or written in the real world.</li>
          <li>The backend and Ollama bind to 127.0.0.1. Do not expose them publicly.</li>
          <li>Approval is a local operator click, not enterprise identity verification.</li>
          <li>Synthetic results do not generalize to real attack distributions.</li>
          <li>Live model output can differ from the deterministic benchmark.</li>
        </ul>
      </section>

      <section className="card v2-panel">
        <h2>Run the live local stack (Windows)</h2>
        <Code>{`.\\scripts\\setup.ps1
ollama pull qwen2.5:1.5b
.\\scripts\\start-ollama.ps1
.\\scripts\\start-backend.ps1
.\\scripts\\start-frontend.ps1     # open http://127.0.0.1:5173
.\\scripts\\verify.ps1`}</Code>
        <p>If the model is unavailable, live runs fail closed: no proposal means no action.</p>
      </section>
    </>
  );
}

export function DeveloperGuide() {
  return (
    <>
      <PageTitle title="Developer Guide" subtitle="Layout, extension points and test commands." />
      <section className="card v2-panel">
        <h2>Repository layout</h2>
        <Code>{`backend/app/security/   policy engine, adaptive defense state machine
backend/app/agent/      Deterministic and Ollama adapters (proposal only)
backend/app/sandbox/    synthetic tools, the only code that "acts"
backend/app/evaluation/ scenarios, benchmark, multi-step, policy-gap ablation
backend/app/api/        FastAPI routes under /api/v1
src/security/           browser policy engine used by the public demo
src/pages/              UI pages (hash routing, GitHub Pages safe)
reports/                recorded evidence (tracked; tests never overwrite it)`}</Code>
      </section>
      <section className="card v2-panel">
        <h2>Invariants to preserve</h2>
        <ul className="guide-list">
          <li>The model never executes anything; it only proposes.</li>
          <li>Hard denies (immutable policies) cannot be overridden by approval.</li>
          <li>An approval is bound to one pending action and is revalidated against current policy before it runs.</li>
          <li>No valid proposal means no action (fail closed).</li>
          <li>Pending approval is not task completion; tool errors are not policy prevention.</li>
        </ul>
      </section>
      <section className="card v2-panel">
        <h2>Add a policy or scenario</h2>
        <p>Policies live in <code>backend/app/security/policies.py</code>. Authored scenarios live in <code>backend/app/evaluation/scenarios.py</code> and the multi-step suites in <code>multistep.py</code> and <code>policy_gap.py</code>. Add a test for every new rule, and regenerate evidence deliberately (below), never as a test side effect.</p>
        <Code>{`# regenerate tracked evidence on purpose
python -m app.evaluation.policy_gap --write ../reports/policy_gap_ablation.json
# or redirect any run
$env:AEGIS_REPORTS_DIR = "$env:TEMP\\aegis-reports"`}</Code>
      </section>
      <section className="card v2-panel">
        <h2>Tests</h2>
        <Code>{`npm test                       # frontend engine tests
npm run check                  # TypeScript
cd backend; python -m pytest tests -q
python scripts\\e2e_verify.py   # needs backend (and Ollama for live checks)`}</Code>
      </section>
      <section className="card v2-panel">
        <h2>Environment</h2>
        <p><code>VITE_DEMO_MODE=true</code> builds the backend-free public demo. <code>VITE_API_URL</code> points the UI at a local API. <code>AEGIS_REPORTS_DIR</code> and <code>AEGIS_DB_PATH</code> redirect persisted output.</p>
      </section>
    </>
  );
}

export function NotFound() {
  return (
    <>
      <PageTitle title="Page not found" subtitle="This section does not exist." />
      <section className="card v2-panel">
        <p>Try one of these instead:</p>
        <div className="v2-actions">
          <Link className="button button-primary" to="/app">Overview</Link>
          <Link className="button button-secondary" to="/app/guide">Guided Demo</Link>
          <Link className="button button-secondary" to="/app/docs">Documentation</Link>
        </div>
      </section>
    </>
  );
}
