import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstVisible, listKey, summarise } from '../src/core/players.ts';

const save = { character: 'vero', chapterIndex: 1, shards: ['s2', 's3'] };

test('a player with nothing has an empty card', () => {
  assert.deepEqual(summarise({}, null, null), {
    bestMs: 0, bestRooms: undefined, attic: false, chapter: 0, hasSave: false, character: null, shards: 0, rooms: 0,
  });
});

test('the card shows the body of the saved run before the one of the record', () => {
  assert.equal(summarise({}, save, 'nao').character, 'vero');
  assert.equal(summarise({}, null, 'nao').character, 'nao');
});

test('shards from the map and from the saved run count once', () => {
  assert.equal(summarise({ collectedShards: ['s1', 's2'] }, save, null).shards, 3);
});

test('rooms counts those of the tower and leaves the attic out', () => {
  assert.equal(summarise({ completedLevels: ['1-1', '1-2', '4-1', 'ghost'] }, null, null).rooms, 2);
});

test('the window follows the selection without leaving a gap', () => {
  assert.equal(firstVisible(0, 6, 4), 0);
  assert.equal(firstVisible(5, 6, 4), 2);
  assert.equal(firstVisible(1, 2, 4), 0);
});

test('holding X never answers its own question', () => {
  assert.equal(listKey({ key: 'x', repeat: false }), 'delete');
  assert.equal(listKey({ key: 'x', repeat: true }), null);
  assert.equal(listKey({ key: 'Delete', repeat: true }), null);
});

test('holding Enter does not enter the game, but held arrows do move', () => {
  assert.equal(listKey({ key: 'Enter', repeat: true }), null);
  assert.equal(listKey({ key: 'ArrowRight', repeat: true }), 'next');
});

test('letters other than the shortcuts do nothing on the list', () => {
  assert.equal(listKey({ key: 'n', repeat: false }), 'new');
  assert.equal(listKey({ key: 'q', repeat: false }), null);
});

test('browser shortcuts with a modifier are left alone', () => {
  assert.equal(listKey({ key: 'x', repeat: false, ctrlKey: true }), null);
});
