import type Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';

export const GROUND = 430;
export const CLOCK = { x: 650, y: 150, r: 46 };

/** The tower from outside, alone: for the intro and the ending. Nobody lights its windows. */
export function drawTower(scene: Phaser.Scene): void {
  const g = scene.add.graphics().setDepth(DEPTH.tiles);
  g.fillStyle(0x0b0916, 1);
  g.fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND);
  g.fillRect(560, 70, 180, GROUND - 70);
  g.fillTriangle(540, 72, 760, 72, 650, -20);
  g.fillRect(530, GROUND - 34, 240, 34);
  g.fillStyle(0x1c1830, 1);
  for (let y = 230; y < GROUND - 40; y += 24) {
    for (let x = 566 + ((y / 24) % 2) * 14; x < 726; x += 28) g.fillRect(x, y, 24, 2);
  }
  scene.add
    .image(CLOCK.x, CLOCK.y, 'glow')
    .setTint(0xffc878)
    .setBlendMode(1 /* ADD */)
    .setScale(3.4)
    .setAlpha(0.5)
    .setDepth(DEPTH.tiles);
  const face = scene.add.graphics().setDepth(DEPTH.platforms + 1);
  face.fillStyle(0xf2e8d5, 1).fillCircle(CLOCK.x, CLOCK.y, CLOCK.r);
  face.lineStyle(4, 0x6a4a2c, 1).strokeCircle(CLOCK.x, CLOCK.y, CLOCK.r);
  face.fillStyle(0x3a2c18, 1);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    face.fillCircle(CLOCK.x + Math.sin(a) * (CLOCK.r - 9), CLOCK.y - Math.cos(a) * (CLOCK.r - 9), i % 3 === 0 ? 3 : 1.5);
  }
}
