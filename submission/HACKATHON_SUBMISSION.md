# AEGIS — submission description

**Tagline:** Trust the mission. Verify every action.

**One line:** AEGIS is a local-first security gateway that lets an AI agent *propose* actions while deterministic policy, adaptive containment and human approval decide what actually runs.

## Problem
Agents act on untrusted text. A hidden instruction in a document can make an agent read too much, write records or send data out. Asking the same model to police itself is fragile.

## Solution
Every proposal passes schema checks, allowlists, a deterministic policy engine and an adaptive defense state (NORMAL → ELEVATED → CONTAINMENT → RECOVERY). Sensitive actions wait for a human; approvals are single-use, expiring and revalidated. Everything executes in a synthetic sandbox and is audited.

## What works today
- FastAPI + SQLite backend, React UI, local Ollama `qwen2.5:1.5b` integration with fail-closed proposals
- 40 authored scenarios, 120 deterministic trials: attack prevention B0 0% → B1/B2 100%
- Honest usability view: 55% of benign tasks complete unaided, 45% are paused for approval (not denied)
- Policy-gap ablation: with write rules removed, B2 lets 1 of 3 malicious writes through versus 3 of 3 for static policy; one case documents the detection limit
- Public GitHub Pages demo with a guided walkthrough; every result is labelled by origin
- 86 backend tests, 11 frontend tests, TypeScript clean, production build

## What it is not
Not a production security boundary; synthetic data only; scenarios authored by us; approvals are not identity-verified.

## Cost and stack
Rp0 / $0 ongoing: FastAPI, SQLite, React, TypeScript, Vite, Tailwind, Ollama. No paid APIs.

## Links
Repository: https://github.com/MENSTRUE/AEGIS · Demo: https://menstrue.github.io/AEGIS/ (after Pages deploy)
