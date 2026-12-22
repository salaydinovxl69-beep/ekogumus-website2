/* Первый экран: разрез земли. Наверху томаты и упаковка, внизу живая почва.
   Листья качает ветер (шейдер), черви ползают (ролик); без JS — просто снимок. */
import { useLanguage } from "../../../contexts/LanguageContext";
import { PageLink } from "../PageLink";
import { Clip } from "../scene/Clip";
import { Scene, SMALL } from "../scene/Scene";

export function Hero() {
  const { t } = useLanguage();
  const h = t.site.hero;
  return (
    <section className="hero">
      <Scene
        name="hero"
        phone="hero-m"
        alt={h.alt}
        sizes="(max-width: 860px) 1000px, (max-width: 1180px) 1180px, 100vw"
        phoneMedia={SMALL}
        className="hero__scene"
        wind={0.014}
        pinned
        eager
      >
        <Clip name="hero-soil" loop margin="0px" phoneMedia={SMALL} className="hero__soil" />
        <PageLink to="/products" className="hero__pack" aria-label={h.shop} />
      </Scene>
      <div className="wrap hero__text">
        <h1>
          {/* тире не отрываем от слова перед ним */}
          {`${t.eko.hero.title1} ${t.eko.hero.title2}`.replace(" —", "\u00a0—")}
        </h1>
        <p className="hero__sub">{h.sub}</p>
        <div className="btns">
          <a className="btn btn--sun" href="#shelf">
            {h.shop}
          </a>
          <a className="btn btn--line" href="#calc">
            {h.calc}
          </a>
        </div>
      </div>
    </section>
  );
}
