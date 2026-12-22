/* Первый экран. Человек кормит червей — и видит весь смысл продукта:
   лист → биогумус → корни → урожай. Текст и кнопки есть сразу в HTML,
   движок почвы подключается после загрузки страницы. */
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { useLanguage } from "../../../contexts/LanguageContext";
import type { LivingSoil } from "../../../lib/soil/livingSoil";
import { Cutout } from "../Cutout";
import { PageLink, calm } from "../PageLink";
import { whenIdle } from "../whenIdle";
import { Grass, Landscape } from "./Landscape";
import { TomatoPlant, TomatoSymbols } from "./Tomato";

type Hint = "idle" | "eat" | "grow" | "harvest";
const START = 0.55;
const STEP = 0.15;

export function Hero() {
  const { t } = useLanguage();
  const h = t.site.hero;
  const canvas = useRef<HTMLCanvasElement>(null);
  const plant = useRef<SVGSVGElement>(null);
  const soil = useRef<LivingSoil | null>(null);
  const [growth, setGrowth] = useState(START);
  const [hint, setHint] = useState<Hint>("idle");

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false;
    const cancel = whenIdle(async () => {
      const { createLivingSoil } = await import("../../../lib/soil/livingSoil");
      if (gone) return;
      soil.current = createLivingSoil(el, {
        rootX: () => {
          const p = plant.current!.getBoundingClientRect();
          return p.left + p.width / 2 - el.getBoundingClientRect().left;
        },
        growth: START,
        tile: "/images/cutouts/humus-tile.webp",
        still: calm(),
        onEvent: (e) => {
          if (e === "eat") setHint((x) => (x === "harvest" ? x : "eat"));
          else setGrowth((g) => Math.min(1, g + STEP));
        },
      });
      el.dataset.on = "";
      // первый лист падает сам: показать, что здесь происходит
      if (!calm()) setTimeout(() => soil.current?.feed(), 900);
    });
    return () => {
      gone = true;
      cancel();
      soil.current?.destroy();
      soil.current = null;
    };
  }, []);

  useEffect(() => {
    if (growth === START) return;
    soil.current?.setGrowth(growth);
    setHint(growth >= 1 ? "harvest" : "grow");
  }, [growth]);

  const dig = (e: MouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    soil.current?.feed({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <section className="hero">
      <div className="hero__sky">
        <span className="hero__sun" aria-hidden="true" />
        <Landscape />
        <div className="wrap hero__in">
          <div className="hero__text">
            <h1>
              {t.eko.hero.title1} {t.eko.hero.title2}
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
          <div className="hero__stage">
            <svg
              ref={plant}
              className="hero__plant"
              viewBox="0 0 320 462"
              style={{ "--g": growth } as CSSProperties}
              role="img"
              aria-label={h.plantAlt}
            >
              <defs>
                <TomatoSymbols />
              </defs>
              <TomatoPlant />
            </svg>
            <PageLink to="/products" className="hero__pack">
              <Cutout name="Eco_20" alt="BIOGUMUS" height={300} phone={150} eager className="hero__bag" />
              <Cutout name="Nano_10" alt="NANOECOVERM" height={170} phone={88} eager className="hero__can" />
            </PageLink>
          </div>
        </div>
      </div>
      <div className="hero__soil on-soil">
        <Grass id="grass-hero" />
        <canvas ref={canvas} onClick={dig} aria-hidden="true" />
        <div className="wrap hero__feed">
          <button type="button" className="btn btn--sun btn--sm" onClick={() => soil.current?.feed()}>
            {h.feed}
          </button>
          <p aria-live="polite">{h.hints[hint]}</p>
        </div>
      </div>
    </section>
  );
}
