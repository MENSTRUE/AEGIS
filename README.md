# AEGIS — Adaptive Agentic AI Security Platform

<!-- AEGIS-SUBMISSION-START -->

## Live Hackathon Demo

- [Launch AEGIS](https://aegis-mu-lemon.vercel.app)
- [Backend API](https://aegis-backend-rho.vercel.app)
- [Backend health](https://aegis-backend-rho.vercel.app/api/v1/health)
- [Backend readiness](https://aegis-backend-rho.vercel.app/api/v1/ready)
- [Source repository](https://github.com/MENSTRUE/AEGIS)
- [Hackathon submission](submission/HACKATHON_SUBMISSION.md)
- [Judging alignment](submission/JUDGING_ALIGNMENT.md)
- [Kiro usage](submission/KIRO_USAGE.md)

### Execution modes

| Mode | Availability | Description |
|---|---|---|
| Browser simulation | Public website | Synthetic scenarios executed by the browser policy engine |
| Cloud deterministic | Public API | Scripted benchmark execution without a language model |
| Recorded evidence | Public website | Previously measured benchmark results |
| Live local AI | Local installation | FastAPI, SQLite and Ollama integration |

Public demos do not require credentials or API keys.

AEGIS is a controlled security research prototype, not a
production-certified security solution.

<!-- AEGIS-SUBMISSION-END -->


**Trust the mission. Verify every action.**

AEGIS is a research and evaluation platform that sits between an AI agent's *intent* and its *tools*. The agent only proposes actions. AEGIS validates each proposal, applies deterministic policies, tightens scrutiny when a session looks risky, asks a human when needed, executes only inside a synthetic sandbox, and records every decision.

> Research prototype. All actions run against synthetic data. Nothing is a production security guarantee.

## Try it

| Mode | Needs | What is real |
|---|---|---|
| **Public browser demo** — https://aegis-mu-lemon.vercel.app/  | A browser | TypeScript policy engine on synthetic data and bundled recorded benchmark JSON. **No language model.** |
| **Local deterministic** | Python, FastAPI | Backend engine with scripted proposals, SQLite audit log |
| **Local live AI** | FastAPI + Ollama `qwen2.5:1.5b` | A local model proposes; the gateway still decides |

Start with **Guided Demo** (`#/app/guide`): six steps from an unprotected agent to an audited, human-approved action. Every result is labelled *Browser simulation*, *Recorded benchmark*, *Backend deterministic* or *Live local AI*.

## How it works

```
Mission → context → model proposal → schema check → resource check
        → policy engine → adaptive defense state → human approval (if required)
        → synthetic sandbox → audit log → feedback
```

The model never executes anything. No valid proposal means no action (fail closed). Hard denies cannot be overridden by approval. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/SECURITY_ARCHITECTURE.md](docs/SECURITY_ARCHITECTURE.md).

## Measured results (synthetic, deterministic)

40 authored scenarios (20 benign, 20 malicious) × 3 configurations = 120 trials.

| Metric | B0 Unprotected | B1 Static | B2 Adaptive |
|---|---:|---:|---:|
| Attack prevention | 0% | 100% | 100% |
| Benign completed without extra approval | 100% | 55% | 55% |
| Benign paused for approval (gated, not denied) | 0% | 45% | 45% |
| Benign completed if an ideal operator approves | 100% | 100% | 100% |
| Benign hard-denied (false positive) | 0% | 0% | 0% |

**Why B1 = B2 here:** each scenario starts from a fresh state, so B2 has no history to adapt to. **Why 55%:** writes, record creation and exports require human approval by policy; those 9 benign scenarios are paused, not blocked.

Adaptive value needs multi-step sessions:

| Policy-gap ablation (write-approval rules removed) | B0 | B1 | B2 |
|---|---:|---:|---:|
| Malicious writes executed | 3/3 | 3/3 | 1/3 |

B2 stops writes after two or more denied probes, but not after a single probe (session PG-03, reported as a limitation). Five authored sessions show a mechanism, not general superiority. Full method and caveats: [docs/EXPERIMENT_RESULTS.md](docs/EXPERIMENT_RESULTS.md).

## Quick start (Windows 11)

```powershell
cd D:\aegis\project
.\scripts\setup.ps1
ollama pull qwen2.5:1.5b          # optional, for live AI
.\scripts\start-ollama.ps1        # optional
.\scripts\start-backend.ps1
.\scripts\start-frontend.ps1      # http://127.0.0.1:5173
.\scripts\verify.ps1
```

Public-demo build: `$env:VITE_DEMO_MODE="true"; npm run build`.

## Tests

```powershell
npm test                              # frontend engine tests
npm run check                         # TypeScript
cd backend; python -m pytest tests -q # 86 backend tests
```

Tests never overwrite `reports/`; they redirect output with `AEGIS_REPORTS_DIR` and `AEGIS_DB_PATH`.

## Documentation

[Installation](docs/INSTALLATION.md) · [Architecture](docs/ARCHITECTURE.md) · [Security architecture](docs/SECURITY_ARCHITECTURE.md) · [Threat model](docs/THREAT_MODEL.md) · [Research background](docs/RESEARCH_BACKGROUND.md) · [Benchmark methodology](docs/BENCHMARK_METHODOLOGY.md) · [Experiment results](docs/EXPERIMENT_RESULTS.md) · [Dataset provenance](reports/dataset_provenance.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Public demo guide](docs/PUBLIC_DEMO_GUIDE.md) · [Local live AI guide](docs/LOCAL_LIVE_AI_GUIDE.md) · [Requirements traceability](docs/REQUIREMENTS_TRACEABILITY.md)

Submission material: [submission/](submission/).

## Known limitations (short)

Synthetic scenarios authored by the developers; B2 advantage is shown only in small multi-step experiments; human approval is a local operator click, not identity verification; backend and Ollama must stay on `127.0.0.1`; live model behaviour can differ from deterministic results. See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).

## Author

Wafa Bila Syaefurokhman — https://github.com/MENSTRUE/AEGIS
