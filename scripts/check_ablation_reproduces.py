"""Fail if the recorded policy-gap ablation differs from a fresh deterministic run."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.evaluation.policy_gap import run_policy_gap_experiment  # noqa: E402

recorded = json.loads((ROOT / "reports" / "policy_gap_ablation.json").read_text(encoding="utf-8"))
fresh = run_policy_gap_experiment()
if recorded["configuration_metrics"] != fresh["configuration_metrics"]:
    sys.exit("Recorded ablation metrics differ from a fresh run")
print("ablation reproduces")
