import Phaser from 'phaser';
import { audio } from '../audio/engine';
import { music } from '../audio/music';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t, type StringKey } from '../content/strings';
import { astralKey } from '../core/art';
import { ensureBackdropTextures } from '../core/backdrop';
import { Run } from '../core/run';
import { loadSettings } from '../core/save';
import { GROUND, Outside, SUMMIT } from '../core/tower';
import type { Lang } from '../types';

interface IntroData {
  /** The run that was asked for. */
  run: Run;
  /** The lessons come first. */
  lessons?: boolean;
}

const BODY_X = 300;
const HAND = { x: BODY_X, y: GROUND - 46 };

/**
 * The night of the climb: someone arrives at dusk, midnight comes and the bell does
 * not move, and the astral goes up the tower. Fifteen seconds that play whole: no
 * key skips them.
 */
export class IntroScene extends Phaser.Scene {
  private lang: Lang = 'es';
  private data_!: IntroData;
  private leaving = false;
  private cord!: Phaser.GameObjects.Graphics;
  private spirit: Phaser.GameObjects.Image | null = null;
  private caption!: Phaser.GameObjects.Text;

  constructor() {
    super('intro');
  }

  init(data: IntroData): void {
    this.data_ = data;
    this.lang = loadSettings().language;
    this.leaving = false;
    this.spirit = null;
  }

  create(): void {
    music.stop();
    ensureBackdropTextures(this);
    const outside = new Outside(this, 'dusk');
    const camera = this.cameras.main;
    camera.setScroll(0, 0).fadeIn(900, 5, 4, 12);
    this.cord = this.add.graphics().setDepth(DEPTH.player - 1);
    this.caption = this.add
      .text(VIEW_W / 2, VIEW_H - 46, '', { fontFamily: 'monospace', fontSize: '19px', color: '#f2e8d5', align: 'center', wordWrap: { width: 800 } })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#05040c', 4);

    // They come along the path and look at the tower.
    const body = this.data_.run.character.id;
    const { image, walk } = outside.walker(body, -30);
    walk(BODY_X, 3000);
    this.say('intro.1', 1500);

    // The hours go by faster than the wind. At twelve, everything stops.
    outside.time(6.25);
    this.tweens.addCounter({ from: 6.25, to: 12, delay: 3400, duration: 3400, ease: 'Sine.easeInOut', onUpdate: (tween) => outside.time(tween.getValue() ?? 12) });
    for (let i = 0; i < 6; i += 1) this.time.delayedCall(3500 + i * 560, () => audio.sfx('tick'));
    this.time.delayedCall(3400, () => outside.turn('night', 3400));
    this.time.delayedCall(6800, () => outside.hush());
    this.say('intro.2', 6900);
    this.time.delayedCall(7300, () => {
      image.setTint(0x9ab0e6);
      this.doze();
    });

    // The astral leaves the body, tied by its cord, and the camera goes up with it.
    this.time.delayedCall(10000, () => this.rise(body));
    this.say('intro.3', 10600);
    this.tweens.add({ targets: camera, scrollY: SUMMIT, delay: 10700, duration: 4600, ease: 'Sine.easeInOut' });
    this.time.delayedCall(15600, () => this.leave());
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
        .text(BODY_X + 16 + i * 11, GROUND - 78 - i * 13, 'z', { fontFamily: 'monospace', fontSize: `${15 + i * 5}px`, color: '#cfe0ff' })
        .setDepth(DEPTH.fog + 1)
        .setAlpha(0);
      this.tweens.add({ targets: z, alpha: 0.9, y: z.y - 12, delay: i * 300, duration: 800, yoyo: true, repeat: 1, onComplete: () => z.destroy() });
    }
  }

  private rise(body: string): void {
    audio.sfx('astralIn');
    const spirit = this.add.image(HAND.x, HAND.y, astralKey(body)).setScale(1.7).setTint(0xc4f1ff).setAlpha(0).setDepth(DEPTH.fog + 1);
    this.spirit = spirit;
    this.tweens.add({ targets: spirit, alpha: 0.95, y: GROUND - 120, duration: 1100, ease: 'Sine.easeOut' });
    // Round the tower and up, to where the bell hangs.
    const path = new Phaser.Curves.Spline([
      new Phaser.Math.Vector2(HAND.x, GROUND - 120),
      new Phaser.Math.Vector2(430, 180),
      new Phaser.Math.Vector2(505, -20),
      new Phaser.Math.Vector2(520, -180),
      new Phaser.Math.Vector2(610, -238),
    ]);
    this.tweens.addCounter({ from: 0, to: 1, delay: 1100, duration: 3900, ease: 'Sine.easeInOut', onUpdate: (tween) => {
      const at = path.getPoint(tween.getValue() ?? 0);
      spirit.setPosition(at.x, at.y);
    } });
    this.time.addEvent({ delay: 70, repeat: 66, callback: () => {
      const mote = this.add.image(spirit.x + Math.random() * 16 - 8, spirit.y + 18, 'glow').setTint(0x9adcff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.18).setAlpha(0.8).setDepth(DEPTH.fog + 1);
      this.tweens.add({ targets: mote, y: mote.y + 34, alpha: 0, duration: 1100, onComplete: () => mote.destroy() });
    } });
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    const { run, lessons } = this.data_;
    this.cameras.main.fadeOut(500, 5, 4, 12);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (lessons) this.scene.start('game', { run: Run.lessons(run.character.id, run) });
      else this.scene.start('story', { run, kind: 'story', chapterIndex: run.chapterIndex });
    });
  }

  update(): void {
    this.cord.clear();
    if (!this.spirit) return;
    // Slack near the body, and longer the higher it goes: it does not break.
    const { x, y } = this.spirit;
    const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(HAND.x, HAND.y), new Phaser.Math.Vector2((HAND.x + x) / 2 + 10, (HAND.y + y) / 2 + 50), new Phaser.Math.Vector2(x, y + 8));
    for (const [width, alpha] of [[6, 0.16], [1.5, 0.95]]) {
      this.cord.lineStyle(width, 0xd5def0, alpha * this.spirit.alpha);
      curve.draw(this.cord, 24);
    }
  }
}
