/** What the "who's playing?" panel shows and which keys it answers to. No Phaser. */
import { CHAPTERS } from '../content/chapters';
import type { SaveData, Settings } from '../types';

export interface ProfileSummary {
  /** Best finished run, in milliseconds; 0 when there is no record yet. */
  bestMs: number;
  bestRooms: number | undefined;
  /** The attic is open for this player. */
  attic: boolean;
  /** 1-based chapter with a saved run; 0 when there is no save. */
  chapter: number;
  hasSave: boolean;
  /** Body of the saved run, or else of the record; null when there is neither. */
  character: string | null;
  shards: number;
  /** Finished rooms of the tower, the attic aside. */
  rooms: number;
}

export function towerRooms(): string[] {
  return CHAPTERS.filter((chapter) => !chapter.bonus).flatMap((chapter) =>
    chapter.levels.map((level) => level.id)
  );
}

export function summarise(
  progress: Partial<Settings>,
  save: Pick<SaveData, 'chapterIndex' | 'shards'> & { character: string } | null,
  recordBody: string | null
): ProfileSummary {
  const completed = new Set(progress.completedLevels ?? []);
  return {
    bestMs: progress.bestTimeMs ?? 0,
    bestRooms: progress.bestRooms,
    attic: progress.bonusUnlocked === true,
    chapter: save ? save.chapterIndex + 1 : 0,
    hasSave: save !== null,
    character: save?.character ?? recordBody,
    shards: new Set([...(progress.collectedShards ?? []), ...(save?.shards ?? [])]).size,
    rooms: towerRooms().filter((id) => completed.has(id)).length,
  };
}

/** First card of the window that keeps the selected one in view. */
export function firstVisible(index: number, count: number, visible: number): number {
  return Math.max(0, Math.min(index - Math.floor(visible / 2), count - visible));
}

export type ListAction = 'play' | 'back' | 'rename' | 'delete' | 'new' | 'prev' | 'next';

interface KeyPress {
  key: string;
  repeat: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}

/** Only the arrows may repeat: a held key must not confirm anything by itself. */
export function listKey(event: KeyPress): ListAction | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowUp':
    case 'a':
    case 'A':
    case 'w':
    case 'W':
      return 'prev';
    case 'ArrowRight':
    case 'ArrowDown':
    case 'd':
    case 'D':
    case 's':
    case 'S':
      return 'next';
  }
  if (event.repeat) return null;
  switch (event.key) {
    case 'Enter':
    case 'e':
    case 'E':
      return 'play';
    case 'Escape':
      return 'back';
    case 'F2':
      return 'rename';
    case 'x':
    case 'X':
    case 'Delete':
      return 'delete';
    case 'n':
    case 'N':
      return 'new';
  }
  return null;
}
