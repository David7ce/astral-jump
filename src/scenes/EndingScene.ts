import Phaser from 'phaser';
import { music } from '../audio/music';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { ENDING } from '../content/chapters';
import { CHARACTERS } from '../content/characters';
import { lines, t } from '../content/strings';
import { ensureBackdropTextures } from '../core/backdrop';
import { finishRun } from '../core/finish';
import { gamepad } from '../core/gamepad';
import type { Run } from '../core/run';
import { loadSettings } from '../core/save';
import { GROUND, Outside, SUMMIT } from '../core/tower';

const BODY_X = 300;

/**
 * To cross the door is to wake up: it dawns at the foot of the tower, and far up
 * there is a light. Then another sunset, and someone else. Skipped only from the
 * second time on.
 */
export class EndingScene extends Phaser.Scene {
  private run!: Run;
  private leaving = false;
  private again = false;

  constructor() {
    super('ending');
  }

  init(data: { run: Run; again: boolean }): void {
    this.run = data.run;
    this.again = data.again;
    this.leaving = false;
  }

  create(): void {
    const { language: lang } = loadSettings();
    const [first, second] = lines(lang, ENDING);
    // The last note of the bell is still in the air: the music waits for it.
    music.stop();
    this.time.delayedCall(2600, () => {
      music.play('finale');
      music.setAstral(false);
      music.setVolume(0.7);
    });

    ensureBackdropTextures(this);
    const outside = new Outside(this, 'dawn');
    outside.light();
    outside.time(6.25);
    const camera = this.cameras.main;
    camera.setScroll(0, SUMMIT).fadeIn(1400, 255, 240, 200);
    const body = this.run.character.id;
    const sleeper = outside.walker(body, BODY_X);
    sleeper.image.setTint(0x9ab0e6);
    const caption = this.add
      .text(VIEW_W / 2, VIEW_H - 46, '', { fontFamily: 'monospace', fontSize: '19px', color: '#f2e8d5', align: 'center' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#05040c', 4);
    const say = (at: number, words: string) =>
      this.time.delayedCall(at, () => {
        caption.setText(words).setAlpha(0);
        this.tweens.add({ targets: caption, alpha: 1, duration: 700 });
      });
    const look = (scrollY: number, at: number, duration: number) => this.tweens.add({ targets: camera, scrollY, delay: at, duration, ease: 'Sine.easeInOut' });

    // From the lantern and the one who sits by it, down to the foot of the tower.
    look(0, 1800, 4200);
    // Whoever slept on their feet opens their eyes, and looks up.
    this.time.delayedCall(6300, () => {
      const flash = this.add.image(BODY_X, GROUND - 40, 'glow').setTint(0xd9f7ff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.4).setDepth(DEPTH.fx);
      this.tweens.add({ targets: flash, scale: 2.6, alpha: 0, duration: 900, onComplete: () => flash.destroy() });
      sleeper.image.clearTint();
      this.tweens.add({ targets: sleeper.image, scaleY: 1.78, duration: 260, yoyo: true, ease: 'Sine.easeOut' });
    });
    say(7000, first);
    say(10000, second);
    this.time.delayedCall(12900, () => {
      this.tweens.add({ targets: caption, alpha: 0, duration: 500 });
      sleeper.walk(-60, 3600);
    });

    // Another sunset. Someone arrives at the tower and looks up: there is a light.
    this.time.delayedCall(16200, () => {
      outside.turn('sunset', 2600);
      this.tweens.addCounter({ from: 6.25, to: 19.5, duration: 2600, onUpdate: (tween) => outside.time(tween.getValue() ?? 19.5) });
      const other = CHARACTERS[(CHARACTERS.findIndex(({ id }) => id === body) + 1) % CHARACTERS.length].id;
      const newcomer = outside.walker(other, -30);
      newcomer.image.setTint(0xc09a9a);
      this.time.delayedCall(1600, () => newcomer.walk(BODY_X, 3200));
      look(SUMMIT, 5600, 4200);
      this.time.delayedCall(9600, () => {
        this.add.text(250, VIEW_H - 46, t(lang, 'story.ending'), { fontFamily: 'monospace', fontSize: '18px', color: '#f2c46b' }).setOrigin(0.5).setLetterSpacing(8).setScrollFactor(0).setDepth(DEPTH.hud);
      });
      this.time.delayedCall(12400, () => this.leave());
    });

    const skip = () => {
      if (this.again) this.leave();
    };
    this.time.delayedCall(600, () => {
      this.input.on('pointerdown', skip);
      this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
        if (!event.repeat) skip();
      });
    });
  }

  update(): void {
    gamepad.update();
    const { jump, back, pause } = gamepad.pressed;
    if (this.again && (jump || back || pause)) this.leave();
  }

  private leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(500, 5, 4, 12);
    this.time.delayedCall(520, () => this.scene.start('credits', { run: this.run, ...finishRun(this.run) }));
  }
}
