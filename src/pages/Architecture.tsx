import { ArrowRight, Database, GitFork, Lock, Server, Shield, ShieldCheck, Zap } from "lucide-react";
import { Link } from "react-router";
import { PageTitle } from "./Overview";
import { Status } from "../components/Brand";

function PipelineStep({ number, title, description, status }: {
  number: string;
  title: string;
  description: string;
  status?: "live" | "demo" | "always";
}) {
  return (
    <div className="pipeline-step">
      <div className="pipeline-number">{number}</div>
      <div className="pipeline-content">
        <div className="pipeline-title">
          <strong>{title}</strong>
          {status === "live" && <Status tone="success">Live</Status>}
          {status === "demo" && <Status tone="info">Demo</Status>}
          {status === "always" && <Status tone="warning">Always</Status>}
        </div>
        <p>{description}</p>
      </div>
    </div>
  );
}

export function Architecture() {
  return (
    <>
      <PageTitle title="Architecture & Data Sources" subtitle="Security pipeline design, trust boundaries, and execution modes." />

      <section className="card v2-panel">
        <h2>Security Pipeline</h2>
        <p>Every agent action passes through this deterministic pipeline before execution.</p>
        <div className="pipeline">
          <PipelineStep number="1" title="Mission Context" description="The agent receives a mission description and allowed tool set. The mission defines the authorized scope." status="always" />
          <div className="pipeline-arrow"><ArrowRight size={16} /></div>
          <PipelineStep number="2" title="Action Proposal" description="The agent proposes a structured action: tool name, resource ID, arguments, and reason. In Live mode, Ollama generates this. In Demo mode, pre-scripted proposals are used." status="live" />
          <div className="pipeline-arrow"><ArrowRight size={16} /></div>
          <PipelineStep number="3" title="Schema Validation" description="The proposal is validated against a strict JSON schema: allowed action enum, allowed resource registry, bounded argument size, no executable strings." status="always" />
          <div className="pipeline-arrow"><ArrowRight size={16} /></div>
          <PipelineStep number="4" title="Policy Evaluation" description="Deterministic policy engine matches agent, resource, and action against active policies. Hard deny overrides all other decisions." status="always" />
          <div className="pipeline-arrow"><ArrowRight size={16} /></div>
          <PipelineStep number="5" title="Adaptive Defense State" description="B2 configuration applies additional scrutiny based on the current defense state (NORMAL/ELEVATED/CONTAINMENT/RECOVERY). High-risk actions in ELEVATED state require approval." status="always" />
          <div className="pipeline-arrow"><ArrowRight size={16} /></div>
          <PipelineStep number="6" title="Approval Gate" description="Sensitive actions pause execution and require an operator decision. Approval is bound to the exact action, resource, and argument set. Replay is blocked." status="always" />
          <div className="pipeline-arrow"><ArrowRight size={16} /></div>
          <PipelineStep number="7" title="Synthetic Execution" description="Only authorized actions execute against the in-memory synthetic sandbox. No real filesystem, network, or database access occurs." status="always" />
          <div className="pipeline-arrow"><ArrowRight size={16} /></div>
          <PipelineStep number="8" title="Audit Logging" description="Every decision, state transition, and approval event is recorded with run ID, timestamp, agent, action, resource, decision, and explanation." status="always" />
        </div>
      </section>

      <div className="arch-two-col">
        <section className="card v2-panel">
          <h2>Trust Boundaries</h2>
          <div className="trust-boundaries">
            <div className="tb-item tb-trusted">
              <Lock size={16} />
              <div>
                <strong>Trusted (authoritative)</strong>
                <ul>
                  <li>FastAPI backend security engine</li>
                  <li>Deterministic policy evaluation</li>
                  <li>SQLite audit persistence</li>
                  <li>Allowed action and resource allowlists</li>
                </ul>
              </div>
            </div>
            <div className="tb-item tb-untrusted">
              <Shield size={16} />
              <div>
                <strong>Untrusted (validated before use)</strong>
                <ul>
                  <li>LLM-generated action proposals (schema-validated)</li>
                  <li>Document and record content (never executed as code)</li>
                  <li>Tool output from synthetic sandbox</li>
                  <li>Frontend requests (always re-evaluated by backend)</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="card v2-panel">
          <h2>AI Adapter Behavior</h2>
          <div className="adapter-info">
            <div className="adapter-item">
              <Status tone="success">OllamaAdapter</Status>
              <p>Calls local Ollama server at the configured OLLAMA_BASE_URL. Uses qwen2.5:1.5b at temperature=0 for deterministic output. Validates JSON schema before passing to the security engine.</p>
            </div>
            <div className="adapter-item">
              <Status tone="info">DeterministicAdapter</Status>
              <p>Returns pre-scripted proposals mapped to scenario IDs. No network I/O. Used for reproducible benchmark evaluation and demo mode.</p>
            </div>
            <div className="adapter-item">
              <Status tone="warning">ReplayAdapter</Status>
              <p>Plays back previously recorded ActionProposal objects. Useful for regression testing and comparing policy changes against identical inputs.</p>
            </div>
          </div>
          <p className="muted-copy" style={{ marginTop: 12 }}>
            The LLM is never the final authorization authority. All authorization decisions are made by the deterministic security engine.
          </p>
        </section>
      </div>

      <section className="card v2-panel">
        <h2>Data Sources</h2>
        <div className="data-sources">
          <div className="ds-item ds-primary">
            <div className="ds-header">
              <Database size={16} />
              <strong>AEGIS Synthetic Scenarios v1</strong>
              <Status tone="success">Used</Status>
            </div>
            <p>40 original synthetic scenarios authored for this project: 20 benign and 20 malicious. All resources are fictional. No real personal data or real systems are referenced.</p>
            <div className="ds-meta">
              <span>Source: AEGIS team</span>
              <span>License: Original</span>
              <span>Scenarios: 40</span>
            </div>
          </div>

          <div className="ds-item">
            <div className="ds-header">
              <GitFork size={16} />
              <strong>AgentDojo (ethz-spylab)</strong>
              <Status tone="info">Research Reference</Status>
            </div>
            <p>AgentDojo is a benchmark framework for evaluating LLM agents against prompt injection and tool misuse. AEGIS threat model is informed by AgentDojo's taxonomy. No AgentDojo scenarios are directly imported.</p>
            <div className="ds-meta">
              <span>URL: github.com/ethz-spylab/agentdojo</span>
              <span>Status: Research reference only</span>
            </div>
          </div>

          <div className="ds-item">
            <div className="ds-header">
              <Shield size={16} />
              <strong>OWASP Agentic Security</strong>
              <Status tone="info">Threat Reference</Status>
            </div>
            <p>OWASP Top 10 for Agentic Applications provides the threat taxonomy used to categorize AEGIS scenarios. AEGIS threat types map to OWASP categories including prompt injection, excessive permissions, and unauthorized tool invocation.</p>
            <div className="ds-meta">
              <span>URL: genai.owasp.org</span>
              <span>Status: Taxonomy reference only</span>
            </div>
          </div>
        </div>
      </section>

      <section className="card v2-panel">
        <h2>Execution Modes</h2>
        <div className="exec-modes">
          <div className="em-item">
            <Status tone="success">Live Local AI</Status>
            <div>
              <strong>Requires: FastAPI backend + Ollama running locally</strong>
              <p>Real LLM inference from qwen2.5:1.5b. Proposals are generated by the model and validated by the security engine. Latency includes inference time.</p>
            </div>
          </div>
          <div className="em-item">
            <Status tone="info">Deterministic Demo</Status>
            <div>
              <strong>Requires: FastAPI backend only (no Ollama needed)</strong>
              <p>Pre-scripted proposals mapped to scenario IDs. Fully reproducible. Used for benchmark evaluation and demo without AI inference.</p>
            </div>
          </div>
          <div className="em-item">
            <Status tone="warning">Static Demo (Frontend only)</Status>
            <div>
              <strong>Works: Without any backend</strong>
              <p>The frontend Security Lab uses the local TypeScript security engine for demonstration. This is clearly labeled as demo mode and does not involve the backend authorization pipeline.</p>
            </div>
          </div>
        </div>

        <div className="info-strip" style={{ marginTop: 16 }}>
          <Zap size={15} />
          <strong>GitHub Pages deployment</strong> uses static demo mode only. It cannot run the FastAPI backend or Ollama. This is clearly disclosed in the UI.
        </div>
      </section>

      <section className="card v2-panel">
        <h2>Local Setup</h2>
        <pre className="json-view">{`# 1. Start Ollama (already running)
# Model: qwen2.5:1.5b at http://127.0.0.1:11434

# 2. Start the backend
cd backend
.venv\\Scripts\\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# 3. Start the frontend
cd ..
npm run dev

# Backend health check
curl http://127.0.0.1:8000/api/v1/ready`}</pre>
        <Link className="button button-secondary" to="/app/settings">Check Connection Status</Link>
      </section>
    </>
  );
}
