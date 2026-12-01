import type Phaser from 'phaser';
import { DEPTH, TILE, VIEW_W } from '../config';
import { t, type StringKey } from '../content/strings';
import { hudScale, isTouch } from '../core/device';
import { gamepad } from '../core/gamepad';
import { LESSONS, lessonAt, type Lesson } from '../systems/tutorial';
import type { Lang } from '../types';
import { keyRow } from './keys';
import { pin } from './pin';

type Device = 'keys' | 'pad' | 'touch';

const KEYS: Record<Lesson, Record<Device, string[]>> = {
  move: { keys: ['A', 'D', '/', '←', '→'], pad: ['←', '→'], touch: ['◀', '▶'] },
  jump: { keys: ['W', '/', 'SPACE'], pad: ['A'], touch: ['▲', '▶'] },
  cross: { keys: ['SHIFT', '+', 'D'], pad: ['B', '+', '→'], touch: ['SHIFT', '+', '▶'] },
  fly: { keys: ['SHIFT', '+', 'W', '+', 'D'], pad: ['B', '+', 'A', '+', '→'], touch: ['SHIFT', '+', '▲', '▶'] },
  blink: { keys: ['SHIFT', '+', 'W', 'W'], pad: ['B', '+', 'A', 'A'], touch: ['SHIFT', '+', '▲', '▲'] },
  door: { keys: ['D'], pad: ['→'], touch: ['▶'] },
};

/** Right under the status strip. */
let TOP = 124;

/** The card that teaches: one lesson at a time, with the keys of what is being used. */
export class Coach {
  private readonly scene: Phaser.Scene;
  private readonly onSkip: () => void;
  private lang: Lang;
  private card: Phaser.GameObjects.Container | null = null;
  private index = 0;
  private shown = '';

  constructor(scene: Phaser.Scene, lang: Lang, onSkip: () => void) {
    this.scene = scene;
    this.lang = lang;
    this.onSkip = onSkip;
  }

  setLang(lang: Lang): void {
    this.lang = lang;
  }

  update(x: number, astral: boolean): void {
    const column = Math.floor(x / TILE);
    this.index = lessonAt(this.index, column, astral);
    const { id, until } = LESSONS[this.index];
    const device: Device = gamepad.connected ? 'pad' : isTouch() ? 'touch' : 'keys';
    const letGo = astral && column >= until;
    const state = `${id}|${device}|${letGo}|${this.lang}`;
    if (state === this.shown) return;
    this.shown = state;
    this.draw(id, device, letGo);
  }

  private draw(id: Lesson, device: Device, letGo: boolean): void {
    const { scene, lang } = this;
    this.card?.destroy(true);
    const big = isTouch();
    TOP = Math.round(116 * hudScale()) + 8;
    const key: StringKey = letGo
      ? device === 'touch'
        ? 'tutorial.backTouch'
        : 'tutorial.back'
      : `tutorial.${id}`;
    const text = scene.add
      .text(0, 0, t(lang, key), {
        fontFamily: 'monospace',
        fontSize: big ? '19px' : '15px',
        color: '#f2e8d5',
        align: 'center',
        wordWrap: { width: big ? 640 : 560 },
      })
      .setOrigin(0.5);
    const keys = letGo ? null : keyRow(scene, KEYS[id][device], big ? 16 : 13);
    const skip = scene.add
      .text(0, 0, t(lang, device === 'keys' ? 'tutorial.skipKey' : 'tutorial.skip'), {
        fontFamily: 'monospace',
        fontSize: big ? '17px' : '13px',
        color: '#8fe6ff',
        backgroundColor: '#1b1636',
        padding: { x: 12, y: 7 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.onSkip());

    const width = Math.max(text.width, keys?.width ?? 0, 300) + 40;
    const height = text.height + (keys ? 40 : 0) + 40;
    const panel = scene.add.graphics();
    panel.fillStyle(0x070610, 0.88).fillRoundedRect((VIEW_W - width) / 2, TOP, width, height, 6);
    panel.lineStyle(1, 0x5b6a94, 0.9).strokeRoundedRect((VIEW_W - width) / 2, TOP, width, height, 6);
    LESSONS.forEach((_, i) => {
      panel.fillStyle(i < this.index ? 0xf2c46b : i === this.index ? 0x8fe6ff : 0x3a3358, 1);
      panel.fillCircle(VIEW_W / 2 + (i - (LESSONS.length - 1) / 2) * 16, TOP + height - 13, 4);
    });
    text.setPosition(VIEW_W / 2, TOP + 12 + text.height / 2);
    keys?.setPosition((VIEW_W - keys.width) / 2, TOP + text.height + 34);
    skip.setPosition(VIEW_W / 2, TOP + height + 22);
    this.card = pin(scene.add.container(0, 0, [panel, text, ...(keys ? [keys] : []), skip])).setDepth(DEPTH.hud + 2);
  }
}
