import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { audio } from '../audio/engine';
import { Typewriter } from './typewriter';
import { isTouch } from '../core/device';
import type { Lang } from '../types';
import { t } from '../content/strings';

const PAD_X = 16;

/**
 * A dialogue box with a typewriter. The scene pauses while it is open; pressing
 * the action once finishes the line, again moves on.
 */
export class Dialogue {
  private readonly box: Phaser.GameObjects.Container;
  private readonly body: Phaser.GameObjects.Text;
  private readonly speaker: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly lang: Lang;
  private lines: string[] = [];
  private index = 0;
  private readonly writer = new Typewriter(() => audio.sfx('type'));
  private readonly panel: Phaser.GameObjects.Graphics;
  private open = false;
  private onClose: (() => void) | null = null;

  constructor(scene: Phaser.Scene, lang: Lang) {
    this.lang = lang;
    this.panel = scene.add.graphics();
    const panel = this.panel;

    this.speaker = scene.add.text(PAD_X, 8, '', { fontFamily: 'monospace', fontSize: isTouch() ? '16px' : '13px', color: '#f2c46b' });
    this.body = scene.add.text(PAD_X, isTouch() ? 31 : 27, '', {
      fontFamily: 'monospace',
      fontSize: isTouch() ? '20px' : '16px',
      color: '#f2e8d5',
      wordWrap: { width: isTouch() ? 740 : 640 },
      lineSpacing: 3,
    });
    this.hint = scene.add
      .text(0, 10, '', { fontFamily: 'monospace', fontSize: isTouch() ? '13px' : '10px', color: '#7f93b8' })
      .setOrigin(1, 0);

    this.box = scene.add
      .container(0, 0, [panel, this.speaker, this.body, this.hint])
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 5)
      .setVisible(false);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(speaker: string, lines: string[], onClose?: () => void): void {
    this.lines = lines.filter((line) => line.length > 0);
    this.index = 0;
    this.onClose = onClose ?? null;
    this.open = true;
    this.speaker.setText(speaker.toUpperCase());
    this.begin();
    this.hint.setText(t(this.lang, 'dialogue.more')).setAlpha(0.7);
    this.box.setVisible(true);
  }

  /** Starts a line: the box takes exactly the room its words need. */
  private begin(): void {
    const line = this.lines[this.index] ?? '';
    this.body.setText(line);
    const width = Math.max(this.body.width, this.speaker.width + 220) + PAD_X * 2;
    const height = this.body.height + (isTouch() ? 43 : 38);
    this.body.setText('');
    this.writer.start(line);
    this.panel.clear();
    this.panel.fillStyle(0x070610, 0.92);
    this.panel.fillRoundedRect(0, 0, width, height, 4);
    this.panel.lineStyle(1, 0x5b6a94, 0.9);
    this.panel.strokeRoundedRect(0, 0, width, height, 4);
    this.hint.setX(width - PAD_X);
    this.box.setPosition(Math.round((VIEW_W - width) / 2), VIEW_H - height - 40);
  }

  /** Returns true when the advance input was consumed. */
  update(dt: number, advance: boolean): boolean {
    if (!this.open) return false;
    let consumed = false;

    if (!this.writer.done) {
      this.body.setText(this.writer.step(dt));
      if (advance) {
        this.body.setText(this.writer.finish());
        consumed = true;
      }
    } else if (advance) {
      consumed = true;
      this.index += 1;
      if (this.index >= this.lines.length) this.close();
      else this.begin();
    }

    const last = this.index >= this.lines.length - 1;
    this.hint
      .setText(t(this.lang, last ? 'dialogue.close' : 'dialogue.more'))
      .setAlpha(this.writer.done ? 0.85 : 0.3);
    return consumed;
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.box.setVisible(false);
    const done = this.onClose;
    this.onClose = null;
    done?.();
  }

  destroy(): void {
    this.box.destroy(true);
  }
}
