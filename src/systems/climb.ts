/** The one who climbs behind. No Phaser. */
import type { ParsedLevel } from '../content/level';
import type { Point } from './thread';

/** It stands a step before the lantern, not on it. */
const STEP_BACK = 26;

/**
 * By the lantern before the last one lit, always one behind, and never back past
 * where it was first met. `null` while there is none.
 */
export function followSpot(lit: readonly Point[], met: number): Point | null {
  const way = [...lit].sort((a, b) => a.x - b.x);
  const before = way[way.length - 2];
  return before && before.x > met ? { x: before.x - STEP_BACK, y: before.y } : null;
}

/** Columns of the last wall before the door: the one the bell turns into light. */
export function lastWall(level: ParsedLevel): number[] {
  const walls = new Set(level.tiles.filter(({ kind, tx }) => kind === 'wall' && tx < level.door.tx).map(({ tx }) => tx));
  const columns: number[] = [];
  for (let tx = Math.max(...walls); walls.has(tx); tx -= 1) columns.push(tx);
  return columns;
}
