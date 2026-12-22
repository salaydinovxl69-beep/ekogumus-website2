/* Снимок 3D-сцены (scripts/scenes). Картинка есть сразу в HTML; ветер
   подключается позже и только там, где движение не отключено. */
import { useEffect, useRef, type ReactNode } from "react";
import scenes from "../../../utils/scenes.json";
import { calm } from "../PageLink";
import { whenIdle, whenNear } from "../whenIdle";

export type SceneName = keyof typeof scenes;
type Entry = { w: number[]; size: number[]; ground?: number; wind?: number; soil?: number };
export const scene = (name: SceneName) => scenes[name] as Entry;
const url = (name: string, w: number, ext: string) => `/images/scenes/${name}-${w}.${ext}`;
const set = (name: SceneName, ext: string) => scene(name).w.map((w) => `${url(name, w, ext)} ${w}w`).join(", ");
/** Где вместо широкого кадра берётся телефонный */
export const PHONE = "(max-width: 860px)";
export const SMALL = "(max-width: 520px)";

/** Экономия трафика или отключённое движение: остаётся неподвижная картинка */
export const still = () => calm() || !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

interface Props {
  name: SceneName;
  alt: string;
  sizes: string;
  /** Отдельный кадр для телефона */
  phone?: SceneName;
  phoneSizes?: string;
  phoneMedia?: string;
  eager?: boolean;
  className?: string;
  /** Размах ветра; без него сцена неподвижна */
  wind?: number;
  /** Имена снимка без упаковки и маски упаковки */
  pinned?: boolean;
  children?: ReactNode;
}

export function Scene({ name, alt, sizes, phone, phoneSizes = "100vw", phoneMedia = PHONE, eager, className = "", wind, pinned, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { w, size } = scene(name);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !wind || still()) return;
    let undo = () => {};
    let gone = false;
    const start = async () => {
      const { createWind, cutOf } = await import("../../../lib/scene/wind");
      if (gone) return;
      const img = box.current!.querySelector("img")!;
      const now = phone && window.matchMedia(phoneMedia).matches ? phone : name;
      const info = scene(now);
      const src = img.currentSrc || img.src;
      // доля сцены, которую рисует холст: всё над землёй и чуть ниже
      box.current!.style.setProperty("--cut", `${(cutOf(info.ground!) * 100).toFixed(3)}%`);
      undo = createWind(el, {
        image: pinned ? src.replace(now, now.replace(/^hero/, "hero-wind")) : src,
        cover: pinned ? info.wind : 1,
        ground: info.ground!,
        ratio: info.size[0] / info.size[1],
        amp: wind,
        pin: pinned ? { image: src, mask: `/images/scenes/${now.replace(/^hero/, "hero-mask")}.webp` } : undefined,
        onReady: () => box.current?.setAttribute("data-wind", ""),
        onStop: () => box.current?.removeAttribute("data-wind"),
      });
    };
    let cancelIdle = () => {};
    const cancel = whenNear(box.current!, () => (cancelIdle = whenIdle(start)), "200px");
    return () => {
      gone = true;
      cancel();
      cancelIdle();
      undo();
    };
  }, [name, phone, phoneMedia, wind, pinned]);

  return (
    <div ref={box} className={`scene ${className}`}>
      <picture>
        {phone && <source media={phoneMedia} type="image/avif" srcSet={set(phone, "avif")} sizes={phoneSizes} width={scene(phone).size[0]} height={scene(phone).size[1]} />}
        {phone && <source media={phoneMedia} type="image/webp" srcSet={set(phone, "webp")} sizes={phoneSizes} width={scene(phone).size[0]} height={scene(phone).size[1]} />}
        <source type="image/avif" srcSet={set(name, "avif")} sizes={sizes} />
        <img
          src={url(name, w[0], "webp")}
          srcSet={set(name, "webp")}
          sizes={sizes}
          width={size[0]}
          height={size[1]}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          {...(eager ? { fetchpriority: "high" } : null)}
          decoding="async"
          draggable={false}
        />
      </picture>
      {wind && <canvas ref={canvas} aria-hidden="true" />}
      {children}
    </div>
  );
}
