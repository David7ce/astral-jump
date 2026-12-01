import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/content/chapters.ts';
import { reachFor, rulesFor, VOICES_HEARD_MAX } from '../src/content/rules.ts';
import { FOE } from '../src/systems/bestiary.ts';
import { lights, sphereEdge } from '../src/systems/light.ts';
import { solve } from './solver.ts';

const radius = FOE.light.tiles * 32;
const from = { x: 0, y: 0 };

test('in the air the light is a whole sphere, ahead and behind alike', () => {
  const edge = sphereEdge(from, radius, 24, () => false);
  for (const { x, y } of edge) assert.ok(Math.abs(Math.hypot(x, y) - radius) < 0.01);
  assert.ok(lights(from, { x: 100, y: 0 }, radius, () => false));
  assert.ok(lights(from, { x: -100, y: 0 }, radius, () => false));
  assert.ok(!lights(from, { x: radius + 1, y: 0 }, radius, () => false));
});

test('on the ground it is a dome, and whoever is under the floor or behind a wall stays dark', () => {
  const floor = (_x: number, y: number) => y >= 24;
  assert.ok(sphereEdge(from, radius, 24, floor).every(({ y }) => y < 24));
  assert.ok(lights(from, { x: 60, y: 8 }, radius, floor));
  assert.ok(!lights(from, { x: 0, y: 60 }, radius, floor));
  assert.ok(!lights(from, { x: 80, y: 0 }, radius, (x) => x >= 30 && x <= 60));
});

test('the light is smaller than the astral sphere in every chapter', () => {
  for (const index of [0, 1, 2]) assert.ok(FOE.light.tiles < rulesFor(index).thread);
});

test('each voice widens the sphere, and the rooms of the tower still hold', () => {
  const rules = rulesFor(2);
  assert.equal(reachFor(rules, 0), rules.thread);
  const widest = reachFor(rules, VOICES_HEARD_MAX);
  assert.ok(widest > rules.thread);
  for (const level of CHAPTERS[2].levels) {
    assert.ok(solve(level, { thread: widest }).door, level.id);
    if (level.objects.some((o) => o.type === 'gate')) assert.ok(!solve(level, { thread: widest, shut: true }).door, level.id);
  }
});
