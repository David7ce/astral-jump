import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from '../config';
import { BESTIARY, met } from '../content/bestiary';
import { t } from '../content/strings';
import { isTouch } from '../core/device';
import { gamepad } from '../core/gamepad';
import { loadSettings } from '../core/save';

const CARD = { w: 280, h: 176, gapX: 16, gapY: 12, top: 100 };

/** Who has been met on the way up. The others are an outline and nothing else. */
export class BestiaryScene extends Phaser.Scene {
  private leaving = false;
  private selected?: number;

  constructor() {
    super('bestiary');
  }

  init(data: { selected?: number } = {}): void {
    this.leaving = false;
    this.selected = data.selected;
  }

  create(): void {
    const { language: lang, seenFoes = [] } = loadSettings();
    const touch = isTouch();
    this.add.image(-240, 0, 'bg-sky').setOrigin(0, 0);
    this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x05040c, 0.75).setOrigin(0);
    const text = (x: number, y: number, value: string, size: number, color: string) =>
      this.add.text(x, y, value, { fontFamily: 'monospace', fontSize: `${size}px`, color });

    text(VIEW_W / 2, 46, t(lang, 'bestiary.title'), 30, '#f2e8d5').setOrigin(0.5).setLetterSpacing(6);
    text(VIEW_W / 2, 80, t(lang, 'bestiary.count', { n: met(seenFoes), total: BESTIARY.length }), 13, '#98a6c4').setOrigin(0.5);

    const left = (VIEW_W - CARD.w * 3 - CARD.gapX * 2) / 2;
    BESTIARY.forEach(({ kind, name, text: words }, index) => {
      const x = left + (index % 3) * (CARD.w + CARD.gapX);
      const y = CARD.top + Math.floor(index / 3) * (CARD.h + CARD.gapY);
      const known = seenFoes.includes(kind);
      const panel = this.add.graphics();
      panel.fillStyle(0x151029, 0.92).fillRoundedRect(x, y, CARD.w, CARD.h, 6);
      panel.lineStyle(1, known ? 0x5b6a94 : 0x2a2744, 1).strokeRoundedRect(x, y, CARD.w, CARD.h, 6);
      const figure = this.add.image(x + CARD.w / 2, y + 52, kind).setScale(1.8);
      if (known) {
        this.add.image(figure.x, figure.y, 'glow').setTint(0x8fa0d8).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setScale(1.5);
        figure.setDepth(1);
      } else figure.setTintFill(0x2a2744);
      text(x + CARD.w / 2, y + 104, known ? name[lang] : '???', touch ? 18 : 16, known ? '#f2c46b' : '#7f8798').setOrigin(0.5);
      if (known) text(x + CARD.w / 2, y + 118, words[lang], touch ? 14 : 12, '#d9d2c4').setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(CARD.w - 24).setLineSpacing(2);
    });

    text(VIEW_W / 2, VIEW_H - 30, t(lang, 'times.back'), 14, '#8fe6ff').setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.back());
    for (const key of ['ESC', 'ENTER', 'SPACE', 'E']) {
      this.input.keyboard?.on(`keydown-${key}`, (event: KeyboardEvent) => {
        if (!event.repeat) this.back();
      });
    }
  }

  private back(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('title', { selected: this.selected, focus: 'bestiary' });
  }

  update(): void {
    gamepad.update();
    if (gamepad.pressed.back || gamepad.pressed.jump) this.back();
  }
}
