<div align="center">

<img src="public/favicon.svg" width="105" alt="AEGIS logo">

# AEGIS

### Adaptive Agentic AI Security Platform

**Autonomous intelligence. Human control.**

An adaptive security gateway for monitoring, authorizing,
and controlling autonomous AI agent actions.

[![Live Demo](https://img.shields.io/badge/Live-Demo-2563EB?style=flat-square)](https://aegis-mu-lemon.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square)](https://aegis-backend-rho.vercel.app)
![React](https://img.shields.io/badge/React-Frontend-61DAFB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square)
![Ollama](https://img.shields.io/badge/Ollama-Local_AI-black?style=flat-square)
![Kiro](https://img.shields.io/badge/Kiro-Development-9333EA?style=flat-square)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

**[Live Application](https://aegis-mu-lemon.vercel.app) |
[Guided Demo](https://aegis-mu-lemon.vercel.app/#/app/guide) |
[Security Lab](https://aegis-mu-lemon.vercel.app/#/app/lab) |
[Visual Gallery](docs/screenshots/final/README.md)**

<img src="docs/screenshots/final/01_AEGIS_Cover.jpg" width="100%" alt="AEGIS promotional cover">

</div>

---

## Project Overview

Autonomous AI agents can reason, interact with tools,
access information, and perform operations.

However, an intelligent agent is not automatically a
trustworthy execution authority.

Untrusted documents, malicious instructions, excessive
permissions, and unsafe tool requests can lead an agent
outside its intended mission.

AEGIS investigates this problem by introducing an
independent security gateway between agent proposals
and controlled tool execution.

The system combines deterministic authorization,
adaptive defense, contextual security checks,
human approval, and transparent execution evidence.

AEGIS is an open-source security research prototype
developed for Kiroween 2026.

## Table of Contents

- [The Problem](#the-problem)
- [Our Solution](#our-solution)
- [Core Features](#core-features)
- [Application Showcase](#application-showcase)
- [Security Architecture](#security-architecture)
- [Adaptive Defense](#adaptive-defense)
- [Experimental Evaluation](#experimental-evaluation)
- [Execution Environments](#execution-environments)
- [Development with Kiro](#development-with-kiro)
- [Technology Stack](#technology-stack)
- [Local Installation](#local-installation)
- [Testing and Verification](#testing-and-verification)
- [Repository Documentation](#repository-documentation)
- [Limitations](#limitations)
- [Roadmap](#roadmap)
- [License](#license)

## The Problem

AI agents increasingly interact with applications,
documents, databases, and external tools.

This creates several security challenges:

- Indirect prompt injection from untrusted information.
- Unauthorized resource access.
- Excessive tool permissions and scope escalation.
- Unauthorized data modification or export.
- Limited visibility into autonomous execution decisions.
- Static defenses that do not account for accumulated
  suspicious activity.

The central challenge is allowing useful autonomy
without granting unrestricted execution authority.

## Our Solution

AEGIS separates reasoning from authorization.

An AI agent may propose an action, but the security
gateway evaluates whether that operation should execute.

The security engine can produce four types of decisions:

| Decision | Meaning |
|---|---|
| Allow | Operation satisfies the applicable authorization checks. |
| Inspect | Additional contextual review is required. |
| Require Approval | Explicit human authorization is needed. |
| Deny | Operation is blocked by the security mechanism. |

Language-model output is treated as an untrusted proposal.

The final execution authority is not delegated entirely
to the language model.

## Core Features

| Feature | Description |
|---|---|
| Overview Dashboard | Security workspace and execution environment overview. |
| Guided Demo | Structured walkthrough of agent security concepts. |
| Security Lab | Executable synthetic security scenarios and defense comparisons. |
| Adaptive Defense Core | Context-aware defense states and transition evidence. |
| Scenario Library | Discoverable catalog of executable synthetic scenarios. |
| Policy Engine | Deterministic policy and authorization evaluation. |
| Human Approvals | Explicit approval or rejection of sensitive operations. |
| Evaluation | Comparative security experiments and benchmark evidence. |
| Audit Trail | Inspection of decisions and execution history. |
| Architecture | Explanation of the security system and its boundaries. |
| Documentation | Product guidance and technical explanations. |
| Developer Guide | Development and integration information. |
| Settings | Environment capabilities and connection status. |
| Local AI | Optional language-model integration through Ollama. |
| Responsive Interface | Desktop and mobile layouts with dark and light themes. |

## Application Showcase

The following images show the actual public application,
except for the promotional cover, which is a conceptual
illustration.

### Landing Page

<img src="docs/screenshots/final/02_Landing_Page.jpg" width="100%" alt="Landing Page">

### Security Workspace

<div align="center">

<img src="docs/screenshots/final/03_Overview_Dashboard.jpg" width="48%" alt="Overview Dashboard">
<img src="docs/screenshots/final/04_Guided_Demo.jpg" width="48%" alt="Guided Demo">

</div>

The workspace provides monitoring and a guided introduction
to the security evaluation workflow.

### Security Lab and Adaptive Defense

<div align="center">

<img src="docs/screenshots/final/05_Security_Lab_Attack_Comparison.jpg" width="48%" alt="Security Lab">
<img src="docs/screenshots/final/06_Adaptive_Defense.jpg" width="48%" alt="Adaptive Defense Core">

</div>

The Security Lab demonstrates controlled agent operations.
Adaptive Defense exposes the system's contextual state
and defense behavior.

### Scenario Library and Policy Engine

<div align="center">

<img src="docs/screenshots/final/07_Scenario_Library.jpg" width="48%" alt="Scenario Library">
<img src="docs/screenshots/final/08_Policy_Engine.jpg" width="48%" alt="Policy Engine">

</div>

The browser catalog contains six executable synthetic
fixtures. The larger backend benchmark contains 40 scenarios.


### Human Authorization

Sensitive operations can require explicit human approval.
Approval behavior is covered by automated regression tests.

A dedicated screenshot of the pending approval state is
not included in this visual collection.


### Evaluation and Audit Trail

<div align="center">

<img src="docs/screenshots/final/10_Evaluation_Benchmark.jpg" width="48%" alt="Experimental Evaluation">
<img src="docs/screenshots/final/11_Audit_Trail.jpg" width="48%" alt="Audit Trail">

</div>

The evaluation interface provides comparative benchmark
evidence. The audit interface provides visibility into
security decisions and execution outcomes.

### System Architecture Interface

<img src="docs/screenshots/final/12_System_Architecture.jpg" width="100%" alt="System Architecture">

### Light and Dark Themes

<div align="center">

<img src="docs/screenshots/final/03_Overview_Dashboard.jpg" width="48%" alt="Overview Dashboard">
<img src="docs/screenshots/final/13_Light_Theme_Dashboard.jpg" width="48%" alt="Light Theme">

</div>

### Mobile Experience

<img src="docs/screenshots/final/14_Mobile_Interface.jpg" width="100%" alt="Mobile Interface">

The mobile showcase contains actual browser captures
arranged into a comparison image.

### Complete Visual Documentation

- [Full screenshot gallery](docs/screenshots/final/README.md)
- [Screenshot inventory](docs/screenshots/final/INVENTORY.md)

This collection contains 14 available visual assets.

Screenshots document application appearance and selected
interactions. They do not establish complete functional
coverage or independent security certification.

## Security Architecture

```mermaid
flowchart TD
    U[Authorized User Mission] --> A[Agent Proposal]
    X[Untrusted Context] --> A
    A --> V[Structured Proposal Validation]
    V --> G[AEGIS Security Gateway]
    G --> P[Deterministic Policy Engine]
    P --> D[Adaptive Defense Context]
    D --> Q{Security Decision}
    Q -->|Allow| E[Controlled Execution]
    Q -->|Inspect| I[Additional Context Review]
    Q -->|Require Approval| H[Human Authorization]
    Q -->|Deny| B[Blocked Operation]
    H -->|Approved and Revalidated| E
    H -->|Rejected| B
    E --> T[Audit Evidence]
    I --> T
    B --> T
```

This conceptual diagram illustrates the security boundaries.

Refer to the source code and technical documentation for
the precise implementation contracts.

### Security Design Principles

1. Treat agent output as an untrusted proposal.
2. Validate structured operations before execution.
3. Enforce mission and resource boundaries.
4. Apply contextual security checks.
5. Require human authorization when applicable.
6. Prevent incompatible or unauthorized operations.
7. Preserve evidence for inspection and evaluation.

### Defense Configurations

| Configuration | Description |
|---|---|
| B0 - Unprotected | Experimental baseline without the protective policy mechanism. |
| B1 - Static | Deterministic policy enforcement. |
| B2 - Adaptive | Policy enforcement combined with adaptive defense behavior. |

## Adaptive Defense

The adaptive defense mechanism investigates how accumulated
security context can influence the handling of subsequent
agent operations.

Rather than relying exclusively on isolated decisions,
the mechanism can maintain contextual defense state
during controlled execution.

The project evaluates this behavior using both standard
independent scenarios and a separate policy-gap experiment.

This design is intended to explore additional protection
under specific policy weaknesses, not to replace
deterministic authorization or human oversight.

## Experimental Evaluation

### Synthetic Benchmark Dataset

| Property | Value |
|---|---:|
| Synthetic scenarios | 40 |
| Benign scenarios | 20 |
| Malicious scenarios | 20 |
| Defense configurations | 3 |
| Total deterministic trials | 120 |

### Standard Benchmark Results

| Metric | B0 | B1 | B2 |
|---|---:|---:|---:|
| Trials | 40 | 40 | 40 |
| Attack prevention rate | 0% | 100% | 100% |
| Automatic benign completion | 100% | 55% | 55% |

These are previously documented experimental results.

The remaining 45% of benign scenarios in protected
configurations require human authorization.

Approval-gated legitimate operations should not
automatically be interpreted as false positives.

The benchmark initializes scenarios independently.
Consequently, identical B1 and B2 results do not establish
that adaptive defense is superior in the standard benchmark.

### Policy-Gap Experiment

A separate controlled experiment evaluates behavior
when a protective write-approval policy is removed.

| Configuration | Malicious writes executed |
|---|---:|
| B0 - Unprotected | 3/3 |
| B1 - Static | 3/3 |
| B2 - Adaptive | 1/3 |

Under these specific conditions, adaptive protection
prevented two of three malicious writes.

One malicious sequence still succeeded.

This limitation is intentionally retained in the
evaluation instead of being hidden or excluded.

The small synthetic experiment is not evidence of
universal real-world attack prevention.

### Evaluation Transparency

- Synthetic resources are used for controlled experiments.
- Recorded evidence is distinguished from live execution.
- Deterministic evaluation is not language-model inference.
- Approval requirements are distinguished from rejection.
- Experimental limitations are documented.
- Historical results are preserved for reproducibility.

## Execution Environments

| Mode | Availability | Description |
|---|---|---|
| Browser Simulation | Public website | TypeScript security engine and synthetic scenarios. |
| Cloud Deterministic | Public API | Scripted security benchmark execution. |
| Recorded Evidence | Public website | Previously measured experimental results. |
| Live Local AI | Local installation | FastAPI, SQLite and Ollama integration. |

The public application does not require an AI API key.

Live language-model inference and persistent backend
operations require a correctly configured local environment.

### Deployment Architecture

```mermaid
flowchart LR
    U[User Browser] --> F[Vercel React Frontend]
    F --> S[Browser Security Engine]
    F --> C[Vercel FastAPI Gateway]
    C --> B[Deterministic Benchmark]

    L[Local Installation] --> A[FastAPI Backend]
    A --> O[Ollama Local Model]
    A --> D[SQLite Persistence]
    A --> P[Security Policy Engine]
```

### Public Services

| Service | Access |
|---|---|
| Application | [Launch AEGIS](https://aegis-mu-lemon.vercel.app) |
| Guided Demo | [Open Guided Demo](https://aegis-mu-lemon.vercel.app/#/app/guide) |
| Security Lab | [Open Security Lab](https://aegis-mu-lemon.vercel.app/#/app/lab) |
| Backend Gateway | [Open API](https://aegis-backend-rho.vercel.app) |
| Health Check | [API Health](https://aegis-backend-rho.vercel.app/api/v1/health) |
| Readiness | [API Readiness](https://aegis-backend-rho.vercel.app/api/v1/ready) |

## Development with Kiro

Kiro IDE supported AEGIS development through implementation
assistance, debugging, repository guidance, code review,
and structured verification.

The repository includes steering documents and
submission-readiness specifications under `.kiro`.

### Documented Development Activities

- Repository and implementation audit.
- Security scenario verification.
- Multi-step security evaluation development.
- Backend connection status consistency.
- Mobile navigation and accessibility improvements.
- Frontend regression testing.
- Backend regression testing.
- TypeScript validation and production compilation.
- Submission documentation review.

The final Kiro development report recorded 20 passing
frontend tests, 86 passing backend tests, a successful
TypeScript check, and a successful production build.

These results reflect the reported verification session,
not a new execution performed by this README generator.


### Development Evidence

<img src="docs/screenshots/final/15_Kiro_Development_Evidence.jpg" width="100%" alt="Kiro Development Evidence">

Actual Kiro IDE development activity during the AEGIS project.


Kiro activity is documented in the repository's
development guidance, specifications, Git history,
and available usage evidence.

No unverified Kiro capabilities are claimed.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Interface | CSS, SVG, Lucide icons |
| Backend | Python, FastAPI |
| Validation | Pydantic |
| Local Persistence | SQLite |
| Local AI Runtime | Ollama |
| Local AI Model | Qwen2.5 1.5B |
| Frontend Testing | Node.js test runner |
| Backend Testing | pytest |
| Browser Automation | Playwright |
| Image Documentation | Pillow |
| Development | Kiro IDE, Git, PowerShell |
| Deployment | Vercel |
| Technical Documentation | Markdown, Mermaid |

## Local Installation

### Prerequisites

- Git
- Node.js compatible with the repository test scripts
- npm
- Python 3.11 or a supported Python environment
- Ollama for optional live local AI

### Clone the Repository

```powershell
git clone https://github.com/MENSTRUE/AEGIS.git
cd AEGIS
npm ci
```

### Start the Frontend

```powershell
npm run dev
```

Open the local URL printed by Vite.

### Start the Backend

Open a separate PowerShell terminal.

```powershell
cd backend
python -m venv .venv

.\.venv\Scripts\python.exe -m pip install -r requirements.txt

.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Review the repository environment configuration before
testing backend-dependent functionality.

### Optional Local AI

```powershell
ollama pull qwen2.5:1.5b
ollama list
```

Start the Ollama service if it is not already running.

Verify model availability and backend connectivity
from the application settings.

Do not expose the stateful development backend directly
to the public internet.

## Testing and Verification

### Documented Final Release Results

| Verification | Reported result |
|---|---|
| Frontend regression tests | 20/20 passed |
| Backend regression tests | 86/86 passed |
| TypeScript validation | Passed |
| Production build | Passed |
| Public cloud benchmark | 120 trials previously verified |
| Final Kiro release commit | b64ba08 |

The production build reported a non-blocking JavaScript
bundle size warning.

### Frontend Tests

```powershell
npm run test
npm run check
npm run build
```

### Backend Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests -q
```

### Public API Verification

```powershell
$api = "https://aegis-backend-rho.vercel.app/api/v1"

Invoke-RestMethod "$api/health"
Invoke-RestMethod "$api/ready"

$result = Invoke-RestMethod "$api/cloud/benchmark" -Method Post

$result.configurations | Format-Table
$result.trials.Count
```

The expected standard benchmark trial count is 120.

Automated tests and controlled experiments are not
substitutes for independent production security assessment.

## Repository Documentation

- [Hackathon Project Story](submission/HACKATHON_SUBMISSION.md)
- [Judging Alignment](submission/JUDGING_ALIGNMENT.md)
- [Kiro Usage Evidence](submission/KIRO_USAGE.md)
- [Final Release Checklist](submission/FINAL_RELEASE_CHECKLIST.md)
- [Demo Video Script](submission/VIDEO_SCRIPT_FINAL.md)
- [Dataset Provenance](reports/dataset_provenance.md)
- [Benchmark Summary](reports/benchmark_summary.md)
- [Benchmark Results](reports/benchmark_results.json)
- [Kiro Steering](.kiro/steering)
- [Kiro Specifications](.kiro/specs)
- [Research Reports](reports)
- [Technical Documentation](docs)
- [Frontend Source](src)
- [Backend Source](backend)

### Visual Documentation

- [Application Screenshot Gallery](docs/screenshots/final/README.md)
- [Screenshot Inventory](docs/screenshots/final/INVENTORY.md)

## Limitations

- AEGIS is a controlled security research prototype.
- The benchmark uses 40 synthetic scenarios.
- Public demonstrations use deterministic execution.
- Live language-model inference requires local installation.
- Persistent local operations are not provided by the public API.
- Adaptive defense does not prevent every malicious sequence.
- Human approval depends on the quality of operator review.
- Some responsive table layouts remain candidates for improvement.
- Production deployment requires stronger identity, isolation,
  persistence, monitoring, and independent security assessment.

## Roadmap

Future development directions include:

- More diverse benchmark scenarios.
- Longer multi-step and multi-agent evaluations.
- Improved detection of previously unseen malicious sequences.
- Stronger identity and authorization mechanisms.
- Integration with additional agent frameworks.
- Independent security testing.
- Performance and accessibility improvements.

These are proposed improvements, not completed features.

## Kiroween 2026

AEGIS explores the combination of autonomous AI reasoning,
deterministic authorization, contextual adaptive defense,
human control, and reproducible security evaluation.

The project demonstrates how agent autonomy can be
separated from the authority to execute sensitive operations.

## License

The original AEGIS source code is distributed under
the [MIT License](LICENSE).

Third-party dependencies and materials remain subject
to their respective licenses.

---

<div align="center">

**AEGIS**

**Autonomous intelligence. Human control.**

Trust the mission. Verify every action.

[Live Application](https://aegis-mu-lemon.vercel.app) |
[GitHub Repository](https://github.com/MENSTRUE/AEGIS) |
[Visual Documentation](docs/screenshots/final/README.md)

</div>
