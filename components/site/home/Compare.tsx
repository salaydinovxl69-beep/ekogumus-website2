/* «Что меняется в земле»: одна грядка, снятая дважды одной камерой. Граница идёт
   вслед за прокруткой; если за неё взялись, дальше её двигает только человек. */
import { useEffect, useRef, type ChangeEvent } from "react";
import { useLanguage } from "../../../contexts/LanguageContext";
import { calm } from "../PageLink";
import { Scene } from "../scene/Scene";
import { whenNear } from "../whenIdle";

const SIZES = "(max-width: 860px) 900px, 100vw";
const MIDDLE = 52;

export function Compare() {
  const { t } = useLanguage();
  const c = t.site.compare;
  const fig = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const line = useRef({ at: MIDDLE, to: MIDDLE, raf: 0, held: false });

  const go = (to: number) => {
    const l = line.current;
    l.to = to;
    if (l.raf) return;
    const tick = () => {
      l.at += (l.to - l.at) * (l.held ? 0.32 : 0.11);
      if (Math.abs(l.to - l.at) < 0.05) l.at = l.to;
      fig.current?.style.setProperty("--wipe", `${l.at.toFixed(2)}%`);
      if (!l.held && input.current) input.current.value = String(Math.round(l.at));
      l.raf = l.at === l.to ? 0 : requestAnimationFrame(tick);
    };
    l.raf = requestAnimationFrame(tick);
  };

  useEffect(() => {
    if (calm()) return;
    let gone = false;
    let undo = () => {};
    const l = line.current;
    const cancel = whenNear(fig.current!, async () => {
      const { scroll } = await import("../../../lib/scene/scroll");
      if (gone) return;
      undo = scroll((p: number) => !l.held && go(8 + p * 84), { target: fig.current!, offset: ["start 0.82", "end 0.5"] });
    });
    return () => {
      gone = true;
      cancel();
      undo();
      cancelAnimationFrame(l.raf);
      l.raf = 0;
    };
  }, []);

  const drag = (e: ChangeEvent<HTMLInputElement>) => {
    line.current.held = true;
    go(Number(e.target.value));
  };

  return (
    <section className="sec compare" id="compare">
      <div className="wrap">
        <div className="sec__head">
          <h2>{c.title}</h2>
          <p className="lead">{c.sub}</p>
        </div>
      </div>
      <figure ref={fig} className="compare__fig">
        <div className="compare__side compare__side--bad">
          <Scene name="bad" alt={c.alt} sizes={SIZES} />
        </div>
        <div className="compare__side compare__side--good">
          <Scene name="good" alt="" sizes={SIZES} wind={0.01} />
        </div>
        <span className="compare__line" aria-hidden="true" />
        <input ref={input} type="range" min={0} max={100} defaultValue={MIDDLE} onChange={drag} aria-label={c.drag} />
        <figcaption>
          <span>{c.after}</span>
          <span>{c.before}</span>
        </figcaption>
      </figure>
      <dl className="wrap facts">
        {c.facts.map((f) => (
          <div key={f.v}>
            <dt>
              <b>{f.v}</b> {f.t}
            </dt>
            <dd>{f.d}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
