import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levels } from '../src/content/chapters.ts';
import { parseLevel } from '../src/content/level.ts';
import { scenery } from '../src/content/scenery.ts';
import { hourOf } from '../src/systems/hours.ts';

const of = (id: string) => scenery(parseLevel(levels().find((level) => level.id === id)!), id);

test('the last sunset ends in 1-3, 1-4 is night, and it only dawns with the bell', () => {
  assert.equal(hourOf('1-1', 0, 0), 0);
  for (const [a, b] of [['1-1', '1-2'], ['1-2', '1-3'], ['1-3', '1-4']]) assert.equal(hourOf(a, 1, 0), hourOf(b, 0, 0), `${a} ${b}`);
  assert.equal(hourOf('1-3', 1, 0), 1);
  for (const across of [0, 0.5, 1]) {
    assert.equal(hourOf('1-4', across, 0), 1);
    for (const room of ['3-1', '3-5']) assert.equal(hourOf(room, across, 0.9), 0);
  }
});

test('the outside is left behind on the way up', () => {
  const green = ['1-1', '1-2', '1-3', '1-4'].map((id) => of(id).grass.length);
  assert.ok(green[0] > green[1] && green[1] > green[3], green.join(' '));
  assert.equal(of('2-1').grass.length + of('3-1').grass.length, 0);
});

test('each chapter has its element, and only its own', () => {
  for (const level of levels()) {
    const { water, marks } = of(level.id);
    if (level.id[0] !== '2') assert.equal(water.length, 0, level.id);
    if (level.id[0] < '3') assert.equal(marks.length, 0, level.id);
  }
  assert.ok(of('2-1').water.length > 0);
  assert.ok(of('3-1').marks.length > 0 && of('4-1').marks.length > 0);
  assert.ok(levels().filter(({ id }) => of(id).signs.length > 0).length > 10);
});

test('a room is always drawn the same', () => {
  assert.deepEqual(of('1-1'), of('1-1'));
});

test('moving floors are drawn in front of the scenery', () => {
  const code = readFileSync(new URL('../src/entities/Platforms.ts', import.meta.url), 'utf8');
  assert.equal(code.match(/setDepth\(DEPTH\.platforms\)/g)?.length, 2);
});
