import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ASTRAL } from '../src/config.ts';
import { CHARACTERS } from '../src/content/characters.ts';
import { Run } from '../src/core/run.ts';
import { Vitals } from '../src/systems/vitals.ts';
import { hudLayout, shiftState } from '../src/ui/layout.ts';

const iris = CHARACTERS[0].stats;

test('waiting only fills a reserve, never the whole bar', () => {
  for (const { stats } of CHARACTERS) {
    const vitals = new Vitals(stats, 3, 0);
    for (let i = 0; i < 600; i += 1) vitals.update(1, false);
    assert.equal(vitals.energy, stats.maxEnergy * ASTRAL.reserve);
  }
});

test('waiting never takes away energy that is above the reserve', () => {
  const vitals = new Vitals(iris, 3, 100);
  for (let i = 0; i < 60; i += 1) vitals.update(1, false);
  assert.equal(vitals.energy, 100);
});

test('the reserve is enough to enter and cross a two tile wall with every body', () => {
  for (const { stats } of CHARACTERS) {
    // A wall of two tiles plus the body on each side takes about 0.9 seconds.
    assert.ok(stats.maxEnergy * ASTRAL.reserve >= 0.9 * ASTRAL.drain * stats.drain + 4);
  }
});

test('every room starts with a full bar: the budget is per room', () => {
  const run = new Run('iris');
  run.energy = 3;
  run.refill();
  assert.equal(run.energy, iris.maxEnergy);
});

test('an astral jump is not cheaper than flying the same distance', () => {
  const tilesPerSecond = (235 * ASTRAL.speedBoost) / ASTRAL.worldTimeScale / 32;
  assert.ok(ASTRAL.blinkCost >= (ASTRAL.blinkTiles / tilesPerSecond) * ASTRAL.drain * 0.95);
});

test('the status is one line: life, energy and its key, none over the other', () => {
  for (const k of [1, 1.35]) {
    const { hearts, bolt, bar, key } = hudLayout(k);
    const middle = (box: { y: number; h: number }) => box.y + box.h / 2;
    for (const box of [bolt, bar, key]) assert.ok(Math.abs(middle(box) - middle(hearts)) <= 1.5, 'same line');
    assert.ok(hearts.x + hearts.w < bolt.x && bolt.x + bolt.w < bar.x && bar.x + bar.w + 6 <= key.x);
    assert.ok(Math.abs(bar.x + bar.w / 2 - 480) <= 1, 'the energy is in the middle');
    assert.ok(key.x + key.w < 720, 'and leaves the right end to the room, the shards and the clock');
  }
});

test('the key shows whether shift is up, held, or cannot work', () => {
  assert.equal(shiftState({ held: false, active: false, locked: false, energy: 80 }), 'up');
  assert.equal(shiftState({ held: true, active: true, locked: false, energy: 80 }), 'down');
  assert.equal(shiftState({ held: false, active: true, locked: false, energy: 80 }), 'pending');
  assert.equal(shiftState({ held: true, active: false, locked: true, energy: 0 }), 'blocked');
  assert.equal(shiftState({ held: false, active: false, locked: false, energy: 2 }), 'blocked');
});

test('the hud redraws its energy through the reserve mark', () => {
  assert.match(readFileSync(new URL('../src/ui/hud.ts', import.meta.url), 'utf8'), /ASTRAL\.reserve/);
});
