import { ASTRAL, TILE } from '../config';
import { ASTRAL_SOLID, type TileKind } from '../content/level';

interface BlinkBody {
  x: number;
  top: number;
  bottom: number;
}

/**
 * Where an astral jump lands: up to `blinkTiles` ahead, through walls, stopped
 * one tile short by anything that is solid for the astral (a veil above all).
 */
export function blinkTo(
  body: BlinkBody,
  dir: 1 | -1,
  width: number,
  at: (tx: number, ty: number) => TileKind | undefined
): number {
  const from = Math.floor(body.x / TILE);
  const rows: number[] = [];
  for (let y = Math.floor(body.top / TILE); y <= Math.floor((body.bottom - 1) / TILE); y += 1) rows.push(y);
  let steps = 0;
  while (steps < ASTRAL.blinkTiles) {
    const tx = from + dir * (steps + 1);
    if (tx < 0 || tx >= width) break;
    if (rows.some((ty) => ASTRAL_SOLID.has(at(tx, ty) as TileKind))) break;
    steps += 1;
  }
  return steps === ASTRAL.blinkTiles
    ? body.x + dir * steps * TILE
    : (from + dir * steps) * TILE + TILE / 2;
}

/** Two presses close together; the third starts counting again. */
export class DoubleTap {
  private last = -Infinity;
  private readonly window: number;

  constructor(window: number) {
    this.window = window;
  }

  press(now: number): boolean {
    const hit = now - this.last <= this.window;
    this.last = hit ? -Infinity : now;
    return hit;
  }
}
