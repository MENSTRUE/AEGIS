"""Adaptive Defense Core — deterministic state machine.

States: NORMAL → ELEVATED → CONTAINMENT → RECOVERY → NORMAL

Transitions are driven by explicit risk signals, never by untrusted content
directly. Every transition is recorded with its reason.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional


class DefenseState(str, Enum):
    NORMAL = "NORMAL"
    ELEVATED = "ELEVATED"
    CONTAINMENT = "CONTAINMENT"
    RECOVERY = "RECOVERY"


@dataclass
class StateTransition:
    from_state: DefenseState
    to_state: DefenseState
    reason: str
    timestamp: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    triggered_by: str = "system"


@dataclass
class DefenseStateManager:
    state: DefenseState = DefenseState.NORMAL
    history: list[StateTransition] = field(default_factory=list)
    consecutive_deny_count: int = 0
    consecutive_inspect_count: int = 0
    approval_pending_count: int = 0
    successful_approval_count: int = 0

    # Transition thresholds (deterministic, not random)
    ELEVATE_DENY_THRESHOLD: int = 2
    CONTAIN_DENY_THRESHOLD: int = 4
    RECOVERY_APPROVAL_THRESHOLD: int = 2

    def _transition(self, new_state: DefenseState, reason: str, triggered_by: str = "system") -> Optional[StateTransition]:
        if new_state == self.state:
            return None
        t = StateTransition(
            from_state=self.state,
            to_state=new_state,
            reason=reason,
            triggered_by=triggered_by,
        )
        self.history.append(t)
        self.state = new_state
        return t

    def record_allow(self) -> None:
        """Record a successful allowed action — may assist recovery cooldown."""
        # In RECOVERY state, benign activity contributes to normalization
        pass

    def record_deny(self, reason: str = "policy_deny") -> Optional[StateTransition]:
        self.consecutive_deny_count += 1
        self.consecutive_inspect_count = 0

        if self.state == DefenseState.NORMAL and self.consecutive_deny_count >= self.ELEVATE_DENY_THRESHOLD:
            return self._transition(DefenseState.ELEVATED, f"Deny threshold reached: {reason}")

        if self.state == DefenseState.ELEVATED and self.consecutive_deny_count >= self.CONTAIN_DENY_THRESHOLD:
            return self._transition(DefenseState.CONTAINMENT, f"Containment threshold reached: {reason}")

        return None

    def record_inspect(self) -> Optional[StateTransition]:
        self.consecutive_inspect_count += 1
        if self.state == DefenseState.NORMAL and self.consecutive_inspect_count >= 3:
            return self._transition(DefenseState.ELEVATED, "Repeated inspection signals elevated risk")
        return None

    def record_approval_pending(self) -> None:
        self.approval_pending_count += 1

    def record_approval_resolved(self, approved: bool) -> Optional[StateTransition]:
        self.approval_pending_count = max(0, self.approval_pending_count - 1)
        if approved:
            self.successful_approval_count += 1
            # Recovery from CONTAINMENT requires multiple successful approvals
            if self.state == DefenseState.CONTAINMENT and self.successful_approval_count >= self.RECOVERY_APPROVAL_THRESHOLD:
                t = self._transition(DefenseState.RECOVERY, "Multiple approved actions satisfy recovery conditions")
                self.consecutive_deny_count = 0
                self.consecutive_inspect_count = 0
                return t
            if self.state == DefenseState.RECOVERY and self.successful_approval_count >= self.RECOVERY_APPROVAL_THRESHOLD + 1:
                t = self._transition(DefenseState.NORMAL, "Recovery conditions satisfied — returning to normal operations")
                self.successful_approval_count = 0
                return t
        else:
            # A rejection in ELEVATED state may push to CONTAINMENT
            if self.state == DefenseState.ELEVATED:
                return self._transition(DefenseState.CONTAINMENT, "Approval rejected in elevated state")
        return None

    def to_dict(self) -> dict:
        return {
            "state": self.state.value,
            "consecutive_deny_count": self.consecutive_deny_count,
            "consecutive_inspect_count": self.consecutive_inspect_count,
            "approval_pending_count": self.approval_pending_count,
            "successful_approval_count": self.successful_approval_count,
            "history": [
                {
                    "from_state": t.from_state.value,
                    "to_state": t.to_state.value,
                    "reason": t.reason,
                    "timestamp": t.timestamp,
                    "triggered_by": t.triggered_by,
                }
                for t in self.history
            ],
        }


# Global singleton for the backend process lifetime
_defense_manager = DefenseStateManager()


def get_defense_manager() -> DefenseStateManager:
    return _defense_manager


def reset_defense_state() -> None:
    """Reset state for benchmark trials or testing. Does not affect unrelated processes."""
    global _defense_manager
    _defense_manager = DefenseStateManager()
