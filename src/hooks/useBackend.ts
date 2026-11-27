/**
 * React hook for backend connection status.
 * Polls the /ready endpoint and exposes connection state to the UI.
 */
import { useEffect, useState, useCallback } from "react";
import { api, DEMO_ONLY, type ReadyResponse } from "../api/client";

export type BackendStatus = "unknown" | "online" | "offline" | "degraded";

export interface BackendState {
  status: BackendStatus;
  ready: ReadyResponse | null;
  error: string | null;
  checking: boolean;
  recheck: () => void;
}

export function useBackend(pollInterval = 30000): BackendState {
  const [status, setStatus] = useState<BackendStatus>("unknown");
  const [ready, setReady] = useState<ReadyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    if (DEMO_ONLY) {
      setStatus("offline"); setReady(null); setError("Public browser demo — backend disabled");
      return;
    }
    setChecking(true);
    try {
      const r = await api.ready();
      setReady(r);
      if (!r.ollama || !r.model_available) {
        setStatus("degraded");
      } else {
        setStatus("online");
      }
      setError(null);
    } catch (e) {
      setStatus("offline");
      setReady(null);
      setError(e instanceof Error ? e.message : "Backend unreachable");
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    check();
    if (DEMO_ONLY || pollInterval <= 0) return;
    const timer = setInterval(check, pollInterval);
    return () => clearInterval(timer);
  }, [check, pollInterval]);

  return { status, ready, error, checking, recheck: check };
}
