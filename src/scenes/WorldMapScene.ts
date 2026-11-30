import Phaser from 'phaser';
import { CHAPTERS } from '../content/chapters';
import { CHARACTERS } from '../content/characters';
import { VIEW_H, VIEW_W } from '../config';
import { gamepad } from '../core/gamepad';
import { mapProgress, missingShards } from '../core/progress';
import { Run } from '../core/run';
import { loadSave, loadSettings } from '../core/save';
import { t } from '../content/strings';
import type { CharacterId, Lang, LevelDef } from '../types';

interface MapData { character?: CharacterId; selectedId?: string }

/** One world, grouped into chapters; replays leave the active save untouched. */
export class WorldMapScene extends Phaser.Scene {
  private character: CharacterId = 'iris';
  private lang: Lang = 'es';
  private selected = 0;
  private entries: Array<{ chapter: number; level: number; id: string; x: number; y: number }> = [];
  private nodes: Phaser.GameObjects.Text[] = [];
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
    text(48, 35, this.lang === 'es' ? 'MUNDO 1 · LA TORRE DETENIDA' : 'WORLD 1 · THE STOPPED TOWER', '24px', '#f2e8d5');
    text(48, 75, this.lang === 'es' ? 'Elige una sala desbloqueada' : 'Choose an unlocked room', '14px', '#98a6c4');
    CHAPTERS.forEach((chapter, ci) => {
      const y = 132 + ci * 74;
      const visible = !chapter.bonus || this.unlocked.has(chapter.levels[0].id);
      const name = visible ? chapter.name[this.lang] : '???';
      text(48, y, `${chapter.bonus ? '★' : ci + 1} · ${name}`, '16px', '#f2c46b');
      chapter.levels.forEach((level, li) => {
        const x = 380 + li * 138;
        const index = this.entries.length;
        this.entries.push({ chapter: ci, level: li, id: level.id, x, y });
        const node = text(x, y - 5, '', '16px', '#8fe6ff')
          .setPadding(10, 5).setInteractive({ useHandCursor: true });
        node.on('pointerover', () => { this.selected = index; this.refresh(); });
        node.on('pointerdown', () => { this.selected = index; this.play(); });
        this.nodes.push(node);
      });
    });
    this.label = text(48, 450, '', '17px', '#f2e8d5');
    text(48, 500, this.lang === 'es' ? 'Flechas elegir · ENTER jugar · ESC volver' : 'Arrows choose · ENTER play · ESC back', '13px', '#98a6c4');
    text(VIEW_W - 48, 500, this.lang === 'es' ? 'VOLVER' : 'BACK', '15px', '#8fe6ff')
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.back());
    const selectedIndex = this.entries.findIndex((entry) => entry.id === this.selectedId);
    if (selectedIndex >= 0) this.selected = selectedIndex;
    const kb = this.input.keyboard;
    kb?.on('keydown-LEFT', () => this.step(-1));
    kb?.on('keydown-RIGHT', () => this.step(1));
    kb?.on('keydown-UP', () => this.step(-1));
    kb?.on('keydown-DOWN', () => this.step(1));
    kb?.on('keydown-ENTER', () => this.play());
    kb?.on('keydown-SPACE', () => this.play());
    kb?.on('keydown-ESC', () => this.back());
    this.refresh();
  }

  private refresh(): void {
    this.entries.forEach((entry, index) => {
      const unlocked = this.unlocked.has(entry.id);
      this.nodes[index].setText(unlocked ? `${entry.id}${this.completed.has(entry.id) ? ' ✓' : ''}${missingShards(CHAPTERS[entry.chapter].levels[entry.level], this.collected) > 0 ? ' ◆' : ''}` : '???')
        .setColor(unlocked ? '#f2e8d5' : '#7f8798')
        .setBackgroundColor(index === this.selected ? '#354363' : '#151029');
    });
    const entry = this.entries[this.selected];
    const level = CHAPTERS[entry.chapter].levels[entry.level];
    this.label.setText(this.unlocked.has(entry.id)
      ? `${entry.id} · ${level.name[this.lang]}${this.shardNote(level)}`
      : this.lang === 'es' ? 'Sala bloqueada' : 'Locked room');
  }

  private shardNote(level: LevelDef): string {
    const missing = missingShards(level, this.collected);
    return missing > 0 ? ` · ${t(this.lang, 'map.shards', { n: missing })}` : '';
  }

  private step(delta: number): void {
    this.selected = Phaser.Math.Wrap(this.selected + delta, 0, this.entries.length);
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
    if (run.isBonus) run.startBonus();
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
    else if (p.left || p.up) this.step(-1);
    else if (p.right || p.down) this.step(1);
  }
}
