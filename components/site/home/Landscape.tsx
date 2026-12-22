/* Ферганская долина: снежный хребет, тополя, поля. Солнце ночью становится луной. */
import { memo } from "react";
import { rng } from "../../../lib/soil/worm";

function ridge(seed: number, base: number, amp: number, step: number) {
  const r = rng(seed);
  const pts: [number, number][] = [];
  for (let x = -40; x <= 1480; x += step) pts.push([x, base - r() * amp * (0.45 + 0.55 * Math.sin((x / 1440) * Math.PI))]);
  return pts;
}
const far = ridge(12, 210, 170, 74);
const near = ridge(5, 262, 90, 96);
const path = (pts: [number, number][], floor: number) => `M${pts.map(([x, y]) => `${x} ${y.toFixed(0)}`).join("L")}L1480 ${floor}L-40 ${floor}Z`;
/* Снег — только на вершинах */
const snow = far
  .map(([x, y], i) => {
    const a = far[i - 1];
    const b = far[i + 1];
    if (!a || !b || y > a[1] || y > b[1] || y > 130) return "";
    const k = 0.42;
    const l = [x + (a[0] - x) * k, y + (a[1] - y) * k];
    const r = [x + (b[0] - x) * k, y + (b[1] - y) * k];
    return `M${x} ${y.toFixed(0)}L${l[0].toFixed(0)} ${l[1].toFixed(0)}L${(x - 8).toFixed(0)} ${(y + 24).toFixed(0)}L${(x + 4).toFixed(0)} ${(y + 38).toFixed(0)}L${(x + 14).toFixed(0)} ${(y + 22).toFixed(0)}L${r[0].toFixed(0)} ${r[1].toFixed(0)}Z`;
  })
  .join("");
const pr = rng(77);
const poplar = (x: number) => {
  const h = 74 + pr() * 46;
  const w = 7.5 + pr() * 3;
  const y = 322;
  return `M${x} ${y}C${x - w * 1.5} ${y - h * 0.3} ${x - w} ${y - h * 0.8} ${x} ${(y - h).toFixed(0)}C${x + w} ${y - h * 0.8} ${x + w * 1.5} ${y - h * 0.3} ${x} ${y}Z`;
};
const nearTrees = [676, 700, 762].map(poplar).join("");
const sideTrees = [868, 892, 1176, 1210, 1240, 1272, 1304, 1398].map(poplar).join("");
const rows = Array.from({ length: 19 }, (_, i) => {
  const k = i - 9;
  return `M${720 + k * 62} 318L${720 + k * 210} 430`;
}).join("");

export const Landscape = memo(function Landscape() {
  return (
    <svg className="land" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d={path(far, 330)} className="land__far" />
      <path d={snow} className="land__snow" />
      <path d={path(near, 340)} className="land__near" />
      <path d="M-10 306Q360 292 720 306T1450 300V420H-10Z" className="land__field" />
      <path d={nearTrees} className="land__trees land__trees--near" />
      <path d={sideTrees} className="land__trees" />
      <path d={rows} className="land__rows" />
    </svg>
  );
});

/* Трава по линии земли: короткий узор, повторяется по ширине */
const gr = rng(9);
const blades = Array.from({ length: 30 }, (_, i) => {
  const x = i * 8 + gr() * 6;
  const h = 7 + gr() * 15;
  const lean = (gr() - 0.5) * 10;
  return `M${x.toFixed(0)} 26Q${(x + 1).toFixed(0)} ${(26 - h * 0.6).toFixed(0)} ${(x + lean).toFixed(0)} ${(26 - h).toFixed(0)}Q${(x + 4).toFixed(0)} ${(26 - h * 0.5).toFixed(0)} ${(x + 4).toFixed(0)} 26Z`;
}).join("");

export const Grass = memo(function Grass({ id }: { id: string }) {
  return (
    <svg className="grass" width="100%" height="34" aria-hidden="true">
      <defs>
        <pattern id={id} width="240" height="34" patternUnits="userSpaceOnUse">
          <path d={blades} fill="currentColor" />
          <path d="M0 23H240V34H0Z" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="34" fill={`url(#${id})`} />
    </svg>
  );
});
