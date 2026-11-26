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
          <path
            className="core-shape"
            d="M37 81 68 31a12 12 0 0 1 17-3l4 3a12 12 0 0 1 3 17L61 98a12 12 0 0 1-17 3l-4-3a12 12 0 0 1-3-17Z"
          />
          <path className="core-cut" d="m50 83 34-12-22 22a9 9 0 0 1-12-10Z" />
          <circle className="core-dot" cx="31" cy="32" r="10" />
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
