/**
 * Fingers or keys? A phone or a tablet is always fingers; on a computer with a
 * touch screen it is whatever was used last.
 */
let touched = false;

export function isTouch(): boolean {
  if (typeof window === 'undefined') return touched;
  return touched || window.matchMedia?.('(pointer: coarse)').matches === true;
}

export function markTouch(on = true): void {
  touched = on;
}

/** A phone is small: its status and its words are drawn bigger. */
export function hudScale(): number {
  return isTouch() ? 1.35 : 1;
}
