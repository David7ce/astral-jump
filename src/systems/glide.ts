/**
 * Tilt of the astral body, in degrees: it leans into the movement like a bird
 * that glides, and only a little when it hovers over the ground.
 */
export function leanFor(vx: number, grounded: boolean): number {
  const full = Math.max(-1, Math.min(1, vx / 360));
  return full * (grounded ? 8 : 22) || 0;
}

/** The astral gathers speed while it keeps a direction, and loses it on any turn. */
export function gather(rush: number, held: boolean, dt: number, time: number): number {
  return held ? Math.min(1, rush + dt / time) : 0;
}
