/* Скрытая страница для QR-кода с визитки (/p/<QR_SLUG>): вся информация о
   NANOECOVERM и BIOGUMUS — компактно: переключатель продукта, раскрывающиеся
   блоки, графики и калькулятор. Не входит в меню и sitemap, noindex.
   Свой переключатель языка: русский и узбекский (кириллица). */
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type ImgHTMLAttributes, type ReactNode } from "react";
import { Icon } from "../components/eko/Icon";
import { Slot } from "../components/eko/primitives";
import { BrandLogo } from "../components/eko/BrandLogo";
import { Counter } from "../components/eko/Reveal";
import { QIcon } from "../components/qr/QrIcons";
import {
  BagScene,
  CanistersScene,
  CertScene,
  FieldScene,
  FlaskScene,
  HeroScene,
  MixTankScene,
  MoleculeScene,
  NanoScene,
  PlantScene,
  ProcessScene,
  WormScene,
} from "../components/qr/QrArt";
import { optimizedSources } from "../utils/img";
import { QR_CONTENT, type QrContent, type QrLang } from "../utils/qr/content";
import {
  BIO_BASE,
  BIO_NUTRIENTS,
  BIO_PACKS,
  CERT_NUMBERS,
  NANO_DOSE_PER_HA,
  NANO_LAB,
  NANO_PRICE,
  NANO_TREATMENTS_PER_CYCLE,
  NANO_USAGE,
  NANO_VIDEOS,
  type LabRow,
  type RangeRow,
} from "../utils/qr/data";
import {
  EMAIL,
  PHONE,
  PHONE2,
  PHONE_RAW,
  TELEGRAM,
  TELEGRAM_URL,
  YANDEX_MAP_ROUTE_URL,
  YOUTUBE_URL,
} from "../utils/contacts";

const LANG_KEY = "ekogumus-qr-lang";
/* Иконки карточек «Какие проблемы решает»: расходы, отдача, почва, стресс */
const PROBLEM_ICONS = ["coins", "drop", "alert", "sun"];
const PHONE2_RAW = "+998906344575";

/* Числа без toLocaleString: одинаково при пререндере и в браузере */
const NBSP = " ";
const fmtInt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
const fmtNum = (n: number) => String(n).replace(".", ",");
const fmtRange = (a: number, b: number, f = fmtNum) => (a === b ? f(a) : `${f(a)}–${f(b)}`);
function fmtMoney(n: number, ui: QrContent["ui"]) {
  if (n >= 1_000_000) return `${fmtNum(Math.round(n / 100_000) / 10)}${NBSP}${ui.million}`;
  if (n >= 1000) return `${fmtInt(Math.round(n / 1000))}${NBSP}${ui.thousand}`;
  return fmtInt(n);
}

/* Фирменные знаки для кнопок Telegram и YouTube */
const TG_PLANE =
  "M54.3 118.8c35-15.2 58.3-25.3 70-30.2 33.3-13.9 40.3-16.3 44.8-16.4 1 0 3.2.2 4.7 1.4 1.2 1 1.5 2.3 1.7 3.3s.4 3.1.2 4.7c-1.8 19-9.6 65.1-13.6 86.3-1.7 9-5 12-8.2 12.3-7 .6-12.3-4.6-19-9-10.6-6.9-16.5-11.2-26.8-18-11.9-7.8-4.2-12.1 2.6-19.1 1.8-1.8 32.5-29.8 33.1-32.3.1-.3.1-1.5-.6-2.1-.7-.6-1.7-.4-2.5-.2-1.1.2-17.9 11.4-50.6 33.5-4.8 3.3-9.1 4.9-13 4.8-4.3-.1-12.5-2.4-18.7-4.4-7.5-2.4-13.5-3.7-13-7.9.3-2.2 3.3-4.4 8.9-6.7z";
function TgLogo({ size = 22 }: { size?: number }) {
  return (
    <svg className="brandlogo" width={size} height={size} viewBox="0 0 240 240" aria-hidden="true" focusable="false">
      <circle cx="120" cy="120" r="120" fill="#fff" />
      <path d={TG_PLANE} fill="#229ED9" />
    </svg>
  );
}
function YtLogo({ size = 22 }: { size?: number }) {
  return (
    <svg className="brandlogo" width={size} height={size} viewBox="0 0 28 20" aria-hidden="true" focusable="false">
      <path d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5c.6-2.2.6-6.9.6-6.9s0-4.7-.6-6.9z" fill="#fff" />
      <path d="M11.2 14.3 18.4 10l-7.2-4.3z" fill="#E62117" />
    </svg>
  );
}

/* Страница уже «ожила» — дальше анимируем то, что открывается/переключается */
let hydrated = false;

/* ---------- Раскрывающийся блок; play — пора проигрывать анимации графиков ---------- */
const PlayCtx = createContext(true);
const usePlay = () => useContext(PlayCtx);

/* Открытым может быть только один блок на странице. При открытии другого прежний плавно
   схлопывается, новый раскрывается, а страница одним плавным движением приводит новый блок
   в середину экрана. */
type AccGroup = { open: string | null; toggle: (k: string, el: HTMLElement | null) => void };
const AccCtx = createContext<AccGroup>({ open: null, toggle: () => {} });
const DEFAULT_ACC = { nano: "lab", bio: "effects" } as const;

/** BIOGUMUS временно скрыт: без переключателя продуктов страница показывает только
 *  NANOECOVERM. Чтобы вернуть BIOGUMUS, поставить true. */
const SHOW_BIO: boolean = false;

const prefersReduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const easeInOut = (p: number) => -(Math.cos(Math.PI * p) - 1) / 2; // мягкий разгон и торможение

/** Где на экране должен стоять верх блока: по центру видимой области (между шапкой с
 *  переключателем и нижней панелью), а если блок выше неё — сразу под шапкой.
 *  Считается по высоте, которую блок будет иметь после раскрытия, поэтому цель не «плывёт». */
function centerOffset(el: HTMLElement) {
  const h = (sel: string) => document.querySelector(sel)?.getBoundingClientRect().height ?? 0;
  const top = h(".qr-top") + h(".qswitch");
  const avail = window.innerHeight - h(".qbar") - top;
  const head = el.querySelector<HTMLElement>(".qa__h")?.offsetHeight ?? 0;
  const body = el.querySelector<HTMLElement>(".qa__in")?.scrollHeight ?? 0;
  const height = Math.max(el.getBoundingClientRect().height, head + body + 2);
  return height <= avail - 16 ? top + (avail - height) / 2 : top + 8;
}

/** Плавная прокрутка к блоку, пока соседние блоки меняют высоту. В начале заголовок
 *  остаётся на месте (даже если выше схлопывается большой блок), к концу блок — в центре.
 *  Цель пересчитывается каждый кадр, поэтому движение без рывков и заканчивается точно. */
let stopGlide: (() => void) | null = null;
function glideTo(el: HTMLElement) {
  stopGlide?.();
  const html = document.documentElement;
  const sb = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto"; // иначе каждый шаг превращается в отдельную «smooth»-прокрутку
  const startY = window.scrollY;
  const top0 = el.getBoundingClientRect().top + startY;
  const dur = prefersReduced() ? 0 : 750;
  const t0 = performance.now();
  let raf = 0;
  let timer = 0;
  let offset: number | null = null;
  const stop = () => {
    cancelAnimationFrame(raf);
    window.clearTimeout(timer);
    html.style.scrollBehavior = sb;
    removeEventListener("wheel", stop);
    removeEventListener("touchstart", stop);
    removeEventListener("keydown", stop);
    stopGlide = null;
  };
  // пользователь сам начал листать — не мешаем
  addEventListener("wheel", stop, { passive: true });
  addEventListener("touchstart", stop, { passive: true });
  addEventListener("keydown", stop);
  const step = (now: number) => {
    const p = dur ? Math.min(1, (now - t0) / dur) : 1;
    const docTop = el.getBoundingClientRect().top + window.scrollY;
    const keep = startY + (docTop - top0);
    if (offset === null) offset = centerOffset(el);
    const target = docTop - offset;
    window.scrollTo(0, Math.max(0, keep + (target - keep) * easeInOut(p)));
    if (p < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  if (dur) raf = requestAnimationFrame(step);
  else timer = window.setTimeout(() => step(performance.now()), 100); // без анимаций — один прыжок, когда раскладка устоялась
  stopGlide = stop;
}

function useAccGroup(initial: string | null) {
  const [open, setOpen] = useState<string | null>(initial);
  const openRef = useRef(open);
  openRef.current = open;

  const toggle = useCallback((k: string, el: HTMLElement | null) => {
    if (openRef.current === k) {
      stopGlide?.();
      setOpen(null);
      return;
    }
    setOpen(k);
    if (el) glideTo(el);
  }, []);

  useEffect(() => () => stopGlide?.(), []);

  const value = useMemo<AccGroup>(() => ({ open, toggle }), [open, toggle]);
  return { setOpen, value };
}

/** Был ли раздел хоть раз открыт. Картинки в свёрнутых разделах грузятся только после первого
 *  открытия: иначе браузер скачивает их сразу при заходе (превью видео и сертификаты — ~0,5 МБ). */
const SeenCtx = createContext(true);
function LazyImg(props: ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line jsx-a11y/alt-text -- alt приходит в props
  return useContext(SeenCtx) ? <img {...props} /> : null;
}

function Acc({ k, title, icon, children }: { k: string; title: string; icon: string; children: ReactNode }) {
  const id = useId();
  const group = useContext(AccCtx);
  const root = useRef<HTMLDivElement>(null);
  const open = group.open === k;
  const [play, setPlay] = useState(open && !hydrated);
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true); // в том же рендере, что и открытие, — высота раздела известна сразу

  useEffect(() => {
    if (!open) {
      setPlay(false);
      return;
    }
    if (play) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setPlay(true)));
    return () => cancelAnimationFrame(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div ref={root} className={`qa ${open ? "qa--open" : ""} ${open && play ? "qa--play" : ""}`}>
      <h3 className="qa__h">
        <button type="button" className="qa__btn" aria-expanded={open} aria-controls={id + "p"} id={id + "b"} onClick={() => group.toggle(k, root.current)}>
          <span className="qa__ic">
            <QIcon name={icon} size={26} />
          </span>
          <span className="qa__t">{title}</span>
          <span className="qa__chev" aria-hidden="true">
            <Icon name="plus" size={18} />
          </span>
        </button>
      </h3>
      <div className="qa__p" id={id + "p"} role="region" aria-labelledby={id + "b"} {...(open ? {} : { inert: "" })}>
        <div className="qa__in">
          <SeenCtx.Provider value={seen}>
            <PlayCtx.Provider value={play}>{children}</PlayCtx.Provider>
          </SeenCtx.Provider>
        </div>
      </div>
    </div>
  );
}

/* ---------- Графики ---------- */

/** NANOECOVERM: результат испытания против нормы — список-метр, у каждой строки своя шкала. */
function LabMeters({ c }: { c: QrContent }) {
  const play = usePlay();
  const normText = (r: LabRow) =>
    r.norm.type === "min"
      ? `${c.ui.normMin} ${fmtNum(r.norm.value)}${r.unit}`
      : r.norm.type === "max"
        ? `${c.ui.normMax} ${fmtNum(r.norm.value)}${r.unit}`
        : `${c.ui.normRange} ${fmtNum(r.norm.from)}–${fmtNum(r.norm.to)}`;
  return (
    <div className={`qc ${play ? "qc--play" : ""}`}>
      <div className="qc-legend" aria-hidden="true">
        <span><i className="qc-key qc-key--bar" /> {c.ui.legendResult}</span>
        <span><i className="qc-key qc-key--tick" /> {c.ui.legendNorm}</span>
      </div>
      <ul className="qm">
        {NANO_LAB.map((r, i) => {
          const ref = r.norm.type === "range" ? 14 : Math.max(r.value, r.norm.value) * 1.25;
          const w = (r.value / ref) * 100;
          const label = c.nano.lab.labels[r.id];
          return (
            <li className="qm__row" key={r.id} tabIndex={0} aria-label={`${label}: ${fmtNum(r.value)}${r.unit}, ${normText(r)}`}>
              <span className="qm__name">
                {label}
                <small>{normText(r)}</small>
              </span>
              <span className="qm__track" aria-hidden="true">
                {r.norm.type === "range" && (
                  <span className="qm__band" style={{ left: `${(r.norm.from / ref) * 100}%`, width: `${((r.norm.to - r.norm.from) / ref) * 100}%` }} />
                )}
                <span className="qm__bar" style={{ width: `${w}%`, transitionDelay: `${i * 45}ms` }} />
                {r.norm.type !== "range" && <span className="qm__tick" style={{ left: `${(r.norm.value / ref) * 100}%` }} />}
              </span>
              <span className="qm__val">
                {fmtNum(r.value)}
                {r.unit}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** BIOGUMUS: диапазоны значений на общей шкале. */
function RangeChart({ rows, labels, max, ticks, title }: { rows: RangeRow[]; labels: Record<string, string>; max: number; ticks: number[]; title: string }) {
  const play = usePlay();
  return (
    <figure className={`qc qr-range ${play ? "qc--play" : ""}`}>
      <figcaption className="qr-range__t">{title}</figcaption>
      <ul className="qm">
        {rows.map((r, i) => (
          <li className="qm__row" key={r.id} tabIndex={0} aria-label={`${labels[r.id]}: ${fmtRange(r.from, r.to)}%`}>
            <span className="qm__name">{labels[r.id]}</span>
            <span className="qm__track qm__track--grid" aria-hidden="true">
              {ticks.map((t) => (
                <span key={t} className="qm__grid" style={{ left: `${(t / max) * 100}%` }} />
              ))}
              <span
                className="qm__bar qm__bar--range"
                style={{ left: `${(r.from / max) * 100}%`, width: `${((r.to - r.from) / max) * 100}%`, transitionDelay: `${i * 50}ms` }}
              />
            </span>
            <span className="qm__val">{fmtRange(r.from, r.to)}%</span>
          </li>
        ))}
      </ul>
      <div className="qm__axis" aria-hidden="true">
        <span />
        <span className="qm__axis-scale">
          {ticks.map((t) => (
            <span key={t} style={{ left: `${(t / max) * 100}%` }}>
              {t}
            </span>
          ))}
        </span>
        <span />
      </div>
    </figure>
  );
}

/** Анимация: частица → 100 нм → клетка растения. */
function NanoAnim({ c }: { c: QrContent }) {
  return (
    <div className="qn">
      <NanoScene label={`${c.nano.anim.join(" → ")}. ${c.nano.animText}`} />
      <div className="qn__cap" aria-hidden="true">
        <span>{c.nano.anim[0]}</span>
        <span>{c.nano.anim[1]}</span>
        <span>{c.nano.anim[2]}</span>
      </div>
      <p className="qn__text">{c.nano.animText}</p>
    </div>
  );
}

function Chips<T extends string | number>({ items, value, onChange, render, label }: { items: T[]; value: T; onChange: (v: T) => void; render: (v: T) => ReactNode; label: string }) {
  return (
    <div className="qchips" role="radiogroup" aria-label={label}>
      {items.map((it) => (
        <button key={String(it)} type="button" role="radio" aria-checked={it === value} className={`qchip ${it === value ? "qchip--on" : ""}`} onClick={() => onChange(it)}>
          {render(it)}
        </button>
      ))}
    </div>
  );
}

/** Нормы применения: выбор культуры → доза, вода и концентрация раствора. */
function UsagePicker({ c }: { c: QrContent }) {
  const [id, setId] = useState<string>(NANO_USAGE[0].id);
  const u = NANO_USAGE.find((x) => x.id === id)!;
  const prepL = u.prep.map((p) => p) as [number, number];
  const conc = prepL.map((p) => (p / u.water) * 100) as [number, number];
  const prepText = u.unit === "ml" ? `${fmtRange(u.prep[0] * 1000, u.prep[1] * 1000, fmtInt)}${NBSP}мл` : `${fmtRange(u.prep[0], u.prep[1])}${NBSP}${c.ui.liters}`;
  const max = 5;
  return (
    <div>
      <Chips label={c.ui.chooseCulture} items={NANO_USAGE.map((x) => x.id)} value={id} onChange={setId} render={(v) => c.nano.usage.labels[v]} />
      <MixTankScene label={c.ui.art.mix} tint={(conc[0] + conc[1]) / 2 / max} />
      <div className="qdose" aria-live="polite">
        <div className="qdose__n">
          <strong>{prepText}</strong>
          <span>{c.ui.prep}</span>
        </div>
        <span className="qdose__plus">+</span>
        <div className="qdose__n">
          <strong>
            {fmtInt(u.water)}
            {NBSP}
            {c.ui.liters}
          </strong>
          <span>{c.ui.water}</span>
        </div>
      </div>
      <div className="qconc">
        <span className="qconc__l">{c.ui.concentration}</span>
        <span className="qm__track qconc__track" aria-hidden="true">
          <span className="qm__bar qm__bar--range" style={{ left: `${(conc[0] / max) * 100}%`, width: `${Math.max(((conc[1] - conc[0]) / max) * 100, 1.6)}%` }} />
        </span>
        <span className="qm__val">≈{fmtRange(Math.round(conc[0] * 10) / 10, Math.round(conc[1] * 10) / 10)}%</span>
      </div>
      <p className="qr-muted">
        {c.nano.usage.general} {c.nano.usage.note}
      </p>
    </div>
  );
}

/** Калькулятор: площадь и способ оплаты → препарат и стоимость. */
function NanoCalc({ c }: { c: QrContent }) {
  const [ha, setHa] = useState(10);
  const [pay, setPay] = useState<"cash" | "transfer">("cash");
  const price = NANO_PRICE[pay];
  const [d0, d1] = NANO_DOSE_PER_HA;
  const l0 = d0 * ha;
  const l1 = d1 * ha;
  const cans = Math.ceil(l1 / 20);
  return (
    <div className="qcalc">
      <FieldScene label={c.ui.art.field} />
      <label className="qcalc__row">
        <span className="qcalc__l">
          {c.ui.calcArea}: <strong>{fmtInt(ha)} {c.ui.calcHa}</strong>
        </span>
        <input type="range" min={1} max={200} step={1} value={ha} onChange={(e) => setHa(Number(e.target.value))} aria-valuetext={`${ha} ${c.ui.calcHa}`} />
      </label>
      <div className="qcalc__row">
        <span className="qcalc__l">{c.ui.calcPayment}</span>
        <Chips label={c.ui.calcPayment} items={["cash", "transfer"] as ("cash" | "transfer")[]} value={pay} onChange={setPay} render={(v) => (
            <>
              <b>{v === "cash" ? c.ui.cash : c.ui.transfer}</b>
              <span>
                {fmtInt(NANO_PRICE[v])} {c.ui.sum}/{c.ui.liters}
              </span>
            </>
          )} />
      </div>
      <div className="qcalc__out" aria-live="polite">
        <div className="qstat">
          <span className="qstat__l">{c.ui.calcPerTreatment}</span>
          <strong>
            {fmtInt(l0)}–{fmtInt(l1)} {c.ui.liters}
          </strong>
          <small>
            ≈ {cans} {c.ui.calcCanisters}
          </small>
        </div>
        <div className="qstat">
          <span className="qstat__l">{c.ui.calcCost}</span>
          <strong>
            {fmtMoney(l0 * price, c.ui)}–{fmtMoney(l1 * price, c.ui)}
          </strong>
          <small>{c.ui.sum}</small>
        </div>
        <div className="qstat qstat--wide">
          <span className="qstat__l">{c.ui.calcCycle}</span>
          <strong>
            {fmtMoney(l0 * price * NANO_TREATMENTS_PER_CYCLE, c.ui)}–{fmtMoney(l1 * price * NANO_TREATMENTS_PER_CYCLE, c.ui)} {c.ui.sum}
          </strong>
        </div>
      </div>
      <p className="qr-muted">{c.ui.calcNote}</p>
    </div>
  );
}

function CanisterPicker({ c }: { c: QrContent }) {
  const [l, setL] = useState(20);
  return (
    <div>
      <CanistersScene label={c.ui.chooseCanister} value={l} onSelect={setL} unit={c.ui.liters} />
      <div className="qcalc__out qcalc__out--2" aria-live="polite">
        <div className="qstat">
          <span className="qstat__l">{c.ui.cash}</span>
          <strong>
            {fmtInt(l * NANO_PRICE.cash)} {c.ui.sum}
          </strong>
        </div>
        <div className="qstat">
          <span className="qstat__l">{c.ui.transfer}</span>
          <strong>
            {fmtInt(l * NANO_PRICE.transfer)} {c.ui.sum}
          </strong>
        </div>
      </div>
      <p className="qr-muted">
        {c.nano.pack.text} {c.ui.priceCalcNote}
      </p>
    </div>
  );
}

/** BIOGUMUS: фасовки с ценами + столбцы «цена за кг», выбранная выделена. */
function BioPrices({ c }: { c: QrContent }) {
  const play = usePlay();
  const [kg, setKg] = useState(20);
  const per = BIO_PACKS.map((p) => p.price / p.kg);
  const top = 7000;
  const sel = BIO_PACKS.find((p) => p.kg === kg)!;
  const selPer = sel.price / sel.kg;
  const saving = Math.round((1 - selPer / per[0]) * 100);
  return (
    <div>
      <Chips
        label={c.ui.choosePack}
        items={BIO_PACKS.map((p) => p.kg)}
        value={kg}
        onChange={setKg}
        render={(v) => {
          const p = BIO_PACKS.find((x) => x.kg === v)!;
          return (
            <>
              <b>{fmtNum(v)} кг</b>
              <span>{fmtInt(p.price)}</span>
            </>
          );
        }}
      />
      <BagScene label={`${c.ui.art.bag}: ${fmtNum(kg)} кг`} kg={kg} />
      <div className="qprice" aria-live="polite">
        <strong>
          {fmtNum(sel.kg)} кг — {fmtInt(sel.price)} {c.ui.sum}
        </strong>
        <span>
          {fmtInt(selPer)} {c.ui.sum} {c.ui.perKg}
          {saving > 0 ? ` · −${saving}% (${c.ui.saving})` : ""}
        </span>
      </div>
      <figure className={`qc qcols ${play ? "qc--play" : ""}`} aria-label={`${c.ui.sum} ${c.ui.perKg}`}>
        <div className="qcols__plot">
          {BIO_PACKS.map((p, i) => (
            <button
              type="button"
              key={p.kg}
              className={`qcols__col ${p.kg === kg ? "qcols__col--on" : ""}`}
              onClick={() => setKg(p.kg)}
              aria-label={`${fmtNum(p.kg)} кг: ${fmtInt(per[i])} ${c.ui.sum} ${c.ui.perKg}`}
              title={`${fmtInt(per[i])} ${c.ui.sum} ${c.ui.perKg}`}
            >
              {p.kg === kg && <span className="qcols__v">{fmtInt(per[i])}</span>}
              <span className="qcols__bar" style={{ height: `${(per[i] / top) * 100}%`, transitionDelay: `${i * 50}ms` }} />
            </button>
          ))}
        </div>
        <div className="qcols__x" aria-hidden="true">
          {BIO_PACKS.map((p) => (
            <span key={p.kg}>{fmtNum(p.kg)}</span>
          ))}
        </div>
        <figcaption className="qr-muted">{c.ui.perKgChart}</figcaption>
      </figure>
      <p className="qr-muted">
        {c.bio.pack.text} {c.priceNote}
      </p>
    </div>
  );
}

function Kpis({ items }: { items: { v: string; l: string }[] }) {
  return (
    <div className="qkpis">
      {items.map((k) => (
        <div className="qkpi" key={k.l}>
          <strong>{k.v}</strong>
          <span>{k.l}</span>
        </div>
      ))}
    </div>
  );
}

function Steps({ items }: { items: { t: string; d: string }[] }) {
  return (
    <ol className="qsteps">
      {items.map((s, i) => (
        <li key={s.t} style={{ ["--i" as string]: i }}>
          <span className="qsteps__n">{i + 1}</span>
          <span>
            <strong>{s.t}</strong> {s.d}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Checks({ items, icon = "check" }: { items: string[]; icon?: string }) {
  return (
    <ul className="qr-list">
      {items.map((e, i) => (
        <li key={e} style={{ ["--i" as string]: i }}>
          <QIcon name={icon} size={20} />
          <span>{e}</span>
        </li>
      ))}
    </ul>
  );
}

function KvTable({ rows }: { rows: { k: string; v: string }[] }) {
  return (
    <table className="qr-table">
      <tbody>
        {rows.map((r) => (
          <tr key={r.k}>
            <td>{r.k}</td>
            <td>{r.v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Photo({ src, alt }: { src: string; alt: string }) {
  return <Slot src={src} alt={alt} placeholder={alt} className="qr-photo" radius={16} fit="contain" sources={optimizedSources(src)} sizes="(min-width: 760px) 360px, 44vw" />;
}

/* ---------- Видео ---------- */

/** Видео о NANOECOVERM: превью с YouTube, по нажатию на его месте запускается плеер
 *  (youtube-nocookie, как на сайте). Играет одно видео; когда раздел закрывают, плеер
 *  убирается, чтобы звук не продолжал идти из свёрнутого блока. */
function NanoVideos({ c, k }: { c: QrContent; k: string }) {
  const group = useContext(AccCtx);
  const open = group.open === k;
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => {
    if (!open) setPlaying(null);
  }, [open]);
  const wide = NANO_VIDEOS.filter((v) => !v.short);
  const shorts = NANO_VIDEOS.filter((v) => v.short);
  const order = [...wide, ...shorts]; // номера — в порядке показа
  const fill = (tpl: string, id: string) =>
    tpl.replace("{n}", String(order.findIndex((v) => v.id === id) + 1)).replace("{t}", String(order.length));
  const card = (v: { id: string; short: boolean }) => (
    <div key={v.id} className={`qvid ${v.short ? "qvid--short" : ""}`}>
      {playing === v.id ? (
        <iframe
          className="qvid__frame"
          src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1`}
          title={`${c.nano.video.title}: ${fill(c.ui.videoN, v.id)}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button type="button" className="qvid__poster" onClick={() => setPlaying(v.id)} aria-label={`${fill(c.ui.play, v.id)}${v.short ? " (Shorts)" : ""}`}>
          <LazyImg src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" width={480} height={360} />
          <svg className="qvid__play" viewBox="0 0 68 48" aria-hidden="true">
            <path d="M66.5 7.7a8.6 8.6 0 0 0-6-6C55.2.3 34 .3 34 .3s-21.2 0-26.5 1.4a8.6 8.6 0 0 0-6 6C.1 13 .1 24 .1 24s0 11 1.4 16.3a8.6 8.6 0 0 0 6 6C12.8 47.7 34 47.7 34 47.7s21.2 0 26.5-1.4a8.6 8.6 0 0 0 6-6C67.9 35 67.9 24 67.9 24s0-11-1.4-16.3z" fill="#E62117" />
            <path d="M45 24 27 14v20z" fill="#fff" />
          </svg>
          {v.short && (
            <span className="qvid__tag" aria-hidden="true">
              Shorts
            </span>
          )}
        </button>
      )}
    </div>
  );
  return (
    <>
      <p className="qr-muted">{c.nano.video.text}</p>
      <div className="qvids qvids--wide">{wide.map(card)}</div>
      <div className="qvids qvids--short">{shorts.map(card)}</div>
      <div className="qvideo">
        <a className="btn btn--yt btn--sm" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">
          <YtLogo /> {c.ui.channel}
        </a>
      </div>
    </>
  );
}

/* ---------- Панели продуктов ---------- */

function NanoPanel({ c }: { c: QrContent }) {
  const n = c.nano;
  return (
    <div className="qpanel">
      <div className="qprod">
        <Photo src="/images/originals/Nano_10.png" alt={n.name} />
        <div>
          <h2 className="qr-h2">{n.name}</h2>
          <p className="qr-tagline">{n.tagline}</p>
          <p className="qprod__what">{n.what}</p>
        </div>
      </div>
      <Kpis items={n.kpis} />
      <NanoAnim c={c} />

      <Acc k="lab" title={n.lab.title} icon="flask">
        <div className="qart-row">
          <FlaskScene label={c.ui.art.lab} />
          <p className="qr-muted">{n.lab.note}</p>
        </div>
        <LabMeters c={c} />
      </Acc>
      <Acc k="usage" title={n.usage.title} icon="drop">
        <UsagePicker c={c} />
      </Acc>
      <Acc k="economy" title={n.economy.title} icon="calc">
        <NanoCalc c={c} />
        <h4 className="qr-h4">{n.economy.effectsTitle}</h4>
        <Checks items={n.economy.effects} icon="trend" />
      </Acc>
      <Acc k="problems" title={n.problems.title} icon="alert">
        <div className="qcards">
          {n.problems.items.map((p, i) => (
            <div className="qcard" key={p.t} style={{ ["--i" as string]: i }}>
              <span className="qcard__ic" aria-hidden="true">
                <QIcon name={PROBLEM_ICONS[i] ?? "leaf"} size={28} className={i === 1 ? "qi--drip" : ""} />
              </span>
              <strong>{p.t}</strong>
              <p>{p.d}</p>
            </div>
          ))}
        </div>
      </Acc>
      <Acc k="components" title={n.components.title} icon="molecule">
        <MoleculeScene label={c.ui.art.mol} />
        <Steps items={n.components.items} />
        <p className="qr-muted">{n.components.custom}</p>
      </Acc>
      <Acc k="production" title={n.production.title} icon="factory">
        <ProcessScene label={c.ui.art.proc} />
        <Steps items={n.production.steps} />
        <p className="qr-muted">{n.production.final}</p>
        <h4 className="qr-h4">{n.production.recipeTitle}</h4>
        <KvTable rows={n.production.recipe} />
      </Acc>
      <Acc k="pack" title={n.pack.title} icon="canister">
        <CanisterPicker c={c} />
      </Acc>
      <Acc k="video" title={n.video.title} icon="play">
        <NanoVideos c={c} k="video" />
      </Acc>
    </div>
  );
}

function BioPanel({ c }: { c: QrContent }) {
  const b = c.bio;
  return (
    <div className="qpanel">
      <div className="qprod">
        <Photo src="/images/originals/Eco_10.png" alt={b.name} />
        <div>
          <h2 className="qr-h2">{b.name}</h2>
          <p className="qr-tagline">{b.tagline}</p>
        </div>
      </div>
      <p className="qprod__what">{b.what}</p>
      <Kpis items={b.kpis} />

      <Acc k="effects" title={b.effects.title} icon="sprout">
        <PlantScene label={c.ui.art.plant} />
        <Checks items={b.effects.items} icon="sprout" />
      </Acc>
      <Acc k="comp" title={b.comp.title} icon="tubes">
        <RangeChart rows={BIO_BASE} labels={b.comp.labels} max={100} ticks={[0, 25, 50, 75, 100]} title={b.comp.baseTitle} />
        <RangeChart rows={BIO_NUTRIENTS} labels={b.comp.labels} max={6} ticks={[0, 2, 4, 6]} title={b.comp.nutrientsTitle} />
        <KvTable rows={b.comp.other} />
      </Acc>
      <Acc k="bpack" title={b.pack.title} icon="bag">
        <BioPrices c={c} />
      </Acc>
      <Acc k="about" title={b.about.title} icon="leaf">
        <KvTable rows={b.about.traits} />
        <h4 className="qr-h4">{b.about.advantagesTitle}</h4>
        <Checks items={b.about.advantages} />
        <p className="qr-muted">{b.about.usage}</p>
      </Acc>
      <Acc k="bproduction" title={b.production.title} icon="worm">
        <WormScene label={c.ui.art.worm} />
        <Steps items={b.production.steps.map((s) => ({ t: s, d: "" }))} />
      </Acc>
    </div>
  );
}

/* ---------- Страница ---------- */

export function QrPage() {
  // "ru"/NANOECOVERM на первом рендере — как в пререндеренном HTML;
  // сохранённый язык и ?l=uz подхватываем после гидратации
  const [lang, setLang] = useState<QrLang>("ru");
  const [prod, setProd] = useState<"nano" | "bio">("nano");
  const switchRef = useRef<HTMLDivElement>(null);
  const acc = useAccGroup(DEFAULT_ACC.nano);
  const c = QR_CONTENT[lang];

  useEffect(() => {
    hydrated = true;
    let initial: string | null = new URLSearchParams(window.location.search).get("l");
    if (initial !== "ru" && initial !== "uz") {
      try {
        initial = localStorage.getItem(LANG_KEY);
      } catch {
        initial = null;
      }
    }
    if (initial === "uz") setLang("uz");
  }, []);

  useEffect(() => {
    document.title = c.title;
    document.documentElement.lang = lang === "uz" ? "uz-Cyrl" : "ru";
  }, [c.title, lang]);

  const choose = (l: QrLang) => {
    setLang(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      // localStorage недоступен
    }
  };

  const pickProduct = (p: "nano" | "bio") => {
    if (p !== prod) acc.setOpen(DEFAULT_ACC[p]);
    setProd(p);
    const el = switchRef.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <AccCtx.Provider value={acc.value}>
    <div className="qr eko">
      <header className="qr-top">
        <div className="qr-wrap qr-top__in">
          <span className="brand qr-brand">
            <BrandLogo size={36} />
            <span className="brand__name">EKOGUMUS</span>
          </span>
          <div className="langsw qr-lang" role="group" aria-label="Til / Язык">
            {(["ru", "uz"] as QrLang[]).map((l) => (
              <button key={l} type="button" className={`langsw__btn ${lang === l ? "langsw__btn--on" : ""}`} aria-pressed={lang === l} onClick={() => choose(l)}>
                {QR_CONTENT[l].langLabel}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main>
        <section className="qr-hero">
          <div className="qr-wrap">
            <HeroScene label={c.ui.art.hero} />
            <h1 className="qr-h1">{c.hero.title}</h1>
            <p className="qr-lead">{c.hero.lead}</p>
            <div className="qkpis qkpis--hero">
              {c.hero.kpis.map((k) => (
                <div className="qkpi" key={k.l}>
                  <strong>
                    <Counter end={k.end} suffix={k.suffix} />
                  </strong>
                  <span>{k.l}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {SHOW_BIO && (
        <div className="qswitch" ref={switchRef}>
          <div className="qr-wrap">
            <div className="qseg" role="tablist" aria-label={c.switcher.label}>
              {(["nano", "bio"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  role="tab"
                  id={`qt-${p}`}
                  aria-selected={prod === p}
                  aria-controls="qpanel"
                  className={`qseg__btn ${prod === p ? "qseg__btn--on" : ""}`}
                  onClick={() => pickProduct(p)}
                >
                  <b>{p === "nano" ? "NANOECOVERM" : "BIOGUMUS"}</b>
                  <small>{p === "nano" ? c.switcher.nanoSub : c.switcher.bioSub}</small>
                </button>
              ))}
              <span className={`qseg__pill ${prod === "bio" ? "qseg__pill--r" : ""}`} aria-hidden="true" />
            </div>
          </div>
        </div>
        )}

        <section className="qr-wrap" id="qpanel" {...(SHOW_BIO ? { role: "tabpanel", "aria-labelledby": `qt-${prod}` } : {})}>
          <div key={prod + lang} className="qpanel-anim">
            {prod === "nano" ? <NanoPanel c={c} /> : <BioPanel c={c} />}
          </div>
        </section>

        <section className="qr-wrap qr-common">
          <Acc k="quality" title={c.quality.title} icon="shield">
            <CertScene label={c.ui.art.cert} />
            <Checks items={c.quality.items} icon="award" />
            <h4 className="qr-h4">{c.quality.certs}</h4>
            <div className="qcerts">
              {CERT_NUMBERS.map((n) => (
                <a key={n} href={`/images/originals/certificate_${n}.png`} target="_blank" rel="noopener noreferrer" className="qcerts__a" aria-label={`${c.quality.certs} ${n} — ${c.ui.open}`}>
                  <LazyImg src={`/images/optimized/certificate_${n}-400.webp`} alt="" loading="lazy" decoding="async" width={400} height={560} />
                </a>
              ))}
            </div>
          </Acc>
          <Acc k="company" title={c.company.title} icon="barn">
            <p>{c.company.intro}</p>
            <blockquote className="qquote">
              «{c.company.quote}»<cite>— {c.company.founder}</cite>
            </blockquote>
            <ol className="qtime">
              {c.company.timeline.map((s, i) => (
                <li key={s.y} style={{ ["--i" as string]: i }}>
                  <b>{s.y}</b>
                  <strong>{s.t}</strong>
                  <span>{s.d}</span>
                </li>
              ))}
            </ol>
            <div className="qcards qcards--4">
              {c.company.values.map((v, i) => (
                <div className="qcard" key={v.t} style={{ ["--i" as string]: i }}>
                  <strong>{v.t}</strong>
                  <p>{v.d}</p>
                </div>
              ))}
            </div>
            <div className="qcards qcards--3">
              {c.company.team.map((v, i) => (
                <div className="qcard" key={v.t} style={{ ["--i" as string]: i + 4 }}>
                  <strong>{v.t}</strong>
                  <p>{v.d}</p>
                </div>
              ))}
            </div>
            <h4 className="qr-h4">{c.company.audienceTitle}</h4>
            <p>{c.company.audience}</p>
            <h4 className="qr-h4">{c.company.responsibilityTitle}</h4>
            <Checks items={c.company.responsibility} icon="heart" />
            <h4 className="qr-h4">{c.company.plansTitle}</h4>
            <Checks items={c.company.plans} icon="arrow" />
            <div className="qvideo">
              <a className="btn btn--yt btn--sm" href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer">
                <YtLogo /> {c.ui.channel}
              </a>
            </div>
          </Acc>
          <Acc k="coop" title={c.coop.title} icon="contract">
            <div className="qcards qcards--3">
              {c.coop.formats.map((f, i) => (
                <div className="qcard" key={f.t} style={{ ["--i" as string]: i }}>
                  <strong>{f.t}</strong>
                  <ul>
                    {f.items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <h4 className="qr-h4">{c.coop.stepsTitle}</h4>
            <Steps items={c.coop.steps} />
          </Acc>
        </section>

        <section className="qr-contacts-sec" id="contacts">
          <div className="qr-wrap">
            <h2 className="qr-h2">{c.contacts.title}</h2>
            <div className="qr-contacts">
              <a href={`tel:${PHONE_RAW}`}>
                <QIcon name="phone" size={24} />
                <span>
                  <small>{c.contacts.phone}</small>
                  {PHONE}
                </span>
              </a>
              <a href={`tel:${PHONE2_RAW}`}>
                <QIcon name="phone" size={24} />
                <span>
                  <small>{c.contacts.phone}</small>
                  {PHONE2}
                </span>
              </a>
              <a className="qr-contacts__tg" href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
                <TgLogo size={26} />
                <span>
                  <small>{c.contacts.telegram}</small>
                  {TELEGRAM}
                </span>
              </a>
              <a href={`mailto:${EMAIL}`}>
                <QIcon name="mail" size={24} />
                <span>
                  <small>{c.contacts.email}</small>
                  {EMAIL}
                </span>
              </a>
              <a href={YANDEX_MAP_ROUTE_URL} target="_blank" rel="noopener noreferrer">
                <QIcon name="pin" size={24} />
                <span>
                  <small>{c.contacts.address}</small>
                  {c.contacts.addressValue} · {c.contacts.route}
                </span>
              </a>
              <div className="qr-hours">
                <QIcon name="clock" size={24} />
                <span>
                  <small>{c.contacts.hoursTitle}</small>
                  {c.contacts.hours.map((h) => (
                    <span key={h.k} className="qr-hours__r">
                      {h.k}: {h.v}
                    </span>
                  ))}
                </span>
              </div>
            </div>
            {/* обычная ссылка: основной сайт — отдельная сборка со своими стилями */}
            <a className="btn btn--light qr-site" href={lang === "uz" ? "/uz" : "/"}>
              {c.ui.site} <QIcon name="arrow" size={20} />
            </a>
            <p className="qr-foot">
              © {new Date().getFullYear()} {c.footer}
            </p>
          </div>
        </section>
      </main>

      <nav className="qbar" aria-label={c.contacts.title}>
        <a className="btn btn--primary" href={`tel:${PHONE_RAW}`}>
          <QIcon name="phone" size={21} /> {c.ui.call}
        </a>
        <a className="btn btn--tg" href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
          <TgLogo /> {c.ui.telegram}
        </a>
      </nav>
    </div>
    </AccCtx.Provider>
  );
}
