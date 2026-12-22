/* Ссылка внутри сайта. Код страницы подгружается при наведении, переход
   идёт через View Transitions (если браузер умеет и движение не отключено). */
import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { flushSync } from "react-dom";
import { useHref, useNavigate } from "react-router-dom";
import { useLanguage } from "../../contexts/LanguageContext";
import { preloadPage } from "./pages";

type Doc = Document & { startViewTransition?: (cb: () => void) => unknown };

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Выполнить изменение страницы с плавным переходом, где это возможно. */
export function withTransition(change: () => void) {
  const doc = document as Doc;
  if (doc.startViewTransition && !calm()) doc.startViewTransition(() => flushSync(change));
  else change();
}

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  /** Адрес без языкового префикса: "/products" */
  to: string;
}

export function PageLink({ to, onClick, ...rest }: Props) {
  const { lp } = useLanguage();
  const navigate = useNavigate();
  const target = lp(to);
  const href = useHref(target);
  const path = target.split(/[?#]/)[0];
  const warm = () => void preloadPage(path);

  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    preloadPage(path)
      .then(() => withTransition(() => navigate(target)))
      // не удалось загрузить код (новая версия сайта, обрыв сети) — обычный переход
      .catch(() => window.location.assign(href));
  };

  return <a {...rest} href={href} onClick={go} onPointerEnter={warm} onFocus={warm} />;
}
