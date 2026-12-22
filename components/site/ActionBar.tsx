/* Нижняя панель на телефоне: связь и заказ всегда под большим пальцем,
   ничего не перекрывают — у страницы снизу есть отступ на её высоту. */
import { useLanguage } from "../../contexts/LanguageContext";
import { useOrder } from "../../contexts/OrderContext";
import { PHONE_RAW, TELEGRAM_URL } from "../../utils/contacts";
import { Icon } from "../eko/Icon";

export function ActionBar() {
  const { t } = useLanguage();
  const openOrder = useOrder();
  return (
    <nav className="bar" aria-label={t.stickyCta.label}>
      <a href={`tel:${PHONE_RAW}`}>
        <Icon name="phone" size={20} />
        {t.site.call}
      </a>
      <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer">
        <Icon name="telegram" size={20} />
        {t.stickyCta.telegram}
      </a>
      <button type="button" className="btn btn--sun" onClick={() => openOrder()}>
        {t.site.order}
      </button>
    </nav>
  );
}
