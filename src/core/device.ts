/** Is this played with the fingers? The screen says it, or the first touch does. */
let touched = false;

export function isTouch(): boolean {
  if (touched) return true;
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
}

export function markTouch(): void {
  touched = true;
}
