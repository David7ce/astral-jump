import type Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t, type StringKey } from '../content/strings';
import { isTouch } from '../core/device';
import type { Lang } from '../types';
import { pin } from './pin';

/** What Midnight is, before it begins. */
export function midnightCard(scene: Phaser.Scene, lang: Lang, replaces: boolean, onYes: () => void, onNo: () => void): Phaser.GameObjects.Container {
  const card = scene.add.container(0, 0);
  const shade = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x05040c, 0.86).setOrigin(0).setInteractive();
  shade.on('pointerdown', onNo);
  const panel = scene.add.graphics();
  panel.fillStyle(0x0d0b1a, 0.97).fillRoundedRect(170, 78, 620, 384, 8);
  panel.lineStyle(2, 0x8a76c0, 1).strokeRoundedRect(170, 78, 620, 384, 8);
  // The clock at twelve: what gives it its name.
  panel.fillStyle(0xe6d8bc, 1).fillCircle(240, 138, 30);
  panel.lineStyle(3, 0x1c1830, 1).lineBetween(240, 138, 240, 114);
  panel.lineStyle(5, 0x1c1830, 1).lineBetween(240, 138, 240, 122);
  card.add([shade, panel]);
  const text = (x: number, y: number, value: string, size: number, colour: string) => {
    const object = scene.add.text(x, y, value, { fontFamily: 'monospace', fontSize: `${size}px`, color: colour, wordWrap: { width: 540 } });
    card.add(object);
    return object;
  };
  text(290, 112, t(lang, 'title.midnight'), 28, '#f2e8d5').setLetterSpacing(3);
  text(290, 148, t(lang, 'midnight.what'), 14, '#98a6c4');
  (['midnight.heart', 'midnight.body', 'midnight.foes', 'midnight.record'] as StringKey[]).forEach((key, i) => {
    panel.fillStyle(0xf2c46b, 1).fillRect(222, 206 + i * 34, 7, 7);
    text(244, 198 + i * 34, t(lang, key), 16, '#d9d2c4');
  });
  if (replaces) text(222, 344, t(lang, 'midnight.replaces'), 13, '#ff9a8a');
  const button = (x: number, key: StringKey, colour: string, act: () => void) => {
    const object = text(x, 396, t(lang, key), isTouch() ? 19 : 16, colour).setPadding(16, 10).setBackgroundColor('#151029').setOrigin(0.5, 0);
    object.setInteractive({ useHandCursor: true }).on('pointerdown', (_p: unknown, _x: number, _y: number, event: Phaser.Types.Input.EventData) => {
      event.stopPropagation();
      act();
    });
  };
  button(360, 'midnight.yes', '#f2c46b', onYes);
  button(610, 'midnight.no', '#8fe6ff', onNo);
  return pin(card).setDepth(DEPTH.hud + 30);
}
