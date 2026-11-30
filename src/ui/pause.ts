import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t } from '../content/strings';
import type { Input } from '../core/input';
import type { Lang } from '../types';

export interface PauseEntry {
  label: string;
  run: () => void;
}

/** The pause menu: a panel over the room. What each entry does is the scene's. */
export class PauseMenu {
  private panel: Phaser.GameObjects.Container | null = null;
  private items: Phaser.GameObjects.Text[] = [];
  private shown: PauseEntry[] = [];
  private index = 0;
  private readonly scene: Phaser.Scene;
  private readonly lang: () => Lang;
  private readonly entries: () => PauseEntry[];

  constructor(scene: Phaser.Scene, lang: () => Lang, entries: () => PauseEntry[]) {
    this.scene = scene;
    this.lang = lang;
    this.entries = entries;
  }

  get isOpen(): boolean {
    return this.panel !== null;
  }

  open(): void {
    this.index = 0;
    this.render();
  }

  close(): void {
    this.panel?.destroy(true);
    this.panel = null;
    this.items = [];
    this.shown = [];
  }

  /** Draws it again: a label changed. */
  render(): void {
    this.panel?.destroy(true);
    this.items = [];
    this.shown = this.entries();

    const shade = this.scene.add.graphics();
    shade.fillStyle(0x05040c, 0.88);
    shade.fillRect(0, 0, VIEW_W, VIEW_H);

    const text = (y: number, value: string, size: number, color: string) =>
      this.scene.add
        .text(VIEW_W / 2, y, value, { fontFamily: 'monospace', fontSize: `${size}px`, color })
        .setOrigin(0.5);
    const objects: Phaser.GameObjects.GameObject[] = [
      shade,
      text(150, t(this.lang(), 'pause.title'), 38, '#f2e8d5').setLetterSpacing(10),
      text(VIEW_H - 60, t(this.lang(), 'pause.hint'), 13, '#7f93b8'),
    ];

    this.shown.forEach((entry, index) => {
      const item = text(212 + index * 33, '', 20, '#d9d2c4').setInteractive({ useHandCursor: true });
      item.on('pointerover', () => {
        this.index = index;
        this.refresh();
      });
      item.on('pointerdown', () => {
        this.index = index;
        entry.run();
      });
      objects.push(item);
      this.items.push(item);
    });

    this.panel = this.scene.add
      .container(0, 0, objects)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 20);
    this.refresh();
  }

  private refresh(): void {
    this.items.forEach((item, index) => {
      const selected = index === this.index;
      item
        .setText(`${selected ? '› ' : '  '}${this.shown[index]?.label ?? ''}`)
        .setColor(selected ? '#8fe6ff' : '#d9d2c4');
    });
  }

  update(keys: Input): void {
    // Up, W, Space and the pad's A all queue `jump` next to a nav edge. The
    // menu acts on the nav edges only; the jump is dropped here so it cannot
    // be read as a second confirm one frame later and toggle the entry twice
    // or jump the cursor to "quit".
    keys.consume('jump');
    const up = keys.consume('navUp');
    const down = keys.consume('navDown');
    if (up || down) {
      this.index = (this.index + (down ? 1 : -1) + this.shown.length) % this.shown.length;
      this.refresh();
    }
    if (keys.consume('navConfirm')) this.shown[this.index]?.run();
  }
}
