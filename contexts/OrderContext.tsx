/* Окно заказа — одно на весь сайт. Открывается с выбранной упаковкой или без неё. */
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { OrderDialog, type OrderItem } from "../components/site/OrderDialog";

const OrderContext = createContext<(item?: OrderItem) => void>(() => {});

export function OrderProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; item?: OrderItem }>({ open: false });
  const open = useCallback((item?: OrderItem) => setState({ open: true, item }), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  return (
    <OrderContext.Provider value={open}>
      {children}
      <OrderDialog open={state.open} item={state.item} onClose={close} />
    </OrderContext.Provider>
  );
}

export const useOrder = () => useContext(OrderContext);
