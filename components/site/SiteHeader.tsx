import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../../contexts/LanguageContext";
import { useOrder } from "../../contexts/OrderContext";
import { usePageMeta } from "../../hooks/usePageMeta";
import { useScrollLock } from "../../hooks/useScrollLock";
import { useTheme } from "../../hooks/useTheme";
import { PHONE, PHONE_RAW } from "../../utils/contacts";
import { NAV_ROUTES } from "../../utils/nav";
import { stripLang } from "../../utils/routing";
import { Icon } from "../eko/Icon";
import { Brand } from "./Brand";
import { LangSwitch } from "./LangSwitch";
import { PageLink } from "./PageLink";

export function SiteHeader() {
  const { t } = useLanguage();
  const openOrder = useOrder();
  const [theme, toggleTheme] = useTheme();
  const page = stripLang(useLocation().pathname);
  const [menu, setMenu] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  usePageMeta();
  useScrollLock(menu);

  useEffect(() => setMenu(false), [page]);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (menu && !d.open) d.showModal();
    if (!menu && d.open) d.close();
  }, [menu]);

  const links = NAV_ROUTES.filter((r) => r.path !== "/").map((r) => (
    <PageLink key={r.path} to={r.path} aria-current={page === r.path ? "page" : undefined}>
      {t.nav[r.key]}
    </PageLink>
  ));

  const themeButton = (
    <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={theme === "dark" ? t.eko.lightTheme : t.eko.darkTheme}>
      <Icon name={theme === "dark" ? "sun" : "moon"} size={20} />
    </button>
  );

  return (
    <header className="header">
      <a className="skip" href="#main">
        {t.site.skip}
      </a>
      <div className="wrap header__row">
        <Brand />
        <nav className="header__nav" aria-label={t.a11y.navigation}>
          {links}
        </nav>
        <div className="header__tools">
          <LangSwitch />
          {themeButton}
          <button type="button" className="btn btn--leaf btn--sm header__order" onClick={() => openOrder()}>
            {t.site.order}
          </button>
          <button type="button" className="icon-btn header__burger" onClick={() => setMenu(true)} aria-label={t.a11y.openMenu} aria-expanded={menu}>
            <Icon name="menu" size={24} />
          </button>
        </div>
      </div>

      <dialog
        ref={dialog}
        className="menu"
        aria-label={t.a11y.navigation}
        onClose={() => setMenu(false)}
        onClick={(e) => e.target === e.currentTarget && setMenu(false)}
      >
        <div className="menu__body">
          <div className="menu__top">
            <LangSwitch />
            <span className="menu__top-tools">
              {themeButton}
              <button type="button" className="icon-btn" onClick={() => setMenu(false)} aria-label={t.a11y.closeMenu}>
                <Icon name="close" size={24} />
              </button>
            </span>
          </div>
          <nav className="menu__nav">
            <PageLink to="/" aria-current={page === "/" ? "page" : undefined}>
              {t.nav.home}
            </PageLink>
            {links}
          </nav>
          <a className="btn btn--line btn--wide" href={`tel:${PHONE_RAW}`}>
            <Icon name="phone" size={20} />
            {PHONE}
          </a>
        </div>
      </dialog>
    </header>
  );
}
