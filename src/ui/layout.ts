/** Where the status block goes and what the SHIFT key says. No Phaser. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Life on top, energy below, the key that spends it right next to the bar. */
export function hudLayout(): { hearts: Box; bar: Box; key: Box } {
  return {
    hearts: { x: 24, y: 42, w: 72, h: 20 },
    bar: { x: 24, y: 76, w: 180, h: 12 },
    key: { x: 214, y: 74, w: 42, h: 15 },
  };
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
