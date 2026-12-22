/* Презентации о применении. Слайд грузится, когда до него дошли. */
import { useEffect, useState } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import type { Product } from "../../utils/packs";
import { Icon } from "../eko/Icon";
import { Dialog } from "./Dialog";

const DECKS: Record<Product, { count: number; url: (n: number) => string }> = {
  bio: { count: 9, url: (n) => `/images/presentations/biogumus/slide_${n}.webp` },
  nano: { count: 22, url: (n) => `/images/optimized/presentations/nanoecoverm/slide_${n}.webp` },
};

export function SlidesDialog({ product, open, onClose }: { product: Product; open: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const e = t.eko.products;
  const deck = DECKS[product];
  const [i, setI] = useState(1);
  const go = (d: number) => setI((v) => Math.max(1, Math.min(deck.count, v + d)));
  const title = product === "bio" ? e.presGranuleTitle : e.presLiquidTitle;

  useEffect(() => setI(1), [product]);
  useEffect(() => {
    if (!open) return;
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "ArrowRight") setI((v) => Math.min(deck.count, v + 1));
      if (ev.key === "ArrowLeft") setI((v) => Math.max(1, v - 1));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, deck.count]);

  return (
    <Dialog open={open} onClose={onClose} label={title} className="dialog--wide">
      <h2 className="dialog__title">{title}</h2>
      {open && <img className="slide" src={deck.url(i)} alt={`${e.slide} ${i}`} width={1280} height={720} />}
      <div className="slide__nav">
        <button type="button" className="btn btn--line btn--sm" onClick={() => go(-1)} disabled={i === 1} aria-label={t.site.products.prev}>
          <Icon name="chevL" size={20} />
        </button>
        <span aria-live="polite">
          {e.slide} {i}/{deck.count}
        </span>
        <button type="button" className="btn btn--line btn--sm" onClick={() => go(1)} disabled={i === deck.count} aria-label={t.site.products.next}>
          <Icon name="chevR" size={20} />
        </button>
      </div>
    </Dialog>
  );
}
