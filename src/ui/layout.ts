/** Where the status block goes and what the SHIFT key says. No Phaser. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Life on top, energy below, the key that spends it right next to the bar. */
export function hudLayout(k = 1): { hearts: Box; bar: Box; key: Box } {
  const box = (x: number, y: number, w: number, h: number): Box => ({
    x,
    y: Math.round(y * k),
    w: Math.round(w * k),
    h: Math.round(h * k),
  });
  const bar = box(24, 76, 140, 8);
  return { hearts: box(24, 42, 72, 20), bar, key: box(bar.x + bar.w + 10, 73, 36, 13) };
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
