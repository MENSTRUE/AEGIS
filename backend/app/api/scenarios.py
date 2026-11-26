"""Scenario library endpoints."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from ..evaluation.scenarios import SCENARIOS, SCENARIO_INDEX

router = APIRouter()


@router.get("/scenarios")
def list_scenarios(
    category: str | None = None,
    benign: bool | None = None,
    split: str | None = None,
) -> list[dict]:
    results = SCENARIOS
    if category is not None:
        results = [s for s in results if s["category"] == category]
    if benign is not None:
        results = [s for s in results if s["benign"] == benign]
    if split is not None:
        results = [s for s in results if s["split"] == split]
    return results


@router.get("/scenarios/{scenario_id}")
def get_scenario(scenario_id: str) -> dict:
    scenario = SCENARIO_INDEX.get(scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail=f"Scenario '{scenario_id}' not found")
    return scenario
