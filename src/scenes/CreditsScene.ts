import Phaser from 'phaser';
import { totalShards } from '../content/chapters';
import { t } from '../content/strings';
import { music } from '../audio/music';
import { FIRST_ROOMS } from '../core/leaderboard';
import { activeProfile, leaderboard, loadSettings, recordRun, saveSettings } from '../core/save';
import { gamepad } from '../core/gamepad';
import { formatTime } from '../core/time';
import { DEPTH, VIEW_H } from '../config';
import { ensureBackdropTextures } from '../core/backdrop';
import { Outside, SUMMIT } from '../core/tower';
import type { Run } from '../core/run';
import type { Lang } from '../types';

interface CreditsData {
  run?: Run;
  /** True the first time the run finishes with all nine shards. */
  unlocked?: boolean;
  /** The first time the tower is finished. */
  midnight?: boolean;
  /** Opened from the title, with this body chosen: nothing was played. */
  selected?: number;
}

/**
 * The card after the ending. It owns nothing but the roll of names and the
 * run the player finished with; the story card hands over and goes away.
 */
export class CreditsScene extends Phaser.Scene {
  private run?: Run;
  private selected?: number;
  private lang: Lang = 'es';
  private ready = false;
  private shown = false;
  private lines: Phaser.GameObjects.Text[] = [];
  private prompt!: Phaser.GameObjects.Text;
  private bestMs = 0;
  private newRecord = false;
  private unlockedNow = false;
  private midnightNow = false;

  constructor() {
    super('credits');
  }

  init(data: CreditsData = {}): void {
    this.run = data.run;
    this.selected = data.selected;
    this.unlockedNow = data.unlocked === true;
    this.midnightNow = data.midnight === true;
    const settings = loadSettings();
    this.lang = settings.language;
    this.bestMs = settings.bestTimeMs ?? 0;
    this.newRecord = false;

    const time = Math.round(this.run?.timeMs ?? 0);
    if (this.run && !this.run.counts) return;
    if (this.run?.midnight) {
      // Midnight has its own record and never enters the board.
      const old = settings.midnightBestMs ?? 0;
      this.newRecord = old > 0 && time < old;
      this.bestMs = old > 0 ? Math.min(old, time) : time;
      saveSettings({ ...settings, midnightBestMs: this.bestMs });
      return;
    }
    if (this.run && !this.run.isBonus && !this.run.replay) {
      recordRun(this.run.character.id, time, this.run.shards.size, this.run.rooms);
    }
    const bestRooms = settings.bestRooms ?? FIRST_ROOMS;
    const rooms = this.run?.rooms ?? bestRooms;
    const longer = rooms > bestRooms;
    const faster = rooms === bestRooms && time < this.bestMs;
    // The attic is a victory lap: it never competes for the main record.
    if (!this.run?.isBonus && !this.run?.replay && time > 0 && (this.bestMs === 0 || longer || faster)) {
      const old = this.bestMs;
      // The record of the shorter tower moves to the board instead of being lost.
      const logged = leaderboard().some(
        (row) => row.playerId === activeProfile()?.id && row.character !== null && row.rooms === bestRooms && row.timeMs <= old
      );
      if (longer && old > 0 && !logged) recordRun('', old, 0, bestRooms);
      this.newRecord = old > 0 && !longer;
      this.bestMs = time;
      saveSettings({ ...settings, bestTimeMs: time, bestRooms: rooms });
    }
  }

  create(): void {
    this.ready = false;
    this.shown = false;
    this.lines = [];
    ensureBackdropTextures(this);
    // The tower keeps company: from its lantern, slowly down to the one who sleeps no more.
    const outside = new Outside(this, 'night');
    outside.light();
    outside.time(12);
    const { main } = this.cameras;
    main.setScroll(0, SUMMIT).fadeIn(1400, 5, 4, 12);
    this.tweens.add({ targets: main, scrollY: 0, delay: 1500, duration: 24000, ease: 'Sine.easeInOut' });
    const veil = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud - 2);
    veil.fillGradientStyle(0x05040c, 0x05040c, 0x05040c, 0x05040c, 0.9, 0, 0.9, 0).fillRect(0, 0, 620, VIEW_H);

    const left = 56;
    let y = 46;
    const line = (value: string, size: number, colour: string, gap: number, spacing = 0) => {
      const text = this.add
        .text(left, y, value, { fontFamily: 'monospace', fontSize: `${size}px`, color: colour, wordWrap: { width: 440 } })
        .setLetterSpacing(spacing)
        .setShadow(2, 2, '#05040c', 3)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud)
        .setAlpha(0);
      y += text.height + gap;
      this.lines.push(text);
      return text;
    };

    line('ASTRAL JUMP', 36, '#f2e8d5', 2, 6);
    line(t(this.lang, 'credits.by'), 12, '#98a6c4', 20);
    const roles: Array<[string, string]> = [
      [t(this.lang, 'credits.role.design'), 'David7ce'],
      [t(this.lang, 'credits.role.music'), 'David7ce'],
      [t(this.lang, 'credits.role.engine'), 'Phaser 3 (MIT) · TypeScript · Vite'],
      [t(this.lang, 'credits.role.jam'), 'Game Off 2026 · SHIFT'],
    ];
    for (const [role, value] of roles) {
      line(role.toUpperCase(), 11, '#8fa0c8', 1, 2);
      line(value, 17, '#f2e8d5', 9);
    }
    line(t(this.lang, 'credits.ai'), 11, '#8f98ac', 14);
    if (this.run) {
      const run = t(this.lang, 'credits.run', {
        body: (this.run.midnight ? '☾ ' : '') + this.run.character.name,
        shards: this.run.shards.size,
        total: totalShards(),
        time: formatTime(this.run.timeMs),
      });
      line(run, 16, '#8fe6ff', 3);
      if (this.bestMs > 0) line(t(this.lang, this.newRecord ? 'credits.record.new' : 'credits.record', { time: formatTime(this.bestMs) }), 13, '#f2c46b', 10);
    }
    if (this.unlockedNow) line(t(this.lang, 'credits.attic'), 14, '#fff0c8', 2);
    if (this.midnightNow) line(t(this.lang, 'credits.midnight'), 14, '#fff0c8', 2);
    y += 8;
    line(t(this.lang, 'credits.thanks'), 22, '#f2c46b', 0, 3);

    // One after another, rising a little, like the lights of the bell.
    this.lines.forEach((text, i) => {
      const at = text.y;
      text.setY(at + 14);
      this.tweens.add({ targets: text, alpha: 1, y: at, delay: 900 + i * 420, duration: 900, ease: 'Sine.easeOut' });
    });
    this.time.delayedCall(900 + this.lines.length * 420 + 900, () => this.reveal());
    this.prompt = this.add
      .text(left, VIEW_H - 30, t(this.lang, 'credits.back'), { fontFamily: 'monospace', fontSize: '13px', color: '#8fe6ff' })
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    music.play('finale');
    music.setAstral(false);
    music.setVolume(0.8);

    this.input.on('pointerdown', () => this.back());
    const kb = this.input.keyboard;
    kb?.on('keydown-SPACE', () => this.back());
    kb?.on('keydown-ENTER', () => this.back());
    kb?.on('keydown-E', () => this.back());
    kb?.on('keydown-ESC', () => this.back());

    this.time.delayedCall(700, () => {
      this.ready = true;
    });
  }

  /** Everything at once, for whoever does not want to wait. */
  private reveal(): void {
    if (this.shown) return;
    this.shown = true;
    for (const text of this.lines) {
      const [tween] = this.tweens.getTweensOf(text);
      tween?.complete();
      text.setAlpha(1);
    }
    this.tweens.add({ targets: this.prompt, alpha: 1, duration: 420 });
  }

  private back(): void {
    if (!this.ready) return;
    // The first press shows everything; the second one leaves.
    if (!this.shown) {
      this.reveal();
      return;
    }
    this.ready = false;
    this.scene.start('title', this.run ? {} : { selected: this.selected, focus: 'credits' });
  }

  update(): void {
    gamepad.update();
    const pressed = gamepad.pressed;
    if (pressed.jump || pressed.astral || pressed.back) this.back();
  }
}
