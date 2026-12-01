import Phaser from 'phaser';
import { ASTRAL, VIEW_H, VIEW_W, DEPTH } from '../config';
import { audio } from '../audio/engine';
import { Typewriter } from './typewriter';
import { hudLayout, type ShiftState } from './layout';
import type { Lang } from '../types';
import { t } from '../content/strings';
import { totalShards } from '../content/chapters';
import { hudScale, isTouch } from '../core/device';
import { formatTime } from '../core/time';

const CREAM = '#f2e8d5';
const CYAN = '#8fe6ff';
const AMBER = '#f2c46b';
const BAD = '#ff8a8a';

/** Everything of the status is drawn this much bigger; set when the HUD is built. */
let K = 1;
let { hearts: HEARTS, bar: BAR, key: KEY } = hudLayout();
let { x: BAR_X, y: BAR_Y, w: BAR_W, h: BAR_H } = BAR;
let { x: HEART_X, y: HEART_Y } = HEARTS;
let HEART_STEP = 26;

function measure(): void {
  K = hudScale();
  ({ hearts: HEARTS, bar: BAR, key: KEY } = hudLayout(K));
  ({ x: BAR_X, y: BAR_Y, w: BAR_W, h: BAR_H } = BAR);
  ({ x: HEART_X, y: HEART_Y } = HEARTS);
  HEART_STEP = Math.round(26 * K);
}

const px = (size: number): string => `${Math.round(size * K)}px`;

/** The HUD is drawn in the scene (not DOM) so it scales with the canvas. */
export class Hud {
  private readonly lang: Lang;
  private readonly strip: Phaser.GameObjects.Rectangle;
  private readonly chapterText: Phaser.GameObjects.Text;
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly shardText: Phaser.GameObjects.Text;
  private readonly timeText: Phaser.GameObjects.Text;
  private readonly keyCap: Phaser.GameObjects.Graphics;
  private readonly keyText: Phaser.GameObjects.Text;
  private readonly keyNote: Phaser.GameObjects.Text;
  private keyX = hudLayout(hudScale()).key.x;
  private keyState: ShiftState | null = null;
  private readonly toastBack: Phaser.GameObjects.Rectangle;
  private readonly toastText: Phaser.GameObjects.Text;
  private readonly energyBar: Phaser.GameObjects.Graphics;
  private readonly energyLabel: Phaser.GameObjects.Text;
  private hearts: Phaser.GameObjects.Image[] = [];

  /** Length of the bar, 1 being the widest one. */
  private capacity = 1;
  private reserve: number = ASTRAL.reserve;
  private energyRatio = -1;
  private astral = false;
  private low = false;
  private hp = -1;
  private maxHp = -1;
  private toastTimer = 0;
  private readonly writer = new Typewriter(() => audio.sfx('type'), 70);
  private shownSecond = -1;

  constructor(scene: Phaser.Scene, lang: Lang) {
    this.lang = lang;
    measure();

    this.strip = scene.add
      .rectangle(0, 0, VIEW_W, 116 * K, 0x05040c, 0.5)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.chapterText = scene.add
      .text(BAR_X, Math.round(12 * K), '', {
        fontFamily: 'monospace',
        fontSize: px(15),
        color: CREAM,
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#000000', 2);

    this.levelText = scene.add
      .text(VIEW_W - BAR_X, Math.round(12 * K), '', {
        fontFamily: 'monospace',
        fontSize: px(14),
        color: AMBER,
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#000000', 2);

    this.energyBar = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);

    this.energyLabel = scene.add
      .text(BAR_X, BAR_Y + BAR_H + 5, '', {
        fontFamily: 'monospace',
        fontSize: px(10),
        color: CYAN,
      })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setAlpha(0.85);

    this.shardText = scene.add
      .text(VIEW_W - BAR_X, Math.round(46 * K), '', {
        fontFamily: 'monospace',
        fontSize: px(13),
        color: AMBER,
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#000000', 2);

    this.timeText = scene.add
      .text(VIEW_W - BAR_X, Math.round(66 * K), '', {
        fontFamily: 'monospace',
        fontSize: px(13),
        color: CREAM,
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setAlpha(0.85)
      .setShadow(2, 2, '#000000', 2);

    this.keyCap = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);
    const keyLabel = (x: number, y: number, size: number) =>
      scene.add
        .text(x, y, '', { fontFamily: 'monospace', fontSize: px(size), color: CREAM })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud + 1);
    this.keyText = keyLabel(KEY.x + KEY.w / 2, KEY.y + KEY.h / 2, 9).setText(t(lang, 'hud.hint'));
    this.keyNote = keyLabel(KEY.x + KEY.w / 2, KEY.y + KEY.h + 9, 10);
    this.setKey('up');

    this.toastBack = scene.add
      .rectangle(VIEW_W / 2, VIEW_H - 96, 10, 10, 0x05040c)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1)
      .setAlpha(0);
    this.toastText = scene.add
      .text(VIEW_W / 2, VIEW_H - 96, '', {
        fontFamily: 'monospace',
        fontSize: isTouch() ? '17px' : '15px',
        color: CREAM,
        align: 'left',
      })
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setAlpha(0)
      .setShadow(2, 2, '#000000', 3);

    this.drawEnergy();
  }

  setChapter(text: string, level: string): void {
    this.chapterText.setText(text);
    this.levelText.setText(level);
  }

  setShards(count: number): void {
    this.shardText.setText(t(this.lang, 'hud.shards', { n: `${count}/${totalShards()}` }));
  }

  /** Only rewrites the label when the visible second changes. */
  setTime(ms: number): void {
    const second = Math.floor(ms / 1000);
    if (second === this.shownSecond) return;
    this.shownSecond = second;
    this.timeText.setText(t(this.lang, 'hud.time', { time: formatTime(ms) }));
  }

  setHp(hp: number, max: number): void {
    if (hp === this.hp && max === this.maxHp) return;
    this.hp = hp;
    this.maxHp = max;

    if (this.hearts.length !== max) {
      for (const heart of this.hearts) heart.destroy();
      this.hearts = [];
      for (let i = 0; i < max; i += 1) {
        this.hearts.push(
          this.strip.scene.add
            .image(HEART_X + i * HEART_STEP, HEART_Y, 'heart')
            .setOrigin(0, 0)
            .setScale(1.7 * K)
            .setScrollFactor(0)
            .setDepth(DEPTH.hud)
        );
      }
    }
    this.hearts.forEach((heart, index) => {
      const full = index < hp;
      heart.setAlpha(full ? 1 : 0.28);
      heart.setTint(full ? 0xffffff : 0x5a4a5e);
    });
  }

  setEnergy(ratio: number, astral: boolean, locked: boolean): void {
    const clamped = Phaser.Math.Clamp(ratio, 0, 1);
    if (
      Math.abs(clamped - this.energyRatio) < 0.004 &&
      astral === this.astral &&
      locked === this.low
    ) {
      return;
    }
    this.energyRatio = clamped;
    this.astral = astral;
    this.low = locked;
    this.drawEnergy();
  }

  setCapacity(capacity: number, reserve: number = ASTRAL.reserve): void {
    this.reserve = reserve;
    // The key goes right after the bar, however long it is.
    this.keyX = BAR_X + Math.round(BAR_W * Math.max(0.2, Math.min(1, capacity))) + 10;
    const state = this.keyState ?? 'up';
    this.keyState = null;
    this.setKey(state);
    this.capacity = Math.max(0.2, Math.min(1, capacity));
    this.drawEnergy();
  }

  private drawEnergy(): void {
    const width = Math.round(BAR_W * this.capacity);
    const g = this.energyBar;
    const ratio = Math.max(0, this.energyRatio);
    g.clear();
    g.fillStyle(0x080a16, 0.8);
    g.fillRect(BAR_X - 2, BAR_Y - 2, width + 4, BAR_H + 4);
    g.lineStyle(1, 0x4b5f8a, 0.9);
    g.strokeRect(BAR_X - 2, BAR_Y - 2, width + 4, BAR_H + 4);

    const fill = Math.round((width - 4) * ratio);
    const colour = this.low ? 0x7a4a63 : ratio < 0.25 ? 0xd98a52 : 0x4fd6e6;
    g.fillStyle(colour, this.astral ? 1 : 0.9);
    g.fillRect(BAR_X, BAR_Y, fill, BAR_H);
    if (this.astral) {
      g.fillStyle(0xd8fbff, 0.35);
      g.fillRect(BAR_X, BAR_Y, fill, 3);
    }
    g.lineStyle(1, 0x081020, 0.7);
    for (let i = 1; i < 4; i += 1) {
      g.lineBetween(BAR_X + (width / 4) * i, BAR_Y, BAR_X + (width / 4) * i, BAR_Y + BAR_H);
    }

    // What waiting gives back: everything past this mark has to be found.
    const mark = BAR_X + Math.round((width - 4) * this.reserve);
    g.fillStyle(0xf2c46b, 1);
    if (this.reserve < 1) g.fillRect(mark - 1, BAR_Y - 2, 2, BAR_H + 4);

    this.energyLabel
      .setText(
        this.low
          ? `${t(this.lang, 'hud.energy')} · ${t(this.lang, 'hud.locked')}`
          : this.astral
            ? `${t(this.lang, 'hud.energy')} · ${t(this.lang, 'hud.astral')}`
            : `${t(this.lang, 'hud.energy')} ${Math.round(ratio * 100)}%`
      )
      .setColor(this.low ? BAD : this.astral ? CYAN : '#7f93b8');
  }

  /** A key that sinks when pressed: state by shape and word, not only by colour. */
  setKey(state: ShiftState): void {
    if (state === this.keyState) return;
    this.keyState = state;
    const down = state === 'down' ? 2 : 0;
    const centre = this.keyX + KEY.w / 2;
    this.keyText.setX(centre);
    this.keyNote.setX(centre);
    const look = {
      up: { face: 0x2a2745, edge: 0x6d7fa8, text: CREAM },
      down: { face: 0x8fe6ff, edge: 0xd8fbff, text: '#081020' },
      pending: { face: 0x3a4f6e, edge: 0x8fe6ff, text: CYAN },
      blocked: { face: 0x1a1626, edge: 0x5a3a48, text: '#8a7a88' },
    }[state];
    const g = this.keyCap;
    g.clear();
    g.fillStyle(0x05040c, 0.9);
    g.fillRoundedRect(this.keyX, KEY.y, KEY.w, KEY.h + 2, 3);
    g.fillStyle(look.face, 1);
    g.fillRoundedRect(this.keyX, KEY.y + down, KEY.w, KEY.h, 3);
    g.lineStyle(1.5, look.edge, 1);
    g.strokeRoundedRect(this.keyX, KEY.y + down, KEY.w, KEY.h, 3);
    if (state === 'blocked') g.lineBetween(this.keyX + 4, KEY.y + KEY.h - 3, this.keyX + KEY.w - 4, KEY.y + 3);
    this.keyText.setY(KEY.y + KEY.h / 2 + down).setColor(look.text);
    this.keyNote
      .setText(state === 'up' || state === 'down' ? '' : t(this.lang, `hud.key.${state}`))
      .setColor(state === 'blocked' ? BAD : CYAN)
      .setY(KEY.y + KEY.h + 11);
  }

  /** A soft dark band behind the words: they sit over ground and sky alike. */
  private backToast(alpha: number): void {
    this.toastText.setAlpha(alpha);
    this.toastBack.setAlpha(alpha * 0.72);
  }

  toast(text: string, tone: 'good' | 'bad' | 'plain' = 'plain'): void {
    this.toastText
      .setOrigin(0.5)
      .setPosition(VIEW_W / 2, VIEW_H - 84)
      .setText(text)
      .setColor(tone === 'bad' ? BAD : tone === 'good' ? CYAN : CREAM);
    this.toastBack.setSize(this.toastText.width + 20, this.toastText.height + 6);
    this.toastBack.setPosition(this.toastText.x, this.toastText.y).setOrigin(0.5);
    this.backToast(1);
    // The band is measured with the whole text; then the words are written in it.
    this.toastText.setOrigin(0, 0.5).setX(Math.round((VIEW_W - this.toastText.width) / 2)).setText('');
    this.writer.start(text);
    this.toastTimer = Math.max(2.4, 1.2 + text.length * 0.06);
  }

  hush(): void {
    this.toastTimer = 0;
    this.writer.finish();
    this.backToast(0);
  }

  update(dt: number): void {
    if (this.toastTimer <= 0) return;
    if (!this.writer.done) this.toastText.setText(this.writer.step(dt));
    this.toastTimer -= dt;
    if (this.toastTimer <= 0.6) this.backToast(Math.max(0, this.toastTimer / 0.6));
  }

  destroy(): void {
    this.strip.destroy();
    this.chapterText.destroy();
    this.levelText.destroy();
    this.energyBar.destroy();
    this.energyLabel.destroy();
    this.shardText.destroy();
    this.timeText.destroy();
    this.keyCap.destroy();
    this.keyText.destroy();
    this.keyNote.destroy();
    this.toastBack.destroy();
    this.toastText.destroy();
    for (const heart of this.hearts) heart.destroy();
    this.hearts = [];
  }
}
