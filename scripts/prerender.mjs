/* Пререндер: после `vite build` (клиент) и `vite build --ssr` (entry-server)
   создаёт готовый HTML для каждой страницы на каждом языке:
     /            → dist/index.html        /uz          → dist/uz.html
     /products    → dist/products.html     /uz/products → dist/uz/products.html
   Cloudflare (assets, html_handling по умолчанию) отдаёт /uz/products из
   uz/products.html без редиректа. Плюс sitemap.xml со связями hreflang.

   Скорость: стили встраиваются в HTML (первая отрисовка не ждёт отдельный
   файл), шрифты и код нужной страницы и языка получают preload/modulepreload,
   поэтому всё грузится параллельно, а не цепочкой. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const dist = path.join(root, "dist");
const ssrDir = path.join(root, "dist-ssr");

const { render, LANGS, PAGES, SITE_URL, localePath, QR_PATH } = await import(
  pathToFileURL(path.join(ssrDir, "entry-server.js")).href
);

const read = (f) => fs.readFileSync(path.join(dist, f), "utf8");
const template = read("index.html");
const qrTemplate = read("qr.html");
for (const [name, tpl] of [["index.html", template], ["qr.html", qrTemplate]])
  for (const marker of ["<!--app-head-->", "<!--app-html-->"]) if (!tpl.includes(marker)) throw new Error(`${name}: нет метки ${marker}`);

/* Манифест Vite: исходный файл → файл сборки */
const manifestFile = path.join(dist, ".vite", "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
const built = (src) => {
  const hit = manifest[src];
  if (!hit) throw new Error(`prerender: в манифесте сборки нет ${src}`);
  return hit;
};
const PAGE_SRC = {
  "/": "pages/HomePage.tsx",
  "/products": "pages/ProductPage.tsx",
  "/about": "pages/AboutPage.tsx",
  "/cooperation": "pages/CooperationPage.tsx",
  "/news": "pages/NewsPage.tsx",
  "/contacts": "pages/ContactsPage.tsx",
};
/* Файл и всё, что он импортирует статически */
const chunks = (src, seen = new Set()) => {
  const c = built(src);
  if (seen.has(c.file)) return seen;
  seen.add(c.file);
  for (const i of c.imports ?? []) chunks(i, seen);
  return seen;
};

const cssLinks = [...template.matchAll(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/g)];
if (!cssLinks.length) throw new Error("prerender: в index.html нет файла стилей");
const css = cssLinks.map((m) => read(m[1])).join("");
const fontFile = (alphabet) => {
  const hit = css.match(new RegExp(`/assets/geologica-${alphabet}-wght-normal-[\\w-]+\\.woff2`));
  if (!hit) throw new Error(`prerender: в стилях нет шрифта ${alphabet}`);
  return hit[0];
};
const FONTS = { ru: [fontFile("cyrillic"), fontFile("latin")], uz: [fontFile("latin")], en: [fontFile("latin")] };

const hints = (page, lang) => {
  const known = chunks("index.html");
  const js = [...chunks(PAGE_SRC[page]), ...chunks(`utils/translations/${lang}.ts`)].filter((f) => !known.has(f));
  return [
    ...FONTS[lang].map((f) => `<link rel="preload" as="font" type="font/woff2" href="${f}" crossorigin>`),
    ...[...new Set(js)].map((f) => `<link rel="modulepreload" crossorigin href="/${f}">`),
    `<style>${css}</style>`,
    // disabled: не скачивается. Нужен загрузчику Vite — он видит, что стили уже
    // на странице, и не запрашивает файл повторно
    ...cssLinks.map((m) => `<link rel="stylesheet" href="/${m[1]}" disabled>`),
  ].join("\n    ");
};
const site = cssLinks.reduce((doc, m) => doc.replace(m[0], ""), template);

const outFile = (url) => (url === "/" ? "index.html" : url.slice(1) + ".html");

let count = 0;
for (const lang of LANGS) {
  for (const page of PAGES) {
    const url = localePath(page, lang);
    const { html, head } = await render(url);
    // функции вместо строк: в HTML и CSS встречается «$», у replace он особый
    const doc = site
      .replace('<html lang="ru">', `<html lang="${lang}">`)
      .replace("<!--app-head-->", () => `${head}\n    ${hints(page, lang)}`)
      .replace("<!--app-html-->", () => html);
    const file = path.join(dist, outFile(url));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, doc);
    count++;
  }
}

/* Скрытая QR-страница: своя сборка (qr.html), не в sitemap и с noindex */
{
  const { html, head } = await render(QR_PATH);
  const doc = qrTemplate.replace("<!--app-head-->", () => head).replace("<!--app-html-->", () => html);
  const file = path.join(dist, outFile(QR_PATH));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, doc);
  fs.rmSync(path.join(dist, "qr.html"));
  count++;
}
fs.rmSync(path.dirname(manifestFile), { recursive: true, force: true });

const today = new Date().toISOString().slice(0, 10);
const PRIORITY = { "/": "1.0", "/products": "0.9", "/about": "0.8", "/cooperation": "0.8", "/contacts": "0.8", "/news": "0.7" };
const urls = [];
for (const page of PAGES) {
  const alts = LANGS.map((l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE_URL}${localePath(page, l)}" />`)
    .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${localePath(page, "ru")}" />`)
    .join("\n");
  for (const lang of LANGS) {
    urls.push(`  <url>
    <loc>${SITE_URL}${localePath(page, lang)}</loc>
${alts}
    <lastmod>${today}</lastmod>
    <priority>${PRIORITY[page]}</priority>
  </url>`);
  }
}
fs.writeFileSync(
  path.join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`
);

/* CSP: sha256 встроенного скрипта темы (index.html) — в dist/_headers */
const headersFile = path.join(dist, "_headers");
const inlineOf = (tpl) => [...tpl.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
const inline = inlineOf(template);
if (inline.length !== 1) throw new Error(`prerender: ожидался 1 встроенный <script> в index.html, найдено ${inline.length} — обновите CSP в public/_headers`);
if (inlineOf(qrTemplate).join() !== inline.join()) throw new Error("prerender: встроенный <script> в qr.html и index.html должен совпадать — в CSP один хеш");
const themeHash = "sha256-" + createHash("sha256").update(inline[0]).digest("base64");
const headers = fs.readFileSync(headersFile, "utf8");
if (!headers.includes("__THEME_SCRIPT_HASH__")) throw new Error("prerender: в _headers нет __THEME_SCRIPT_HASH__");
fs.writeFileSync(headersFile, headers.replace("__THEME_SCRIPT_HASH__", themeHash));

fs.rmSync(ssrDir, { recursive: true, force: true });
console.log(`Prerendered ${count} pages, sitemap with ${urls.length} URLs.`);
