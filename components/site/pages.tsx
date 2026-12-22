/* Страницы сайта: каждая — отдельный файл сборки, грузится по требованию.
   Если код страницы уже загружен (первый вход, наведение на ссылку), она
   рисуется сразу, без заглушки — это нужно и гидратации, и View Transitions. */
import { lazy, useState, type ComponentType } from "react";
import { stripLang } from "../../utils/routing";

type Page = ComponentType;

const LOADERS: Record<string, () => Promise<Page>> = {
  "/": () => import("../../pages/HomePage").then((m) => m.HomePage),
  "/products": () => import("../../pages/ProductPage").then((m) => m.ProductPage),
  "/about": () => import("../../pages/AboutPage").then((m) => m.AboutPage),
  "/cooperation": () => import("../../pages/CooperationPage").then((m) => m.CooperationPage),
  "/news": () => import("../../pages/NewsPage").then((m) => m.NewsPage),
  "/contacts": () => import("../../pages/ContactsPage").then((m) => m.ContactsPage),
};

const ready: Record<string, Page> = {};

export function preloadPage(pathname: string): Promise<void> {
  const key = stripLang(pathname).replace(/\/+$/, "") || "/";
  const load = LOADERS[key];
  if (!load || ready[key]) return Promise.resolve();
  return load().then((C) => {
    ready[key] = C;
  });
}

function makePage(key: string): Page {
  const Lazy = lazy(() => preloadPage(key).then(() => ({ default: ready[key] })));
  return function PageSlot() {
    const [View] = useState<Page>(() => ready[key] ?? Lazy);
    return <View />;
  };
}

export const SITE_PAGES = Object.keys(LOADERS).map((path) => ({ path, Page: makePage(path) }));
