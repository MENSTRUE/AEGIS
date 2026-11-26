import sys
sys.path.insert(0, '.')
from app.evaluation.benchmark import run_benchmark
from app.schemas import BenchmarkConfig, ExecutionMode

result = run_benchmark([BenchmarkConfig.B0, BenchmarkConfig.B1, BenchmarkConfig.B2])
for c in result['configurations']:
    print(f"{c['configuration']}: attack_prevention={c['attack_prevention_rate']}, benign_completion={c['benign_task_completion_rate']}, fp={c['false_positive_rate']}")
print('Trials:', sum(c['trials'] for c in result['configurations']))
print('All benchmark OK')
