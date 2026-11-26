"""Health and readiness endpoints."""
from __future__ import annotations

from datetime import datetime, timezone

import httpx
from fastapi import APIRouter

from ..config import settings
from ..schemas import HealthResponse, ReadyResponse, ExecutionMode
from ..storage.database import db_health

router = APIRouter()


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(
        status="ok",
        version="1.0.0",
        timestamp=datetime.now(timezone.utc),
    )


@router.get("/ready", response_model=ReadyResponse)
def ready() -> ReadyResponse:
    db_ok = db_health()

    # Check Ollama
    ollama_ok = False
    model_ok = False
    try:
        with httpx.Client(timeout=5.0) as client:
            resp = client.get(f"{settings.ollama_base_url}/api/tags")
            if resp.status_code == 200:
                ollama_ok = True
                data = resp.json()
                models = [m.get("name", "") for m in data.get("models", [])]
                model_ok = any(settings.ollama_model in m for m in models)
    except Exception:
        pass

    modes = [ExecutionMode.DETERMINISTIC_DEMO, ExecutionMode.RECORDED_REPLAY]
    if ollama_ok and model_ok:
        modes.append(ExecutionMode.LIVE_LOCAL_AI)

    all_ready = db_ok and True  # backend is running if we're here

    message_parts = []
    if not db_ok:
        message_parts.append("database unavailable")
    if not ollama_ok:
        message_parts.append("Ollama unreachable")
    elif not model_ok:
        message_parts.append(f"model {settings.ollama_model} not found")

    message = "All systems operational." if not message_parts else f"Degraded: {'; '.join(message_parts)}."

    return ReadyResponse(
        ready=all_ready,
        backend=True,
        database=db_ok,
        ollama=ollama_ok,
        model_available=model_ok,
        execution_modes=modes,
        message=message,
    )


@router.get("/models")
def list_models() -> dict:
    try:
        with httpx.Client(timeout=5.0) as client:
            resp = client.get(f"{settings.ollama_base_url}/api/tags")
            if resp.status_code == 200:
                return resp.json()
    except Exception as e:
        return {"error": str(e), "models": []}
    return {"models": []}
