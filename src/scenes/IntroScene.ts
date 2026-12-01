import Phaser from 'phaser';
import { audio } from '../audio/engine';
import { music } from '../audio/music';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t, type StringKey } from '../content/strings';
import { astralKey, characterKey } from '../core/art';
import { gamepad } from '../core/gamepad';
import { loadSettings } from '../core/save';
import { Run } from '../core/run';
import type { Lang } from '../types';

interface IntroData {
  /** The run that was asked for. */
  run: Run;
  /** The lessons come first. */
  lessons?: boolean;
}

const GROUND = 430;
const CLOCK = { x: 650, y: 150, r: 46 };
const BODY_X = 250;

/**
 * The night the tower stopped: a clock reaches midnight and nobody wakes up. No
 * dialogue, a dozen seconds, and any key or click goes on to the game.
 */
export class IntroScene extends Phaser.Scene {
  private lang: Lang = 'es';
  private data_!: IntroData;
  private leaving = false;
  private ready = false;
  private hands!: Phaser.GameObjects.Graphics;
  private cord!: Phaser.GameObjects.Graphics;
  private spirit: Phaser.GameObjects.Image | null = null;
  private caption!: Phaser.GameObjects.Text;
  /** Minutes to midnight. */
  private clock = { left: 12 };

  constructor() {
    super('intro');
  }

  init(data: IntroData): void {
    this.data_ = data;
    this.lang = loadSettings().language;
    this.leaving = false;
    this.ready = false;
    this.spirit = null;
    this.clock = { left: 12 };
  }

  create(): void {
    music.stop();
    this.add.image(-240, 0, 'bg-sky').setOrigin(0);
    this.add.image(-240, 0, 'bg-far').setOrigin(0).setAlpha(0.6);
    this.drawTower();
    this.hands = this.add.graphics().setDepth(DEPTH.actors);
    this.cord = this.add.graphics().setDepth(DEPTH.player - 1);
    this.caption = this.add
      .text(VIEW_W / 2, VIEW_H - 46, '', {
        fontFamily: 'monospace',
        fontSize: '19px',
        color: '#f2e8d5',
        align: 'center',
        wordWrap: { width: 800 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#05040c', 4);
    this.add
      .text(VIEW_W - 20, 18, t(this.lang, 'intro.skip'), { fontFamily: 'monospace', fontSize: '12px', color: '#8fe6ff' })
      .setOrigin(1, 0)
      .setDepth(DEPTH.hud);

    const body = this.data_.run.character.id;
    const sleeper = this.add
      .image(BODY_X, GROUND, characterKey(body, 'idle'))
      .setOrigin(0.5, 1)
      .setScale(2)
      .setDepth(DEPTH.actors);

    this.cameras.main.fadeIn(700, 5, 4, 12);
    this.say('intro.1', 300);
    for (let i = 0; i < 4; i += 1) this.time.delayedCall(700 + i * 700, () => audio.sfx('tick'));
    this.tweens.add({ targets: this.clock, left: 0, delay: 500, duration: 3000, ease: 'Linear' });
    this.time.delayedCall(3600, () => {
      audio.sfx('bell');
      this.cameras.main.shake(240, 0.004);
      this.cameras.main.flash(500, 255, 224, 168);
    });
    // The body falls asleep standing, as in the game; everything goes blue and still.
    this.say('intro.2', 4300);
    this.time.delayedCall(4500, () => {
      sleeper.setTint(0x8aa2d8);
      this.doze();
    });
    const hush = this.add
      .rectangle(0, 0, VIEW_W, VIEW_H, 0x1a3a7a, 0)
      .setOrigin(0)
      .setDepth(DEPTH.platforms)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: hush, fillAlpha: 0.22, delay: 4500, duration: 1800 });

    this.say('intro.3', 7800);
    this.time.delayedCall(7600, () => this.rise(body));
    this.time.delayedCall(13200, () => this.leave());

    this.time.delayedCall(300, () => {
      this.ready = true;
    });
    this.input.on('pointerdown', () => this.leave());
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!event.repeat) this.leave();
    });
  }

  private drawTower(): void {
    const g = this.add.graphics().setDepth(DEPTH.tiles);
    g.fillStyle(0x0b0916, 1);
    g.fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND);
    g.fillRect(560, 70, 180, GROUND - 70);
    g.fillTriangle(540, 72, 760, 72, 650, -20);
    g.fillRect(530, GROUND - 34, 240, 34);
    g.fillStyle(0x1c1830, 1);
    for (let y = 230; y < GROUND - 40; y += 24) {
      for (let x = 566 + ((y / 24) % 2) * 14; x < 726; x += 28) g.fillRect(x, y, 24, 2);
    }
    g.fillStyle(0xf2c46b, 0.7);
    for (const [x, y] of [[598, 262], [690, 300], [612, 350]]) g.fillRect(x, y, 10, 18);
    this.add
      .image(CLOCK.x, CLOCK.y, 'glow')
      .setTint(0xffc878)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(3.4)
      .setAlpha(0.5)
      .setDepth(DEPTH.tiles);
    const face = this.add.graphics().setDepth(DEPTH.platforms + 1);
    face.fillStyle(0xf2e8d5, 1).fillCircle(CLOCK.x, CLOCK.y, CLOCK.r);
    face.lineStyle(4, 0x6a4a2c, 1).strokeCircle(CLOCK.x, CLOCK.y, CLOCK.r);
    face.fillStyle(0x3a2c18, 1);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      face.fillCircle(CLOCK.x + Math.sin(a) * (CLOCK.r - 9), CLOCK.y - Math.cos(a) * (CLOCK.r - 9), i % 3 === 0 ? 3 : 1.5);
    }
  }

  private say(key: StringKey, at: number): void {
    this.time.delayedCall(at, () => {
      this.caption.setText(t(this.lang, key)).setAlpha(0);
      this.tweens.add({ targets: this.caption, alpha: 1, duration: 600 });
    });
  }

  /** Three letters that float up from the head: asleep, not dead. */
  private doze(): void {
    for (let i = 0; i < 3; i += 1) {
      const z = this.add
        .text(BODY_X + 20 + i * 12, GROUND - 92 - i * 14, 'z', { fontFamily: 'monospace', fontSize: `${16 + i * 5}px`, color: '#cfe0ff' })
        .setDepth(DEPTH.player)
        .setAlpha(0);
      this.tweens.add({ targets: z, alpha: 0.9, y: z.y - 12, delay: i * 300, duration: 800, yoyo: true, repeat: 2, onComplete: () => z.destroy() });
    }
  }

  /** The astral leaves the body, tied by its cord, and goes into the tower. */
  private rise(body: string): void {
    audio.sfx('astralIn');
    this.spirit = this.add
      .image(BODY_X, GROUND - 48, astralKey(body))
      .setScale(2)
      .setTint(0xc4f1ff)
      .setAlpha(0)
      .setDepth(DEPTH.player);
    this.tweens.add({ targets: this.spirit, alpha: 0.9, y: GROUND - 130, duration: 1600, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: this.spirit, x: 640, delay: 1700, duration: 2500, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: this.spirit, alpha: 0, delay: 3600, duration: 700 });
  }

  private leave(): void {
    if (this.leaving || !this.ready) return;
    this.leaving = true;
    const { run, lessons } = this.data_;
    this.cameras.main.fadeOut(260, 5, 4, 12);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (lessons) this.scene.start('game', { run: Run.lessons(run.character.id, run) });
      else this.scene.start('story', { run, kind: 'story', chapterIndex: run.chapterIndex });
    });
  }

  update(): void {
    gamepad.update();
    const { jump, back, pause } = gamepad.pressed;
    if (jump || back || pause) this.leave();

    const { x, y, r } = CLOCK;
    const hand = (turn: number, length: number, width: number) => {
      const a = turn * Math.PI * 2;
      this.hands.lineStyle(width, 0x1c1830, 1);
      this.hands.lineBetween(x, y, x + Math.sin(a) * length, y - Math.cos(a) * length);
    };
    this.hands.clear();
    hand(-this.clock.left / 60, r - 12, 3);
    hand(-this.clock.left / 720, r - 24, 5);

    this.cord.clear();
    if (!this.spirit) return;
    for (const [width, alpha] of [[6, 0.16], [1.5, 0.95]]) {
      this.cord.lineStyle(width, 0xd5def0, alpha * this.spirit.alpha);
      this.cord.lineBetween(BODY_X, GROUND - 48, this.spirit.x, this.spirit.y);
    }
  }
}
