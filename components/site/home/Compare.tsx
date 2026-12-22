/* «Что меняется в земле»: одна и та же грядка. Граница между истощённой и
   удобренной почвой идёт по полю вместе с прокруткой (CSS view timeline).
   Где браузер этого не умеет, граница стоит посередине. */
import type { CSSProperties } from "react";
import { useLanguage } from "../../../contexts/LanguageContext";
import { rng } from "../../../lib/soil/worm";
import { TomatoPlant, TomatoSymbols } from "./Tomato";

const PLANTS = [120, 360, 600, 840, 1080];
const GROUND = 300;

/* Корни: веер ломаных из одной точки */
function roots(seed: number, depth: number, spread: number, n: number) {
  const r = rng(seed);
  let d = "";
  for (let i = 0; i < n; i++) {
    const side = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
    const len = depth * (1 - Math.abs(side) * 0.5) * (0.75 + r() * 0.25);
    const x1 = side * spread * 0.55 + (r() - 0.5) * 14;
    d += `M0 0Q${x1.toFixed(0)} ${(len * 0.35).toFixed(0)} ${(side * spread + (r() - 0.5) * 16).toFixed(0)} ${len.toFixed(0)}`;
  }
  return d;
}
const ROOTS_BAD = roots(4, 62, 42, 5);
const ROOTS_GOOD = roots(8, 210, 104, 11);

/* Трещины в сухой корке и комочки в живой почве */
const rc = rng(21);
const CRACKS = Array.from({ length: 15 }, (_, i) => {
  const x = 40 + i * 80 + rc() * 40;
  const h = 40 + rc() * 70;
  return `M${x.toFixed(0)} ${GROUND}l${(rc() * 14 - 7).toFixed(0)} ${(h * 0.4).toFixed(0)}l${(rc() * 18 - 9).toFixed(0)} ${(h * 0.6).toFixed(0)}`;
}).join("");
const crumbs = Array.from({ length: 90 }, () => [rc() * 1200, GROUND + 16 + rc() * 240, 2 + rc() * 4.5]);
const drops = Array.from({ length: 16 }, () => [rc() * 1200, GROUND + 70 + rc() * 170]);

const WORMS = [
  "M210 440c22-22 40 18 64 0s36-24 58-6",
  "M690 480c20 20 42-16 62 2s40 12 52-8",
  "M960 410c18-20 38 14 58-2s34-18 50 0",
  "M470 390c18 18 34-14 54 0s30 14 46-4",
];

export function Compare() {
  const { t } = useLanguage();
  const c = t.site.compare;
  return (
    <section className="sec compare" id="compare">
      <div className="wrap">
        <div className="sec__head">
          <h2>{c.title}</h2>
          <p className="lead">{c.sub}</p>
        </div>
      </div>
      <figure className="compare__fig">
        <svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid slice" role="img" aria-label={c.alt}>
          <defs>
            <TomatoSymbols />
            <symbol id="tomato" overflow="visible">
              <TomatoPlant />
            </symbol>
          </defs>
            <rect width="1200" height={GROUND} className="compare__sky" />
            <rect y={GROUND} width="1200" height="260" fill="#B08A63" />
            <rect y={GROUND + 120} width="1200" height="140" fill="#9A7450" />
            <path d={CRACKS} className="compare__cracks" />
            {PLANTS.map((x, i) => (
              <g key={x}>
                <path d={ROOTS_BAD} transform={`translate(${x} ${GROUND})`} className="compare__roots" />
                <g transform={`translate(${x - 88} ${GROUND - 254}) scale(.55)`} style={{ "--g": 0.36 + (i % 2) * 0.06 } as CSSProperties} className="pale">
                  <use href="#tomato" />
                </g>
              </g>
            ))}
        </svg>
        <svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="compare__good">
            <rect width="1200" height={GROUND} className="compare__sky compare__sky--good" />
            <rect y={GROUND} width="1200" height="260" fill="#3A2215" />
            <rect y={GROUND + 150} width="1200" height="110" fill="#2A170D" />
            {crumbs.map(([x, y, r], i) => (
              <circle key={i} cx={x.toFixed(0)} cy={y.toFixed(0)} r={r.toFixed(1)} fill={i % 3 ? "#150B06" : "#6B4329"} />
            ))}
            {drops.map(([x, y], i) => (
              <path key={i} d="M0-7C4-1 5 2 5 4A5 5 0 0 1-5 4C-5 2-4-1 0-7Z" transform={`translate(${x.toFixed(0)} ${y.toFixed(0)})`} fill="#7CC4E8" />
            ))}
            {PLANTS.map((x) => (
              <path key={x} d={ROOTS_GOOD} transform={`translate(${x} ${GROUND})`} className="compare__roots compare__roots--good" />
            ))}
            {WORMS.map((d) => (
              <g key={d} className="compare__worm">
                <path d={d} />
                <path d={d} />
              </g>
            ))}
            {PLANTS.map((x, i) => (
              <g key={x} transform={`translate(${x - 92} ${GROUND - 266}) scale(.575)`} style={{ "--g": 0.95 + (i % 2) * 0.05 } as CSSProperties}>
                <use href="#tomato" />
              </g>
            ))}
        </svg>
        <span className="compare__line" aria-hidden="true" />
        <figcaption>
          <span>{c.after}</span>
          <span>{c.before}</span>
        </figcaption>
      </figure>
      <dl className="wrap facts">
        {c.facts.map((f) => (
          <div key={f.v}>
            <dt>
              <b>{f.v}</b> {f.t}
            </dt>
            <dd>{f.d}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
