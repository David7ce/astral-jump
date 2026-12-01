import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TIMES_KEY } from '../src/core/leaderboard.ts';
import { freshRecords, RECORDS } from '../src/core/records.ts';
import { Run } from '../src/core/run.ts';

test('1.2 starts its own records and loses none of the old ones', () => {
  const old = { bestTimeMs: 90000, bestRooms: 13, midnightBestMs: 120000, collectedShards: ['a'], completedLevels: ['1-1'] };
  const now = freshRecords(old);
  assert.equal(now.bestTimeMs, undefined);
  assert.equal(now.midnightBestMs, undefined);
  assert.deepEqual(now.before, { bestTimeMs: 90000, bestRooms: 13, midnightBestMs: 120000 });
  assert.deepEqual([now.collectedShards, now.completedLevels], [['a'], ['1-1']], 'what was found stays found');
  assert.equal(now.midnightUnlocked, true, 'and what was open stays open');
  assert.deepEqual(freshRecords(now), now, 'only once');
});

test('a player with no record starts clean', () => {
  const now = freshRecords({ completedLevels: ['1-1'] });
  assert.equal(now.before, undefined);
  assert.ok(!now.midnightUnlocked);
  assert.equal(now.records, RECORDS);
});

test('the board of before is left where it was', () => {
  assert.notEqual(TIMES_KEY, 'astral-jump.times.v1');
});

test('a run saved before 1.2 can go on, but sets no record', () => {
  const save = new Run('iris').toSave();
  assert.equal(new Run('iris', save).counts, true);
  const { records, ...before } = save;
  assert.equal(records, RECORDS);
  const old = new Run('iris', before);
  assert.equal(old.counts, false);
  assert.equal(new Run('iris', old.toSave()).counts, false);
});

test('the chimes hold back the third: the last voice brings it', async () => {
  const engine = readFileSync(new URL('../src/audio/engine.ts', import.meta.url), 'utf8');
  const chimes = engine.match(/const CHIMES = \[([^\]]+)\]/)![1].split(',').map(Number);
  assert.ok(chimes.every((semitones) => ![3, 4].includes(semitones % 12)));
  assert.match(engine, /note\(RECITAL\.last, 28,/);
  const { RECITAL } = await import('../src/audio/engine.ts');
  assert.ok(RECITAL.last > RECITAL.rest && RECITAL.rest - RECITAL.strokes[2] > 3, 'it sounds alone, when the strokes have died');
});
