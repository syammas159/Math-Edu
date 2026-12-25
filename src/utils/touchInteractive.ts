const INTERACTIVE_SELECTOR = '.feature-pop, .feature-pop-sm';
const ACTIVE_CLASS = 'is-touch-active';

function collectInteractiveAncestors(startEl: Element | null): Set<Element> {
  const result = new Set<Element>();
  let cur: Element | null = startEl;
  while (cur) {
    if (
      cur.matches(INTERACTIVE_SELECTOR) &&
      !cur.matches(':disabled') &&
      cur.getAttribute('aria-disabled') !== 'true'
    ) {
      result.add(cur);
    }
    cur = cur.parentElement;
  }
  return result;
}

/**
 * Mengaktifkan efek menonjol saat jari menekan maupun menggeser di atas kartu/tombol fitur pada perangkat layar sentuh,
 * dan otomatis mengembalikannya ke posisi semula begitu jari bergeser melewati fitur tersebut atau dilepas.
 * Semua listener bersifat passive agar gulir layar tetap lancar.
 */
export function initTouchSlideHighlight(): () => void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return () => {};
  }

  const activeEls = new Set<Element>();

  const applyActiveSet = (nextSet: Set<Element>) => {
    for (const prev of activeEls) {
      if (!nextSet.has(prev)) {
        prev.classList.remove(ACTIVE_CLASS);
        activeEls.delete(prev);
      }
    }
    for (const next of nextSet) {
      if (!activeEls.has(next)) {
        next.classList.add(ACTIVE_CLASS);
        activeEls.add(next);
      }
    }
  };

  const clearAll = () => {
    if (activeEls.size === 0) return;
    for (const el of activeEls) {
      el.classList.remove(ACTIVE_CLASS);
    }
    activeEls.clear();
  };

  const updateFromTouch = (touch: Touch | undefined) => {
    if (!touch) {
      clearAll();
      return;
    }
    const hit = document.elementFromPoint(touch.clientX, touch.clientY);
    applyActiveSet(collectInteractiveAncestors(hit));
  };

  const onTouchStart = (e: TouchEvent) => {
    updateFromTouch(e.touches[0]);
  };

  const onTouchMove = (e: TouchEvent) => {
    updateFromTouch(e.touches[0]);
  };

  const onTouchEnd = (e: TouchEvent) => {
    if (e.touches.length === 0) {
      clearAll();
    } else {
      updateFromTouch(e.touches[0]);
    }
  };

  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove', onTouchMove, { passive: true });
  document.addEventListener('touchend', onTouchEnd, { passive: true });
  document.addEventListener('touchcancel', clearAll, { passive: true });
  window.addEventListener('blur', clearAll);

  return () => {
    clearAll();
    document.removeEventListener('touchstart', onTouchStart);
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('touchend', onTouchEnd);
    document.removeEventListener('touchcancel', clearAll);
    window.removeEventListener('blur', clearAll);
  };
}
