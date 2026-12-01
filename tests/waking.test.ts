import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levels } from '../src/content/chapters.ts';
import { parseLevel } from '../src/content/level.ts';
import { stretch } from '../src/systems/bestiary.ts';

const scene = readFileSync(new URL('../src/scenes/GameScene.ts', import.meta.url), 'utf8');
const thread = readFileSync(new URL('../src/entities/ThreadWorld.ts', import.meta.url), 'utf8');

// What the owner's first whole climb showed.

test('a body left in the air is never given back in the air', () => {
  const body = scene.slice(scene.indexOf('private wakeUpAt('), scene.indexOf('private placeBody('));
  assert.equal(body.match(/this\.ghostStood \? body : \(this\.safe \?\? body\)/g)?.length, 3);
});

test('a lantern takes the body from wherever its light is seen to reach', () => {
  // Let go at 51, 58, 72, 74 and 81 pixels, sure of being there.
  assert.ok(Number(thread.match(/LANTERN_REACH = (\d+)/)![1]) >= 81);
});

test('nobody walks over the plate where the body has to wait', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    for (const spawn of parsed.spawns.filter(({ kind }) => ['walker', 'charger', 'stalker', 'turncoat'].includes(kind))) {
      const { from, to } = stretch(parsed, spawn.tx, spawn.ty, 14, spawn.kind === 'stalker');
      for (const plate of parsed.plates.filter(({ ty }) => ty === spawn.ty)) assert.ok(plate.tx < from || plate.tx > to, `${spawn.id} ${plate.tx}`);
    }
  }
});
