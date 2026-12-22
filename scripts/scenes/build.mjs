/* Из кадров Blender собирает картинки и ролики для сайта:
     node scripts/scenes/build.mjs <папка с кадрами> [что собрать…]
   Кадры готовят файлы *.py рядом (см. README.md в этой папке).
   Результат: public/images/scenes, public/video/scenes, utils/scenes.json. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import sharp from "sharp";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const [raw, ...only] = process.argv.slice(2);
const IMG = path.join(root, "public/images/scenes");
const VID = path.join(root, "public/video/scenes");
const META = path.join(root, "utils/scenes.json");
for (const d of [IMG, VID]) fs.mkdirSync(d, { recursive: true });
const read = () => (fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, "utf8")) : {});
const meta = {}; // что узнали в этом запуске
const note = (name, info) => (meta[name] = { ...meta[name], ...info });
const src = (...p) => path.join(raw, ...p);
const BG = [31, 17, 10]; // --soil-3: чёрный фон съёмки становится цветом блока

/** Один кадр → avif + webp в нескольких ширинах */
async function still(name, input, widths, { q = 48, crop, ...info } = {}) {
  let img = sharp(await sharp(input).png().toBuffer());
  let { width, height } = await img.metadata();
  if (crop) {
    img = sharp(await img.extract(crop).png().toBuffer());
    ({ width, height } = crop);
  }
  const ws = widths.filter((w) => w <= width);
  if (!ws.length) ws.push(width);
  await Promise.all(
    ws.flatMap((w) => [
      img.clone().resize({ width: w }).avif({ quality: q, alphaQuality: 70, effort: 6 }).toFile(path.join(IMG, `${name}-${w}.avif`)),
      img.clone().resize({ width: w }).webp({ quality: q + 22, alphaQuality: 80, effort: 5 }).toFile(path.join(IMG, `${name}-${w}.webp`)),
    ])
  );
  note(name, { w: ws, size: [ws[ws.length - 1], Math.round((ws[ws.length - 1] * height) / width)], ...info });
}

/** Кадры RGB → ролик. AV1 — основной, H.264 — для браузеров без него */
function encoder(name, w, h, fps, { av1 = 43, x264 = 26 } = {}) {
  const color = "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p";
  const tags = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-an"];
  const ff = spawn("ffmpeg", [
    "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${w}x${h}`, "-r", String(fps), "-i", "-",
    "-vf", color, "-c:v", "libsvtav1", "-preset", "5", "-crf", String(av1), "-g", "240", ...tags, path.join(VID, `${name}.webm`),
    "-vf", color, "-c:v", "libx264", "-preset", "medium", "-crf", String(x264), "-profile:v", "high", "-movflags", "+faststart", ...tags, path.join(VID, `${name}.mp4`),
  ], { stdio: ["pipe", "inherit", "inherit"], env: { ...process.env, SVT_LOG: "1" } });
  const done = new Promise((ok, no) => ff.on("close", (c) => (c ? no(new Error(`ffmpeg ${name}: ${c}`)) : ok())));
  return { write: (b) => new Promise((ok) => (ff.stdin.write(b) ? ok() : ff.stdin.once("drain", ok))), end: () => (ff.stdin.end(), done) };
}

const rgb = (input) => sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const frames = (dir) => fs.readdirSync(src(dir)).filter((f) => /^\d+\.png$/.test(f)).sort().map((f) => src(dir, f));

/** Черви ползут медленно, поэтому снято 6 кадров в секунду, а промежуточные
    до 24 достраивает ffmpeg по движению. Кадры ролика замкнуты в кольцо. */
function smooth(dir) {
  const list = frames(dir);
  const n = list.length;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "scene-"));
  const PAD = 3;
  for (let i = -PAD; i < n + PAD; i++) fs.symlinkSync(path.resolve(list[(i + n) % n]), path.join(tmp, `i${String(i + PAD).padStart(4, "0")}.png`));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "6", "-i", path.join(tmp, "i%04d.png"), "-vf", "format=yuv444p,minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,format=rgb24", path.join(tmp, "o%04d.png")]);
  return { files: Array.from({ length: 4 * n }, (_, k) => path.join(tmp, `o${String(4 * PAD + k + 1).padStart(4, "0")}.png`)), done: () => fs.rmSync(tmp, { recursive: true }) };
}

/** Где кадр отличается от пустой земли — там червь и его тень (мягкая маска) */
async function difference(a, b, w, h, lo = 10, blur = 1.6) {
  const m = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) {
    const d = Math.abs(a[i * 3] - b[i * 3]) + Math.abs(a[i * 3 + 1] - b[i * 3 + 1]) + Math.abs(a[i * 3 + 2] - b[i * 3 + 2]);
    m[i] = Math.max(0, Math.min(255, (d - lo) * 14));
  }
  return sharp(m, { raw: { width: w, height: h, channels: 1 } }).median(5).blur(blur * 2).linear(3, 0).blur(blur).toColourspace("b-w").raw().toBuffer();
}
function paste(dst, W, box, f, mask) {
  const [x0, y0, w, h] = box;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x, k = mask[i] / 255;
      if (!k) continue;
      const j = ((y + y0) * W + x + x0) * 3;
      for (let c = 0; c < 3; c++) dst[j + c] = dst[j + c] * (1 - k) + f[i * 3 + c] * k;
    }
}

/* ---------- Первый экран ---------- */
const HERO = { W: 36, H: 19, ground: 13 / 19, hidden: [80, 52, 104] };
/* Телефон видит часть той же сцены: томат, мешок, канистра */
const PHONE = { x: 2.6, w: 15.6, top: 1.2 };
const phoneCrop = (w, h, W = HERO.W, H = HERO.H) => {
  const u = w / W;
  const left = Math.round((W / 2 + PHONE.x) * u);
  return { left: Math.min(left, w - Math.round(PHONE.w * u)), top: Math.round(PHONE.top * u), width: Math.round(PHONE.w * u), height: h - Math.round(PHONE.top * u) };
};
async function hero() {
  const plate = await sharp(src("hero_plate.png")).raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = plate.info;
  // черви первого кадра — поверх чистовой земли
  const full = Buffer.from(plate.data);
  for (let i = 0; i < 3; i++) {
    const a = await rgb(src(`hero${i}/0000.png`));
    const b = await rgb(src(`hero${i}/${String(HERO.hidden[i]).padStart(4, "0")}.png`));
    const m = await difference(a.data, b.data, a.info.width, a.info.height);
    const f = await rgb(src(`hw${i}/0000.png`));
    const [, , x0, y0] = fs.readFileSync(src(`hw${i}/box.txt`), "utf8").split(" ").map(Number);
    const mask = await sharp(m, { raw: { width: a.info.width, height: a.info.height, channels: 1 } }).resize(f.info.width, f.info.height, { fit: "fill" }).toColourspace("b-w").raw().toBuffer();
    for (let y = 0; y < f.info.height; y++)
      for (let x = 0; x < f.info.width; x++) {
        const q = y * f.info.width + x, k = mask[q] / 255, j = ((y + y0) * W + x + x0) * 4;
        if (k) for (let c = 0; c < 3; c++) full[j + c] = full[j + c] * (1 - k) + f.data[q * 3 + c] * k;
      }
  }
  const png = await sharp(full, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  const ground = HERO.ground;
  const pc = phoneCrop(W, H);
  const pGround = (ground * H - pc.top) / pc.height;
  await still("hero", png, [1200, 1600, 2400], { q: 46, ground });
  await still("hero-m", png, [640, 800, 1000], { q: 44, crop: pc, ground: pGround });

  // то же без упаковки: из неё берутся качающиеся на ветру листья, и маска упаковки
  const no = await sharp(src("hero_nobag.png")).ensureAlpha().raw().toBuffer();
  const gy = Math.round(ground * H);
  const mask = Buffer.alloc(W * H);
  for (let i = 0; i < W * gy; i++) {
    const j = i * 4;
    const d = Math.abs(plate.data[j] - no[j]) + Math.abs(plate.data[j + 1] - no[j + 1]) + Math.abs(plate.data[j + 2] - no[j + 2]) + Math.abs(plate.data[j + 3] - no[j + 3]);
    mask[i] = d > 36 ? 255 : 0;
  }
  const clean = await sharp(mask, { raw: { width: W, height: H, channels: 1 } }).median(9).median(7).blur(1.2).toColourspace("b-w").raw().toBuffer();
  const maskPng = await sharp(clean, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer();
  const wind = await sharp(no, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
  const top = { left: 0, top: 0, width: W, height: gy + 40 };
  await still("hero-wind", wind, [1200, 1600, 2400], { q: 44, crop: top });
  await still("hero-wind-m", wind, [640, 800, 1000], { q: 42, crop: { ...pc, height: gy + 40 - pc.top } });
  await sharp(maskPng).extract(top).resize({ width: 1200 }).webp({ quality: 60 }).toFile(path.join(IMG, "hero-mask.webp"));
  await sharp(maskPng).extract({ ...pc, height: gy + 40 - pc.top }).resize({ width: 640 }).webp({ quality: 60 }).toFile(path.join(IMG, "hero-mask-m.webp"));
  for (const n of ["hero-wind", "hero-wind-m"]) delete meta[n];
  note("hero", { wind: top.height / H });
  note("hero-m", { wind: (gy + 40 - pc.top) / pc.height });
}

async function heroSoil() {
  const W = 1600, H = 844, y0 = Math.round(H * (HERO.ground + 1.3 / HERO.H)) & ~1, h = (H - y0) & ~1;
  const plate = await sharp(src("hero_plate.png")).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const [, , bx, by] = fs.readFileSync(src(`hero${i}/box.txt`), "utf8").split(" ").map(Number);
    parts.push({ i, bx, by, ref: await rgb(src(`hero${i}/${String(HERO.hidden[i]).padStart(4, "0")}.png`)), ...smooth(`hero${i}`) });
  }
  const n = parts[0].files.length;
  const fps = 24;
  const pc = phoneCrop(W, H);
  const pw = pc.width & ~1;
  const wide = encoder("hero-soil", W, h, fps, { av1: 46, x264: 28 });
  const tall = encoder("hero-soil-m", pw, h, fps, { av1: 46, x264: 28 });
  for (let k = 0; k < n; k++) {
    const f = Buffer.from(plate);
    for (const p of parts) {
      const a = await rgb(p.files[k]);
      const { width, height } = a.info;
      paste(f, W, [p.bx, p.by, width, height], a.data, await difference(a.data, p.ref.data, width, height));
    }
    const img = sharp(f, { raw: { width: W, height: H, channels: 3 } });
    const [a, b] = await Promise.all([
      img.clone().extract({ left: 0, top: y0, width: W, height: h }).raw().toBuffer(),
      img.clone().extract({ left: pc.left, top: y0, width: pw, height: h }).raw().toBuffer(),
    ]);
    await Promise.all([wide.write(a), tall.write(b)]);
  }
  await Promise.all([wide.end(), tall.end()]);
  for (const p of parts) p.done();
  note("hero", { soil: y0 / H });
  note("hero-m", { soil: (y0 - pc.top) / pc.height });
}

/* ---------- Путь листа ---------- */
async function clip(name) {
  const [W, H, bx, by] = fs.readFileSync(src(`${name}/box.txt`), "utf8").split(" ").map(Number);
  const plate = (await rgb(src(`${name}/plate.png`))).data;
  const { files, done } = name === "worms" ? smooth(name) : { files: frames(name), done: () => {} };
  const fps = 24;
  const wide = encoder(name, W, H, fps);
  const side = H, left = Math.round(W * 0.675 - side / 2);
  const tall = encoder(`${name}-m`, side & ~1, side & ~1, fps, { av1: 45, x264: 27 });
  const lift = new Uint8Array(768);
  for (let c = 0; c < 3; c++) for (let v = 0; v < 256; v++) lift[c * 256 + v] = Math.round(BG[c] + (v * (255 - BG[c])) / 255);
  let last;
  for (const [k, file] of files.entries()) {
    const f = Buffer.from(plate);
    const a = await rgb(file);
    const { width, height } = a.info;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      // край вставки растушёван
      const e = Math.min(1, Math.min(x + 1, y + (by ? 1 : 99), width - x, height - y + (by + height >= H ? 99 : 0)) / 14);
      const i = (y * width + x) * 3, j = ((y + by) * W + x + bx) * 3;
      for (let c = 0; c < 3; c++) f[j + c] = f[j + c] * (1 - e) + a.data[i + c] * e;
    }
    for (let i = 0; i < f.length; i++) f[i] = lift[(i % 3) * 256 + f[i]];
    const img = sharp(f, { raw: { width: W, height: H, channels: 3 } });
    if (k === 0 || k === files.length - 1) last = await img.clone().png().toBuffer();
    if (k === 0 && (name === "worms" || name === "sieve")) await stills(last);
    await Promise.all([wide.write(f), tall.write(await img.extract({ left, top: 0, width: side & ~1, height: side & ~1 }).raw().toBuffer())]);
  }
  if (name === "leaves" || name === "bag") await stills(last);
  await Promise.all([wide.end(), tall.end()]);
  done();
  async function stills(png) {
    await still(`step-${name}`, png, [1280], { q: 48 });
    await still(`step-${name}-m`, png, [720], { q: 46, crop: { left, top: 0, width: side, height: side } });
  }
}

const jobs = {
  hero, soil: heroSoil,
  leaves: () => clip("leaves"), worms: () => clip("worms"), sieve: () => clip("sieve"), bag: () => clip("bag"),
  good: () => still("good", src("x_good.png"), [900, 1300, 1800], { q: 46, ground: 9.8 / 16.8 }),
  bad: () => still("bad", src("x_bad.png"), [900, 1300, 1800], { q: 44 }),
  turf: () => still("turf", src("x_turf.png"), [1200, 1600, 2400], { q: 46, ground: 2.1 / 4.4 }),
  edge: () => still("edge", src("x_edge.png"), [1200, 1600, 2400], { q: 42 }),
  ...Object.fromEntries([1, 2, 4].map((g) => [`g${g}`, () => still(`grow-${g}`, src(`x_g${g}.png`), [280, 560], { q: 50, ground: 13.2 / 14 })])),
};
for (const [n, run] of Object.entries(jobs)) {
  if (only.length ? !only.includes(n) : false) continue;
  const t = Date.now();
  await run();
  console.log(`${n}: ${((Date.now() - t) / 1000).toFixed(1)} с`);
}
// сцены можно собирать параллельно: дописываем своё к тому, что уже в файле
const all = read();
for (const [name, info] of Object.entries(meta)) all[name] = { ...all[name], ...info };
fs.writeFileSync(META, JSON.stringify(all, null, 1) + "\n");
