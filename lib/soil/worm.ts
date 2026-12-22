/* Красный калифорнийский (навозный) червь Eisenia fetida на canvas.
   Тело — цепочка точек: голова ползёт к цели, остальные тянутся следом.
   Отличительные черты вида: поперечные полосы и светлый поясок ближе к голове. */

export interface Pt {
  x: number;
  y: number;
}

/** Повторяемый генератор случайных чисел: картинка одинакова при каждом запуске. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TAU = Math.PI * 2;

export class Worm {
  pts: Pt[];
  angle: number;
  phase: number;
  speed: number;

  constructor(
    x: number,
    y: number,
    angle: number,
    readonly width: number,
    readonly segments = 24
  ) {
    this.angle = angle;
    this.phase = x * 0.13 + y * 0.07;
    this.speed = 1;
    const gap = this.gap;
    this.pts = Array.from({ length: segments }, (_, i) => ({
      x: x - Math.cos(angle) * gap * i,
      y: y - Math.sin(angle) * gap * i + Math.sin(i * 0.45) * 3,
    }));
  }

  get gap() {
    return this.width * 0.52;
  }
  get head() {
    return this.pts[0];
  }
  get tail() {
    return this.pts[this.pts.length - 1];
  }

  /** Шаг: повернуть голову к цели и продвинуться; червь движется толчками. */
  crawl(target: Pt, dt: number, pace: number) {
    const h = this.head;
    const want = Math.atan2(target.y - h.y, target.x - h.x);
    let turn = want - this.angle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    this.angle += Math.max(-1.9 * dt, Math.min(1.9 * dt, turn));
    this.phase += dt * 5.2 * this.speed;
    const push = 0.55 + 0.45 * Math.sin(this.phase);
    const step = pace * this.speed * push * dt;
    const wiggle = this.angle + Math.sin(this.phase * 0.5) * 0.28;
    h.x += Math.cos(wiggle) * step;
    h.y += Math.sin(wiggle) * step;
    this.follow();
  }

  /** Стоит на месте (ест): тело чуть пульсирует. */
  rest(dt: number) {
    this.phase += dt * 4;
  }

  private follow() {
    const gap = this.gap;
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1];
      const b = this.pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      b.x = a.x + (dx / d) * gap;
      b.y = a.y + (dy / d) * gap;
    }
  }

  private radius(i: number) {
    const n = this.pts.length - 1;
    const t = i / n;
    const taper = Math.min(1, 0.42 + t * 3.6) * (t > 0.72 ? 1 - (t - 0.72) * 1.9 : 1);
    const band = t > 0.2 && t < 0.34 ? 1.14 : 1;
    const squeeze = 1 + 0.1 * Math.sin(i * 0.75 - this.phase);
    return (this.width / 2) * taper * band * squeeze;
  }

  draw(c: CanvasRenderingContext2D) {
    const p = this.pts;
    const n = p.length;
    c.lineCap = "round";
    c.lineJoin = "round";

    // ход в почве под телом
    c.strokeStyle = "rgba(12,5,2,.42)";
    c.lineWidth = this.width * 1.75;
    this.path(c, 0, 1.5);
    c.stroke();

    // тело: сегмент за сегментом, толщина плавно меняется
    for (let i = n - 2; i >= 0; i--) {
      const t = i / (n - 1);
      const band = t > 0.2 && t < 0.34;
      c.strokeStyle = band ? "#E08A6E" : i % 2 ? "#B4473B" : "#C9594A";
      c.lineWidth = this.radius(i) * 2;
      c.beginPath();
      c.moveTo(p[i].x, p[i].y);
      c.lineTo(p[i + 1].x, p[i + 1].y);
      c.stroke();
    }

    // поперечные полосы
    c.strokeStyle = "rgba(92,22,18,.5)";
    c.lineWidth = Math.max(0.8, this.width * 0.09);
    c.beginPath();
    for (let i = 1; i < n - 1; i++) {
      const a = p[i - 1];
      const b = p[i + 1];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / d;
      const ny = (b.x - a.x) / d;
      const r = this.radius(i) * 0.86;
      c.moveTo(p[i].x + nx * r, p[i].y + ny * r);
      c.lineTo(p[i].x - nx * r, p[i].y - ny * r);
    }
    c.stroke();

    // влажный блик сверху
    c.strokeStyle = "rgba(255,214,196,.5)";
    c.lineWidth = this.width * 0.17;
    this.path(c, 1, -this.width * 0.2, n - 4);
    c.stroke();
  }

  private path(c: CanvasRenderingContext2D, from: number, dy: number, to = this.pts.length) {
    const p = this.pts;
    c.beginPath();
    c.moveTo(p[from].x, p[from].y + dy);
    for (let i = from + 1; i < to - 1; i++) {
      c.quadraticCurveTo(p[i].x, p[i].y + dy, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2 + dy);
    }
  }
}
