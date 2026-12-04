import { AlertTriangle, CheckCircle, XCircle, Zap } from "lucide-react";
import { Status } from "./Brand";
import { useBackend } from "../hooks/useBackend";

export type BackendStatusVariant = "overview" | "lab" | "compact";

export interface BackendStatusProps {
  variant?: BackendStatusVariant;
  showDetails?: boolean;
  allowCloud?: boolean;
}

/**
 * Consistent backend status indicator component
 * Use this across all pages for uniform backend connectivity display
 */
export function BackendStatus({ variant = "overview", showDetails = true, allowCloud = false }: BackendStatusProps) {
  const { status, ready, error, checking } = useBackend(30000, allowCloud);

  const getStatusConfig = () => {
    switch (status) {
      case "online":
        return {
          tone: "success" as const,
          icon: <Zap size={12} />,
          label: "Live backend",
          description: ready?.backend
            ? "Connected to backend with full capabilities"
            : "Connected to cloud gateway",
          details: ready
            ? `Mode: ${ready.execution_modes.join(", ")}`
            : "Backend ready"
        };
      case "degraded":
        return {
          tone: "warning" as const,
          icon: <AlertTriangle size={12} />,
          label: "Degraded backend",
          description: "Backend connected but some features unavailable",
          details: ready
            ? `Missing: ${!ready.ollama ? "Ollama" : "Model"}`
            : "Limited capabilities"
        };
      case "offline":
        return {
          tone: "danger" as const,
          icon: <XCircle size={12} />,
          label: "Backend offline",
          description: "Showing local demo data only",
          details: error || "Backend unreachable"
        };
      default:
        return {
          tone: "info" as const,
          icon: checking ? <span className="spin" style={{ display: "inline-block" }}>⟳</span> : <AlertTriangle size={12} />,
          label: checking ? "Checking..." : "Unknown",
          description: "Checking backend connection",
          details: ""
        };
    }
  };

  const config = getStatusConfig();

  if (variant === "compact") {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <Status tone={config.tone}>
          {config.icon}
          <span style={{ marginLeft: 4 }}>{config.label}</span>
        </Status>
      </div>
    );
  }

  return (
    <div className={`backend-status backend-status-${variant}`}>
      <div className="backend-status-header">
        <Status tone={config.tone}>
          {config.icon}
          <span style={{ marginLeft: 4 }}>{config.label}</span>
        </Status>
        {ready && ready.model_available && (
          <div style={{ marginLeft: 8 }}>
            <Status tone="success">
              <CheckCircle size={10} /> Model ready
            </Status>
          </div>
        )}
      </div>
      
      {showDetails && (
        <div className="backend-status-details">
          <p className="muted-copy">{config.description}</p>
          {config.details && (
            <small className="mono" style={{ fontSize: 11 }}>
              {config.details}
            </small>
          )}
        </div>
      )}
    </div>
  );
}