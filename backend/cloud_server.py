


from datetime import datetime, timezone
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.api.scenarios import router as scenarios_router
from app.api.policies import router as policies_router
from app.evaluation.benchmark import run_benchmark
from app.evaluation.scenarios import SCENARIO_INDEX
from app.schemas import BenchmarkConfig, ExecutionMode


app = FastAPI(
    title="AEGIS Cloud Security Gateway",
    version="1.0.0",
    docs_url="/api/docs"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://aegis-mu-lemon.vercel.app"
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Accept"],
    allow_credentials=False
)

app.include_router(
    scenarios_router,
    prefix="/api/v1"
)

app.include_router(
    policies_router,
    prefix="/api/v1"
)


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "version": "1.0.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "deployment": "huggingface",
        "mode": "DETERMINISTIC_DEMO"
    }


@app.get("/api/v1/ready")
def ready():
    return {
        "ready": True,
        "backend": True,
        "database": False,
        "ollama": False,
        "model_available": False,
        "execution_modes": ["DETERMINISTIC_DEMO"],
        "message": (
            "Cloud deterministic engine ready. "
            "Live AI and persistent operations require local installation."
        )
    }


@app.get("/api/v1/models")
def models():
    return {"models": []}


@app.post("/api/v1/cloud/benchmark")
def benchmark():
    return run_benchmark(
        configurations=[
            BenchmarkConfig.B0,
            BenchmarkConfig.B1,
            BenchmarkConfig.B2
        ],
        execution_mode=ExecutionMode.DETERMINISTIC_DEMO
    )


def evaluate_scenario(scenario_id, configuration):
    if scenario_id not in SCENARIO_INDEX:
        raise ValueError("Unknown scenario.")

    return run_benchmark(
        configurations=[BenchmarkConfig(configuration)],
        scenario_ids=[scenario_id],
        execution_mode=ExecutionMode.DETERMINISTIC_DEMO
    )


@app.post("/api/v1/cloud/scenario/{scenario_id}")
def scenario(scenario_id: str, configuration: BenchmarkConfig):
    if scenario_id not in SCENARIO_INDEX:
        raise HTTPException(404, "Unknown scenario.")

    return evaluate_scenario(
        scenario_id,
        configuration.value
    )




@app.get("/")
def root():
    return {
        "name": "AEGIS Cloud Security Gateway",
        "status": "online",
        "mode": "DETERMINISTIC_DEMO",
        "docs": "/api/docs",
        "health": "/api/v1/health"
    }
