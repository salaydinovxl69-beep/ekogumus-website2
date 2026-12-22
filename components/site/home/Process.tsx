/* «Как лист становится биогумусом»: четыре сцены, снятые одной камерой на одном
   месте. Прокрутка переключает этап, сцена проигрывается и держится до следующего.
   Без JS и при отключённом движении — список с неподвижными кадрами. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "../../../contexts/LanguageContext";
import { calm } from "../PageLink";
import { VideoDialog } from "../VideoDialog";
import { Clip } from "../scene/Clip";
import { PHONE, Scene } from "../scene/Scene";
import { Strip } from "../scene/Strip";
import { whenNear } from "../whenIdle";
import { Icon } from "../../eko/Icon";

const SHOTS = [
  { name: "leaves", loop: false },
  { name: "worms", loop: true },
  { name: "sieve", loop: true },
  { name: "bag", loop: false },
] as const;

export function Process() {
  const { t } = useLanguage();
  const p = t.site.process;
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  // ролики и остальные кадры нужны только тем, кто листает дальше первого экрана
  const [moved, setMoved] = useState(false);
  const [video, setVideo] = useState(false);

  useEffect(() => {
    const wake = () => setMoved(true);
    if (window.scrollY > 0) wake();
    window.addEventListener("scroll", wake, { once: true, passive: true });
    return () => window.removeEventListener("scroll", wake);
  }, []);

  useEffect(() => {
    let gone = false;
    let undo = () => {};
    const cancel = whenNear(section.current!, async () => {
      const { scroll } = await import("../../../lib/scene/scroll");
      if (gone || !list.current) return;
      const steps = list.current.children.length;
      // на телефоне сцена закрывает верх экрана: «середина чтения» ниже
      const eye = window.matchMedia(PHONE).matches ? 0.78 : 0.56;
      undo = scroll(
        (progress: number) => {
          const now = Math.max(0, Math.min(steps - 1, Math.floor(progress * steps)));
          setStep(now);
          setFurthest((f) => Math.max(f, now));
          if (!calm()) stage.current?.style.setProperty("--near", progress.toFixed(3));
        },
        { target: list.current, offset: [`start ${eye}`, `end ${eye}`] }
      );
    });
    return () => {
      gone = true;
      cancel();
      undo();
    };
  }, []);

  return (
    <section ref={section} className="process on-soil" id="process">
      <div ref={stage} className="process__stage" role="img" aria-label={p.sceneAlt} style={{ "--near": 0 } as CSSProperties}>
        {SHOTS.map((s, i) => (
          <div key={s.name} className="process__shot" data-on={i === step || undefined}>
            {(moved || i === 0) && <Scene name={`step-${s.name}`} phone={`step-${s.name}-m`} alt="" sizes="100vw" phoneSizes="60vw" />}
            <Clip name={s.name} loop={s.loop} on={i === step} load={moved && i <= furthest + 1} />
          </div>
        ))}
      </div>
      <div className="wrap process__head">
        <h2>{p.title}</h2>
      </div>
      <div className="wrap process__body">
        <ol ref={list} className="process__steps">
          {p.steps.map((s, i) => (
            <li key={s.t} data-on={i === step || undefined}>
              <span className="process__n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
              {i === p.steps.length - 1 && (
                <button type="button" className="btn btn--line btn--sm" onClick={() => setVideo(true)}>
                  <Icon name="play" size={18} />
                  {p.video}
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>
      <Strip name="edge" />
      <VideoDialog open={video} onClose={() => setVideo(false)} />
    </section>
  );
}
