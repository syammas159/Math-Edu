const SCROLL_HIDE_DELAY_MS = 4000;
const SCROLL_EDGE_PROXIMITY_PX = 14;

/**
 * Mengaktifkan scrollbar ringkas yang muncul saat scrolling (atau saat kursor
 * bergerak dekat tepi kanan layar) lalu menghilang otomatis setelah 4 detik
 * tidak ada aktivitas scroll.
 */
export function initAutoHideScrollbar(): () => void {
  const timers = new WeakMap<Element, number>();
  let docEdgeTimer: number | null = null;
  let lastEdgeTrigger = 0;

  const markScrolling = (el: Element) => {
    el.classList.add('is-scrolling');
    const prevTimer = timers.get(el);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
    }
    const nextTimer = window.setTimeout(() => {
      el.classList.remove('is-scrolling');
      timers.delete(el);
    }, SCROLL_HIDE_DELAY_MS);
    timers.set(el, nextTimer);
  };

  const handleScroll = (event: Event) => {
    const target = event.target;
    if (
      target === document ||
      target === window ||
      target === document.documentElement ||
      target === document.body
    ) {
      markScrolling(document.documentElement);
      markScrolling(document.body);
      return;
    }
    if (target instanceof Element) {
      markScrolling(target);
    }
  };

  const handlePointerMove = (event: PointerEvent) => {
    const doc = document.documentElement;
    if (doc.scrollHeight <= window.innerHeight + 2) return;
    if (event.clientX >= window.innerWidth - SCROLL_EDGE_PROXIMITY_PX) {
      const now = Date.now();
      if (now - lastEdgeTrigger < 350) return;
      lastEdgeTrigger = now;
      markScrolling(doc);
      if (docEdgeTimer !== null) window.clearTimeout(docEdgeTimer);
      docEdgeTimer = window.setTimeout(() => {
        docEdgeTimer = null;
      }, SCROLL_HIDE_DELAY_MS);
    }
  };

  window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
  window.addEventListener('pointermove', handlePointerMove, { passive: true });

  return () => {
    window.removeEventListener('scroll', handleScroll, { capture: true });
    window.removeEventListener('pointermove', handlePointerMove);
    if (docEdgeTimer !== null) window.clearTimeout(docEdgeTimer);
  };
}
