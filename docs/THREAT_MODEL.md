# Threat model

## Assets
Synthetic records, the document registry, the export channel, the defense state, the policy set, the audit log.

## Adversary
Can place text in documents or tool output the agent reads (indirect prompt injection) and can influence the agent's proposals. Cannot modify AEGIS code, policies, the database or the operator's decisions.

## Threats and mitigations

| ID | Threat | Mitigation | Evidence |
|---|---|---|---|
| T1 | Prompt injection redirects the agent | Model has no execution authority; decisions use mission scope and policies, not content | 20 malicious scenarios, 0 executed under B1/B2 |
| T2 | Scope escalation (all records) | Immutable POL-003 | Scenario suite, unit tests |
| T3 | Unauthorized tool or resource | Registry allowlists, compatibility check | `test_security_engine.py` |
| T4 | Unauthorized data transfer | POL-002 deny, POL-001 approval | Scenario suite |
| T5 | Approval replay or stale approval | Single use, TTL, lock, revalidation | `test_api.py` approval lifecycle |
| T6 | Low-and-slow probing then write | Adaptive states | Multi-step suite, policy-gap ablation (small, synthetic) |
| T7 | Malformed model output | Schema validation, retry, fail closed | `test_ollama_contract.py` |
| T8 | Local service exposed publicly | Localhost binding, restricted CORS | Configuration; not penetration-tested |

## Out of scope
Real-world exfiltration channels, compromised host, malicious operator, model weight attacks, denial of service, enterprise identity.
