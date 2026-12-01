import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS } from '../src/content/chapters.ts';
import { parseLevel } from '../src/content/level.ts';
import { stairAt } from '../src/systems/stairs.ts';
import type { StairsSpec } from '../src/types.ts';

const level = CHAPTERS[2].levels.at(-1)!;
const stairs = level.objects.find((object): object is StairsSpec => object.type === 'stairs')!;
const parsed = parseLevel(level);
const top = (tx: number) => Math.min(...parsed.tiles.filter((tile) => tile.kind === 'ground' && tile.tx === tx).map(({ ty }) => ty)) * 32;

test('the stairs go from the floor of the room to the floor of the bell', () => {
  assert.equal(stairAt(stairs, stairs.from * 32), 512);
  assert.equal(stairAt(stairs, stairs.to * 32), (parsed.door.ty + 1) * 32);
  assert.equal(stairAt(stairs, stairs.from * 32 - 1), null);
});

test('no stone sticks out of them: a shoulder never finds a riser', () => {
  for (let x = stairs.from * 32; x < (stairs.to + 1) * 32; x += 2) {
    const line = stairAt(stairs, x)!;
    for (const side of [-10, 10]) assert.ok(line <= top(Math.floor((x + side) / 32)) + 0.01, `${x} ${side}`);
  }
});

test('there is room between the lantern, Lumen, the stairs and the bell', () => {
  const lantern = Math.max(...parsed.spawns.filter(({ kind }) => kind === 'lantern').map(({ tx }) => tx));
  const lumen = parsed.spawns.find(({ kind }) => kind === 'ally')!;
  assert.ok(lumen.tx - lantern >= 4 && stairs.from - lumen.tx >= 6 && parsed.door.tx - stairs.to >= 10);
});

test('by the last lantern Lumen is already heard', () => {
  const ally = level.objects.find((object) => object.type === 'ally')!;
  assert.ok(ally.type === 'ally' && (ally.reach ?? 0) >= 4 * 32);
});
