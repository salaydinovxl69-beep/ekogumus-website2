/* Полка: все упаковки стоят в ряд в реальных пропорциях (высота — кубический
   корень из веса). Выбор — обычные радиокнопки: работает клавиатура. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../../contexts/LanguageContext";
import { useOrder } from "../../contexts/OrderContext";
import { PACKS, money, num, type Product } from "../../utils/packs";
import { Cutout } from "./Cutout";
import { PageLink } from "./PageLink";

const NAMES: Record<Product, string> = { bio: "BIOGUMUS", nano: "NANOECOVERM" };
const START: Record<Product, number> = { bio: 4, nano: 2 };
/* Канистра меньше мешка при том же объёме, поэтому у жидкого своя шкала */
const SCALE: Record<Product, number> = { bio: 1, nano: 1.12 };

interface Props {
  product: Product;
  onProduct: (p: Product) => void;
  /** Показать ссылку на страницу «Состав и применение» */
  more?: boolean;
  head: 1 | 2;
  title: string;
  sub?: string;
}

export function Shelf({ product, onProduct, more, head, title, sub }: Props) {
  const { t, language } = useLanguage();
  const openOrder = useOrder();
  const s = t.site.shelf;
  const [picked, setPicked] = useState(START);
  const row = useRef<HTMLDivElement>(null);
  const H = `h${head}` as "h1" | "h2";
  // объём растёт как куб высоты — мешки на полке соразмерны весу
  const tall = (size: number) => Math.round(300 * Math.cbrt(size / 20) * SCALE[product]);
  const Sub = `h${head + 1}` as "h2" | "h3";

  const packs = PACKS[product];
  const index = picked[product];
  const pack = packs[index];
  const unit = product === "bio" ? t.eko.weightUnit : t.eko.volumeUnit;
  const label = (size: number) => `${num(size, language)}\u00a0${unit}`;
  const per = pack.price / pack.size;
  const base = packs[0].price / packs[0].size;
  const save = Math.round((1 - per / base) * 100);
  const text =
    product === "bio" ? t.products.productCards.products[index].description : t.products.liquidFertilizers.products[index].description;
  const full = `${NAMES[product]} ${label(pack.size)}`;

  /* На телефоне полка длиннее экрана: выбранная упаковка всегда в середине */
  useEffect(() => {
    const el = row.current;
    const on = el?.querySelector<HTMLElement>("input:checked")?.parentElement;
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "auto" });
  }, [product]);

  return (
    <div className="shelf">
      <div className="wrap shelf__head">
        <div>
          <H>{title}</H>
          {sub && <p className="lead">{sub}</p>}
        </div>
        <fieldset className="tabs">
          <legend className="sr">{s.productLabel}</legend>
          {(["bio", "nano"] as Product[]).map((p) => (
            <label key={p}>
              <input type="radio" name="product" checked={p === product} onChange={() => onProduct(p)} />
              <span>
                <b>{NAMES[p]}</b>
                {p === "bio" ? s.granule : s.liquid}
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="shelf__board" ref={row}>
        <fieldset key={product} className="shelf__row">
          <legend className="sr">{s.packLabel}</legend>
          {packs.map((p, i) => (
            <label key={p.size} style={{ "--k": (Math.cbrt(p.size / 20) * SCALE[product]).toFixed(3), "--i": i } as CSSProperties}>
              <input
                type="radio"
                name="pack"
                checked={i === index}
                onChange={(e) => {
                  setPicked((v) => ({ ...v, [product]: i }));
                  e.currentTarget.parentElement?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
                }}
              />
              <Cutout name={p.image} alt="" height={tall(p.size)} phone={Math.round(tall(p.size) * 0.71)} />
              <span className="shelf__tag">{label(p.size)}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div className="shelf__ground">
        <div className="wrap shelf__info" aria-live="polite">
          <div className="shelf__name">
            <Sub>{full}</Sub>
            <p>{text}.</p>
          </div>
          <div className="shelf__price" key={full}>
            <p className="shelf__sum">
              {money(pack.price)} <small>{t.eko.currency}</small>
            </p>
            <p>
              {money(per)} {product === "bio" ? s.perKg : s.perL}
            </p>
            {product === "bio" && save > 0 && <p className="shelf__save">{s.save.replace("{n}", String(save))}</p>}
          </div>
          <div className="shelf__act">
            <button
              type="button"
              className="btn btn--sun"
              onClick={() => openOrder({ title: full, price: `${money(pack.price)} ${t.eko.currency}`, image: pack.image })}
            >
              {t.site.order}
            </button>
            {more && (
              <PageLink className="link" to={product === "nano" ? "/products?p=nano" : "/products"}>
                {s.more}
              </PageLink>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Продукт из адреса: /products?p=nano. Читаем после гидратации, чтобы совпасть с HTML. */
export function useProduct() {
  const { search } = useLocation();
  const [product, setProduct] = useState<Product>("bio");
  useEffect(() => {
    if (new URLSearchParams(search).get("p") === "nano") setProduct("nano");
  }, [search]);
  return [product, setProduct] as const;
}
