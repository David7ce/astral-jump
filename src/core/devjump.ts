import { TILE } from '../config';
import type { ParsedLevel } from '../content/level';

/** Feet position of every pill of a room, left to right. Development only. */
export function pillSpots(level: ParsedLevel): Array<{ x: number; y: number }> {
  return level.spawns
    .filter((spawn) => spawn.kind === 'potion' || spawn.kind === 'health')
    .sort((a, b) => a.tx - b.tx)
    .map((spawn) => ({ x: spawn.tx * TILE + TILE / 2, y: spawn.ty * TILE + TILE }));
}
