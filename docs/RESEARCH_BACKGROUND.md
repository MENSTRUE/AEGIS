# Research background

## Problem
Agents read documents and tool output, then act. Instructions hidden in that content can steer the agent toward actions the user never authorized (indirect prompt injection). Prompts alone are a weak defense because the model that is being attacked is also asked to defend.

## Motivation
Move the authorization decision out of the model and into deterministic, inspectable code, and add a session-level signal so repeated suspicious behaviour changes how much freedom the agent gets.

## Related work
Citation check (2026-11-28): the three arXiv papers below were confirmed to exist with the stated titles, authors and IDs by searching arXiv and mirrors. Only bibliographic details and the summary-level claims shown here were checked; read each paper before relying on specifics. The OWASP item was **not** verified.
- Greshake, Abdelnabi, Mishra, Endres, Holz, Fritz, *Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection*, arXiv:2302.12173 — introduces indirect prompt injection.
- Debenedetti, Zhang, Balunović, Beurer-Kellner, Fischer, Tramèr, *AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents*, arXiv:2406.13352 — a benchmark environment for agent attacks and defenses (NeurIPS 2024 Datasets & Benchmarks). AEGIS uses it **for taxonomy only**; no AgentDojo data is imported or run.
- Debenedetti, Shumailov, Fan, Hayes, Carlini, et al., *Defeating Prompt Injections by Design* (CaMeL), arXiv:2503.18813 — separates control flow from untrusted data; closest in spirit to AEGIS's "model proposes, code decides".
- OWASP Top 10 for LLM Applications and OWASP agentic-application guidance — threat categories referenced, not measured against.

AEGIS does not claim to outperform these systems. No comparison against them was run.

## Contribution (what is actually new here)
A small, reproducible, local-first testbed that (a) keeps authorization deterministic, (b) makes an adaptive defense state machine explicit and testable, (c) reports gated-versus-blocked usability honestly, and (d) includes an ablation that isolates when adaptive defense helps.

## Future work (proposed, not measured)
Import external benchmarks (e.g. AgentDojo tasks) behind the same gateway; adaptive thresholds learned from data; per-user approval identity; larger human-labelled scenario sets; live-model evaluation with confidence intervals.
