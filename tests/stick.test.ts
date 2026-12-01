import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knobAt, stickDirections } from '../src/ui/stick.ts';
import { unturn } from '../src/ui/turn.ts';

test('the stick has eight directions and a still centre', () => {
  assert.deepEqual(stickDirections(2, 2, 10), []);
  assert.deepEqual(stickDirections(40, 0, 10), ['right']);
  assert.deepEqual(stickDirections(-40, -10, 10), ['left']);
  assert.deepEqual(stickDirections(0, 40, 10), ['down']);
  assert.deepEqual(stickDirections(0, -40, 10), ['up']);
  assert.deepEqual(stickDirections(40, -40, 10), ['right', 'up']);
  assert.deepEqual(stickDirections(-40, 40, 10), ['left', 'down']);
});

test('a thumb that slides sideways with a tremor neither jumps nor crouches', () => {
  for (const y of [-20, -10, 10, 20]) assert.deepEqual(stickDirections(40, y, 10), ['right']);
});

test('on a turned page the top right corner is the top left of the game', () => {
  assert.deepEqual(unturn(390, 0, 390), { x: 0, y: 0 });
  assert.deepEqual(unturn(0, 844, 390), { x: 844, y: 390 });
});

test('the knob never leaves the rim', () => {
  assert.deepEqual(knobAt(10, 0, 40), { x: 10, y: 0 });
  assert.deepEqual(knobAt(0, -200, 40), { x: 0, y: -40 });
});
