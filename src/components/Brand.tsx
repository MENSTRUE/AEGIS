export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand" aria-label="AEGIS">
      <svg className="brand-mark" viewBox="0 0 40 40" role="img" aria-label="AEGIS security monogram">
        <path fill="#60a5fa" d="M3 35 16 5H24L37 35H29L20 13 11 35Z" />
        <path fill="#38bdf8" d="M13.5 26 20 22 26.5 26 29 32 20 27 11 32Z" />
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
