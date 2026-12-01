import type Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t, type StringKey } from '../content/strings';
import { isTouch } from '../core/device';
import type { Lang } from '../types';
import { keyRow } from './keys';
import { pin } from './pin';

/** What it does, and how: keyboard, controller, touch. */
const ROWS: ReadonlyArray<readonly [StringKey, string[], string[], string[]]> = [
  ['controls.move', ['A', 'D', '/', '←', '→'], ['←', '→'], ['◀', '▶']],
  ['controls.jump', ['W', '/', 'SPACE'], ['A'], ['▲']],
  ['controls.project', ['SHIFT'], ['B', '/', 'LB', '/', 'RB'], ['SHIFT']],
  ['controls.fly', ['SHIFT', '+', 'W'], ['B', '+', 'A'], ['SHIFT', '+', '▲']],
  ['controls.blink', ['SHIFT', '+', 'W', 'W'], ['B', '+', 'A', 'A'], ['SHIFT', '+', '▲', '▲']],
  ['controls.down', ['S'], ['↓'], ['▼']],
  ['controls.drop', ['S', 'S'], ['↓', '↓'], ['▼', '▼']],
  ['controls.light', ['E'], ['X'], ['☀\uFE0E']],
  ['controls.pause', ['ESC'], ['START'], ['II']],
  ['controls.restart', ['R'], [], []],
];
/** Only what is in the hands: keyboard and controller, or the phone. */
const COLUMNS = { keys: [130, 400, 660], touch: [200, 560] };

/** The controls of this device on one card, for the title and for the pause. */
export function controlsCard(scene: Phaser.Scene, lang: Lang, onClose: () => void): Phaser.GameObjects.Container {
  const card = scene.add.container(0, 0);
  const text = (x: number, y: number, value: string, size: number, color: string) => {
    const object = scene.add
      .text(x, y, value, { fontFamily: 'monospace', fontSize: `${size}px`, color })
      .setOrigin(0, 0.5);
    card.add(object);
    return object;
  };
  const shade = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x05040c, 0.97).setOrigin(0).setInteractive();
  shade.on('pointerdown', onClose);
  const stripes = scene.add.graphics();
  card.add([shade, stripes]);

  text(VIEW_W / 2, 54, t(lang, 'controls.title'), 28, '#f2e8d5').setOrigin(0.5).setLetterSpacing(8);
  const touch = isTouch();
  const columns = touch ? COLUMNS.touch : COLUMNS.keys;
  const heads = touch ? (['controls.touch'] as const) : (['controls.keyboard', 'controls.pad'] as const);
  heads.forEach((key, i) =>
    text(columns[i + 1], 104, t(lang, key), 12, '#8fe6ff')
  );
  const rows = ROWS.map(([label, keys, pad, fingers]) => ({ label, devices: touch ? [fingers] : [keys, pad] })).filter(
    ({ devices }) => devices.some((tokens) => tokens.length > 0)
  );
  rows.forEach(({ label, devices }, index) => {
    const y = 138 + index * (touch ? 38 : 35);
    if (index % 2 === 0) stripes.fillStyle(0x151029, 1).fillRect(64, y - 17, VIEW_W - 128, 34);
    text(columns[0], y, t(lang, label), touch ? 17 : 14, '#f2c46b');
    devices.forEach((tokens, i) => {
      if (tokens.length > 0) card.add(keyRow(scene, tokens, touch ? 15 : 12).setPosition(columns[i + 1], y));
    });
  });
  text(VIEW_W / 2, VIEW_H - 40, t(lang, 'controls.back'), 14, '#8fe6ff').setOrigin(0.5);
  return pin(card).setDepth(DEPTH.hud + 30);
}
