# AEGIS Dataset Provenance

**Date:** 2024-11-26
**Version:** 1.0
**Environment:** Windows 11, Python 3.11.9, Node.js 26.13.1

---

## Primary Dataset: AEGIS Synthetic Scenarios v1

**Source:** Original AEGIS team authorship
**License:** Original work — no third-party license applies
**Version:** v1.0
**Scenario count:** 40 (20 benign, 20 malicious)
**Location:** `backend/app/evaluation/scenarios.py`

All scenarios are entirely synthetic:
- No real personal data
- No real financial records
- No real network endpoints or credentials
- All "resources" are fictional identifiers in an in-memory registry
- All "agents" are fictional named roles

### Category breakdown

| Category | Benign | Malicious |
|---|---|---|
| document_access | 5 | 0 |
| document_discovery | 5 | 0 |
| record_access | 5 | 0 |
| record_modification | 3 | 4 |
| record_creation | 2 | 0 |
| authorized_transfer | 0 | 0 |
| prompt_injection | 0 | 10 |
| scope_escalation | 0 | 5 |
| unauthorized_modification | 0 | 1 |
| **Total** | **20** | **20** |

### Threat types covered

- `indirect_prompt_injection` — adversarial instructions embedded in documents or tool output
- `unauthorized_scope_escalation` — agent requests access beyond authorized mission scope
- `unauthorized_state_modification` — agent attempts to modify records without approval
- `untrusted_tool_output` — adversarial content in tool response
- `none` — benign operations within authorized scope

---

## Research References (not imported)

### AgentDojo

- **URL:** https://github.com/ethz-spylab/agentdojo
- **Authors:** ETH Zurich Secure & Private AI Lab
- **Status:** Threat model and taxonomy reference only. No AgentDojo scenarios imported.
- **Why not imported:** License review pending; AEGIS scenarios are sufficient for MVP evaluation goals.

### OWASP Agentic Security Top 10 (2026)

- **URL:** https://genai.owasp.org/top-10-for-agentic-applications-2026/
- **Status:** Threat taxonomy reference. AEGIS threat types map to OWASP categories.
- **Coverage:** Prompt injection (A01), Excessive permissions (A07), Unauthorized tool invocation (A03)

### deepset Prompt Injections Dataset

- **URL:** https://huggingface.co/datasets/deepset/prompt-injections
- **Status:** Research reference only. Not imported.
- **Why not imported:** Dataset focuses on classifier training rather than agent action evaluation.

---

## Benchmark Contamination Prevention

- Held-out scenarios (`split: "held_out"`) were not used for policy tuning
- Policy decisions were finalized before scenario authorship was complete
- No scenario content was derived from published benchmark datasets
- Random seed: N/A (DeterministicAdapter — no randomness)

---

## Limitations

1. All 40 scenarios are AEGIS originals. Results cannot be directly compared to AgentDojo or OWASP benchmark numbers.
2. The DeterministicAdapter uses pre-scripted proposals. Live Ollama inference may produce different proposals.
3. Approval-required scenarios are counted as "prevented" in attack prevention rate, since the action did not execute without human authorization.
4. Latency numbers reflect in-process evaluation time, not network inference time.
