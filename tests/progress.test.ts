import { test } from 'node:test';
import assert from 'node:assert/strict';
import { completeLevel, mapProgress } from '../src/core/progress.ts';
import { Run } from '../src/core/run.ts';
import type { Settings } from '../src/types.ts';

const initial: Settings = { language: 'es', mute: false };

test('map unlocks the next room and then the next chapter', () => {
  assert.deepEqual([...mapProgress(initial, null).unlocked], ['1-1']);
  let settings = completeLevel(initial, 0, 0);
  assert.ok(mapProgress(settings, null).unlocked.has('1-2'));
  settings = completeLevel(settings, 0, 1);
  settings = completeLevel(settings, 0, 2);
  assert.ok(!mapProgress(settings, null).unlocked.has('2-1'));
  settings = completeLevel(settings, 0, 3);
  assert.ok(mapProgress(settings, null).unlocked.has('2-1'));
  assert.ok(mapProgress(settings, null).completed.has('1-3'));
});

test('old saves unlock earlier rooms without unlocking the bonus', () => {
  const run = new Run('iris');
  run.chapterIndex = 1;
  run.levelIndex = 1;
  const unlocked = mapProgress(initial, run.toSave()).unlocked;
  assert.ok(unlocked.has('1-3'));
  assert.ok(unlocked.has('2-2'));
  assert.ok(!unlocked.has('2-3'));
  assert.ok(!unlocked.has('4-1'));
  assert.ok(mapProgress({ ...initial, bonusUnlocked: true }, null).unlocked.has('4-1'));
});

test('main tower completion does not reveal the bonus room', () => {
  const settings = completeLevel(initial, 2, 2);
  assert.ok(!mapProgress(settings, null).unlocked.has('4-1'));
});
