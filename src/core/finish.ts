import { totalShards } from '../content/chapters';
import type { Run } from './run';
import { eraseSave, loadSettings, saveSettings } from './save';

/** What the end of a run leaves behind: the doors it opens, and the lantern of whoever climbed. */
export function finishRun(run: Run): { unlocked: boolean; midnight: boolean } {
  if (run.persists) eraseSave();
  const settings = loadSettings();
  const midnight = run.persists && settings.midnightUnlocked !== true;
  const unlocked = run.shards.size >= totalShards() && !settings.bonusUnlocked;
  saveSettings({
    ...settings,
    bonusUnlocked: unlocked || settings.bonusUnlocked,
    midnightUnlocked: midnight || settings.midnightUnlocked,
    lantern: run.persists || settings.lantern,
  });
  return { unlocked, midnight };
}
