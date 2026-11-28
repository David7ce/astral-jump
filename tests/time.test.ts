import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatTime } from '../src/core/time.ts';
import { Run } from '../src/core/run.ts';

test('formatTime pads seconds and only shows hours when needed', () => {
  assert.equal(formatTime(0), '0:00');
  assert.equal(formatTime(1_000), '0:01');
  assert.equal(formatTime(65_400), '1:05');
  assert.equal(formatTime(3_599_000), '59:59');
  assert.equal(formatTime(3_600_000), '1:00:00');
  assert.equal(formatTime(-5), '0:00');
});

test('the run keeps its play time in the save', () => {
  const run = new Run('iris');
  run.timeMs = 125_000;
  const restored = new Run('iris', run.toSave());
  assert.equal(restored.timeMs, 125_000);
});

test('a save from before the clock still loads, at zero', () => {
  const run = new Run('iris');
  const save = run.toSave();
  delete save.timeMs;
  assert.equal(new Run('iris', save).timeMs, 0);
});
