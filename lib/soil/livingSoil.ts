/* «Живая почва» первого экрана.
   Цикл, на котором держится бизнес компании, показан буквально: лист падает в
   землю → червь доползает и съедает его → остаётся тёмный биогумус → корни
   забирают питание → куст над землёй подрастает.
   Рисуется только пока блок виден на экране; при reduced motion — один кадр. */
import { rng, TAU, Worm, type Pt } from "./worm";

export type SoilEvent = "eat" | "grow";

interface Food extends Pt {
  size: number;
  left: number; // 1 → 0 по мере поедания
  fall: number; // сколько ещё падать, px
  rot: number;
  tone: number;
  taken: boolean;
}
interface Granule extends Pt {
  r: number;
  age: number;
}
interface Spark {
  from: Pt;
  root: Pt[];
  t: number;
  delay: number;
  last: boolean; // последняя в порции: дошла — куст подрастает
}
interface Crawler {
  worm: Worm;
  goal: Pt;
  food: Food | null;
  eating: number;
  digest: number;
}

const LEAF_TONES = [
  ["#C9D25A", "#7F8F2C"],
  ["#E7B53F", "#A8741D"],
  ["#93BF4E", "#4F7F2B"],
];

export interface LivingSoil {
  feed: (at?: Pt) => void;
  setGrowth: (g: number) => void;
  destroy: () => void;
}

export function createLivingSoil(
  canvas: HTMLCanvasElement,
  opts: {
    /** Где у куста основание, в px от левого края canvas */
    rootX: () => number;
    growth: number;
    tile: string;
    still: boolean;
    onEvent: (e: SoilEvent) => void;
  }
): LivingSoil {
  const c = canvas.getContext("2d")!;
  const back = document.createElement("canvas");
  let W = 0;
  let H = 0;
  let dpr = 1;
  let growth = opts.growth;
  let growthShown = opts.growth;
  let crawlers: Crawler[] = [];
  let foods: Food[] = [];
  let granules: Granule[] = [];
  let sparks: Spark[] = [];
  let roots: Pt[][] = [];
  let raf = 0;
  let last = 0;
  let visible = false;
  let dead = false;
  const rand = rng(2026);
  const tile = new Image();

  /* ---------- Подготовка ---------- */
  const layout = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const sameSize = Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 2;
    if (sameSize) return;
    W = r.width;
    H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = back.width = Math.round(W * dpr);
    canvas.height = back.height = Math.round(H * dpr);
    buildRoots();
    paintBack();
    if (!crawlers.length) hatch();
    frame(0);
  };

  /** Фон рисуем один раз: фактура настоящего биогумуса, слои почвы, камешки. */
  const paintBack = () => {
    const b = back.getContext("2d")!;
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.clearRect(0, 0, W, H);
    if (tile.complete && tile.naturalWidth) {
      const pat = b.createPattern(tile, "repeat")!;
      pat.setTransform(new DOMMatrix().scale(0.62));
      b.fillStyle = pat;
      b.fillRect(0, 0, W, H);
    } else {
      b.fillStyle = "#4A2E1C";
      b.fillRect(0, 0, W, H);
    }
    // верхний слой светлее и теплее, вниз — глубже
    const g = b.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(140,88,48,.62)");
    g.addColorStop(0.32, "rgba(96,58,32,.5)");
    g.addColorStop(1, "rgba(31,17,10,.9)");
    b.fillStyle = g;
    b.fillRect(0, 0, W, H);
    const rs = rng(7);
    const stones = Math.round(W / 60);
    for (let i = 0; i < stones; i++) {
      const x = rs() * W;
      const y = H * (0.22 + rs() * 0.72);
      const r = 2.5 + rs() * 6;
      b.save();
      b.translate(x, y);
      b.rotate(rs() * TAU);
      b.fillStyle = `rgba(${150 + rs() * 40},${124 + rs() * 30},${96 + rs() * 24},.55)`;
      b.beginPath();
      b.ellipse(0, 0, r * 1.4, r, 0, 0, TAU);
      b.fill();
      b.fillStyle = "rgba(255,240,215,.22)";
      b.beginPath();
      b.ellipse(-r * 0.3, -r * 0.35, r * 0.7, r * 0.3, 0, 0, TAU);
      b.fill();
      b.restore();
    }
  };

  /** Корни расходятся веером от основания куста. */
  const buildRoots = () => {
    const x0 = opts.rootX();
    const rs = rng(41);
    const reach = Math.min(H * 0.86, 300);
    const spread = Math.min(W * 0.2, 210);
    roots = Array.from({ length: 11 }, (_, i) => {
      const side = (i - 5) / 5;
      const depth = reach * (1 - Math.abs(side) * 0.52) * (0.8 + rs() * 0.2);
      const pts: Pt[] = [{ x: x0, y: -4 }];
      const steps = 9;
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        pts.push({
          x: x0 + side * spread * Math.pow(t, 0.8) + (rs() - 0.5) * 16 * t,
          y: depth * Math.pow(t, 1.15) + (rs() - 0.5) * 9,
        });
      }
      return pts;
    });
  };

  const somewhere = (): Pt => ({ x: W * (0.04 + rand() * 0.92), y: H * (0.26 + rand() * 0.6) });

  const hatch = () => {
    const n = W < 600 ? 4 : W < 1100 ? 6 : 8;
    crawlers = Array.from({ length: n }, (_, i) => {
      const x = W * ((i + 0.5) / n + (rand() - 0.5) * 0.06);
      const y = H * (0.34 + rand() * 0.5);
      const w = (W < 600 ? 7.5 : 9) + rand() * 2.5;
      const worm = new Worm(x, y, rand() * TAU, w, 22 + Math.round(rand() * 6));
      return { worm, goal: somewhere(), food: null, eating: 0, digest: 0 };
    });
  };

  /* ---------- Логика ---------- */
  const feed = (at?: Pt) => {
    if (foods.length > 6) return;
    const x = at ? at.x : Math.max(40, Math.min(W - 40, opts.rootX() + (rand() - 0.5) * Math.min(W * 0.5, 420)));
    const y = at ? Math.max(H * 0.14, Math.min(H * 0.9, at.y)) : H * (0.34 + rand() * 0.28);
    foods.push({ x, y, size: 15 + rand() * 5, left: 1, fall: at ? 26 : y + 30, rot: rand() * TAU, tone: Math.floor(rand() * 3), taken: false });
    if (opts.still) {
      // без движения: сразу показываем результат
      foods = [];
      opts.onEvent("grow");
      return;
    }
    start();
  };

  const send = (from: Pt) => {
    let best = roots[0];
    let bestD = Infinity;
    for (const r of roots) {
      const tip = r[Math.max(2, Math.round((r.length - 1) * growthShown))];
      const d = Math.hypot(tip.x - from.x, tip.y - from.y);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    for (let i = 0; i < 9; i++) sparks.push({ from: { x: from.x + (rand() - 0.5) * 24, y: from.y + (rand() - 0.5) * 14 }, root: best, t: 0, delay: i * 0.09, last: i === 8 });
  };

  const update = (dt: number) => {
    growthShown += (growth - growthShown) * Math.min(1, dt * 1.4);

    for (const f of foods) {
      if (f.fall > 0) {
        const d = Math.min(f.fall, 150 * dt);
        f.fall -= d;
        f.rot += dt * 1.6;
        if (f.fall <= 0) {
          // к листу идёт ближайший свободный червь
          let best: Crawler | null = null;
          let bestD = Infinity;
          for (const k of crawlers) {
            if (k.food || k.digest > 0) continue;
            const d2 = Math.hypot(k.worm.head.x - f.x, k.worm.head.y - f.y);
            if (d2 < bestD) {
              bestD = d2;
              best = k;
            }
          }
          if (best) {
            best.food = f;
            f.taken = true;
            best.worm.speed = 2.6 + Math.min(3.4, bestD / 160);
          } else f.fall = 0.01;
        }
      }
    }

    for (const k of crawlers) {
      const h = k.worm.head;
      if (k.food) {
        const f = k.food;
        if (k.eating <= 0 && Math.hypot(h.x - f.x, h.y - f.y) < f.size * 0.7) {
          k.eating = 1.9;
          opts.onEvent("eat");
        }
        if (k.eating > 0) {
          k.eating -= dt;
          k.worm.rest(dt);
          f.left = Math.max(0, k.eating / 1.9);
          if (k.eating <= 0) {
            foods = foods.filter((q) => q !== f);
            k.food = null;
            k.digest = 2.4;
            k.worm.speed = 1.7;
            k.goal = { x: Math.max(30, Math.min(W - 30, f.x + (rand() < 0.5 ? -1 : 1) * 140)), y: H * (0.3 + rand() * 0.5) };
          }
        } else k.worm.crawl(f, dt, 34);
        continue;
      }
      if (k.digest > 0) {
        const before = k.digest;
        k.digest -= dt;
        // биогумус остаётся за хвостом
        if (Math.floor(before * 9) !== Math.floor(k.digest * 9)) {
          const t = k.worm.tail;
          for (let i = 0; i < 2; i++) granules.push({ x: t.x + (rand() - 0.5) * 16, y: t.y + (rand() - 0.5) * 12, r: 1.8 + rand() * 2.4, age: 0 });
        }
        if (k.digest <= 0) {
          k.worm.speed = 1;
          send(k.worm.tail);
        }
      }
      if (Math.hypot(h.x - k.goal.x, h.y - k.goal.y) < 22) k.goal = somewhere();
      k.worm.crawl(k.goal, dt, 26);
    }

    for (const g of granules) g.age += dt;
    if (granules.length > 220) granules = granules.slice(-220);

    let arrived = false;
    sparks = sparks.filter((s) => {
      if (s.delay > 0) {
        s.delay -= dt;
        return true;
      }
      s.t += dt * 0.62;
      if (s.t >= 1) {
        arrived = arrived || s.last;
        return false;
      }
      return true;
    });
    if (arrived) opts.onEvent("grow");
  };

  /* ---------- Рисование ---------- */
  const sparkPos = (s: Spark): Pt => {
    const depth = Math.max(2, Math.round((s.root.length - 1) * growthShown));
    const tip = s.root[depth];
    if (s.t < 0.4) {
      const t = s.t / 0.4;
      const e = t * t * (3 - 2 * t);
      return { x: s.from.x + (tip.x - s.from.x) * e, y: s.from.y + (tip.y - s.from.y) * e };
    }
    const u = (1 - (s.t - 0.4) / 0.6) * depth;
    const i = Math.min(depth - 1, Math.floor(u));
    const k = u - i;
    return { x: s.root[i].x + (s.root[i + 1].x - s.root[i].x) * k, y: s.root[i].y + (s.root[i + 1].y - s.root[i].y) * k };
  };

  const drawRoots = () => {
    c.lineCap = "round";
    for (let pass = 0; pass < 2; pass++) {
      for (let r = 0; r < roots.length; r++) {
        const pts = roots[r];
        const reach = Math.min(1, growthShown * (r % 2 ? 0.9 : 1.05)) * (pts.length - 1);
        const main = r === 5 ? 1.5 : 1;
        for (let i = 0; i < reach; i++) {
          const k = Math.min(1, reach - i);
          const a = pts[i];
          const b = pts[i + 1];
          const taper = (1 - i / pts.length) * 5.2 * main + 0.9;
          c.strokeStyle = pass ? "#E9D3AC" : "rgba(20,9,4,.55)";
          c.lineWidth = pass ? taper * (0.55 + growthShown * 0.45) : taper + 3;
          c.beginPath();
          c.moveTo(a.x, a.y + (pass ? 0 : 1.5));
          c.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + (pass ? 0 : 1.5));
          c.stroke();
          if (pass && i > 1 && i % 2 === r % 2 && k === 1) {
            const s = (r + i) % 2 ? 1 : -1;
            c.lineWidth = 0.9;
            c.beginPath();
            c.moveTo(b.x, b.y);
            c.quadraticCurveTo(b.x + s * 9, b.y + 3, b.x + s * 15, b.y + 12);
            c.stroke();
          }
        }
      }
    }
  };

  const drawFood = (f: Food) => {
    const s = f.size * (0.25 + 0.75 * f.left);
    const [fill, vein] = LEAF_TONES[f.tone];
    c.save();
    c.translate(f.x, f.y - f.fall);
    c.rotate(f.rot + Math.sin(f.fall * 0.06) * 0.4);
    c.fillStyle = "rgba(10,4,1,.35)";
    c.beginPath();
    c.ellipse(1, 3, s * 1.05, s * 0.6, 0, 0, TAU);
    c.fill();
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(-s, 0);
    c.bezierCurveTo(-s * 0.4, -s * 0.85, s * 0.5, -s * 0.7, s, 0);
    c.bezierCurveTo(s * 0.5, s * 0.7, -s * 0.4, s * 0.85, -s, 0);
    c.fill();
    c.strokeStyle = vein;
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-s * 1.3, 0);
    c.lineTo(s * 0.85, 0);
    for (const k of [-0.45, 0, 0.4]) {
      c.moveTo(s * k, 0);
      c.lineTo(s * (k + 0.3), -s * 0.4);
      c.moveTo(s * k, 0);
      c.lineTo(s * (k + 0.3), s * 0.4);
    }
    c.stroke();
    c.restore();
  };

  const frame = (dt: number) => {
    if (!W) return;
    if (dt) update(dt);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(back, 0, 0);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    // вокруг корней почва темнеет: чем больше биогумуса, тем плодороднее
    const x0 = opts.rootX();
    const R = Math.min(W * 0.32, 340);
    const dark = c.createRadialGradient(x0, H * 0.3, 10, x0, H * 0.3, R);
    dark.addColorStop(0, `rgba(18,8,4,${0.25 + growthShown * 0.5})`);
    dark.addColorStop(1, "rgba(18,8,4,0)");
    c.fillStyle = dark;
    c.fillRect(x0 - R, 0, R * 2, H);
    for (const g of granules) {
      const k = Math.min(1, g.age * 3);
      c.fillStyle = "#160A05";
      c.beginPath();
      c.arc(g.x, g.y, g.r * k + 0.8, 0, TAU);
      c.fill();
      c.fillStyle = "rgba(196,140,92,.75)";
      c.beginPath();
      c.arc(g.x - g.r * 0.3, g.y - g.r * 0.35, g.r * 0.34 * k, 0, TAU);
      c.fill();
    }
    drawRoots();
    for (const f of foods) if (!f.taken || f.left === 1) drawFood(f);
    for (const k of crawlers) k.worm.draw(c);
    for (const f of foods) if (f.taken && f.left < 1) drawFood(f);
    for (const s of sparks) {
      if (s.delay > 0) continue;
      const p = sparkPos(s);
      c.fillStyle = "rgba(255,212,31,.25)";
      c.beginPath();
      c.arc(p.x, p.y, 6.5, 0, TAU);
      c.fill();
      c.fillStyle = "#FFD41F";
      c.beginPath();
      c.arc(p.x, p.y, 2.6, 0, TAU);
      c.fill();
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
  const ro = new ResizeObserver(() => layout());
  const onHide = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onHide);
  tile.onload = () => {
    if (dead) return;
    if (W) {
      paintBack();
      frame(0);
    }
  };
  tile.src = opts.tile;
  layout();
  io.observe(canvas);
  ro.observe(canvas);

  return {
    feed,
    setGrowth: (g) => {
      growth = g;
      if (opts.still) {
        growthShown = g;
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
