/* Продукция: сначала выбор и цена, ниже — всё о выбранном продукте. */
import { useState } from "react";
import { FieldCalc } from "../components/site/FieldCalc";
import { LabTable } from "../components/site/LabTable";
import { RangeBars } from "../components/site/RangeBars";
import { Shelf, useProduct } from "../components/site/Shelf";
import { SlidesDialog } from "../components/site/SlidesDialog";
import { VideoDialog } from "../components/site/VideoDialog";
import { Icon } from "../components/eko/Icon";
import { useLanguage } from "../contexts/LanguageContext";
import { num } from "../utils/packs";
import { BIO_BASE, BIO_NUTRIENTS, NANO_USAGE } from "../utils/qr/data";

const BIO_PH = [6.8, 7.2];

/* «Тип: Биогумус» → ["Тип", "Биогумус"] */
const pair = (s: string) => {
  const i = s.indexOf(": ");
  return i < 0 ? [s, ""] : [s.slice(0, i), s.slice(i + 2)];
};

export function ProductPage() {
  const { t, language } = useLanguage();
  const [product, setProduct] = useProduct();
  const [slides, setSlides] = useState(false);
  const [video, setVideo] = useState(false);
  const P = t.products;
  const e = t.eko.products;
  const s = t.site.products;
  const ci = P.compositionData.items;
  const cv = P.compositionData.values;
  const bio = product === "bio";

  const media = (
    <div className="btns">
      <button type="button" className="btn btn--leaf btn--sm" onClick={() => setSlides(true)}>
        <Icon name="play" size={18} />
        {s.slides}
      </button>
      <button type="button" className="btn btn--line btn--sm" onClick={() => setVideo(true)}>
        <Icon name="youtube" size={20} />
        {s.videos}
      </button>
    </div>
  );

  const nt = P.nanoecovermComposition.table;
  const recipe = [
    [nt.items.water, nt.unit.one],
    [nt.items.biohumus, nt.unit.two],
    [nt.items.ammoniumNitrate, nt.unit.three],
    [nt.items.ammophos, nt.unit.four],
    [nt.items.potassiumSulfate, nt.unit.five],
    [nt.items.microelements, nt.unit.six],
    [nt.items.aminoAcids, nt.unit.seven],
    [nt.items.copperSulfate, nt.unit.eight],
    [nt.items.gibberellin, nt.unit.nine],
  ];
  const dose = (u: (typeof NANO_USAGE)[number]) => {
    const k = u.unit === "ml" ? 1000 : 1;
    const [a, b] = u.prep.map((x) => num(x * k, language));
    return `${a === b ? a : `${a}–${b}`}\u00a0${u.unit === "ml" ? s.ml : t.eko.volumeUnit}`;
  };

  return (
    <>
      <div className="shelf-top">
        <Shelf product={product} onProduct={setProduct} head={1} title={`${e.title1} ${e.title2}`} />
      </div>

      {bio ? (
        <>
          <section className="sec">
            <div className="wrap two">
              <div>
                <h2>{P.biohumusInfo.title}</h2>
                <p className="lead">{P.biohumusInfo.description1}</p>
                <p className="soft para">{P.biohumusInfo.description2}</p>
                {media}
              </div>
              <div className="stack">
                <RangeBars
                  title={s.base}
                  rows={BIO_BASE}
                  max={100}
                  labels={s.names}
                />
                <RangeBars
                  title={s.nutrients}
                  rows={BIO_NUTRIENTS}
                  max={6}
                  labels={s.names}
                />
                <table className="ranges ranges--plain">
                  <caption>{s.clean}</caption>
                  <tbody>
                    {[
                      [s.names.ph, BIO_PH.map((x) => num(x, language)).join("–")],
                      [s.names.metals, cv.heavyMetals],
                      [ci.pathogenicMicroflora, cv.pathogenicMicroflora],
                      [ci.helminthEggs, cv.helminthEggs],
                    ].map(([k, v]) => (
                      <tr key={k}>
                        <th scope="row">{k}</th>
                        <td className="ranges__v">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section className="sec sec--mist">
            <div className="wrap two">
              <div>
                <h2>{e.usageTitle}</h2>
                <ol className="steps">
                  {e.usageSteps.map((x) => (
                    <li key={x.t}>
                      <h3>{x.t}</h3>
                      <p>{x.d}</p>
                    </li>
                  ))}
                </ol>
              </div>
              <dl className="specs">
                {Object.values(P.biohumusInfo.characteristics).map((x) => {
                  const [k, v] = pair(x);
                  return (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="sec">
            <div className="wrap two">
              <div>
                <h2>{P.liquidFertilizers.title}</h2>
                <p className="lead">{e.liquidNote}</p>
                <p className="soft para">{P.productionProcess.steps.finalProduct}</p>
                {media}
              </div>
              <div>
                <h3 className="sub">{t.site.lab.title}</h3>
                <LabTable />
                <p className="lab__foot soft">{t.site.lab.foot}</p>
              </div>
            </div>
          </section>
          <FieldCalc />
          <section className="sec">
            <div className="wrap two">
              <div>
                <h2>{s.doses}</h2>
                <table className="plain">
                  <thead>
                    <tr>
                      <th scope="col">{s.dose.what}</th>
                      <th scope="col">{s.dose.prep}</th>
                      <th scope="col">{s.dose.water}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {NANO_USAGE.map((u) => (
                      <tr key={u.id}>
                        <th scope="row">{s.crops[u.id]}</th>
                        <td>{dose(u)}</td>
                        <td>
                          {u.water}&nbsp;{t.eko.volumeUnit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h2>{s.recipe}</h2>
                <table className="plain">
                  <tbody>
                    {recipe.map(([k, v]) => (
                      <tr key={k}>
                        <th scope="row">{k}</th>
                        <td>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
          <section className="sec sec--mist">
            <div className="wrap">
              <div className="sec__head">
                <h2>{e.technologyEyebrow}</h2>
                <p className="lead">{e.processSubtitle}</p>
              </div>
              <ol className="steps steps--wide">
                {e.processSteps.map((x) => (
                  <li key={x.t}>
                    <h3>{x.t}</h3>
                    <p>{x.d}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        </>
      )}
      <SlidesDialog product={product} open={slides} onClose={() => setSlides(false)} />
      <VideoDialog open={video} onClose={() => setVideo(false)} />
    </>
  );
}
