import Phaser from 'phaser';
import { CHARACTERS } from '../content/characters';
import { t } from '../content/strings';
import { audio } from '../audio/engine';
import { music } from '../audio/music';
import { characterKey } from '../core/art';
import { loadSave, loadSettings, saveSettings, writeSave, activeProfile, hasProfile } from '../core/save';
import { formatTime } from '../core/time';
import { Run } from '../core/run';
import { BESTIARY, met } from '../content/bestiary';
import { totalShards } from '../content/chapters';
import { helpFor, nextItem, titleMenu, type MenuId, type MenuItem } from '../core/menu';
import { gamepad } from '../core/gamepad';
import { isTouch } from '../core/device';
import { controlsCard } from '../ui/controls';
import { drawIcon } from '../ui/icons';
import { midnightCard } from '../ui/midnight';
import { VIEW_H, VIEW_W } from '../config';
import type { CharacterDef, Lang } from '../types';
import type { SaveData } from '../types';

interface TitleData {
  selected?: number;
  focus?: MenuId;
}

const CARD_W = 182;
const CARD_H = 236;
const CARD_Y = 330;
const CARD_STEP = CARD_W + 12;
const CARDS_X = 644;
const MENU_X = 40;
const MENU_Y = 172;
const MENU_STEP = 26;
const MENU_W = 306;
/** A little air before each group: play, what was found, the rest. */
const MENU_GAP = 7;
const GROUP_STARTS: MenuId[] = ['times', 'players'];

/** With fingers: big cards, two big buttons to play and a grid with the rest. */
const TOUCH = {
  card: { w: 206, h: 246, x: 133, y: 196, step: 216 },
  play: { x: 678, y: 79, w: 246, h: 76, step: 86 },
  grid: { x: 30, y: 346, w: 172, h: 74, columns: 5, stepX: 182, stepY: 84 },
};

export class TitleScene extends Phaser.Scene {
  private lang: Lang = 'es';
  private selected = 0;
  private cards: Phaser.GameObjects.Container[] = [];
  private save: SaveData | null = null;
  private bestMs = 0;
  private bonus = false;
  private midnight = false;
  private starting = false;
  /** The card of Midnight is open, waiting for a yes. */
  private asking = false;
  private soundIcon: Phaser.GameObjects.Graphics | null = null;
  /** The body tapped last: tapping it again plays with it. */
  private tapped = -1;
  private touch = false;
  private menu: MenuItem[] = [];
  private menuIndex = 0;
  private rows: Phaser.GameObjects.Text[] = [];
  private hint!: Phaser.GameObjects.Text;
  /** New game was pressed once over a saved run. */
  private armed = false;
  private shards = 0;
  private muted = false;
  private controls: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('title');
  }

  init(data: TitleData): void {
    const settings = loadSettings();
    this.lang = settings.language;
    this.save = loadSave();
    // The saved body is the one offered, and any other can take the run over.
    const body = CHARACTERS.findIndex((character) => character.id === this.save?.character);
    this.selected = Math.min(data.selected ?? Math.max(0, body), CHARACTERS.length - 1);
    this.controls = null;
    this.asking = false;
    this.soundIcon = null;
    this.bestMs = settings.bestTimeMs ?? 0;
    this.bonus = settings.bonusUnlocked === true;
    // Whoever has a record finished the tower before Midnight existed.
    this.midnight = settings.midnightUnlocked === true || this.bestMs > 0;
    this.cards = [];
    this.starting = false;
    this.tapped = -1;
    this.touch = isTouch();
    this.menu = titleMenu({ hasSave: this.save !== null, midnight: this.midnight });
    this.menuIndex = Math.max(0, this.menu.findIndex((item) => item.id === data.focus));
    this.rows = [];
    this.armed = false;
    this.muted = settings.mute;
    this.shards = new Set([...(settings.collectedShards ?? []), ...(this.save?.shards ?? [])]).size;
  }

  create(): void {
    if (!hasProfile()) {
      this.scene.start('players');
      return;
    }
    audio.start();
    audio.applyMute(loadSettings().mute);
    music.play('menu');
    music.setAstral(false);
    music.setVolume(0.9);

    this.add.image(-240, 0, 'bg-sky').setOrigin(0, 0);
    this.add.image(-240, 0, 'bg-far').setOrigin(0, 0).setAlpha(0.8);
    this.add.image(-240, 0, 'bg-near').setOrigin(0, 0).setAlpha(0.6);

    const veil = this.add.graphics();
    veil.fillStyle(0x05040c, 0.38);
    veil.fillRect(0, 0, VIEW_W, VIEW_H);

    this.add
      .text(VIEW_W / 2, this.touch ? 34 : 76, 'ASTRAL JUMP', {
        fontFamily: 'monospace',
        fontSize: this.touch ? '40px' : '54px',
        color: '#f2e8d5',
      })
      .setOrigin(0.5)
      .setLetterSpacing(10)
      .setShadow(4, 4, '#0a0812', 6);

    this.add
      .text(VIEW_W / 2, 120, t(this.lang, 'title.tagline'), {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#b9c4d8',
      })
      .setOrigin(0.5)
      .setVisible(!this.touch);

    this.add
      .text(CARDS_X, 176, t(this.lang, 'title.choose'), {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#7f93b8',
      })
      .setOrigin(0.5)
      .setLetterSpacing(4)
      .setVisible(!this.touch);

    CHARACTERS.forEach((character, index) => this.buildCard(character, index));

    this.menu.forEach((_, index) => {
      const row = this.buildRow(index)
        .setInteractive({ useHandCursor: true });
      row.on('pointerover', () => this.focusItem(index));
      row.on('pointerdown', () => {
        this.focusItem(index);
        this.activate();
      });
      this.rows.push(row);
    });

    this.hint = this.add
      .text(VIEW_W / 2, VIEW_H - (this.touch ? 10 : 12), '', { fontFamily: 'monospace', fontSize: '12px', color: '#98a6c4' })
      .setOrigin(0.5, 1);

    this.add
      .text(VIEW_W - 24, 40, t(this.lang, 'title.jam'), {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#6f7f9e',
      })
      .setOrigin(1, 0);

    this.add
      .text(VIEW_W - 24, 22, `© 2026 David7ce · v${__VERSION__}`, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#6f7f9e',
      })
      .setOrigin(1, 0);

    if (this.bestMs > 0) {
      this.add
        .text(VIEW_W - 24, 58, t(this.lang, 'title.best', { time: formatTime(this.bestMs) }), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#f2c46b',
        })
        .setOrigin(1, 0);
    }

    const player = activeProfile();
    this.add
      .text(24, 20, t(this.lang, 'title.player', { name: player?.name ?? '' }), {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f2c46b',
      })
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.openPlayers());

    if (this.save) {
      const chapter = this.save.chapterIndex + 1;
      this.add
        .text(
          24,
          38,
          t(this.lang, 'title.saved', {
            chapter: `${chapter}`,
            name: CHARACTERS.find((c) => c.id === this.save?.character)?.name ?? '',
          }),
          {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#8fe6ff',
          }
        )
        .setOrigin(0, 0);
    }

    this.refresh();

    this.refreshMenu();

    const kb = this.input.keyboard;
    for (const key of ['LEFT', 'A']) kb?.on(`keydown-${key}`, () => this.step(-1));
    for (const key of ['RIGHT', 'D']) kb?.on(`keydown-${key}`, () => this.step(1));
    for (const key of ['UP', 'W']) kb?.on(`keydown-${key}`, () => this.moveMenu(-1));
    for (const key of ['DOWN', 'S']) kb?.on(`keydown-${key}`, () => this.moveMenu(1));
    for (const key of ['ENTER', 'SPACE', 'E']) {
      // A held key must not answer the "start over?" question by itself.
      kb?.on(`keydown-${key}`, (event: KeyboardEvent) => {
        if (!event.repeat) this.activate();
      });
    }
    kb?.on('keydown-ESC', () => this.closeControls());
    kb?.on('keydown-C', () => {
      if (this.save && !this.closeControls()) this.begin(true);
    });
    kb?.on('keydown-L', () => this.closeControls() || this.toggleLang());
    kb?.on('keydown-M', () => this.closeControls() || this.toggleMute());
    kb?.on('keydown-V', () => this.closeControls() || this.openMap());
    kb?.on('keydown-B', () => this.closeControls() || this.openTimes());
    kb?.on('keydown-P', () => this.closeControls() || this.openPlayers());
  }

  private buildRow(index: number): Phaser.GameObjects.Text {
    const text = (x: number, y: number, style: Phaser.Types.GameObjects.Text.TextStyle) =>
      this.add.text(x, y, '', { fontFamily: 'monospace', ...style });
    if (!this.touch) {
      const groups = this.menu.slice(0, index + 1).filter((item) => GROUP_STARTS.includes(item.id)).length;
      return text(MENU_X, MENU_Y + index * MENU_STEP + groups * MENU_GAP, { fontSize: '15px', fixedWidth: MENU_W, padding: { x: 12, y: 4 } });
    }
    const button = (x: number, y: number, w: number, h: number, size: number) =>
      text(x, y, { fontSize: `${size}px`, fixedWidth: w, fixedHeight: h, align: 'center', padding: { x: 0, y: Math.round((h - size) / 2) - 2 } });
    const { play, grid } = TOUCH;
    const first = this.menu.findIndex((item) => item.id === 'map');
    if (index < first) {
      // One button alone takes the room of the two.
      const tall = first === 1 ? play.h + play.step : play.h;
      return button(play.x, play.y + index * play.step, play.w, tall, 21);
    }
    const n = index - first;
    return button(grid.x + (n % grid.columns) * grid.stepX, grid.y + Math.floor(n / grid.columns) * grid.stepY, grid.w, grid.h, 15);
  }

  private moveMenu(delta: number): void {
    if (this.closeControls()) return;
    this.focusItem(nextItem(this.menuIndex, delta, this.menu.length));
  }

  private focusItem(index: number): void {
    if (index !== this.menuIndex) this.armed = false;
    this.menuIndex = index;
    this.refreshMenu();
  }

  private label(id: MenuId): string {
    switch (id) {
      case 'continue':
        return t(this.lang, 'title.continue', { name: CHARACTERS[this.selected].name.toUpperCase() });
      case 'new':
        return t(this.lang, this.armed && this.menu[this.menuIndex].id === 'new' ? 'title.newConfirm' : 'title.new');
      case 'map':
        // The attic is a room of the map: a star says it is open.
        return `${t(this.lang, 'title.map')}${this.bonus ? ' ★' : ''}`;
      case 'times':
        return t(this.lang, 'title.times');
      case 'bestiary':
        return t(this.lang, 'title.bestiary', { n: met(loadSettings().seenFoes), total: BESTIARY.length });
      case 'midnight':
        return t(this.lang, 'title.midnight');
      case 'tutorial':
        return t(this.lang, 'title.tutorial');
      case 'controls':
        return t(this.lang, 'title.controls');
      case 'players':
        return t(this.lang, 'title.players', { name: activeProfile()?.name ?? '' });
      case 'credits':
        return t(this.lang, 'title.credits');
      case 'lang':
        return t(this.lang, 'title.langItem');
      case 'sound':
        return t(this.lang, 'title.sound', {
          state: t(this.lang, this.muted ? 'pause.off' : 'pause.on'),
        });
    }
  }

  private refreshMenu(): void {
    this.rows.forEach((row, index) => {
      const item = this.menu[index];
      const focused = index === this.menuIndex;
      row
        .setText(this.touch ? this.label(item.id) : `${focused ? '>' : ' '} ${this.label(item.id)}`)
        .setColor(!item.enabled ? '#7f8798' : focused ? '#ffffff' : '#f2c46b')
        .setBackgroundColor(focused ? '#354363' : '#151029');
      if (item.id === 'players') {
        // The longest name fits too: smaller beside the words, or under them with fingers.
        if (this.touch) row.setText(row.text.replace(': ', ':\n')).setPadding(0, 18, 0, 0);
        else if (row.text.length > 31) row.setFontSize(13).setPadding(12, 5, 12, 5);
      }
      if (item.id !== 'sound') return;
      // The speaker beside its word, crossed out when there is no sound.
      this.soundIcon ??= this.add.graphics().setDepth(5);
      drawIcon(this.soundIcon, this.muted ? 'mute' : 'sfx', this.muted ? 0xff8a8a : focused ? 0xffffff : 0xf2c46b);
      this.soundIcon.setPosition(row.x + row.width - (this.touch ? 24 : 34), row.y + row.height / 2);
    });
    this.refreshHint();
  }

  private refreshHint(): void {
    const item = this.menu[this.menuIndex];
    const help = this.armed
      ? t(this.lang, 'title.newHint')
      : item.id === 'map'
        ? this.bonus
          ? t(this.lang, 'title.atticOpen')
          : t(this.lang, 'title.atticHint', { n: this.shards, total: totalShards() })
        : item.id === 'midnight'
          ? t(this.lang, item.enabled ? 'title.midnightHint' : 'title.midnightNeeds')
          : this.tapped >= 0 && this.tapped === this.selected && !gamepad.connected
          ? `${CHARACTERS[this.selected].name.toUpperCase()} · ${t(this.lang, 'title.helpTwice')}`
          : t(this.lang, helpFor({ pad: gamepad.connected, touch: isTouch() }));
    if (this.hint.text !== help) this.hint.setText(help);
  }

  private activate(): void {
    if (this.asking) return this.begin(false, true);
    if (this.closeControls()) return;
    const item = this.menu[this.menuIndex];
    if (!item.enabled) return;
    switch (item.id) {
      case 'continue':
        return this.begin(true);
      case 'midnight':
        // It says what it is before it begins, and that it takes the place of the saved run.
        this.controls = midnightCard(this, this.lang, this.save !== null, () => this.begin(false, true), () => this.closeControls());
        this.asking = true;
        return;
      case 'new':
        if (this.save && !this.armed) {
          this.armed = true;
          return this.refreshMenu();
        }
        return this.begin(false);
      case 'map':
        return this.openMap();
      case 'times':
        return this.openTimes();
      case 'bestiary':
        return this.openBestiary();
      case 'tutorial':
        return this.startLessons();
      case 'controls':
        this.controls = controlsCard(this, this.lang, () => this.closeControls());
        return;
      case 'players':
        return this.openPlayers();
      case 'lang':
        return this.toggleLang();
      case 'sound':
        return this.toggleMute();
      case 'credits':
        return this.openCredits();
    }
  }

  /** Says whether the card was open. */
  private closeControls(): boolean {
    if (!this.controls) return false;
    this.controls.destroy(true);
    this.controls = null;
    this.asking = false;
    return true;
  }

  private startLessons(): void {
    if (this.starting) return;
    this.starting = true;
    audio.start();
    this.scene.start('game', { run: Run.lessons(CHARACTERS[this.selected].id, null) });
  }

  private openBestiary(): void {
    if (this.starting) return;
    this.starting = true;
    this.scene.start('bestiary', { selected: this.selected });
  }

  private openCredits(): void {
    if (this.starting) return;
    this.starting = true;
    // Always with data: Phaser would keep that of the last run, and record it again.
    this.scene.start('credits', { selected: this.selected });
  }

  private openTimes(): void {
    if (this.starting) return;
    this.starting = true;
    this.scene.start('times', { selected: this.selected });
  }

  private buildCard(character: CharacterDef, index: number): void {
    const total = CHARACTERS.length;
    const { card } = TOUCH;
    const x = this.touch ? card.x + index * card.step : CARDS_X + (index - (total - 1) / 2) * CARD_STEP;
    const [w, h] = this.touch ? [card.w, card.h] : [CARD_W, CARD_H];
    const big = this.touch;

    const panel = this.add.graphics();
    const portrait = this.add
      .image(0, big ? -110 : -100, characterKey(character.id, 'idle'))
      .setScale(big ? 2.6 : 1.55)
      .setOrigin(0.5, 0);
    const name = this.add
      .text(0, big ? 32 : 6, character.name.toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: big ? '22px' : '17px',
        color: '#f2e8d5',
      })
      .setOrigin(0.5);
    const role = this.add
      .text(0, big ? 54 : 26, character.title[this.lang], {
        fontFamily: 'monospace',
        fontSize: big ? '14px' : '12px',
        color: '#8fe6ff',
      })
      .setOrigin(0.5);
    const blurb = this.add
      .text(0, big ? 68 : 44, character.blurb[this.lang], {
        fontFamily: 'monospace',
        fontSize: big ? '12px' : '11px',
        color: '#9aa8c6',
        align: 'center',
        wordWrap: { width: w - 18 },
        lineSpacing: big ? 0 : 3,
      })
      .setOrigin(0.5, 0);

    const container = this.add.container(x, big ? card.y : CARD_Y, [panel, portrait, name, role, blurb]);
    container.setSize(w, h);
    // Phaser normalises the pointer by the display origin (half the container
    // size) before testing the shape, so the rectangle is given from the
    // container's top-left corner, not from its centre.
    container.setInteractive(
      new Phaser.Geom.Rectangle(0, 6, w, h),
      Phaser.Geom.Rectangle.Contains
    );
    container.on('pointerdown', () => {
      if (this.closeControls()) return;
      if (this.tapped === index && this.selected === index) {
        this.begin(this.save !== null);
        return;
      }
      this.tapped = index;
      this.selected = index;
      this.refresh();
      this.refreshMenu();
    });
    this.cards.push(container);
  }

  private step(direction: number): void {
    if (this.closeControls()) return;
    this.selected = Phaser.Math.Wrap(this.selected + direction, 0, CHARACTERS.length);
    this.refresh();
    this.refreshMenu();
  }

  private refresh(): void {
    this.cards.forEach((card, index) => {
      const panel = card.list[0] as Phaser.GameObjects.Graphics;
      const selected = index === this.selected;
      panel.clear();
      panel.fillStyle(selected ? 0x1b1636 : 0x0d0b1a, selected ? 0.92 : 0.72);
      const [w, h] = this.touch ? [TOUCH.card.w, TOUCH.card.h] : [CARD_W, CARD_H];
      panel.fillRect(-w / 2, -h / 2 + 6, w, h);
      panel.lineStyle(2, selected ? 0x8fe6ff : 0x3a3358, selected ? 1 : 0.8);
      panel.strokeRect(-w / 2, -h / 2 + 6, w, h);
      if (selected) {
        panel.lineStyle(1, 0xf2c46b, 0.5);
        panel.strokeRect(-w / 2 + 5, -h / 2 + 11, w - 10, h - 10);
      }
      // No scaling here: nearest-neighbour text loses whole rows of pixels.
      card.setAlpha(selected ? 1 : 0.8);
    });
  }

  private begin(continueSave: boolean, midnight = false): void {
    if (this.starting) return;
    this.starting = true;
    audio.start();
    if (continueSave && this.save) {
      const run = new Run(CHARACTERS[this.selected].id, this.save);
      if (run.persists && run.character.id !== this.save.character) writeSave(run.toSave());
      this.scene.start('game', { run, respawn: true });
      return;
    }
    const character = CHARACTERS[this.selected];
    const run = new Run(character.id);
    run.midnight = midnight;
    run.hp = run.maxHp;
    const { tutorialDone, completedLevels } = loadSettings();
    // Whoever asks for Midnight has already climbed: straight to the tower.
    if (midnight) {
      this.scene.start('story', { run, kind: 'story', chapterIndex: 0 });
      return;
    }
    this.scene.start('intro', { run, lessons: !tutorialDone && !completedLevels?.length });
  }

  private openMap(): void {
    if (this.starting) return;
    this.starting = true;
    this.scene.start('world-map', { character: CHARACTERS[this.selected].id });
  }

  private openPlayers(): void {
    if (this.starting) return;
    this.starting = true;
    this.scene.start('players');
  }

  private toggleLang(): void {
    this.lang = this.lang === 'es' ? 'en' : 'es';
    saveSettings({ ...loadSettings(), language: this.lang });
    this.scene.restart({ selected: this.selected, focus: this.menu[this.menuIndex].id });
  }

  private toggleMute(): void {
    const muted = audio.toggleMute();
    saveSettings({ ...loadSettings(), mute: muted });
    this.muted = muted;
    this.refreshMenu();
  }

  update(): void {
    gamepad.update();
    const pressed = gamepad.pressed;
    if (pressed.back && this.closeControls()) return;
    if (pressed.left) this.step(-1);
    if (pressed.right) this.step(1);
    if (pressed.pause) { this.openMap(); return; }
    if (pressed.up) this.moveMenu(-1);
    if (pressed.down) this.moveMenu(1);
    if (pressed.jump) this.activate();
    else this.refreshHint();
  }
}
