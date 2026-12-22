/* Лабораторные показатели NANOECOVERM. Полоса — во сколько раз результат выше
   нормы; линия «норма» у всех строк в одном месте, поэтому разные единицы
   сравнимы. Точные числа — рядом, в той же таблице. */
import type { CSSProperties } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import { num } from "../../utils/packs";
import { NANO_LAB } from "../../utils/qr/data";

const IDS = ["cao", "humic", "n", "organic", "dry", "k", "mgo", "p"] as const;
const TOP = 5; // правый край шкалы: 5 норм

export function LabTable() {
  const { t, language } = useLanguage();
  const l = t.site.lab;
  return (
    <div className="lab__scroll">
      <table className="lab__table">
        <thead>
          <tr>
            <th scope="col">{l.colName}</th>
            <th scope="col" className="lab__times">
              {l.times}
              <span aria-hidden="true" style={{ "--n": 1 / TOP } as CSSProperties}>
                {l.normLine}
              </span>
            </th>
            <th scope="col">{l.colResult}</th>
            <th scope="col">{l.colNorm}</th>
          </tr>
        </thead>
        <tbody>
          {IDS.map((id) => {
            const row = NANO_LAB.find((r) => r.id === id)!;
            const norm = row.norm.type === "min" ? row.norm.value : 1;
            const ratio = row.value / norm;
            return (
              <tr key={id}>
                <th scope="row">{l.rows[id]}</th>
                <td className="lab__bar" style={{ "--v": (ratio / TOP).toFixed(4), "--n": 1 / TOP } as CSSProperties}>
                  <span>
                    <i />
                    <b>{num(ratio, language)}×</b>
                  </span>
                </td>
                <td className="lab__res">{num(row.value, language, 2)}%</td>
                <td className="lab__norm">{l.min.replace("{n}", num(norm, language, 2))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
