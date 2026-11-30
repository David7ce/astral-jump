import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addRun, board, forgetPlayer, TIMES_KEY, type RunRecord } from '../src/core/leaderboard.ts';
import { memoryStore } from '../src/core/profiles.ts';

const run = (playerId: string, timeMs: number, character = 'iris', shards = 0): RunRecord => ({
  playerId, character, timeMs, shards,
});
const ana = { id: 'a', name: 'Ana', bestMs: 0 };
const beto = { id: 'b', name: 'Beto', bestMs: 0 };

test('the fastest run comes first and carries the player name', () => {
  const store = memoryStore();
  addRun(store, run('a', 9000));
  addRun(store, run('b', 5000, 'vero', 9));
  assert.deepEqual(board(store, [ana, beto]), [
    { playerId: 'b', name: 'Beto', character: 'vero', timeMs: 5000, shards: 9, rooms: 9 },
    { playerId: 'a', name: 'Ana', character: 'iris', timeMs: 9000, shards: 0, rooms: 9 },
  ]);
});

test('a slower run does not replace a better one', () => {
  const store = memoryStore();
  addRun(store, run('a', 5000));
  addRun(store, run('a', 9000));
  assert.deepEqual(board(store, [ana]).map((row) => row.timeMs), [5000]);
});

test('a faster run replaces the old one', () => {
  const store = memoryStore();
  addRun(store, run('a', 9000));
  addRun(store, run('a', 5000));
  assert.deepEqual(board(store, [ana]).map((row) => row.timeMs), [5000]);
});

test('each body keeps its own row', () => {
  const store = memoryStore();
  addRun(store, run('a', 5000, 'iris'));
  addRun(store, run('a', 6000, 'nao'));
  assert.deepEqual(board(store, [ana]).map((row) => row.character), ['iris', 'nao']);
});

test('a record from before the board shows without body or shards', () => {
  assert.deepEqual(board(memoryStore(), [{ ...ana, bestMs: 7000 }]), [
    { playerId: 'a', name: 'Ana', character: null, timeMs: 7000, shards: null, rooms: 9 },
  ]);
});

test('an old record disappears once a logged run matches or beats it', () => {
  const store = memoryStore();
  addRun(store, run('a', 7000));
  assert.equal(board(store, [{ ...ana, bestMs: 7000 }]).length, 1);
});

test('runs with no time are ignored', () => {
  const store = memoryStore();
  addRun(store, run('a', 0));
  assert.deepEqual(board(store, [ana]), []);
});

test('forgetting a player removes only its runs', () => {
  const store = memoryStore();
  addRun(store, run('a', 5000));
  addRun(store, run('b', 6000));
  forgetPlayer(store, 'a');
  assert.deepEqual(board(store, [ana, beto]).map((row) => row.playerId), ['b']);
});

test('damaged storage reads as an empty board', () => {
  for (const raw of ['{', 'null', '{"version":1,"runs":7}', '{"version":1,"runs":[null,{"playerId":3}]}']) {
    const store = memoryStore();
    store.setItem(TIMES_KEY, raw);
    assert.deepEqual(board(store, [ana]), []);
  }
});
