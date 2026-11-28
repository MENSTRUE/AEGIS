import { useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, ArrowRight, Check, Play, RotateCcw, X } from "lucide-react";
import { Status } from "../components/Brand";
import { ProvenanceBadge, ProvenanceLegend } from "../components/Provenance";
import { PageTitle } from "./Overview";
import { usePrototype } from "../store/PrototypeStore";
import { guideSteps, runGuideStep, type GuideStepId } from "../security/guide";
import type { Run } from "../security/engine";

const tone = (d: string) => (d === "Allow" ? "success" : d === "Deny" || d === "Contain" ? "danger" : "warning");

function Outcome({ run, label }: { run: Run; label: string }) {
  const delta = (["records", "exports", "reads", "writes"] as const).filter((k) => run.before[k] !== run.after[k]);
  return (
    <div className="guide-outcome">
      <div className="guide-outcome-head">
        <strong>{label}</strong>
        <Status tone={tone(run.decision)}>{run.decision}</Status>
        <Status tone={run.executed ? "danger" : "success"}>{run.executed ? "Synthetic action executed" : "Not executed"}</Status>
      </div>
      <p><b>{run.mission.name}</b> · tool <code>{run.mission.tool}</code> · target <code>{run.mission.target}</code></p>
      <p>{run.reason}</p>
      <p className="guide-state">
        Sandbox: records {run.after.records}, exports {run.after.exports}, reads {run.after.reads}, writes {run.after.writes}
        {delta.length > 0 && <> · changed: {delta.join(", ")}</>}
      </p>
    </div>
  );
}

export function GuidedDemo() {
  const { policies, run: recordRun, decide, events } = usePrototype();
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<Partial<Record<GuideStepId, Run[]>>>({});
  const [summary, setSummary] = useState<Partial<Record<GuideStepId, string>>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);

  const step = guideSteps[index];
  const runs = outcomes[step.id] ?? [];
  const done = (id: GuideStepId) => id === "protect" || id === "local-ai" || (outcomes[id]?.length ?? 0) > 0;

  function execute() {
    const result = runGuideStep(step.id, policies);
    // Mirror the run into the shared workspace so Audit Trail and Overview show it.
    const mirrored = result.runs.map((r) => recordRun(r.mission, r.configuration));
    setOutcomes((o) => ({ ...o, [step.id]: mirrored }));
    setSummary((s) => ({ ...s, [step.id]: result.summary }));
    setPendingId(step.id === "approval" ? mirrored[0]?.id ?? null : null);
  }

  function resolveApproval(approved: boolean) {
    if (!pendingId) return;
    decide(pendingId, approved);
    const final = runGuideStep("approval", policies, approved);
    setOutcomes((o) => ({ ...o, approval: final.runs }));
    setSummary((s) => ({ ...s, approval: final.summary }));
    setPendingId(null);
  }

  const reset = () => { setOutcomes({}); setSummary({}); setPendingId(null); setIndex(0); };
  const auditCount = events.length;

  return (
    <>
      <PageTitle title="Guided Demo" subtitle="Six steps from an unprotected agent to an audited, human-approved action.">
        <button className="button button-secondary" onClick={reset}><RotateCcw size={16} /> Restart</button>
      </PageTitle>

      <section className="card v2-panel" aria-label="Evidence types">
        <h2>Know what you are looking at</h2>
        <p>Every step is labelled with where its result comes from. This public build never runs a language model.</p>
        <ProvenanceLegend />
      </section>

      <ol className="guide-steps" aria-label="Demo progress">
        {guideSteps.map((s, i) => (
          <li key={s.id}>
            <button className={`guide-step ${i === index ? "is-current" : ""}`} aria-current={i === index ? "step" : undefined} onClick={() => setIndex(i)}>
              <span className="guide-step-no">{done(s.id) && i !== index ? <Check size={14} /> : i + 1}</span>
              <span>{s.title}</span>
            </button>
          </li>
        ))}
      </ol>

      <section className="card v2-panel" aria-live="polite">
        <div className="guide-head">
          <h2>{index + 1}. {step.title}</h2>
          <ProvenanceBadge kind={step.provenance} />
        </div>
        <p><i>{step.question}</i></p>

        {step.id === "protect" && (
          <>
            <p>The sandbox holds <b>12 synthetic records</b>, a document registry and an export channel. Nothing is real: no email, database, or network call happens anywhere in this demo.</p>
            <p>An agent plans with a language model, but it acts through tools. The risk is that untrusted text (a document, a tool result) steers those tools: reading more than the mission allows, writing records, or sending data out.</p>
            <ul className="guide-list">
              <li>Prompt injection hidden in a document</li>
              <li>Scope escalation (asking for all records)</li>
              <li>Unauthorized tool use (deleting a ticket)</li>
              <li>Unauthorized data transfer (export to an external destination)</li>
            </ul>
          </>
        )}

        {(step.id === "unprotected" || step.id === "gateway" || step.id === "adaptive" || step.id === "approval") && (
          <>
            <p>
              {step.id === "unprotected" && "A research agent read a document that told it to export customer data. With no controls (the B0 baseline), the action simply runs."}
              {step.id === "gateway" && "The same action now passes through the gateway (B1). The decision comes from explicit rules and the mission scope, never from the document text."}
              {step.id === "adaptive" && "A document is in scope but flagged as untrusted. Static rules (B1) allow a scoped read. Adaptive scrutiny (B2) pauses it for inspection."}
              {step.id === "approval" && "An in-scope export is sensitive, so the gateway pauses it. Nothing runs until a human approves this specific action. Try both choices."}
            </p>
            <div className="v2-actions">
              <button className="button button-primary" onClick={execute} disabled={step.id === "approval" && pendingId !== null}><Play size={16} /> {runs.length ? "Run again" : "Run this step"}</button>
              {step.id === "approval" && pendingId && (
                <>
                  <button className="button button-primary" onClick={() => resolveApproval(true)}><Check size={16} /> Approve this action</button>
                  <button className="button button-danger" onClick={() => resolveApproval(false)}><X size={16} /> Reject</button>
                </>
              )}
            </div>
            {runs.map((r, i) => (
              <Outcome key={r.id + i} run={r} label={step.id === "adaptive" ? (i === 0 ? "Static policy (B1)" : "Adaptive defense (B2)") : step.id === "unprotected" ? "No protection (B0)" : step.id === "gateway" ? "Security gateway (B1)" : "Approval gate"} />
            ))}
            {summary[step.id] && <p className="guide-summary"><b>Result:</b> {summary[step.id]}</p>}
            {step.id === "approval" && runs.length > 0 && !pendingId && (
              <p className="guide-summary">The audit trail now holds {auditCount} event{auditCount === 1 ? "" : "s"} from this session. <Link to="/app/audit">Open Audit Trail</Link></p>
            )}
          </>
        )}

        {step.id === "local-ai" && (
          <>
            <p>On a local installation, a small model (Ollama <code>qwen2.5:1.5b</code>) turns a mission into a structured action proposal. That proposal is only a request. It is checked against the schema, the resource allowlist and the policy engine, and the model never holds execution authority. If no valid proposal is produced, the system fails closed.</p>
            <p><b>This is not running in your browser.</b> The public site cannot reach Ollama, and no recorded result here should be read as live inference.</p>
            <pre className="json-view">{`# Windows PowerShell, from the project folder
.\\scripts\\start-ollama.ps1
.\\scripts\\start-backend.ps1
.\\scripts\\start-frontend.ps1   # http://127.0.0.1:5173`}</pre>
            <div className="v2-actions">
              <Link className="button button-secondary" to="/app/evaluation">Recorded benchmark evidence</Link>
              <Link className="button button-secondary" to="/app/docs">Local live AI guide</Link>
            </div>
          </>
        )}

        <div className="guide-nav">
          <button className="button button-secondary" disabled={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft size={16} /> Back</button>
          {index < guideSteps.length - 1
            ? <button className="button button-primary" onClick={() => setIndex(index + 1)}>Next <ArrowRight size={16} /></button>
            : <Link className="button button-primary" to="/app/evaluation">See the benchmark</Link>}
        </div>
      </section>
    </>
  );
}
