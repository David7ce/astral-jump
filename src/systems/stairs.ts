/** Stairs that are walked, not jumped. No Phaser. */
import { TILE } from '../config';
import type { StairsSpec } from '../types';

/** How far past the top the line of the stairs goes on, flat, over the first stone of the floor. */
const LANDING = 2;

/** Height of the floor of those stairs at that point, in pixels; null off them. */
export function stairAt({ from, to, low, high }: StairsSpec, x: number): number | null {
  if (x < from * TILE || x > (to + LANDING) * TILE) return null;
  const t = Math.min(1, (x - from * TILE) / ((to - from) * TILE));
  return (low + (high - low) * t) * TILE;
}
