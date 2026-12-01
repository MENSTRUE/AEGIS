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

export function useBackend(pollInterval = 30000, allowCloud = false): BackendState {
  const [status, setStatus] = useState<BackendStatus>("unknown");
  const [ready, setReady] = useState<ReadyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const check = useCallback(async () => {
    if (DEMO_ONLY && !allowCloud) {
      setStatus("offline"); setReady(null); setError("Public browser demo — backend disabled");
      return;
    }
    setChecking(true);
    try {
      let r: ReadyResponse;

      if (DEMO_ONLY && allowCloud) {
        const response = await fetch(
          "https://aegis-backend-rho.vercel.app/api/v1/ready",
          { signal: AbortSignal.timeout(15000) }
        );

        if (!response.ok) {
          throw new Error(`Cloud API HTTP ${response.status}`);
        }

        r = await response.json() as ReadyResponse;

        if (!r.ready || !r.backend ||
            !r.execution_modes.includes("DETERMINISTIC_DEMO")) {
          throw new Error("Cloud gateway not ready");
        }
      } else {
        r = await api.ready();
      }
      setReady(r);
      if (DEMO_ONLY && allowCloud) {
        setStatus("online");
      } else if (!r.backend) {
        setStatus("offline");
      } else if (!r.ollama || !r.model_available) {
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
  }, [allowCloud]);

  useEffect(() => {
    check();
    if (DEMO_ONLY || pollInterval <= 0) return;
    const timer = setInterval(check, pollInterval);
    return () => clearInterval(timer);
  }, [check, pollInterval]);

  return { status, ready, error, checking, recheck: check };
}
