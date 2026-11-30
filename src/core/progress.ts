import { CHAPTERS } from '../content/chapters';
import { parseLevel } from '../content/level';
import type { LevelDef, SaveData, Settings } from '../types';

export function mapProgress(settings: Settings, save: SaveData | null): { unlocked: Set<string>; completed: Set<string> } {
  const main = CHAPTERS.filter((chapter) => !chapter.bonus).flatMap((chapter) => chapter.levels);
  const unlocked = new Set(settings.unlockedLevels ?? []);
  const completed = new Set(settings.completedLevels ?? []);
  if (main[0]) unlocked.add(main[0].id);
  // Rooms added later open for whoever already finished the one before.
  main.forEach((level, index) => {
    if (completed.has(level.id) && main[index + 1]) unlocked.add(main[index + 1].id);
  });
  // Older saves have indices but no map metadata. Preserve their reachable progress.
  const saved = save && CHAPTERS[save.chapterIndex]?.levels[save.levelIndex];
  const savedIndex = saved ? main.findIndex((level) => level.id === saved.id) : -1;
  if (savedIndex >= 0) main.slice(0, savedIndex + 1).forEach((level) => unlocked.add(level.id));
  if (settings.bonusUnlocked) CHAPTERS.filter((chapter) => chapter.bonus).flatMap((chapter) => chapter.levels).forEach((level) => unlocked.add(level.id));
  return { unlocked, completed };
}

export function missingShards(level: LevelDef, collected: readonly string[]): number {
  return parseLevel(level).spawns.filter(
    (spawn) => spawn.kind === 'shard' && !collected.includes(spawn.id)
  ).length;
}

export function completeLevel(settings: Settings, chapterIndex: number, levelIndex: number): Settings {
  const chapter = CHAPTERS[chapterIndex];
  const level = chapter?.levels[levelIndex];
  if (!level) return settings;
  const completed = new Set(settings.completedLevels ?? []);
  const unlocked = new Set(settings.unlockedLevels ?? []);
  completed.add(level.id);
  unlocked.add(level.id);
  const nextChapter = CHAPTERS[chapterIndex + 1];
  const next = chapter.levels[levelIndex + 1] ?? (!chapter.bonus && !nextChapter?.bonus ? nextChapter?.levels[0] : undefined);
  if (next) unlocked.add(next.id);
  return { ...settings, completedLevels: [...completed], unlockedLevels: [...unlocked] };
}
