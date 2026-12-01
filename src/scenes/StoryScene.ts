import Phaser from 'phaser';
import { CHAPTERS, ENDING, totalShards } from '../content/chapters';
import { t, lines } from '../content/strings';
import { audio } from '../audio/engine';
import { Typewriter } from '../ui/typewriter';
import { music } from '../audio/music';
import { loadSettings, writeSave, eraseSave, saveSettings } from '../core/save';
import { gamepad } from '../core/gamepad';
import type { Run } from '../core/run';
import { VIEW_H, VIEW_W } from '../config';
import type { Lang } from '../types';

interface StoryData {
  run: Run;
  kind: 'story' | 'outro' | 'ending';
  chapterIndex: number;
}

/**
 * The cards between chapters. The story is the same for every character; only
 * the body changes.
 */
export class StoryScene extends Phaser.Scene {
  private run!: Run;
  private kind: 'story' | 'outro' | 'ending' = 'story';
  private chapterIndex = 0;
  private lang: Lang = 'es';
  private lineObjects: Phaser.GameObjects.Text[] = [];
  private allRevealed = false;
  private readonly writer = new Typewriter(() => audio.sfx('type'), 46);
  private texts: string[] = [];
  private writing = 0;
  private pause = 0;
  private prompt!: Phaser.GameObjects.Text;
  private ready = false;
  /** A chapter without closing words has no card to show. */
  private closed = false;

  constructor() {
    super('story');
  }

  init(data: StoryData): void {
    this.run = data.run;
    this.kind = data.kind;
    this.chapterIndex = data.chapterIndex ?? 0;
    this.lang = loadSettings().language;
  }

  create(): void {
    this.closed = this.kind === 'outro' && lines(this.lang, CHAPTERS[this.chapterIndex].outro).length === 0;
    // The tower closes with its bell, not with a card: straight to the ending.
    if (this.closed) {
      this.continue();
      return;
    }
    this.lineObjects = [];
    this.texts = [];
    this.writing = 0;
    this.pause = 0.35;
    this.allRevealed = false;
    this.ready = false;

    this.add.image(-240, 0, 'bg-sky').setOrigin(0, 0).setAlpha(0.55);
    const veil = this.add.graphics();
    veil.fillStyle(0x05040c, 0.78);
    veil.fillRect(0, 0, VIEW_W, VIEW_H);

    const chapter = CHAPTERS[Math.min(this.chapterIndex, CHAPTERS.length - 1)];
    const isEnding = this.kind === 'ending';

    // The name belongs to the intro: the outro only marks the chapter closed.
    if (!isEnding && this.kind === 'story') {
      this.add
        .text(VIEW_W / 2, 128, t(this.lang, chapter.bonus ? 'story.bonus' : 'story.chapter', { n: `${this.chapterIndex + 1}` }), {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#8fe6ff',
        })
        .setOrigin(0.5)
        .setLetterSpacing(8);

      this.add
        .text(VIEW_W / 2, 168, chapter.name[this.lang].toUpperCase(), {
          fontFamily: 'monospace',
          fontSize: '40px',
          color: '#f2e8d5',
        })
        .setOrigin(0.5)
        .setLetterSpacing(6)
        .setShadow(4, 4, '#0a0812', 6);

      this.add
        .text(VIEW_W / 2, 214, chapter.subtitle[this.lang], {
          fontFamily: 'monospace',
          fontSize: '15px',
          color: '#98a6c4',
        })
        .setOrigin(0.5);
    } else if (this.kind === 'outro') {
      this.add
        .text(VIEW_W / 2, 128, t(this.lang, 'story.chapterEnd', { n: `${this.chapterIndex + 1}` }), {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#f2c46b',
        })
        .setOrigin(0.5)
        .setLetterSpacing(8);
    }

    const body = isEnding
      ? ENDING
      : this.kind === 'story'
        ? chapter.story
        : chapter.outro;

    const text = lines(this.lang, body);
    const startY = isEnding ? 180 : this.kind === 'outro' ? 240 : 292;
    const gap = 42;

    text.forEach((line, index) => {
      if (!line) return;
      const object = this.add
        .text(VIEW_W / 2, startY + index * gap, line, {
          fontFamily: 'monospace',
          fontSize: '19px',
          color: '#d9d2c4',
          align: 'center',
          wordWrap: { width: 720 },
        })
        .setOrigin(0.5)
        .setShadow(2, 2, '#05040c', 4);
      // Centred by its full width, then written from the left: it does not dance.
      object.setOrigin(0, 0.5).setX(Math.round((VIEW_W - object.width) / 2)).setText('');
      this.lineObjects.push(object);
      this.texts.push(line);
    });

    if (isEnding) {
      this.add
        .text(VIEW_W / 2, 96, t(this.lang, 'story.ending'), {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#f2c46b',
        })
        .setOrigin(0.5)
        .setLetterSpacing(6);
    }

    this.prompt = this.add
      .text(VIEW_W / 2, VIEW_H - 72, t(this.lang, isEnding ? 'story.credits' : 'story.next'), {
        fontFamily: 'monospace',
        fontSize: '17px',
        color: '#8fe6ff',
      })
      .setOrigin(0.5)
      .setAlpha(0);
    this.writer.start(this.texts[0] ?? '');

    music.play(this.kind === 'ending' ? 'finale' : chapter.theme);
    music.setAstral(false);
    music.setVolume(0.8);

    this.input.on('pointerdown', () => this.advance());
    const kb = this.input.keyboard;
    kb?.on('keydown-SPACE', () => this.advance());
    kb?.on('keydown-ENTER', () => this.advance());
    kb?.on('keydown-E', () => this.advance());
    kb?.on('keydown-ESC', () => this.skip());

    this.time.delayedCall(320, () => {
      this.ready = true;
    });
  }

  /** Everything at once: whoever has read it does not have to wait. */
  private reveal(): void {
    this.allRevealed = true;
    this.writing = this.texts.length;
    this.lineObjects.forEach((line, index) => line.setText(this.texts[index]));
    this.tweens.add({ targets: this.prompt, alpha: 1, duration: 300 });
  }

  private write(dt: number): void {
    if (this.allRevealed) return;
    this.pause -= dt;
    if (this.pause > 0) return;
    this.lineObjects[this.writing]?.setText(this.writer.step(dt));
    if (!this.writer.done) return;
    this.writing += 1;
    this.pause = 0.35;
    if (this.writing >= this.texts.length) this.reveal();
    else this.writer.start(this.texts[this.writing]);
  }

  private skip(): void {
    if (!this.ready) return;
    this.reveal();
    this.advance();
  }

  private advance(): void {
    if (!this.ready) return;
    if (!this.allRevealed) {
      this.reveal();
      return;
    }
    this.continue();
  }

  private continue(): void {
    this.ready = false;
    const run = this.run;
    if (this.kind === 'ending') {
      if (run.persists) eraseSave();
      const settings = loadSettings();
      const midnight = run.persists && settings.midnightUnlocked !== true;
      const unlocked = this.run.shards.size >= totalShards() && !settings.bonusUnlocked;
      if (unlocked || midnight) {
        saveSettings({
          ...settings,
          bonusUnlocked: unlocked || settings.bonusUnlocked,
          midnightUnlocked: midnight || settings.midnightUnlocked,
        });
      }
      this.scene.start('credits', { run, unlocked, midnight });
      return;
    }

    if (this.kind === 'outro') {
      const result = run.advance();
      if (result === 'chapter') {
        this.scene.start('story', { run, kind: 'story', chapterIndex: run.chapterIndex });
      } else {
        this.scene.start('story', { run, kind: 'ending', chapterIndex: run.chapterIndex });
      }
      return;
    }

    // Chapter intro: the altar at the start of every chapter is free.
    if (run.persists) writeSave(run.toSave());
    this.scene.start('game', { run });
  }

  update(_time: number, delta: number): void {
    if (this.closed) return;
    this.write(Math.min(delta / 1000, 0.05));
    gamepad.update();
    const pressed = gamepad.pressed;
    // The B button reports `astral` and `back` at once, so the order decides:
    // skipping wins and one press does one thing, instead of revealing every
    // line and leaving the card on the same frame.
    if (pressed.back) this.skip();
    else if (pressed.jump || pressed.astral) this.advance();
  }
}
