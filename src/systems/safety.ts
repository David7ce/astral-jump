import { TILE } from '../config';
import type { Point } from './thread';

/** Reach of the light of a lamp, from its flame. */
export const SAFE_RADIUS = 2.2 * TILE;

/** Is a body with its feet there inside the light of any of these lamps? */
export function covered(lamps: readonly Point[], feet: Point): boolean {
  return lamps.some((lamp) => Math.hypot(lamp.x - feet.x, lamp.y - feet.y) <= SAFE_RADIUS);
}

/** Going by a lamp lights it, even in the air: a jump must not miss it. */
export function passes(lamp: Point, feet: Point): boolean {
  return Math.abs(feet.x - lamp.x) <= 30 && feet.y <= lamp.y + 10 && feet.y >= lamp.y - 4 * TILE;
}
