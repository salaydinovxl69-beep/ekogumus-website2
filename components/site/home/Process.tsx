/* «Как лист становится биогумусом»: прокрутка ведёт одну и ту же горсть частиц
   через четыре этапа. Без JS и при отключённом движении остаётся обычный список. */
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../../../contexts/LanguageContext";
import { cutoutRatio, cutoutUrl } from "../Cutout";
import { GroundEdge } from "../GroundEdge";
import { calm } from "../PageLink";
import { VideoDialog } from "../VideoDialog";
import { whenNear } from "../whenIdle";
import { Icon } from "../../eko/Icon";

export function Process() {
  const { t } = useLanguage();
  const p = t.site.process;
  const section = useRef<HTMLElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [step, setStep] = useState(0);
  const [video, setVideo] = useState(false);

  useEffect(() => {
    let gone = false;
    const undo: (() => void)[] = [];
    const cancel = whenNear(section.current!, async () => {
      const [{ createProcessScene }, { scroll }] = await Promise.all([import("../../../lib/soil/processScene"), import("../../../lib/soil/scroll")]);
      if (gone || !canvas.current || !list.current) return;
      // мешок уже скачан для первого экрана — берём ту же картинку
      const bag = document.querySelector<HTMLImageElement>(".hero__bag img")?.currentSrc || cutoutUrl("Eco_20", 760);
      const scene = createProcessScene(canvas.current, { bag, bagRatio: cutoutRatio("Eco_20"), still: calm() });
      const steps = list.current.children.length;
      // на телефоне сцена закрывает верх экрана: «середина чтения» ниже
      const eye = window.matchMedia("(max-width: 860px)").matches ? 0.76 : 0.5;
      undo.push(
        scene.destroy,
        scroll(
          (progress: number) => {
            const at = Math.max(0, Math.min(steps - 1, progress * steps - 0.5));
            scene.setProgress(at);
            setStep(Math.round(at));
          },
          { target: list.current, offset: [`start ${eye}`, `end ${eye}`] }
        )
      );
    });
    return () => {
      gone = true;
      cancel();
      undo.forEach((f) => f());
    };
  }, []);

  return (
    <section ref={section} className="process on-soil" id="process">
      <div className="wrap process__grid">
        <div className="process__scene">
          <canvas ref={canvas} role="img" aria-label={p.sceneAlt} />
        </div>
        <div className="process__text">
          <h2>{p.title}</h2>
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
      </div>
      <GroundEdge side="up" tone="var(--soil-3)" />
      <VideoDialog open={video} onClose={() => setVideo(false)} />
    </section>
  );
}
