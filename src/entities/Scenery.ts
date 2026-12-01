import Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import { scenery } from '../content/scenery';

/** The sign of the lantern: almost nothing at the foot of the tower, clear at the top. */
const SIGN = [0.1, 0.2, 0.38, 0.6];

/** Draws the scenery of a room. It collides with nothing. */
export function buildScenery(scene: Phaser.Scene, level: ParsedLevel, id: string): void {
  const { grass, ivy, water, marks, signs } = scenery(level, id);
  const chapter = Number(id[0]);
  const over = scene.add.graphics().setDepth(DEPTH.tiles + 2);

  for (const { tx, ty } of grass) {
    for (let i = 0; i < 5; i += 1) {
      const x = tx * TILE + 4 + ((tx * 7 + i * 11) % 25);
      const high = 5 + ((tx * 5 + i * 3) % 8);
      over.lineStyle(2, i % 2 ? 0x6b6a3c : 0x55532f, 1).lineBetween(x, ty * TILE + 1, x + ((tx + i) % 5) - 2, ty * TILE - high);
    }
  }
  for (const { tx, rows } of ivy) {
    const x = tx * TILE + 6 + ((tx * 5) % 18);
    for (let y = 0; y < rows * TILE; y += 7) {
      const sway = Math.round(Math.sin(y / 19 + tx) * 4);
      over.fillStyle(0x2f4030, 1).fillRect(x + sway, y, 2, 8);
      over.fillStyle(y % 14 ? 0x46603c : 0x3a5236, 1).fillRect(x + sway + (y % 14 ? 2 : -4), y + 2, 4, 3);
    }
  }
  for (const { tx, ty } of marks) {
    const x = tx * TILE;
    const y = ty * TILE;
    if (chapter === 4) {
      // Names nobody can read any more, cut by whoever was here.
      for (let i = 0; i < 4; i += 1) {
        over.lineStyle(1, 0xb79ae0, 0.5).lineBetween(x + 5 + i * 6, y + 9 + (i % 2) * 3, x + 8 + i * 6, y + 17 - (i % 3) * 2);
        over.lineBetween(x + 4 + i * 6, y + 14, x + 9 + i * 6, y + 13);
      }
    } else {
      over.lineStyle(1, 0x8fe6ff, 0.55).lineBetween(x + 5, y + 3, x + 12, y + 12).lineBetween(x + 12, y + 12, x + 9, y + 21).lineBetween(x + 12, y + 12, x + 22, y + 17);
    }
  }
  const alpha = SIGN[chapter - 1] ?? SIGN[0];
  for (const { tx, ty } of signs) {
    const x = tx * TILE + TILE / 2;
    const y = ty * TILE + 6;
    over.lineStyle(2, 0xe8d6b0, alpha).strokeRect(x - 4, y + 3, 8, 8).lineBetween(x - 5, y + 2, x, y - 2).lineBetween(x, y - 2, x + 5, y + 2).lineBetween(x, y + 11, x, y + 20);
    over.fillStyle(0xe8d6b0, alpha).fillRect(x - 1, y + 5, 2, 4);
  }
  for (const { from, to } of water) {
    const x = from * TILE;
    const w = (to - from + 1) * TILE;
    const y = 18 * TILE + 8;
    scene.add.rectangle(x, y, w, 20 * TILE - y, 0x0a2230, 0.78).setOrigin(0).setDepth(DEPTH.platforms - 1);
    const line = scene.add.rectangle(x, y, w, 2, 0x7fb0b8, 0.55).setOrigin(0).setDepth(DEPTH.platforms - 1);
    scene.tweens.add({ targets: line, alpha: 0.25, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // The moon the stalker looks at, down here.
    const moon = scene.add.ellipse(x + w / 2, y + 16, Math.min(46, w / 2), 8, 0xf1d99a, 0.3).setDepth(DEPTH.platforms - 1);
    scene.tweens.add({ targets: moon, scaleX: 0.8, duration: 2100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
}
