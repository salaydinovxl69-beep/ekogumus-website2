/* Анимированные иллюстрации скрытой QR-страницы.
   Объём — многослойными градиентами, бликами, рефлексами и мягкими тенями;
   мелкие детали (гранулы, зёрна, растения в рядах, волокна) генерируются
   детерминированно (одинаково на сервере и в браузере).
   Движение — CSS-анимации и SMIL (<animateMotion>, <animate>).
   Сцена рисуется, когда подходит к экрану; вне экрана — пауза;
   при prefers-reduced-motion — один застывший кадр. Стили: styles/qr-art.css. */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, "");

/* ---------- Геометрия ---------- */
type Pt = [number, number];
const f = (n: number) => Math.round(n * 10) / 10;
const D2R = Math.PI / 180;

/** Детерминированный генератор случайных чисел. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Плавная кривая через точки (Catmull-Rom → кубические Безье). */
function smooth(pts: Pt[], closed = true) {
  const n = pts.length;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = closed ? pts[(i + 2) % n] : pts[Math.min(i + 2, n - 1)];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? d + "Z" : d;
}

/** Неровный «камешек»/гранула. */
function blob(cx: number, cy: number, rx: number, ry: number, n: number, jit: number, rnd: () => number, rot = 0) {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    const k = 1 + (rnd() * 2 - 1) * jit;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}

/** Эллипс (с поворотом) как подпуть — много эллипсов одним <path>. */
function ell(x: number, y: number, rx: number, ry: number, deg = 0) {
  const c = Math.cos(deg * D2R);
  const s = Math.sin(deg * D2R);
  return `M${f(x - rx * c)} ${f(y - rx * s)}a${f(rx)} ${f(ry)} ${f(deg)} 1 0 ${f(2 * rx * c)} ${f(2 * rx * s)}a${f(rx)} ${f(ry)} ${f(deg)} 1 0 ${f(-2 * rx * c)} ${f(-2 * rx * s)}Z`;
}

/** Зубчатый край листочка (томат): заострённый эллипс с зубцами. */
function leaflet(len: number, wid: number, teeth: number) {
  const pts: Pt[] = [];
  const n = teeth * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = t * len;
    const w = Math.sin(Math.PI * Math.pow(t, 0.85)) * wid * (i % 2 ? 1 : 0.82);
    pts.push([x, -w]);
  }
  for (let i = n - 1; i >= 1; i--) {
    const t = i / n;
    const x = t * len;
    const w = Math.sin(Math.PI * Math.pow(t, 0.85)) * wid * (i % 2 ? 0.82 : 1);
    pts.push([x, w]);
  }
  return `M0 0${pts.map((p) => `L${f(p[0])} ${f(p[1])}`).join("")}Z`;
}

/* ---------- Градиенты ---------- */
type Stop = [number, string, number?];
function Lg({ id, s, x2 = 0, y2 = 1, x1 = 0, y1 = 0, user }: { id: string; s: Stop[]; x1?: number; y1?: number; x2?: number; y2?: number; user?: boolean }) {
  return (
    <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2} gradientUnits={user ? "userSpaceOnUse" : undefined}>
      {s.map(([o, c, op], i) => (
        <stop key={i} offset={o} stopColor={c} stopOpacity={op} />
      ))}
    </linearGradient>
  );
}
function Rg({ id, s, cx = 0.35, cy = 0.3, r = 0.75, cls }: { id: string; s: Stop[]; cx?: number; cy?: number; r?: number; cls?: string[] }) {
  return (
    <radialGradient id={id} cx={cx} cy={cy} r={r}>
      {s.map(([o, c, op], i) => (
        <stop key={i} className={cls?.[i]} offset={o} stopColor={c} stopOpacity={op} />
      ))}
    </radialGradient>
  );
}
/** Глянцевая сфера: блик → цвет → тень. */
const sphere = (id: string, light: string, base: string, dark: string) => (
  <Rg id={id} s={[[0, "#fff", 0.95], [0.12, light], [0.55, base], [1, dark]]} cx={0.36} cy={0.3} r={0.78} />
);

/* ---------- Обёртка сцены ---------- */
const prefersStill = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

type ArtProps = { label: string; className?: string; viewBox: string; slice?: boolean; wide?: boolean; eager?: boolean; children: ReactNode };

/** Сцена: рисуется у экрана (eager — сразу, в т.ч. в пререндере), пауза вне экрана. */
export function Art({ label, className = "", viewBox, slice, wide, eager, children }: ArtProps) {
  const ref = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [shown, setShown] = useState(false);
  const [play, setPlay] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setShown(true);
        setPlay(e.isIntersecting);
      },
      { rootMargin: "160px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const drawn = shown || !!eager;
  const still = shown && prefersStill();

  useEffect(() => {
    const s = svg.current;
    if (!s || !drawn) return;
    try {
      if (prefersStill()) {
        s.setCurrentTime(1.7); // объекты на траекториях — в «живых» позициях
        s.pauseAnimations();
      } else if (play) s.unpauseAnimations();
      else s.pauseAnimations();
    } catch {
      // SMIL не поддерживается — ничего страшного
    }
  }, [drawn, play]);

  return (
    <figure ref={ref} className={`qart ${className}`.trim()} role="img" aria-label={label} data-play={play && !still ? "on" : "off"}>
      <svg ref={svg} viewBox={viewBox} preserveAspectRatio={slice ? "xMidYMid slice" : undefined} className={wide ? "qart__wide" : undefined} aria-hidden="true" focusable="false">
        {drawn ? children : null}
      </svg>
    </figure>
  );
}

/* ======================================================================
   ШАПКА: рассвет над Ферганской долиной
   ====================================================================== */
function wheat(x: number, h: number, lean: number, rnd: () => number) {
  const by = 152;
  const tx = x + lean;
  const ty = by - h;
  const ang = Math.atan2(-(h * 0.25), lean * 0.4) ; // направление колоса — по касательной стебля
  const dx = Math.cos(ang);
  const dy = Math.sin(ang);
  let kern = "";
  let awn = "";
  for (let i = 0; i < 7; i++) {
    const px = tx + dx * i * 2.3;
    const py = ty + dy * i * 2.3;
    const base = Math.atan2(dy, dx) / D2R;
    for (const side of [-1, 1]) {
      const a = base + side * 32;
      const kx = px + Math.cos(a * D2R) * 1.6;
      const ky = py + Math.sin(a * D2R) * 1.6;
      kern += ell(kx, ky, 2.3, 1.15, a);
      awn += `M${f(kx + Math.cos(a * D2R) * 2)} ${f(ky + Math.sin(a * D2R) * 2)}l${f(Math.cos((a + side * -8) * D2R) * (6 + rnd() * 3))} ${f(Math.sin((a + side * -8) * D2R) * (6 + rnd() * 3))}`;
    }
  }
  const topx = tx + dx * 16.5;
  const topy = ty + dy * 16.5;
  kern += ell(topx, topy, 2, 1.1, Math.atan2(dy, dx) / D2R);
  const leafDir = rnd() > 0.5 ? 1 : -1;
  const lx = x + lean * 0.25;
  const ly = by - h * 0.42;
  const leaf = `M${f(lx)} ${f(ly)}q${f(leafDir * 8)} ${f(-4)} ${f(leafDir * 15)} ${f(4 + rnd() * 4)}q${f(-leafDir * 8)} ${f(-5)} ${f(-leafDir * 15)} ${f(-2.4)}Z`;
  return { stem: `M${f(x)} ${by}Q${f(x + lean * 0.35)} ${f(by - h * 0.5)} ${f(tx)} ${f(ty)}`, kern, awn, leaf };
}

export function HeroScene({ label }: { label: string }) {
  const u = useUid();
  const rnd = rng(11);
  const sun: Pt = [300, 82];

  // дальние горы с вершинами в снегу
  const ridge: Pt[] = [[-10, 80], [14, 63], [30, 71], [52, 55], [70, 69], [96, 50], [118, 73], [146, 59], [160, 67], [184, 47], [214, 71], [240, 57], [258, 65], [282, 52], [310, 75], [336, 61], [352, 68], [376, 50], [410, 72]];
  const ridgeJ: Pt[] = [];
  ridge.forEach((p, i) => {
    ridgeJ.push(p);
    const q = ridge[i + 1];
    if (q) ridgeJ.push([(p[0] + q[0]) / 2 + (rnd() - 0.5) * 4, (p[1] + q[1]) / 2 + (rnd() - 0.5) * 5]);
  });
  const far = `M-10 110${ridgeJ.map((p) => `L${f(p[0])} ${f(p[1])}`).join("")}L410 110Z`;
  let snow = "";
  let shade = "";
  for (let i = 1; i < ridge.length - 1; i++) {
    const [px, py] = ridge[i];
    const [lx, ly] = ridge[i - 1];
    const [rx, ry] = ridge[i + 1];
    if (py > ly || py > ry) continue;
    shade += `M${px} ${py}L${rx} ${ry}L${f(px + (rx - px) * 0.25)} 100Z`;
    if (py > 58) continue;
    const d = 8;
    const tl = d / (ly - py);
    const tr = d / (ry - py);
    const a: Pt = [px + (lx - px) * tl, py + (ly - py) * tl];
    const b: Pt = [px + (rx - px) * tr, py + (ry - py) * tr];
    snow += `M${px} ${py}L${f(a[0])} ${f(a[1])}L${f(a[0] + (b[0] - a[0]) * 0.25)} ${f(a[1] - 2.6)}L${f(a[0] + (b[0] - a[0]) * 0.45)} ${f(py + d + 1.6)}L${f(a[0] + (b[0] - a[0]) * 0.65)} ${f(py + d - 2.4)}L${f(a[0] + (b[0] - a[0]) * 0.82)} ${f(py + d + 1)}L${f(b[0])} ${f(b[1])}Z`;
  }
  // ближний хребет
  const mid: Pt[] = [];
  for (let x = -10; x <= 410; x += 14) mid.push([x, 80 + Math.sin(x / 37) * 4 + Math.sin(x / 13) * 1.6 + rnd() * 3]);
  const midPath = `M-10 112${mid.map((p) => `L${f(p[0])} ${f(p[1])}`).join("")}L410 112Z`;

  // тополя вдоль холма
  const poplars: { x: number; y: number; h: number }[] = [];
  for (let x = 4; x < 400; x += 7 + rnd() * 7) {
    if (x > 268 && x < 330) continue; // окно на солнце
    const y = 92 - Math.sin(x / 50) * 2.2;
    poplars.push({ x, y, h: 8 + rnd() * 7 });
  }
  let orchard = "";
  let orchardHl = "";
  for (let i = 0; i < 26; i++) {
    const x = 20 + rnd() * 360;
    const y = 95 + rnd() * 3;
    const r = 2 + rnd() * 1.6;
    orchard += ell(x, y, r * 1.2, r);
    orchardHl += ell(x - r * 0.35, y - r * 0.35, r * 0.55, r * 0.45);
  }

  // лоскутные поля
  const xs0 = [-10, 38, 92, 150, 206, 262, 318, 370, 410];
  const cols = ["#a3b96c", "#cdb768", "#8aad58", "#b58e5e", "#9cbf63", "#d2bf74", "#7fa652", "#c3a865"];
  const patches = xs0.slice(0, -1).map((x0, i) => {
    const x1 = xs0[i + 1];
    const b0 = 200 + (x0 - 200) * 1.7;
    const b1 = 200 + (x1 - 200) * 1.7;
    return { d: `M${x0} 96L${x1} 96L${f(b1)} 112L${f(b0)} 112Z`, c: cols[i], plowed: cols[i] === "#b58e5e", x0, x1, b0, b1 };
  });

  // ряды посевов в перспективе
  const VP: Pt = [200, 86];
  let rowLines = "";
  let plantsDark = "";
  let plantsLight = "";
  for (let k = -12; k <= 12; k++) {
    const xAt = (y: number) => VP[0] + k * 0.55 * (y - VP[1]);
    rowLines += `M${f(xAt(112))} 112L${f(xAt(152))} 152`;
    for (let j = 0; j <= 7; j++) {
      const y = 112 + 40 * Math.pow(j / 7, 1.35);
      const s = ((y - VP[1]) / 66) * 3.3;
      const x = xAt(y);
      if (x < -10 || x > 410) continue;
      plantsDark += ell(x, y - s * 0.5, s * 1.45, s * 0.85);
      plantsLight += ell(x - s * 0.35, y - s * 0.85, s * 0.7, s * 0.42, -12);
    }
  }

  // колосья на переднем плане
  const stalks = [
    ...[4, 10, 17, 23, 30, 38, 46].map((x) => ({ x, h: 40 + rnd() * 18, lean: 2 + rnd() * 6 })),
    ...[350, 357, 364, 371, 379, 388, 396].map((x) => ({ x, h: 40 + rnd() * 18, lean: -2 - rnd() * 6 })),
  ].map((s) => ({ ...s, ...wheat(s.x, s.h, s.lean, rnd) }));

  const cloud = (x: number, y: number, s: number, key: string, cls: string) => (
    <g key={key} className={`hs-cloud ${cls}`} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d={ell(0, 2.5, 28, 5.5) + ell(-13, -3, 10, 8.5) + ell(0, -7, 13, 11) + ell(14, -3, 10, 8) + ell(23, 0.5, 7, 5) + ell(-23, 0.5, 7, 5)} fill={`url(#${u}cl)`} />
      <path d={ell(0, 4, 24, 3.4)} fill="#d9a98a" opacity=".35" />
      <path d={ell(-4, -10, 6, 3.4, -10)} fill="#fff" opacity=".7" />
    </g>
  );

  return (
    <Art label={label} className="qart--hero" viewBox="0 0 400 150" slice eager>
      <defs>
        <Lg id={`${u}sky`} s={[[0, "#e9b47c"], [0.45, "#f6d3a1"], [1, "#fcefd8"]]} />
        <Rg id={`${u}sun`} s={[[0, "#fffdf2"], [0.5, "#ffe592"], [1, "#f7ac44"]]} cx={0.45} cy={0.42} r={0.6} />
        <Rg id={`${u}glow`} s={[[0, "#ffe8a8", 0.95], [0.35, "#ffd98a", 0.45], [1, "#ffd98a", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <radialGradient id={`${u}beam`} cx={sun[0]} cy={sun[1]} r="190" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff4d0" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff4d0" stopOpacity="0" />
        </radialGradient>
        <Lg id={`${u}far`} s={[[0, "#a99cb5"], [0.6, "#c8b7bd"], [1, "#e3cbb8"]]} />
        <Lg id={`${u}snow`} s={[[0, "#ffffff"], [1, "#e6e0ee"]]} />
        <Lg id={`${u}mid`} s={[[0, "#8f9a86"], [1, "#b9b498"]]} />
        <Lg id={`${u}mist`} s={[[0, "#fff6e6", 0], [0.5, "#fff6e6", 0.75], [1, "#fff6e6", 0]]} />
        <Lg id={`${u}hill`} s={[[0, "#9db46d"], [1, "#7c9a52"]]} />
        <Lg id={`${u}pop`} s={[[0, "#5d8a43"], [0.55, "#3e6a2e"], [1, "#26461d"]]} x2={1} y2={0} />
        <Lg id={`${u}near`} s={[[0, "#79a24c"], [1, "#4a7a2e"]]} />
        <Lg id={`${u}cl`} s={[[0, "#fffdf8"], [0.6, "#fbe9d8"], [1, "#efc9ae"]]} />
        <Lg id={`${u}ear`} s={[[0, "#f4d98a"], [0.5, "#dfb456"], [1, "#a97a2a"]]} x2={1} y2={1} />
        <Lg id={`${u}stem`} s={[[0, "#c9b25a"], [1, "#8a8a3c"]]} />
        <Lg id={`${u}light`} s={[[0, "#fff1c8", 0.5], [1, "#fff1c8", 0]]} x1={1} y1={0} x2={0} y2={0.6} />
      </defs>
      <rect width="400" height="150" fill={`url(#${u}sky)`} />
      <g className="hs-rays" style={{ transformOrigin: `${sun[0]}px ${sun[1]}px` }}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = i * 30 * D2R;
          const w = 4.5 * D2R;
          return <path key={i} d={`M${sun[0]} ${sun[1]}L${f(sun[0] + Math.cos(a - w) * 200)} ${f(sun[1] + Math.sin(a - w) * 200)}L${f(sun[0] + Math.cos(a + w) * 200)} ${f(sun[1] + Math.sin(a + w) * 200)}Z`} fill={`url(#${u}beam)`} />;
        })}
      </g>
      <circle className="hs-glow" cx={sun[0]} cy={sun[1]} r="62" fill={`url(#${u}glow)`} />
      <circle className="hs-sun" cx={sun[0]} cy={sun[1]} r="17" fill={`url(#${u}sun)`} />
      {cloud(78, 30, 1, "c1", "hs-cloud--1")}
      {cloud(196, 18, 0.65, "c2", "hs-cloud--2")}
      {cloud(360, 34, 0.8, "c3", "hs-cloud--3")}
      <g className="hs-birds">
        {[
          [30, 44, 0.75, "0.55s"],
          [48, 36, 0.6, "0.62s"],
          [60, 50, 0.5, "0.5s"],
        ].map(([x, y, s, d], i) => (
          <path key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke="#4d4038" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d="M-8 0q4-5 8 0q4-5 8 0">
            <animate attributeName="d" dur={String(d)} repeatCount="indefinite" values="M-8 0q4-5 8 0q4-5 8 0;M-8 2q4 1 8 -2q4 3 8 2;M-8 0q4-5 8 0q4-5 8 0" />
          </path>
        ))}
      </g>
      <path d={far} fill={`url(#${u}far)`} />
      <path d={shade} fill="#3a2b4a" opacity=".13" />
      <path d={snow} fill={`url(#${u}snow)`} />
      <path d={midPath} fill={`url(#${u}mid)`} opacity=".9" />
      <rect className="hs-mist" x="-20" y="74" width="440" height="22" fill={`url(#${u}mist)`} />
      <path d="M-10 94C40 87 90 89 140 92S240 87 300 90 380 93 410 90V150H-10Z" fill={`url(#${u}hill)`} />
      <path d={orchard} fill="#46703a" />
      <path d={orchardHl} fill="#7aa45a" opacity=".8" />
      {poplars.map((p, i) => (
        <g key={i}>
          <path d={`M${f(p.x)} ${f(p.y)}v-3`} stroke="#4d3b28" strokeWidth=".8" />
          <ellipse cx={f(p.x)} cy={f(p.y - 2 - p.h / 2)} rx={f(1.6 + p.h * 0.08)} ry={f(p.h / 2)} fill={`url(#${u}pop)`} />
        </g>
      ))}
      {/* хутор */}
      <g transform="translate(118 89)">
        <path d="M0 0h12v-7h-12z" fill="#efe3c8" />
        <path d="M-1.5 -6.5l7.5-5 7.5 5z" fill="#a5452e" />
        <path d="M14 0h9v-5h-9z" fill="#e7d6b4" />
        <path d="M13 -4.6l5.5-3.6 5.5 3.6z" fill="#8e3a28" />
        <path d="M2.5-4h2v2h-2zM7.5-4h2v2h-2z" fill="#5d6f7a" />
      </g>
      {patches.map((p, i) => (
        <g key={i}>
          <path d={p.d} fill={p.c} />
          {p.plowed && <path d={[99, 102.5, 106, 109.5].map((y) => { const t = (y - 96) / 16; return `M${f(p.x0 + (p.b0 - p.x0) * t)} ${y}L${f(p.x1 + (p.b1 - p.x1) * t)} ${y}`; }).join("")} stroke="#7d5a38" strokeWidth=".7" opacity=".6" />}
        </g>
      ))}
      <path d="M-10 96H410" stroke="#6e8a48" strokeWidth=".8" opacity=".5" />
      <path d="M-10 112H410V152H-10Z" fill={`url(#${u}near)`} />
      <path d={rowLines} stroke="#3a5e24" strokeWidth="1" opacity=".35" />
      <path d={plantsDark} fill="#3f6d2a" />
      <path d={plantsLight} fill="#86b55a" />
      <rect x="180" y="60" width="220" height="92" fill={`url(#${u}light)`} />
      {stalks.map((s, i) => (
        <g key={i} className="hs-stalk" style={{ transformOrigin: `${s.x}px 152px`, animationDelay: `${-(i % 5) * 0.8}s` }}>
          <path d={s.leaf} fill="#9aa84c" />
          <path d={s.stem} stroke={`url(#${u}stem)`} strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <path d={s.awn} stroke="#e6cd84" strokeWidth=".45" strokeLinecap="round" />
          <path d={s.kern} fill={`url(#${u}ear)`} stroke="#9b6f26" strokeWidth=".3" />
        </g>
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} className="hs-pollen" cx={f(150 + rnd() * 240)} cy={f(96 + rnd() * 40)} r={f(0.8 + rnd() * 0.9)} fill="#fff6d2" style={{ animationDelay: `${-i * 0.9}s` }} />
      ))}
    </Art>
  );
}

/* ======================================================================
   Наночастица → линза 100 нм → клетка растения
   ====================================================================== */
function Chloroplast({ u }: { u: string }) {
  return (
    <>
      <ellipse rx="11" ry="5.4" fill={`url(#${u}chl)`} stroke="#256826" strokeWidth=".7" />
      <ellipse rx="9.4" ry="4" fill="none" stroke="#a6e08a" strokeWidth=".4" opacity=".55" />
      <path d="M-8.4 0H8.4M-6 -1.6L6 1.6" stroke="#3a8a37" strokeWidth=".45" opacity=".8" />
      {[-5.6, 0, 5.6].map((x) => (
        <g key={x}>
          {[-1.7, -0.3, 1.1].map((y) => (
            <rect key={y} x={x - 1.8} y={y} width="3.6" height=".9" rx=".4" fill="#1c561f" />
          ))}
        </g>
      ))}
      <ellipse cx="2.8" cy="-2.9" rx="1.6" ry=".9" fill="#f7f3dc" opacity=".9" />
      <ellipse cx="-3" cy="-3.4" rx="4.6" ry="1.2" fill="#fff" opacity=".28" />
    </>
  );
}

function Mito() {
  return (
    <>
      <rect x="-7.4" y="-3.5" width="14.8" height="7" rx="3.5" fill="url(#MITO)" stroke="#b05a1e" strokeWidth=".6" />
      <path d="M-5.6 0q.9-2.6 1.8 0t1.8 0 1.8 0 1.8 0 1.8 0 1.8 0" stroke="#fde6c2" strokeWidth=".8" fill="none" />
      <ellipse cx="-1.6" cy="-2" rx="3.6" ry=".8" fill="#fff" opacity=".35" />
    </>
  );
}

export function NanoScene({ label }: { label: string }) {
  const u = useUid();
  const rnd = rng(23);
  const G: Pt = [64, 82];
  const gran: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < 30; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 30;
    gran.push({ x: G[0] + Math.cos(a) * d, y: G[1] + Math.sin(a) * d, r: 3 + rnd() * 4.4 });
  }
  gran.sort((a, b) => a.y - b.y);
  let granShadow = "";
  gran.forEach((g) => (granShadow += blob(g.x + 0.8, g.y + 1.1, g.r, g.r * 0.9, 7, 0.18, rng(Math.round(g.x * 31 + g.y)))));
  let fibers = "";
  for (let i = 0; i < 8; i++) {
    const a = rnd() * Math.PI * 2;
    const d = rnd() * 22;
    const x = G[0] + Math.cos(a) * d;
    const y = G[1] + Math.sin(a) * d;
    fibers += `M${f(x)} ${f(y)}q${f((rnd() - 0.5) * 14)} ${f((rnd() - 0.5) * 14)} ${f((rnd() - 0.5) * 18)} ${f((rnd() - 0.5) * 18)}`;
  }
  let specks = "";
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 34;
    specks += ell(G[0] + Math.cos(a) * d, G[1] + Math.sin(a) * d, 0.5 + rnd() * 0.5, 0.5 + rnd() * 0.4);
  }
  const L: Pt = [162, 80];
  const nano = Array.from({ length: 34 }, () => {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 27;
    return { x: L[0] + Math.cos(a) * d, y: L[1] + Math.sin(a) * d, r: 1.5 + rnd() * 1.8 };
  });
  let cyto = "";
  for (let i = 0; i < 70; i++) cyto += ell(244 + rnd() * 102, 18 + rnd() * 124, 0.4 + rnd() * 0.4, 0.4 + rnd() * 0.3);
  let ribo = "";
  for (let i = 0; i < 34; i++) ribo += ell(246 + rnd() * 98, 20 + rnd() * 120, 0.45, 0.45);
  let fiber = "";
  for (let x = 180; x < 380; x += 3.2) fiber += `M${f(x)} 0L${f(x + 160)} 160`;
  let chrom = "";
  for (let i = 0; i < 22; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * 12;
    chrom += ell(324 + Math.cos(a) * d, 42 + Math.sin(a) * d, 0.7, 0.5, rnd() * 180);
  }
  const targets = [36, 58, 80, 102, 124];
  const flight = targets.map((ty, i) => `M194 ${70 + i * 5}C214 ${70 + i * 5} 222 ${ty} 240 ${ty}L252 ${ty + (i - 2) * 2}`);
  const stream = "M248 92a40 44 0 1 1 80 0a40 44 0 1 1 -80 0";

  return (
    <Art label={label} className="qart--nano" viewBox="0 0 360 160">
      <defs>
        <Rg id={`${u}gr`} s={[[0, "#b48659"], [0.5, "#6e4728"], [1, "#2a180b"]]} cx={0.36} cy={0.3} r={0.8} />
        <Rg id={`${u}gg`} s={[[0, "#e0b483"], [0.45, "#8f633b"], [1, "#3f2714"]]} cx={0.35} cy={0.3} r={0.85} />
        <Rg id={`${u}np`} s={[[0, "#fff3dc"], [0.25, "#d9a86e"], [0.7, "#8a5a32"], [1, "#4a2c16"]]} cx={0.35} cy={0.3} r={0.85} />
        <Rg id={`${u}halo`} s={[[0, "#e0a35e", 0.5], [1, "#e0a35e", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Rg id={`${u}shadow`} s={[[0, "#000", 0.38], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Rg id={`${u}hl`} s={[[0, "#fff", 0.6], [1, "#fff", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Rg id={`${u}lens`} s={[[0, "#fffaf0"], [0.8, "#f4ead6"], [1, "#e2d2b4"]]} cx={0.45} cy={0.4} r={0.6} />
        <Lg id={`${u}rim`} s={[[0, "#cfc2a6"], [0.3, "#7a6c58"], [0.65, "#4c4032"], [1, "#a5967c"]]} x2={1} y2={1} />
        <Lg id={`${u}wall`} s={[[0, "#a6d987"], [1, "#5a9845"]]} x2={1} y2={1} />
        <Lg id={`${u}cyto`} s={[[0, "#f4fbeb"], [1, "#d3eac0"]]} x2={1} y2={1} />
        <Rg id={`${u}vac`} s={[[0, "#fbfeff"], [0.7, "#dbeff6"], [1, "#bfe0ec"]]} cx={0.4} cy={0.35} r={0.75} />
        <Rg id={`${u}nuc`} s={[[0, "#f1e9fa"], [0.6, "#c4b0e2"], [1, "#9a80c6"]]} cx={0.4} cy={0.35} r={0.75} />
        <Rg id={`${u}nucl`} s={[[0, "#a58bd2"], [1, "#4b327c"]]} cx={0.35} cy={0.3} r={0.8} />
        <Lg id={`${u}chl`} s={[[0, "#9ee07a"], [0.5, "#4fa543"], [1, "#2a7a2c"]]} />
        <Lg id="MITO" s={[[0, "#fbc98a"], [1, "#d27a32"]]} />
        <clipPath id={`${u}lc`}>
          <circle cx={L[0]} cy={L[1]} r="31.5" />
        </clipPath>
        <clipPath id={`${u}wb`}>
          <path clipRule="evenodd" d="M266 10h58a30 30 0 0 1 30 30v80a30 30 0 0 1 -30 30h-58a30 30 0 0 1 -30 -30v-80a30 30 0 0 1 30 -30zM266 15.5h58a24.5 24.5 0 0 1 24.5 24.5v80a24.5 24.5 0 0 1 -24.5 24.5h-58a24.5 24.5 0 0 1 -24.5 -24.5v-80a24.5 24.5 0 0 1 24.5 -24.5z" />
        </clipPath>
      </defs>

      {/* гранула биогумуса */}
      <ellipse cx={G[0]} cy="128" rx="40" ry="7" fill={`url(#${u}shadow)`} />
      <g className="ns-big">
        <path d={blob(G[0], G[1], 40, 39, 16, 0.06, rng(5))} fill={`url(#${u}gr)`} />
        <path d={granShadow} fill="#1e1107" opacity=".55" />
        {gran.map((g, i) => (
          <path key={i} d={blob(g.x, g.y, g.r, g.r * 0.9, 7, 0.18, rng(Math.round(g.x * 31 + g.y)))} fill={`url(#${u}gg)`} opacity={0.75 + (i % 4) * 0.06} />
        ))}
        <path d={fibers} stroke="#d8b07c" strokeWidth=".7" fill="none" opacity=".55" strokeLinecap="round" />
        <path d={specks} fill="#f1e5cc" opacity=".8" />
        <ellipse cx="48" cy="62" rx="17" ry="10" transform="rotate(-30 48 62)" fill={`url(#${u}hl)`} />
        <path d="M100 84A38 38 0 0 1 72 119" stroke="#f3cf98" strokeWidth="1.6" fill="none" opacity=".45" strokeLinecap="round" />
      </g>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path key={i} className="ns-frag" d={blob(102, 64 + i * 6, 2 + (i % 3) * 0.6, 1.8 + (i % 2) * 0.5, 6, 0.2, rng(70 + i))} fill={`url(#${u}gg)`} style={{ animationDelay: `${i * 0.42}s` }} />
      ))}

      {/* линза-увеличение */}
      <path d={`M100 72L${L[0] - 12} ${L[1] - 31}M100 80L${L[0] - 12} ${L[1] + 31}`} stroke="#8a7d6a" strokeWidth=".8" strokeDasharray="2 2" opacity=".7" />
      <circle cx={L[0]} cy={L[1]} r="34" fill="#000" opacity=".08" transform="translate(1.5 2.5)" />
      <circle cx={L[0]} cy={L[1]} r="32" fill={`url(#${u}lens)`} />
      <g clipPath={`url(#${u}lc)`}>
        <path d={`M${L[0] - 32} ${L[1]}H${L[0] + 32}M${L[0]} ${L[1] - 32}V${L[1] + 32}`} stroke="#b8a888" strokeWidth=".5" opacity=".6" />
        {nano.map((p, i) => (
          <g key={i} className="ns-jit" style={{ animationDelay: `${-i * 0.31}s`, animationDuration: `${2.2 + (i % 5) * 0.4}s` }}>
            <circle cx={f(p.x)} cy={f(p.y)} r={f(p.r * 2.3)} fill={`url(#${u}halo)`} />
            <circle cx={f(p.x)} cy={f(p.y)} r={f(p.r)} fill={`url(#${u}np)`} />
          </g>
        ))}
        <path d={`M${L[0] - 14} ${L[1] + 22}h28M${L[0] - 14} ${L[1] + 19.5}v5M${L[0] + 14} ${L[1] + 19.5}v5`} stroke="#4d3d2b" strokeWidth="1.1" strokeLinecap="round" />
      </g>
      <circle cx={L[0]} cy={L[1]} r="33" fill="none" stroke={`url(#${u}rim)`} strokeWidth="4.5" />
      <path d={`M${L[0] - 24} ${L[1] - 16}A28 28 0 0 1 ${L[0] - 6} ${L[1] - 27}`} stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".6" fill="none" />
      <path d={`M${L[0] + 20} ${L[1] + 21}A28 28 0 0 1 ${L[0] + 8} ${L[1] + 28}`} stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity=".35" fill="none" />

      {/* клетка растения */}
      <rect x="236" y="10" width="118" height="140" rx="30" fill={`url(#${u}wall)`} />
      <g clipPath={`url(#${u}wb)`}>
        <path d={fiber} stroke="#3f7d33" strokeWidth=".55" opacity=".35" />
      </g>
      <path d="M236 40h5.5M236 72h5.5M236 104h5.5M236 128h5.5M280 10v5.5M312 10v5.5M354 60h-5.5M354 96h-5.5M288 150v-5.5M320 150v-5.5" stroke="#2f5f24" strokeWidth="1.3" />
      <rect x="241.5" y="15.5" width="107" height="129" rx="24.5" fill={`url(#${u}cyto)`} stroke="#3f8434" strokeWidth=".8" />
      <path d={cyto} fill="#94bd80" opacity=".5" />
      <path d="M298 24q3-3 6 0t6 0 6 0M300 64q3 3 6 0t6 0 6 0 6 0M304 69q3 3 6 0t6 0 6 0" stroke="#c79bc0" strokeWidth=".8" fill="none" opacity=".75" />
      <path className="ns-vac" d={blob(288, 94, 29, 34, 12, 0.07, rng(9))} fill={`url(#${u}vac)`} stroke="#93c4d4" strokeWidth="1.1" />
      <ellipse cx="276" cy="78" rx="9" ry="4.6" transform="rotate(-32 276 78)" fill="#fff" opacity=".6" />
      <path d={ell(296, 108, 1.2, 0.8, 30) + ell(284, 114, 0.9, 0.6) + ell(300, 98, 0.8, 0.6)} fill="#a8cfe0" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <animateMotion dur="32s" begin={`${-i * 8}s`} repeatCount="indefinite" rotate="auto" path={stream} />
          <Chloroplast u={u} />
        </g>
      ))}
      <g transform="translate(266 24) rotate(8)">
        <Chloroplast u={u} />
      </g>
      <g transform="translate(256 132) rotate(-16)">
        <Mito />
      </g>
      <g transform="translate(250 44) rotate(70)">
        <Mito />
      </g>
      <g transform="translate(343 78) rotate(90)">
        <Mito />
      </g>
      <path d="M318 124q8-6 16 0M319 127.4q7-5 14 0M320 130.8q6-4.4 12 0M321 134.2q5-3.6 10 0" stroke="#e0a14a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d={ell(338, 124, 1.3, 1.3) + ell(340, 130, 1, 1) + ell(314, 132, 1.1, 1.1)} fill="#e8b462" />
      <path d={ribo} fill="#6c7e5a" opacity=".6" />
      <circle cx="324" cy="42" r="15" fill={`url(#${u}nuc)`} />
      <path d={chrom} fill="#7a5fae" opacity=".5" />
      <circle cx="324" cy="42" r="15" fill="none" stroke="#6a509e" strokeWidth="1.7" strokeDasharray="3.2 1.3" />
      <circle cx="327" cy="40" r="5.2" fill={`url(#${u}nucl)`} />
      <circle cx="325.6" cy="38.4" r="1.5" fill="#fff" opacity=".55" />
      <ellipse cx="317" cy="33" rx="5" ry="2.4" transform="rotate(-35 317 33)" fill="#fff" opacity=".45" />

      {/* наночастицы проникают сквозь стенку */}
      {flight.map((d, i) => (
        <g key={i} opacity="0">
          <animateMotion dur="3.2s" begin={`${i * 0.5}s`} repeatCount="indefinite" path={d} />
          <animate attributeName="opacity" dur="3.2s" begin={`${i * 0.5}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.12;.85;1" />
          <circle r="4.6" fill={`url(#${u}halo)`} />
          <circle r="2.3" fill={`url(#${u}np)`} />
        </g>
      ))}
      {targets.map((ty, i) => (
        <circle key={i} cx="239" cy={ty} r="2" fill="none" stroke="#c6f2a8" strokeWidth="1.4" opacity="0">
          <animate attributeName="r" dur="3.2s" begin={`${i * 0.5 + 2.05}s`} repeatCount="indefinite" values="2;9;9" keyTimes="0;.2;1" />
          <animate attributeName="opacity" dur="3.2s" begin={`${i * 0.5 + 2.05}s`} repeatCount="indefinite" values=".95;0;0" keyTimes="0;.2;1" />
        </circle>
      ))}
    </Art>
  );
}

/* ======================================================================
   Колба: лабораторные испытания
   ====================================================================== */
export function FlaskScene({ label }: { label: string }) {
  const u = useUid();
  const F = "M57 22V52L26 104Q20 115 32 116H108Q120 115 114 104L83 52V22Z";
  let sed = "";
  const rnd = rng(41);
  for (let i = 0; i < 26; i++) sed += ell(34 + rnd() * 72, 109 + rnd() * 5, 0.6 + rnd() * 0.7, 0.4 + rnd() * 0.3);
  return (
    <Art label={label} className="qart--flask" viewBox="0 -18 140 146">
      <defs>
        <clipPath id={`${u}c`}>
          <path d={F} />
        </clipPath>
        <Lg id={`${u}liq`} s={[[0, "#a06e3e"], [0.35, "#6c4322"], [1, "#24140a"]]} />
        <Lg id={`${u}glass`} s={[[0, "#fff", 0.55], [0.18, "#eef6f7", 0.18], [0.75, "#eef6f7", 0.08], [1, "#fff", 0.38]]} x2={1} y2={0} />
        <Lg id={`${u}edge`} s={[[0, "#c3d5d8"], [0.5, "#8fa7ab"], [1, "#6c8589"]]} x2={1} y2={1} />
        <Lg id={`${u}lip`} s={[[0, "#f3f9fa"], [0.5, "#b4c6c9"], [1, "#8ea3a7"]]} />
        <Rg id={`${u}bulb`} s={[[0, "#ff9f80"], [0.45, "#d8452c"], [1, "#7e1c10"]]} cx={0.35} cy={0.3} r={0.8} />
        <Rg id={`${u}caus`} s={[[0, "#c98a3e", 0.55], [1, "#c98a3e", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Rg id={`${u}sh`} s={[[0, "#000", 0.3], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Rg id={`${u}glowL`} s={[[0, "#fff", 0.28], [1, "#fff", 0]]} cx={0.5} cy={0.5} r={0.5} />
      </defs>
      <ellipse cx="70" cy="120" rx="54" ry="6" fill={`url(#${u}sh)`} />
      <ellipse cx="80" cy="121" rx="34" ry="4.4" fill={`url(#${u}caus)`} />
      <path d={F} fill="#eaf3f4" opacity=".35" />
      <g clipPath={`url(#${u}c)`}>
        <rect x="10" y="74" width="120" height="46" fill={`url(#${u}liq)`} />
        <ellipse cx="54" cy="92" rx="22" ry="12" fill={`url(#${u}glowL)`} />
        <path d={sed} fill="#120a04" opacity=".7" />
        <g className="fs-wave">
          <path d="M0 76q10-3.6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V82H0z" fill="#b5844f" />
          <path d="M0 76q10-3.6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" stroke="#f6dcb4" strokeWidth=".8" fill="none" opacity=".7" />
        </g>
        {[[38, 0], [52, 0.7], [66, 1.4], [82, 0.35], [46, 1.9], [74, 2.3], [94, 1.1]].map(([x, d], i) => (
          <g key={i} className="fs-bub" style={{ animationDelay: `${d}s` }}>
            <circle cx={x} cy="108" r={1.3 + (i % 3) * 0.6} fill="#e9d2ae" fillOpacity=".25" stroke="#f3e2c6" strokeWidth=".5" />
            <circle cx={x - 0.5} cy={107.4} r=".45" fill="#fff" />
          </g>
        ))}
      </g>
      {/* стекло */}
      <path d={F} fill={`url(#${u}glass)`} stroke={`url(#${u}edge)`} strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M60.4 25V52.6L30.2 103.4" stroke="#fff" strokeWidth=".8" fill="none" opacity=".55" />
      <path d="M61 27V48" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".7" />
      <path d="M50 64L34 96" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" opacity=".5" />
      <path d="M90 64L101 84" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".35" />
      <path d="M36 112.6H104" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity=".45" />
      <g stroke="#7d9599" strokeWidth=".9" strokeLinecap="round">
        <path d="M87 58h5M90.6 64h3M93.4 70h5M97 76h3M99.6 82h5M103 88h3M105.6 94h5" />
      </g>
      <rect x="44" y="86" width="34" height="16" rx="2" fill="#fbf8ef" stroke="#cfc6ae" strokeWidth=".6" transform="rotate(-2 61 94)" />
      <text x="61" y="96.6" textAnchor="middle" fontSize="7.4" fontWeight="800" fill="#2c6e2f" transform="rotate(-2 61 94)" letterSpacing=".6">
        N·P·K
      </text>
      <path d="M48 99.4h26" stroke="#c9bfa6" strokeWidth=".7" transform="rotate(-2 61 94)" />
      <rect x="51" y="15" width="38" height="8" rx="4" fill={`url(#${u}lip)`} stroke="#8ea3a7" strokeWidth=".8" />
      <path d="M55 17.4H84" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" opacity=".8" />
      {/* пипетка */}
      <path d="M67.6 -4H72.4V30L70.8 40H69.2L67.6 30Z" fill="#e9f2f3" fillOpacity=".6" stroke="#8ea3a7" strokeWidth=".8" />
      <path d="M68.6 10H71.4V30L70.5 37H69.5L68.6 30Z" fill="#6b4428" />
      <path d="M68.4 -2V28" stroke="#fff" strokeWidth=".7" opacity=".8" />
      <path d="M66 -6H74V-3H66Z" fill="#a8301f" />
      <ellipse cx="70" cy="-11" rx="6.6" ry="7.4" fill={`url(#${u}bulb)`} />
      <ellipse cx="67.6" cy="-13.4" rx="2" ry="2.8" fill="#fff" opacity=".45" />
      <path className="fs-form" d="M70 40q-2.2 3.2 0 4.8q2.2-1.6 0-4.8z" fill="#6b4428" style={{ transformOrigin: "70px 40px" }} />
      <g className="fs-drop">
        <path d="M70 40q-2.4 3.6 0 5.2q2.4-1.6 0-5.2z" fill="#6b4428" />
        <ellipse cx="69.3" cy="43.2" rx=".5" ry=".8" fill="#fff" opacity=".7" />
      </g>
      <ellipse className="fs-ripple" cx="70" cy="76" rx="6" ry="1.5" fill="none" stroke="#f0d2a6" strokeWidth=".9" />
      <ellipse className="fs-ripple fs-ripple--2" cx="70" cy="76" rx="6" ry="1.5" fill="none" stroke="#f0d2a6" strokeWidth=".7" />
      <circle className="fs-splash fs-splash--l" cx="70" cy="75" r=".9" fill="#8a5a32" />
      <circle className="fs-splash fs-splash--r" cx="70" cy="75" r=".8" fill="#8a5a32" />
    </Art>
  );
}

/* ======================================================================
   Смешивание: канистра → бак; цвет раствора по концентрации
   ====================================================================== */
function mix(a: [number, number, number], b: [number, number, number], t: number) {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** Канистра (стоя): x 0..46, y -10..58. */
function CanisterBody({ u, label = true }: { u: string; label?: boolean }) {
  return (
    <>
      <path d="M8 0h28l10 8v44a6 6 0 0 1 -6 6h-34a6 6 0 0 1 -6 -6v-46a6 6 0 0 1 6 -6z" fill={`url(#${u}hdpe)`} />
      <path fillRule="evenodd" d="M6 1V-6a4 4 0 0 1 4 -4h12a4 4 0 0 1 4 4V1zM10 -1h12v-5h-12z" fill={`url(#${u}hdpe)`} />
      <path d="M11 -7.6h10" stroke="#555a52" strokeWidth=".8" />
      <path d="M33 0V-6h10v6" fill="#2a2d28" />
      <path d="M33.4 -4.4h9.2M33.4 -2.6h9.2" stroke="#555a52" strokeWidth=".6" />
      <ellipse cx="38" cy="-6" rx="5" ry="1.4" fill="#0b0b0a" />
      <rect x="4.5" y="11" width="37" height="42" rx="4" fill="#000" opacity=".22" />
      <rect x="5.2" y="11.6" width="35.6" height="40.8" rx="3.6" fill="none" stroke="#fff" strokeOpacity=".08" />
      {label && (
        <>
          <rect x="8" y="17" width="30" height="30" rx="2" fill={`url(#${u}lbl)`} />
          <rect x="8" y="17" width="30" height="6" rx="1.4" fill="#2f6e33" />
          <path d="M14 34c0-5 4-8 9-8-.4 5-4 8-9 8zM23 34c1-4 4-6 8-6-.6 4-3.6 6-8 6z" fill="#4f9a45" />
          <path d="M14 34l8-6M23 34l7-5" stroke="#2f6e33" strokeWidth=".5" />
          <path d="M12 39.6h22M12 42.6h16" stroke="#9b927c" strokeWidth="1" strokeLinecap="round" />
        </>
      )}
      <path d="M3 8V50" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".18" />
      <path d="M44.6 12V50" stroke="#8a9086" strokeWidth=".8" opacity=".5" />
    </>
  );
}

export function MixTankScene({ label, tint }: { label: string; tint: number }) {
  const u = useUid();
  const t = Math.max(0.08, Math.min(1, tint));
  const water = mix([196, 226, 236], [92, 58, 32], t);
  const top = mix([226, 243, 248], [140, 96, 58], t);
  return (
    <Art label={label} className="qart--mix" viewBox="0 -12 240 142">
      <defs>
        <Lg id={`${u}hdpe`} s={[[0, "#4b5049"], [0.3, "#232622"], [0.8, "#121311"], [1, "#2c2f2a"]]} x2={1} y2={0} />
        <Lg id={`${u}lbl`} s={[[0, "#fbf6e6"], [1, "#e7ddc3"]]} />
        <Lg id={`${u}st`} s={[[0, "#3d2312"], [0.45, "#8a5a32"], [0.6, "#b3804e"], [1, "#4a2a14"]]} x2={1} y2={0} />
        <Lg id={`${u}tank`} s={[[0, "#fff", 0.55], [0.12, "#fff", 0.12], [0.5, "#fff", 0.04], [0.86, "#fff", 0.1], [1, "#fff", 0.45]]} x2={1} y2={0} />
        <Lg id={`${u}deep`} s={[[0, "#000", 0], [1, "#000", 0.35]]} />
        <Lg id={`${u}leg`} s={[[0, "#7f8a8c"], [0.5, "#d9e0e1"], [1, "#6c7678"]]} x2={1} y2={0} />
        <Rg id={`${u}sh`} s={[[0, "#000", 0.28], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
      </defs>
      <ellipse cx="170" cy="127" rx="62" ry="5" fill={`url(#${u}sh)`} />
      <ellipse cx="62" cy="127" rx="36" ry="4" fill={`url(#${u}sh)`} />
      {/* наклонённая канистра */}
      <g transform="translate(104 44) rotate(100) translate(-38 6)">
        <CanisterBody u={u} />
      </g>
      {/* струя */}
      <path d="M102 41C112 38 125 50 130 84L126.6 84C123 54 112 45 103 45.6Z" fill={`url(#${u}st)`} />
      <path className="mt-stream" d="M104 42.6C113 41 124 54 128 84" stroke="#e8c29a" strokeWidth=".7" strokeDasharray="3 7" fill="none" opacity=".8" />
      {/* бак */}
      <path d="M128 102v20M212 102v20" stroke={`url(#${u}leg)`} strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="170" cy="56" rx="50" ry="9" fill="#e9f1f2" fillOpacity=".35" stroke="#9eb4b8" strokeWidth="1.2" />
      <path d="M120 84V112a50 9 0 0 0 100 0V84z" className="mt-water" style={{ fill: water }} />
      <path d="M120 84V112a50 9 0 0 0 100 0V84z" fill={`url(#${u}deep)`} />
      <ellipse cx="170" cy="84" rx="50" ry="9" className="mt-water" style={{ fill: top }} />
      <g transform="translate(170 84) scale(1 .18)">
        <g className="mt-swirl">
          <path d="M-36 0a36 36 0 0 1 72 0M-22 0a22 22 0 0 0 44 0M-10 0a10 10 0 0 1 20 0" stroke="#fff" strokeOpacity=".4" strokeWidth="6" fill="none" strokeLinecap="round" />
        </g>
      </g>
      <path d={ell(134, 84, 3, 1.2) + ell(139, 82.6, 2, 0.9) + ell(131, 86, 1.6, 0.7) + ell(142, 85.6, 1.4, 0.6)} fill="#fff" opacity=".55" />
      <ellipse className="mt-ripple" cx="129" cy="84" rx="6" ry="1.6" fill="none" stroke="#fff" strokeOpacity=".75" />
      <ellipse className="mt-ripple mt-ripple--2" cx="129" cy="84" rx="6" ry="1.6" fill="none" stroke="#fff" strokeOpacity=".75" />
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} className={`mt-drop mt-drop--${i}`} cx="129" cy="83" r=".9" style={{ fill: top }} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} className="mt-bub" cx={140 + i * 15} cy="114" r={1.2 + (i % 2) * 0.7} fill="#fff" opacity=".55" style={{ animationDelay: `${i * 0.55}s` }} />
      ))}
      <path d="M120 56V112a50 9 0 0 0 100 0V56" fill={`url(#${u}tank)`} stroke="#9eb4b8" strokeWidth="1.6" />
      <path d="M120 56a50 9 0 0 0 100 0" fill="none" stroke="#9eb4b8" strokeWidth="1.2" />
      <path d="M125 62V110" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" opacity=".5" />
      <path d="M131 64V106" stroke="#fff" strokeWidth="1" strokeLinecap="round" opacity=".45" />
      <path d="M214 64V108" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" opacity=".35" />
      <g stroke="#7f989c" strokeWidth=".9" strokeLinecap="round">
        <path d="M200 66h7M203 72h4M200 78h7M203 84h4M200 90h7M203 96h4M200 102h7M203 108h4" />
      </g>
      <g fontSize="5.4" fill="#5f7a7e" fontWeight="700">
        <text x="191" y="68">600</text>
        <text x="191" y="80">400</text>
        <text x="191" y="92">200</text>
      </g>
      {/* кран */}
      <path d="M210 116h10v4h-4v5h-3v-5h-3z" fill="#c43a2b" />
      <path d="M211 116.6h8" stroke="#fff" strokeOpacity=".4" />
    </Art>
  );
}

/* ======================================================================
   Поле: трактор с опрыскивателем; растения оживают после обработки
   ====================================================================== */
function wheelPath(cx: number, cy: number, r: number, lugs: number) {
  let d = "";
  for (let i = 0; i < lugs; i++) {
    const a = (i / lugs) * Math.PI * 2;
    const a1 = a - 0.09;
    const a2 = a + 0.09;
    const r2 = r + 1.8;
    d += `M${f(cx + Math.cos(a1) * r)} ${f(cy + Math.sin(a1) * r)}L${f(cx + Math.cos(a1 + 0.04) * r2)} ${f(cy + Math.sin(a1 + 0.04) * r2)}L${f(cx + Math.cos(a2 + 0.04) * r2)} ${f(cy + Math.sin(a2 + 0.04) * r2)}L${f(cx + Math.cos(a2) * r)} ${f(cy + Math.sin(a2) * r)}Z`;
  }
  return d;
}

function Wheel({ u, cx, cy, r, lugs }: { u: string; cx: number; cy: number; r: number; lugs: number }) {
  const rim = r * 0.56;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#1b1c1a" />
      <g className="fd-spin" style={{ transformOrigin: `${cx}px ${cy}px` }}>
        <path d={wheelPath(cx, cy, r, lugs)} fill="#262724" />
        <circle cx={cx} cy={cy} r={r - 2.2} fill="none" stroke="#2f302d" strokeWidth="1.6" />
        <circle cx={cx} cy={cy} r={rim} fill={`url(#${u}rim)`} />
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return <circle key={i} cx={f(cx + Math.cos(a) * rim * 0.62)} cy={f(cy + Math.sin(a) * rim * 0.62)} r={f(r * 0.06)} fill="#4d5356" />;
        })}
        <circle cx={cx} cy={cy} r={rim * 0.34} fill="#5c6366" stroke="#9aa2a5" strokeWidth=".6" />
      </g>
      <path d={`M${f(cx - r * 0.7)} ${f(cy - r * 0.45)}A${r} ${r} 0 0 1 ${f(cx + r * 0.1)} ${f(cy - r * 0.84)}`} stroke="#fff" strokeOpacity=".12" strokeWidth="1.4" fill="none" />
    </g>
  );
}

export function FieldScene({ label }: { label: string }) {
  const u = useUid();
  const rnd = rng(57);
  const VP: Pt = [180, 40];
  let pale = "";
  let lush = "";
  let lushHl = "";
  let rows = "";
  for (let k = -16; k <= 16; k++) {
    const xAt = (y: number) => VP[0] + k * 0.42 * (y - VP[1]);
    rows += `M${f(xAt(62))} 62L${f(xAt(130))} 130`;
    for (let j = 0; j <= 9; j++) {
      const y = 62 + 68 * Math.pow(j / 9, 1.3);
      const s = ((y - VP[1]) / 90) * 3.6;
      const x = xAt(y);
      if (x < -10 || x > 370) continue;
      pale += ell(x, y - s * 0.3, s * 1.1, s * 0.55);
      lush += ell(x, y - s * 0.55, s * 1.7, s * 1.05);
      lushHl += ell(x - s * 0.4, y - s * 1.05, s * 0.8, s * 0.42, -15);
    }
  }
  let ridge = "";
  for (let x = -10; x <= 370; x += 12) ridge += `L${x} ${f(52 + Math.sin(x / 30) * 3 + rnd() * 3)}`;
  const trees = Array.from({ length: 30 }, () => ({ x: rnd() * 360, h: 6 + rnd() * 6 }));
  return (
    <Art label={label} className="qart--field" viewBox="0 0 360 130" slice>
      <defs>
        <Lg id={`${u}sky`} s={[[0, "#bcdcef"], [1, "#f4efe0"]]} />
        <Lg id={`${u}far`} s={[[0, "#a7b3a8"], [1, "#c9c8b0"]]} />
        <Lg id={`${u}pale`} s={[[0, "#c9c27e"], [1, "#a79c58"]]} />
        <Lg id={`${u}lush`} s={[[0, "#7fb653"], [1, "#3f7a2c"]]} />
        <Lg id={`${u}red`} s={[[0, "#e0613f"], [0.5, "#bf3b25"], [1, "#8a2414"]]} />
        <Lg id={`${u}glass`} s={[[0, "#d9eef6", 0.95], [0.5, "#9ccbe0", 0.9], [1, "#5f8ea6", 0.95]]} x2={1} y2={1} />
        <Lg id={`${u}tank`} s={[[0, "#ffffff"], [0.5, "#e7ecec"], [1, "#b7c0c1"]]} />
        <Rg id={`${u}rim`} s={[[0, "#e4e8e9"], [0.6, "#a9b1b4"], [1, "#6e777a"]]} cx={0.4} cy={0.35} r={0.7} />
        <Lg id={`${u}mist`} s={[[0, "#e8f7ff", 0.85], [1, "#e8f7ff", 0]]} />
        <Lg id={`${u}pop`} s={[[0, "#5e8a45"], [1, "#2d4f22"]]} x2={1} y2={0} />
        <Rg id={`${u}sh`} s={[[0, "#000", 0.3], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <clipPath id={`${u}tr`}>
          <rect className="fd-treated" x="0" y="0" width="360" height="130" />
        </clipPath>
      </defs>
      <rect width="360" height="130" fill={`url(#${u}sky)`} />
      <g className="hs-cloud hs-cloud--1">
        <path d={ell(70, 22, 22, 5) + ell(60, 17, 8, 7) + ell(72, 13, 10, 9) + ell(84, 18, 8, 6)} fill="#fff" opacity=".9" />
      </g>
      <g className="hs-cloud hs-cloud--3">
        <path d={ell(270, 16, 18, 4) + ell(262, 12, 7, 6) + ell(274, 9, 8, 7) + ell(284, 13, 6, 5)} fill="#fff" opacity=".85" />
      </g>
      <path d={`M-10 62${ridge}L370 62Z`} fill={`url(#${u}far)`} />
      {trees.map((t, i) => (
        <ellipse key={i} cx={f(t.x)} cy={f(60 - t.h / 2)} rx={f(1.6 + t.h * 0.08)} ry={f(t.h / 2)} fill={`url(#${u}pop)`} />
      ))}
      <rect x="-10" y="60" width="380" height="70" fill={`url(#${u}pale)`} />
      <path d={rows} stroke="#7d7440" strokeWidth=".9" opacity=".5" />
      <path d={pale} fill="#9a9a4c" />
      <g clipPath={`url(#${u}tr)`}>
        <rect x="-10" y="60" width="380" height="70" fill={`url(#${u}lush)`} />
        <path d={rows} stroke="#2f5a22" strokeWidth=".9" opacity=".5" />
        <path d={lush} fill="#2f6a24" />
        <path d={lushHl} fill="#8fcb5e" />
      </g>
      <g className="fd-tractor">
        <ellipse cx="-14" cy="103" rx="74" ry="4.5" fill={`url(#${u}sh)`} />
        {/* опрыскиватель: бочка, штанга, факелы */}
        <g className="fd-spray">
          {[-82, -72, -62, -52, -42, -32].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 92L${x - 6} 104H${x + 6}Z`} fill={`url(#${u}mist)`} />
              {[0, 1, 2].map((j) => (
                <circle key={j} className="fd-drop" cx={x + (j - 1) * 3} cy="93" r=".7" fill="#d6f0ff" style={{ animationDelay: `${(i * 0.13 + j * 0.27) % 0.8}s` }} />
              ))}
            </g>
          ))}
        </g>
        <path d="M-86 91H-28" stroke="#6b7378" strokeWidth="2" strokeLinecap="round" />
        {[-82, -72, -62, -52, -42, -32].map((x) => (
          <path key={x} d={`M${x} 91v2.4`} stroke="#3c4246" strokeWidth="1.6" />
        ))}
        <path d="M-30 91V84M-30 86H-20" stroke="#6b7378" strokeWidth="1.6" />
        <rect x="-62" y="70" width="40" height="18" rx="9" fill={`url(#${u}tank)`} stroke="#9aa4a6" strokeWidth=".6" />
        <path d="M-56 72.6h28" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M-48 78h12" stroke="#2f7a3a" strokeWidth="2.6" strokeLinecap="round" />
        <rect x="-44" y="67" width="6" height="3" rx="1" fill="#d23b26" />
        <path d="M-64 88H-16L-4 88" stroke="#3c4246" strokeWidth="2.2" />
        <Wheel u={u} cx={-42} cy={95} r={7} lugs={12} />
        {/* трактор */}
        <path d="M-6 86H52" stroke="#2a2c2a" strokeWidth="5" />
        <path d="M18 86V74H52a4 4 0 0 1 4 4V86Z" fill={`url(#${u}red)`} />
        <path d="M20 76H52M20 79H50" stroke="#7a1c10" strokeWidth=".6" opacity=".6" />
        <path d="M53 76v9M55 76v9" stroke="#2a2c2a" strokeWidth="1" />
        <circle cx="54" cy="73" r="1.8" fill="#fff3c0" />
        <circle cx="54" cy="73" r="3.4" fill="#fff3c0" opacity=".25" />
        <path d="M40 74V58" stroke="#4a4e50" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M38.6 58h2.8" stroke="#2a2c2a" strokeWidth="2" />
        <circle className="fd-smoke" cx="40" cy="55" r="2.4" fill="#cfc9be" />
        <circle className="fd-smoke fd-smoke--2" cx="40" cy="55" r="2" fill="#cfc9be" />
        <circle className="fd-smoke fd-smoke--3" cx="40" cy="55" r="1.8" fill="#d8d3ca" />
        <path d="M-4 86V52a3 3 0 0 1 3 -3H18a3 3 0 0 1 3 3V86Z" fill="#2b2e2c" />
        <path d="M-1 53H17V70H-1Z" fill={`url(#${u}glass)`} />
        <path d="M1 55L9 68M5 55L13 68" stroke="#fff" strokeWidth="1.1" opacity=".5" />
        <path d="M6 61a2.4 2.4 0 1 1 0.01 0M3 70q3 -6 6 0" fill="#3b3f40" opacity=".55" />
        <path d="M-6 49H23V46a2 2 0 0 0 -2 -2H-4a2 2 0 0 0 -2 2Z" fill={`url(#${u}red)`} />
        <path d="M-5 72H20V86H-5Z" fill={`url(#${u}red)`} />
        <path d="M-12 78A14 14 0 0 1 16 78" stroke="#a52f1d" strokeWidth="3" fill="none" />
        <path d="M-2 86h6M-2 90h6" stroke="#2a2c2a" strokeWidth="1.2" />
        <Wheel u={u} cx={2} cy={90} r={13} lugs={18} />
        <Wheel u={u} cx={46} cy={94} r={8} lugs={12} />
        <path d="M39 87A8.6 8.6 0 0 1 54 88" stroke="#a52f1d" strokeWidth="2" fill="none" />
        <circle className="fd-dust" cx="-10" cy="100" r="3" fill="#cdbb92" />
        <circle className="fd-dust fd-dust--2" cx="-10" cy="100" r="2.4" fill="#cdbb92" />
      </g>
    </Art>
  );
}

/* ======================================================================
   Молекула: органическое ядро, N-P-K на орбитах, микроэлементы
   ====================================================================== */
export function MoleculeScene({ label }: { label: string }) {
  const u = useUid();
  const C: Pt = [110, 70];
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = (i * 60 - 90) * D2R;
    return [C[0] + Math.cos(a) * 12, C[1] + Math.sin(a) * 12] as Pt;
  });
  const out = [
    { from: 0, a: -90, d: 11, t: "O" },
    { from: 2, a: 30, d: 11, t: "O" },
    { from: 4, a: 150, d: 11, t: "C" },
    { from: 1, a: -30, d: 9, t: "H" },
    { from: 3, a: 90, d: 9, t: "H" },
    { from: 5, a: -150, d: 9, t: "H" },
  ].map((o) => {
    const p = ring[o.from];
    const a = o.a * D2R;
    return { ...o, x: p[0] + Math.cos(a) * o.d, y: p[1] + Math.sin(a) * o.d, p };
  });
  const extra = (() => {
    const c = out[2];
    const a1 = (150 - 50) * D2R;
    const a2 = (150 + 50) * D2R;
    return [
      { x: c.x + Math.cos(a1) * 9, y: c.y + Math.sin(a1) * 9, t: "O", p: [c.x, c.y] as Pt },
      { x: c.x + Math.cos(a2) * 9, y: c.y + Math.sin(a2) * 9, t: "O", p: [c.x, c.y] as Pt },
    ];
  })();
  const atoms = [...ring.map((p) => ({ x: p[0], y: p[1], t: "C" })), ...out, ...extra].sort((a, b) => a.y - b.y);
  const bond = (a: Pt, b: Pt) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;
  let bonds = ring.map((p, i) => bond(p, ring[(i + 1) % 6])).join("");
  bonds += [...out, ...extra].map((o) => bond(o.p, [o.x, o.y])).join("");
  const R: Record<string, number> = { C: 5.6, O: 4.8, H: 3.2 };
  // Орбиты: шар движется по тому же эллипсу, что нарисован (поворот задаётся группой), и не выходит за кадр
  const orbits = [
    { rx: 80, ry: 22, rot: -18, c: "#3f73d8", l: "N", dur: "6s", g: ["#9fc0ff", "#3f73d8", "#1d3f8c"] },
    { rx: 80, ry: 22, rot: 22, c: "#e2892e", l: "P", dur: "7.6s", g: ["#ffd29a", "#e2892e", "#94500f"] },
    { rx: 30, ry: 50, rot: 0, c: "#8a55c8", l: "K", dur: "8.8s", g: ["#d2b4f5", "#8a55c8", "#4c2683"] },
  ].map((o) => ({ ...o, d: `M${110 - o.rx} 70a${o.rx} ${o.ry} 0 1 0 ${2 * o.rx} 0a${o.rx} ${o.ry} 0 1 0 ${-2 * o.rx} 0`, tr: o.rot ? `rotate(${o.rot} 110 70)` : undefined }));
  const micro = [
    { x: 30, y: 22, t: "Fe", g: ["#f1a983", "#b5562a", "#5e2610"] },
    { x: 190, y: 22, t: "Zn", g: ["#e8f0f8", "#8fa3b8", "#46566a"] },
    { x: 18, y: 112, t: "Mn", g: ["#f2c3dc", "#b0688e", "#5f2a48"] },
    { x: 202, y: 116, t: "Cu", g: ["#ffc796", "#c87a3e", "#6e3a14"] },
    { x: 110, y: 15, t: "B", g: ["#b6b6ad", "#5b5b55", "#25251f"] },
    { x: 150, y: 128, t: "Mo", g: ["#e1e8eb", "#7f8a8f", "#3d474b"] },
  ];
  return (
    <Art label={label} className="qart--mol" viewBox="0 0 220 140">
      <defs>
        <Rg id={`${u}bg`} s={[[0, "#e9f3dc", 0.9], [1, "#e9f3dc", 0]]} cx={0.5} cy={0.5} r={0.5} />
        {sphere(`${u}C`, "#8a8a82", "#3f3f3a", "#111110")}
        {sphere(`${u}O`, "#ff9a8a", "#d4402e", "#6e1308")}
        {sphere(`${u}H`, "#ffffff", "#e6e6e2", "#9a9a94")}
        {orbits.map((o) => (
          <g key={o.l}>
            {sphere(`${u}${o.l}`, o.g[0], o.g[1], o.g[2])}
            <Lg id={`${u}t${o.l}`} s={[[0, o.c, 0], [1, o.c, 0.55]]} x2={1} y2={0} />
          </g>
        ))}
        {micro.map((m) => (
          <g key={m.t}>{sphere(`${u}m${m.t}`, m.g[0], m.g[1], m.g[2])}</g>
        ))}
        <Rg id={`${u}halo`} s={[[0, "#fff", 0.7], [1, "#fff", 0]]} cx={0.5} cy={0.5} r={0.5} />
      </defs>
      <circle cx={C[0]} cy={C[1]} r="64" fill={`url(#${u}bg)`} />
      {orbits.map((o) => (
        <g key={o.l} transform={o.tr}>
          <ellipse cx="110" cy="70" rx={o.rx} ry={o.ry} fill="none" stroke={o.c} strokeOpacity=".12" strokeWidth="4" />
          <ellipse cx="110" cy="70" rx={o.rx} ry={o.ry} fill="none" stroke={o.c} strokeOpacity=".45" strokeWidth=".9" strokeDasharray="4 3" />
        </g>
      ))}
      <g className="ms-core" style={{ transformOrigin: "110px 70px" }}>
        <path d={bonds} stroke="#6f706a" strokeWidth="3.4" strokeLinecap="round" />
        <path d={bonds} stroke="#d9d9d2" strokeWidth="1" strokeLinecap="round" opacity=".7" transform="translate(-.5 -.6)" />
        {atoms.map((a, i) => (
          <circle key={i} cx={f(a.x)} cy={f(a.y)} r={R[a.t]} fill={`url(#${u}${a.t})`} />
        ))}
      </g>
      {micro.map((m, i) => (
        <g key={m.t} className="ms-bob" style={{ animationDelay: `${-i * 0.7}s` }}>
          <circle cx={m.x} cy={m.y} r="11" fill={`url(#${u}halo)`} opacity=".7" />
          <circle cx={m.x} cy={m.y} r="7.4" fill={`url(#${u}m${m.t})`} />
          <text x={m.x} y={m.y + 2.4} textAnchor="middle" fontSize="6.6" fontWeight="800" fill="#fff" stroke="#000" strokeOpacity=".25" strokeWidth=".4">
            {m.t}
          </text>
        </g>
      ))}
      {orbits.map((o) => (
        <g key={o.l} transform={o.tr}>
          <g>
            <animateMotion dur={o.dur} repeatCount="indefinite" rotate="auto" path={o.d} />
            <path d="M-24 0Q-11 -4.6 0 -6V6Q-11 4.6 -24 0Z" fill={`url(#${u}t${o.l})`} />
          </g>
          <g>
            <animateMotion dur={o.dur} repeatCount="indefinite" path={o.d} />
            {/* шар не поворачивается вместе с орбитой: блик и буква остаются ровными */}
            <g transform={o.rot ? `rotate(${-o.rot})` : undefined}>
              <circle r="13" fill={`url(#${u}halo)`} opacity=".5" />
              <circle r="9" fill={`url(#${u}${o.l})`} />
              <text y="3.6" textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff">
                {o.l}
              </text>
            </g>
          </g>
        </g>
      ))}
      {[[60, 40], [160, 46], [70, 108], [154, 98], [118, 22], [96, 122]].map(([x, y], i) => (
        <path key={i} className="ms-spark" d={`M${x} ${y - 3}L${x + 0.8} ${y - 0.8}L${x + 3} ${y}L${x + 0.8} ${y + 0.8}L${x} ${y + 3}L${x - 0.8} ${y + 0.8}L${x - 3} ${y}L${x - 0.8} ${y - 0.8}Z`} fill="#fff7c8" style={{ animationDelay: `${i * 0.45}s` }} />
      ))}
    </Art>
  );
}

/* ======================================================================
   Производственная линия NANOECOVERM (5 шагов)
   ====================================================================== */
export function ProcessScene({ label }: { label: string }) {
  const u = useUid();
  const rnd = rng(91);
  let pile = "";
  for (let i = 0; i < 26; i++) pile += ell(18 + rnd() * 34, 47 + rnd() * 6 - Math.abs(i % 7) * 0.4, 0.9 + rnd() * 0.8, 0.8 + rnd() * 0.6);
  const flange = (x: number, y: number, v = false) => (v ? <rect x={x - 5} y={y - 1.6} width="10" height="3.2" rx=".8" fill="#8f9a9c" stroke="#5f6a6c" strokeWidth=".5" /> : <rect x={x - 1.6} y={y - 5} width="3.2" height="10" rx=".8" fill="#8f9a9c" stroke="#5f6a6c" strokeWidth=".5" />);
  return (
    <Art label={label} className="qart--proc" viewBox="0 0 360 140">
      <defs>
        <Lg id={`${u}wall`} s={[[0, "#efe8da"], [1, "#e2d9c6"]]} />
        <Lg id={`${u}floor`} s={[[0, "#cfc5b0"], [1, "#b9ae96"]]} />
        <Lg id={`${u}steel`} s={[[0, "#7c8789"], [0.28, "#dfe6e7"], [0.5, "#b2bcbe"], [0.68, "#f3f6f6"], [1, "#7f8a8c"]]} x2={1} y2={0} />
        <Lg id={`${u}pipeH`} s={[[0, "#eef2f2"], [0.45, "#b6c0c2"], [1, "#6f7a7c"]]} />
        <Lg id={`${u}pipeV`} s={[[0, "#6f7a7c"], [0.4, "#e8eded"], [1, "#7a8587"]]} x2={1} y2={0} />
        <Lg id={`${u}liq`} s={[[0, "#8a5d36"], [1, "#2a170a"]]} />
        <Lg id={`${u}paint`} s={[[0, "#3f8a4f"], [1, "#25603a"]]} x2={1} y2={0} />
        <Lg id={`${u}hdpe`} s={[[0, "#4b5049"], [0.3, "#232622"], [0.8, "#121311"], [1, "#2c2f2a"]]} x2={1} y2={0} />
        <Lg id={`${u}lbl`} s={[[0, "#fbf6e6"], [1, "#e7ddc3"]]} />
        <Rg id={`${u}sh`} s={[[0, "#000", 0.32], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Rg id={`${u}glow`} s={[[0, "#ffe7b8", 0.9], [1, "#ffb35c", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <pattern id={`${u}mesh`} width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <path d="M0 0L2.4 2.4M2.4 0L0 2.4" stroke="#5f6a6c" strokeWidth=".35" />
        </pattern>
        <clipPath id={`${u}win`}>
          <rect x="97" y="60" width="16" height="28" rx="3" />
        </clipPath>
        <clipPath id={`${u}glass3`}>
          <rect x="166" y="56" width="20" height="28" rx="2" />
        </clipPath>
        <clipPath id={`${u}can`}>
          <path d="M-12 -24h20l6 5v20a3 3 0 0 1 -3 3h-23a3 3 0 0 1 -3 -3v-22a3 3 0 0 1 3 -3z" />
        </clipPath>
      </defs>
      <rect width="360" height="114" fill={`url(#${u}wall)`} />
      <path d="M0 24H360M0 64H360" stroke="#cbbfa6" strokeWidth=".6" opacity=".6" />
      <path d="M60 0V114M150 0V114M240 0V114M330 0V114" stroke="#cbbfa6" strokeWidth=".6" opacity=".45" />
      <rect y="112" width="360" height="28" fill={`url(#${u}floor)`} />
      <path d="M0 112H360" stroke="#a39780" strokeWidth="1" />
      <path d="M40 112L20 140M110 112L104 140M180 112V140M250 112L256 140M320 112L340 140" stroke="#a39780" strokeWidth=".5" opacity=".7" />
      {[34, 104, 176, 246, 318].map((x) => (
        <ellipse key={x} cx={x} cy="113" rx="28" ry="3.6" fill={`url(#${u}sh)`} />
      ))}

      {/* трубы с потоком */}
      <g>
        <path d="M44 98H82" stroke={`url(#${u}pipeH)`} strokeWidth="6" />
        <path d="M126 98H160" stroke={`url(#${u}pipeH)`} strokeWidth="6" />
        <path d="M192 98H226" stroke={`url(#${u}pipeH)`} strokeWidth="6" />
        <path d="M268 84H290V44H318V56" stroke={`url(#${u}pipeH)`} strokeWidth="5" fill="none" strokeLinejoin="round" />
        <path className="pc-flow" d="M44 98H82M126 98H160M192 98H226M268 84H290V44H318V56" stroke="#5c3a20" strokeWidth="1.6" strokeDasharray="3 5" fill="none" />
        {flange(56, 98)}
        {flange(76, 98)}
        {flange(140, 98)}
        {flange(206, 98)}
        {flange(290, 64, true)}
        {/* задвижка с маховиком */}
        <path d="M66 94l5 4-5 4zM76 94l-5 4 5 4z" fill="#7d878a" />
        <path d="M71 98v-6" stroke="#5f6a6c" strokeWidth="1.2" />
        <ellipse cx="71" cy="91" rx="4" ry="1.3" fill="none" stroke="#c43a2b" strokeWidth="1.3" />
      </g>

      {/* 1 вибросито */}
      <g className="pc-vib">
        <path d="M8 50L62 56L58 66L12 62Z" fill={`url(#${u}steel)`} stroke="#5f6a6c" strokeWidth=".6" />
        <path d="M12 52L58 57L56 63L14 60Z" fill={`url(#${u}mesh)`} />
        <path d={`M14 51Q34 38 56 55Z`} fill="#4e3219" />
        <path d={pile} fill="#7a5532" />
        <path d="M18 48Q30 42 40 46" stroke="#a37a4f" strokeWidth=".8" fill="none" opacity=".7" />
      </g>
      {[20, 28, 36, 44, 52].map((x, i) => (
        <circle key={x} className="pc-fall" cx={x} cy="64" r="1.2" fill="#4e3219" style={{ animationDelay: `${i * 0.23}s` }} />
      ))}
      <path d="M14 68H56L42 86H28Z" fill={`url(#${u}steel)`} stroke="#5f6a6c" strokeWidth=".6" />
      <path d="M30 86V98H44" stroke={`url(#${u}pipeV)`} strokeWidth="6" fill="none" />
      <path d="M14 66l2 4-2 2M56 66l-2 4 2 2" stroke="#5f6a6c" strokeWidth=".9" fill="none" />
      <path d="M16 72V112M54 72V112" stroke="#6f7a7c" strokeWidth="2.2" />
      <rect x="56" y="74" width="10" height="12" rx="1.6" fill={`url(#${u}paint)`} />
      <path d="M58 76v8M60 76v8M62 76v8M64 76v8" stroke="#1d4a2c" strokeWidth=".5" />

      {/* 2 смеситель */}
      <rect x="96" y="14" width="16" height="16" rx="2" fill={`url(#${u}paint)`} />
      <path d="M98 16v12M101 16v12M104 16v12M107 16v12M110 16v12" stroke="#1d4a2c" strokeWidth=".6" />
      <rect x="99" y="30" width="10" height="6" fill="#5f6a6c" />
      <path d="M82 46a22 8 0 0 1 44 0V100L110 108H98L82 100Z" fill={`url(#${u}steel)`} stroke="#5f6a6c" strokeWidth=".6" />
      <ellipse cx="104" cy="46" rx="22" ry="8" fill="#e8eded" stroke="#5f6a6c" strokeWidth=".6" />
      <path d="M82 60H126M82 82H126" stroke="#6f7a7c" strokeWidth=".6" opacity=".7" />
      {[84, 90, 118, 124].map((x) => (
        <g key={x}>
          <circle cx={x} cy="60" r=".7" fill="#5f6a6c" />
          <circle cx={x} cy="82" r=".7" fill="#5f6a6c" />
        </g>
      ))}
      <rect x="96" y="59" width="18" height="30" rx="4" fill="#5f6a6c" />
      <g clipPath={`url(#${u}win)`}>
        <rect x="97" y="60" width="16" height="28" fill={`url(#${u}liq)`} />
        <path d="M97 66q4-2 8 0t8 0" stroke="#c7955f" strokeWidth=".8" fill="none" />
        <g className="pc-swirl" style={{ transformOrigin: "105px 77px" }}>
          <path d="M99 77a6 6 0 0 1 12 0M101 77a4 4 0 0 0 8 0" stroke="#d9a873" strokeWidth=".8" fill="none" opacity=".75" />
        </g>
      </g>
      <path d="M99 62l3 8" stroke="#fff" strokeWidth="1.2" opacity=".55" strokeLinecap="round" />
      <path d="M104 30V60" stroke="#c9d1d2" strokeWidth="1.6" />
      <path d="M86 100V112M122 100V112M104 108V112" stroke="#6f7a7c" strokeWidth="2.2" />
      <path d="M88 52V96" stroke="#fff" strokeWidth="2" opacity=".35" strokeLinecap="round" />

      {/* 3 кавитационный реактор */}
      <rect x="162" y="30" width="28" height="74" rx="4" fill={`url(#${u}steel)`} stroke="#5f6a6c" strokeWidth=".6" />
      {[34, 54, 86, 100].map((y) => (
        <g key={y}>
          <rect x="159" y={y - 2} width="34" height="4" rx="1" fill="#9aa5a7" stroke="#5f6a6c" strokeWidth=".5" />
          {[162, 168, 176, 184, 190].map((x) => (
            <circle key={x} cx={x} cy={y} r=".6" fill="#4d5759" />
          ))}
        </g>
      ))}
      <rect x="165" y="55" width="22" height="30" rx="3" fill="#4d5759" />
      <g clipPath={`url(#${u}glass3)`}>
        <rect x="166" y="56" width="20" height="28" fill="#1e1209" />
        {[[170, 62], [181, 66], [174, 74], [183, 79], [169, 80], [177, 60]].map(([x, y], i) => (
          <g key={i} className="pc-cav" style={{ animationDelay: `${i * 0.27}s` }}>
            <circle cx={x} cy={y} r="5" fill={`url(#${u}glow)`} opacity=".45" />
            <circle cx={x} cy={y} r="2.6" fill="none" stroke="#ffe2b0" strokeWidth=".7" />
          </g>
        ))}
      </g>
      <path d="M168 58l2 8" stroke="#fff" strokeWidth="1" opacity=".5" strokeLinecap="round" />
      <path d="M176 30V20" stroke="#6f7a7c" strokeWidth="2" />
      <circle cx="176" cy="15" r="8" fill="#f6f4ee" stroke="#5f6a6c" strokeWidth="1.4" />
      <path d="M170.4 15A5.6 5.6 0 0 1 181.6 15" stroke="#3a7a3a" strokeWidth="1.1" fill="none" />
      <path d="M179 11.6A5.6 5.6 0 0 1 181.6 15" stroke="#c43a2b" strokeWidth="1.1" fill="none" />
      <path className="pc-needle" d="M176 15L176 9.4" stroke="#1d1f1e" strokeWidth=".9" strokeLinecap="round" style={{ transformOrigin: "176px 15px" }} />
      <circle cx="176" cy="15" r="1" fill="#1d1f1e" />
      <path d="M172 11a5 5 0 0 1 3 -2" stroke="#fff" strokeWidth="1" opacity=".8" strokeLinecap="round" />
      <rect x="194" y="60" width="14" height="22" rx="1.6" fill="#d9ded9" stroke="#8a948c" strokeWidth=".6" />
      {[["#4cc45a", 66, 0], ["#f2c230", 72, 0.4], ["#e2483a", 78, 0.8]].map(([c, y, d]) => (
        <circle key={String(y)} className="pc-led" cx="201" cy={y as number} r="1.6" fill={String(c)} style={{ animationDelay: `${d}s` }} />
      ))}
      <path d="M166 104V112M186 104V112" stroke="#6f7a7c" strokeWidth="2.4" />

      {/* 4 дозирование */}
      {[["#5aa84a", 230], ["#e0892c", 244], ["#4a7bd0", 258]].map(([c, x], i) => (
        <g key={String(x)}>
          <rect x={(x as number) - 5} y="22" width="10" height="20" rx="3" fill="#eef2f2" fillOpacity=".6" stroke="#8a9496" strokeWidth=".6" />
          <rect x={(x as number) - 4.2} y={29 - i * 2} width="8.4" height={12.2 + i * 2} rx="2.4" fill={String(c)} opacity=".85" />
          <path d={`M${(x as number) - 3} 25v14`} stroke="#fff" strokeWidth=".9" opacity=".6" />
          <circle cx={x as number} cy="49" r="4.4" fill="#d9ded9" stroke="#6f7a7c" strokeWidth=".6" />
          <g className="pc-pump" style={{ transformOrigin: `${x}px 49px` }}>
            {[0, 120, 240].map((a) => (
              <circle key={a} cx={f((x as number) + Math.cos(a * D2R) * 2.6)} cy={f(49 + Math.sin(a * D2R) * 2.6)} r=".9" fill="#4d5759" />
            ))}
          </g>
          <path d={`M${x} 42V44.6M${x} 53.4V58`} stroke={String(c)} strokeWidth="1.2" />
          <circle className="pc-drip" cx={x as number} cy="59" r="1.1" fill={String(c)} style={{ animationDelay: `${i * 0.35}s` }} />
        </g>
      ))}
      <rect x="224" y="60" width="44" height="52" rx="2" fill="#d6dbd7" stroke="#8a948c" strokeWidth=".7" />
      <path d="M246 62V110" stroke="#9ba59d" strokeWidth=".6" />
      <rect x="229" y="66" width="13" height="8" rx="1" fill="#16241a" />
      <text x="235.5" y="72.4" textAnchor="middle" fontSize="5.6" fontWeight="700" fill="#6dff8a" fontFamily="monospace" className="pc-digits">
        7.2
      </text>
      <circle cx="252" cy="70" r="2.4" fill="#c43a2b" stroke="#7a1c10" strokeWidth=".5" />
      <circle cx="260" cy="70" r="2.4" fill="#3a8a3f" stroke="#1d4a2c" strokeWidth=".5" />
      <path d="M243 84v8M249 84v8" stroke="#6f7a7c" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M228 102h14M250 102h14" stroke="#b6bdb7" strokeWidth=".6" />

      {/* 5 розлив в канистры на конвейере */}
      <path d="M318 56V60" stroke="#6f7a7c" strokeWidth="3" />
      <path d="M314.6 60h6.8l-1.6 4.4h-3.6z" fill="#4d5759" />
      <rect x="290" y="96" width="66" height="6" rx="3" fill="#3a3d3b" />
      <path className="pc-belt" d="M293 96H353" stroke="#6f7470" strokeWidth="1.2" strokeDasharray="2 3" />
      {[296, 308, 320, 332, 344].map((x) => (
        <g key={x} className="pc-roll" style={{ transformOrigin: `${x}px 102px` }}>
          <circle cx={x} cy="102" r="2.4" fill="#8f9a9c" stroke="#4d5759" strokeWidth=".5" />
          <path d={`M${x - 2} 102h4`} stroke="#4d5759" strokeWidth=".5" />
        </g>
      ))}
      <path d="M296 104V112M344 104V112" stroke="#6f7a7c" strokeWidth="2" />
      <g className="pc-canmove">
        <g transform="translate(318 96)">
          <path d="M-12 -24h20l6 5v20a3 3 0 0 1 -3 3h-23a3 3 0 0 1 -3 -3v-22a3 3 0 0 1 3 -3z" fill={`url(#${u}hdpe)`} />
          <g clipPath={`url(#${u}can)`}>
            <rect className="pc-level" x="-16" y="-24" width="32" height="28" fill="#5a3518" opacity=".55" />
          </g>
          <rect x="-11" y="-14" width="15" height="10" rx="1" fill={`url(#${u}lbl)`} />
          <rect x="-11" y="-14" width="15" height="2.4" rx=".6" fill="#2f6e33" />
          <path d="M-9 -8h11M-9 -6h7" stroke="#9b927c" strokeWidth=".6" />
          <path d="M-13 -20v20" stroke="#fff" strokeWidth="1" opacity=".18" strokeLinecap="round" />
          <path d="M-2 -26h6v2h-6z" fill="#2a2d28" />
        </g>
      </g>
      <path className="pc-pour" d="M318 64.4V71" stroke="#5a3518" strokeWidth="1.6" />

      {[34, 104, 176, 246, 318].map((x, i) => (
        <g key={i}>
          <circle cx={x} cy="127" r="7" fill="#1e3d2a" />
          <circle cx={x} cy="127" r="7" fill="none" stroke="#fff" strokeOpacity=".25" />
          <text x={x} y="130" textAnchor="middle" fontSize="8.4" fontWeight="800" fill="#f3ecdd">
            {i + 1}
          </text>
        </g>
      ))}
    </Art>
  );
}

/* ======================================================================
   Канистры 1 / 5 / 10 / 20 л — выбор нажатием
   ====================================================================== */
function canPaths(x: number, w: number, h: number, ground: number) {
  const top = ground - h;
  const r = Math.max(3, w * 0.12);
  const bodyTop = top + h * 0.16;
  const sh = w * 0.22; // скос плеча к горловине
  const body = `M${f(x + r)} ${f(bodyTop)}H${f(x + w * 0.62)}L${f(x + w)} ${f(bodyTop + sh)}V${f(ground - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${ground}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${x} ${f(ground - r)}V${f(bodyTop + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(bodyTop)}Z`;
  const hx0 = x + w * 0.08;
  const hx1 = x + w * 0.56;
  const hy0 = top + h * 0.02;
  const hr = Math.min(4, w * 0.1);
  const t = Math.max(2.2, w * 0.08);
  const handle = `M${f(hx0)} ${f(bodyTop + 1)}V${f(hy0 + hr)}A${f(hr)} ${f(hr)} 0 0 1 ${f(hx0 + hr)} ${f(hy0)}H${f(hx1 - hr)}A${f(hr)} ${f(hr)} 0 0 1 ${f(hx1)} ${f(hy0 + hr)}V${f(bodyTop + 1)}ZM${f(hx0 + t)} ${f(bodyTop - 0.5)}H${f(hx1 - t)}V${f(hy0 + t)}H${f(hx0 + t)}Z`;
  const nx = x + w * 0.7;
  const nw = w * 0.2;
  return { top, bodyTop, body, handle, nx, nw, hx0, hx1, hy0, t };
}

export function CanistersScene({ label, value, onSelect, unit }: { label: string; value: number; onSelect: (l: number) => void; unit: string }) {
  const u = useUid();
  const G = 112;
  const items = [
    { l: 1, w: 28, h: 40, x: 16 },
    { l: 5, w: 40, h: 60, x: 66 },
    { l: 10, w: 50, h: 76, x: 128 },
    { l: 20, w: 62, h: 96, x: 202 },
  ];
  return (
    <div className="qcans" role="radiogroup" aria-label={label}>
      <div className="qcans__stage">
      <svg viewBox="0 0 280 122" aria-hidden="true" focusable="false">
        <defs>
          <Lg id={`${u}b`} s={[[0, "#4e534c"], [0.18, "#30342f"], [0.45, "#1a1c18"], [0.85, "#0f100e"], [1, "#2d302b"]]} x2={1} y2={0} />
          <Lg id={`${u}lbl`} s={[[0, "#fdf8ea"], [1, "#e6dbbf"]]} />
          <Lg id={`${u}cap`} s={[[0, "#f05a44"], [0.5, "#c9311f"], [1, "#7e1a0f"]]} x2={1} y2={0} />
          <Lg id={`${u}ao`} s={[[0, "#000", 0], [1, "#000", 0.45]]} />
          <Rg id={`${u}glow`} s={[[0, "#5DB370", 0.6], [1, "#5DB370", 0]]} cx={0.5} cy={0.5} r={0.5} />
          <Rg id={`${u}sh`} s={[[0, "#000", 0.35], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
          <Lg id={`${u}shine`} s={[[0, "#fff", 0], [0.5, "#fff", 0.4], [1, "#fff", 0]]} x2={1} y2={0} />
          <Lg id={`${u}spec`} s={[[0, "#fff", 0.28], [1, "#fff", 0]]} x2={1} y2={0} />
        </defs>
        {items.map((it) => {
          const on = it.l === value;
          const p = canPaths(it.x, it.w, it.h, G);
          const lx = it.x + it.w * 0.12;
          const lw = it.w * 0.76;
          const ly = p.top + it.h * 0.38;
          const lh = it.h * 0.42;
          const big = it.w >= 40;
          return (
            <g key={it.l} className={`cn ${on ? "cn--on" : ""}`}>
              <clipPath id={`${u}c${it.l}`}>
                <path d={p.body} />
              </clipPath>
              {on && <ellipse cx={it.x + it.w / 2} cy={G} rx={it.w * 0.85} ry="8" fill={`url(#${u}glow)`} />}
              <ellipse cx={it.x + it.w / 2} cy={G + 1} rx={it.w * 0.58} ry="2.6" fill={`url(#${u}sh)`} />
              <g className="cn__body" style={{ transformOrigin: `${it.x + it.w / 2}px ${G}px` }}>
                <path d={p.handle} fill={`url(#${u}b)`} fillRule="evenodd" />
                <path d={`M${f(p.hx0 + p.t)} ${f(p.hy0 + 1.2)}H${f(p.hx1 - p.t)}`} stroke="#fff" strokeOpacity=".16" strokeWidth=".8" />
                <rect x={f(p.nx)} y={f(p.top + it.h * 0.05)} width={f(p.nw)} height={f(p.bodyTop - p.top - it.h * 0.02)} fill="#20221f" />
                <rect x={f(p.nx - 1)} y={f(p.top)} width={f(p.nw + 2)} height={f(it.h * 0.08)} rx="1.2" fill={`url(#${u}cap)`} />
                <path d={Array.from({ length: Math.round(p.nw / 2) }, (_, i) => `M${f(p.nx + 1 + i * 2)} ${f(p.top + 0.8)}v${f(it.h * 0.08 - 1.6)}`).join("")} stroke="#7e1a0f" strokeWidth=".5" opacity=".7" />
                <path d={p.body} fill={`url(#${u}b)`} />
                <g clipPath={`url(#${u}c${it.l})`}>
                  <rect x={it.x} y={G - it.h * 0.18} width={it.w} height={it.h * 0.18} fill={`url(#${u}ao)`} />
                  <rect x={f(it.x + it.w * 0.05)} y={f(p.bodyTop + it.h * 0.12)} width={f(it.w * 0.9)} height={f(it.h * 0.66)} rx="3" fill="#000" opacity=".18" />
                  <rect x={f(it.x + it.w * 0.03)} y={p.bodyTop} width={f(it.w * 0.14)} height={it.h} fill={`url(#${u}spec)`} />
                  {on && <rect className="cn__shine" x={it.x - 22} y={p.top} width="20" height={it.h} fill={`url(#${u}shine)`} style={{ ["--shine" as string]: `${it.w + 26}px` }} />}
                </g>
                <rect x={f(lx)} y={f(ly)} width={f(lw)} height={f(lh)} rx="1.8" fill={`url(#${u}lbl)`} />
                <rect x={f(lx)} y={f(ly)} width={f(lw)} height={f(lh * 0.2)} rx="1.2" fill="#2f6e33" />
                {big && (
                  <text x={f(lx + lw / 2)} y={f(ly + lh * 0.155)} textAnchor="middle" fontSize={f(lw * 0.095)} fontWeight="800" fill="#f3ecdd" letterSpacing=".2">
                    NANOECOVERM
                  </text>
                )}
                <path d={`M${f(lx + lw * 0.12)} ${f(ly + lh * 0.52)}c0 ${f(-lh * 0.16)} ${f(lw * 0.08)} ${f(-lh * 0.24)} ${f(lw * 0.2)} ${f(-lh * 0.24)}c${f(-lw * 0.01)} ${f(lh * 0.14)} ${f(-lw * 0.08)} ${f(lh * 0.24)} ${f(-lw * 0.2)} ${f(lh * 0.24)}z`} fill="#4f9a45" />
                <text x={f(lx + lw * 0.62)} y={f(ly + lh * 0.62)} textAnchor="middle" fontSize={f(Math.max(7, lw * 0.3))} fontWeight="900" fill="#2c6e2f">
                  {it.l}
                  {unit}
                </text>
                <path d={`M${f(lx + lw * 0.14)} ${f(ly + lh * 0.82)}h${f(lw * 0.72)}`} stroke="#9b927c" strokeWidth=".9" strokeLinecap="round" />
                <path d={`M${f(it.x + it.w - 1.2)} ${f(p.bodyTop + it.w * 0.3)}V${f(G - 4)}`} stroke="#8a9086" strokeWidth=".7" opacity=".55" />
              </g>
            </g>
          );
        })}
      </svg>
      {/* Зоны нажатия лежат в том же блоке с пропорциями viewBox, поэтому совпадают с рисунком на любой ширине.
          Границы — посередине между канистрами: промахнуться между ними нельзя. */}
      <div className="qcans__hit">
        {items.map((it, i) => {
          const a = i ? (items[i - 1].x + items[i - 1].w + it.x) / 2 : 0;
          const b = i < items.length - 1 ? (it.x + it.w + items[i + 1].x) / 2 : 280;
          return (
            <button
              key={it.l}
              type="button"
              role="radio"
              aria-checked={it.l === value}
              aria-label={`${it.l} ${unit}`}
              style={{ left: `${f((a / 280) * 1000) / 10}%`, width: `${f(((b - a) / 280) * 1000) / 10}%` }}
              onClick={() => onSelect(it.l)}
            />
          );
        })}
      </div>
      </div>
    </div>
  );
}

/* ======================================================================
   Томат в почве с биогумусом: корни, рост, цветение, плоды; червь; пчела
   ====================================================================== */
/* ---------- Дождевой червь: сужающееся тело, кольца, поясок, изгиб волной ---------- */
function wormFrame(L: number, W: number, A: number, ph: number) {
  const N = 14;
  const cy = (x: number) => {
    const t = (x + L) / L;
    return A * Math.sin(t * Math.PI * 2.1 + ph) * (0.3 + 0.7 * (1 - t));
  };
  const side = (t: number, k: number): Pt => {
    const x = -L + t * L;
    const y = cy(x);
    const dy = cy(x + 0.4) - cy(x - 0.4);
    const len = Math.hypot(0.8, dy);
    const nx = -dy / len;
    const ny = 0.8 / len;
    const head = t > 0.88 ? Math.sqrt(Math.max(0.2, 1 - ((t - 0.88) / 0.12) ** 2 * 0.7)) : 1;
    const w = ((W * (0.4 + 0.6 * Math.pow(t, 0.5)) * head) / 2) * k;
    return [x + nx * w, y + ny * w];
  };
  const top: Pt[] = [];
  const bot: Pt[] = [];
  for (let i = 0; i <= N; i++) {
    top.push(side(i / N, -1));
    bot.push(side(i / N, 1));
  }
  const body = smooth([[-L - W * 0.22, cy(-L)], ...top, [W * 0.42, cy(0)], ...bot.reverse()]);
  let rings = "";
  for (let i = 1; i < 24; i++) {
    const t = i / 24;
    const a = side(t, -0.92);
    const b = side(t, 0.92);
    const m = side(t + 0.012, 0);
    rings += `M${f(a[0])} ${f(a[1])}Q${f(m[0])} ${f(m[1])} ${f(b[0])} ${f(b[1])}`;
  }
  const c1 = side(0.66, -1.02);
  const c2 = side(0.79, -1.02);
  const c3 = side(0.79, 1.02);
  const c4 = side(0.66, 1.02);
  const cm1 = side(0.725, -1.1);
  const cm2 = side(0.725, 1.1);
  const girdle = `M${f(c1[0])} ${f(c1[1])}Q${f(cm1[0])} ${f(cm1[1])} ${f(c2[0])} ${f(c2[1])}L${f(c3[0])} ${f(c3[1])}Q${f(cm2[0])} ${f(cm2[1])} ${f(c4[0])} ${f(c4[1])}Z`;
  const hl = smooth([0.08, 0.3, 0.5, 0.7, 0.92].map((t) => side(t, -0.5)), false);
  const belly = smooth([0.1, 0.35, 0.6, 0.85].map((t) => side(t, 0.62)), false);
  return { body, rings, girdle, hl, belly };
}

function Earthworm({ g, L, W, A, dur }: { g: string; L: number; W: number; A: number; dur: string }) {
  const fr = [0, 1, 2, 3, 4].map((i) => wormFrame(L, W, A, (i * Math.PI) / 2));
  const anim = (k: keyof ReturnType<typeof wormFrame>) => (
    <animate attributeName="d" dur={dur} repeatCount="indefinite" values={fr.map((x) => x[k]).join(";")} />
  );
  return (
    <g>
      <path d={fr[0].body} fill={`url(#${g})`} stroke="#7a2a27" strokeWidth=".25" strokeOpacity=".5">
        {anim("body")}
      </path>
      <path d={fr[0].belly} stroke="#7d2723" strokeWidth=".7" fill="none" opacity=".35" strokeLinecap="round">
        {anim("belly")}
      </path>
      <path d={fr[0].rings} stroke="#7a2a27" strokeWidth=".22" fill="none" opacity=".55">
        {anim("rings")}
      </path>
      <path d={fr[0].girdle} fill="#e3877c" stroke="#b5554e" strokeWidth=".2">
        {anim("girdle")}
      </path>
      <path d={fr[0].hl} stroke="#fff" strokeWidth=".55" fill="none" opacity=".55" strokeLinecap="round">
        {anim("hl")}
      </path>
    </g>
  );
}

function CompoundLeaf({ u, side, scale }: { u: string; side: 1 | -1; scale: number }) {
  // рахис вдоль +x; листочки парами и верхушечный
  const pairs = [
    { t: 0.3, len: 11, wid: 4.6, a: 52 },
    { t: 0.58, len: 13, wid: 5.4, a: 48 },
    { t: 0.82, len: 9, wid: 3.8, a: 44 },
  ];
  return (
    <g transform={`scale(${side * scale} ${scale})`}>
      <path d="M0 0Q14 -4 30 -2" stroke="#3f7d32" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {pairs.map((p, i) => {
        const x = 30 * p.t;
        const y = -4 * p.t * (1 - p.t) * 4 * 0.5;
        return (
          <g key={i}>
            {[-1, 1].map((s) => (
              <g key={s} transform={`translate(${f(x)} ${f(y)}) rotate(${s * p.a - 8})`}>
                <path d={leaflet(p.len, p.wid, 5)} fill={`url(#${u}leaf)`} stroke="#2b6424" strokeWidth=".35" />
                <path d={`M.6 0H${f(p.len * 0.9)}M${f(p.len * 0.3)} 0l2 ${f(-p.wid * 0.45)}M${f(p.len * 0.3)} 0l2 ${f(p.wid * 0.45)}M${f(p.len * 0.6)} 0l1.6 ${f(-p.wid * 0.4)}M${f(p.len * 0.6)} 0l1.6 ${f(p.wid * 0.4)}`} stroke="#2b6424" strokeWidth=".35" opacity=".8" />
              </g>
            ))}
          </g>
        );
      })}
      <g transform="translate(29.6 -2) rotate(-6)">
        <path d={leaflet(14, 5.6, 6)} fill={`url(#${u}leaf)`} stroke="#2b6424" strokeWidth=".35" />
        <path d="M.6 0H12.6M4 0l2-2.4M4 0l2 2.4M8 0l1.6-2M8 0l1.6 2" stroke="#2b6424" strokeWidth=".35" opacity=".8" />
      </g>
    </g>
  );
}

export function PlantScene({ label }: { label: string }) {
  const u = useUid();
  const rnd = rng(77);
  const X = 140;
  const GY = 104;
  let grass = "";
  for (let x = -120; x < 400; x += 2.2 + rnd() * 2.4) {
    if (x > X - 16 && x < X + 16) continue;
    const h = 3 + rnd() * 6;
    const lean = (rnd() - 0.5) * 4;
    grass += `M${f(x)} ${GY + 1}q${f(lean * 0.3)} ${f(-h * 0.6)} ${f(lean)} ${f(-h)}l.6 .2q${f(-lean * 0.4)} ${f(h * 0.4)} ${f(-lean * 0.7 + 0.8)} ${f(h + 0.8)}z`;
  }
  let humusTex = "";
  for (let i = 0; i < 80; i++) humusTex += ell(-100 + rnd() * 480, GY + 4 + rnd() * 26, 0.6 + rnd() * 1.1, 0.5 + rnd() * 0.8, rnd() * 180);
  let sand = "";
  for (let i = 0; i < 60; i++) sand += ell(-100 + rnd() * 480, GY + 32 + rnd() * 40, 0.4 + rnd() * 0.5, 0.4 + rnd() * 0.4);
  const stones = Array.from({ length: 10 }, () => ({ x: -60 + rnd() * 400, y: GY + 36 + rnd() * 30, r: 2.4 + rnd() * 3.4, s: Math.round(rnd() * 1000) }));
  let mulch = "";
  for (let i = 0; i < 26; i++) mulch += blob(X - 22 + rnd() * 44, GY - 0.4 + rnd() * 2.2, 1.1 + rnd() * 1, 0.9 + rnd() * 0.6, 6, 0.2, rng(300 + i));
  const roots = [
    "M140 104C139 118 141 132 138 152",
    "M140 108C132 116 122 120 110 132",
    "M140 108C148 116 160 122 172 134",
    "M139 118C130 124 120 128 104 130",
    "M140 120C150 126 160 128 178 128",
    "M139 130C132 138 126 146 118 156",
    "M139 132C148 140 152 148 160 158",
  ];
  let hairs = "";
  for (let i = 0; i < 40; i++) {
    const x = 104 + rnd() * 74;
    const y = 112 + rnd() * 42;
    const a = rnd() * Math.PI * 2;
    hairs += `M${f(x)} ${f(y)}l${f(Math.cos(a) * 2.6)} ${f(Math.sin(a) * 2.6)}`;
  }
  const tunnel = "M8 150C24 143 44 152 70 146S110 136 128 146";
  const worm = (
    <g>
      {/* голова идёт от 23% хода (хвост целиком в тоннеле) до конца; в начале и в конце червь уходит вглубь */}
      <animateMotion dur="11s" repeatCount="indefinite" rotate="auto" path={tunnel} keyPoints=".23;1" keyTimes="0;1" calcMode="linear" />
      <animate attributeName="opacity" dur="11s" repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.1;.88;1" />
      <Earthworm g={`${u}worm`} L={24} W={4.6} A={1.5} dur="1.6s" />
    </g>
  );
  const fruit = (x: number, y: number, r: number, k: number) => (
    <g key={k} className={`pl-fruit pl-fruit--${k}`} style={{ transformOrigin: `${f(x)}px ${f(y - r)}px` }}>
      <path d={`M${f(x)} ${f(y - r)}V${f(y - r - 5)}`} stroke="#3f7d32" strokeWidth="1" />
      <circle className="pl-tomato" cx={x} cy={y} r={r} fill="#d8402c" />
      <circle cx={x} cy={y} r={r} fill={`url(#${u}tom)`} />
      <path d={Array.from({ length: 5 }, (_, i) => {
        const a = (-90 + i * 72) * D2R;
        return `M${f(x)} ${f(y - r + 0.6)}l${f(Math.cos(a) * r * 0.55)} ${f(Math.sin(a) * r * 0.35 + 0.8)}`;
      }).join("")} stroke="#2f7a30" strokeWidth="1.2" strokeLinecap="round" />
    </g>
  );
  const flower = (x: number, y: number, s: number, k: number) => (
    <g key={k} transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d="M0 0C1.6 -2 1.4 -5.6 0 -7C-1.4 -5.6 -1.6 -2 0 0Z" fill="#ffd94a" stroke="#e0a81a" strokeWidth=".3" transform={`rotate(${a})`} />
      ))}
      <path d="M-1.2 -.6L0 -3.4L1.2 -.6Z" fill="#e6a21b" />
      <circle r="1.1" fill="#c98a12" />
    </g>
  );
  return (
    <Art label={label} className="qart--plant" viewBox="0 0 280 170" wide>
      <defs>
        <Lg id={`${u}sky`} s={[[0, "#cfe8f4"], [1, "#f6f1e2"]]} />
        <Rg id={`${u}sun`} s={[[0, "#fffdf0"], [0.55, "#ffd968"], [1, "#f5aa3c"]]} cx={0.42} cy={0.4} r={0.6} />
        <Rg id={`${u}glow`} s={[[0, "#ffe49a", 0.75], [1, "#ffe49a", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Lg id={`${u}hum`} s={[[0, "#5a3a22"], [1, "#3f2716"]]} />
        <Lg id={`${u}sub`} s={[[0, "#86613d"], [1, "#6b4b2d"]]} />
        <Lg id={`${u}leaf`} s={[[0, "#8fd066"], [0.6, "#4f9e3c"], [1, "#2f7a2c"]]} x2={1} y2={1} />
        <Lg id={`${u}stem`} s={[[0, "#2f6a24"], [0.45, "#6fb24e"], [1, "#2c5f22"]]} x2={1} y2={0} />
        <Rg id={`${u}tom`} s={[[0, "#fff", 0.75], [0.26, "#fff", 0], [0.78, "#000", 0], [1, "#000", 0.3]]} cx={0.35} cy={0.3} r={0.75} />
        <Lg id={`${u}worm`} s={[[0, "#f6b9ae"], [0.45, "#d77a70"], [1, "#933733"]]} />
        <Rg id={`${u}stone`} s={[[0, "#d8cfc2"], [0.6, "#a59a8a"], [1, "#6d6355"]]} cx={0.35} cy={0.3} r={0.8} />
        <Lg id={`${u}root`} s={[[0, "#f4e7cb"], [1, "#d6be93"]]} />
      </defs>
      <rect x="-400" y="-40" width="1080" height="146" fill={`url(#${u}sky)`} />
      <circle cx="236" cy="30" r="36" fill={`url(#${u}glow)`} />
      <g className="hs-rays" style={{ transformOrigin: "236px 30px" }}>
        {Array.from({ length: 12 }, (_, i) => {
          const a = i * 30 * D2R;
          return <path key={i} d={`M${f(236 + Math.cos(a) * 16)} ${f(30 + Math.sin(a) * 16)}L${f(236 + Math.cos(a) * 23)} ${f(30 + Math.sin(a) * 23)}`} stroke="#ffcb52" strokeWidth="1.8" strokeLinecap="round" />;
        })}
      </g>
      <circle cx="236" cy="30" r="12" fill={`url(#${u}sun)`} />
      <g className="hs-cloud hs-cloud--2">
        <path d={ell(60, 26, 20, 4.4) + ell(52, 21, 7, 6) + ell(63, 17, 9, 8) + ell(74, 22, 7, 5)} fill="#fff" opacity=".92" />
      </g>
      <path d="M-400 98C-100 94 0 92 40 94S120 90 180 94 280 92 680 96V106H-400Z" fill="#a9c58a" opacity=".7" />
      {/* разрез почвы */}
      <path d={`M-400 ${GY}H680V200H-400Z`} fill={`url(#${u}sub)`} />
      <path d={`M-400 ${GY}H680V${GY + 30}C600 ${GY + 34} 400 ${GY + 27} 280 ${GY + 31}S120 ${GY + 34} 0 ${GY + 29}S-200 ${GY + 33} -400 ${GY + 30}Z`} fill={`url(#${u}hum)`} />
      <path d={humusTex} fill="#24140a" opacity=".55" />
      <path d={sand} fill="#c9ad85" opacity=".6" />
      {stones.map((s, i) => (
        <path key={i} d={blob(s.x, s.y, s.r * 1.2, s.r, 8, 0.15, rng(s.s))} fill={`url(#${u}stone)`} />
      ))}
      <path d={tunnel} stroke="#2a180b" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".35" />
      {worm}
      <g className="pl-roots">
        {roots.map((d, i) => (
          <g key={i}>
            <path d={d} pathLength={100} stroke="#b89a6c" strokeWidth={i ? 2 : 3} fill="none" strokeLinecap="round" />
            <path d={d} pathLength={100} stroke={`url(#${u}root)`} strokeWidth={i ? 1.1 : 1.8} fill="none" strokeLinecap="round" />
          </g>
        ))}
        <path className="pl-hairs" d={hairs} stroke="#efe0c2" strokeWidth=".4" opacity=".8" />
      </g>
      <path d={`M-400 ${GY}H680`} stroke="#8a6440" strokeWidth="1.6" />
      <path d={grass} fill="#5f9a3e" />
      <path d={mulch} fill="#2a180b" />
      {/* растение */}
      <g className="pl-plant">
        <path className="pl-stem" pathLength={100} d="M140 104C141 88 138 70 141 52S143 30 142 22" stroke={`url(#${u}stem)`} strokeWidth="3.4" fill="none" strokeLinecap="round" />
        <path className="pl-stem" pathLength={100} d="M140 104C141 88 138 70 141 52S143 30 142 22" stroke="#cde9b4" strokeWidth=".5" fill="none" strokeDasharray=".6 1.4" opacity=".7" />
        {[
          [140, 88, -1, 1, 0.95],
          [139.6, 74, 1, 2, 1],
          [140.4, 60, -1, 3, 0.9],
          [141.4, 44, 1, 4, 0.75],
        ].map(([x, y, s, k, sc]) => (
          <g key={k} className={`pl-leaf pl-leaf--${k}`} style={{ transformOrigin: `${x}px ${y}px` }}>
            <g transform={`translate(${x} ${y}) rotate(${s === 1 ? -18 : 18})`}>
              <CompoundLeaf u={u} side={s as 1 | -1} scale={sc} />
            </g>
          </g>
        ))}
        <g className="pl-flower" style={{ transformOrigin: "142px 22px" }}>
          <path d="M142 22q4-4 10-4M142 22q-4-4-9-3" stroke="#3f7d32" strokeWidth=".9" fill="none" />
          {flower(152, 17, 0.9, 1)}
          {flower(133, 19, 0.8, 2)}
          {flower(142, 14, 1, 3)}
        </g>
        <path className="pl-truss" d="M141 62q-8 2-14 8M141.6 50q8 1 14 7" stroke="#3f7d32" strokeWidth="1.1" fill="none" />
        {fruit(126, 76, 7.4, 1)}
        {fruit(118, 71, 5.6, 2)}
        {fruit(156, 64, 6.6, 3)}
      </g>
      {/* пчела */}
      <g className="pl-bee">
        <animateMotion dur="7s" repeatCount="indefinite" path="M160 10C186 0 196 30 170 32S130 8 150 4 172 22 160 10" />
        <ellipse cx="0" cy="0" rx="3.6" ry="2.6" fill="#f2c230" />
        <path d="M-1 -2.4v4.8M1.4 -2.2v4.4" stroke="#2b2418" strokeWidth="1" />
        <circle cx="3.6" cy="-.4" r="1.4" fill="#2b2418" />
        <ellipse className="pl-wing" cx="-.4" cy="-3" rx="2.4" ry="1.4" fill="#e8f6ff" opacity=".85" style={{ transformOrigin: "0px -2px" }} />
      </g>
    </Art>
  );
}

/* ======================================================================
   Мешок BIOHUMUS на весах — размер по фасовке
   ====================================================================== */
export function BagScene({ label, kg }: { label: string; kg: number }) {
  const u = useUid();
  const s = 0.52 + 0.48 * Math.sqrt(kg / 20);
  const rnd = rng(19);
  let pile = "";
  for (let i = 0; i < 22; i++) {
    const x = 34 + rnd() * 22;
    const y = 117 - Math.max(0, 6 - Math.abs(x - 45) * 0.5) * rnd();
    pile += blob(x, y, 1.2 + rnd() * 0.9, 1 + rnd() * 0.6, 6, 0.2, rng(500 + i));
  }
  return (
    <Art label={label} className="qart--bag" viewBox="0 0 220 132">
      <defs>
        <Lg id={`${u}bag`} s={[[0, "#44a852"], [0.3, "#2f8a3c"], [0.75, "#1f6a2b"], [1, "#134a1c"]]} x2={1} y2={0} />
        <Lg id={`${u}seam`} s={[[0, "#1c5a25"], [1, "#2a7a35"]]} />
        <Lg id={`${u}bot`} s={[[0, "#000", 0], [1, "#000", 0.3]]} />
        <pattern id={`${u}weave`} width="3" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 .75h3M0 2.25h3" stroke="#000" strokeOpacity=".1" strokeWidth=".6" />
          <path d="M.75 0v3M2.25 0v3" stroke="#fff" strokeOpacity=".06" strokeWidth=".6" />
        </pattern>
        <Lg id={`${u}plat`} s={[[0, "#d9dfe0"], [0.5, "#a8b2b4"], [1, "#6f797b"]]} />
        <Lg id={`${u}rub`} s={[[0, "#3a3d3b"], [1, "#1f2120"]]} />
        <Rg id={`${u}sh`} s={[[0, "#000", 0.3], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <Rg id={`${u}tom`} s={[[0, "#fff", 0.8], [0.2, "#ff6a52"], [1, "#a8180c"]]} cx={0.35} cy={0.3} r={0.8} />
        <Rg id={`${u}gran`} s={[[0, "#9a6c40"], [1, "#2a180b"]]} cx={0.35} cy={0.3} r={0.85} />
      </defs>
      <ellipse cx="110" cy="124" rx="80" ry="5" fill={`url(#${u}sh)`} />
      {/* весы */}
      <path d="M40 116h140l-4 6H44z" fill={`url(#${u}plat)`} />
      <rect x="38" y="111" width="144" height="5.4" rx="2" fill={`url(#${u}rub)`} />
      <path d="M44 122v3M176 122v3" stroke="#4d5759" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M182 118C194 118 194 104 196 98" stroke="#2a2d2b" strokeWidth="1.2" fill="none" />
      <rect x="186" y="66" width="30" height="32" rx="3" fill="#d6dbd7" stroke="#8a948c" strokeWidth=".7" />
      <rect x="189" y="70" width="24" height="12" rx="1.4" fill="#132018" />
      <text x="201" y="79" textAnchor="middle" fontSize="7" fontWeight="700" fill="#79ff95" fontFamily="monospace">
        {String(kg).replace(".", ",")}
      </text>
      <text x="201" y="91" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="#5f6a63">
        kg
      </text>
      <circle cx="192" cy="94" r="1.2" fill="#4cc45a" className="pc-led" />
      <path d={pile} fill={`url(#${u}gran)`} />
      <g key={kg} className="bg-drop" style={{ transformOrigin: "110px 111px" }}>
        <g transform={`translate(110 111) scale(${f(s * 100) / 100}) translate(-110 -111)`}>
          <path d="M70 28Q110 20 150 28C158 52 158 86 154 104Q110 116 66 104C62 86 62 52 70 28Z" fill={`url(#${u}bag)`} />
          <path d="M70 28Q110 20 150 28C158 52 158 86 154 104Q110 116 66 104C62 86 62 52 70 28Z" fill={`url(#${u}weave)`} />
          <path d="M66 104Q110 116 154 104L155 92Q110 102 65 92Z" fill={`url(#${u}bot)`} />
          <path d="M70 28Q110 20 150 28L152 37Q110 29 68 37Z" fill={`url(#${u}seam)`} />
          <path d="M70 33.4Q110 25.6 151 33.4" stroke="#e6e0c8" strokeWidth=".8" strokeDasharray="2 1.6" fill="none" opacity=".8" />
          <path d="M70 28L64 22L72 25ZM150 28L156 22L148 25Z" fill="#1c5a25" />
          <path d="M74 42Q72 70 76 98M146 42Q149 70 144 98" stroke="#0f3d16" strokeWidth="1.4" fill="none" opacity=".35" />
          <path d="M78 40Q76 64 80 92" stroke="#fff" strokeWidth="2.4" fill="none" opacity=".14" strokeLinecap="round" />
          <path d="M120 30Q128 34 140 32M80 104Q92 98 100 104" stroke="#0f3d16" strokeWidth="1" fill="none" opacity=".3" />
          <rect x="80" y="42" width="60" height="16" rx="2.6" fill="#f6f3e8" />
          <text x="110" y="53.4" textAnchor="middle" fontSize="10" fontWeight="900" fill="#d23a2a" textLength="52" lengthAdjust="spacingAndGlyphs">
            BIOHUMUS
          </text>
          <path d="M84 56h52" stroke="#2f8a3c" strokeWidth=".8" />
          {/* овощи на мешке */}
          <circle cx="94" cy="76" r="7" fill={`url(#${u}tom)`} />
          <path d="M91 70l3 2 3-2M94 72l-1.6 2.4M94 72l1.6 2.4" stroke="#2f7a30" strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <path d="M104 70q8-2 10 6q1 8-4 12q-6-6-6-18z" fill="#e8402e" />
          <path d="M104 70q2-3 5-2" stroke="#2f7a30" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <path d="M106 74q2 6 5 10" stroke="#fff" strokeWidth=".9" opacity=".5" fill="none" />
          <path d="M118 88q6-14 18-16q-2 14-18 16z" fill="#4f9e3c" />
          <path d="M118 88q8-8 18-16" stroke="#2b6424" strokeWidth=".6" />
          <circle cx="126" cy="70" r="4.4" fill="#f2b632" />
          <path d="M124 68.6a2 2 0 0 1 2 -1.4" stroke="#fff" strokeWidth=".8" opacity=".6" fill="none" />
          <circle cx="84" cy="96" r="7.6" fill="#f6f3e8" stroke="#2f8a3c" strokeWidth=".8" />
          <text x="84" y="98.4" textAnchor="middle" fontSize="5.6" fontWeight="900" fill="#1e3d2a">
            {String(kg).replace(".", ",")}
          </text>
          <text x="84" y="102.8" textAnchor="middle" fontSize="3.4" fontWeight="700" fill="#1e3d2a">
            kg
          </text>
          <path d="M100 98h40" stroke="#e6e0c8" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
          <path d="M104 102h30" stroke="#e6e0c8" strokeWidth="1" strokeLinecap="round" opacity=".5" />
        </g>
      </g>
    </Art>
  );
}

/* ======================================================================
   Вермиферма: черви перерабатывают органику → сито → фасовка
   ====================================================================== */
export function WormScene({ label }: { label: string }) {
  const u = useUid();
  const rnd = rng(131);
  let straw = "";
  for (let i = 0; i < 40; i++) {
    const x = 14 + rnd() * 200;
    const y = 36 + rnd() * 12;
    const a = (rnd() - 0.5) * 1.4;
    const l = 6 + rnd() * 10;
    straw += `M${f(x)} ${f(y)}l${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`;
  }
  let active = "";
  for (let i = 0; i < 90; i++) active += ell(12 + rnd() * 204, 52 + rnd() * 38, 0.6 + rnd() * 1, 0.5 + rnd() * 0.7, rnd() * 180);
  let cast = "";
  for (let i = 0; i < 120; i++) cast += ell(12 + rnd() * 204, 93 + rnd() * 24, 0.5 + rnd() * 0.8, 0.4 + rnd() * 0.6);
  let cocoons = "";
  for (let i = 0; i < 6; i++) cocoons += ell(20 + rnd() * 190, 60 + rnd() * 28, 1.4, 0.9, rnd() * 180);
  let grain = "";
  for (let y = 26; y < 34; y += 1.6) grain += `M4 ${f(y + rnd())}C60 ${f(y + rnd() * 2)} 140 ${f(y - rnd() * 2)} 224 ${f(y + rnd())}`;
  const tunnels = ["M10 70C40 56 70 84 104 70S160 58 214 76", "M8 86C44 98 84 74 124 88S184 96 216 84", "M20 60C60 64 90 52 130 60S190 70 210 62"];
  const worm = (d: string, dur: string, begin: string, k: number) => (
    <g key={k}>
      <animateMotion dur={dur} begin={begin} repeatCount="indefinite" rotate="auto" path={d} keyPoints={`${[0.13, 0.13, 0.15][k]};1`} keyTimes="0;1" calcMode="linear" />
      <animate attributeName="opacity" dur={dur} begin={begin} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.1;.9;1" />
      <Earthworm g={`${u}worm`} L={22} W={4.3} A={1.4} dur={["1.5s", "1.7s", "1.9s"][k]} />
    </g>
  );
  return (
    <Art label={label} className="qart--worm" viewBox="0 0 340 132">
      <defs>
        <Lg id={`${u}wood`} s={[[0, "#d4a266"], [0.5, "#b07a42"], [1, "#8a5a2c"]]} />
        <Lg id={`${u}bed`} s={[[0, "#7a5436"], [0.55, "#5c3d24"], [1, "#2a1a0d"]]} />
        <Lg id={`${u}worm`} s={[[0, "#f6b9ae"], [0.45, "#d77a70"], [1, "#933733"]]} />
        <Lg id={`${u}steel`} s={[[0, "#eef2f2"], [0.45, "#b6c0c2"], [1, "#6f7a7c"]]} />
        <Lg id={`${u}bag`} s={[[0, "#3a9a46"], [1, "#165020"]]} x2={1} y2={0} />
        <Rg id={`${u}sh`} s={[[0, "#000", 0.3], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <pattern id={`${u}mesh`} width="3" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 0L3 3M3 0L0 3" stroke="#4d5759" strokeWidth=".45" />
        </pattern>
        <clipPath id={`${u}bedin`}>
          <rect x="5" y="37" width="218" height="81" />
        </clipPath>
        <clipPath id={`${u}drum`}>
          <rect x="238" y="40" width="64" height="26" rx="4" />
        </clipPath>
      </defs>
      <ellipse cx="114" cy="124" rx="112" ry="5" fill={`url(#${u}sh)`} />
      {/* лейка */}
      <g transform="translate(30 14) rotate(18)">
        <path d="M-12 -6h18v14a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3z" fill="#5f8fa8" />
        <path d="M6 -2l14 -4v3l-14 6z" fill="#4f7d94" />
        <path d="M-10 -6a7 6 0 0 1 12 0" stroke="#4f7d94" strokeWidth="1.6" fill="none" />
        <rect x="18" y="-9" width="4" height="7" rx="1.4" fill="#3f6b80" transform="rotate(-20 20 -5)" />
        <path d="M-10 -4v12" stroke="#fff" strokeWidth="1.2" opacity=".35" />
      </g>
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} className="wm-water" d={`M${50 + i * 3} 18q-1 2 0 3q1 -1 0 -3z`} fill="#a9d6ee" style={{ animationDelay: `${i * 0.18}s` }} />
      ))}
      {/* ящик */}
      <rect x="4" y="34" width="220" height="88" rx="3" fill={`url(#${u}bed)`} />
      <path d={`M4 50C60 48 150 53 224 49V34H4Z`} fill="#8d6b3e" />
      <path d={straw} stroke="#e4c674" strokeWidth=".9" strokeLinecap="round" opacity=".9" />
      <path d="M24 46c4-9 14-11 20-7-4 8-12 9-20 7z" fill="#7fb04a" />
      <path d="M24 46l17-6M30 44l2-3M35 42l2-3" stroke="#4a7a2a" strokeWidth=".6" />
      <path d="M62 48q6-8 18-6q-4 6-18 6z" fill="#e88a3a" />
      <path d="M64 46q6 -3 14 -3" stroke="#c46a22" strokeWidth=".6" fill="none" />
      <path d="M100 47l4-5 3 3 4-4 3 5 3-2-1 4z" fill="#f4eee2" stroke="#d9cdb4" strokeWidth=".4" />
      <path d="M138 47c3-9 14-12 22-7-4 8-14 10-22 7z" fill="#6f9a3a" />
      <path d="M138 47l20-7" stroke="#4a7a2a" strokeWidth=".6" />
      <path d="M176 48q8-10 22-6q-8 6-22 6z" fill="#e8c24a" />
      <path d="M180 46q8-4 16-3" stroke="#b08a22" strokeWidth=".6" fill="none" />
      <path d={active} fill="#2e1d0f" opacity=".6" />
      {tunnels.map((d, i) => (
        <path key={i} d={d} stroke="#22140a" strokeOpacity=".45" strokeWidth="8" fill="none" strokeLinecap="round" />
      ))}
      <path d="M4 92C70 88 150 95 224 90V122H4Z" fill="#1d1108" />
      <path className="wm-cast" d={cast} fill="#4a301a" />
      <path d={cocoons} fill="#e8c46a" />
      <g clipPath={`url(#${u}bedin)`}>{tunnels.map((d, i) => worm(d, ["10s", "12s", "14s"][i], ["0s", "-4s", "-9s"][i], i))}</g>
      {/* доски */}
      <rect x="0" y="30" width="228" height="7" rx="1.6" fill={`url(#${u}wood)`} />
      <rect x="0" y="118" width="228" height="7" rx="1.6" fill={`url(#${u}wood)`} />
      <path d={grain} stroke="#7a4c22" strokeWidth=".4" opacity=".5" />
      <path d="M2 121.4H226" stroke="#7a4c22" strokeWidth=".4" opacity=".5" />
      {[8, 60, 114, 168, 220].map((x) => (
        <g key={x}>
          <circle cx={x} cy="33.5" r=".9" fill="#4d3a24" />
          <circle cx={x} cy="121.5" r=".9" fill="#4d3a24" />
        </g>
      ))}
      <rect x="0" y="30" width="5" height="95" fill={`url(#${u}wood)`} />
      <rect x="223" y="30" width="5" height="95" fill={`url(#${u}wood)`} />
      {/* барабанное сито */}
      <path d="M226 40L240 50" stroke={`url(#${u}steel)`} strokeWidth="4" />
      <path d="M244 66V100M296 66V100" stroke="#6f7a7c" strokeWidth="2.4" />
      <rect x="238" y="40" width="64" height="26" rx="4" fill="#bcc5c7" />
      <g clipPath={`url(#${u}drum)`}>
        <rect x="238" y="40" width="64" height="26" fill={`url(#${u}mesh)`} />
        <path className="wm-drum" d="M230 44H310M230 50H310M230 56H310M230 62H310" stroke="#7f898b" strokeWidth="1.6" strokeDasharray="6 4" />
      </g>
      <rect x="238" y="40" width="64" height="26" rx="4" fill="none" stroke="#5f6a6c" strokeWidth=".8" />
      <path d="M240 44h60" stroke="#fff" strokeWidth="1.2" opacity=".5" />
      <rect x="302" y="46" width="12" height="14" rx="1.6" fill="#3f8a4f" />
      <path d="M304 48v10M307 48v10M310 48v10" stroke="#1d4a2c" strokeWidth=".6" />
      {[258, 266, 274, 282].map((x, i) => (
        <circle key={x} className="pc-fall" cx={x} cy="68" r="1.2" fill="#2a180b" style={{ animationDelay: `${i * 0.24}s` }} />
      ))}
      {/* открытый мешок и готовые мешки */}
      <path d="M254 88Q270 84 288 88L292 118Q270 124 250 118Z" fill={`url(#${u}bag)`} />
      <ellipse cx="271" cy="88" rx="17" ry="3.6" fill="#0d3214" />
      <path d="M256 89q15 4 30 0" stroke="#2a180b" strokeWidth="2.6" />
      <rect x="260" y="98" width="22" height="7" rx="1.2" fill="#f2efe4" />
      <path d="M263 101.6h16" stroke="#d23a2a" strokeWidth="1.6" />
      {[[306, 118], [322, 118], [314, 102]].map(([x, y], i) => (
        <g key={i}>
          <path d={`M${x - 8} ${y}Q${x} ${y + 3} ${x + 8} ${y}L${x + 7} ${y - 15}Q${x} ${y - 17} ${x - 7} ${y - 15}Z`} fill={`url(#${u}bag)`} />
          <rect x={x - 5} y={y - 11} width="10" height="4" rx=".8" fill="#f2efe4" />
          <path d={`M${x - 3.6} ${y - 9}h7.2`} stroke="#d23a2a" strokeWidth="1" />
        </g>
      ))}
    </Art>
  );
}

/* ======================================================================
   Сертификат: гильош, герб, QR, синяя печать, золотая медаль
   ====================================================================== */
export function CertScene({ label }: { label: string }) {
  const u = useUid();
  const rnd = rng(211);
  // гильошная рамка: синусоиды по периметру
  const X0 = 56;
  const Y0 = 10;
  const W = 128;
  const H = 104;
  const per = (t: number): Pt => {
    const L = 2 * (W + H);
    let d = (t % 1) * L;
    if (d < W) return [X0 + d, Y0];
    d -= W;
    if (d < H) return [X0 + W, Y0 + d];
    d -= H;
    if (d < W) return [X0 + W - d, Y0 + H];
    d -= W;
    return [X0, Y0 + H - d];
  };
  const norm = (t: number): Pt => {
    const a = per(t);
    const b = per(t + 0.001);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  };
  const guill = (phase: number, amp: number, inset: number) => {
    let d = "";
    const N = 360;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = per(t);
      const n = norm(t);
      const off = inset + Math.sin(t * Math.PI * 2 * 46 + phase) * amp;
      d += `${i ? "L" : "M"}${f(p[0] + n[0] * off)} ${f(p[1] + n[1] * off)}`;
    }
    return d + "Z";
  };
  // QR-блок
  let qr = "";
  const N = 13;
  const qx = 66;
  const qy = 84;
  const m = 1.4;
  const finder = (x: number, y: number) => `M${x} ${y}h${7 * m}v${7 * m}h${-7 * m}zM${x + m} ${y + m}v${5 * m}h${5 * m}v${-5 * m}zM${x + 2 * m} ${y + 2 * m}h${3 * m}v${3 * m}h${-3 * m}z`;
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const inF = (r < 8 && c < 8) || (r < 8 && c > N - 9) || (r > N - 9 && c < 8);
      if (inF) continue;
      if (rnd() > 0.52) qr += `M${f(qx + c * m)} ${f(qy + r * m)}h${m}v${m}h${-m}z`;
    }
  qr += finder(qx, qy) + finder(qx + (N - 7) * m, qy) + finder(qx, qy + (N - 7) * m);
  let laurel = "";
  for (let i = 0; i < 7; i++) {
    const a = (200 + i * 18) * D2R;
    const b = (-20 - i * 18) * D2R;
    laurel += ell(120 + Math.cos(a) * 9, 30 + Math.sin(a) * 9, 2.4, 1.1, (a / D2R) + 90);
    laurel += ell(120 + Math.cos(b) * 9, 30 + Math.sin(b) * 9, 2.4, 1.1, (b / D2R) + 90);
  }
  const burst = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const r = i % 2 ? 14 : 16;
    return `${i ? "L" : "M"}${f(168 + Math.cos(a) * r)} ${f(84 + Math.sin(a) * r)}`;
  }).join("") + "Z";
  return (
    <Art label={label} className="qart--cert" viewBox="0 0 240 124">
      <defs>
        <Lg id={`${u}paper`} s={[[0, "#fffdf6"], [1, "#f3ecd9"]]} x2={1} y2={1} />
        <Lg id={`${u}shine`} s={[[0, "#fff", 0], [0.5, "#fff", 0.75], [1, "#fff", 0]]} x2={1} y2={0} />
        <Rg id={`${u}gold`} s={[[0, "#fff6c8"], [0.35, "#f0c95a"], [0.75, "#c9952c"], [1, "#8a5e14"]]} cx={0.35} cy={0.3} r={0.85} />
        <Lg id={`${u}rib`} s={[[0, "#e8513e"], [0.5, "#c43a2b"], [1, "#8a2014"]]} x2={1} y2={0} />
        <Rg id={`${u}sh`} s={[[0, "#000", 0.25], [1, "#000", 0]]} cx={0.5} cy={0.5} r={0.5} />
        <path id={`${u}ring`} d="M94.4 96a11.6 11.6 0 1 1 23.2 0a11.6 11.6 0 1 1 -23.2 0" />
        <clipPath id={`${u}pc`}>
          <rect x={X0 - 6} y={Y0 - 6} width={W + 12} height={H + 12} rx="3" />
        </clipPath>
      </defs>
      <ellipse cx="120" cy="120" rx="80" ry="4" fill={`url(#${u}sh)`} />
      <rect x="64" y="8" width={W + 12} height={H + 12} rx="3" fill="#e7dfcb" transform="rotate(4 130 62)" />
      <rect x={X0 - 6} y={Y0 - 6} width={W + 12} height={H + 12} rx="3" fill={`url(#${u}paper)`} stroke="#d9ceb4" strokeWidth=".6" />
      <path d={guill(0, 1.6, 0)} fill="none" stroke="#5f9a6a" strokeWidth=".45" opacity=".8" />
      <path d={guill(Math.PI, 1.6, 0)} fill="none" stroke="#c9952c" strokeWidth=".45" opacity=".8" />
      <rect x={X0 + 4} y={Y0 + 4} width={W - 8} height={H - 8} rx="1.6" fill="none" stroke="#5f9a6a" strokeWidth=".5" />
      {/* герб-эмблема */}
      <path d={laurel} fill="#6f9e4a" />
      <circle cx="120" cy="30" r="5.4" fill="#f7efd8" stroke="#c9952c" strokeWidth=".8" />
      <path d="M120 33v-5M120 30c-2-2-3.6-2-4.6-1 1.4 1.6 3 2 4.6 1zM120 29c2-2.4 3.8-2.4 4.8-1.2-1.4 1.8-3.2 2.2-4.8 1.2z" stroke="#3f7d32" strokeWidth=".6" fill="#6fae4e" />
      <text x="120" y="50" textAnchor="middle" fontSize="7.6" fontWeight="800" fill="#1e3d2a" letterSpacing="1.6">
        СЕРТИФИКАТ
      </text>
      <path d="M90 55H150" stroke="#c9952c" strokeWidth=".6" />
      <path d="M76 62H164M76 67H164M76 72H150" stroke="#b9b09a" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M96 78H134M96 81.4H124" stroke="#cfc6ae" strokeWidth="1" strokeLinecap="round" />
      <path d={qr} fill="#2a2d2b" />
      <path d="M120 100c4-7 8 3 12-3s6 4 10-1 4 2 6 0" stroke="#2f4fa8" strokeWidth=".9" fill="none" strokeLinecap="round" />
      <path d="M118 103.6h32" stroke="#9b927c" strokeWidth=".5" />
      {/* синяя печать */}
      <g className="ct-stamp" style={{ transformOrigin: "106px 96px" }}>
        <g transform="rotate(-14 106 96)" opacity=".78">
          <circle cx="106" cy="96" r="16" fill="none" stroke="#2f4fa8" strokeWidth="1.2" />
          <circle cx="106" cy="96" r="10.4" fill="none" stroke="#2f4fa8" strokeWidth=".7" />
          <text fontSize="4" fontWeight="700" fill="#2f4fa8" letterSpacing=".3">
            <textPath href={`#${u}ring`}>EKOGUMUS • FARG‘ONA •</textPath>
          </text>
          <path d="M106 91l1.6 3.2 3.4.4-2.5 2.4.6 3.4-3.1-1.6-3.1 1.6.6-3.4-2.5-2.4 3.4-.4z" fill="#2f4fa8" />
        </g>
      </g>
      <g clipPath={`url(#${u}pc)`}>
        <rect className="ct-shine" x="0" y="0" width="30" height="130" fill={`url(#${u}shine)`} />
      </g>
      {/* золотая медаль с лентами */}
      <path d="M160 92l-8 26 7-3.4 4.4 6 4-24zM176 92l8 26-7-3.4-4.4 6-4-24z" fill={`url(#${u}rib)`} />
      <path d="M160 92l-6 20M176 92l6 20" stroke="#fff" strokeWidth=".6" opacity=".35" />
      <path d={burst} fill={`url(#${u}gold)`} stroke="#9a6a18" strokeWidth=".5" />
      <circle cx="168" cy="84" r="10.6" fill="none" stroke="#fff4c4" strokeWidth=".8" strokeDasharray="1.4 1.2" />
      <circle cx="168" cy="84" r="8.4" fill={`url(#${u}gold)`} stroke="#a8761a" strokeWidth=".5" />
      <path className="ct-check" pathLength={100} d="M163.4 84.4l3.2 3.2 6-6.6" stroke="#1e3d2a" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="163.6" cy="78" rx="4.6" ry="2.2" transform="rotate(-30 163.6 78)" fill="#fff" opacity=".45" />
    </Art>
  );
}
