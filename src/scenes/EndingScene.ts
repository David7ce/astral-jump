import Phaser from 'phaser';
import { audio } from '../audio/engine';
import { music } from '../audio/music';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { ENDING } from '../content/chapters';
import { CHARACTERS } from '../content/characters';
import { lines, t } from '../content/strings';
import { characterKey } from '../core/art';
import { finishRun } from '../core/finish';
import { gamepad } from '../core/gamepad';
import type { Run } from '../core/run';
import { loadSettings } from '../core/save';
import { CLOCK, drawTower, GROUND } from '../core/tower';

const BODY_X = 250;
/** Where the lantern was left, far up. */
const LAMP = { x: 712, y: 96 };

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
    music.play('finale');
    music.setAstral(false);
    music.setVolume(0.8);

    this.add.image(-240, 0, 'bg-sky').setOrigin(0);
    const sky = this.add.graphics().setDepth(DEPTH.far);
    const paint = (top: number, bottom: number) => {
      sky.clear();
      sky.fillGradientStyle(top, top, bottom, bottom, 1).fillRect(0, 0, VIEW_W, VIEW_H);
    };
    paint(0x33406e, 0xf0a878);
    drawTower(this);
    // A quarter past six: the hours go on.
    const hands = this.add.graphics().setDepth(DEPTH.actors);
    for (const [turn, length, width] of [[0.25, CLOCK.r - 12, 3], [6.25 / 12, CLOCK.r - 24, 5]]) {
      const a = turn * Math.PI * 2;
      hands.lineStyle(width, 0x1c1830, 1).lineBetween(CLOCK.x, CLOCK.y, CLOCK.x + Math.sin(a) * length, CLOCK.y - Math.cos(a) * length);
    }
    const body = this.run.character.id;
    const sleeper = this.add.image(BODY_X, GROUND, characterKey(body, 'idle')).setOrigin(0.5, 1).setScale(2).setTint(0x8aa2d8).setDepth(DEPTH.actors);
    const glow = this.add.image(LAMP.x, LAMP.y, 'glow').setTint(0xffc878).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setAlpha(0).setDepth(DEPTH.fx);
    const flame = this.add.image(LAMP.x, LAMP.y, 'glow').setTint(0xfff0c8).setBlendMode(Phaser.BlendModes.ADD).setScale(0.16).setAlpha(0).setDepth(DEPTH.fx);
    const caption = this.add
      .text(VIEW_W / 2, VIEW_H - 46, '', { fontFamily: 'monospace', fontSize: '19px', color: '#f2e8d5', align: 'center' })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#05040c', 4);
    const say = (at: number, words: string) =>
      this.time.delayedCall(at, () => {
        caption.setText(words).setAlpha(0);
        this.tweens.add({ targets: caption, alpha: 1, duration: 700 });
      });

    this.cameras.main.fadeIn(1200, 255, 240, 200);
    // Whoever slept on their feet opens their eyes, and looks up.
    this.tweens.addCounter({ from: 0, to: 1, delay: 1500, duration: 900, onUpdate: (tween) => {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(Phaser.Display.Color.ValueToColor(0x8aa2d8), Phaser.Display.Color.ValueToColor(0xffffff), 1, tween.getValue() ?? 1);
      sleeper.setTint(Phaser.Display.Color.GetColor(c.r, c.g, c.b));
    } });
    this.tweens.add({ targets: [glow, flame], alpha: 1, delay: 2800, duration: 1400 });
    this.tweens.add({ targets: flame, alpha: { from: 1, to: 0.7 }, delay: 4400, duration: 700, yoyo: true, repeat: -1 });
    say(3000, first);
    say(5800, second);
    this.time.delayedCall(8600, () => this.tweens.add({ targets: caption, alpha: 0, duration: 500 }));
    this.tweens.add({ targets: sleeper, x: -60, delay: 8800, duration: 3200, ease: 'Sine.easeIn', onStart: () => sleeper.setFlipX(true) });

    // Another sunset. Someone arrives at the tower and looks up.
    this.time.delayedCall(12200, () => {
      this.cameras.main.fadeOut(700, 5, 4, 12);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        paint(0x3a1e4a, 0xe06a3c);
        const other = CHARACTERS[(CHARACTERS.findIndex(({ id }) => id === body) + 1) % CHARACTERS.length].id;
        const newcomer = this.add.image(-40, GROUND, characterKey(other, 'idle')).setOrigin(0.5, 1).setScale(2).setTint(0x1c1226).setDepth(DEPTH.actors);
        this.cameras.main.fadeIn(900, 5, 4, 12);
        this.tweens.add({ targets: newcomer, x: BODY_X, duration: 3200, ease: 'Sine.easeOut' });
        this.time.delayedCall(4200, () => {
          audio.sfx('lamp');
          this.add.text(VIEW_W / 2, VIEW_H - 46, t(lang, 'story.ending'), { fontFamily: 'monospace', fontSize: '17px', color: '#f2c46b' }).setOrigin(0.5).setLetterSpacing(8).setDepth(DEPTH.hud);
        });
        this.time.delayedCall(6800, () => this.leave());
      });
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
