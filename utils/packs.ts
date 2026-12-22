/* Упаковки для полки и окна заказа. Цены BIOGUMUS — из общего источника
   (utils/qr/data.ts), NANOECOVERM — по цене за литр оттуда же. */
import type { CutoutName } from "../components/site/Cutout";
import { BIO_PACKS, NANO_PRICE } from "./qr/data";
import type { Language } from "./i18n";

export type Product = "bio" | "nano";

export interface Pack {
  size: number;
  price: number;
  image: CutoutName;
}

export const PACKS: Record<Product, Pack[]> = {
  bio: BIO_PACKS.map((p) => ({ size: p.kg, price: p.price, image: `Eco_${p.kg}` as CutoutName })),
  nano: [
    { size: 1, price: NANO_PRICE.cash, image: "Nano_1" },
    { size: 5, price: NANO_PRICE.cash * 5, image: "Nano_10" },
    { size: 10, price: NANO_PRICE.cash * 10, image: "Nano_10" },
  ],
};

/** 16500 → «16 500» (неразрывный пробел) */
export const money = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

/** Десятичная запятая в русском и узбекском, точка — в английском */
export const num = (n: number, lang: Language, digits = 1) => {
  const s = String(Number(n.toFixed(digits)));
  return lang === "en" ? s : s.replace(".", ",");
};
