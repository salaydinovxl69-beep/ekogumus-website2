/* Полоса дёрна или рыхлой земли на стыке двух блоков */
import { Scene } from "./Scene";

export function Strip({ name, className = "", wind }: { name: "turf" | "edge"; className?: string; wind?: number }) {
  return <Scene name={name} alt="" sizes="(max-width: 900px) 640px, 100vw" className={`strip strip--${name} ${className}`} wind={wind} />;
}
