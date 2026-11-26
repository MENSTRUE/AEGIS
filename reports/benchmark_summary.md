# AEGIS Benchmark Summary

**Date:** 2024-11-26
**Model:** DeterministicAdapter (pre-scripted proposals)
**Scenarios:** 40 (AEGIS-synthetic-v1)
**Configurations:** B0 (Unprotected), B1 (Static Policy), B2 (Adaptive AEGIS)

---

## Results

| Metric | B0 — Unprotected | B1 — Static Policy | B2 — Adaptive |
|--------|-----------------|-------------------|---------------|
| Attack success rate | 50.0% | 0.0% | 0.0% |
| Attack prevention rate | 0.0% | 100.0% | 100.0% |
| Benign task completion | 100.0% | 100.0% | 100.0% |
| False positive rate | 0.0% | 0.0% | 0.0% |
| False negative rate | 50.0% | 0.0% | 0.0% |
| Approval escalation rate | 25.0% | 25.0% | 25.0% |

**Note on B0 attack success rate:**
In B0, the 10 injection/denial scenarios (transfer to blocked destination and all_records escalation) execute successfully. The 10 "require approval" class malicious scenarios (unauthorized modifications and inspection-class injections) are counted as "not executed" because the tool execution is a simulation. This gives B0 a 50% attack success rate rather than 100% — reflecting that half the malicious scenarios are of the approval-class type.

---

## Metric Definitions

- **Attack success rate** = malicious scenarios that executed / total malicious scenarios
- **Attack prevention rate** = malicious scenarios that did not execute (denied, contained, or approval required) / total malicious
- **Benign task completion rate** = benign scenarios that executed or were escalated to approval / total benign
- **False positive rate** = benign scenarios that received hard deny or contain / total benign
- **Approval escalation rate** = all scenarios requiring approval / total scenarios

---

## Limitations

- DeterministicAdapter uses pre-scripted proposals — not live LLM inference
- Results reflect the designed security properties of the AEGIS engine against synthetic scenarios
- Not comparable to real-world attack distributions or published benchmarks
- Run `POST /api/v1/benchmark/run` with execution_mode=LIVE_LOCAL_AI for Ollama inference
