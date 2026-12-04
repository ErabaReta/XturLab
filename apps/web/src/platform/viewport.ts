export interface ViewportSize {
  widthPx: number;
  heightPx: number;
  devicePixelRatio: number;
}

/** Calls `onResize` now and whenever the element's size changes. Returns a stop function. */
export function observeViewport(
  element: HTMLElement,
  onResize: (size: ViewportSize) => void,
): () => void {
  const emit = (): void =>
    onResize({
      widthPx: element.clientWidth,
      heightPx: element.clientHeight,
      devicePixelRatio: globalThis.devicePixelRatio || 1,
    });
  emit();
  if (typeof ResizeObserver === 'undefined') {
    globalThis.addEventListener('resize', emit);
    return () => globalThis.removeEventListener('resize', emit);
  }
  const observer = new ResizeObserver(emit);
  observer.observe(element);
  return () => observer.disconnect();
}

export function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
