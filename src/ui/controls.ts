import type Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t, type StringKey } from '../content/strings';
import type { Lang } from '../types';
import { keyRow } from './keys';
import { pin } from './pin';

/** What it does, and how: keyboard, controller, touch. */
const ROWS: ReadonlyArray<readonly [StringKey, string[], string[], string[]]> = [
  ['controls.move', ['A', 'D', '/', '←', '→'], ['←', '→'], ['◀', '▶']],
  ['controls.jump', ['W', '/', 'SPACE'], ['A'], ['JUMP']],
  ['controls.project', ['SHIFT'], ['B', '/', 'LB', '/', 'RB'], ['SHIFT']],
  ['controls.fly', ['SHIFT', '+', 'W'], ['B', '+', 'A'], ['SHIFT', '+', 'JUMP']],
  ['controls.blink', ['SHIFT', '+', 'W', 'W'], ['B', '+', 'A', 'A'], ['SHIFT', '+', 'JUMP ×2']],
  ['controls.down', ['S'], ['↓'], ['▼']],
  ['controls.drop', ['S', '+', 'W'], ['↓', '+', 'A'], ['▼', '+', 'JUMP']],
  ['controls.light', ['E'], ['X'], ['LIGHT']],
  ['controls.pause', ['ESC'], ['START'], ['II']],
  ['controls.restart', ['R'], [], []],
];
const COLUMNS = [84, 290, 516, 700];

/** Every control of the game on one card, for the title and for the pause. */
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
  (['controls.keyboard', 'controls.pad', 'controls.touch'] as const).forEach((key, i) =>
    text(COLUMNS[i + 1], 104, t(lang, key), 12, '#8fe6ff')
  );
  ROWS.forEach(([label, ...devices], index) => {
    const y = 138 + index * 35;
    if (index % 2 === 0) stripes.fillStyle(0x151029, 1).fillRect(64, y - 17, VIEW_W - 128, 34);
    text(COLUMNS[0], y, t(lang, label), 14, '#f2c46b');
    devices.forEach((tokens, i) => {
      if (tokens.length > 0) card.add(keyRow(scene, tokens, 12).setPosition(COLUMNS[i + 1], y));
    });
  });
  text(VIEW_W / 2, VIEW_H - 40, t(lang, 'controls.back'), 14, '#8fe6ff').setOrigin(0.5);
  return pin(card).setDepth(DEPTH.hud + 30);
}
