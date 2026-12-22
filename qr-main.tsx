/* Вход скрытой QR-страницы (/p/...). Старые стили «Земля и Зерно» и их шрифты
   живут только здесь: на основном сайте их больше нет, а страница, ссылка на
   которую напечатана на визитках, выглядит ровно как раньше. */
import React from "react";
import ReactDOM from "react-dom/client";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { QrPage } from "./pages/QrPage";
import "./styles/globals.css";
import "./styles/earthy.css";
import "./styles/earthy-pages.css";
import "./styles/earthy-dark.css";
import "./styles/qr.css";
import "./styles/qr-art.css";
import "@fontsource/spectral/500.css";
import "@fontsource/spectral/600.css";
import "@fontsource/spectral/700.css";
import "@fontsource/spectral/500-italic.css";
import "@fontsource/spectral/600-italic.css";
import "@fontsource-variable/manrope";
import "@fontsource-variable/jetbrains-mono";

const rootEl = document.getElementById("root")!;
const app = (
  <React.StrictMode>
    <ErrorBoundary>
      <QrPage />
    </ErrorBoundary>
  </React.StrictMode>
);
if (rootEl.firstElementChild) ReactDOM.hydrateRoot(rootEl, app);
else ReactDOM.createRoot(rootEl).render(app);
