/* Сколько канистр привезут: каждая канистра — одна настоящая. Те, что могут не
   понадобиться (верхняя граница нормы), полупрозрачные. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cutoutRatio, cutoutUrl } from "./Cutout";

const MAX = 150;
const RATIO = cutoutRatio("Nano_10");
const ROW = 0.5; // насколько задний ряд выглядывает из-за переднего

/** Наибольшая высота канистры, при которой все помещаются, и сколько их в ряду */
function fit(n: number, w: number, h: number) {
  let best = [0, 1];
  for (let rows = 1; rows <= 10; rows++) {
    const cols = Math.ceil(n / rows);
    const size = Math.min(216, h / (1 + ROW * (rows - 1)), w / (cols * RATIO));
    if (size > best[0]) best = [size, cols];
  }
  return best;
}

export function Canisters({ sure, maybe }: { sure: number; maybe: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState<[number, number]>([1144, 250]);
  const prev = useRef(0);
  const n = Math.min(MAX, maybe);
  const [size, cols] = fit(Math.max(1, n), ...area);
  const from = prev.current;
  useEffect(() => {
    prev.current = n;
  }, [n]);
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setArea([e.contentRect.width, e.contentRect.height]));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} className="cans" aria-hidden="true" style={{ "--h": `${Math.floor(size)}px`, "--r": RATIO, "--cols": cols, "--row": ROW } as CSSProperties}>
      <div>
      {Array.from({ length: n }, (_, i) => (
        <img
          key={i}
          src={cutoutUrl("Nano_10", 240, "avif")}
          alt=""
          width={162}
          height={240}
          loading="lazy"
          draggable={false}
          data-maybe={i >= sure || undefined}
          style={{ zIndex: n - i, animationDelay: `${Math.min(24, Math.max(0, i - from)) * 22}ms` }}
        />
      ))}
      </div>
      {maybe > MAX && <b>+{maybe - MAX}</b>}
    </div>
  );
}
