import Phaser from 'phaser';
import { ASTRAL, VIEW_W, DEPTH } from '../config';
import { audio } from '../audio/engine';
import { Typewriter } from './typewriter';
import { Voice } from './voice';
import { hudLayout, LINE, PAUSE_ROOM, type ShiftState, NOTICE } from './layout';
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
let { hearts: HEARTS, bolt: BOLT, bar: BAR, key: KEY } = hudLayout();
let { x: BAR_X, y: BAR_Y, w: BAR_W, h: BAR_H } = BAR;
let HEART_STEP = 24;
let MID = LINE;

function measure(): void {
  K = hudScale();
  ({ hearts: HEARTS, bolt: BOLT, bar: BAR, key: KEY } = hudLayout(K));
  ({ x: BAR_X, y: BAR_Y, w: BAR_W, h: BAR_H } = BAR);
  HEART_STEP = Math.round(24 * K);
  MID = Math.round(LINE * K);
}

const px = (size: number): string => `${Math.round(size * K)}px`;

/** The HUD is drawn in the scene (not DOM) so it scales with the canvas. */
export class Hud {
  private readonly scene: Phaser.Scene;
  private readonly roomText: Phaser.GameObjects.Text;
  /** The drawings of the line: the diamond and the clock. */
  private readonly marks: Phaser.GameObjects.Graphics;
  private readonly showsKey: boolean;
  private readonly shardText: Phaser.GameObjects.Text;
  private readonly timeText: Phaser.GameObjects.Text;
  private readonly keyCap: Phaser.GameObjects.Graphics;
  private readonly keyText: Phaser.GameObjects.Text;
  private keyX = hudLayout(hudScale()).key.x;
  private keyState: ShiftState | null = null;
  private readonly toastBack: Phaser.GameObjects.Rectangle;
  private readonly toastText: Phaser.GameObjects.Text;
  private readonly energyBar: Phaser.GameObjects.Graphics;
  private hearts: Phaser.GameObjects.Image[] = [];
  /** The dark outline of each heart: it stays when the heart is lost. */
  private sockets: Phaser.GameObjects.Image[] = [];

  /** Length of the bar, 1 being the widest one. */
  private capacity = 1;
  private reserve: number = ASTRAL.reserve;
  private energyRatio = -1;
  private astral = false;
  private low = false;
  private hp = -1;
  private maxHp = -1;
  private toastTimer = 0;
  private readonly voice: Voice;
  private readonly writer = new Typewriter(() => audio.sfx('type'), 70);
  private shownSecond = -1;

  /** `key`: the SHIFT key beside the bar, only while it is being learned. */
  constructor(scene: Phaser.Scene, lang: Lang, { key = false } = {}) {
    this.scene = scene;
    this.voice = new Voice(scene);
    this.showsKey = key;
    measure();

    // No band behind: each thing carries its own dark outline.
    const word = (color: string) =>
      scene.add
        .text(0, MID, '', { fontFamily: 'monospace', fontSize: px(15), color })
        .setOrigin(1, 0.5)
        .setStroke('#05040c', Math.round(4 * K))
        .setScrollFactor(0)
        .setDepth(DEPTH.hud);
    this.energyBar = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);
    this.marks = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);
    this.roomText = word(CREAM);
    this.shardText = word(AMBER);
    this.timeText = word(CREAM);

    this.keyCap = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);
    const keyLabel = (x: number, y: number, size: number) =>
      scene.add
        .text(x, y, '', { fontFamily: 'monospace', fontSize: px(size), color: CREAM })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud + 1);
    this.keyText = keyLabel(KEY.x + KEY.w / 2, KEY.y + KEY.h / 2, 9).setText(t(lang, 'hud.hint')).setVisible(key);
    this.setKey('up');

    this.toastBack = scene.add
      .rectangle(VIEW_W / 2, NOTICE * K, 10, 10, 0x05040c)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1)
      .setAlpha(0);
    this.toastText = scene.add
      .text(VIEW_W / 2, NOTICE * K, '', {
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

  setRoom(id: string): void {
    this.roomText.setText(id);
    this.arrange();
  }

  setShards(count: number): void {
    this.shardText.setText(`${count}/${totalShards()}`);
    this.arrange();
  }

  /** Only rewrites the clock when the visible second changes. */
  setTime(ms: number): void {
    const second = Math.floor(ms / 1000);
    if (second === this.shownSecond) return;
    this.shownSecond = second;
    const wide = this.timeText.text.length;
    this.timeText.setText(formatTime(ms));
    if (this.timeText.text.length !== wide) this.arrange();
  }

  /** From the right: the pause, the clock, the shards and the room, each with its drawing. */
  private arrange(): void {
    const g = this.marks;
    const r = 7 * K;
    const gap = 16 * K;
    g.clear();
    let x = VIEW_W - PAUSE_ROOM * K;
    this.timeText.setX(x);
    x -= this.timeText.width + r + 2;
    g.fillStyle(0x05040c, 1).fillCircle(x, MID, r + 2);
    g.fillStyle(0xf2e8d5, 1).fillCircle(x, MID, r);
    g.fillStyle(0x05040c, 1).fillCircle(x, MID, r - 2 * K);
    g.lineStyle(Math.max(1.5, 1.5 * K), 0xf2e8d5, 1);
    g.lineBetween(x, MID, x, MID - 4 * K);
    g.lineBetween(x, MID, x + 3 * K, MID);
    x -= r + gap;
    this.shardText.setX(x);
    x -= this.shardText.width + r + 2;
    const diamond = (size: number, colour: number) => {
      g.fillStyle(colour, 1);
      g.fillTriangle(x - size * 0.75, MID, x + size * 0.75, MID, x, MID - size);
      g.fillTriangle(x - size * 0.75, MID, x + size * 0.75, MID, x, MID + size);
    };
    diamond(r + 4, 0x05040c);
    diamond(r + 1, 0xf2c46b);
    x -= r + gap;
    this.roomText.setX(x);
  }

  setHp(hp: number, max: number): void {
    if (hp === this.hp && max === this.maxHp) return;
    this.hp = hp;
    this.maxHp = max;

    if (this.hearts.length !== max) {
      for (const heart of [...this.hearts, ...this.sockets]) heart.destroy();
      const draw = (i: number, scale: number) =>
        this.scene.add
          .image(HEARTS.x + i * HEART_STEP + 10 * K, MID, 'heart')
          .setScale(scale * K)
          .setScrollFactor(0)
          .setDepth(DEPTH.hud);
      const each = Array.from({ length: max }, (_, i) => i);
      this.sockets = each.map((i) => draw(i, 1.75).setTintFill(0x05040c));
      this.hearts = each.map((i) => draw(i, 1.35));
    }
    this.hearts.forEach((heart, index) => {
      const full = index < hp;
      heart.setAlpha(full ? 1 : 0.35);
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
    // Centred, however long it is, with its bolt before it and the key after it.
    const long = Math.round(BAR_W * Math.max(0.2, Math.min(1, capacity)));
    BAR_X = Math.round((VIEW_W - long) / 2);
    BOLT = { ...BOLT, x: Math.round(BAR_X - 22 * K) };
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
    g.fillStyle(0x05040c, 1);
    g.fillRect(BAR_X - 2, BAR_Y - 2, width + 4, BAR_H + 4);
    g.lineStyle(1, 0x4b5f8a, 0.9);
    g.strokeRect(BAR_X - 2, BAR_Y - 2, width + 4, BAR_H + 4);

    const fill = Math.round((width - 4) * ratio);
    const colour = this.low ? 0xd0405a : ratio < 0.25 ? 0xd98a52 : 0x4fd6e6;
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

    // A bolt, or a padlock while the astral is spent: shape and colour both say it.
    const tint = this.low ? 0xff6a7a : this.astral ? 0xd8fbff : 0x8fe6ff;
    const bolt = (grow: number, colour: number) => {
      const cx = BOLT.x + BOLT.w / 2;
      const w = BOLT.w / 2 + grow;
      const h = BOLT.h / 2 + grow;
      g.fillStyle(colour, 1);
      if (this.low) {
        g.fillRect(cx - w, MID - 1 - grow, w * 2, h + 1 + grow);
        g.lineStyle(2 * K + grow * 2, colour, 1);
        g.beginPath();
        g.arc(cx, MID - 1, BOLT.w * 0.32, Math.PI, 0);
        g.strokePath();
        return;
      }
      g.fillTriangle(cx + w * 0.5, MID - h, cx - w, MID + h * 0.2, cx + w * 0.15, MID + h * 0.2);
      g.fillTriangle(cx - w * 0.5, MID + h, cx + w, MID - h * 0.2, cx - w * 0.15, MID - h * 0.2);
    };
    bolt(2, 0x05040c);
    bolt(0, tint);
  }

  /** A key that sinks when pressed: state by shape and word, not only by colour. */
  /** Where the bar ends, and the SHIFT key if there is one. */
  get afterBar(): { x: number; y: number } {
    return { x: this.keyX + (this.showsKey ? KEY.w + 10 : 4), y: MID };
  }

  setKey(state: ShiftState): void {
    if (state === this.keyState) return;
    this.keyState = state;
    const down = state === 'down' ? 2 : 0;
    if (!this.showsKey) return;
    const centre = this.keyX + KEY.w / 2;
    this.keyText.setX(centre);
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
  }

  /** A soft dark band behind the words: they sit over ground and sky alike. */
  private backToast(alpha: number): void {
    this.toastText.setAlpha(alpha);
    this.toastBack.setAlpha(alpha * 0.72);
  }

  /** `low`: at the foot of the screen, when what matters is above. */
  toast(text: string, tone: 'good' | 'bad' | 'plain' = 'plain', low = false): void {
    this.toastText
      .setOrigin(0.5)
      .setPosition(VIEW_W / 2, low ? 540 - 44 : NOTICE * K)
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

  /** What the one who plays thinks. */
  speak(line: string): void {
    this.voice.say(line);
  }

  /** Someone else is going to talk, in the same place. */
  quiet(): void {
    this.voice.stop();
  }

  hush(): void {
    this.voice.stop();
    this.toastTimer = 0;
    this.writer.finish();
    this.backToast(0);
  }

  update(dt: number): void {
    this.voice.update(dt);
    if (this.toastTimer <= 0) return;
    if (!this.writer.done) this.toastText.setText(this.writer.step(dt));
    this.toastTimer -= dt;
    if (this.toastTimer <= 0.6) this.backToast(Math.max(0, this.toastTimer / 0.6));
  }

  destroy(): void {
    this.voice.stop();
    this.roomText.destroy();
    this.marks.destroy();
    this.energyBar.destroy();
    this.shardText.destroy();
    this.timeText.destroy();
    this.keyCap.destroy();
    this.keyText.destroy();
    this.toastBack.destroy();
    this.toastText.destroy();
    for (const heart of [...this.hearts, ...this.sockets]) heart.destroy();
    this.hearts = [];
    this.sockets = [];
  }
}
