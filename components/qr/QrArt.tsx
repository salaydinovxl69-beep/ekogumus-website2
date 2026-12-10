/* Анимированные иллюстрации скрытой QR-страницы. Объём — градиентами и
   бликами, движение — CSS-анимациями и SMIL (<animateMotion>) по траекториям.
   Анимации стоят на паузе, пока сцена не видна, и выключены при
   prefers-reduced-motion (тогда виден итоговый кадр). Стили: styles/qr-art.css. */
import { useEffect, useId, useRef, type ReactNode } from "react";

const useUid = () => useId().replace(/[^a-zA-Z0-9]/g, "");

/** Обёртка сцены: пауза вне экрана и при «уменьшить движение». */
export function Art({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const svgs = () => Array.from(el.querySelectorAll("svg")) as SVGSVGElement[];
    const setPlay = (on: boolean) => {
      el.dataset.play = on ? "on" : "off";
      svgs().forEach((s) => {
        try {
          if (on) s.unpauseAnimations();
          else s.pauseAnimations();
        } catch {
          // SMIL не поддерживается — ничего страшного
        }
      });
    };
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      // один «застывший» кадр: SMIL-объекты расставлены по своим траекториям
      svgs().forEach((s) => {
        try {
          s.setCurrentTime(1.7);
        } catch {
          // нет SMIL
        }
      });
      setPlay(false);
      return;
    }
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPlay(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <figure ref={ref} className={`qart ${className}`.trim()} role="img" aria-label={label}>
      {children}
    </figure>
  );
}

/* ---------------- Шапка: рассвет над полем ---------------- */
export function HeroScene({ label }: { label: string }) {
  const u = useUid();
  const stalks = Array.from({ length: 15 }, (_, i) => i);
  return (
    <Art label={label} className="qart--hero">
      <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
            <stop className="hs-sky1" offset="0" stopColor="#f6d9a0" />
            <stop className="hs-sky2" offset="1" stopColor="#fbf1dc" />
          </linearGradient>
          <radialGradient id={`${u}sun`}>
            <stop offset="0" stopColor="#fff8d6" />
            <stop offset=".55" stopColor="#ffd56b" />
            <stop offset="1" stopColor="#f5a742" />
          </radialGradient>
          <radialGradient id={`${u}glow`}>
            <stop offset="0" stopColor="#ffd56b" stopOpacity=".7" />
            <stop offset="1" stopColor="#ffd56b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${u}field`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7fa653" />
            <stop offset="1" stopColor="#3f6f2e" />
          </linearGradient>
          <linearGradient id={`${u}soil`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6b4a30" />
            <stop offset="1" stopColor="#3d2717" />
          </linearGradient>
        </defs>
        <rect width="360" height="120" fill={`url(#${u}sky)`} />
        <circle className="hs-glow" cx="282" cy="62" r="46" fill={`url(#${u}glow)`} />
        <g className="hs-rays" stroke="#ffd56b" strokeWidth="1.6" strokeLinecap="round" opacity=".7">
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6;
            return <line key={i} x1={282 + Math.cos(a) * 22} y1={62 + Math.sin(a) * 22} x2={282 + Math.cos(a) * 30} y2={62 + Math.sin(a) * 30} />;
          })}
        </g>
        <circle className="hs-sun" cx="282" cy="62" r="17" fill={`url(#${u}sun)`} />
        <path className="hs-bird hs-bird--1" d="M60 30q4-4 8 0q4-4 8 0" fill="none" stroke="#5b5146" strokeWidth="1.4" strokeLinecap="round" />
        <path className="hs-bird hs-bird--2" d="M92 22q3-3 6 0q3-3 6 0" fill="none" stroke="#5b5146" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M0 70 Q60 52 120 64 T240 60 T360 66 V120 H0z" fill="#b8c99a" />
        <path d="M0 78 Q70 64 150 74 T300 70 T360 76 V120 H0z" fill="#93b373" />
        <path d="M0 84 Q90 74 180 80 T360 82 V120 H0z" fill={`url(#${u}field)`} />
        <g stroke="#2f5a24" strokeWidth="1" opacity=".45">
          {Array.from({ length: 13 }, (_, i) => (
            <line key={i} x1={180 + (i - 6) * 18} y1="82" x2={180 + (i - 6) * 70} y2="120" />
          ))}
        </g>
        <path d="M0 104 Q90 98 180 102 T360 102 V120 H0z" fill={`url(#${u}soil)`} />
        {stalks.map((i) => {
          const x = 8 + i * 25 + (i % 2) * 6;
          const h = 20 + ((i * 7) % 9);
          return (
            <g key={i} className="hs-stalk" style={{ transformOrigin: `${x}px 106px`, animationDelay: `${(i % 5) * -0.7}s` }}>
              <path d={`M${x} 106 Q${x + 2} ${106 - h / 2} ${x + 1} ${106 - h}`} stroke="#3f7a2f" strokeWidth="1.6" fill="none" />
              <path d={`M${x + 1} ${106 - h * 0.45} q7 -5 10 -2 q-6 3 -10 2z`} fill="#5c9a3f" />
              <path d={`M${x + 1} ${106 - h * 0.7} q-7 -5 -10 -1 q6 2 10 1z`} fill="#4f8c37" />
              <ellipse cx={x + 1} cy={106 - h - 3} rx="2.4" ry="4.6" fill="#d9b44a" />
            </g>
          );
        })}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <circle key={i} className="hs-pollen" cx={40 + i * 55} cy={96} r="1.3" fill="#fff3c4" style={{ animationDelay: `${i * -1.3}s` }} />
        ))}
      </svg>
    </Art>
  );
}

/* ---------------- Наночастица → клетка растения ---------------- */
export function NanoScene({ label }: { label: string }) {
  const u = useUid();
  const cloud = [
    [140, 70, 3.4], [152, 64, 2.6], [160, 76, 3], [148, 82, 2.4], [168, 66, 2.2], [136, 84, 2.8],
    [158, 90, 2.2], [172, 82, 2.6], [144, 58, 2], [166, 56, 2.4], [130, 74, 2], [176, 72, 2],
  ];
  const paths = [
    "M170 66 C200 40, 225 44, 252 62",
    "M172 80 C205 92, 232 98, 258 88",
    "M168 72 C198 66, 228 70, 262 74",
    "M164 58 C196 30, 238 30, 270 50",
    "M166 88 C200 118, 240 118, 272 104",
    "M172 74 C210 54, 236 60, 248 76",
  ];
  return (
    <Art label={label} className="qart--nano">
      <svg viewBox="0 0 340 150" aria-hidden="true">
        <defs>
          <radialGradient id={`${u}p`} cx="35%" cy="32%" r="75%">
            <stop offset="0" stopColor="#b48a5c" />
            <stop offset=".5" stopColor="#6b4a2e" />
            <stop offset="1" stopColor="#24160c" />
          </radialGradient>
          <radialGradient id={`${u}g`} cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#d8b285" />
            <stop offset="1" stopColor="#5a3c24" />
          </radialGradient>
          <radialGradient id={`${u}np`} cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#e9c99c" />
            <stop offset=".6" stopColor="#8a6240" />
            <stop offset="1" stopColor="#3b2616" />
          </radialGradient>
          <radialGradient id={`${u}shadow`}>
            <stop offset="0" stopColor="#000" stopOpacity=".28" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${u}cyto`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#eef7e3" />
            <stop offset="1" stopColor="#cfe5bb" />
          </linearGradient>
          <radialGradient id={`${u}nuc`} cx="40%" cy="35%" r="70%">
            <stop offset="0" stopColor="#d9c8ef" />
            <stop offset="1" stopColor="#8f74b8" />
          </radialGradient>
          <linearGradient id={`${u}chl`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7fcb63" />
            <stop offset="1" stopColor="#2c7a2c" />
          </linearGradient>
          <radialGradient id={`${u}vac`} cx="40%" cy="35%" r="75%">
            <stop offset="0" stopColor="#f2fbff" stopOpacity=".95" />
            <stop offset="1" stopColor="#bfe2ee" stopOpacity=".85" />
          </radialGradient>
        </defs>

        {/* частица биогумуса */}
        <ellipse cx="56" cy="124" rx="34" ry="6" fill={`url(#${u}shadow)`} />
        <g className="ns-big">
          <circle cx="56" cy="76" r="36" fill={`url(#${u}p)`} />
          {[[38, 62, 6], [58, 54, 5], [72, 68, 6.5], [46, 84, 7], [66, 90, 5.5], [32, 78, 4.5], [80, 84, 4], [54, 72, 4]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={`url(#${u}g)`} opacity=".85" />
          ))}
          <ellipse cx="44" cy="58" rx="12" ry="7" fill="#fff" opacity=".28" transform="rotate(-25 44 58)" />
        </g>
        {/* осколки отрываются от частицы */}
        {[[-14, 2.6], [6, 2.2], [20, 3], [-4, 2], [12, 2.4]].map(([dy, r], i) => (
          <circle key={i} className="ns-frag" cx="92" cy={76 + dy} r={r} fill={`url(#${u}np)`} style={{ animationDelay: `${i * 0.45}s` }} />
        ))}

        {/* поток */}
        <path className="ns-flow" d="M98 76 H124" stroke="#8a7b66" strokeWidth="2" strokeDasharray="3 5" fill="none" />

        {/* облако наночастиц */}
        {cloud.map(([x, y, r], i) => (
          <circle key={i} className="ns-jit" cx={x} cy={y} r={r} fill={`url(#${u}np)`} style={{ animationDelay: `${i * -0.37}s` }} />
        ))}
        <g stroke="#6a6152" strokeWidth="1.2" strokeLinecap="round">
          <path d="M134 110 H174 M134 106 V114 M174 106 V114" />
        </g>

        {/* клетка растения */}
        <rect x="222" y="18" width="110" height="116" rx="30" fill={`url(#${u}cyto)`} stroke="#4f9442" strokeWidth="4" />
        <rect x="228" y="24" width="98" height="104" rx="25" fill="none" stroke="#9ccf86" strokeWidth="1.2" strokeDasharray="5 3" />
        <path className="ns-vac" d="M244 96 C238 74, 258 64, 276 72 C294 80, 300 104, 284 114 C268 124, 248 116, 244 96z" fill={`url(#${u}vac)`} stroke="#a8d4e0" strokeWidth="1" />
        <ellipse cx="301" cy="52" rx="16" ry="13" fill={`url(#${u}nuc)`} stroke="#7a5fa6" strokeWidth="1" />
        <circle cx="305" cy="49" r="4.2" fill="#5b4387" />
        {[[293, 46], [297, 59], [309, 58]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r=".9" fill="#5b4387" opacity=".7" />
        ))}
        {[[250, 44, -20], [272, 38, 15], [312, 92, 60], [312, 116, -10]].map(([x, y, a], i) => (
          <g key={i} transform={`rotate(${a} ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx="10" ry="5" fill={`url(#${u}chl)`} stroke="#2a6a2a" strokeWidth=".8" />
            <path d={`M${x - 6} ${y - 1.5}h4M${x - 1} ${y + 1.5}h4M${x + 3} ${y - 1.5}h3`} stroke="#1f5320" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        ))}
        <g transform="rotate(25 258 118)">
          <rect x="250" y="114" width="16" height="7" rx="3.5" fill="#f0a35e" stroke="#c46f2a" strokeWidth=".8" />
          <path d="M253 117.5q1.5-2 3 0t3 0 3 0" stroke="#c46f2a" strokeWidth=".8" fill="none" />
        </g>

        {/* наночастицы проникают в клетку */}
        {paths.map((d, i) => (
          <g key={i}>
            <circle r="2.6" fill={`url(#${u}np)`} opacity="0">
              <animateMotion dur="3.4s" begin={`${i * 0.55}s`} repeatCount="indefinite" path={d} />
              <animate attributeName="opacity" dur="3.4s" begin={`${i * 0.55}s`} repeatCount="indefinite" values="0;1;1;0" keyTimes="0;.15;.82;1" />
              <animate attributeName="r" dur="3.4s" begin={`${i * 0.55}s`} repeatCount="indefinite" values="2.8;2.6;1.6" keyTimes="0;.7;1" />
            </circle>
          </g>
        ))}
        {[[252, 62], [258, 88], [270, 50], [272, 104]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" fill="none" stroke="#7ad16a" strokeWidth="1.4" opacity="0">
            <animate attributeName="r" dur="3.4s" begin={`${i * 0.55 + 2.7}s`} repeatCount="indefinite" values="2;9;9" keyTimes="0;.18;1" />
            <animate attributeName="opacity" dur="3.4s" begin={`${i * 0.55 + 2.7}s`} repeatCount="indefinite" values=".9;0;0" keyTimes="0;.18;1" />
          </circle>
        ))}
      </svg>
    </Art>
  );
}

/* ---------------- Колба: лабораторные испытания ---------------- */
export function FlaskScene({ label }: { label: string }) {
  const u = useUid();
  const flask = "M48 12 V44 L22 94 Q17 106 30 108 H90 Q103 106 98 94 L72 44 V12z";
  return (
    <Art label={label} className="qart--flask">
      <svg viewBox="0 0 120 118" aria-hidden="true">
        <defs>
          <clipPath id={`${u}c`}>
            <path d={flask} />
          </clipPath>
          <linearGradient id={`${u}liq`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a5232" />
            <stop offset="1" stopColor="#24150b" />
          </linearGradient>
          <linearGradient id={`${u}glass`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity=".55" />
            <stop offset=".3" stopColor="#fff" stopOpacity=".12" />
            <stop offset="1" stopColor="#fff" stopOpacity=".3" />
          </linearGradient>
        </defs>
        <ellipse cx="60" cy="112" rx="40" ry="4" fill="#000" opacity=".12" />
        <g clipPath={`url(#${u}c)`}>
          <rect x="10" y="66" width="100" height="50" fill={`url(#${u}liq)`} />
          <g className="fs-wave">
            <path d="M0 68 q10 -4 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V76 H0z" fill="#8a6038" />
          </g>
          {[[34, 0], [52, 0.6], [66, 1.3], [80, 0.3], [44, 1.9], [72, 2.4]].map(([x, d], i) => (
            <circle key={i} className="fs-bub" cx={x} cy="102" r={1.4 + (i % 3) * 0.7} fill="#e8cfa8" opacity=".75" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
        <path d={flask} fill={`url(#${u}glass)`} stroke="#8fa7ab" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M44 12 H76" stroke="#8fa7ab" strokeWidth="4" strokeLinecap="round" />
        <path d="M30 98 L50 54" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".55" />
        <g stroke="#8fa7ab" strokeWidth="1.2" strokeLinecap="round">
          <path d="M66 58h6M70 70h6M74 82h6M78 94h5" />
        </g>
        {/* пипетка и капля */}
        <rect x="56" y="-2" width="8" height="10" rx="2" fill="#c43a2b" />
        <path d="M58.4 8 h3.2 v14 l-1.6 4 l-1.6 -4z" fill="#dfe9ea" stroke="#8fa7ab" strokeWidth="1" />
        <path className="fs-drop" d="M60 30 q-2.4 3.6 0 5.2 q2.4 -1.6 0 -5.2z" fill="#6b4428" />
        <ellipse className="fs-ripple" cx="60" cy="68" rx="6" ry="1.6" fill="none" stroke="#d9b98a" strokeWidth="1" />
      </svg>
    </Art>
  );
}

/* ---------------- Смешивание: канистра → бак, цвет по концентрации ---------------- */
function mix(a: [number, number, number], b: [number, number, number], t: number) {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

export function MixTankScene({ label, tint }: { label: string; tint: number }) {
  const u = useUid();
  const t = Math.max(0.08, Math.min(1, tint));
  const water = mix([196, 228, 238], [92, 58, 32], t);
  const waterTop = mix([222, 242, 248], [130, 88, 52], t);
  return (
    <Art label={label} className="qart--mix">
      <svg viewBox="0 -10 220 138" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}can`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#3a3e39" />
            <stop offset=".35" stopColor="#1b1d1a" />
            <stop offset="1" stopColor="#0e0f0d" />
          </linearGradient>
          <linearGradient id={`${u}tank`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity=".5" />
            <stop offset=".25" stopColor="#fff" stopOpacity=".1" />
            <stop offset=".85" stopColor="#fff" stopOpacity=".05" />
            <stop offset="1" stopColor="#fff" stopOpacity=".4" />
          </linearGradient>
        </defs>
        {/* канистра, наклонена */}
        <g transform="translate(-2 -12) rotate(62 70 48)">
          <path d="M30 26 h40 l12 12 v40 a6 6 0 0 1 -6 6 h-46 a6 6 0 0 1 -6 -6 v-46 a6 6 0 0 1 6 -6z" fill={`url(#${u}can)`} />
          <path d="M38 26 v-6 a4 4 0 0 1 4 -4 h12 a4 4 0 0 1 4 4 v6" fill="none" stroke="#2a2c28" strokeWidth="5" />
          <rect x="72" y="30" width="12" height="9" rx="2" fill="#1b1d1a" />
          <rect x="34" y="46" width="32" height="24" rx="2" fill="#efe6cf" />
          <path d="M38 52h24M38 57h18M38 62h22" stroke="#3c7a3a" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="58" cy="65" r="3" fill="#c43a2b" />
          <path d="M31 34 v40" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".18" />
        </g>
        {/* струя */}
        <path className="mt-stream" d="M92 40 C108 34, 120 50, 122 84" stroke="#5c3a20" strokeWidth="3.4" strokeLinecap="round" fill="none" />
        <path className="mt-stream mt-stream--2" d="M92 40 C108 34, 120 50, 122 84" stroke="#b07a48" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="4 8" fill="none" />
        {/* бак */}
        <ellipse cx="150" cy="44" rx="42" ry="8" fill="none" stroke="#9eb4b8" strokeWidth="1.6" />
        <path d="M108 84 V112 a42 8 0 0 0 84 0 V84z" style={{ fill: water }} className="mt-water" />
        <ellipse cx="150" cy="84" rx="42" ry="8" style={{ fill: waterTop }} className="mt-water" />
        <g transform="translate(150 84) scale(1 .19)">
          <g className="mt-swirl">
            <path d="M-30 0 a30 30 0 0 1 60 0" stroke="#fff" strokeOpacity=".45" strokeWidth="5" fill="none" />
            <path d="M-16 0 a16 16 0 0 0 32 0" stroke="#fff" strokeOpacity=".35" strokeWidth="5" fill="none" />
          </g>
        </g>
        <ellipse className="mt-ripple" cx="122" cy="84" rx="5" ry="1.4" fill="none" stroke="#fff" strokeOpacity=".7" />
        <ellipse className="mt-ripple mt-ripple--2" cx="122" cy="84" rx="5" ry="1.4" fill="none" stroke="#fff" strokeOpacity=".7" />
        {[0, 1, 2].map((i) => (
          <circle key={i} className="mt-bub" cx={136 + i * 14} cy="110" r="1.8" fill="#fff" opacity=".6" style={{ animationDelay: `${i * 0.7}s` }} />
        ))}
        <path d="M108 44 V112 a42 8 0 0 0 84 0 V44" fill={`url(#${u}tank)`} stroke="#9eb4b8" strokeWidth="1.6" />
        <g stroke="#9eb4b8" strokeWidth="1" strokeLinecap="round">
          <path d="M186 58h5M186 70h5M186 82h5M186 94h5M186 106h5" />
        </g>
        <path d="M114 50 V108" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".4" />
      </svg>
    </Art>
  );
}

/* ---------------- Поле: трактор с опрыскивателем ---------------- */
export function FieldScene({ label }: { label: string }) {
  const u = useUid();
  return (
    <Art label={label} className="qart--field">
      <svg viewBox="0 0 320 118" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
            <stop className="hs-sky1" offset="0" stopColor="#cfe6f2" />
            <stop className="hs-sky2" offset="1" stopColor="#f4efe0" />
          </linearGradient>
          <linearGradient id={`${u}f`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a7b86e" />
            <stop offset="1" stopColor="#7d8f4a" />
          </linearGradient>
          <linearGradient id={`${u}f2`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6fae4e" />
            <stop offset="1" stopColor="#3f7d32" />
          </linearGradient>
          <linearGradient id={`${u}body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#52a352" />
            <stop offset="1" stopColor="#2c6e2f" />
          </linearGradient>
          <linearGradient id={`${u}mist`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dff3ff" stopOpacity=".9" />
            <stop offset="1" stopColor="#dff3ff" stopOpacity="0" />
          </linearGradient>
          <clipPath id={`${u}treated`}>
            <rect className="fd-treated" x="0" y="0" width="320" height="118" />
          </clipPath>
        </defs>
        <rect width="320" height="118" fill={`url(#${u}sky)`} />
        <path d="M0 50 Q40 40 80 46 T160 44 T240 46 T320 42 V60 H0z" fill="#7d9c6a" />
        {[18, 46, 70, 210, 236, 290].map((x, i) => (
          <g key={i}>
            <rect x={x - 1} y="40" width="2" height="8" fill="#5b4632" />
            <circle cx={x} cy="38" r={6 + (i % 2) * 2} fill="#4e7d3e" />
            <circle cx={x - 2} cy="36" r="3" fill="#6a9a50" />
          </g>
        ))}
        <path d="M0 52 H320 V118 H0z" fill={`url(#${u}f)`} />
        <g clipPath={`url(#${u}treated)`}>
          <path d="M0 52 H320 V118 H0z" fill={`url(#${u}f2)`} />
        </g>
        <g stroke="#3f5f25" strokeWidth="1.2" opacity=".5">
          {Array.from({ length: 15 }, (_, i) => (
            <line key={i} x1={160 + (i - 7) * 26} y1="52" x2={160 + (i - 7) * 70} y2="118" />
          ))}
        </g>
        <g className="fd-tractor">
          <g className="fd-mist">
            <path d="M-4 78 L-14 104 H6z M10 78 L0 104 H20z M24 78 L14 104 H34z" fill={`url(#${u}mist)`} />
          </g>
          <path d="M-8 76 H30" stroke="#9aa39a" strokeWidth="2.2" strokeLinecap="round" />
          {[-6, 8, 22].map((x) => (
            <path key={x} d={`M${x} 76 v3`} stroke="#5f675f" strokeWidth="2" />
          ))}
          <rect x="18" y="58" width="16" height="16" rx="5" fill="#e9eef0" stroke="#9aa6aa" />
          <path d="M34 68 H48" stroke="#7d8680" strokeWidth="2" />
          <path d="M48 76 V58 a4 4 0 0 1 4 -4 h14 l6 10 h14 a4 4 0 0 1 4 4 v8z" fill={`url(#${u}body)`} />
          <path d="M52 54 V40 a3 3 0 0 1 3 -3 h12 a3 3 0 0 1 3 3 v14" fill="#2f6f30" />
          <path d="M54 42 h14 v12 h-14z" fill="#bfe2f2" opacity=".9" />
          <path d="M56 44 l6 8" stroke="#fff" strokeWidth="1.4" opacity=".7" />
          <rect x="50" y="35" width="22" height="3" rx="1.5" fill="#25592a" />
          <path d="M82 64 V52" stroke="#5f675f" strokeWidth="2.4" strokeLinecap="round" />
          <circle className="fd-smoke" cx="82" cy="48" r="2.4" fill="#cfcac0" />
          <circle className="fd-smoke fd-smoke--2" cx="82" cy="48" r="2" fill="#cfcac0" />
          <g className="fd-wheel" style={{ transformOrigin: "60px 82px" }}>
            <circle cx="60" cy="82" r="13" fill="#1f201e" />
            <circle cx="60" cy="82" r="13" fill="none" stroke="#3a3b38" strokeWidth="3" strokeDasharray="3 3" />
            <circle cx="60" cy="82" r="6" fill="#e8b43c" />
            <path d="M60 76v12M54 82h12" stroke="#a87a1c" strokeWidth="1.6" />
          </g>
          <g className="fd-wheel" style={{ transformOrigin: "86px 86px" }}>
            <circle cx="86" cy="86" r="8" fill="#1f201e" />
            <circle cx="86" cy="86" r="8" fill="none" stroke="#3a3b38" strokeWidth="2.2" strokeDasharray="2 2.5" />
            <circle cx="86" cy="86" r="3.6" fill="#e8b43c" />
            <path d="M86 83v6M83 86h6" stroke="#a87a1c" strokeWidth="1.2" />
          </g>
        </g>
      </svg>
    </Art>
  );
}

/* ---------------- Молекула: N-P-K и микроэлементы ---------------- */
export function MoleculeScene({ label }: { label: string }) {
  const u = useUid();
  const orbits = [
    { d: "M30 65 a70 20 -18 1 0 140 0 a70 20 -18 1 0 -140 0", c: "#4a7bd0", l: "N", dur: "5s", rot: -18 },
    { d: "M30 65 a70 20 22 1 0 140 0 a70 20 22 1 0 -140 0", c: "#e0892c", l: "P", dur: "6.4s", rot: 22 },
    { d: "M74 65 a26 54 0 1 0 52 0 a26 54 0 1 0 -52 0", c: "#8a5cc4", l: "K", dur: "7.4s", rot: 0 },
  ];
  return (
    <Art label={label} className="qart--mol">
      <svg viewBox="0 0 200 130" aria-hidden="true">
        <defs>
          <radialGradient id={`${u}core`} cx="35%" cy="32%" r="75%">
            <stop offset="0" stopColor="#c19a6b" />
            <stop offset=".55" stopColor="#6b4a2e" />
            <stop offset="1" stopColor="#2a1a0e" />
          </radialGradient>
          {orbits.map((o) => (
            <radialGradient key={o.l} id={`${u}${o.l}`} cx="35%" cy="30%" r="75%">
              <stop offset="0" stopColor="#fff" stopOpacity=".9" />
              <stop offset=".25" stopColor={o.c} />
              <stop offset="1" stopColor={o.c} stopOpacity=".95" />
            </radialGradient>
          ))}
        </defs>
        {orbits.map((o) => (
          <ellipse key={o.l} cx="100" cy="65" rx={o.l === "K" ? 26 : 70} ry={o.l === "K" ? 54 : 20} transform={o.l === "K" ? undefined : `rotate(${o.rot} 100 65)`} fill="none" stroke={o.c} strokeOpacity=".35" strokeWidth="1.2" strokeDasharray="3 4" />
        ))}
        <circle cx="100" cy="65" r="22" fill={`url(#${u}core)`} />
        <ellipse cx="92" cy="56" rx="8" ry="5" fill="#fff" opacity=".3" transform="rotate(-25 92 56)" />
        {[[34, 22, "Fe"], [166, 24, "Zn"], [20, 100, "Mn"], [178, 104, "Cu"], [100, 10, "B"], [140, 118, "Mo"]].map(([x, y, t], i) => (
          <g key={String(t)} className="ms-twinkle" style={{ animationDelay: `${i * 0.5}s` }}>
            <circle cx={x as number} cy={y as number} r="7" fill="#f3efe4" stroke="#c9bfa9" strokeWidth=".8" />
            <text x={x as number} y={(y as number) + 2.6} textAnchor="middle" fontSize="7" fontWeight="700" fill="#5c5446">
              {t}
            </text>
          </g>
        ))}
        {orbits.map((o) => (
          <g key={o.l}>
            <animateMotion dur={o.dur} repeatCount="indefinite" path={o.d} />
            <circle r="9" fill={`url(#${u}${o.l})`} />
            <text y="3.4" textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">
              {o.l}
            </text>
          </g>
        ))}
      </svg>
    </Art>
  );
}

/* ---------------- Производственная линия NANOECOVERM ---------------- */
export function ProcessScene({ label }: { label: string }) {
  const u = useUid();
  return (
    <Art label={label} className="qart--proc">
      <svg viewBox="0 0 330 122" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}steel`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8d989a" />
            <stop offset=".35" stopColor="#e3e9ea" />
            <stop offset=".7" stopColor="#aab4b6" />
            <stop offset="1" stopColor="#6d7779" />
          </linearGradient>
          <linearGradient id={`${u}liq`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a5232" />
            <stop offset="1" stopColor="#2a180c" />
          </linearGradient>
          <clipPath id={`${u}can`}>
            <path d="M288 66 h22 l6 6 v26 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 v-28 a4 4 0 0 1 4 -4z" />
          </clipPath>
        </defs>
        {/* трубы */}
        <g stroke={`url(#${u}steel)`} strokeWidth="7" fill="none" strokeLinecap="round">
          <path d="M46 92 H72" />
          <path d="M118 92 H146" />
          <path d="M186 92 H214" />
          <path d="M244 78 H272 V58 H298 V62" />
        </g>
        <g stroke="#5c3a20" strokeWidth="2" fill="none" strokeDasharray="4 6" className="pc-flow">
          <path d="M46 92 H72" />
          <path d="M118 92 H146" />
          <path d="M186 92 H214" />
          <path d="M244 78 H272 V58 H298 V62" />
        </g>
        {/* 1 сито */}
        <path d="M10 40 H52 L40 70 H22z" fill={`url(#${u}steel)`} stroke="#6d7779" />
        <path d="M14 46 H48" stroke="#6d7779" strokeDasharray="2 2" />
        <path d="M16 40 q8 -12 26 0z" fill="#5a3a22" />
        {[20, 26, 32, 38].map((x, i) => (
          <circle key={i} className="pc-fall" cx={x} cy="44" r="1.6" fill="#5a3a22" style={{ animationDelay: `${i * 0.3}s` }} />
        ))}
        <rect x="24" y="70" width="14" height="22" fill="#8d989a" />
        <path d="M24 92 H46" stroke="#6d7779" strokeWidth="7" strokeLinecap="round" />
        {/* 2 смеситель */}
        <rect x="76" y="28" width="16" height="10" rx="2" fill="#3e4a4c" />
        <path d="M84 38 V70" stroke="#5f6a6c" strokeWidth="2.4" />
        <rect x="72" y="44" width="46" height="58" rx="8" fill={`url(#${u}steel)`} stroke="#6d7779" />
        <rect x="78" y="52" width="34" height="44" rx="5" fill={`url(#${u}liq)`} />
        <path d="M78 58 q17 10 34 0" fill="#8a6038" />
        <g className="pc-imp" style={{ transformOrigin: "95px 78px" }}>
          <path d="M84 78 H106" stroke="#d7dfe0" strokeWidth="3" strokeLinecap="round" />
          <path d="M95 70 V86" stroke="#d7dfe0" strokeWidth="3" strokeLinecap="round" />
        </g>
        <path d="M84 38 V78" stroke="#c9d1d2" strokeWidth="2" />
        <path d="M76 50 V96" stroke="#fff" strokeWidth="2" opacity=".35" />
        {/* 3 кавитация */}
        <rect x="146" y="30" width="40" height="72" rx="12" fill={`url(#${u}steel)`} stroke="#6d7779" />
        <rect x="154" y="40" width="24" height="52" rx="8" fill="#2c1b0f" />
        {[[160, 50], [170, 62], [162, 76], [172, 84], [166, 56]].map(([x, y], i) => (
          <circle key={i} className="pc-cav" cx={x} cy={y} r="4" fill="none" stroke="#f2d6a8" strokeWidth="1.2" style={{ animationDelay: `${i * 0.36}s` }} />
        ))}
        <circle cx="166" cy="24" r="7" fill="#f3f1ea" stroke="#6d7779" />
        <path className="pc-needle" d="M166 24 L170 20" stroke="#c43a2b" strokeWidth="1.4" strokeLinecap="round" style={{ transformOrigin: "166px 24px" }} />
        {/* 4 дозирование */}
        <path d="M214 50 h30 v28 h-30z" fill={`url(#${u}steel)`} stroke="#6d7779" />
        {[["#6aa84f", 220], ["#e0892c", 229], ["#4a7bd0", 238]].map(([c, x]) => (
          <g key={String(x)}>
            <rect x={(x as number) - 3} y="36" width="6" height="14" rx="2" fill={String(c)} opacity=".85" />
            <circle className="pc-drip" cx={x as number} cy="54" r="1.4" fill={String(c)} />
          </g>
        ))}
        {/* 5 канистра */}
        <path d="M296 62 v6" stroke="#5c3a20" strokeWidth="3" className="pc-pour" />
        <path d="M288 66 h22 l6 6 v26 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 v-28 a4 4 0 0 1 4 -4z" fill="#1c1e1b" />
        <g clipPath={`url(#${u}can)`}>
          <rect className="pc-level" x="282" y="66" width="36" height="36" fill="#4a2e18" />
        </g>
        <rect x="288" y="78" width="20" height="13" rx="1.5" fill="#efe6cf" />
        <path d="M291 82h14M291 86h10" stroke="#3c7a3a" strokeWidth="1.2" strokeLinecap="round" />
        {[29, 95, 166, 229, 300].map((x, i) => (
          <g key={i}>
            <circle cx={x} cy="114" r="6.5" fill="#1e3d2a" />
            <text x={x} y="116.8" textAnchor="middle" fontSize="8" fontWeight="700" fill="#f3ecdd">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
    </Art>
  );
}

/* ---------------- Канистры 1 / 5 / 10 / 20 л ---------------- */
export function CanistersScene({ label, value, onSelect, unit }: { label: string; value: number; onSelect: (l: number) => void; unit: string }) {
  const u = useUid();
  const items = [
    { l: 1, w: 26, h: 36, x: 18 },
    { l: 5, w: 36, h: 54, x: 66 },
    { l: 10, w: 44, h: 68, x: 124 },
    { l: 20, w: 56, h: 86, x: 192 },
  ];
  return (
    <div className="qcans" role="radiogroup" aria-label={label}>
      <svg viewBox="0 0 268 110" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}b`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#40443e" />
            <stop offset=".3" stopColor="#1d1f1b" />
            <stop offset="1" stopColor="#0c0d0b" />
          </linearGradient>
          <radialGradient id={`${u}glow`}>
            <stop offset="0" stopColor="#5DB370" stopOpacity=".55" />
            <stop offset="1" stopColor="#5DB370" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`${u}shine`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {items.map((it) => {
          const on = it.l === value;
          const top = 104 - it.h;
          const r = 4;
          const body = `M${it.x + r} ${top + 6} h${it.w * 0.62} l${it.w * 0.38 - r} ${it.w * 0.22} v${it.h - 6 - it.w * 0.22 - r} a${r} ${r} 0 0 1 -${r} ${r} h-${it.w - 2 * r} a${r} ${r} 0 0 1 -${r} -${r} v-${it.h - 6 - 2 * r} a${r} ${r} 0 0 1 ${r} -${r}z`;
          return (
            <g key={it.l} className={`cn ${on ? "cn--on" : ""}`}>
              <clipPath id={`${u}c${it.l}`}>
                <path d={body} />
              </clipPath>
              {on && <ellipse cx={it.x + it.w / 2} cy="104" rx={it.w * 0.8} ry="7" fill={`url(#${u}glow)`} />}
              <ellipse cx={it.x + it.w / 2} cy="105" rx={it.w * 0.55} ry="2.2" fill="#000" opacity=".16" />
              <g className="cn__body" style={{ transformOrigin: `${it.x + it.w / 2}px 104px` }}>
                <path d={body} fill={`url(#${u}b)`} />
                <path d={`M${it.x + it.w * 0.18} ${top + 6} v-${Math.max(4, it.h * 0.08)} a3 3 0 0 1 3 -3 h${it.w * 0.24} a3 3 0 0 1 3 3 v${Math.max(4, it.h * 0.08)}`} fill="none" stroke="#2c2f2a" strokeWidth={Math.max(2.4, it.w * 0.09)} />
                <rect x={it.x + it.w * 0.74} y={top + 2} width={it.w * 0.2} height={it.w * 0.16} rx="1.5" fill="#c43a2b" />
                <rect x={it.x + it.w * 0.14} y={top + it.h * 0.42} width={it.w * 0.72} height={it.h * 0.36} rx="1.6" fill="#efe6cf" />
                <text x={it.x + it.w / 2} y={top + it.h * 0.42 + it.h * 0.36 * 0.68} textAnchor="middle" fontSize={Math.max(7, it.w * 0.24)} fontWeight="800" fill="#2c6e2f">
                  {it.l}
                  {unit}
                </text>
                <path d={`M${it.x + 3} ${top + 10} v${it.h - 18}`} stroke="#fff" strokeOpacity=".2" strokeWidth="2" strokeLinecap="round" />
                {on && (
                  <g clipPath={`url(#${u}c${it.l})`}>
                    <rect className="cn__shine" x={it.x - 20} y={top} width="18" height={it.h} fill={`url(#${u}shine)`} style={{ ["--shine" as string]: `${it.w + 24}px` }} />
                  </g>
                )}
              </g>
            </g>
          );
        })}
      </svg>
      <div className="qcans__hit">
        {items.map((it) => (
          <button
            key={it.l}
            type="button"
            role="radio"
            aria-checked={it.l === value}
            aria-label={`${it.l} ${unit}`}
            style={{ left: `${((it.x - 6) / 268) * 100}%`, width: `${((it.w + 12) / 268) * 100}%` }}
            onClick={() => onSelect(it.l)}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------------- Рост растения в почве с биогумусом ---------------- */
export function PlantScene({ label }: { label: string }) {
  const u = useUid();
  return (
    <Art label={label} className="qart--plant">
      <svg viewBox="0 0 260 158" className="qart__wide" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}sky`} x1="0" y1="0" x2="0" y2="1">
            <stop className="hs-sky1" offset="0" stopColor="#dff0f7" />
            <stop className="hs-sky2" offset="1" stopColor="#f6f1e2" />
          </linearGradient>
          <linearGradient id={`${u}soil`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6e4b31" />
            <stop offset=".5" stopColor="#523521" />
            <stop offset="1" stopColor="#34210f" />
          </linearGradient>
          <linearGradient id={`${u}leaf`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7cc15a" />
            <stop offset="1" stopColor="#2f7a30" />
          </linearGradient>
          <radialGradient id={`${u}tom`} cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#fff" stopOpacity=".7" />
            <stop offset=".28" stopColor="#fff" stopOpacity="0" />
            <stop offset=".8" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".28" />
          </radialGradient>
          <linearGradient id={`${u}worm`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e08c84" />
            <stop offset="1" stopColor="#a7433f" />
          </linearGradient>
        </defs>
        <rect x="-400" y="-40" width="1060" height="198" fill={`url(#${u}sky)`} />
        <g className="hs-rays" stroke="#ffcf5a" strokeWidth="1.8" strokeLinecap="round" opacity=".8">
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i * Math.PI) / 5;
            return <line key={i} x1={222 + Math.cos(a) * 15} y1={26 + Math.sin(a) * 15} x2={222 + Math.cos(a) * 21} y2={26 + Math.sin(a) * 21} />;
          })}
        </g>
        <circle cx="222" cy="26" r="11" fill="#ffd56b" />
        <path d="M-400 92 H0 Q65 86 130 90 T260 88 H660 V200 H-400z" fill={`url(#${u}soil)`} />
        <path d="M-400 92 H0 Q65 86 130 90 T260 88 H660" stroke="#8a6440" strokeWidth="2" fill="none" />
        {/* гранулы биогумуса и камешки */}
        {Array.from({ length: 60 }, (_, i) => {
          const x = ((i * 37) % 560) - 150;
          const y = 100 + ((i * 53) % 54);
          return <circle key={i} className={i % 4 === 0 ? "pl-gran" : undefined} cx={x} cy={y} r={1 + (i % 3) * 0.6} fill={i % 5 === 0 ? "#9a8670" : "#24150b"} style={i % 4 === 0 ? { animationDelay: `${(i % 7) * 0.4}s` } : undefined} />;
        })}
        {/* корни */}
        <g stroke="#e8d3b0" strokeWidth="1.6" fill="none" strokeLinecap="round" className="pl-roots">
          {["M120 92 C118 108, 106 116, 96 132", "M120 92 C124 110, 138 118, 146 138", "M120 96 C120 114, 116 130, 120 150", "M108 118 C100 120, 92 118, 84 122", "M134 120 C142 122, 150 120, 158 124"].map((d) => (
            <path key={d} d={d} pathLength={100} />
          ))}
        </g>
        {/* червь */}
        <g className="pl-worm">
          <path d="M30 136 q8 -8 16 0 t16 0" stroke={`url(#${u}worm)`} strokeWidth="5" strokeLinecap="round" fill="none">
            <animate attributeName="d" dur="1.6s" repeatCount="indefinite" values="M30 136 q8 -8 16 0 t16 0;M30 136 q8 6 16 0 t16 0;M30 136 q8 -8 16 0 t16 0" />
          </path>
          <circle cx="62" cy="136" r="1" fill="#3a1414" />
        </g>
        {/* стебель, листья, плоды */}
        <g className="pl-plant">
          <path className="pl-stem" pathLength={100} d="M120 92 C121 76, 118 60, 121 34" stroke="#3f7d32" strokeWidth="3.4" fill="none" strokeLinecap="round" />
          {[
            [120, 78, -1],
            [120, 66, 1],
            [121, 54, -1],
            [121, 44, 1],
          ].map(([x, y, s], i) => (
            <g key={i} className={`pl-leaf pl-leaf--${i + 1}`} style={{ transformOrigin: `${x}px ${y}px` }}>
              <path d={`M${x} ${y} c${s * 6} -10 ${s * 20} -12 ${s * 28} -8 c${s * -6} 10 ${s * -18} 14 ${s * -28} 8z`} fill={`url(#${u}leaf)`} />
              <path d={`M${x} ${y} c${s * 8} -4 ${s * 16} -6 ${s * 26} -7`} stroke="#285f22" strokeWidth=".9" fill="none" />
            </g>
          ))}
          <g className="pl-flower" style={{ transformOrigin: "121px 32px" }}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="121" cy="27" rx="2.6" ry="5" fill="#ffd84a" transform={`rotate(${a} 121 32)`} />
            ))}
            <circle cx="121" cy="32" r="2.4" fill="#e6a21b" />
          </g>
          {[
            [106, 60],
            [136, 50],
          ].map(([x, y], i) => (
            <g key={i} className={`pl-fruit pl-fruit--${i + 1}`} style={{ transformOrigin: `${x}px ${y - 7}px` }}>
              <path d={`M${x} ${y - 7} V${y - 12}`} stroke="#3f7d32" strokeWidth="1.4" />
              <circle className="pl-tomato" cx={x} cy={y} r="7.6" fill="#d8402c" />
              <circle cx={x} cy={y} r="7.6" fill={`url(#${u}tom)`} />
              <path d={`M${x - 3.4} ${y - 6.4} l3.4 1.8 3.4 -1.8 M${x} ${y - 4.6} l-1.4 2.6 M${x} ${y - 4.6} l1.4 2.6`} stroke="#2f7a30" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            </g>
          ))}
        </g>
      </svg>
    </Art>
  );
}

/* ---------------- Мешок BIOGUMUS: размер по фасовке ---------------- */
export function BagScene({ label, kg }: { label: string; kg: number }) {
  const u = useUid();
  const s = 0.5 + 0.5 * Math.sqrt(kg / 20);
  return (
    <Art label={label} className="qart--bag">
      <svg viewBox="0 0 200 120" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}bag`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#2f8a3a" />
            <stop offset=".4" stopColor="#25732f" />
            <stop offset="1" stopColor="#164a1d" />
          </linearGradient>
          <pattern id={`${u}weave`} width="4" height="4" patternUnits="userSpaceOnUse">
            <path d="M0 2h4M2 0v4" stroke="#000" strokeOpacity=".08" strokeWidth="1" />
          </pattern>
        </defs>
        <ellipse cx="100" cy="112" rx={48 * s} ry="5" fill="#000" opacity=".15" />
        {[[66, 110], [72, 112], [134, 111], [128, 113], [140, 112]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" fill="#2a190d" />
        ))}
        <g key={kg} className="bg-drop" style={{ transformOrigin: "100px 112px" }}>
          <g transform={`translate(100 112) scale(${s}) translate(-100 -112)`}>
            <path d="M62 22 Q100 14 138 22 L146 104 Q100 116 54 104z" fill={`url(#${u}bag)`} />
            <path d="M62 22 Q100 14 138 22 L146 104 Q100 116 54 104z" fill={`url(#${u}weave)`} />
            <path d="M62 22 Q100 14 138 22 L139 32 Q100 25 61 32z" fill="#1d5b24" />
            <path d="M64 28 h72" stroke="#e6e0c8" strokeWidth="1" strokeDasharray="2 2" opacity=".7" />
            <rect x="68" y="42" width="64" height="14" rx="2" fill="#f2efe4" />
            <text x="100" y="52.6" textAnchor="middle" fontSize="10" fontWeight="900" fill="#d23a2a" letterSpacing=".5">
              BIOHUMUS
            </text>
            {[[82, 74, "#e6452f"], [100, 70, "#e6452f"], [116, 76, "#f2b632"], [92, 86, "#e6452f"], [110, 88, "#6fbf4a"]].map(([x, y, c], i) => (
              <circle key={i} cx={x as number} cy={y as number} r="5.4" fill={String(c)} stroke="#fff" strokeWidth="1" />
            ))}
            <circle cx="72" cy="96" r="7" fill="#f2efe4" />
            <text x="72" y="98.6" textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#1e3d2a">
              {kg}kg
            </text>
            <path d="M66 36 L58 102" stroke="#fff" strokeOpacity=".18" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      </svg>
    </Art>
  );
}

/* ---------------- Черви перерабатывают органику ---------------- */
export function WormScene({ label }: { label: string }) {
  const u = useUid();
  const tunnels = ["M14 70 C50 50, 80 92, 120 72 S180 60, 206 80", "M20 98 C60 112, 96 84, 136 100 S190 108, 210 94"];
  return (
    <Art label={label} className="qart--worm">
      <svg viewBox="0 0 320 116" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}soil`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7a5436" />
            <stop offset="1" stopColor="#3a2412" />
          </linearGradient>
          <linearGradient id={`${u}worm`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e2928a" />
            <stop offset="1" stopColor="#a4403c" />
          </linearGradient>
        </defs>
        <rect x="0" y="40" width="222" height="76" rx="10" fill={`url(#${u}soil)`} />
        <path d="M0 50 H222" stroke="#8a6440" strokeWidth="1.4" opacity=".6" />
        {/* органика сверху */}
        <g className="wm-org">
          <path d="M20 42 c6 -14 22 -16 30 -10 c-8 12 -20 14 -30 10z" fill="#8fb14a" />
          <path d="M60 42 q10 -10 24 -4 q-10 8 -24 4z" fill="#e0a24a" />
          <path d="M96 42 l30 -8 M100 42 l28 -4" stroke="#d9c07a" strokeWidth="2" strokeLinecap="round" />
          <path d="M140 42 c4 -12 18 -14 26 -8 c-6 10 -18 12 -26 8z" fill="#6f9a3a" />
          <path d="M176 42 q8 -8 20 -2 q-8 6 -20 2z" fill="#c9783a" />
        </g>
        {tunnels.map((d, i) => (
          <path key={i} d={d} stroke="#2a180b" strokeOpacity=".45" strokeWidth="9" fill="none" strokeLinecap="round" />
        ))}
        {/* копролиты — гранулы гумуса */}
        {Array.from({ length: 22 }, (_, i) => {
          const x = 14 + ((i * 19) % 196);
          const y = 58 + ((i * 29) % 52);
          return <circle key={i} className="wm-cast" cx={x} cy={y} r={1.4 + (i % 3) * 0.5} fill="#1b1008" style={{ animationDelay: `${(i % 9) * 0.45}s` }} />;
        })}
        {tunnels.map((d, i) => (
          <g key={i}>
            <animateMotion dur={i ? "7s" : "6s"} repeatCount="indefinite" path={d} rotate="auto" />
            <path d="M-16 0 q4 -4 8 0 t8 0 t8 0" stroke={`url(#${u}worm)`} strokeWidth="5" strokeLinecap="round" fill="none">
              <animate attributeName="d" dur="1.2s" repeatCount="indefinite" values="M-16 0 q4 -4 8 0 t8 0 t8 0;M-16 0 q4 4 8 0 t8 0 t8 0;M-16 0 q4 -4 8 0 t8 0 t8 0" />
            </path>
            <path d="M-4 -2.4 v4.8" stroke="#7d2a27" strokeWidth="1.2" />
          </g>
        ))}
        {/* сито и мешок */}
        <path d="M226 70 H260" stroke="#9aa6a8" strokeWidth="4" strokeLinecap="round" />
        <path d="M236 52 H286 L276 74 H246z" fill="#c5cdcf" stroke="#7d8789" />
        <path d="M240 58 H282" stroke="#7d8789" strokeDasharray="2 2" />
        {[252, 260, 268].map((x, i) => (
          <circle key={x} className="pc-fall" cx={x} cy="76" r="1.6" fill="#24150b" style={{ animationDelay: `${i * 0.35}s` }} />
        ))}
        <path d="M244 88 Q261 84 278 88 L282 112 Q261 117 240 112z" fill="#25732f" />
        <rect x="248" y="94" width="26" height="7" rx="1.4" fill="#f2efe4" />
        <path d="M252 97.6h18" stroke="#d23a2a" strokeWidth="1.6" />
      </svg>
    </Art>
  );
}

/* ---------------- Сертификат с печатью ---------------- */
export function CertScene({ label }: { label: string }) {
  const u = useUid();
  return (
    <Art label={label} className="qart--cert">
      <svg viewBox="0 0 220 112" aria-hidden="true">
        <defs>
          <linearGradient id={`${u}shine`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset=".5" stopColor="#fff" stopOpacity=".75" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`${u}gold`} cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#fff2b8" />
            <stop offset=".5" stopColor="#e2b23c" />
            <stop offset="1" stopColor="#a8761a" />
          </radialGradient>
          <clipPath id={`${u}paper`}>
            <rect x="46" y="8" width="128" height="96" rx="4" />
          </clipPath>
        </defs>
        <rect x="58" y="14" width="128" height="96" rx="4" fill="#e7dfcb" transform="rotate(4 122 62)" />
        <rect x="46" y="8" width="128" height="96" rx="4" fill="#fffdf6" stroke="#d9ceb4" />
        <rect x="52" y="14" width="116" height="84" rx="2" fill="none" stroke="#6fa65a" strokeWidth="1.2" strokeDasharray="1 2.4" />
        <path d="M80 26 H140" stroke="#1e3d2a" strokeWidth="3" strokeLinecap="round" />
        <path d="M70 38 H150 M70 46 H150 M70 54 H136 M70 62 H144" stroke="#b9b09a" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M70 84 c6 -8 10 4 16 -4 s8 6 14 -2" stroke="#3a4e8a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <g clipPath={`url(#${u}paper)`}>
          <rect className="ct-shine" x="0" y="0" width="34" height="112" fill={`url(#${u}shine)`} transform="skewX(-18)" />
        </g>
        <path d="M144 86 l-6 22 7 -4 5 7 2 -22z M152 86 l6 22 -7 -4 -5 7 -2 -22z" fill="#c43a2b" />
        <circle cx="148" cy="80" r="14" fill={`url(#${u}gold)`} stroke="#a8761a" />
        <circle cx="148" cy="80" r="9.6" fill="none" stroke="#fff3c4" strokeWidth=".9" strokeDasharray="1.5 1.5" />
        <path className="ct-check" pathLength={100} d="M142 80 l4 4 8 -8" stroke="#1e3d2a" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Art>
  );
}
