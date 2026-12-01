import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levels } from '../src/content/chapters.ts';
import { rulesFor } from '../src/content/rules.ts';
import { parseLevel } from '../src/content/level.ts';
import { LIGHTS_PER_ROOM, lightSpots, LURE, lure } from '../src/systems/lights.ts';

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

test('a false light runs from the astral, away from the body, and only so far', () => {
  const home = { x: 100, y: 0 };
  const body = { x: 0, y: 0 };
  let at = lure(home, home, { x: 60, y: 0 }, body, 0.1);
  assert.ok(at.x > home.x && at.y === 0);
  for (let i = 0; i < 200; i += 1) at = lure(at, home, { x: at.x - 40, y: 0 }, body, 0.1);
  assert.ok(Math.abs(at.x - home.x - LURE.away) < 0.01);
  assert.deepEqual(lure(home, home, { x: 100 - LURE.sight - 1, y: 0 }, body, 0.1), home, 'it waits until it is seen coming');
  for (let i = 0; i < 200; i += 1) at = lure(at, home, null, null, 0.1);
  assert.ok(Math.hypot(at.x - home.x, at.y - home.y) < 0.01, 'alone, it goes home');
});

test('false lights live in 3-4: in free air, off the good ones, within reach of a lantern', () => {
  for (const level of levels()) {
    const lures = level.objects.filter((object) => object.type === 'false-light');
    assert.equal(lures.length > 0, level.id === '3-4', level.id);
    const parsed = parseLevel(level);
    const solid = new Set(parsed.tiles.map(({ tx, ty }) => `${tx},${ty}`));
    const lanterns = parsed.spawns.filter(({ kind }) => kind === 'lantern');
    for (const { tx, ty } of lures) {
      assert.ok(!solid.has(`${tx},${ty}`), `${tx},${ty}`);
      assert.ok(lightSpots(parsed).every((spot) => Math.hypot(spot.tx - tx, spot.ty - ty) >= 3), `${tx},${ty}`);
      assert.ok(lanterns.some((lamp) => Math.hypot(lamp.tx - tx, lamp.ty - ty) <= rulesFor(2).thread), `${tx},${ty}`);
    }
  }
});
