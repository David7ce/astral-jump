import { TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import type { Point } from './thread';

export const LIGHTS_PER_ROOM = 5;

/** The false ones: they see the astral come, and go slower than it flies. */
export const LURE = { sight: 3.5 * TILE, flee: 90, back: 50, away: 4 * TILE } as const;

/**
 * One step of a false light: away from the body while the astral is close, never
 * further than its leash from home; alone, it drifts back.
 */
export function lure(at: Point, home: Point, astral: Point | null, body: Point | null, dt: number): Point {
  const chased = astral !== null && body !== null && Math.hypot(astral.x - at.x, astral.y - at.y) < LURE.sight;
  if (!chased) {
    const far = Math.hypot(home.x - at.x, home.y - at.y);
    const step = Math.min(far, LURE.back * dt);
    return far === 0 ? at : { x: at.x + ((home.x - at.x) / far) * step, y: at.y + ((home.y - at.y) / far) * step };
  }
  const far = Math.hypot(at.x - body.x, at.y - body.y) || 1;
  const x = at.x + ((at.x - body.x) / far) * LURE.flee * dt;
  const y = at.y + ((at.y - body.y) / far) * LURE.flee * dt;
  const out = Math.hypot(x - home.x, y - home.y);
  const keep = out > LURE.away ? LURE.away / out : 1;
  return { x: home.x + (x - home.x) * keep, y: home.y + (y - home.y) * keep };
}

/**
 * Where the lights of a room hang: they exist only in the astral world, in free
 * air a short flight above ground where a body can stand, spread along the room.
 * They give energy and nothing depends on them.
 */
export function lightSpots(level: ParsedLevel): Array<{ tx: number; ty: number }> {
  const at = new Map(level.tiles.map(({ tx, ty, kind }) => [`${tx},${ty}`, kind]));
  const taken = [...level.spawns, level.door, level.player];
  const open = (x: number, y: number) => !at.has(`${x},${y}`) && !level.gates.includes(x);
  const clear = (x: number, y: number) =>
    [-1, 0, 1].every((dx) => [-1, 0, 1].every((dy) => open(x + dx, y + dy))) &&
    taken.every((spot) => Math.hypot(spot.tx - x, spot.ty - y) > 2.5);
  const spots: Array<{ tx: number; ty: number }> = [];
  for (let tx = 8; tx < level.width - 5; tx += 1) {
    if (spots.some((spot) => tx - spot.tx < 7)) continue;
    for (let floor = 5; floor < level.height; floor += 1) {
      const kind = at.get(`${tx},${floor}`);
      if (kind !== 'ground' && kind !== 'platform') continue;
      // Low and high by turns, always over somewhere to come back to.
      const ty = floor - (spots.length % 2 === 0 ? 4 : 5);
      const reachable = Array.from({ length: floor - ty - 1 }, (_, i) => floor - 1 - i).every((y) => open(tx, y));
      if (ty < 3 || !reachable || !clear(tx, ty)) continue;
      spots.push({ tx, ty });
      break;
    }
  }
  // Too many would be a trail: keep some, evenly.
  const step = spots.length / LIGHTS_PER_ROOM;
  return step <= 1 ? spots : Array.from({ length: LIGHTS_PER_ROOM }, (_, i) => spots[Math.floor(i * step)]);
}
