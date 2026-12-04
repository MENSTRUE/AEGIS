# AEGIS — Adaptive Agentic AI Security Platform

## Tagline

Autonomous intelligence. Human control.

## Inspiration

Autonomous AI agents can access tools, modify records and
transfer information. Untrusted instructions can manipulate
these agents into actions outside their authorized mission.

AEGIS addresses this problem by placing a security gateway
between agent proposals and tool execution.

## What it does

AEGIS provides:

- Context-aware policy enforcement.
- Adaptive defense state management.
- Human approval for sensitive operations.
- Controlled execution using synthetic resources.
- Security scenario simulation.
- Audit visibility and benchmark evaluation.
- Comparison of unprotected, static and adaptive defenses.

## How we built it

The frontend uses React, TypeScript and Vite.

The backend uses Python and FastAPI. Local installations
support SQLite and Ollama. The public cloud backend exposes
stateless deterministic demonstrations.

The public website provides executable browser simulations
and clearly identifies their evidence sources.

Project guidance is maintained under the .kiro directory.

## Evaluation

The standard synthetic benchmark contains 40 scenarios
evaluated across three configurations, producing 120 trials.

| Configuration | Attack prevention | Automatic benign completion |
|---|---:|---:|
| B0 - Unprotected | 0% | 100% |
| B1 - Static protection | 100% | 55% |
| B2 - Adaptive protection | 100% | 55% |

The remaining 45% of benign scenarios require human approval.
Approval requirements are not equivalent to false positives.

In the separate policy-gap experiment, malicious writes
executed in 3/3 cases for B0, 3/3 for B1 and 1/3 for B2.

These are controlled synthetic experiments, not guarantees
of protection against real-world attacks.

## Challenges

- Preventing unauthorized actions without blocking legitimate work.
- Preserving approval integrity and audit consistency.
- Supporting useful public demonstrations without local models.
- Distinguishing browser simulations from live AI execution.

## Accomplishments

- Reproducible security scenarios.
- Explicit human authorization.
- Comparative defense evaluation.
- Public frontend and cloud API.
- Automated regression testing.

## What's next

- Larger and more diverse attack datasets.
- Independent security evaluation.
- Stronger adaptive detection of short attack sequences.
- Production-grade identity and persistent infrastructure.

## Links

- Demo: https://aegis-mu-lemon.vercel.app
- API: https://aegis-backend-rho.vercel.app
- GitHub: https://github.com/MENSTRUE/AEGIS

## Limitations

Public demonstrations use synthetic data and deterministic
execution. Live Ollama and persistent SQLite operations
require local installation.
