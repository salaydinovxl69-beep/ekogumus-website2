/* Числа для скрытой QR-страницы — общие для обоих языков (подписи в content.ts).
   Источники: протоколы испытаний NANOECOVERM SB-0255-948/26 и SB-0373-9/26
   от 12.05.2026 (результат и норма Uz TR 729-2020), инфографика NANOECOVERM
   (нормы, расход, цены), сайт (состав и цены BIOGUMUS). Менять только по документам. */

export type LabNorm =
  | { type: "min"; value: number } // не менее
  | { type: "max"; value: number } // не более
  | { type: "range"; from: number; to: number };

export interface LabRow {
  id: string;
  value: number;
  unit: "%" | "";
  norm: LabNorm;
}

/** NANOECOVERM: результаты сертификационных испытаний и нормы Uz TR 729-2020. */
export const NANO_LAB: LabRow[] = [
  { id: "organic", value: 54, unit: "%", norm: { type: "min", value: 43.45 } },
  { id: "dry", value: 35, unit: "%", norm: { type: "min", value: 30 } },
  { id: "ash", value: 12.9, unit: "%", norm: { type: "max", value: 13 } },
  { id: "n", value: 3.8, unit: "%", norm: { type: "min", value: 3 } },
  { id: "p", value: 3.2, unit: "%", norm: { type: "min", value: 3 } },
  { id: "k", value: 3.5, unit: "%", norm: { type: "min", value: 3 } },
  { id: "humic", value: 4, unit: "%", norm: { type: "min", value: 1.4 } },
  { id: "cao", value: 5, unit: "%", norm: { type: "min", value: 1 } },
  { id: "mgo", value: 2.2, unit: "%", norm: { type: "min", value: 2 } },
  { id: "fe", value: 1.53, unit: "%", norm: { type: "min", value: 1.5 } },
  { id: "mn", value: 0.52, unit: "%", norm: { type: "min", value: 0.5 } },
  { id: "zn", value: 0.51, unit: "%", norm: { type: "min", value: 0.5 } },
  { id: "cu", value: 0.51, unit: "%", norm: { type: "min", value: 0.5 } },
  { id: "ph", value: 6.51, unit: "", norm: { type: "range", from: 6, to: 8 } },
];

export interface RangeRow {
  id: string;
  from: number;
  to: number;
}

/** BIOGUMUS: диапазоны с сайта. Две шкалы — основа (0–100%) и элементы питания (0–6%). */
export const BIO_BASE: RangeRow[] = [
  { id: "organicSubst", from: 55, to: 65 },
  { id: "moisture", from: 40, to: 45 },
  { id: "humus", from: 28, to: 45 },
  { id: "ash", from: 35, to: 40 },
];
export const BIO_NUTRIENTS: RangeRow[] = [
  { id: "ca", from: 4, to: 6 },
  { id: "n", from: 1.5, to: 4.8 },
  { id: "p", from: 2.1, to: 3.5 },
  { id: "k", from: 2.3, to: 3.4 },
  { id: "fe", from: 0.6, to: 2.5 },
  { id: "mg", from: 0.6, to: 2.3 },
];

/** NANOECOVERM: нормы применения (препарат / вода), из инфографики. */
export const NANO_USAGE = [
  { id: "grain", prep: [15, 20], water: 600, unit: "l" },
  { id: "drip", prep: [4, 5], water: 1000, unit: "l" },
  { id: "potato", prep: [4, 4], water: 100, unit: "l" },
  { id: "small", prep: [0.4, 0.5], water: 10, unit: "ml" },
] as const;

/** Расход на 1 га за обработку и цены за литр (инфографика). */
export const NANO_DOSE_PER_HA: [number, number] = [7, 10];
export const NANO_PRICE = { cash: 30000, transfer: 40000 };
/** Цикл по инфографике: 630–900 тыс. сум/га = 3 обработки по 210–300 тыс. */
export const NANO_TREATMENTS_PER_CYCLE = 3;
export const NANO_CANISTERS = [1, 5, 10, 20];

/** BIOGUMUS: фасовки и цены с сайта. */
export const BIO_PACKS = [
  { kg: 1, price: 6500 },
  { kg: 1.5, price: 8500 },
  { kg: 2, price: 13000 },
  { kg: 2.5, price: 14500 },
  { kg: 3, price: 16500 },
  { kg: 7, price: 33000 },
  { kg: 10, price: 48000 },
  { kg: 20, price: 93000 },
];

export const CERT_NUMBERS = [1, 2, 3, 4, 5, 7, 8, 9, 10, 15];
/** Видео о NANOECOVERM на YouTube, в порядке владельца; short — вертикальные Shorts. */
export const NANO_VIDEOS: { id: string; short: boolean }[] = [
  { id: "IjuGW9Gm5R4", short: false },
  { id: "T3vAHqCfsH8", short: true },
  { id: "kBv2ZT0vRys", short: true },
  { id: "9rT_ryID0ws", short: false },
  { id: "rBanWwJ09YU", short: false },
  { id: "DNhk_pNPefk", short: false },
];
