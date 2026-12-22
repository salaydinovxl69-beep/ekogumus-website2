/* Окно на нативном <dialog>: фокус, Esc и затемнение даёт браузер.
   Появление и закрытие анимированы в CSS (@starting-style). */
import { useEffect, useRef, type ReactNode } from "react";
import { useLanguage } from "../../contexts/LanguageContext";
import { useScrollLock } from "../../hooks/useScrollLock";
import { Icon } from "../eko/Icon";

interface Props {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
}

export function Dialog({ open, onClose, label, className = "", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useLanguage();
  useScrollLock(open);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-label={label}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="dialog__body">
        <button type="button" className="icon-btn dialog__close" onClick={onClose} aria-label={t.common.close}>
          <Icon name="close" size={22} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
