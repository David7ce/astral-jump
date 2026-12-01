/**
 * The run: where the player is, what they carry and what the last altar saw.
 * Scenes read and mutate this; it is the only progress that gets persisted.
 */
import { CHAPTERS, shardIds } from '../content/chapters';
import { TUTORIAL } from '../content/tutorial';
import { MIDNIGHT_HP, rulesFor, type ChapterRules } from '../content/rules';
import { towerRooms } from './players';
import { FIRST_ROOMS } from './leaderboard';
import { RECORDS } from './records';
import { characterById } from '../content/characters';
import type {
  ChapterDef,
  CharacterDef,
  Checkpoint,
  LevelDef,
  SaveData,
} from '../types';

export type AdvanceResult = 'level' | 'chapter' | 'end';

export class Run {
  character: CharacterDef;
  chapterIndex = 0;
  levelIndex = 0;
  hp: number;
  energy: number;
  shards = new Set<string>();
  seen = new Set<string>();
  checkpoint: Checkpoint | null = null;
  /** Milliseconds actually played, across levels and deaths. Pauses do not count. */
  timeMs = 0;
  /** Map replays must not replace or erase the active saved run. */
  replay = false;
  /** The room of the lessons, and the run that starts after it, if any. */
  tutorial = false;
  next: Run | null = null;
  /** Lamps already lit in this run: each one saves once. */
  readonly lit = new Set<string>();
  /** One heart, the body always in danger and a harder bestiary. */
  midnight = false;
  /** Rooms of the tower this run is climbing: records only compare like with like. */
  rooms = towerRooms().length;
  /** A run begun in the tower before 1.2 can be finished, but sets no record here. */
  counts = true;

  constructor(characterId: string, save?: SaveData | null) {
    this.character = characterById(characterId);
    this.hp = this.character.stats.maxHp;
    this.energy = this.character.stats.maxEnergy;
    if (save) this.restore(save);
  }

  private restore(save: SaveData): void {
    this.chapterIndex = Math.min(save.chapterIndex, CHAPTERS.length - 1);
    this.levelIndex = Math.min(save.levelIndex, this.chapter.levels.length - 1);
    this.midnight = save.midnight === true;
    this.hp = Math.max(1, Math.min(save.hp, this.maxHp));
    this.energy = Math.max(0, Math.min(save.energy, this.character.stats.maxEnergy));
    this.shards = new Set(save.shards);
    this.seen = new Set(save.seenStory);
    this.checkpoint = save.checkpoint;
    this.timeMs = Math.max(0, save.timeMs ?? 0);
    this.rooms = save.rooms ?? FIRST_ROOMS;
    this.counts = save.records === RECORDS;
  }

  get chapter(): ChapterDef {
    return CHAPTERS[this.chapterIndex];
  }

  get level(): LevelDef {
    return this.tutorial ? TUTORIAL : this.chapter.levels[this.levelIndex];
  }

  get isLastLevelOfChapter(): boolean {
    return this.levelIndex >= this.chapter.levels.length - 1;
  }

  /** Moves to whatever comes after the current level. */
  advance(): AdvanceResult {
    if (this.levelIndex < this.chapter.levels.length - 1) {
      this.levelIndex += 1;
      return 'level';
    }
    const next = this.chapterIndex + 1;
    // The bonus chapter is reached from the title, never by finishing the tower.
    if (next < CHAPTERS.length && !CHAPTERS[next].bonus) {
      this.chapterIndex += 1;
      this.levelIndex = 0;
      this.checkpoint = null;
      return 'chapter';
    }
    return 'end';
  }

  /** Voices heard in this run; each one lengthens the bar. */
  get voices(): number {
    return [...this.seen].filter((key) => key.startsWith('ally:')).length;
  }

  get maxHp(): number {
    return this.midnight ? MIDNIGHT_HP : this.character.stats.maxHp;
  }

  get rules(): ChapterRules {
    return rulesFor(this.chapterIndex, this.midnight);
  }

  /** Replays and the attic are outside the run: they never touch its save. */
  get persists(): boolean {
    return !this.replay && !this.isBonus;
  }

  get isBonus(): boolean {
    return this.chapter.bonus === true;
  }

  /** Starts the hidden chapter from scratch, on the body already chosen. */
  startBonus(): void {
    const index = CHAPTERS.findIndex((chapter) => chapter.bonus === true);
    if (index < 0) return;
    this.chapterIndex = index;
    this.levelIndex = 0;
    this.checkpoint = null;
    this.hp = this.character.stats.maxHp;
    this.energy = this.character.stats.maxEnergy;
    this.timeMs = 0;
    // The attic opens for the run that carried all nine, so it starts with them.
    this.shards = new Set(shardIds());
  }

  /** The lessons, with this body: outside every run, so nothing of it is kept. */
  static lessons(characterId: string, next: Run | null): Run {
    const run = new Run(characterId);
    run.tutorial = true;
    run.replay = true;
    run.next = next;
    return run;
  }

  /** A new room is a new budget of energy. */
  refill(): void {
    this.energy = this.character.stats.maxEnergy;
  }

  toSave(now = Date.now()): SaveData {
    return {
      version: 1,
      character: this.character.id,
      chapterIndex: this.chapterIndex,
      levelIndex: this.levelIndex,
      checkpoint: this.checkpoint,
      hp: this.hp,
      energy: this.energy,
      shards: [...this.shards],
      seenStory: [...this.seen],
      savedAt: now,
      timeMs: Math.round(this.timeMs),
      rooms: this.rooms,
      ...(this.counts ? { records: RECORDS } : {}),
      ...(this.midnight ? { midnight: true } : {}),
    };
  }
}

