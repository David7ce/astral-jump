import type Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { isTouch } from '../core/device';

/*
 * Who talks, at a glance. A character: a box with its name, at the bottom. The
 * narrator: slanted words with no box, at the bottom. What the game says (notices,
 * lessons): at the top.
 */

/** What is left free under anything at the bottom: on a phone, the edge eats some. */
export const bottomMargin = (): number => (isTouch() ? 44 : 32);

/** The narrator. */
export function narrate(scene: Phaser.Scene, words = ''): Phaser.GameObjects.Text {
  return scene.add
    .text(VIEW_W / 2, VIEW_H - bottomMargin(), words, { ...NARRATOR, fontSize: '19px', align: 'center', wordWrap: { width: 800 } })
    .setOrigin(0.5, 1)
    .setScrollFactor(0)
    .setDepth(DEPTH.hud)
    .setShadow(2, 2, '#05040c', 4);
}

/** Room under the letters too: slanted and low ones were cut. */
export const NARRATOR = { fontFamily: 'monospace', fontStyle: 'italic', color: '#d6cdf2', padding: { x: 4, y: 4 } } as const;

/** The box of whoever speaks. */
export function speechBox(g: Phaser.GameObjects.Graphics, width: number, height: number): void {
  g.clear();
  g.fillStyle(0x070610, 0.92).fillRoundedRect(0, 0, width, height, 4);
  g.lineStyle(1, 0xf2c46b, 0.8).strokeRoundedRect(0, 0, width, height, 4);
}

const PAD = 16;

/** What the one who plays thinks: the box of a dialogue, that nobody has to close. */
export class Voice {
  private readonly scene: Phaser.Scene;
  private box: Phaser.GameObjects.Container | null = null;
  private left = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** `Iris: «words»`, as it is written in the story. */
  say(line: string): void {
    this.stop();
    const { scene } = this;
    const [, name, words] = /^([^:]+): [«"](.*)[»"]$/s.exec(line) ?? [null, '', line];
    const big = isTouch();
    const speaker = scene.add.text(PAD, 8, name.toUpperCase(), { fontFamily: 'monospace', fontSize: big ? '16px' : '13px', color: '#f2c46b' });
    const body = scene.add.text(PAD, big ? 31 : 27, words, {
      fontFamily: 'monospace',
      fontSize: big ? '19px' : '16px',
      color: '#f2e8d5',
      wordWrap: { width: big ? 580 : 640 },
      lineSpacing: 3,
      padding: { y: 2 },
    });
    const width = Math.max(body.width, speaker.width) + PAD * 2;
    const height = body.y + body.height + 14;
    const panel = scene.add.graphics();
    speechBox(panel, width, height);
    for (const part of [panel, speaker, body]) part.setScrollFactor(0);
    this.box = scene.add
      .container(Math.round((VIEW_W - width) / 2), VIEW_H - height - bottomMargin(), [panel, speaker, body])
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 4);
    this.left = Math.max(2.8, 1.4 + words.length * 0.06);
  }

  update(dt: number): void {
    if (!this.box) return;
    this.left -= dt;
    this.box.setAlpha(Math.min(1, Math.max(0, this.left / 0.5)));
    if (this.left <= 0) this.stop();
  }

  stop(): void {
    this.box?.destroy(true);
    this.box = null;
  }
}
