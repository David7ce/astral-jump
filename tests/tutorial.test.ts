import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/content/chapters.ts';
import { CHARACTERS } from '../src/content/characters.ts';
import { TUTORIAL } from '../src/content/tutorial.ts';
import { parseLevel } from '../src/content/level.ts';
import { Run } from '../src/core/run.ts';
import { moveInRows } from '../src/core/menu.ts';
import { LESSONS, lessonAt } from '../src/systems/tutorial.ts';

test('the lessons have ground under the spawn, the door and every altar', () => {
  const level = parseLevel(TUTORIAL);
  assert.equal(level.height, 20);
  const solid = new Set(level.tiles.filter((tile) => tile.kind === 'ground').map((tile) => `${tile.tx},${tile.ty}`));
  const altars = level.spawns.filter((spawn) => spawn.kind === 'altar');
  for (const at of [level.player, level.door, ...altars]) assert.ok(solid.has(`${at.tx},${at.ty + 1}`));
  assert.equal(altars.length, 3);
});

test('the lessons are outside the tower: no chapter, no save, no shard', () => {
  const run = Run.lessons('nao', null);
  assert.equal(run.level.id, 'T');
  assert.equal(run.persists, false);
  assert.ok(!CHAPTERS.some((chapter) => chapter.levels.some((level) => level.id === 'T')));
  assert.ok(!parseLevel(TUTORIAL).spawns.some((spawn) => spawn.kind === 'shard'));
});

test('a lesson ends when the body arrives, not the astral', () => {
  const cross = LESSONS.findIndex(({ id }) => id === 'cross');
  assert.equal(lessonAt(cross, 25, true), cross);
  assert.equal(lessonAt(cross, 25, false), cross + 1);
  assert.equal(lessonAt(cross, 2, false), cross, 'walking back unlearns nothing');
  assert.equal(lessonAt(0, 29, false), LESSONS.findIndex(({ id }) => id === 'fly'), 'a respawn catches up');
  assert.equal(lessonAt(LESSONS.length - 1, 999, false), LESSONS.length - 1);
});

test('up and down change row on the map and keep the column', () => {
  const rows = [4, 4, 5, 1];
  assert.equal(moveInRows(rows, 1, 0, 1), 5);
  assert.equal(moveInRows(rows, 5, 0, -1), 1);
  assert.equal(moveInRows(rows, 12, 0, 1), 13, 'a shorter row takes the last room');
  assert.equal(moveInRows(rows, 0, 0, -1), 13, 'it wraps');
  assert.equal(moveInRows(rows, 3, 1, 0), 0, 'sideways stays in the row');
});

test('a saved run goes on with another body and keeps everything else', () => {
  const run = new Run('iris');
  run.chapterIndex = 1;
  run.levelIndex = 2;
  run.timeMs = 1234;
  run.shards.add('1-1:15,10');
  run.checkpoint = { chapterIndex: 1, levelIndex: 2, x: 10, y: 20 };
  for (const { id } of CHARACTERS) {
    const next = new Run(id, run.toSave());
    assert.equal(next.character.id, id);
    assert.equal(next.level.id, run.level.id);
    // The bar is each body's own, and full in every room.
    assert.deepEqual({ ...next.toSave(0), energy: 0 }, { ...run.toSave(0), character: id, energy: 0 });
  }
});
