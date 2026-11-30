/**
 * Tilt of the astral body, in degrees: it leans into the movement like a bird
 * that glides, and only a little when it hovers over the ground.
 */
export function leanFor(vx: number, grounded: boolean): number {
  const full = Math.max(-1, Math.min(1, vx / 360));
  return full * (grounded ? 14 : 56) || 0;
}
