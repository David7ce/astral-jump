import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, levels } from '../src/content/chapters.ts';
import { parseLevel } from '../src/content/level.ts';
import { stretch } from '../src/systems/bestiary.ts';
import { followSpot, lastWall } from '../src/systems/climb.ts';

const tower = CHAPTERS[2].levels;
const last = parseLevel(tower[tower.length - 1]);

test('there is one stalker and never two: one a room, from 2-3 up', () => {
  const rooms = levels().filter((level) => parseLevel(level).spawns.some(({ kind }) => kind === 'stalker'));
  assert.deepEqual(rooms.map(({ id }) => id), ['2-3', '2-4', '3-2', '3-3', '3-4', '3-5']);
  for (const level of rooms) assert.equal(parseLevel(level).spawns.filter(({ kind }) => kind === 'stalker').length, 1, level.id);
});

test('it climbs one lantern behind, and never below where it was met', () => {
  const lamp = (x: number) => ({ x, y: 512 });
  assert.equal(followSpot([], 600), null);
  assert.equal(followSpot([lamp(400), lamp(900)], 600), null);
  assert.ok(followSpot([lamp(1300), lamp(400), lamp(900)], 600)!.x < 900);
  assert.ok(followSpot([lamp(1300), lamp(400), lamp(900)], 600)!.x > 600);
});

test('the wall the bell opens is the last one, and the stalker is on this side of it', () => {
  const wall = lastWall(last);
  assert.deepEqual(wall, [90, 89]);
  assert.ok(wall.every((tx) => tx < last.door.tx));
  for (let tx = Math.min(...wall) - 3; tx < last.width; tx += 1) {
    assert.ok(last.tiles.some((tile) => tile.kind === 'ground' && tile.tx === tx && tile.ty === 16), `floor ${tx}`);
  }
});

test('in 3-2 it can come up to the lantern, and only the stalker can', () => {
  const room = parseLevel(tower[1]);
  const spawn = room.spawns.find(({ kind }) => kind === 'stalker')!;
  const lamp = room.spawns.find(({ kind, tx }) => kind === 'lantern' && tx < spawn.tx)!;
  assert.equal(stretch(room, spawn.tx, spawn.ty, 7, true).from, lamp.tx + 1);
  assert.equal(stretch(room, spawn.tx, spawn.ty).from, lamp.tx + 2);
});
