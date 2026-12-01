import Phaser from 'phaser';
import { music } from '../audio/music';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { ENDING } from '../content/chapters';
import { lines, t } from '../content/strings';
import { ensureBackdropTextures } from '../core/backdrop';
import { finishRun } from '../core/finish';
import { gamepad } from '../core/gamepad';
import type { Run } from '../core/run';
import { loadSettings } from '../core/save';
import { narrate } from '../ui/voice';
import { CLOCK, Outside, SUMMIT } from '../core/tower';

const BODY_X = 300;

/**
 * Whoever rang the bell comes out on foot: it dawns at the foot of the tower, and far
 * up there is a light, and someone who stays with it. Skipped only from the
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
    const [first, second, third] = lines(lang, ENDING);
    // The last note of the bell is still in the air: the music waits for it.
    music.stop();
    this.time.delayedCall(2600, () => {
      music.play('finale');
      music.setAstral(false);
      music.setVolume(0.7);
    });

    ensureBackdropTextures(this);
    const outside = new Outside(this, 'night');
    outside.wake();
    outside.light();
    outside.turn('dawn', 5200);
    outside.time(6.25);
    const camera = this.cameras.main;
    camera.setScroll(0, SUMMIT).fadeIn(1400, 255, 240, 200);
    const body = this.run.character.id;
    const climber = outside.walker(body, CLOCK.x);
    climber.image.setAlpha(0);
    const caption = narrate(this);
    const say = (at: number, words: string) =>
      this.time.delayedCall(at, () => {
        caption.setText(words).setAlpha(0);
        this.tweens.add({ targets: caption, alpha: 1, duration: 700 });
      });
    const look = (scrollY: number, at: number, duration: number) => this.tweens.add({ targets: camera, scrollY, delay: at, duration, ease: 'Sine.easeInOut' });

    // From the lantern and the one who sits by it, down to the foot of the tower.
    // Near, while the shade wakes; then the whole tower, and down.
    camera.setZoom(1.8).centerOn(800, -150);
    this.tweens.add({ targets: camera, zoom: 1, scrollX: 0, scrollY: SUMMIT, delay: 5900, duration: 1500, ease: 'Sine.easeInOut' });
    look(0, 7600, 3400);
    // They come out through the same door, and stop to look back.
    this.time.delayedCall(10600, () => climber.door(false, 700));
    this.time.delayedCall(11300, () => climber.walk(BODY_X, 2800, () => climber.image.setFlipX(false)));
    say(12000, first);
    say(15000, second);
    this.time.delayedCall(17900, () => {
      this.tweens.add({ targets: caption, alpha: 0, duration: 500 });
      climber.walk(-60, 3600);
    });

    // And up again, to the light and the one who stays with it.
    this.time.delayedCall(20400, () => look(SUMMIT, 0, 4200));
    say(24800, third);
    this.time.delayedCall(27400, () => {
      this.add.text(VIEW_W / 4, VIEW_H / 2 - 30, t(lang, 'story.ending'), { fontFamily: 'monospace', fontSize: '22px', color: '#f2c46b' }).setOrigin(0.5).setLetterSpacing(8).setScrollFactor(0).setDepth(DEPTH.hud).setShadow(2, 2, '#05040c', 4);
    });
    this.time.delayedCall(30800, () => this.leave());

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
