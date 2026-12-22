/* Заказ: Telegram с готовым текстом или звонок. */
import { useLanguage } from "../../contexts/LanguageContext";
import { PHONE, PHONE2, PHONE_RAW, TELEGRAM, telegramText } from "../../utils/contacts";
import { Icon } from "../eko/Icon";
import { Cutout, type CutoutName } from "./Cutout";
import { Dialog } from "./Dialog";

export interface OrderItem {
  title: string;
  price: string;
  image: CutoutName;
}

export function OrderDialog({ open, item, onClose }: { open: boolean; item?: OrderItem; onClose: () => void }) {
  const { t } = useLanguage();
  const e = t.eko;
  const title = item?.title ?? e.allProducts;
  return (
    <Dialog open={open} onClose={onClose} label={e.checkout} className="order">
      <div className="order__top">
        <Cutout name={item?.image ?? "Eco_20"} alt="" height={150} className="order__img" />
        <div>
          <h2 className="order__title">{title}</h2>
          {item && <p className="order__price">{item.price}</p>}
          <p className="order__note">{e.priceNote}</p>
        </div>
      </div>
      <div className="order__ways">
        <a
          className="btn btn--sun btn--wide"
          href={telegramText(`${e.telegramGreeting} ${title}`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="telegram" size={20} />
          {t.purchaseModal.telegram.button}
        </a>
        <a className="btn btn--line btn--wide" href={`tel:${PHONE_RAW}`}>
          <Icon name="phone" size={20} />
          {PHONE}
        </a>
      </div>
      <p className="order__hours">
        {t.footer.workingHours.weekdays}. {TELEGRAM}, <a href={`tel:${PHONE2.replace(/[^\d+]/g, "")}`}>{PHONE2}</a>
      </p>
    </Dialog>
  );
}
