/** Page-space rectangles of every [data-anchor] element, measured on layout changes (never per frame). */
export interface Rect { left: number; top: number; w: number; h: number }
export const rects = new Map<string, Rect>();
const subs = new Set<() => void>();
export const onRects = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };
export let pageHeight = 1;

export function measure() {
  const sx = window.scrollX, sy = window.scrollY;
  document.querySelectorAll<HTMLElement>('[data-anchor]').forEach((el) => {
    const b = el.getBoundingClientRect();
    rects.set(el.dataset.anchor!, { left: b.left + sx, top: b.top + sy, w: b.width, h: b.height });
  });
  pageHeight = document.documentElement.scrollHeight;
  subs.forEach((f) => f());
}

export function watchLayout() {
  let raf = 0;
  const q = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
  const ro = new ResizeObserver(q);
  ro.observe(document.body);
  window.addEventListener('resize', q);
  window.addEventListener('load', q);
  document.addEventListener('transitionend', q, true);
  document.addEventListener('animationend', q, true);
  document.fonts?.ready.then(q);
  q();
  return () => { ro.disconnect(); window.removeEventListener('resize', q); window.removeEventListener('load', q); document.removeEventListener('transitionend', q, true); document.removeEventListener('animationend', q, true); cancelAnimationFrame(raf); };
}
