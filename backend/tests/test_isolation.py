"""Regression tests: the test-suite must not touch tracked release evidence."""
import hashlib
from pathlib import Path

from app.api.benchmark import reports_dir
from app.storage.database import DB_PATH

TRACKED = Path(__file__).resolve().parents[2] / "reports"


def test_reports_directory_is_redirected_during_tests():
    assert reports_dir().resolve() != TRACKED.resolve()


def test_database_is_redirected_during_tests():
    assert "aegis-tests-" in str(DB_PATH)


def test_tracked_reports_unchanged_by_benchmark_run():
    from fastapi.testclient import TestClient
    from app.main import app

    def digest():
        return {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(TRACKED.glob("*.json"))}

    before = digest()
    client = TestClient(app)
    assert client.post("/api/v1/benchmark/run", json={"configurations": ["B1"], "execution_mode": "DETERMINISTIC_DEMO"}).status_code == 200
    assert client.post("/api/v1/benchmark/multistep/run", json={"configurations": ["B1", "B2"]}).status_code == 200
    assert digest() == before
