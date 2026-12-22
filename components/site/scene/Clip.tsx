/* Беззвучный ролик из 3D-сцены. Файл качается, только когда блок подошёл к
   экрану, и играет, только пока он виден и нужен (on). */
import { useEffect, useRef } from "react";
import { PHONE, still } from "./Scene";
import { whenIdle, whenNear } from "../whenIdle";

/* Хостинг не отдаёт файлы по частям (Range), а Safari без этого видео не играет.
   Ролики лёгкие, поэтому берём файл целиком и играем его из памяти. */
async function media(url: string, type: string, signal: AbortSignal) {
  const file = await fetch(url, { signal });
  return URL.createObjectURL(new Blob([await file.arrayBuffer()], { type }));
}

interface Props {
  name: string;
  loop?: boolean;
  /** Показывать ли сейчас; ролик без повтора при каждом включении идёт сначала */
  on?: boolean;
  /** Можно ли уже качать: этапы «Пути листа» грузятся по очереди */
  load?: boolean;
  /** За сколько до экрана начинать загрузку */
  margin?: string;
  phoneMedia?: string;
  className?: string;
}

export function Clip({ name, loop, on = true, load = true, margin = "300px", phoneMedia = PHONE, className }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const seen = useRef(false);
  const want = useRef(on);

  useEffect(() => {
    const v = ref.current!;
    if (!load || still()) return;
    v.muted = true;
    const stop = new AbortController();
    let link = "";
    let cancelIdle = () => {};
    const start = async () => {
      const file = `/video/scenes/${name}${window.matchMedia(phoneMedia).matches ? "-m" : ""}`;
      const av1 = v.canPlayType('video/webm; codecs="av01.0.05M.08"') === "probably";
      link = await media(av1 ? `${file}.webm` : `${file}.mp4`, av1 ? "video/webm" : "video/mp4", stop.signal);
      if (stop.signal.aborted) return URL.revokeObjectURL(link);
      v.src = link;
      v.preload = "auto";
      v.load();
    };
    // не скачалось — остаётся неподвижный кадр
    const cancel = whenNear(v, () => (cancelIdle = whenIdle(() => void start().catch(() => {}))), margin);
    const ready = () => (v.dataset.on = "");
    v.addEventListener("loadeddata", ready);
    // ролик без повтора ждёт, пока сцена откроется хотя бы наполовину
    const part = loop ? 0 : 0.5;
    const watch = new IntersectionObserver(
      ([e]) => {
        seen.current = e.isIntersecting && e.intersectionRatio >= part;
        if (seen.current && want.current && !v.ended) v.play().catch(() => {});
        else if (!e.isIntersecting) v.pause();
      },
      { threshold: [0, part] }
    );
    watch.observe(v);
    const canplay = () => seen.current && want.current && !v.ended && v.play().catch(() => {});
    v.addEventListener("canplay", canplay);
    return () => {
      stop.abort();
      cancel();
      cancelIdle();
      watch.disconnect();
      v.removeEventListener("loadeddata", ready);
      v.removeEventListener("canplay", canplay);
      v.pause();
      v.removeAttribute("src");
      v.load();
      URL.revokeObjectURL(link);
    };
  }, [name, loop, load, margin, phoneMedia]);

  useEffect(() => {
    const v = ref.current!;
    want.current = on;
    if (on) {
      if (!v.src) return;
      if (!loop) v.currentTime = 0;
      // сначала сцена проявляется, потом начинается движение
      const id = setTimeout(() => seen.current && v.play().catch(() => {}), loop ? 0 : 300);
      return () => clearTimeout(id);
    }
    // сцена ещё растворяется — останавливаем после перехода
    const id = setTimeout(() => v.pause(), 900);
    return () => clearTimeout(id);
  }, [on, loop]);

  return <video ref={ref} className={className} loop={loop} muted playsInline preload="none" disablePictureInPicture tabIndex={-1} aria-hidden="true" />;
}
