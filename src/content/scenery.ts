import type { ParsedLevel } from './level';
import { hashString, mulberry32 } from '../core/rng';

export interface Scenery {
  /** Dry grass on the stone; less and less, until 1-4. Columns and rows of the tile it grows on. */
  grass: Array<{ tx: number; ty: number }>;
  /** Ivy down a wall: the column, and how many rows. */
  ivy: Array<{ tx: number; rows: number }>;
  /** Still water at the bottom of a pit. */
  water: Array<{ from: number; to: number }>;
  /** Cracks of light, or names cut in the stone. */
  marks: Array<{ tx: number; ty: number }>;
  /** The sign of the lantern, cut where someone went by before. */
  signs: Array<{ tx: number; ty: number }>;
}

/** How much of the outside is left in each room of the first chapter. */
const GREEN = [0.5, 0.35, 0.18, 0.05];

/** What is drawn over the stone and changes nothing: no tile, no jump, no record. */
export function scenery(level: ParsedLevel, id: string): Scenery {
  const chapter = Number(id[0]);
  const rng = mulberry32(hashString(`scenery ${id}`));
  const at = new Map(level.tiles.map(({ tx, ty, kind }) => [`${tx},${ty}`, kind]));
  const kept = new Set([...level.spawns.map(({ tx }) => tx), level.player.tx, level.door.tx]);
  const floor = level.tiles.filter(({ tx, ty, kind }) => kind === 'ground' && !at.has(`${tx},${ty - 1}`));
  const inside = level.tiles.filter(({ tx, ty, kind }) => kind === 'ground' && ty === 17 && at.get(`${tx},16`) === 'ground' && !kept.has(tx));

  const green = chapter === 1 ? GREEN[Number(id[2]) - 1] ?? 0 : 0;
  const grass = floor.filter(() => rng() < green).map(({ tx, ty }) => ({ tx, ty }));
  const walls = [...new Set(level.tiles.filter(({ kind }) => kind === 'wall').map(({ tx }) => tx))];
  const ivy = walls.filter(() => rng() < green * 1.6).map((tx) => ({ tx, rows: 2 + Math.floor(rng() * 5) }));

  const water: Scenery['water'] = [];
  if (chapter === 2) {
    const open = (tx: number) => [16, 17, 18, 19].every((ty) => at.get(`${tx},${ty}`) !== 'ground');
    for (let tx = 0; tx < level.width; tx += 1) {
      if (!open(tx)) continue;
      const from = tx;
      while (tx + 1 < level.width && open(tx + 1)) tx += 1;
      water.push({ from, to: tx });
    }
  }
  const marks = chapter >= 3 ? inside.filter(() => rng() < (chapter === 4 ? 0.35 : 0.16)).map(({ tx, ty }) => ({ tx, ty })) : [];
  const signs: Scenery['signs'] = [];
  for (const { tx, ty } of [...inside].sort((a, b) => a.tx - b.tx)) {
    const last = signs[signs.length - 1]?.tx ?? -6;
    if (tx - last >= 12 && !marks.some((mark) => Math.abs(mark.tx - tx) < 1)) signs.push({ tx, ty });
  }
  return { grass, ivy, water, marks, signs };
}
