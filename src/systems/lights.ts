import type { ParsedLevel } from '../content/level';

export const LIGHTS_PER_ROOM = 5;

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
