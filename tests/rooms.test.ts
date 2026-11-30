import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CHAPTERS, ENDING, levels, shardIds } from '../src/content/chapters.ts';
import { ASTRAL_SOLID, MATERIAL_SOLID, parseLevel } from '../src/content/level.ts';
import { decorColumns } from '../src/content/decor.ts';
import { addRun, board } from '../src/core/leaderboard.ts';
import { memoryStore } from '../src/core/profiles.ts';
import { missingShards, mapProgress } from '../src/core/progress.ts';
import { Run } from '../src/core/run.ts';
import { stretch } from '../src/systems/bestiary.ts';
import { nextVolume } from '../src/core/volume.ts';

const room = (id: string) => levels().find((level) => level.id === id)!;

test('a veil stops the astral and lets the body through', () => {
  assert.ok(ASTRAL_SOLID.has('veil'));
  assert.ok(!MATERIAL_SOLID.has('veil'));
});

test('every veil reaches the ceiling, so nobody flies over it', () => {
  for (const level of levels()) {
    const veils = parseLevel(level).tiles.filter((tile) => tile.kind === 'veil');
    for (const x of new Set(veils.map((tile) => tile.tx))) {
      const rows = veils.filter((tile) => tile.tx === x).map((tile) => tile.ty).sort((a, b) => a - b);
      rows.forEach((row, index) => assert.equal(row, index, `${level.id} veil ${x} has a gap`));
      // It ends on ground, or hangs over a pit down to the bottom.
      const below = rows.length < 20 ? level.map[rows.length][x] : '#';
      assert.equal(below, '#', `${level.id} veil ${x} leaves a way under`);
    }
  }
});

test('the closing rooms of the tower all force a return to the body', () => {
  for (const id of ['1-3', '1-4', '2-3', '2-4', '3-3', '3-4', '3-5']) {
    assert.ok(parseLevel(room(id)).tiles.some((tile) => tile.kind === 'veil'), id);
  }
});

test('the old shards keep their ids, so collected ones stay collected', () => {
  assert.deepEqual(shardIds(), [
    '1-1:15,10', '1-2:44,12', '2-1:32,11', '2-2:37,6', '2-2:16,10',
    '3-1:48,4', '3-1:10,12', '3-2:45,10', '3-2:12,13',
  ]);
});

test('a player who finished 1-3 before 1-4 existed can open it', () => {
  const unlocked = mapProgress({ mute: false, language: 'en', completedLevels: ['1-3'] }, null).unlocked;
  assert.ok(unlocked.has('1-4'));
  assert.ok(!mapProgress({ mute: false, language: 'en', completedLevels: ['3-4'] }, null).unlocked.has('4-1'));
});

test('the map tells which shards of a room are still there', () => {
  assert.equal(missingShards(room('2-2'), []), 2);
  assert.equal(missingShards(room('2-2'), ['2-2:37,6']), 1);
  assert.equal(missingShards(room('1-3'), []), 0);
});

test('a run from the nine room tower never outranks a twelve room one', () => {
  const store = memoryStore();
  addRun(store, { playerId: 'a', character: 'iris', timeMs: 180000, shards: 9 });
  addRun(store, { playerId: 'a', character: 'iris', timeMs: 400000, shards: 9, rooms: 12 });
  const rows = board(store, [{ id: 'a', name: 'Ana', bestMs: 0 }]);
  assert.deepEqual(rows.map((row) => [row.rooms, row.timeMs]), [[12, 400000], [9, 180000]]);
});

test('a record older than the board counts as nine rooms', () => {
  assert.equal(board(memoryStore(), [{ id: 'a', name: 'Ana', bestMs: 180000 }])[0].rooms, 9);
});

test('a twelve room record is listed once, not again as an old one', () => {
  const store = memoryStore();
  addRun(store, { playerId: 'a', character: 'iris', timeMs: 400000, shards: 9, rooms: 12 });
  assert.equal(board(store, [{ id: 'a', name: 'Ana', bestMs: 400000, bestRooms: 12 }]).length, 1);
});

test('a run saved before the new rooms stays a nine room run', () => {
  const fresh = new Run('iris');
  assert.equal(fresh.rooms, 13);
  const { rooms: _rooms, ...old } = fresh.toSave();
  assert.equal(new Run('iris', old).rooms, 9);
  assert.equal(new Run('iris', fresh.toSave()).rooms, 13);
});

test('decoration never covers a spike, a pickup, an enemy or a door', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    const busy = [
      ...parsed.spawns,
      ...parsed.tiles.filter((tile) => tile.kind !== 'ground'),
      parsed.player,
      parsed.door,
    ].map((entry) => entry.tx);
    for (const x of decorColumns(parsed)) {
      assert.ok(busy.every((tx) => Math.abs(tx - x) >= 2), `${level.id} column ${x}`);
    }
  }
  assert.ok(levels().some((level) => decorColumns(parseLevel(level)).length > 0));
});

test('volume steps down to silence and wraps', () => {
  assert.equal(nextVolume(1), 0.75);
  assert.equal(nextVolume(0.25), 0);
  assert.equal(nextVolume(0), 1);
});

test('the projection is the astral, never a shadow', () => {
  const copy = JSON.stringify([CHAPTERS, ENDING]) +
    readFileSync(new URL('../itch-release/description.html', import.meta.url), 'utf8') +
    readFileSync(new URL('../docs/ITCH.md', import.meta.url), 'utf8');
  // "Shades"/"Las sombras" are enemies: only the projection must not be one.
  assert.doesNotMatch(copy, /\bshadow\b|\b(tu|la) sombra\b/i);
});

test('shades collide with walls, not only with the ground', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    for (const { kind, tx, ty } of parsed.spawns.filter((spawn) => spawn.kind === 'walker')) {
      const { from, to } = stretch(parsed, tx, ty, 14);
      for (let x = from; x <= to; x += 1) assert.notEqual(level.map[ty][x], 'W', `${level.id} ${kind} ${tx}`);
    }
  }
});
