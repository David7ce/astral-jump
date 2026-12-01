import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crossDirections } from '../src/ui/cross.ts';
import { unturn } from '../src/ui/turn.ts';

test('the cross has eight directions and a still centre', () => {
  assert.deepEqual(crossDirections(2, 2, 10), []);
  assert.deepEqual(crossDirections(40, 0, 10), ['right']);
  assert.deepEqual(crossDirections(-40, -10, 10), ['left']);
  assert.deepEqual(crossDirections(0, 40, 10), ['down']);
  assert.deepEqual(crossDirections(0, -40, 10), ['up']);
  assert.deepEqual(crossDirections(40, -40, 10), ['right', 'up']);
  assert.deepEqual(crossDirections(-40, 40, 10), ['left', 'down']);
});

test('a thumb that slides sideways with a tremor neither jumps nor crouches', () => {
  for (const y of [-20, -10, 10, 20]) assert.deepEqual(crossDirections(40, y, 10), ['right']);
});

test('on a turned page the top right corner is the top left of the game', () => {
  assert.deepEqual(unturn(390, 0, 390), { x: 0, y: 0 });
  assert.deepEqual(unturn(0, 844, 390), { x: 844, y: 390 });
});
