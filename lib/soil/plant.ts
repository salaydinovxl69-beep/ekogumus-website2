/* Контуры растений: зубчатый листочек томата и линия стебля.
   Считаются один раз при загрузке модуля, в HTML попадает готовая строка. */

const f = (n: number) => n.toFixed(1);

/** Листочек от точки (0,0) вправо: len — длина, wid — полуширина, зубцы по краю. */
export function leaflet(len: number, wid: number, teeth = 4) {
  const side = (s: 1 | -1) => {
    const out: [number, number][] = [];
    for (let i = 1; i <= teeth; i++) {
      const t = i / (teeth + 1);
      const half = Math.sin(Math.PI * Math.pow(t, 0.72)) * wid;
      out.push([len * t, s * half]); // вершина зубца
      out.push([len * (t + 0.045), s * half * 0.74]); // впадина
    }
    return out;
  };
  const up = side(-1);
  const down = side(1).reverse();
  let d = "M0 0";
  let prev: [number, number] = [0, 0];
  for (const p of up) {
    d += `Q${f((prev[0] + p[0]) / 2)} ${f(p[1] * 1.12)} ${f(p[0])} ${f(p[1])}`;
    prev = p;
  }
  d += `Q${f(len * 0.93)} ${f(prev[1] * 0.4)} ${f(len)} 0`;
  prev = [len, 0];
  for (const p of down) {
    d += `Q${f((prev[0] + p[0]) / 2)} ${f(p[1] * 1.12)} ${f(p[0])} ${f(p[1])}`;
    prev = p;
  }
  return d + "Q" + `${f(prev[0] / 2)} ${f(prev[1])} 0 0Z`;
}
