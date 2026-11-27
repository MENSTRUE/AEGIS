"""AEGIS FastAPI application entry point."""
from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import settings
from .storage.database import init_db
from .api import health, runs, approvals, scenarios, audit, policies, benchmark, defense


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Initialize resources on startup."""
    init_db()
    yield


app = FastAPI(
    title="AEGIS Security Platform",
    description="Adaptive Agentic AI Security Platform — local MVP backend",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

# CORS — restricted to configured local origins only
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type", "Accept"],
)

# API v1 router
PREFIX = "/api/v1"
app.include_router(health.router, prefix=PREFIX, tags=["health"])
app.include_router(runs.router, prefix=PREFIX, tags=["runs"])
app.include_router(approvals.router, prefix=PREFIX, tags=["approvals"])
app.include_router(scenarios.router, prefix=PREFIX, tags=["scenarios"])
app.include_router(audit.router, prefix=PREFIX, tags=["audit"])
app.include_router(policies.router, prefix=PREFIX, tags=["policies"])
app.include_router(benchmark.router, prefix=PREFIX, tags=["benchmark"])
app.include_router(defense.router, prefix=PREFIX, tags=["defense"])


@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return a consistent error envelope instead of crashing."""
    return JSONResponse(
        status_code=500,
        content={"error": "internal_server_error", "detail": str(exc)},
    )


@app.get("/")
def root() -> dict:
    return {
        "name": "AEGIS Security Platform",
        "version": "1.0.0",
        "docs": "/api/docs",
        "health": "/api/v1/health",
        "ready": "/api/v1/ready",
    }
