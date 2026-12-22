/* Сцена «Как лист становится биогумусом». Одни и те же частицы проходят четыре
   состояния: листья и солома → куча с червями → гранулы под ситом → мешок.
   Положение задаёт прокрутка (progress 0…3), само движение внутри сцены — время. */
import { rng, TAU, Worm, type Pt } from "./worm";

type RGB = [number, number, number];

interface Bit {
  pos: Pt[]; // по одному положению на состояние, доли от u
  rot: number[];
  len: number[];
  wid: number[];
  round: number[]; // 0 — лист, 1 — гранула
  col: RGB[];
  lag: number;
  arc: number;
  seed: number;
}

const ORGANIC: RGB[] = [[126, 172, 62], [201, 210, 90], [231, 181, 63], [190, 132, 52], [88, 138, 50], [214, 190, 120]];
const HUMUS: RGB[] = [[112, 70, 40], [92, 55, 30], [132, 86, 50], [74, 43, 24]];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (t: number) => t * t * (3 - 2 * t);
/** Насколько сильно видно состояние s при прогрессе p */
const near = (p: number, s: number, w = 0.7) => ease(clamp(1 - Math.abs(p - s) / w));

export interface ProcessScene {
  setProgress: (p: number) => void;
  destroy: () => void;
}

export function createProcessScene(canvas: HTMLCanvasElement, opts: { bag: string; bagRatio: number; still: boolean }): ProcessScene {
  const c = canvas.getContext("2d")!;
  const rand = rng(1988);
  const bag = new Image();
  const N = window.innerWidth < 700 ? 190 : 300;
  const BAG_H = 0.86;
  const BAG_W = BAG_H * opts.bagRatio;
  let W = 0;
  let H = 0;
  let u = 0;
  let dpr = 1;
  let target = 0;
  let shown = 0;
  let time = 0;
  let raf = 0;
  let last = 0;
  let visible = false;
  let dead = false;

  const heap = (spread: number, height: number): Pt => {
    const x = (rand() + rand() + rand() - 1.5) * spread;
    const top = height * (1 - Math.pow(Math.min(1, Math.abs(x) / (spread * 1.15)), 1.5));
    return { x, y: -rand() * top };
  };

  const bits: Bit[] = Array.from({ length: N }, () => {
    const big = 0.034 + rand() * 0.034;
    const straw = rand() < 0.28;
    const lump = 0.012 + rand() * 0.012;
    const grain = 0.0085 + rand() * 0.006;
    const above = rand() < 0.3;
    const col = HUMUS[Math.floor(rand() * HUMUS.length)];
    const fallX = (rand() - 0.5) * 0.52;
    return {
      pos: [
        heap(0.33, 0.5),
        heap(0.33, 0.38),
        above ? { x: (rand() - 0.5) * 0.58, y: -0.56 - rand() * 0.07 } : rand() < 0.45 ? { x: fallX, y: -1 } : heap(0.27, 0.18),
        { x: (rand() - 0.5) * BAG_W * 0.92, y: -rand() * BAG_H * 0.97 - 0.01 },
      ],
      rot: [rand() * TAU, rand() * TAU, rand() * TAU, rand() * TAU],
      len: [straw ? big * 1.5 : big, lump * 1.25, above ? lump * 1.3 : grain, grain * 1.05],
      wid: [straw ? big * 0.13 : big * (0.42 + rand() * 0.2), lump, above ? lump * 1.1 : grain, grain * 1.05],
      round: [0, 0.8, above ? 0.9 : 1, 1],
      col: [ORGANIC[straw ? 5 : Math.floor(rand() * 5)], col, col, col],
      lag: rand(),
      arc: 0.05 + rand() * 0.2,
      seed: rand(),
    };
  });

  const worms = Array.from({ length: 6 }, (_, i) => ({
    w: new Worm(0, 0, rand() * TAU, 9, 22),
    goal: { x: 0, y: 0 } as Pt,
    front: i > 2,
  }));
  const heapPoint = (): Pt => {
    const q = heap(0.26, 0.32);
    return { x: W / 2 + q.x * u, y: H * 0.86 + q.y * u - 8 };
  };

  const layout = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 2)) return;
    W = r.width;
    H = r.height;
    u = Math.min(W * 0.9, H * 0.84);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    for (const k of worms) {
      const p = heapPoint();
      k.w = new Worm(p.x, p.y, rand() * TAU, Math.max(7, u * 0.022), 22);
      k.goal = heapPoint();
    }
    frame(0);
  };

  /* Лист плавно превращается в круглую гранулу: меняем контрольные точки кривых */
  const shape = (len: number, wid: number, round: number) => {
    const kx = mix(0.35, 1, round) * len;
    const ky = mix(0.62, 0.55, round);
    const tip = round * 0.55 * wid;
    c.beginPath();
    c.moveTo(-len, 0);
    c.bezierCurveTo(-len, -tip, -kx * 0.55, -wid * mix(ky * 1.7, 1, round), 0, -wid);
    c.bezierCurveTo(kx * 0.55, -wid * mix(ky * 1.7, 1, round), len, -tip, len, 0);
    c.bezierCurveTo(len, tip, kx * 0.55, wid * mix(ky * 1.7, 1, round), 0, wid);
    c.bezierCurveTo(-kx * 0.55, wid * mix(ky * 1.7, 1, round), -len, tip, -len, 0);
    c.fill();
  };

  const drawBit = (b: Bit, p: number, fade: number) => {
    const s = Math.min(2, Math.floor(p));
    const f = ease(clamp((p - s - b.lag * 0.38) / 0.62));
    const A = b.pos[s];
    const B = b.pos[s + 1];
    const falling = (q: Pt) => (q.y === -1 ? { x: q.x, y: -0.5 + (((time * 0.55 + b.seed) % 1) * 0.46) } : q);
    const a = falling(A);
    const z = falling(B);
    const shake = near(p, 2, 0.5) * (a.y < -0.5 || z.y < -0.5 ? Math.sin(time * 16 + b.seed * 9) * 0.006 : 0);
    const x = mix(a.x, z.x, f) + shake;
    const y = mix(a.y, z.y, f) - Math.sin(Math.PI * f) * b.arc;
    const len = mix(b.len[s], b.len[s + 1], f) * u;
    const wid = mix(b.wid[s], b.wid[s + 1], f) * u;
    const round = mix(b.round[s], b.round[s + 1], f);
    const col = [0, 1, 2].map((i) => Math.round(mix(b.col[s][i], b.col[s + 1][i], f)));
    c.save();
    c.translate(W / 2 + x * u, H * 0.86 + y * u);
    c.rotate(mix(b.rot[s], b.rot[s + 1], f));
    c.globalAlpha = fade;
    c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`;
    shape(len, wid, round);
    if (round < 0.6) {
      c.strokeStyle = `rgba(60,48,16,${0.5 * (1 - round)})`;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-len * 0.95, 0);
      c.lineTo(len * 0.9, 0);
      c.stroke();
    } else {
      c.fillStyle = "rgba(255,222,180,.28)";
      c.beginPath();
      c.arc(-wid * 0.25, -wid * 0.3, wid * 0.34, 0, TAU);
      c.fill();
    }
    c.restore();
  };

  const drawSieve = (k: number) => {
    if (k <= 0.01) return;
    const x = W / 2 + Math.sin(time * 16) * 3 * k;
    const y = H * 0.86 - 0.53 * u;
    const rx = u * 0.36;
    const ry = u * 0.062;
    c.save();
    c.globalAlpha = k;
    c.translate(x, y);
    c.save();
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.fillStyle = "rgba(217,185,138,.13)";
    c.fill();
    c.clip();
    c.strokeStyle = "rgba(230,205,165,.5)";
    c.lineWidth = 1;
    c.beginPath();
    for (let i = -20; i <= 20; i++) {
      c.moveTo((i / 20) * rx - ry, -ry);
      c.lineTo((i / 20) * rx + ry, ry);
      c.moveTo((i / 20) * rx + ry, -ry);
      c.lineTo((i / 20) * rx - ry, ry);
    }
    c.stroke();
    c.restore();
    c.strokeStyle = "#C99A5B";
    c.lineWidth = Math.max(5, u * 0.016);
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, TAU);
    c.stroke();
    c.strokeStyle = "rgba(255,235,200,.5)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.ellipse(0, -2, rx, ry, 0, Math.PI, TAU);
    c.stroke();
    c.restore();
  };

  const frame = (dt: number) => {
    if (!W) return;
    time += dt;
    shown += (target - shown) * (dt ? Math.min(1, dt * 7) : 1);
    // пауза на каждом шаге: сцена «дочитывается» вместе с текстом
    const base = Math.min(2, Math.floor(shown));
    const p = base + ease(clamp((shown - base - 0.22) / 0.56));
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    // земля под сценой
    c.fillStyle = "rgba(0,0,0,.32)";
    c.beginPath();
    c.ellipse(W / 2, H * 0.87, u * 0.5, u * 0.045, 0, 0, TAU);
    c.fill();

    const bagIn = ease(clamp((p - 2.62) / 0.38));
    const fade = 1 - ease(clamp((p - 2.86) / 0.14));
    const wormsOn = near(p, 1, 0.75);
    if (wormsOn > 0.02 && dt)
      for (const k of worms) {
        const h = k.w.head;
        if (Math.hypot(h.x - k.goal.x, h.y - k.goal.y) < 18) k.goal = heapPoint();
        k.w.crawl(k.goal, dt, 34);
      }

    drawSieve(near(p, 2, 0.6));
    const half = Math.floor(N * 0.55);
    for (let i = 0; i < half; i++) drawBit(bits[i], p, fade);
    c.globalAlpha = wormsOn;
    for (const k of worms) if (!k.front) k.w.draw(c);
    c.globalAlpha = 1;
    for (let i = half; i < N; i++) drawBit(bits[i], p, fade);
    c.globalAlpha = wormsOn;
    for (const k of worms) if (k.front) k.w.draw(c);
    c.globalAlpha = 1;

    if (bagIn > 0 && bag.complete && bag.naturalWidth) {
      const h = BAG_H * u * (0.94 + 0.06 * bagIn);
      const w = h * opts.bagRatio;
      c.globalAlpha = bagIn;
      c.drawImage(bag, W / 2 - w / 2, H * 0.875 - h, w, h);
      c.globalAlpha = 1;
    }
  };

  const loop = (now: number) => {
    raf = 0;
    if (dead || !visible) return;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    frame(dt);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (raf || opts.still || !visible || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) start();
    else stop();
  });
  const ro = new ResizeObserver(layout);
  const onHide = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onHide);
  bag.onload = () => frame(0);
  bag.src = opts.bag;
  layout();
  io.observe(canvas);
  ro.observe(canvas);

  return {
    setProgress: (p) => {
      target = clamp(p, 0, 3);
      if (opts.still) {
        target = Math.round(target);
        frame(0);
      }
    },
    destroy: () => {
      dead = true;
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onHide);
    },
  };
}
