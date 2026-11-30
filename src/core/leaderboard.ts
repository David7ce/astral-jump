/**
 * The local board of times: the best finished run of every player with every
 * body, kept in this browser. Names are not stored here, they come from the
 * profile, so renaming a player renames its rows.
 */
import type { Store } from './profiles';

export const TIMES_KEY = 'astral-jump.times.v1';

export interface RunRecord {
  playerId: string;
  character: string;
  timeMs: number;
  shards: number;
}

export interface BoardPlayer {
  id: string;
  name: string;
  /** Best time in the player's progress; it may predate the board. */
  bestMs: number;
}

export interface BoardRow {
  playerId: string;
  name: string;
  /** Null when the record is older than the board. */
  character: string | null;
  timeMs: number;
  shards: number | null;
}

function isRun(value: unknown): value is RunRecord {
  const run = value as RunRecord | null;
  return (
    typeof run === 'object' &&
    run !== null &&
    typeof run.playerId === 'string' &&
    typeof run.character === 'string' &&
    Number.isFinite(run.timeMs) &&
    Number.isFinite(run.shards)
  );
}

function readRuns(store: Store): RunRecord[] {
  try {
    const data = JSON.parse(store.getItem(TIMES_KEY) ?? 'null') as { runs?: unknown } | null;
    return Array.isArray(data?.runs) ? data.runs.filter(isRun) : [];
  } catch {
    return [];
  }
}

function writeRuns(store: Store, runs: RunRecord[]): void {
  try {
    store.setItem(TIMES_KEY, JSON.stringify({ version: 1, runs }));
  } catch {
    // Private mode and full quotas still play.
  }
}

export function addRun(store: Store, run: RunRecord): void {
  if (!(run.timeMs > 0)) return;
  const runs = readRuns(store);
  const same = (other: RunRecord) =>
    other.playerId === run.playerId && other.character === run.character;
  const previous = runs.find(same);
  if (previous && previous.timeMs <= run.timeMs) return;
  writeRuns(store, [...runs.filter((other) => !same(other)), run]);
}

export function forgetPlayer(store: Store, playerId: string): void {
  writeRuns(store, readRuns(store).filter((run) => run.playerId !== playerId));
}

export function board(store: Store, players: readonly BoardPlayer[]): BoardRow[] {
  const runs = readRuns(store);
  const rows: BoardRow[] = [];
  for (const { id, name, bestMs } of players) {
    const own = runs.filter((run) => run.playerId === id);
    for (const { character, timeMs, shards } of own) {
      rows.push({ playerId: id, name, character, timeMs, shards });
    }
    if (bestMs > 0 && own.every((run) => run.timeMs > bestMs)) {
      rows.push({ playerId: id, name, character: null, timeMs: bestMs, shards: null });
    }
  }
  return rows.sort((a, b) => a.timeMs - b.timeMs);
}
