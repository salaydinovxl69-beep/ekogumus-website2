import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { loadTranslation } from "./contexts/LanguageContext";
import { langFromPath } from "./utils/routing";
import { preloadPage } from "./components/site/pages";
import "./styles/site/fonts.css";
import "./styles/site/base.css";
import "./styles/site/home.css";
import "./styles/site/pages.css";
import "./styles/site/scenes.css";

/* Язык — из адреса. Словарь и код страницы грузим до первого рендера, чтобы он
   совпал с пререндеренным HTML: тогда React «оживляет» готовую разметку
   (hydrate), а не перерисовывает её. Без пререндера (vite dev) — обычный рендер. */
const rootEl = document.getElementById("root")!;
const lang = langFromPath(window.location.pathname);

Promise.all([loadTranslation(lang), preloadPage(window.location.pathname)]).then(([dict]) => {
  const app = (
    <React.StrictMode>
      <BrowserRouter>
        <App initialDicts={{ [lang]: dict }} />
      </BrowserRouter>
    </React.StrictMode>
  );
  if (rootEl.firstElementChild) ReactDOM.hydrateRoot(rootEl, app);
  else ReactDOM.createRoot(rootEl).render(app);
});
