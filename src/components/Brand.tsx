export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand" aria-label="AEGIS">
      <svg className="brand-mark" viewBox="0 0 40 40" role="img" aria-label="AEGIS abstract mark">
        <path fill="#60a5fa" d="M8 17 15.3 5.7C18.5.9 24.3 1 27.3 6L38 24.5C43 34 29.6 40.2 24.8 31.8L18.9 21.8C16.3 17.4 12.2 16.1 8 17Z" />
        <circle cx="9" cy="29.5" r="7.5" fill="#3b82f6" />
      </svg>
      {!compact && <span className="brand-word">AEGIS</span>}
    </span>
  );
}

export function Status({
  children,
  tone = "info",
}: {
  children: React.ReactNode;
  tone?: "success" | "warning" | "danger" | "info" | "muted" | "teal";
}) {
  return (
    <span className={`status status-${tone}`}>
      <span className="status-dot" />
      {children}
    </span>
  );
}
