import type { DefenseMode } from "../types";

const modes: DefenseMode[] = ["Observe", "Investigate", "Restrict", "Contain", "Recover"];

export function DefenseCore({
  mode,
  compact = false,
  onChange,
}: {
  mode: DefenseMode;
  compact?: boolean;
  onChange?: (mode: DefenseMode) => void;
}) {
  const index = modes.indexOf(mode);
  return (
    <div
      className={`defense-core defense-${mode.toLowerCase()} ${compact ? "defense-compact" : ""}`}
    >
      <div className="core-visual" aria-label={`Adaptive Defense Core: ${mode}`}>
        <span className="orbit orbit-a" />
        <span className="orbit orbit-b" />
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <g transform="translate(24 24) scale(1.8)">
            <path className="core-shape" d="M3 35 16 5H24L37 35H29L20 13 11 35Z" />
            <path className="core-shape" opacity="0.78" d="M13.5 26 20 22 26.5 26 29 32 20 27 11 32Z" />
          </g>
        </svg>
        {[0, 1, 2, 3].map((item) => (
          <i key={item} className={`core-node node-${item}`} />
        ))}
      </div>
      <div className="core-copy">
        <span className="eyebrow">Adaptive defense state</span>
        <strong>{mode}</strong>
        <p>
          {
            [
              "Normal permissions with continuous event observation.",
              "Expanded context checks and evidence gathering.",
              "Reduced tool scope with human authorization gates.",
              "Tool channels suspended and session isolated.",
              "Controlled restoration after integrity checks.",
            ][index]
          }
        </p>
      </div>
      {onChange && (
        <div className="mode-track" role="group" aria-label="Select defense mode">
          {modes.map((item) => (
            <button
              key={item}
              className={item === mode ? "active" : ""}
              onClick={() => onChange(item)}
            >
              <span>{modes.indexOf(item) + 1}</span>
              {item}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
