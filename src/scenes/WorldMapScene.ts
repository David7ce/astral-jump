import Phaser from 'phaser';
import { CHAPTERS, totalShards } from '../content/chapters';
import { emblemFor } from '../content/emblems';
import { astralKey } from '../core/art';
import { WORLDS } from '../core/backdrop';
import { CHARACTERS } from '../content/characters';
import { VIEW_H, VIEW_W } from '../config';
import { gamepad } from '../core/gamepad';
import { moveInRows } from '../core/menu';
import { mapProgress, missingShards } from '../core/progress';
import { Run } from '../core/run';
import { loadSave, loadSettings } from '../core/save';
import { t } from '../content/strings';
import type { CharacterId, Lang, LevelDef } from '../types';

const THUMB_W = 102;
const THUMB_H = 52;
/** Colour of the light behind the emblems of each chapter. */
const LIGHTS = [0xffa860, 0xf2c46b, 0x8fe6ff, 0x9affd0];

const toInt = (hex: string): number => parseInt(hex.slice(1), 16);

interface MapData { character?: CharacterId; selectedId?: string }

/** One world, grouped into chapters; replays leave the active save untouched. */
export class WorldMapScene extends Phaser.Scene {
  private character: CharacterId = 'iris';
  private lang: Lang = 'es';
  private selected = 0;
  private entries: Array<{ chapter: number; level: number; id: string; x: number; y: number }> = [];
  private nodes: Phaser.GameObjects.Text[] = [];
  private emblems: Phaser.GameObjects.Image[] = [];
  private frames: Phaser.GameObjects.Graphics[] = [];
  private label!: Phaser.GameObjects.Text;
  private unlocked = new Set<string>();
  private completed = new Set<string>();
  private leaving = false;
  private collected: string[] = [];
  private selectedId?: string;

  constructor() { super('world-map'); }

  init(data: MapData = {}): void {
    this.character = data.character ?? 'iris';
    this.lang = loadSettings().language;
    this.selected = 0;
    this.selectedId = data.selectedId;
    this.entries = [];
    this.nodes = [];
    this.frames = [];
    this.emblems = [];
    this.leaving = false;
    this.collected = [...(loadSettings().collectedShards ?? []), ...(loadSave()?.shards ?? [])];
    const progress = mapProgress(loadSettings(), loadSave());
    this.unlocked = progress.unlocked;
    this.completed = progress.completed;
  }

  create(): void {
    this.add.image(-240, 0, 'bg-sky').setOrigin(0, 0);
    this.add.rectangle(0, 0, VIEW_W, VIEW_H, 0x05040c, 0.75).setOrigin(0);
    const text = (x: number, y: number, value: string, size: string, color: string) =>
      this.add.text(x, y, value, { fontFamily: 'monospace', fontSize: size, color });
    text(48, 35, this.lang === 'es' ? 'LA TORRE DETENIDA' : 'THE STOPPED TOWER', '24px', '#f2e8d5');
    text(48, 75, this.lang === 'es' ? 'Elige una sala desbloqueada' : 'Choose an unlocked room', '14px', '#98a6c4');
    CHAPTERS.forEach((chapter, ci) => {
      const y = 122 + ci * 82;
      const visible = !chapter.bonus || this.unlocked.has(chapter.levels[0].id);
      const name = visible ? chapter.name[this.lang] : '???';
      const label = text(48, y, `${chapter.bonus ? '★' : ci + 1} · ${name}`, '16px', chapter.bonus && visible ? '#fff0c8' : '#f2c46b');
      if (chapter.bonus && visible) {
        // Open: it calls from the corner of the map.
        const call = this.add.image(54, y + 9, 'glow').setTint(0xffd27a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.8).setAlpha(0.3);
        this.tweens.add({ targets: [call, label], alpha: { from: 0.55, to: 1 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      } else if (chapter.bonus) {
        text(48, y + 22, `${new Set(this.collected).size}/${totalShards()} ◆`, '13px', '#98a6c4');
      }
      chapter.levels.forEach((level, li) => {
        const x = 380 + li * 112;
        const index = this.entries.length;
        this.entries.push({ chapter: ci, level: li, id: level.id, x, y });
        const emblem = this.drawCard(level, ci, x, y - 14);
        this.emblems.push(emblem);
        const frame = this.add.graphics();
        this.frames.push(frame);
        const node = text(x + 4, y + THUMB_H - 12, '', '13px', '#8fe6ff');
        const zone = this.add
          .zone(x, y - 14, THUMB_W, THUMB_H + 20)
          .setOrigin(0)
          .setInteractive({ useHandCursor: true });
        zone.on('pointerover', () => { this.selected = index; this.refresh(); });
        zone.on('pointerdown', () => { this.selected = index; this.play(); });
        this.nodes.push(node);
      });
    });
    this.label = text(48, 450, '', '17px', '#f2e8d5');
    text(48, 500, this.lang === 'es' ? 'WASD / flechas elegir · E / ENTER jugar · ESC volver' : 'WASD / arrows choose · E / ENTER play · ESC back', '13px', '#98a6c4');
    text(VIEW_W - 48, 500, this.lang === 'es' ? 'VOLVER' : 'BACK', '15px', '#8fe6ff')
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.back());
    const selectedIndex = this.entries.findIndex((entry) => entry.id === this.selectedId);
    if (selectedIndex >= 0) this.selected = selectedIndex;
    const kb = this.input.keyboard;
    for (const key of ['LEFT', 'A']) kb?.on(`keydown-${key}`, () => this.step(-1, 0));
    for (const key of ['RIGHT', 'D']) kb?.on(`keydown-${key}`, () => this.step(1, 0));
    for (const key of ['UP', 'W']) kb?.on(`keydown-${key}`, () => this.step(0, -1));
    for (const key of ['DOWN', 'S']) kb?.on(`keydown-${key}`, () => this.step(0, 1));
    for (const key of ['ENTER', 'SPACE', 'E']) {
      kb?.on(`keydown-${key}`, (event: KeyboardEvent) => {
        if (!event.repeat) this.play();
      });
    }
    kb?.on('keydown-ESC', () => this.back());
    this.refresh();
  }

  private refresh(): void {
    this.entries.forEach((entry, index) => {
      const unlocked = this.unlocked.has(entry.id);
      this.nodes[index].setText(unlocked ? `${entry.id}${this.completed.has(entry.id) ? ' ✓' : ''}${missingShards(CHAPTERS[entry.chapter].levels[entry.level], this.collected) > 0 ? ' ◆' : ''}` : entry.id)
        .setColor(unlocked ? (index === this.selected ? '#ffffff' : '#f2e8d5') : '#7f8798');
      this.drawFrame(index, unlocked);
    });
    const entry = this.entries[this.selected];
    const level = CHAPTERS[entry.chapter].levels[entry.level];
    this.label.setText(this.unlocked.has(entry.id)
      ? `${entry.id} · ${level.name[this.lang]}${this.shardNote(level)}`
      : this.lang === 'es' ? 'Sala bloqueada' : 'Locked room');
  }

  /** A little painting: the sky of the chapter, its skyline and the room's emblem. */
  private drawCard(level: LevelDef, chapter: number, x: number, y: number): Phaser.GameObjects.Image {
    const look = WORLDS[chapter] ?? WORLDS[0];
    const g = this.add.graphics();
    const stops = look.start.stops.map((stop) => Phaser.Display.Color.IntegerToColor(toInt(stop)));
    for (let row = 0; row < THUMB_H; row += 2) {
      const at = (row / THUMB_H) * 3;
      const i = Math.min(2, Math.floor(at));
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(stops[i], stops[i + 1], 100, (at - i) * 100);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(x, y + row, THUMB_W, 2);
    }
    g.fillStyle(0xfff0d0, 0.8);
    for (let i = 0; i < 9; i += 1) g.fillRect(x + ((i * 37 + 9) % THUMB_W), y + ((i * 23 + 4) % 28), 1, 1);
    this.drawSkyline(g, look.skyline, toInt(look.far), x, y);
    g.fillStyle(toInt(look.near), 1);
    g.fillRect(x, y + THUMB_H - 7, THUMB_W, 7);

    const cx = x + THUMB_W / 2;
    const cy = y + THUMB_H / 2;
    this.add
      .image(cx, cy, 'glow')
      .setTint(LIGHTS[chapter] ?? LIGHTS[0])
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.8)
      .setDisplaySize(THUMB_H + 4, THUMB_H - 2);
    const emblem = emblemFor(level.id) ?? 'door';
    const image = this.add.image(cx, cy, emblem === 'astral-self' ? astralKey('iris') : emblem);
    return image.setScale(Math.min(1.75, (THUMB_H - 10) / image.height));
  }

  private drawSkyline(g: Phaser.GameObjects.Graphics, kind: string, colour: number, x: number, y: number): void {
    const base = y + THUMB_H - 7;
    g.fillStyle(colour, 1);
    if (kind === 'plain') {
      g.fillEllipse(x + 29, base, 56, 13).fillEllipse(x + 74, base, 54, 13);
      g.fillRect(x + 80, base - 36, 11, 36).fillTriangle(x + 77, base - 36, x + 94, base - 36, x + 85, base - 46);
    } else if (kind === 'gears') {
      g.lineStyle(5, colour, 1);
      for (const [dx, r] of [[18, 11], [84, 12]]) {
        g.strokeCircle(x + dx, base - 8, r);
        for (let a = 0; a < 8; a += 1) {
          g.fillRect(x + dx + Math.cos(a * 0.785) * (r + 3) - 2, base - 8 + Math.sin(a * 0.785) * (r + 2) - 2, 4, 4);
        }
      }
    } else if (kind === 'clouds') {
      for (const [dx, r] of [[16, 11], [32, 8], [70, 9], [86, 12]]) g.fillCircle(x + dx, base - 6, r);
    } else {
      g.lineStyle(5, colour, 1);
      g.lineBetween(x + 3, base, x + THUMB_W / 2, y + 4);
      g.lineBetween(x + THUMB_W - 3, base, x + THUMB_W / 2, y + 4);
      g.lineBetween(x + 22, base - 14, x + THUMB_W - 22, base - 14);
    }
  }

  /** Locked rooms keep their painting as a silhouette in the dark. */
  private drawFrame(index: number, unlocked: boolean): void {
    const { x } = this.entries[index];
    const y = this.entries[index].y - 14;
    const selected = index === this.selected;
    const g = this.frames[index];
    g.clear();
    if (!unlocked) {
      this.emblems[index].setTintFill(0x05040c);
      g.fillStyle(0x05040c, 0.62);
      g.fillRect(x, y, THUMB_W, THUMB_H);
      const cx = x + THUMB_W - 12;
      const cy = y + 14;
      g.lineStyle(2, 0xc4cde0, 1);
      g.beginPath();
      g.arc(cx, cy - 3, 4, Math.PI, 0);
      g.strokePath();
      g.fillStyle(0xc4cde0, 1);
      g.fillRect(cx - 6, cy - 3, 12, 9);
    }
    g.lineStyle(selected ? 3 : 2, selected ? 0xf2c46b : unlocked ? 0x8a76c0 : 0x3a3358, 1);
    g.strokeRect(x - 1, y - 1, THUMB_W + 2, THUMB_H + 2);
  }

  private shardNote(level: LevelDef): string {
    const missing = missingShards(level, this.collected);
    return missing > 0 ? ` · ${t(this.lang, 'map.shards', { n: missing })}` : '';
  }

  private step(dx: number, dy: number): void {
    const rows = CHAPTERS.map((chapter) => chapter.levels.length);
    this.selected = moveInRows(rows, this.selected, dx, dy);
    this.refresh();
  }

  private play(): void {
    const entry = this.entries[this.selected];
    if (this.leaving || !this.unlocked.has(entry.id)) return;
    this.leaving = true;
    const run = new Run(this.character);
    run.replay = true;
    run.chapterIndex = entry.chapter;
    run.levelIndex = entry.level;
    const old = loadSave();
    run.shards = new Set([...(loadSettings().collectedShards ?? []), ...(old?.shards ?? [])]);
    if (run.isBonus) {
      // The attic is not a replay: it has its own first and last words.
      run.replay = false;
      run.startBonus();
      this.scene.start('story', { run, kind: 'story', chapterIndex: run.chapterIndex });
      return;
    }
    this.scene.start('game', { run });
  }

  private back(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('title', { selected: CHARACTERS.findIndex((c) => c.id === this.character), focus: 'map' });
  }

  update(): void {
    gamepad.update();
    const p = gamepad.pressed;
    if (p.back) this.back();
    else if (p.jump) this.play();
    else if (p.left) this.step(-1, 0);
    else if (p.right) this.step(1, 0);
    else if (p.up) this.step(0, -1);
    else if (p.down) this.step(0, 1);
  }
}
