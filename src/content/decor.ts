import type { ParsedLevel } from './level';

/**
 * Columns drawn in front of the actors, only for depth. They stand on plain
 * ground and keep two tiles clear of anything the player has to see.
 */
export function decorColumns(level: ParsedLevel): number[] {
  const busy = new Set<number>();
  const ground = new Set<number>();
  const mark = (tx: number) => {
    for (let x = tx - 1; x <= tx + 1; x += 1) busy.add(x);
  };
  for (const tile of level.tiles) {
    if (tile.kind === 'ground') {
      if (tile.ty === 16) ground.add(tile.tx);
    } else mark(tile.tx);
  }
  for (const spawn of level.spawns) mark(spawn.tx);
  mark(level.player.tx);
  mark(level.door.tx);

  const columns: number[] = [];
  for (let x = 4; x < level.width - 4; x += 1) {
    const last = columns[columns.length - 1] ?? -99;
    if (x - last >= 9 && !busy.has(x) && [x - 1, x, x + 1].every((tx) => ground.has(tx))) columns.push(x);
  }
  return columns;
}
