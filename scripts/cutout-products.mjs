/* Фото товаров без фона (public/images/cutouts/) и бесшовная текстура биогумуса.
   Исходники — public/images/originals/. Запускать вручную, когда меняются фото:
     npm run cutouts
   Как работает: фон на студийных снимках ровный бежевый, поэтому «заливаем» его
   от краёв кадра, пока соседние пиксели похожи, и всё непохожее считаем товаром. */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const src = path.join(root, "public/images/originals");
const out = path.join(root, "public/images/cutouts");
fs.mkdirSync(out, { recursive: true });

const H = 1000; // высота, на которой ищем контур
const HEIGHTS = [240, 480, 760];

/* step — насколько могут отличаться соседние пиксели фона;
   chroma — минимальная «бежевость» (у белых мешков блик фона почти белый);
   cropX — всё правее этой доли кадра отбрасываем (горка биогумуса у канистры) */
const ITEMS = {
  "Eco_1": { step: 16, chroma: -3 },
  "Eco_1.5": { step: 16, chroma: -3 },
  "Eco_2": { step: 16, chroma: -3 },
  "Eco_2.5": { step: 16, chroma: -3 },
  "Eco_3": {},
  "Eco_7": {},
  "Eco_10": {},
  "Eco_20": {},
  "Nano_1": { step: 20, chroma: 4, open: 4 },
  "Nano_10": { cropX: 0.665, open: 4 },
};

const gray = (buf, w, h) => sharp(buf, { raw: { width: w, height: h, channels: 1 } });
const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

async function cutout(name, { step = 13, chroma = 8, cropX = 1, open = 3 }) {
  const { data, info } = await sharp(path.join(src, `${name}.png`))
    .flatten({ background: "#e8d3b0" })
    .resize({ height: H })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  const px = await sharp(data, { raw: { width: w, height: h, channels: 3 } }).blur(1.2).raw().toBuffer();

  const looksLikeBackdrop = (i) => {
    const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2];
    const c = r - b;
    return r >= g - 3 && g >= b - 3 && c > chroma && c < 105 && r - g < 62 && r * 0.3 + g * 0.59 + b * 0.11 > 62;
  };
  const diff = (i, j) =>
    Math.abs(px[i * 3] - px[j * 3]) + Math.abs(px[i * 3 + 1] - px[j * 3 + 1]) + Math.abs(px[i * 3 + 2] - px[j * 3 + 2]);

  const queue = new Int32Array(n);
  const eachNeighbour = (i, fn) => {
    const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of NEIGHBOURS) {
      const X = x + dx, Y = y + dy;
      if (X >= 0 && Y >= 0 && X < w && Y < h) fn(Y * w + X);
    }
  };

  // 1. заливка фона от краёв
  const bg = new Uint8Array(n);
  let head = 0, tail = 0;
  const push = (i) => { if (!bg[i]) { bg[i] = 1; queue[tail++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (head < tail) {
    const i = queue[head++];
    eachNeighbour(i, (j) => { if (!bg[j] && looksLikeBackdrop(j) && diff(i, j) < step) push(j); });
  }
  const full = Buffer.alloc(n);
  for (let i = 0; i < n; i++) full[i] = bg[i] || i % w > w * cropX ? 0 : 255;

  // 2. убираем тонкие нитки теней, оставляем самый большой кусок — сам товар
  const eroded = await gray(full, w, h).blur(open).toColourspace("b-w").raw().toBuffer();
  const mask = Buffer.alloc(n);
  for (let i = 0; i < n; i++) mask[i] = eroded[i] > 250 ? 255 : 0;
  const label = new Int32Array(n);
  let best = 0, bestSize = 0, count = 0;
  for (let s = 0; s < n; s++) {
    if (!mask[s] || label[s]) continue;
    label[s] = ++count;
    head = 0; tail = 0; queue[tail++] = s;
    while (head < tail) eachNeighbour(queue[head++], (j) => { if (mask[j] && !label[j]) { label[j] = count; queue[tail++] = j; } });
    if (tail > bestSize) { bestSize = tail; best = count; }
  }
  for (let i = 0; i < n; i++) if (label[i] !== best) mask[i] = 0;
  const grown = await gray(mask, w, h).blur(open + 1).toColourspace("b-w").raw().toBuffer();
  for (let i = 0; i < n; i++) mask[i] = grown[i] > 2 && full[i] ? 255 : 0;

  // 3. мягкий край и экспорт
  const soft = await gray(mask, w, h).blur(1.6).linear(2.6, -190).toColourspace("b-w").raw().toBuffer();
  const cut = await sharp(data, { raw: { width: w, height: h, channels: 3 } })
    .joinChannel(soft, { raw: { width: w, height: h, channels: 1 } })
    .png()
    .toBuffer();
  const trimmed = await sharp(cut).trim({ threshold: 4 }).png().toBuffer({ resolveWithObject: true });
  for (const height of HEIGHTS) {
    const img = sharp(trimmed.data).resize({ height });
    await img.clone().avif({ quality: 52, effort: 6 }).toFile(path.join(out, `${name}-${height}.avif`));
    await img.clone().webp({ quality: 78, alphaQuality: 85, effort: 6 }).toFile(path.join(out, `${name}-${height}.webp`));
  }
  return [name, +(trimmed.info.width / trimmed.info.height).toFixed(4)];
}

/* Крупный план биогумуса с фото Products.png → плитка без швов:
   выравниваем освещение и плавно накладываем противоположные края. */
async function humusTile(size = 384, blend = 90) {
  const S = size + blend;
  const crop = sharp(path.join(src, "Products.png")).removeAlpha().extract({ left: 306, top: 1160, width: 400, height: 400 }).resize(S, S);
  const a = await crop.clone().raw().toBuffer();
  const low = await crop.clone().blur(60).raw().toBuffer();
  const px = (x, y, c) => {
    const i = (y * S + x) * 3 + c;
    return a[i] - low[i] + [58, 34, 22][c];
  };
  const o = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const tx = x < blend ? x / blend : 1, ty = y < blend ? y / blend : 1;
      for (let c = 0; c < 3; c++) {
        const v =
          px(x, y, c) * tx * ty +
          (tx < 1 ? px(x + size, y, c) * (1 - tx) * ty : 0) +
          (ty < 1 ? px(x, y + size, c) * tx * (1 - ty) : 0) +
          (tx < 1 && ty < 1 ? px(x + size, y + size, c) * (1 - tx) * (1 - ty) : 0);
        o[(y * size + x) * 3 + c] = Math.max(0, Math.min(255, v));
      }
    }
  await sharp(o, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 50, effort: 6 }).toFile(path.join(out, "humus-tile.webp"));
}

const [ratios] = await Promise.all([Promise.all(Object.entries(ITEMS).map(([n, o]) => cutout(n, o))), humusTile()]);
fs.writeFileSync(
  path.join(root, "utils/cutouts.json"),
  JSON.stringify({ heights: HEIGHTS, ratio: Object.fromEntries(ratios) }, null, 1) + "\n"
);
console.log(`Готово: ${ratios.length} товаров, ${HEIGHTS.length} размера, плитка биогумуса.`);
