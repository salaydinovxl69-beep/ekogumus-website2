/* Языковые версии — обычные ссылки на свои адреса, выбор запоминается. */
import { useLocation } from "react-router-dom";
import { useLanguage } from "../../contexts/LanguageContext";
import { LANGS, localePath, stripLang } from "../../utils/routing";

const SHORT = { ru: "Рус", uz: "Oʻzb", en: "Eng" } as const;
const FULL = { ru: "Русский", uz: "Oʻzbekcha", en: "English" } as const;

export function LangSwitch() {
  const { language, setLanguage, t } = useLanguage();
  const { pathname } = useLocation();
  return (
    <nav className="langs" aria-label={t.site.langLabel}>
      {LANGS.map((l) => (
        <a
          key={l}
          href={localePath(stripLang(pathname), l)}
          hrefLang={l}
          lang={l}
          aria-label={`${SHORT[l]}, ${FULL[l]}`}
          aria-current={l === language || undefined}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            setLanguage(l);
          }}
        >
          {SHORT[l]}
        </a>
      ))}
    </nav>
  );
}
