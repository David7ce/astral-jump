import type Phaser from 'phaser';
import { DEPTH, VIEW_W } from '../config';
import { t } from '../content/strings';
import { hudScale, isTouch } from '../core/device';
import { gamepad } from '../core/gamepad';
import type { Lang } from '../types';
import { keyRow } from './keys';
import { NOTICE } from './layout';
import { pin } from './pin';

const SUN = '☀︎';

export interface LightState {
  /** The body already has its light: before that, the key is there but dim. */
  unlocked: boolean;
  /** The room is being played: the card does not cover anything else. */
  playing: boolean;
  /** Someone is in reach, and there is light to give. */
  ready: boolean;
  /** It has not been used yet: the card explains it. */
  learning: boolean;
  /** Where the energy bar ends, on the screen. */
  after: { x: number; y: number };
}

/** The light: its key by the bar, always there, and the card that teaches it. */
export class LightGuide {
  private readonly scene: Phaser.Scene;
  private key = '';
  private card: Phaser.GameObjects.Container | null = null;
  private badge: Phaser.GameObjects.Container | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  update(lang: Lang, { unlocked, playing, ready, learning, after }: LightState): void {
    const device = gamepad.connected ? 'pad' : isTouch() ? 'touch' : 'keys';
    const key = `${lang}|${device}|${after.x}`;
    if (key !== this.key) {
      this.key = key;
      this.build(lang, device, after);
    }
    this.card?.setVisible(playing && learning);
    // It never hides: it only says whether it would do something.
    this.badge?.setAlpha(ready ? 1 : unlocked ? 0.7 : 0.3);
  }

  private build(lang: Lang, device: 'keys' | 'pad' | 'touch', after: { x: number; y: number }): void {
    const { scene } = this;
    for (const old of [this.card, this.badge]) old?.destroy(true);
    const tokens = device === 'touch' ? [SUN] : [SUN, device === 'pad' ? 'X' : 'E'];
    const big = device === 'touch';
    // On a phone the button itself is the sign.
    this.badge = big ? null : pin(keyRow(scene, tokens, 10).setPosition(after.x, after.y)).setDepth(DEPTH.hud);

    // With the other lessons, at the top, under where the notices go.
    const top = Math.round(NOTICE * hudScale()) + 30;
    const text = scene.add
      .text(0, 0, t(lang, 'light.lesson'), {
        fontFamily: 'monospace',
        fontSize: big ? '17px' : '15px',
        color: '#f2e8d5',
        align: 'center',
        wordWrap: { width: big ? 640 : 560 },
        padding: { y: 2 },
      })
      .setOrigin(0.5, 0);
    const keys = keyRow(scene, tokens, big ? 16 : 13);
    const width = text.width + 40;
    const height = text.height + 62;
    const panel = scene.add.graphics();
    panel.fillStyle(0x070610, 0.88).fillRoundedRect((VIEW_W - width) / 2, top, width, height, 6);
    panel.lineStyle(1, 0x5b6a94, 0.9).strokeRoundedRect((VIEW_W - width) / 2, top, width, height, 6);
    keys.setPosition((VIEW_W - keys.width) / 2, top + 25);
    text.setPosition(VIEW_W / 2, top + 47);
    this.card = pin(scene.add.container(0, 0, [panel, text, keys])).setDepth(DEPTH.hud + 2);
  }
}
