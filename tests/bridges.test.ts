import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levels } from '../src/content/chapters.ts';
import { parseLevel } from '../src/content/level.ts';
import { BRIDGE, Bridges } from '../src/systems/bridges.ts';

const of = (id: string) => {
  const level = parseLevel(levels().find((one) => one.id === id)!);
  return { bridges: new Bridges(level), slabs: level.tiles.filter(({ kind }) => kind === 'astral') };
};

test('a bridge does not hold the body until the astral has stood on it', () => {
  const { bridges, slabs } = of('1-3');
  assert.ok(slabs.every(({ tx, ty }) => !bridges.holds(tx, ty)));
  bridges.tread(slabs[0].tx, slabs[0].ty);
  assert.ok(slabs.every(({ tx, ty }) => bridges.holds(tx, ty)), 'all of it, not only the slab');
});

test('it holds for a while and then lets go', () => {
  const { bridges, slabs } = of('1-3');
  const [{ tx, ty }] = slabs;
  bridges.tread(tx, ty);
  bridges.step(BRIDGE.hold - 0.1);
  assert.ok(bridges.holds(tx, ty));
  bridges.step(0.2);
  assert.ok(!bridges.holds(tx, ty));
});

test('the hole in the bridge of 1-1 does not cut it in two', () => {
  const { bridges, slabs } = of('1-1');
  bridges.tread(slabs[0].tx, slabs[0].ty);
  const last = slabs[slabs.length - 1];
  assert.ok(bridges.holds(last.tx, last.ty));
});

test('there is time to walk every bridge at a run', () => {
  for (const level of levels()) {
    for (const row of level.map) {
      for (const span of row.match(/~[~.]*~/g) ?? []) assert.ok((span.length * 32) / 200 < BRIDGE.hold, `${level.id} ${span.length}`);
    }
  }
});
