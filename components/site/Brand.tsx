import { useLanguage } from "../../contexts/LanguageContext";
import { PageLink } from "./PageLink";

export function Brand() {
  const { t } = useLanguage();
  return (
    <PageLink to="/" className="brand">
      <img src="/images/optimized/logo_1-80.webp" srcSet="/images/optimized/logo_1-160.webp 2x" alt="" width={46} height={46} />
      <span className="brand__name">
        Ekogumus
        <small>{t.site.founded}</small>
      </span>
    </PageLink>
  );
}
