/**
 * The run: where the player is, what they carry and what the last altar saw.
 * Scenes read and mutate this; it is the only progress that gets persisted.
 */
import { CHAPTERS, ENDING, shardIds } from '../content/chapters';
import { MIDNIGHT_HP, rulesFor, type ChapterRules } from '../content/rules';
import { towerRooms } from './players';
import { FIRST_ROOMS } from './leaderboard';
import { characterById } from '../content/characters';
import type {
  ChapterDef,
  CharacterDef,
  Checkpoint,
  LevelDef,
  LocalizedLines,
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
  /** One heart, the body always in danger and a harder bestiary. */
  midnight = false;
  /** Rooms of the tower this run is climbing: records only compare like with like. */
  rooms = towerRooms().length;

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
  }

  get chapter(): ChapterDef {
    return CHAPTERS[this.chapterIndex];
  }

  get level(): LevelDef {
    return this.chapter.levels[this.levelIndex];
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

  /** A new room is a new budget of energy. */
  refill(): void {
    this.energy = this.character.stats.maxEnergy;
  }

  /** Restart the current room without touching progress. */
  restartLevel(): void {
    this.hp = this.character.stats.maxHp;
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
      ...(this.midnight ? { midnight: true } : {}),
    };
  }
}

export interface StoryCard {
  chapterIndex: number;
  kind: 'story' | 'outro' | 'ending';
  title: LocalizedLines;
}

export function cardFor(chapterIndex: number, kind: 'story' | 'outro' | 'ending'): StoryCard {
  if (kind === 'ending') {
    return { chapterIndex, kind, title: { es: ['Final'], en: ['End'] } };
  }
  const chapter = CHAPTERS[Math.min(chapterIndex, CHAPTERS.length - 1)];
  return { chapterIndex, kind, title: chapter[kind] };
}

export { ENDING };
