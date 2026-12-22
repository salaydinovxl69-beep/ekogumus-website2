/** Запустить после полной загрузки страницы, когда браузер свободен. Возвращает отмену. */
export function whenIdle(run: () => void): () => void {
  let id = 0;
  const idle = "requestIdleCallback" in window;
  const plan = () => {
    id = idle ? window.requestIdleCallback(run, { timeout: 2500 }) : window.setTimeout(run, 300);
  };
  if (document.readyState === "complete") plan();
  else window.addEventListener("load", plan, { once: true });
  return () => {
    window.removeEventListener("load", plan);
    if (idle) window.cancelIdleCallback(id);
    else clearTimeout(id);
  };
}

/** Запустить, когда элемент подошёл к экрану (один раз). Возвращает отмену. */
export function whenNear(el: Element, run: () => void, margin = "600px"): () => void {
  const io = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      run();
    },
    { rootMargin: margin }
  );
  io.observe(el);
  return () => io.disconnect();
}
