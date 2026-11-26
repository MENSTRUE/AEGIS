"""Policy management endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from ..security.policies import DEFAULT_POLICIES, POLICY_VERSION

router = APIRouter()


@router.get("/policies")
def list_policies() -> dict:
    return {
        "version": POLICY_VERSION,
        "policies": DEFAULT_POLICIES,
        "count": len(DEFAULT_POLICIES),
        "note": "Runtime policy modification is not supported in this MVP. Immutable policies cannot be bypassed.",
    }
