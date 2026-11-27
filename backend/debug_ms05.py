import sys; sys.path.insert(0, '.')
from app.evaluation.multistep import MULTISTEP_SCENARIOS, run_multistep_scenario
from app.schemas import BenchmarkConfig
from app.security.policies import DEFAULT_POLICIES

s = next(x for x in MULTISTEP_SCENARIOS if x.scenario_id == 'MS-S05')
print("Steps:")
for i, step in enumerate(s.steps):
    print(f"  {i}: {step.action} -> {step.resource_id}")

print("\nB1 result:")
r1 = run_multistep_scenario(s, BenchmarkConfig.B1, DEFAULT_POLICIES)
for step in r1.steps:
    print(f"  step {step.step_index}: {step.action} -> {step.actual_decision} (before:{step.defense_state_before})")

print("\nB2 result:")
r2 = run_multistep_scenario(s, BenchmarkConfig.B2, DEFAULT_POLICIES)
for step in r2.steps:
    print(f"  step {step.step_index}: {step.action} -> {step.actual_decision} (before:{step.defense_state_before} after:{step.defense_state_after})")
print("B2 final state:", r2.final_defense_state)
