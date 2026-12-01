/** Where the status block goes and what the SHIFT key says. No Phaser. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Centre of the only line of the status. */
export const LINE = 24;
/** What the pause button takes from the right end. */
export const PAUSE_ROOM = 54;

/** Where the notices go: under the status, on the sky, off the ground and the feet. */
export const NOTICE = 72;

/** One line: life on the left; the energy, which everything is paid with, in the middle, and while it is taught, its key. */
export function hudLayout(k = 1): { hearts: Box; bolt: Box; bar: Box; key: Box } {
  const box = (x: number, w: number, h: number): Box => ({
    x: Math.round(x),
    y: Math.round(LINE * k - (h * k) / 2),
    w: Math.round(w * k),
    h: Math.round(h * k),
  });
  const bar = box(480 - 70 * k, 140, 12);
  return { hearts: box(20, 68, 17), bolt: box(bar.x - 22 * k, 13, 20), bar, key: box(bar.x + bar.w + 10, 36, 13) };
}

/**
 * `pending`: the key is up but the astral still has to find ground to come back.
 * `blocked`: pressing it would do nothing.
 */
export type ShiftState = 'up' | 'down' | 'pending' | 'blocked';

export function shiftState(state: {
  held: boolean;
  active: boolean;
  locked: boolean;
  energy: number;
}): ShiftState {
  if (state.active) return state.held ? 'down' : 'pending';
  return state.locked || state.energy < 4 ? 'blocked' : 'up';
}
