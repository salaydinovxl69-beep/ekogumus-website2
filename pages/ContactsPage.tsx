/* Контакты: главное — телефон и Telegram, крупно. Карта Яндекса грузится только
   по кнопке: она тяжёлая и ставит сторонние cookie. */
import { useState } from "react";
import { PageTop } from "../components/site/PageTop";
import { Icon } from "../components/eko/Icon";
import { useLanguage } from "../contexts/LanguageContext";
import { EMAIL, PHONE, PHONE2, PHONE_RAW, TELEGRAM, TELEGRAM_URL, YANDEX_MAP_EMBED_URL, YANDEX_MAP_ROUTE_URL } from "../utils/contacts";

export function ContactsPage() {
  const { t } = useLanguage();
  const c = t.contacts.contactCards;
  const e = t.eko.contacts;
  const h = t.eko.hours;
  const s = t.site.contacts;
  const [map, setMap] = useState(false);
  const [copied, setCopied] = useState("");
  const address = `${c.address.country}, ${c.address.region}, ${c.address.city}`;

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setTimeout(() => setCopied(""), 1800);
    } catch {
      // буфер обмена недоступен — текст можно выделить вручную
    }
  };
  const copyButton = (text: string) => (
    <button type="button" className="link" onClick={() => copy(text)}>
      <span aria-live="polite">{copied === text ? t.eko.copied : t.eko.copy}</span>
    </button>
  );

  return (
    <>
      <PageTop title={`${e.title1} ${e.title2}`} lead={e.subtitle}>
        <div className="reach">
          <a href={`tel:${PHONE_RAW}`}>
            <Icon name="phone" size={28} />
            <span>
              <b>{PHONE}</b>
              {e.salesTitle}
            </span>
          </a>
          <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
            <Icon name="telegram" size={28} />
            <span>
              <b>{TELEGRAM}</b>
              {t.purchaseModal.telegram.button}
            </span>
          </a>
        </div>
      </PageTop>
      <section className="sec">
        <div className="wrap two">
          <dl className="specs specs--big">
            <div>
              <dt>{e.intakeTitle}</dt>
              <dd>
                <a href={`tel:${PHONE2.replace(/[^\d+]/g, "")}`}>{PHONE2}</a>
              </dd>
            </div>
            <div>
              <dt>{c.email.title}</dt>
              <dd>
                <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
                {copyButton(EMAIL)}
              </dd>
            </div>
            <div>
              <dt>{c.address.title}</dt>
              <dd>
                <address>{address}</address>
                {copyButton(address)}
              </dd>
            </div>
            <div>
              <dt>{t.footer.workingHours.title}</dt>
              <dd>
                {h.weekdays}: {h.workTime}
                <br />
                {h.saturday}, {h.sunday.toLowerCase()}: {h.dayOff.toLowerCase()}
              </dd>
            </div>
          </dl>
          <div>
            <h2 className="h-small">{e.findUs}</h2>
            <p className="soft para">{e.findUsText}</p>
            <div className="map">
              {map ? (
                <iframe src={YANDEX_MAP_EMBED_URL} title={e.findUs} allowFullScreen />
              ) : (
                <button type="button" onClick={() => setMap(true)}>
                  <MapSketch />
                  <span className="btn btn--sun" aria-hidden="true">
                    <Icon name="pin" size={20} />
                    {s.map}
                  </span>
                  <span className="map__note">{s.mapNote}</span>
                </button>
              )}
            </div>
            <a className="btn btn--line btn--sm" href={YANDEX_MAP_ROUTE_URL} target="_blank" rel="noopener noreferrer">
              {t.eko.buildRoute}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

/* Условная схема вместо карты, пока её не попросили */
function MapSketch() {
  return (
    <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="640" height="400" className="map__land" />
      <path d="M-10 120C160 90 260 170 420 130S620 60 660 90M120-10C140 120 90 240 150 410M470-10C440 140 520 260 480 410M-10 300C180 270 380 330 660 280" className="map__road" />
      <path d="M200 200h90v60h-90zM310 180h110v44H310zM330 240h70v44h-70zM170 40h110v44H170zM540 130h70v90h-70zM20 160h70v90H20z" className="map__block" />
      <path d="M-10 356C150 330 330 392 660 344V410H-10Z" className="map__water" />
    </svg>
  );
}
