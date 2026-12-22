/* Калькулятор NANOECOVERM. Ползунок — поле, бегунок — трактор: за ним земля
   темнеет и всходит. Нормы и цена — из utils/qr/data.ts. */
import { useState, type CSSProperties } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import { telegramText } from "../../utils/contacts";
import { money, num } from "../../utils/packs";
import { NANO_DOSE_PER_HA, NANO_PRICE, NANO_TREATMENTS_PER_CYCLE } from "../../utils/qr/data";
import { Icon } from "../eko/Icon";
import { Cutout } from "./Cutout";

const MAX = 100;
const range = (a: string, b: string) => (a === b ? a : `${a}–${b}`);

function Tractor() {
  return (
    <svg className="tractor" viewBox="0 0 132 84" aria-hidden="true">
      <path d="M20 42h10l6-28h34l7 24h36c6 0 9 4 9 9v15H20Z" className="tractor__body" />
      <path d="M42 20h23l5 19H37Z" className="tractor__glass" />
      <path d="M96 38V16h6v22" className="tractor__pipe" />
      <path d="M2 46h20v18H2Z" className="tractor__tank" />
      <g className="tractor__wheel">
        <circle cx="38" cy="60" r="23" />
        <path d="M38 41v38M19 60h38M25 47l26 26M51 47L25 73" />
        <circle cx="38" cy="60" r="8" />
      </g>
      <g className="tractor__wheel tractor__wheel--s">
        <circle cx="106" cy="68" r="15" />
        <path d="M106 56v24M94 68h24" />
        <circle cx="106" cy="68" r="5" />
      </g>
    </svg>
  );
}

export function FieldCalc() {
  const { t, language } = useLanguage();
  const c = t.site.calc;
  const [text, setText] = useState("10");
  const ha = Math.max(0, Math.min(10000, Number(text.replace(",", ".")) || 0));
  const [lo, hi] = NANO_DOSE_PER_HA;
  const season = [lo, hi].map((d) => d * ha * NANO_TREATMENTS_PER_CYCLE);
  const cans = season.map((l) => Math.ceil(l / 20));
  const cost = season.map((l) => l * NANO_PRICE.cash);
  const big = cost[1] >= 1e6;
  const costText = big
    ? `${range(num(cost[0] / 1e6, language, 2), num(cost[1] / 1e6, language, 2))} ${c.mln}`
    : `${range(money(cost[0] / 1000), money(cost[1] / 1000))} ${c.thousand}`;
  const at = Math.max(0, Math.min(1, (ha - 1) / (MAX - 1)));
  const liters = range(money(season[0]), money(season[1]));
  const message = c.message.replace("{ha}", num(ha, language, 2)).replace("{l}", liters);

  return (
    <section className="sec sec--mist calc" id="calc">
      <div className="wrap calc__top">
        <div className="sec__head">
          <h2>{c.title}</h2>
          <p className="lead">{c.sub}</p>
        </div>
        <Cutout name="Nano_10" alt="NANOECOVERM" height={230} className="calc__can" />
      </div>
      <div className="calc__field" style={{ "--p": at.toFixed(4) } as CSSProperties}>
        <div className="calc__soil" />
        <div className="calc__crop" />
        <div className="wrap calc__track">
          <Tractor />
          <input
            type="range"
            min={1}
            max={MAX}
            step={1}
            value={Math.max(1, Math.min(MAX, ha))}
            onChange={(e) => setText(e.target.value)}
            aria-label={c.slider}
            aria-valuetext={`${num(ha, language, 2)} ${c.ha}`}
          />
        </div>
      </div>
      <div className="wrap calc__out">
        <label className="calc__area">
          <span>{c.area}</span>
          <input
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, "").slice(0, 7))}
            onBlur={() => !ha && setText("1")}
          />
        </label>
        <dl>
          <div>
            <dt>{c.perPass}</dt>
            <dd>
              {range(money(lo * ha), money(hi * ha))} {c.l}
            </dd>
          </div>
          <div>
            <dt>{c.perSeason}</dt>
            <dd>
              {liters} {c.l}
            </dd>
          </div>
          <div>
            <dt>{c.cans}</dt>
            <dd>{range(money(cans[0]), money(cans[1]))}</dd>
          </div>
          <div>
            <dt>{c.cost}</dt>
            <dd>{costText}</dd>
          </div>
        </dl>
        <div className="calc__send">
          <a className="btn btn--sun" href={telegramText(message)} target="_blank" rel="noopener noreferrer">
            <Icon name="telegram" size={20} />
            {c.send}
          </a>
          <p className="soft">{c.note}</p>
        </div>
      </div>
    </section>
  );
}
