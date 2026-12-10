/* Скрытая страница для QR-кода с визитки (/p/<QR_SLUG>): вся информация о
   NANOECOVERM и BIOGUMUS на одной странице. Не входит в меню и sitemap,
   закрыта от индексации (noindex). Свой переключатель языка: русский и
   узбекский (кириллица) — независимо от языковых адресов основного сайта. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "../components/eko/Icon";
import { Slot } from "../components/eko/primitives";
import { BrandLogo } from "../components/eko/BrandLogo";
import { optimizedSources } from "../utils/img";
import { QR_CONTENT, type QrLang, type Row } from "../utils/qr/content";
import {
  EMAIL,
  PHONE,
  PHONE2,
  PHONE_RAW,
  TELEGRAM,
  TELEGRAM_URL,
  YANDEX_MAP_ROUTE_URL,
} from "../utils/contacts";

const LANG_KEY = "ekogumus-qr-lang";
const PHONE2_RAW = "+998906344575";

function Table({ rows, head }: { rows: Row[]; head?: [string, string] }) {
  return (
    <table className="qr-table">
      {head && (
        <thead>
          <tr>
            <th>{head[0]}</th>
            <th>{head[1]}</th>
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map((r) => (
          <tr key={r.k}>
            <td>{r.k}</td>
            <td>{r.v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Img({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  return (
    <Slot
      src={src}
      alt={alt}
      placeholder={alt}
      className="qr-photo"
      radius={18}
      fit="contain"
      sources={optimizedSources(src)}
      sizes={sizes}
    />
  );
}

export function QrPage() {
  // "ru" на первом рендере — как в пререндеренном HTML; сохранённый выбор
  // и ?l=uz подхватываем после гидратации
  const [lang, setLang] = useState<QrLang>("ru");
  const c = QR_CONTENT[lang];

  useEffect(() => {
    let initial: string | null = new URLSearchParams(window.location.search).get("l");
    if (initial !== "ru" && initial !== "uz") {
      try {
        initial = localStorage.getItem(LANG_KEY);
      } catch {
        initial = null;
      }
    }
    if (initial === "uz") setLang("uz");
  }, []);

  useEffect(() => {
    document.title = c.title;
    document.documentElement.lang = lang === "uz" ? "uz-Cyrl" : "ru";
  }, [c.title, lang]);

  const choose = (l: QrLang) => {
    setLang(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      // localStorage недоступен
    }
  };

  const n = c.nano;
  const b = c.bio;

  return (
    <div className="qr eko">
      <header className="qr-top">
        <div className="qr-wrap qr-top__in">
          <span className="brand qr-brand">
            <BrandLogo size={40} />
            <span className="brand__name">EKOGUMUS</span>
          </span>
          <div className="langsw qr-lang" role="group" aria-label="Til / Язык">
            {(["ru", "uz"] as QrLang[]).map((l) => (
              <button
                key={l}
                type="button"
                className={`langsw__btn ${lang === l ? "langsw__btn--on" : ""}`}
                aria-pressed={lang === l}
                onClick={() => choose(l)}
              >
                {QR_CONTENT[l].langLabel}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="qr-hero">
          <div className="qr-wrap">
            <p className="qr-eyebrow">{c.hero.eyebrow}</p>
            <h1 className="qr-h1">{c.hero.title}</h1>
            <p className="qr-lead">{c.hero.lead}</p>
            <Img src="/images/originals/Products.png" alt="NANOECOVERM, BIOGUMUS" sizes="(min-width: 760px) 680px, 92vw" />
            <div className="qr-cta">
              <a className="btn btn--primary" href={`tel:${PHONE_RAW}`}>
                <Icon name="phone" size={18} /> {c.hero.call}
              </a>
              <a className="btn btn--ghost" href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
                <Icon name="telegram" size={18} /> {c.hero.telegram}
              </a>
            </div>
          </div>
        </section>

        <nav className="qr-nav" aria-label={c.title}>
          <div className="qr-wrap qr-nav__in">
            <a href="#nanoecoverm">{c.nav.nano}</a>
            <a href="#biogumus">{c.nav.bio}</a>
            <a href="#quality">{c.nav.quality}</a>
            <a href="#contacts">{c.nav.contacts}</a>
          </div>
        </nav>

        {/* NANOECOVERM */}
        <section className="qr-sec" id="nanoecoverm">
          <div className="qr-wrap">
            <span className="chip chip--clay">{n.badge}</span>
            <h2 className="qr-h2">{n.name}</h2>
            <p className="qr-tagline">{n.tagline}</p>
            <Img src="/images/originals/Nano_10.png" alt={n.name} sizes="(min-width: 760px) 420px, 80vw" />
            <p>{n.what}</p>
            <p className="qr-callout">
              <Icon name="spark" size={20} /> <span>{n.nanoTech}</span>
            </p>

            <h3 className="qr-h3">{n.problemsTitle}</h3>
            <div className="qr-cards">
              {n.problems.map((p) => (
                <div className="qr-card" key={p.t}>
                  <strong>{p.t}</strong>
                  <p>{p.d}</p>
                </div>
              ))}
            </div>

            <h3 className="qr-h3">{n.componentsTitle}</h3>
            <ul className="qr-list">
              {n.components.map((x) => (
                <li key={x.t}>
                  <Icon name="check" size={18} />
                  <span>
                    <strong>{x.t}.</strong> {x.d}
                  </span>
                </li>
              ))}
            </ul>
            <p className="qr-muted">{n.customNpk}</p>

            <h3 className="qr-h3">{n.labTitle}</h3>
            <Table rows={n.lab} />
            <p className="qr-muted">{n.labNote}</p>

            <h3 className="qr-h3">{n.usageTitle}</h3>
            <div className="qr-scroll">
              <table className="qr-table qr-table--3">
                <thead>
                  <tr>
                    {n.usageHead.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {n.usage.map((r) => (
                    <tr key={r[0]}>
                      {r.map((cell, i) => (
                        <td key={i}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="qr-muted">{n.usageNote}</p>

            <h3 className="qr-h3">{n.economyTitle}</h3>
            <Table rows={n.economy} />

            <h3 className="qr-h3">{n.effectsTitle}</h3>
            <ul className="qr-list">
              {n.effects.map((e) => (
                <li key={e}>
                  <Icon name="trend" size={18} />
                  <span>{e}</span>
                </li>
              ))}
            </ul>

            <h3 className="qr-h3">{n.packTitle}</h3>
            <p>{n.pack}</p>
            <Table rows={n.prices} />
            <p className="qr-muted">{c.priceNote}</p>
          </div>
        </section>

        {/* BIOGUMUS */}
        <section className="qr-sec qr-sec--alt" id="biogumus">
          <div className="qr-wrap">
            <span className="chip">{b.badge}</span>
            <h2 className="qr-h2">{b.name}</h2>
            <p className="qr-tagline">{b.tagline}</p>
            <Img src="/images/originals/Eco_10.png" alt={b.name} sizes="(min-width: 760px) 420px, 80vw" />
            <p>{b.what}</p>

            <h3 className="qr-h3">{b.effectsTitle}</h3>
            <ul className="qr-list">
              {b.effects.map((e) => (
                <li key={e}>
                  <Icon name="sprout" size={18} />
                  <span>{e}</span>
                </li>
              ))}
            </ul>

            <h3 className="qr-h3">{b.compTitle}</h3>
            <Table rows={b.comp} />

            <h3 className="qr-h3">{b.packTitle}</h3>
            <p>{b.pack}</p>
            <Table rows={b.prices} />
            <p className="qr-muted">
              {b.storage} {c.priceNote}
            </p>
          </div>
        </section>

        {/* Quality */}
        <section className="qr-sec" id="quality">
          <div className="qr-wrap">
            <h2 className="qr-h2">{c.quality.title}</h2>
            <ul className="qr-list">
              {c.quality.items.map((q) => (
                <li key={q}>
                  <Icon name="award" size={18} />
                  <span>{q}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Contacts */}
        <section className="qr-sec qr-sec--dark" id="contacts">
          <div className="qr-wrap">
            <h2 className="qr-h2">{c.contacts.title}</h2>
            <div className="qr-contacts">
              <a href={`tel:${PHONE_RAW}`}>
                <Icon name="phone" size={20} />
                <span>
                  <small>{c.contacts.phone}</small>
                  {PHONE}
                </span>
              </a>
              <a href={`tel:${PHONE2_RAW}`}>
                <Icon name="phone" size={20} />
                <span>
                  <small>{c.contacts.phone}</small>
                  {PHONE2}
                </span>
              </a>
              <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
                <Icon name="telegram" size={20} />
                <span>
                  <small>{c.contacts.telegram}</small>
                  {TELEGRAM}
                </span>
              </a>
              <a href={`mailto:${EMAIL}`}>
                <Icon name="mail" size={20} />
                <span>
                  <small>{c.contacts.email}</small>
                  {EMAIL}
                </span>
              </a>
              <a href={YANDEX_MAP_ROUTE_URL} target="_blank" rel="noopener noreferrer">
                <Icon name="pin" size={20} />
                <span>
                  <small>{c.contacts.address}</small>
                  {c.contacts.addressValue} · {c.contacts.route}
                </span>
              </a>
            </div>
            <Link className="btn btn--light qr-site" to={lang === "uz" ? "/uz" : "/"}>
              {c.contacts.site} <Icon name="arrow" size={17} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="qr-foot">
        <div className="qr-wrap">© {new Date().getFullYear()} {c.footer}</div>
      </footer>
    </div>
  );
}
