/* Пререндер: отрисовка страницы в HTML при сборке (см. scripts/prerender.mjs).
   renderToString не ждёт lazy-страницы под Suspense: первый проход запускает
   их загрузку (в HTML — пустая заглушка), следующий, после загрузки модулей,
   отдаёт полный текст. Потоковый renderToPipeableStream не используем: на
   стыках кусков он портил кириллицу (\0 в тексте). */
import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { QrPage } from "./pages/QrPage";
import { ru } from "./utils/translations/ru";
import { uz } from "./utils/translations/uz";
import { en } from "./utils/translations/en";
import { langFromPath, stripLang } from "./utils/routing";
import { headTags, pageHead, qrHeadTags } from "./utils/seo";
import { QR_CONTENT, QR_PATH } from "./utils/qr/content";
import type { TranslationKeys } from "./utils/translations";

export { LANGS, PAGES, SITE_URL, localePath } from "./utils/routing";
export { QR_PATH } from "./utils/qr/content";

// uz/en по структуре совпадают с ru (тип словаря выводится из ru.ts)
const DICTS = { ru, uz, en } as unknown as Record<"ru" | "uz" | "en", TranslationKeys>;
const FALLBACK = "data-page-loading";
// React помечает так Suspense-границу, которую renderToString не дождался
const PENDING = "<!--$!-->";
const notReady = (html: string) => html.includes(FALLBACK) || html.includes(PENDING);

export async function render(url: string): Promise<{ html: string; head: string; lang: string }> {
  if (url === QR_PATH) {
    const html = renderToString(
      <React.StrictMode>
        <ErrorBoundary>
          <QrPage />
        </ErrorBoundary>
      </React.StrictMode>
    );
    return { html, head: qrHeadTags(url, QR_CONTENT.ru.title, QR_CONTENT.ru.description), lang: "ru" };
  }

  const lang = langFromPath(url);
  const t = DICTS[lang];
  const once = () =>
    renderToString(
      <React.StrictMode>
        <StaticRouter location={url}>
          <App initialDicts={{ [lang]: t }} />
        </StaticRouter>
      </React.StrictMode>
    );
  let html = once();
  for (let i = 0; i < 10 && notReady(html); i++) {
    await new Promise((r) => setTimeout(r, 20));
    html = once();
  }
  if (notReady(html)) throw new Error(`prerender ${url}: страница не загрузилась`);
  return { html, head: headTags(pageHead(stripLang(url), lang, t)), lang };
}
