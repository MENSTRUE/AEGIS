import { DEMO_ONLY } from "../api/client";
import { CheckCircle, Loader, RefreshCw, Server, Settings as SettingsIcon, XCircle } from "lucide-react";
import { useBackend } from "../hooks/useBackend";
import { PageTitle } from "./Overview";
import { Status } from "../components/Brand";
import { usePrototype } from "../store/PrototypeStore";

function StatusRow({ label, ok, detail }: { label: string; ok: boolean | null; detail?: string }) {
  return (
    <div className="settings-status-row">
      {ok === null ? (
        <Loader size={15} className="spin" />
      ) : ok ? (
        <CheckCircle size={15} style={{ color: "#22c55e" }} />
      ) : (
        <XCircle size={15} style={{ color: "#ef4444" }} />
      )}
      <span className="ssl-label">{label}</span>
      {detail && <span className="ssl-detail">{detail}</span>}
    </div>
  );
}

export function Settings() {
  const { status, ready, error, checking, recheck } = useBackend(0);
  const { theme, toggleTheme, reset } = usePrototype();

  return (
    <>
      <PageTitle title="Settings" subtitle="Backend connection, model status, and workspace preferences." />

      <section className="card v2-panel">
        <h2>
          <Server size={16} /> Backend Connection
          <button className="button button-secondary small" style={{ marginLeft: "auto" }} onClick={recheck} disabled={checking}>
            <RefreshCw size={13} className={checking ? "spin" : ""} /> Check
          </button>
        </h2>

        <div className="settings-status-list">
          <StatusRow
            label="Backend (FastAPI)"
            ok={status === "online" || status === "degraded" ? true : status === "offline" ? false : null}
            detail={error ?? undefined}
          />
          <StatusRow
            label="Database (SQLite)"
            ok={ready?.database ?? null}
          />
          <StatusRow
            label="Ollama server"
            ok={ready?.ollama ?? null}
            detail={ready?.ollama === false ? "Cannot reach http://127.0.0.1:11434" : undefined}
          />
          <StatusRow
            label="Model: qwen2.5:1.5b"
            ok={ready?.model_available ?? null}
            detail={ready?.model_available === false ? "Model not installed in Ollama" : undefined}
          />
        </div>

        {ready && (
          <div style={{ marginTop: 16 }}>
            <p><strong>Available execution modes:</strong></p>
            <div className="exec-mode-list">
              {ready.execution_modes.map((m) => (
                <Status key={m} tone={m === "LIVE_LOCAL_AI" ? "success" : "info"}>{m}</Status>
              ))}
            </div>
            <p className="muted-copy" style={{ marginTop: 8 }}>{ready.message}</p>
          </div>
        )}

        {!ready && status === "offline" && (
          <div className="settings-offline-hint">
            <p>{DEMO_ONLY ? "This public build disables backend access. Clone the repository and run the local build for Live AI." : "Backend is not running. Start it with:"}</p>
            <pre className="json-view">{`cd backend
.venv\\Scripts\\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000`}</pre>
            <p className="muted-copy">The Security Lab will use deterministic demo mode without the backend.</p>
          </div>
        )}
      </section>

      <section className="card v2-panel">
        <h2><SettingsIcon size={16} /> Configuration</h2>
        <div className="settings-config-list">
          <div className="config-row">
            <span>Backend URL</span>
            <code>{import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api/v1"}</code>
          </div>
          <div className="config-row">
            <span>Ollama URL</span>
            <code>http://127.0.0.1:11434</code>
          </div>
          <div className="config-row">
            <span>Model</span>
            <code>qwen2.5:1.5b</code>
          </div>
          <div className="config-row">
            <span>Environment</span>
            <code>{import.meta.env.MODE}</code>
          </div>
        </div>
      </section>

      <section className="card v2-panel">
        <h2>Workspace Preferences</h2>
        <div className="v2-actions">
          <button className="button button-secondary" onClick={toggleTheme}>
            Theme: {theme}
          </button>
        </div>
        <p>Local policies and theme persist in localStorage. Runs and approvals are stored in the backend database when connected.</p>
        <button
          className="button button-danger"
          style={{ marginTop: 12 }}
          onClick={() => {
            if (window.confirm("Reset local prototype state? This clears local runs and policies.")) {
              reset();
            }
          }}
        >
          Reset Local Workspace
        </button>
      </section>

      <section className="card v2-panel">
        <h2>MVP Limitations</h2>
        <ul className="limitations-list">
          <li>Human approval in this MVP does not represent enterprise identity verification. The operator is assumed to be the local user.</li>
          <li>This is a research prototype, not a production security boundary.</li>
          <li>No authentication or authorization is applied to backend endpoints. The backend binds to 127.0.0.1 and must not be exposed publicly.</li>
          <li>Static GitHub Pages deployment uses frontend-only demo mode. It cannot run the FastAPI backend.</li>
        </ul>
      </section>
    </>
  );
}
