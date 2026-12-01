import type { Settings } from '../types';

/**
 * Records only compare like with like. 1.2 changed walls, light and lights, so it
 * starts its own; those of before stay written down, in `before`, and out of sight.
 */
export const RECORDS = 2;

type Progress = Partial<Settings> & { records?: number; before?: object };

export function freshRecords(progress: Progress): Progress {
  if (progress.records === RECORDS) return progress;
  const { bestTimeMs, bestRooms, midnightBestMs, ...rest } = progress;
  return {
    ...rest,
    // Whoever has a record finished the tower before Midnight existed.
    midnightUnlocked: progress.midnightUnlocked === true || (bestTimeMs ?? 0) > 0 || undefined,
    records: RECORDS,
    ...(bestTimeMs || midnightBestMs ? { before: { bestTimeMs, bestRooms, midnightBestMs } } : {}),
  };
}
