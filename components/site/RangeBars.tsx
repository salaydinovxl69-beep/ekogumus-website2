/* Диапазоны состава BIOGUMUS: полоса от минимума до максимума на общей шкале. */
import type { CSSProperties } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import { num } from "../../utils/packs";
import type { RangeRow } from "../../utils/qr/data";

export function RangeBars({ title, rows, labels, max }: { title: string; rows: RangeRow[]; labels: Record<string, string>; max: number }) {
  const { language } = useLanguage();
  return (
    <table className="ranges">
      <caption>{title}</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <th scope="row">{labels[r.id]}</th>
            <td className="ranges__bar" aria-hidden="true">
              <i style={{ "--a": r.from / max, "--b": r.to / max } as CSSProperties} />
            </td>
            <td className="ranges__v">
              {num(r.from, language)}–{num(r.to, language)}%
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
