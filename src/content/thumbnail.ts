import type { ParsedLevel } from './level';

export interface ThumbCell {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: string;
}

/** The room in miniature, as boxes inside a `width` x `height` frame. */
export function thumbnail(level: ParsedLevel, width: number, height: number): ThumbCell[] {
  const sx = width / level.width;
  const sy = height / level.height;
  const box = (tx: number, ty: number, kind: string): ThumbCell => ({ x: tx * sx, y: ty * sy, w: sx, h: sy, kind });
  return [
    ...level.tiles.map((tile) => box(tile.tx, tile.ty, tile.kind)),
    ...level.spawns
      .filter((spawn) => spawn.kind === 'shard' || spawn.kind === 'ally')
      .map((spawn) => box(spawn.tx, spawn.ty, spawn.kind)),
    box(level.door.tx, level.door.ty, 'door'),
  ];
}
