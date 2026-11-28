import { Status } from "./Brand";
import { provenanceLabels, type Provenance } from "../security/guide";

const tones: Record<Provenance, "info" | "teal" | "warning" | "muted"> = {
  "browser-simulation": "info",
  "recorded-benchmark": "teal",
  "backend-deterministic": "muted",
  "live-local-ai": "warning",
};

/** Evidence-type badge: tells the viewer exactly where a result came from. */
export function ProvenanceBadge({ kind }: { kind: Provenance }) {
  const meta = provenanceLabels[kind];
  return (
    <span title={meta.detail}>
      <Status tone={tones[kind]}>{meta.label}</Status>
    </span>
  );
}

export function ProvenanceLegend() {
  return (
    <dl className="prov-legend" aria-label="Evidence types">
      {(Object.keys(provenanceLabels) as Provenance[]).map((k) => (
        <div key={k}>
          <dt><ProvenanceBadge kind={k} /></dt>
          <dd>{provenanceLabels[k].detail}</dd>
        </div>
      ))}
    </dl>
  );
}
