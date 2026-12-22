/* О компании. История показана ростом куста: росток 1988 года, крепкий куст
   1997-го, урожай сегодня. */
import { useState, type CSSProperties } from "react";
import { Dialog } from "../components/site/Dialog";
import { PageLink } from "../components/site/PageLink";
import { PageTop } from "../components/site/PageTop";
import { Photo } from "../components/site/Photo";
import { Grass } from "../components/site/home/Landscape";
import { TomatoPlant, TomatoSymbols } from "../components/site/home/Tomato";
import { useLanguage } from "../contexts/LanguageContext";

/* № 15 в исходных файлах — точная копия № 9, поэтому здесь его нет */
const DOCS: [number, number, number][] = [
  [8, 800, 1105],
  [1, 800, 1144],
  [7, 800, 1247],
  [10, 800, 1131],
  [4, 800, 1132],
  [2, 800, 1133],
  [9, 800, 1138],
  [3, 800, 1133],
  [5, 751, 1280],
];
const GROWTH = [0.24, 0.62, 1];

export function AboutPage() {
  const { t } = useLanguage();
  const a = t.about;
  const e = t.eko.about;
  const h = t.aboutPage.history;
  const [doc, setDoc] = useState<number | null>(null);
  const [shown, setShown] = useState(DOCS[0][0]);
  const years = [a.timeline.step1, a.timeline.step2, a.timeline.step3];
  const show = (n: number) => {
    setShown(n);
    setDoc(n);
  };
  const place = DOCS.findIndex(([n]) => n === shown) + 1;

  return (
    <>
      <PageTop
        title={`${e.title1} ${e.title2}`}
        lead={a.history}
        aside={<Photo src="Founder" alt={a.founderAlt} sizes="(min-width: 860px) 300px, 55vw" className="top__photo" eager />}
      />

      <section className="sec growth">
        <div className="wrap">
          <h2>{e.timelineTitle}</h2>
          <svg width="0" height="0" aria-hidden="true" className="defs">
            <defs>
              <TomatoSymbols />
            </defs>
          </svg>
          <ol className="growth__row">
            {years.map((y, i) => (
              <li key={y.year}>
                <svg viewBox="0 0 320 462" aria-hidden="true" style={{ "--g": GROWTH[i] } as CSSProperties}>
                  <TomatoPlant />
                </svg>
                <div className="growth__text">
                  {i === 0 && <Grass id="grass-years" />}
                  <b>{y.year}</b>
                  <h3>{y.title}</h3>
                  <p>{y.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="sec sec--mist">
        <div className="wrap two">
          <div>
            <h2>{h.title}</h2>
            <p className="para">{h.content1}</p>
            <p className="para">{h.content2}</p>
          </div>
          <figure className="quote">
            <blockquote>
              <p>{e.quote}</p>
            </blockquote>
            <figcaption>
              <dl className="specs">
                {Object.values(a.values).map((v) => (
                  <div key={v.title}>
                    <dt>{v.title}</dt>
                    <dd>{v.description}</dd>
                  </div>
                ))}
              </dl>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="sec" id="docs">
        <div className="wrap">
          <div className="sec__head">
            <h2>{e.certsTitle}</h2>
            <p className="lead">{a.certificate}</p>
            <p className="soft para">{t.site.about.certHint}</p>
          </div>
          <ul className="docs">
            {DOCS.map(([n, w, hh], i) => (
              <li key={n}>
                <button type="button" onClick={() => show(n)}>
                  <Photo
                    src={`certificate_${n}`}
                    size={[w, hh]}
                    alt={i === 0 ? t.site.lab.certAlt : t.site.about.doc.replace("{n}", String(i + 1))}
                    sizes="(min-width: 1100px) 210px, (min-width: 700px) 28vw, 44vw"
                  />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <Dialog open={doc !== null} onClose={() => setDoc(null)} label={t.site.about.doc.replace("{n}", String(place))} className="dialog--doc">
          {/* loading="lazy": пока окно закрыто, скан не грузится */}
          <img
            src={`/images/optimized/certificate_${shown}-800.webp`}
            alt={t.site.about.doc.replace("{n}", String(place))}
            width={800}
            height={1138}
            loading="lazy"
          />
        </Dialog>
      </section>

      <section className="plantview">
        <Photo src="EkoGum" alt={h.achievementsTitle} sizes="100vw" className="plantview__img" />
        <div className="wrap plantview__in">
          <h2>{h.achievementsTitle}</h2>
          <ul>
            {[h.achievements.customers, h.achievements.laboratory, h.achievements.certification, h.achievements.export].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <PageLink className="btn btn--sun" to="/cooperation">
            {t.eko.becomePartner}
          </PageLink>
        </div>
      </section>
    </>
  );
}
