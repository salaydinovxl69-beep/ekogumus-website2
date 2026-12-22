/* Неровная линия земли между почвой и светлой частью страницы. */
import { rng } from "../../lib/soil/worm";

function edge(seed: number, amp: number) {
  const r = rng(seed);
  const pts: string[] = [];
  let y = 20;
  for (let x = 0; x <= 1440; x += 24) {
    y += (20 - y) * 0.25 + (r() - 0.5) * amp;
    pts.push(`${x} ${Math.max(3, Math.min(37, y)).toFixed(1)}`);
  }
  return pts.join("L");
}

const PATHS = [3, 11, 29, 47].map((s) => edge(s, 15));

/** fill — сторона, которую закрашивает фигура: "down" — ниже линии, "up" — выше */
export function GroundEdge({ side, tone, variant = 0 }: { side: "up" | "down"; tone: string; variant?: number }) {
  const line = PATHS[variant % PATHS.length];
  const d = side === "down" ? `M0 40L${line}L1440 40Z` : `M0 0L${line}L1440 0Z`;
  return (
    <svg className={`edge edge--${side}`} viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true" style={{ color: tone }}>
      <path d={d} fill="currentColor" />
    </svg>
  );
}
