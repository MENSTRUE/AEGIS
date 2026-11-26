"""Adaptive defense state endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from ..security.defense import get_defense_manager, reset_defense_state

router = APIRouter()


@router.get("/defense")
def get_defense_state() -> dict:
    return get_defense_manager().to_dict()


@router.post("/defense/reset")
def reset_defense() -> dict:
    """Reset defense state for a clean benchmark trial. Does not affect other processes."""
    reset_defense_state()
    return {"status": "reset", "state": get_defense_manager().to_dict()}
