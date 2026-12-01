/**
 * A coarse player for the rooms of the thread: the body walks, falls and jumps
 * three rows up or four tiles over a gap; the astral floods the tiles inside its
 * thread and takes the body to any lantern it reaches. Tiles, not pixels: it
 * proves that a room has a way through, not that the way feels good.
 */
import { ASTRAL_SOLID, MATERIAL_SOLID, parseLevel } from '../src/content/level.ts';
import type { LevelDef } from '../src/types.ts';

interface Options {
  /** In tiles; 0 leaves the body alone. */
  thread: number;
  /** Ignores the plates: every gate stays shut. */
  shut?: boolean;
}

export interface Solved {
  door: boolean;
  /** Tiles where the body has stood. */
  stood: Set<string>;
  /** Tiles the astral or the body went through. */
  seen: Set<string>;
  /** Longest way flown to a lantern, in tiles. */
  longest: number;
}

export function solve(level: LevelDef, { thread, shut = false }: Options): Solved {
  const parsed = parseLevel(level);
  const at = new Map(parsed.tiles.map((tile) => [`${tile.tx},${tile.ty}`, tile.kind]));
  const gates = new Map(level.objects.flatMap((o) => (o.type === 'gate' ? [[o.tx, o.id] as const] : [])));
  const plates = level.objects.flatMap((o) => (o.type === 'plate' ? [o] : []));
  const inside = (x: number, y: number) => x >= 0 && x < parsed.width && y < 20;
  const gateShut = (x: number, open?: string) => gates.has(x) && gates.get(x) !== open;
  const solid = (x: number, y: number) => MATERIAL_SOLID.has(at.get(`${x},${y}`) as never) || gateShut(x);
  const free = (x: number, y: number) =>
    inside(x, y) && y >= 0 && !solid(x, y) && at.get(`${x},${y}`) !== 'hazard';
  const stands = (x: number, y: number) =>
    free(x, y) && ['ground', 'platform'].includes(at.get(`${x},${y + 1}`) as string);

  const stood = new Set<string>();
  const seen = new Set<string>();
  let longest = 0;
  const queue: Array<[number, number]> = [];
  const land = (x: number, y: number) => {
    for (let fall = y; fall < 20; fall += 1) {
      if (!free(x, fall)) return;
      seen.add(`${x},${fall}`);
      if (stands(x, fall)) {
        const key = `${x},${fall}`;
        if (!stood.has(key)) {
          stood.add(key);
          queue.push([x, fall]);
        }
        return;
      }
    }
  };
  land(parsed.player.tx, parsed.player.ty);

  const lanterns = parsed.spawns.filter((spawn) => spawn.kind === 'lantern');
  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    // Body: straight up to three rows, then up to four tiles sideways, then down.
    for (let up = 0; up <= 3; up += 1) {
      if (!free(x, y - up)) break;
      for (const dir of [-1, 1]) {
        for (let over = 1; over <= 4; over += 1) {
          if (!free(x + dir * over, y - up)) break;
          land(x + dir * over, y - up);
        }
      }
    }
    // Down and jump on a ledge: straight through it.
    if (at.get(`${x},${y + 1}`) === 'platform') land(x, y + 2);
    if (thread === 0) continue;
    const plate = shut ? undefined : plates.find((p) => p.tx === x && p.ty === y)?.gate;
    const flies = (tx: number, ty: number) =>
      inside(tx, ty) && ty >= 0 && !ASTRAL_SOLID.has(at.get(`${tx},${ty}`) as never) &&
      !gateShut(tx, plate) && at.get(`${tx},${ty}`) !== 'hazard' && Math.hypot(tx - x, ty - y) <= thread;
    const steps = new Map([[`${x},${y}`, 0]]);
    const air: Array<[number, number]> = [[x, y]];
    while (air.length > 0) {
      const [ax, ay] = air.shift()!;
      const far = steps.get(`${ax},${ay}`)!;
      seen.add(`${ax},${ay}`);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${ax + dx},${ay + dy}`;
        if (steps.has(key) || !flies(ax + dx, ay + dy)) continue;
        steps.set(key, far + 1);
        air.push([ax + dx, ay + dy]);
      }
    }
    for (const lantern of lanterns) {
      const key = `${lantern.tx},${lantern.ty}`;
      const far = steps.get(key);
      if (far === undefined) continue;
      if (!stood.has(key)) longest = Math.max(longest, far);
      land(lantern.tx, lantern.ty);
    }
  }
  return { door: stood.has(`${parsed.door.tx},${parsed.door.ty}`), stood, seen, longest };
}
