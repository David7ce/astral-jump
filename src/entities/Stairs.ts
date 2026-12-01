import Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import { stairAt } from '../systems/stairs';
import type { StairsSpec } from '../types';

const STEP = 16;

/** Draws the great stairs: low steps of worn stone, a rail, and two posts that say here it begins. */
export function drawStairs(scene: Phaser.Scene, spec: StairsSpec): void {
  const g = scene.add.graphics().setDepth(DEPTH.tiles + 2);
  const bottom = 20 * TILE;
  for (let x = spec.from * TILE; x < (spec.to + 1) * TILE; x += STEP) {
    const y = stairAt(spec, Math.min(x + STEP, spec.to * TILE))!;
    g.fillStyle(0x1b1733, 1).fillRect(x, y, STEP, bottom - y);
    g.fillStyle(0x352c56, 1).fillRect(x, y, STEP, 4);
    g.fillStyle(0x5a4c80, 1).fillRect(x, y, STEP, 1);
    g.fillStyle(0x0e0b1c, 1).fillRect(x, y + 4, 2, 6);
    for (let by = Math.ceil((y + 14) / 16) * 16; by < bottom; by += 16) g.fillStyle(0x120f24, 1).fillRect(x, by, STEP, 1);
    if ((x / STEP) % 3 === 0) g.fillStyle(0x120f24, 1).fillRect(x, y + 16, 1, bottom - y - 16);
  }
  const back = scene.add.graphics().setDepth(DEPTH.tiles - 1);
  for (let x = spec.from * TILE + 34; x < spec.to * TILE; x += 44) {
    const y = stairAt(spec, x)!;
    back.fillStyle(0x231c3a, 1).fillRect(x, y - 34, 8, 36);
    back.fillStyle(0x3a3056, 1).fillRect(x, y - 34, 2, 36);
  }
  const from = { x: spec.from * TILE + 34, y: stairAt(spec, spec.from * TILE + 34)! - 36 };
  const to = { x: spec.to * TILE, y: stairAt(spec, spec.to * TILE)! - 36 };
  back.lineStyle(7, 0x2e2650, 1).lineBetween(from.x, from.y, to.x, to.y);
  back.lineStyle(2, 0x5a4c80, 1).lineBetween(from.x, from.y - 3, to.x, to.y - 3);
  // The gate: two posts with the sign of the lantern, worn by many hands.
  for (const x of [spec.from * TILE - 122, spec.from * TILE + 4]) {
    const high = 132;
    const y = spec.low * TILE;
    back.fillStyle(0x1b1631, 1).fillRect(x, y - high, 26, high);
    back.fillStyle(0x3a3056, 1).fillRect(x, y - high, 3, high);
    back.fillStyle(0x2c2444, 1).fillRect(x - 5, y - high - 10, 36, 12).fillRect(x - 5, y - 14, 36, 14);
    back.fillStyle(0x5a4c80, 1).fillRect(x - 5, y - high - 10, 36, 2);
    back.lineStyle(2, 0xe8d6b0, 0.75).strokeRect(x + 8, y - high + 30, 10, 10).lineBetween(x + 6, y - high + 29, x + 13, y - high + 23).lineBetween(x + 13, y - high + 23, x + 20, y - high + 29).lineBetween(x + 13, y - high + 40, x + 13, y - high + 56);
    for (let h = 0; h < 46; h += 6) back.fillStyle(h % 12 ? 0x33503a : 0x263c30, 1).fillRect(x + 20 + Math.sin(h / 9) * 4, y - high + h, 4, 4);
  }
}
