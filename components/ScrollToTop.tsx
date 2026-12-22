import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { stripLang } from "../utils/routing";

/* На сервере layout-эффекты не выполняются, React об этом предупреждает */
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* Новая страница открывается сверху, а ссылка вида /about#docs — на нужном месте.
   Без языкового префикса: смена языка — та же страница, прокрутку не сбрасываем. */
export function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const page = stripLang(pathname);

  useBeforePaint(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: 0, behavior: "instant" });
    // только при смене страницы: якоря внутри страницы прокручивает браузер
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return null;
}
