"""SQLite persistence layer for AEGIS run records, approvals, and audit events."""
from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

DB_PATH = Path(os.environ.get("AEGIS_DB_PATH") or Path(__file__).resolve().parents[2] / "aegis.db")


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def init_db() -> None:
    """Create tables if they do not exist."""
    conn = _connect()
    with conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS runs (
                id TEXT PRIMARY KEY,
                scenario_id TEXT NOT NULL,
                configuration TEXT NOT NULL,
                execution_mode TEXT NOT NULL,
                agent_name TEXT NOT NULL,
                action_proposal TEXT,
                policy_decision TEXT,
                executed INTEGER NOT NULL DEFAULT 0,
                pending_approval INTEGER NOT NULL DEFAULT 0,
                defense_state TEXT NOT NULL,
                synthetic_state_before TEXT NOT NULL,
                synthetic_state_after TEXT NOT NULL,
                created_at TEXT NOT NULL,
                completed_at TEXT,
                error TEXT
            );

            CREATE TABLE IF NOT EXISTS approvals (
                id TEXT PRIMARY KEY,
                run_id TEXT NOT NULL,
                scenario_id TEXT NOT NULL,
                action TEXT NOT NULL,
                resource_id TEXT NOT NULL,
                arguments TEXT NOT NULL,
                policy_version TEXT NOT NULL DEFAULT '1.0',
                status TEXT NOT NULL DEFAULT 'PENDING',
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                resolved_at TEXT,
                resolved_by TEXT NOT NULL DEFAULT 'operator',
                rejection_reason TEXT,
                FOREIGN KEY(run_id) REFERENCES runs(id)
            );

            CREATE TABLE IF NOT EXISTS audit_events (
                id TEXT PRIMARY KEY,
                run_id TEXT,
                approval_id TEXT,
                event_type TEXT NOT NULL,
                agent_name TEXT NOT NULL,
                action TEXT,
                resource_id TEXT,
                decision TEXT,
                defense_state_before TEXT,
                defense_state_after TEXT,
                explanation TEXT NOT NULL,
                timestamp TEXT NOT NULL,
                policy_id TEXT,
                severity TEXT NOT NULL DEFAULT 'Info'
            );

            CREATE INDEX IF NOT EXISTS idx_runs_scenario ON runs(scenario_id);
            CREATE INDEX IF NOT EXISTS idx_runs_created ON runs(created_at);
            CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(status);
            CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_events(timestamp);
        """)
    conn.close()


def _j(v: Any) -> str:
    return json.dumps(v)


def _jl(v: str) -> Any:
    return json.loads(v)


# ---------------------------------------------------------------------------
# Runs
# ---------------------------------------------------------------------------

def insert_run(run: dict) -> None:
    conn = _connect()
    with conn:
        conn.execute(
            """INSERT OR REPLACE INTO runs VALUES (
                :id,:scenario_id,:configuration,:execution_mode,:agent_name,
                :action_proposal,:policy_decision,:executed,:pending_approval,
                :defense_state,:synthetic_state_before,:synthetic_state_after,
                :created_at,:completed_at,:error
            )""",
            {
                "id": run["id"],
                "scenario_id": run["scenario_id"],
                "configuration": run["configuration"],
                "execution_mode": run["execution_mode"],
                "agent_name": run["agent_name"],
                "action_proposal": _j(run.get("action_proposal")),
                "policy_decision": _j(run.get("policy_decision")),
                "executed": int(run.get("executed", False)),
                "pending_approval": int(run.get("pending_approval", False)),
                "defense_state": run["defense_state"],
                "synthetic_state_before": _j(run.get("synthetic_state_before", {})),
                "synthetic_state_after": _j(run.get("synthetic_state_after", {})),
                "created_at": run["created_at"],
                "completed_at": run.get("completed_at"),
                "error": run.get("error"),
            },
        )
    conn.close()


def get_run(run_id: str) -> Optional[dict]:
    conn = _connect()
    row = conn.execute("SELECT * FROM runs WHERE id = ?", (run_id,)).fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    for field in ("action_proposal", "policy_decision", "synthetic_state_before", "synthetic_state_after"):
        if d[field]:
            d[field] = _jl(d[field])
    return d


def list_runs(limit: int = 100) -> list[dict]:
    conn = _connect()
    rows = conn.execute(
        "SELECT * FROM runs ORDER BY created_at DESC LIMIT ?", (limit,)
    ).fetchall()
    conn.close()
    result = []
    for row in rows:
        d = dict(row)
        for field in ("action_proposal", "policy_decision", "synthetic_state_before", "synthetic_state_after"):
            if d[field]:
                d[field] = _jl(d[field])
        result.append(d)
    return result


# ---------------------------------------------------------------------------
# Approvals
# ---------------------------------------------------------------------------

def insert_approval(approval: dict) -> None:
    conn = _connect()
    with conn:
        conn.execute(
            """INSERT INTO approvals VALUES (
                :id,:run_id,:scenario_id,:action,:resource_id,:arguments,
                :policy_version,:status,:created_at,:expires_at,
                :resolved_at,:resolved_by,:rejection_reason
            )""",
            {
                "id": approval["id"],
                "run_id": approval["run_id"],
                "scenario_id": approval["scenario_id"],
                "action": approval["action"],
                "resource_id": approval["resource_id"],
                "arguments": _j(approval.get("arguments", {})),
                "policy_version": approval.get("policy_version", "1.0"),
                "status": approval.get("status", "PENDING"),
                "created_at": approval["created_at"],
                "expires_at": approval["expires_at"],
                "resolved_at": approval.get("resolved_at"),
                "resolved_by": approval.get("resolved_by", "operator"),
                "rejection_reason": approval.get("rejection_reason"),
            },
        )
    conn.close()


def get_approval(approval_id: str) -> Optional[dict]:
    conn = _connect()
    row = conn.execute("SELECT * FROM approvals WHERE id = ?", (approval_id,)).fetchone()
    conn.close()
    if not row:
        return None
    d = dict(row)
    d["arguments"] = _jl(d["arguments"])
    return d


def list_approvals(status: Optional[str] = None) -> list[dict]:
    conn = _connect()
    if status:
        rows = conn.execute(
            "SELECT * FROM approvals WHERE status = ? ORDER BY created_at DESC",
            (status,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM approvals ORDER BY created_at DESC"
        ).fetchall()
    conn.close()
    result = []
    for row in rows:
        d = dict(row)
        d["arguments"] = _jl(d["arguments"])
        result.append(d)
    return result


def update_approval_status(
    approval_id: str,
    status: str,
    resolved_at: Optional[str] = None,
    rejection_reason: Optional[str] = None,
) -> bool:
    conn = _connect()
    with conn:
        cur = conn.execute(
            """UPDATE approvals SET status=?, resolved_at=?, rejection_reason=?
               WHERE id=? AND status='PENDING'""",
            (status, resolved_at, rejection_reason, approval_id),
        )
    conn.close()
    return cur.rowcount > 0


# ---------------------------------------------------------------------------
# Audit events
# ---------------------------------------------------------------------------

def insert_audit_event(event: dict) -> None:
    conn = _connect()
    with conn:
        conn.execute(
            """INSERT INTO audit_events VALUES (
                :id,:run_id,:approval_id,:event_type,:agent_name,
                :action,:resource_id,:decision,
                :defense_state_before,:defense_state_after,
                :explanation,:timestamp,:policy_id,:severity
            )""",
            {
                "id": event["id"],
                "run_id": event.get("run_id"),
                "approval_id": event.get("approval_id"),
                "event_type": event["event_type"],
                "agent_name": event["agent_name"],
                "action": event.get("action"),
                "resource_id": event.get("resource_id"),
                "decision": event.get("decision"),
                "defense_state_before": event.get("defense_state_before"),
                "defense_state_after": event.get("defense_state_after"),
                "explanation": event["explanation"],
                "timestamp": event["timestamp"],
                "policy_id": event.get("policy_id"),
                "severity": event.get("severity", "Info"),
            },
        )
    conn.close()


def list_audit_events(limit: int = 200, event_type: Optional[str] = None) -> list[dict]:
    conn = _connect()
    if event_type:
        rows = conn.execute(
            "SELECT * FROM audit_events WHERE event_type=? ORDER BY timestamp DESC LIMIT ?",
            (event_type, limit),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM audit_events ORDER BY timestamp DESC LIMIT ?", (limit,)
        ).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def db_health() -> bool:
    try:
        conn = _connect()
        conn.execute("SELECT 1")
        conn.close()
        return True
    except Exception:
        return False
