/**
 * The ASCII map is the level. One character is one tile.
 *
 * Rows are trimmed and padded on the right with empty tiles, so a map can be
 * authored left to right; the width is the longest row. `tests/levels.test.ts`
 * pins every shipped level to the same 56×20 grid, which is what catches a row
 * that grew by a character.
 */
import { TILE } from '../config';
import type { FoeKind } from '../systems/bestiary';
import type { LevelDef } from '../types';

export type TileKind = 'ground' | 'wall' | 'platform' | 'astral' | 'veil' | 'hazard';

export interface ParsedTile {
  kind: TileKind;
  tx: number;
  ty: number;
}

export type SpawnKind = 'potion' | 'shard' | FoeKind | 'lantern' | 'altar' | 'door' | 'ally';

export interface SpawnPoint {
  kind: SpawnKind;
  tx: number;
  ty: number;
  /** Stable id: level + coordinates, so a collected shard stays collected. */
  id: string;
}

export interface ParsedLevel {
  width: number;
  height: number;
  tiles: ParsedTile[];
  spawns: SpawnPoint[];
  player: { tx: number; ty: number };
  door: { tx: number; ty: number };
  altar: { tx: number; ty: number } | null;
  /** Columns closed by a gate. */
  gates: number[];
  /** Where the body has to wait: nobody walks over it. */
  plates: Array<{ tx: number; ty: number }>;
}

/**
 * Two worlds, two sets of solids. Ground exists in both; walls are only real in
 * the material world; astral slabs and veils only while projected. A ledge is
 * solid for the body; the astral passes through it and can rest on top.
 */
export const MATERIAL_SOLID: ReadonlySet<TileKind> = new Set<TileKind>([
  'ground',
  'wall',
  'platform',
]);

export const ASTRAL_SOLID: ReadonlySet<TileKind> = new Set<TileKind>([
  'ground',
  'astral',
  'veil',
]);

export function parseTemplate(template: string): string[] {
  const rows = template.replace(/\r/g, '').split('\n').map((row) => row.trim());
  while (rows.length > 0 && rows[0] === '') rows.shift();
  while (rows.length > 0 && rows[rows.length - 1] === '') rows.pop();
  if (rows.length === 0) throw new Error('map template is empty');
  const width = Math.max(...rows.map((row) => row.length));
  return rows.map((row) => row.padEnd(width, '.'));
}

/** Can a body stand there? A checkpoint saved on an older map may hang over a pit. */
export function standable(level: ParsedLevel, x: number, y: number): boolean {
  const at = new Map(level.tiles.map((tile) => [`${tile.tx},${tile.ty}`, tile.kind]));
  const tx = Math.floor(x / TILE);
  const ty = Math.floor((y - 1) / TILE);
  const floor = at.get(`${tx},${ty + 1}`);
  const here = at.get(`${tx},${ty}`);
  return (floor === 'ground' || floor === 'platform') && here !== 'wall' && here !== 'ground' && here !== 'hazard';
}

const SPAWN_CHARS: Record<string, SpawnKind> = {
  p: 'potion',
  '*': 'shard',
  e: 'walker',
  w: 'wisp',
  c: 'charger',
  h: 'stalker',
  k: 'seeker',
  g: 'turncoat',
  L: 'lantern',
  n: 'ally',
  S: 'altar',
  D: 'door',
};

export function parseLevel(level: LevelDef): ParsedLevel {
  const width = level.map[0]?.length ?? 0;
  if (width === 0) throw new Error(`level ${level.id} has no map`);

  const tiles: ParsedTile[] = [];
  const spawns: SpawnPoint[] = [];
  let player: { tx: number; ty: number } | null = null;
  let door: { tx: number; ty: number } | null = null;
  let altar: { tx: number; ty: number } | null = null;

  level.map.forEach((row, ty) => {
    if (row.length !== width) {
      throw new Error(
        `level ${level.id} row ${ty} is ${row.length} wide, expected ${width}: "${row}"`
      );
    }
    for (let tx = 0; tx < row.length; tx += 1) {
      const char = row[tx];
      if (char === '.' || char === ' ') continue;

      if (char === '#') tiles.push({ kind: 'ground', tx, ty });
      else if (char === 'W') tiles.push({ kind: 'wall', tx, ty });
      else if (char === '=') tiles.push({ kind: 'platform', tx, ty });
      else if (char === '~') tiles.push({ kind: 'astral', tx, ty });
      else if (char === 'V') tiles.push({ kind: 'veil', tx, ty });
      else if (char === '^') tiles.push({ kind: 'hazard', tx, ty });
      else if (char === 'P') player = { tx, ty };
      else if (char === 'D') {
        if (door) throw new Error(`level ${level.id} has more than one door`);
        door = { tx, ty };
      } else {
        const kind = SPAWN_CHARS[char];
        if (!kind) throw new Error(`level ${level.id}: unknown tile "${char}" at ${tx},${ty}`);
        spawns.push({ kind, tx, ty, id: `${level.id}:${tx},${ty}` });
        if (kind === 'altar') altar = { tx, ty };
      }
    }
  });

  if (!player) throw new Error(`level ${level.id} has no player spawn (P)`);
  if (!door) throw new Error(`level ${level.id} has no door (D)`);

  const gates = level.objects.flatMap((object) => (object.type === 'gate' ? [object.tx] : []));
  const plates = level.objects.flatMap((object) => (object.type === 'plate' ? [{ tx: object.tx, ty: object.ty }] : []));
  return { width, height: level.map.length, tiles, spawns, player, door, altar, gates, plates };
}
