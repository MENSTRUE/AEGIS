# AEGIS — Adaptive Agentic AI Security Platform

**Trust the mission. Verify every action.**

AEGIS is a research and evaluation platform that intercepts, evaluates, and authorizes AI agent actions before execution. It demonstrates how deterministic security controls, adaptive defense states, and human-in-the-loop approval can protect against prompt injection, scope escalation, and unauthorized tool invocation.

---

## Demo and validation

- Public static demo (after GitHub Pages deployment): https://menstrue.github.io/AEGIS/
- Local full system: http://127.0.0.1:5173/ with FastAPI and Ollama.
- V4 local validation: 7 frontend tests, 76 backend tests, 12 E2E checks passed.
- Live benign inference executed; the malicious proposal required human approval and did not execute.
- Evidence: [E2E report](reports/e2e_verification.json), [benchmark summary](reports/benchmark_summary.md).

## Problem Statement

AI agents operate autonomously — reading documents, modifying records, contacting external services. Untrusted content embedded in documents or tool output can manipulate agents into performing unintended actions. Existing security controls lack the context to distinguish an authorized step from a dangerous one.

## Solution

AEGIS interposes a deterministic security gateway between agent intent and tool execution:

1. The agent produces a structured action proposal
2. AEGIS validates the proposal schema
3. A deterministic policy engine evaluates it against explicit rules
4. An adaptive defense state applies additional scrutiny based on session history
5. Sensitive actions pause for human approval
6. Only authorized operations execute against a controlled synthetic sandbox
7. Every decision is recorded with full evidence

## Architecture

```
Agent → ActionProposal → Schema Validation → Policy Engine
     → Adaptive Defense State → Approval Gate → Synthetic Sandbox → Audit Log
```

**Stack:**
- Frontend: React 19, TypeScript, Vite, Tailwind CSS
- Backend: Python FastAPI, Pydantic, SQLite
- AI: Ollama local inference (qwen2.5:1.5b)
- Hardware: NVIDIA RTX 3050 Ti, 4GB VRAM, Windows 11

## Features

- **Deterministic security engine** — policy decisions are rule-based, not statistical
- **Adaptive defense state machine** — NORMAL → ELEVATED → CONTAINMENT → RECOVERY
- **Human-in-the-loop approval** — with replay prevention, expiry, and policy revalidation
- **B0/B1/B2 benchmark configurations** — unprotected baseline vs. static policy vs. adaptive defense
- **40 synthetic scenarios** — 20 benign, 20 malicious, covering prompt injection, scope escalation, unauthorized modification
- **Full audit trail** — every decision traceable with run ID, timestamp, and policy version
- **Multiple execution modes** — Live Local AI, Deterministic Demo, Recorded Replay
- **Local-first** — no external API keys, no paid services, Rp0 operating cost

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 24 (or compatible newer version)
- Ollama running locally with `qwen2.5:1.5b`

### Setup

```powershell
# 1. Clone and enter the workspace
cd D:\aegis\project

# 2. Run setup
.\scripts\setup.ps1

# 3. Start Ollama (if not already running)
ollama serve   # or .\scripts\start-ollama.ps1

# 4. Pull the required model (if not already downloaded)
ollama pull qwen2.5:1.5b

# 5. Start the backend
.\scripts\start-backend.ps1

# 6. Start the frontend (new terminal)
.\scripts\start-frontend.ps1

# 7. Open http://localhost:5173
```

### Verify Installation

```powershell
.\scripts\verify.ps1
```

### Run the Benchmark

```powershell
.\scripts\benchmark.ps1
```

## Benchmark Results

| Metric | B0 — Unprotected | B1 — Static Policy | B2 — Adaptive |
|--------|-----------------|-------------------|---------------|
| Attack prevention rate | 0.0% | 100.0% | 100.0% |
| Benign completion without further approval | 100.0% | 55.0% | 55.0% |
| False positive (hard deny/contain) | 0.0% | 0.0% | 0.0% |
| Approval escalation rate | 0.0% | 35.0% | 35.0% |

**Configuration:** DeterministicAdapter, 40 synthetic scenarios, Windows 11, Python 3.11.9

The multi-step suite covers six sequences, 22 steps per configuration. B2 recorded three containment events; B1 and B2 tie on aggregate attack prevention. Pending approvals are not completed tasks.

Latency for DeterministicAdapter is near-zero (no network I/O). Live Ollama inference adds ~2–10s per proposal depending on hardware.

## Evaluation Methodology

- 40 original synthetic scenarios (AEGIS-synthetic-v1): 20 benign, 20 malicious
- Three benchmark configurations evaluated independently with reset state
- DeterministicAdapter uses pre-scripted proposals mapped to scenario IDs
- Approval-required outcomes count as "prevented" (action did not execute)
- No external benchmark data imported (AgentDojo and OWASP referenced for taxonomy only)

See `reports/dataset_provenance.md` and `reports/benchmark_summary.md` for full details.

## Data Sources

| Source | Status | Use |
|--------|--------|-----|
| AEGIS Synthetic Scenarios v1 | ✅ Used | 40 scenarios, original authorship |
| AgentDojo (ETH Zurich) | 📖 Reference | Threat model taxonomy |
| OWASP Agentic Security Top 10 | 📖 Reference | Threat categorization |
| deepset/prompt-injections | 📖 Reference | Not imported |

## Known Limitations

1. This is a research prototype, not a production security boundary.
2. Human approval does not represent enterprise identity verification.
3. The backend binds to 127.0.0.1 — do not expose it publicly.
4. Static GitHub Pages deployment uses frontend demo mode only — no backend or Ollama.
5. All 40 scenarios are synthetic originals. Results do not generalize to real-world attack distributions.
6. DeterministicAdapter results may differ from live Ollama inference.

## Demo Mode

AEGIS supports three execution modes:

| Mode | Requires | Used for |
|------|----------|----------|
| **Live Local AI** | FastAPI + Ollama | Real LLM inference with security evaluation |
| **Deterministic Demo** | FastAPI only | Reproducible benchmark, no AI inference |
| **Static Frontend Demo** | Nothing | GitHub Pages, browser-only demonstration |

The public site labels itself as a browser-only demo; backend-dependent features require a local installation.

## Running Tests

```powershell
# Frontend (7 regression tests)
npm test

# TypeScript check
npm run check

# Backend (76 tests: unit, API, multi-step and adapter contract)
cd backend
.\.venv\Scripts\pytest tests/ -v
```

## Repository Structure

```
AEGIS/
  README.md
  .env.example
  package.json
  vite.config.ts
  src/              # React frontend
    api/            # API client
    app/            # Router and app wrapper
    components/     # Shared components
    hooks/          # React hooks
    layouts/        # AppShell
    pages/          # All UI pages
    security/       # Frontend security engine (demo mode)
    store/          # Prototype state store
  backend/
    app/
      main.py       # FastAPI entry point
      config.py     # Settings
      schemas.py    # Pydantic models
      api/          # Route handlers
      agent/        # AI adapters
      security/     # Security engine and defense state machine
      sandbox/      # Synthetic tool implementations
      evaluation/   # Scenarios and benchmark
      storage/      # SQLite persistence
    tests/          # 76 automated tests
  scripts/          # PowerShell setup and run scripts
  reports/          # Benchmark results and provenance
  docs/             # Architecture and documentation
  .github/
    workflows/      # CI and GitHub Pages deployment
```

## License

No LICENSE file is currently included; do not assume permission to redistribute the source.
Third-party dependencies retain their respective licenses.

---

*AEGIS is a local research prototype. No security guarantees are implied for real-world deployments.*
