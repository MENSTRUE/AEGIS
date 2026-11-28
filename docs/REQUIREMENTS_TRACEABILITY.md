# Requirements traceability and audit findings

Baseline: commit `0b3000e` (V5 source export). The official hackathon rules and judging criteria were **not** supplied; rows marked *rules unknown* cannot be verified against them. Please attach the rules to complete this matrix.

| # | Requirement | Existing | Evidence | Gap found | Priority | Change in final release | Verification |
|---|---|---|---|---|---|---|---|
| R1 | Deterministic gateway, model never authorizes | Yes | `security/engine.py`, adapters | none | — | preserved | 86 backend tests |
| R2 | Fail-closed on invalid proposal | Yes | `OllamaAdapter` raises `AdapterError` | none | — | preserved | `test_ollama_contract.py` |
| R3 | Approval expiry, replay, revalidation | Yes | `api/approvals.py` | none | — | preserved | `test_approval_*` |
| R4 | Tests must not overwrite tracked reports | **No** — API tests rewrote `reports/benchmark_*.json` and created `backend/aegis.db` | diff after baseline test run | defect | High | `AEGIS_REPORTS_DIR`/`AEGIS_DB_PATH`, `conftest.py`, isolation tests, CI guard | `test_isolation.py`, CI `git diff --exit-code -- reports` |
| R5 | Explain 55% benign completion | Partly | 9/20 benign are approval-gated by policy | metric conflated gated and blocked | High | added gated rate and ideal-operator completion | `test_release_metrics.py` |
| R6 | Show value of adaptive defense | Partly | B1 = B2 in both suites | no scenario isolates adaptation | High | policy-gap ablation (5 sessions) with negative result PG-03 | `test_policy_gap.py`, CI reproduce check |
| R7 | Guided public demo | **No** | only a 6-mission lab | judges lack a narrative path | High | Guided Demo (6 steps) with provenance badges | 4 new frontend tests, browser smoke |
| R8 | Documentation and Developer Guide pages | **No** — both links went to one stub; unknown URLs showed it too | `WorkspacePages.tsx`, `Landing.tsx` | dead/misleading navigation | High | `Docs.tsx`, `/app/docs`, `/app/developer`, 404 page | browser smoke |
| R9 | Evidence labelled by origin | Partly | Evaluation labelled "recorded" | no uniform labels | Medium | `ProvenanceBadge` | UI |
| R10 | Keyboard/a11y basics | Partly | focus styles exist | mobile menu buttons unlabeled; no skip link | Medium | aria-labels, skip link, `aria-current` | browser smoke |
| R11 | Mobile layout | Partly | — | Settings overflowed at 390 px | Medium | wrapping fix | browser smoke at 390 px |
| R12 | Pages deployment | Yes | `deploy.yml`, `base:'./'`, hash router | none found | — | unchanged | build OK; **deployment not verified** |
| R13 | Dataset provenance accuracy | Partly | `reports/dataset_provenance.md` dated 2024-11-26 | date looks wrong; Node version noted as 26.13.1 | Low | **not changed** (true values unknown) | please correct |
| R14 | Live Ollama evidence | Partly | `reports/e2e_verification.json` | two live runs only | Info | documented as existence check | — |
| R15 | Official rules / judging criteria | Unknown | not supplied | cannot verify | Blocker for alignment | generic alignment written | please supply |

Technical debt noted, not changed: `src/index.css` (167 KB) repeats blocks; browser and backend engines are separate implementations.
