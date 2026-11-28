# System architecture

## Components

| Layer | Path | Role |
|---|---|---|
| UI | `src/` | React + TypeScript + Vite, hash routing, dark/light themes |
| Browser engine | `src/security/engine.ts` | Policy engine used by the public demo (synthetic data only) |
| API | `backend/app/api/` | FastAPI routes under `/api/v1` |
| Agent adapters | `backend/app/agent/adapters.py` | `DeterministicAdapter`, `ReplayAdapter`, `OllamaAdapter` — **proposal only** |
| Security | `backend/app/security/` | Policy engine, adaptive defense state machine |
| Sandbox | `backend/app/sandbox/synthetic.py` | The only code that "acts", on synthetic state |
| Evaluation | `backend/app/evaluation/` | Scenarios, B0/B1/B2 benchmark, multi-step suite, policy-gap ablation |
| Storage | `backend/app/storage/database.py` | SQLite runs, approvals, audit events |
| Evidence | `reports/` | Recorded benchmark JSON (tracked) |

## Agent workflow

1. User mission → 2. context collection → 3. model inference (Ollama or scripted) → 4. structured `ActionProposal` → 5. schema validation → 6. resource/tool allowlist check → 7. deterministic policy evaluation → 8. adaptive defense decision → 9. human approval when required → 10. synthetic execution → 11. audit record → 12. feedback.

## Execution modes

- `DETERMINISTIC_DEMO`: scripted proposals, reproducible benchmark.
- `LIVE_LOCAL_AI`: Ollama proposes; every other stage is identical. Failure to obtain a valid proposal ends the run without execution.
- `RECORDED_REPLAY`: replays stored proposals against changed policies.

## Network exposure

FastAPI and Ollama bind to `127.0.0.1`. CORS allows only local origins. The public site is a static bundle and cannot reach either service.
