export type Direction = 'left' | 'right' | 'up' | 'down';

/**
 * Where a thumb on the cross points, from its centre (y grows down). Up and down
 * need a clear slant, so walking from side to side never jumps or crouches.
 */
export function crossDirections(x: number, y: number, dead: number): Direction[] {
  if (Math.hypot(x, y) < dead) return [];
  const slant = (Math.atan2(Math.abs(y), Math.abs(x)) * 180) / Math.PI;
  const result: Direction[] = [];
  if (slant < 62) result.push(x < 0 ? 'left' : 'right');
  if (slant > 38) result.push(y < 0 ? 'up' : 'down');
  return result;
}
