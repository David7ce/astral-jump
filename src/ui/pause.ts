import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t } from '../content/strings';
import { isTouch } from '../core/device';
import type { Input } from '../core/input';
import type { Lang } from '../types';
import { controlsCard } from './controls';
import { drawIcon, type Icon } from './icons';
import { pin } from './pin';

export interface PauseEntry {
  icon: () => Icon;
  label: () => string;
  /** Written at the right end of the row. */
  value?: () => string;
  /** 0..1: the row carries a slider, moved by clicking, dragging or the arrows. */
  level?: { get: () => number; set: (value: number) => void };
  run: () => void;
  /** Leaves a gap above: another group starts. */
  gap?: boolean;
}

interface Row {
  entry: PauseEntry;
  y: number;
  back: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  value: Phaser.GameObjects.Text;
}

const W = 440;
const X = (VIEW_W - W) / 2;
/** Fingers need taller rows. */
let ROW_H = 36;
const GAP = 12;
const SLIDER_X = X + 190;
const SLIDER_W = 160;

/** The pause menu: a panel over the room. What each entry does is the scene's. */
export class PauseMenu {
  private panel: Phaser.GameObjects.Container | null = null;
  private card: Phaser.GameObjects.Container | null = null;
  private rows: Row[] = [];
  private index = 0;
  private readonly scene: Phaser.Scene;
  private readonly lang: () => Lang;
  private readonly entries: () => PauseEntry[];

  /** Under the title: which room this is. */
  private readonly place: () => string;

  constructor(scene: Phaser.Scene, lang: () => Lang, entries: () => PauseEntry[], place: () => string) {
    this.place = place;
    this.scene = scene;
    this.lang = lang;
    this.entries = entries;
  }

  get isOpen(): boolean {
    return this.panel !== null;
  }

  open(): void {
    this.index = 0;
    this.build();
  }

  close(): void {
    this.back();
    this.panel?.destroy(true);
    this.panel = null;
    this.rows = [];
  }

  /** Everything again: the language changed. */
  rebuild(): void {
    if (this.isOpen) this.build();
  }

  showControls(): void {
    this.back();
    this.card = controlsCard(this.scene, this.lang(), () => this.back());
  }

  /** Closes the controls; says whether they were open. */
  back(): boolean {
    if (!this.card) return false;
    this.card.destroy(true);
    this.card = null;
    return true;
  }

  private build(): void {
    this.panel?.destroy(true);
    this.rows = [];
    ROW_H = isTouch() ? 43 : 36;
    const { scene } = this;
    const entries = this.entries();
    const tall = entries.reduce((sum, entry) => sum + ROW_H + (entry.gap ? GAP : 0), 0);
    const height = tall + 86;
    const top = Math.round((VIEW_H - height) / 2) - 12;

    const shade = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x05040c, 0.78).setOrigin(0).setInteractive();
    const frame = scene.add.graphics();
    frame.fillStyle(0x0d0b1a, 0.98).fillRoundedRect(X - 20, top, W + 40, height, 8);
    frame.lineStyle(2, 0x5b6a94, 1).strokeRoundedRect(X - 20, top, W + 40, height, 8);
    const title = scene.add
      .text(VIEW_W / 2, top + 28, t(this.lang(), 'pause.title'), {
        fontFamily: 'monospace',
        fontSize: '26px',
        color: '#f2e8d5',
      })
      .setOrigin(0.5)
      .setLetterSpacing(8);
    const hint = scene.add
      .text(VIEW_W / 2, top + height + 16, t(this.lang(), 'pause.hint'), {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#98a6c4',
      })
      .setOrigin(0.5);
    const place = scene.add
      .text(VIEW_W / 2, top + 54, this.place(), { fontFamily: 'monospace', fontSize: '14px', color: '#f2c46b' })
      .setOrigin(0.5);
    const objects: Phaser.GameObjects.GameObject[] = [shade, frame, title, place, hint];

    let y = top + 68;
    entries.forEach((entry, index) => {
      if (entry.gap) {
        frame.lineStyle(1, 0x3a3358, 1).lineBetween(X, y + GAP / 2, X + W, y + GAP / 2);
        y += GAP;
      }
      const text = (x: number, origin: number) =>
        scene.add.text(x, y + ROW_H / 2, '', { fontFamily: 'monospace', fontSize: isTouch() ? '19px' : '16px' }).setOrigin(origin, 0.5);
      const back = scene.add.graphics();
      const icon = scene.add.graphics().setPosition(X + 24, y + ROW_H / 2);
      const label = text(X + 52, 0);
      const value = text(X + W - 14, 1);
      // The whole row takes the pointer, not only its letters.
      const zone = scene.add.zone(X, y, W, ROW_H).setOrigin(0).setInteractive({ useHandCursor: true });
      const focus = () => {
        if (this.index === index) return;
        this.index = index;
        this.refresh();
      };
      const onSlider = (pointer: Phaser.Input.Pointer) => {
        if (!entry.level || pointer.x < SLIDER_X - 12) return;
        this.setLevel(entry, (pointer.x - SLIDER_X) / SLIDER_W);
      };
      zone.on('pointerover', focus);
      zone.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        if (pointer.isDown) onSlider(pointer);
      });
      zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        focus();
        if (entry.level) onSlider(pointer);
        else this.run(entry);
      });
      objects.push(back, icon, label, value, zone);
      this.rows.push({ entry, y, back, icon, label, value });
      y += ROW_H;
    });

    this.panel = pin(scene.add.container(0, 0, objects)).setDepth(DEPTH.hud + 20);
    this.refresh();
  }

  private run(entry: PauseEntry): void {
    entry.run();
    this.refresh();
  }

  private setLevel(entry: PauseEntry, value: number): void {
    const next = Math.round(Phaser.Math.Clamp(value, 0, 1) * 10) / 10;
    if (!entry.level || next === entry.level.get()) return;
    entry.level.set(next);
    this.refresh();
  }

  /** The same rows with fresh words: nothing is destroyed under the pointer. */
  refresh(): void {
    this.rows.forEach(({ entry, y, back, icon, label, value }, index) => {
      const on = index === this.index;
      const colour = on ? 0x8fe6ff : 0xb9c4d8;
      back.clear();
      if (on) {
        back.fillStyle(0x354363, 0.9).fillRoundedRect(X, y + 1, W, ROW_H - 2, 5);
        back.fillStyle(0x8fe6ff, 1).fillRect(X, y + 6, 3, ROW_H - 12);
      }
      if (entry.level) {
        const at = entry.level.get();
        const mid = y + ROW_H / 2;
        back.fillStyle(0x05040c, 1).fillRect(SLIDER_X, mid - 4, SLIDER_W, 8);
        back.fillStyle(colour, 1).fillRect(SLIDER_X, mid - 4, SLIDER_W * at, 8);
        back.fillStyle(0xf2e8d5, 1).fillCircle(SLIDER_X + SLIDER_W * at, mid, 7);
      }
      drawIcon(icon, entry.icon(), colour);
      label.setText(entry.label()).setColor(on ? '#ffffff' : '#d9d2c4');
      value.setText(entry.value?.() ?? '').setColor(on ? '#8fe6ff' : '#98a6c4');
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
    const left = keys.consume('navLeft');
    const right = keys.consume('navRight');
    const enter = keys.consume('navConfirm');
    const e = keys.consume('interact');
    if (this.card) {
      if (enter || e) this.back();
      return;
    }
    if (up !== down) {
      this.index = (this.index + (down ? 1 : -1) + this.rows.length) % this.rows.length;
      this.refresh();
    }
    const entry = this.rows[this.index]?.entry;
    if (!entry) return;
    if (entry.level && left !== right) this.setLevel(entry, entry.level.get() + (right ? 0.1 : -0.1));
    if (enter || e) this.run(entry);
  }
}
