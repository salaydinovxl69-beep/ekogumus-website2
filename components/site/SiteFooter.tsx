import { useLanguage } from "../../contexts/LanguageContext";
import { EMAIL, LINKEDIN_URL, PHONE, PHONE2, PHONE_RAW, TELEGRAM, TELEGRAM_URL, YOUTUBE_URL } from "../../utils/contacts";
import { NAV_ROUTES } from "../../utils/nav";
import { Icon } from "../eko/Icon";
import { Brand } from "./Brand";
import { GroundEdge } from "./GroundEdge";
import { PageLink } from "./PageLink";

export function SiteFooter() {
  const { t } = useLanguage();
  const f = t.footer;
  return (
    <footer className="footer on-soil">
      <GroundEdge side="down" tone="var(--soil-2)" variant={3} />
      <div className="wrap footer__grid">
        <div className="footer__brand">
          <Brand />
          <p>{f.description}</p>
        </div>
        <nav className="footer__nav" aria-label={f.quickLinks}>
          {NAV_ROUTES.map((r) => (
            <PageLink key={r.path} to={r.path}>
              {t.nav[r.key]}
            </PageLink>
          ))}
        </nav>
        <div className="footer__contact">
          <a className="footer__phone" href={`tel:${PHONE_RAW}`}>
            {PHONE}
          </a>
          <a href={`tel:${PHONE2.replace(/[^\d+]/g, "")}`}>{PHONE2}</a>
          <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
            Telegram {TELEGRAM}
          </a>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </div>
        <address className="footer__address">
          {f.address.country},<br />
          {f.address.city.trim()} {f.address.street.replace(/ /g, "\u00a0")}
          <br />
          {f.workingHours.weekdays}
        </address>
      </div>
      <div className="wrap footer__end">
        <p>
          © 1988–<span suppressHydrationWarning>{new Date().getFullYear()}</span> Ekogumus. {f.copyright}
        </p>
        <p className="footer__social">
          <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">
            <Icon name="youtube" size={20} /> YouTube
          </a>
          <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
            <Icon name="linkedin" size={20} /> LinkedIn
          </a>
        </p>
      </div>
    </footer>
  );
}
