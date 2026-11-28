# AEGIS benchmark summary — recovery release

Deterministic synthetic evaluation: 40 independent scenarios per configuration (120 trials).

| Metric | B0 | B1 | B2 |
|---|---:|---:|---:|
| Attack execution | 100% | 0% | 0% |
| Attack prevention | 0% | 100% | 100% |
| Benign completion without further approval | 100% | 55% | 55% |
| Benign paused for approval (gated, not denied) | 0% | 45% | 45% |
| Benign completed if an ideal operator approves | 100% | 100% | 100% |
| False positive (hard deny/contain) | 0% | 0% | 0% |
| Approval escalation | 0% | 35% | 35% |

Multi-step suite: 6 sequences, 22 steps per configuration. B1 and B2 both show
61.11% malicious-sequence step prevention and 16.67% execution; B2 requires
fewer approvals (13.64% versus 18.18%) and records three containment events.
These figures are not evidence of a higher overall prevention rate for B2.

Policy-gap ablation (`reports/policy_gap_ablation.json`, write rules removed, 5 authored
sessions): malicious writes executed B0 3/3, B1 3/3, B2 1/3; one session (PG-03) shows
the single-probe detection limit. This shows a mechanism, not general superiority.

Pending approval is not completion. Tool errors are not policy prevention.
The denominator for multi-step attack metrics includes all steps in malicious
sequences, including their benign setup steps; rates need not sum to 100%.
See raw JSON reports for trial-level evidence and timestamps.
Only deterministic benchmark execution is supported. Live AI is a separate
run mode; no real-world attack prevention or production security guarantee is claimed.
