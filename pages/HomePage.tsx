/* Главная — вертикальный срез: небо и куст, живая почва, путь листа,
   затем снова на поверхность: выбор упаковки, поле, расчёт, доказательства. */
import { FieldCalc } from "../components/site/FieldCalc";
import { LabTable } from "../components/site/LabTable";
import { PageLink } from "../components/site/PageLink";
import { Photo } from "../components/site/Photo";
import { Shelf, useProduct } from "../components/site/Shelf";
import { Compare } from "../components/site/home/Compare";
import { Hero } from "../components/site/home/Hero";
import { Process } from "../components/site/home/Process";
import { useLanguage } from "../contexts/LanguageContext";

export function HomePage() {
  const { t } = useLanguage();
  const [product, setProduct] = useProduct();
  const s = t.site;
  return (
    <>
      <Hero />
      <Process />
      <section className="sec shelf-sec" id="shelf">
        <Shelf product={product} onProduct={setProduct} head={2} title={s.shelf.title} more />
      </section>
      <Compare />
      <FieldCalc />
      <section className="sec lab" id="lab">
        <div className="wrap lab__grid">
          <div className="lab__side">
            <h2>{s.lab.title}</h2>
            <p className="lead">{s.lab.sub}</p>
            <PageLink className="lab__cert" to="/about#docs">
              <Photo src="certificate_8" size={[400, 553]} alt={s.lab.certAlt} sizes="150px" />
              <span className="link">{s.lab.certs}</span>
            </PageLink>
          </div>
          <div>
            <LabTable />
            <p className="lab__foot soft">{s.lab.foot}</p>
          </div>
        </div>
      </section>
      <section className="sec family" id="company">
        <div className="wrap family__grid">
          <Photo src="Founder" alt={t.about.founderAlt} sizes="(min-width: 800px) 340px, 70vw" className="family__photo" />
          <div>
            <h2>{s.company.title}</h2>
            <p className="lead">{s.company.text}</p>
            <ol className="years">
              {[t.about.timeline.step1, t.about.timeline.step2, t.about.timeline.step3].map((y) => (
                <li key={y.year}>
                  <b>{y.year}</b>
                  <span>{y.description}</span>
                </li>
              ))}
            </ol>
            <PageLink className="link" to="/about">
              {s.company.more}
            </PageLink>
          </div>
        </div>
      </section>
      <section className="partners on-sun">
        <div className="wrap partners__in">
          <h2>{s.partners.title}</h2>
          <div>
            <p>{s.partners.sub}</p>
            <PageLink className="btn btn--leaf" to="/cooperation">
              {s.partners.cta}
            </PageLink>
          </div>
        </div>
      </section>
    </>
  );
}
