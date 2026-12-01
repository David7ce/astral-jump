import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levels } from '../src/content/chapters.ts';
import { parseLevel } from '../src/content/level.ts';
import { LIGHTS_PER_ROOM, lightSpots } from '../src/systems/lights.ts';

test('every room hides some lights, in free air and never too many', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    const solid = new Set(parsed.tiles.map(({ tx, ty }) => `${tx},${ty}`));
    const spots = lightSpots(parsed);
    assert.ok(spots.length >= 2 && spots.length <= LIGHTS_PER_ROOM, `${level.id}: ${spots.length}`);
    for (const { tx, ty } of spots) assert.ok(!solid.has(`${tx},${ty}`), `${level.id} ${tx},${ty}`);
  }
});

test('the lights of a room are always in the same places', () => {
  const [first] = levels();
  assert.deepEqual(lightSpots(parseLevel(first)), lightSpots(parseLevel(first)));
});
