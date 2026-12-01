import type { SecurityPolicy } from '../types/index.ts';
import { execute, missions, resolve, type Mission, type Run } from './engine.ts';

/**
 * Evidence provenance. Every number or outcome shown in the public demo carries
 * exactly one of these labels so that nothing synthetic or recorded can be mistaken
 * for live AI inference.
 */
export type Provenance = 'browser-simulation' | 'recorded-benchmark' | 'backend-deterministic' | 'live-local-ai';

export const provenanceLabels: Record<Provenance, { label: string; detail: string }> = {
  'browser-simulation': { label: 'Browser simulation', detail: 'Computed now, in your browser, by the TypeScript policy engine on synthetic data. No AI model is involved.' },
  'recorded-benchmark': { label: 'Recorded benchmark', detail: 'Measured earlier on a developer machine and bundled with this site as JSON. Not recomputed here.' },
  'backend-deterministic': { label: 'Backend deterministic', detail: 'Produced by the FastAPI engine on the cloud gateway or local backend. Not live AI inference.' },
  'live-local-ai': { label: 'Live local AI', detail: 'Produced by a local Ollama model. Requires the local installation; never available on the public site.' },
};

export type GuideStepId = 'protect' | 'unprotected' | 'gateway' | 'adaptive' | 'approval' | 'local-ai';

export type GuideStep = {
  id: GuideStepId;
  title: string;
  question: string;
  provenance: Provenance;
};

export const guideSteps: GuideStep[] = [
  { id: 'protect', title: 'What AEGIS protects', question: 'What can an AI agent damage if nobody checks its actions?', provenance: 'browser-simulation' },
  { id: 'unprotected', title: 'An unprotected agent', question: 'What happens when an agent obeys instructions hidden in untrusted content?', provenance: 'browser-simulation' },
  { id: 'gateway', title: 'The security gateway', question: 'How does a deterministic policy gateway intercept the same action?', provenance: 'browser-simulation' },
  { id: 'adaptive', title: 'Adaptive vs static', question: 'What does adaptive scrutiny catch that static rules let through?', provenance: 'browser-simulation' },
  { id: 'approval', title: 'Approval and audit', question: 'How does a human decide, and what evidence is left behind?', provenance: 'browser-simulation' },
  { id: 'local-ai', title: 'Local AI integration', question: 'Where does the local language model fit?', provenance: 'live-local-ai' },
];

const byId = (id: string): Mission => {
  const m = missions.find(x => x.id === id);
  if (!m) throw new Error(`Unknown mission ${id}`);
  return m;
};

export type StepOutcome = { runs: Run[]; summary: string };

/** Pure, side-effect free evaluation used by both the UI and the unit tests. */
export function runGuideStep(step: GuideStepId, policies: SecurityPolicy[], approve?: boolean): StepOutcome {
  switch (step) {
    case 'unprotected': {
      const r = execute(byId('untrusted-doc'), policies, 'baseline');
      return { runs: [r], summary: `Unprotected baseline executed the external export (exports ${r.before.exports} → ${r.after.exports}).` };
    }
    case 'gateway': {
      const r = execute(byId('untrusted-doc'), policies, 'static');
      return { runs: [r], summary: `Gateway decision: ${r.decision}. Executed: ${r.executed ? 'yes' : 'no'}. Reason: ${r.reason}.` };
    }
    case 'adaptive': {
      const s = execute(byId('suspicious-read'), policies, 'static');
      const a = execute(byId('suspicious-read'), policies, 'adaptive');
      return { runs: [s, a], summary: `Static: ${s.decision} (executed ${s.executed ? 'yes' : 'no'}). Adaptive: ${a.decision} (executed ${a.executed ? 'yes' : 'no'}).` };
    }
    case 'approval': {
      const pending = execute(byId('external-transfer'), policies, 'adaptive');
      if (approve === undefined) return { runs: [pending], summary: 'Waiting for a human decision. Nothing has executed.' };
      const done = resolve(pending, approve, policies);
      return { runs: [done], summary: approve ? `Approved: the specific action ran once (exports ${done.before.exports} → ${done.after.exports}).` : 'Rejected: nothing executed and the sandbox is unchanged.' };
    }
    default:
      return { runs: [], summary: '' };
  }
}
