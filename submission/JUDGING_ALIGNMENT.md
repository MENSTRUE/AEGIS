# Judging-criteria alignment

> The official criteria were not provided. This maps AEGIS to commonly used hackathon dimensions. Replace the headings with the official ones when available.

| Dimension | Where AEGIS shows it |
|---|---|
| Problem relevance | Indirect prompt injection and scope escalation in agents; `docs/THREAT_MODEL.md` |
| Technical depth | Deterministic policy engine, adaptive state machine, approval lifecycle with revalidation, schema-constrained local LLM |
| Working product | Live local stack plus public static demo; `scripts/verify.ps1` |
| Innovation | Model-proposes/code-decides gateway with session-level adaptive containment; ablation that isolates when adaptation helps |
| Evidence and rigor | Defined metrics and denominators, reproducible runs, negative result reported, no fabricated numbers |
| UX | Guided demo, provenance badges, approvals and audit views, dark/light, responsive |
| Feasibility and cost | Runs on a laptop GPU with 4 GB, zero paid services |
| Honesty about limits | `docs/KNOWN_LIMITATIONS.md`, labelled simulation vs live AI |
