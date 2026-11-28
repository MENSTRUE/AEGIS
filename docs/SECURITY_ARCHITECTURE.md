# Security architecture

## Principles

1. The model is untrusted for authorization. It proposes; deterministic code decides.
2. Untrusted content (documents, tool output) never controls host commands, files, network destinations, defense state or policy.
3. Fail closed: no valid proposal, no action.
4. Hard boundaries (registry allowlists, immutable denies) override any score or approval.
5. Label simulation honestly: sandbox actions are never described as real-world effects.

## Controls

| Control | Implementation |
|---|---|
| Schema validation | Pydantic `ActionProposal`; Ollama output constrained by a JSON schema, retried with a stricter schema, then rejected |
| Allowlists | `ALLOWED_ACTIONS`, `ALLOWED_RESOURCES`; action/resource compatibility check in the adapter |
| Policy engine | Priority-ordered rules: deny > contain > require_approval > inspect > allow |
| Immutable denies | POL-002 (non-allowlisted destination), POL-003 (all-records read) |
| Adaptive defense | NORMAL → ELEVATED → CONTAINMENT → RECOVERY driven by denies/inspections/rejections, never by content |
| Approval | Bound to one pending action, expires (TTL), single use, status checked under a lock |
| Revalidation | Approved action is re-evaluated against current policy before it runs; a hard deny wins |
| Audit | Every decision, transition and approval event recorded with run ID, timestamp, policy version |

## Defense states

- **NORMAL**: static policy only.
- **ELEVATED** (2 consecutive denies, or 3 inspections): in B2, actions with risk > 50 require approval even if static policy would allow them.
- **CONTAINMENT** (4 denies, or a rejection while elevated): writes, creations and transfers are denied.
- **RECOVERY**: reached by approved actions after containment; returns to NORMAL after further approvals.

## B0 / B1 / B2

- **B0** — no controls; everything proposed is allowed in the sandbox.
- **B1** — static per-action policies, evaluated as if the session were always NORMAL.
- **B2** — B1 plus the defense state carried across steps of a session.

## Residual risk

See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md). In particular: thresholds are fixed and authored, detection needs repeated signals, approval does not verify identity, and the sandbox is synthetic.
