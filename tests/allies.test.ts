import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, levels } from '../src/content/chapters.ts';
import { parseLevel } from '../src/content/level.ts';
import { VOICES_HEARD_MAX } from '../src/content/rules.ts';
import type { AllySpec } from '../src/types.ts';

const allies = (chapters = CHAPTERS) =>
  chapters.flatMap((chapter) =>
    chapter.levels.flatMap((level) =>
      level.objects.filter((object): object is AllySpec => object.type === 'ally').map((spec) => ({ level: level.id, spec }))
    )
  );

test('only Lumen speaks to the astral', () => {
  for (const { level, spec } of allies()) assert.equal(spec.astral === true, spec.name === 'Lumen', level);
  assert.deepEqual(allies().filter(({ spec }) => spec.astral).map(({ level }) => level), ['1-1', '3-1', '3-4', '3-5']);
});

test('the bar is drawn to the voices there are on the way up', () => {
  const voices = allies(CHAPTERS.filter((chapter) => !chapter.bonus)).filter(({ spec }) => !spec.again);
  assert.equal(voices.length, VOICES_HEARD_MAX);
});

test('whoever talks twice in a room says so the second time', () => {
  const keys = allies().map(({ level, spec }) => `${spec.again ? 'again' : 'ally'}:${level}:${spec.name}`);
  assert.equal(new Set(keys).size, keys.length);
});

test('the first wall reaches the ceiling: nobody meets Lumen on foot', () => {
  const level = parseLevel(levels().find(({ id }) => id === '1-1')!);
  const wall = new Set(level.tiles.filter(({ kind, tx }) => kind === 'wall' && tx === 21).map(({ ty }) => ty));
  for (let ty = 0; ty < 16; ty += 1) assert.ok(wall.has(ty), `row ${ty}`);
});
