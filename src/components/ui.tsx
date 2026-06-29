import type { ReactNode } from "react";
import type { Side } from "../lib/types";

/** A billiard-ball style avatar showing a player's initial. */
export function Ball({
  side,
  label,
  size = 44,
}: {
  side: Side;
  label: string;
  size?: number;
}) {
  const initial = (label.trim()[0] || "?").toUpperCase();
  return (
    <span
      className={`ball ball-${side}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      <span className="ball-shine" />
      <span className="ball-letter">{initial}</span>
    </span>
  );
}

/** A small labeled statistic. */
export function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: ReactNode;
  accent?: boolean;
}) {
  return (
    <div className={`stat${accent ? " stat-accent" : ""}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

/** Progress toward a race-to target. */
export function RaceProgress({
  side,
  value,
  target,
}: {
  side: Side;
  value: number;
  target: number;
}) {
  const pct = Math.max(0, Math.min(100, (value / target) * 100));
  return (
    <div className="race-progress" role="presentation">
      <div
        className={`race-progress-fill side-${side}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
