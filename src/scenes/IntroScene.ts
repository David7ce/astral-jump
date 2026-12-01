import Phaser from 'phaser';
import { audio } from '../audio/engine';
import { music } from '../audio/music';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t, type StringKey } from '../content/strings';
import { ensureBackdropTextures } from '../core/backdrop';
import { Run } from '../core/run';
import { loadSettings } from '../core/save';
import { CLOCK, Outside, SUMMIT } from '../core/tower';
import type { Lang } from '../types';

interface IntroData {
  /** The run that was asked for. */
  run: Run;
  /** The lessons come first. */
  lessons?: boolean;
}

const BODY_X = 300;

/**
 * The night of the climb: someone arrives at dusk, midnight comes and the bell does
 * not move, and they go in, awake and on foot, to make it ring. Seventeen seconds that play whole: no
 * key skips them.
 */
export class IntroScene extends Phaser.Scene {
  private lang: Lang = 'es';
  private data_!: IntroData;
  private leaving = false;
  private caption!: Phaser.GameObjects.Text;

  constructor() {
    super('intro');
  }

  init(data: IntroData): void {
    this.data_ = data;
    this.lang = loadSettings().language;
    this.leaving = false;
  }

  create(): void {
    music.stop();
    ensureBackdropTextures(this);
    const outside = new Outside(this, 'dusk');
    const camera = this.cameras.main;
    camera.setScroll(0, 0).fadeIn(900, 5, 4, 12);
    this.caption = this.add
      .text(VIEW_W / 2, VIEW_H - 46, '', { fontFamily: 'monospace', fontSize: '19px', color: '#f2e8d5', align: 'center', wordWrap: { width: 800 } })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setShadow(2, 2, '#05040c', 4);

    // They come along the path and look at the tower.
    const body = this.data_.run.character.id;
    const { walk, door } = outside.walker(body, -30);
    walk(BODY_X, 3000);
    this.say('intro.1', 1500);

    // The hours go by faster than the wind. At twelve, everything stops.
    outside.time(6.25);
    this.tweens.addCounter({ from: 6.25, to: 12, delay: 3400, duration: 3400, ease: 'Sine.easeInOut', onUpdate: (tween) => outside.time(tween.getValue() ?? 12) });
    for (let i = 0; i < 6; i += 1) this.time.delayedCall(3500 + i * 560, () => audio.sfx('tick'));
    this.time.delayedCall(3400, () => outside.turn('night', 3400));
    this.time.delayedCall(6800, () => outside.hush());
    this.say('intro.2', 7200);

    // The camera goes up to the bell, that hangs still, and comes back down.
    const look = (scrollY: number, delay: number, duration: number) => this.tweens.add({ targets: camera, scrollY, delay, duration, ease: 'Sine.easeInOut' });
    look(SUMMIT, 7000, 2200);
    look(0, 10600, 2000);

    // And they walk in through the door.
    this.say('intro.3', 12400);
    this.time.delayedCall(12600, () => walk(CLOCK.x, 2800));
    this.time.delayedCall(15400, () => door(true, 800));
    this.time.delayedCall(16100, () => this.leave());
  }

  private say(key: StringKey, at: number): void {
    this.time.delayedCall(at, () => {
      this.caption.setText(t(this.lang, key)).setAlpha(0);
      this.tweens.add({ targets: this.caption, alpha: 1, duration: 600 });
    });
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
}
