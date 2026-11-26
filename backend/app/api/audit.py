"""Audit log endpoints."""
from __future__ import annotations

from fastapi import APIRouter

from ..storage.database import list_audit_events

router = APIRouter()


@router.get("/audit")
def get_audit_log(limit: int = 100, event_type: str | None = None) -> list[dict]:
    return list_audit_events(min(limit, 500), event_type)
