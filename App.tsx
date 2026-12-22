import { Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { LanguageProvider } from "./contexts/LanguageContext";
import { OrderProvider } from "./contexts/OrderContext";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { ScrollToTop } from "./components/ScrollToTop";
import { SITE_PAGES } from "./components/site/pages";
import { SiteHeader } from "./components/site/SiteHeader";
import { SiteFooter } from "./components/site/SiteFooter";
import { ActionBar } from "./components/site/ActionBar";
import type { Language } from "./utils/i18n";
import type { TranslationKeys } from "./utils/translations";

/* Языковые префиксы адресов: "" — русский, /uz, /en */
const PREFIXES = ["", "/uz", "/en"];

interface AppProps {
  /** Словари, загруженные до первого рендера (пререндер / гидратация) */
  initialDicts?: Partial<Record<Language, TranslationKeys>>;
}

/* Router задаётся снаружи: BrowserRouter в браузере (main.tsx),
   StaticRouter при пререндере (entry-server.tsx). Страница по QR-коду с
   визитки сюда не входит: у неё своя сборка (qr.html, qr-main.tsx). */
export default function App({ initialDicts }: AppProps) {
  return (
    <ErrorBoundary>
      <LanguageProvider initialDicts={initialDicts}>
        <ScrollToTop />
        <OrderProvider>
          <SiteHeader />
          <main id="main" tabIndex={-1}>
            <Suspense fallback={<div className="page-loading" data-page-loading="" />}>
              <Routes>
                {PREFIXES.flatMap((pre) =>
                  SITE_PAGES.map(({ path, Page }) => (
                    <Route key={pre + path} path={path === "/" ? pre || "/" : pre + path} element={<Page />} />
                  ))
                )}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </main>
          <SiteFooter />
          <ActionBar />
        </OrderProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
