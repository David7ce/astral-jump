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

/** One line: life, the energy next to it and, while it is taught, its key. */
export function hudLayout(k = 1): { hearts: Box; bolt: Box; bar: Box; key: Box } {
  const box = (x: number, w: number, h: number): Box => ({
    x: Math.round(x),
    y: Math.round(LINE * k - (h * k) / 2),
    w: Math.round(w * k),
    h: Math.round(h * k),
  });
  const hearts = box(20, 68, 17);
  const bolt = box(hearts.x + hearts.w + 12 * k, 10, 16);
  const bar = box(bolt.x + bolt.w + 7 * k, 140, 9);
  return { hearts, bolt, bar, key: box(bar.x + bar.w + 10, 36, 13) };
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
