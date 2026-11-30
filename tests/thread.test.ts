import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Run } from '../src/core/run.ts';
import { cutsThread, Echo, leash, nearestAnchor } from '../src/systems/thread.ts';
import { parseLevel, standable } from '../src/content/level.ts';
import { ASTRAL } from '../src/config.ts';
import { CHARACTERS } from '../src/content/characters.ts';
import { Vitals } from '../src/systems/vitals.ts';
import { CHAPTERS, levels } from '../src/content/chapters.ts';
import { rulesFor } from '../src/content/rules.ts';
import { emblemFor } from '../src/content/emblems.ts';
import { covered, passes, SAFE_RADIUS } from '../src/systems/safety.ts';
import { solve } from './solver.ts';

const tower = CHAPTERS[2].levels;
const rules = rulesFor(2);

test('inside its length the thread does not pull', () => {
  assert.deepEqual(leash({ x: 0, y: 0 }, { x: 60, y: 80 }, 100), { x: 60, y: 80, taut: false });
});

test('past its length the astral stays on the circle', () => {
  assert.deepEqual(leash({ x: 0, y: 0 }, { x: 120, y: 160 }, 100), { x: 60, y: 80, taut: true });
});

test('only an anchor close enough takes the body', () => {
  const anchors = [{ x: 0, y: 0 }, { x: 200, y: 0 }];
  assert.deepEqual(nearestAnchor(anchors, { x: 190, y: 10 }, 40), { x: 200, y: 0 });
  assert.equal(nearestAnchor(anchors, { x: 100, y: 0 }, 40), null);
});

test('a cutter cuts the thread between the ends, not beyond them', () => {
  const a = { x: 0, y: 0 };
  const b = { x: 100, y: 0 };
  assert.equal(cutsThread(a, b, { x: 50, y: 8 }, 10), true);
  assert.equal(cutsThread(a, b, { x: 50, y: 30 }, 10), false);
  assert.equal(cutsThread(a, b, { x: 140, y: 0 }, 10), false);
  assert.equal(cutsThread(a, a, { x: 3, y: 0 }, 10), true);
});

test('every room of the thread can be finished', () => {
  for (const level of tower) assert.ok(solve(level, { thread: rules.thread }).door, level.id);
});

test('no room of the thread can be finished without leaving the body', () => {
  for (const level of tower) assert.ok(!solve(level, { thread: 0 }).door, level.id);
});

test('wherever the body can stand, the door is still reachable: no dead ends', () => {
  for (const level of tower) {
    const { stood } = solve(level, { thread: rules.thread });
    const parsed = parseLevel(level);
    for (const place of stood) {
      const [x, y] = place.split(',').map(Number);
      const map = level.map.map((row) => row.replace('P', '.'));
      if (map[y][x] !== '.') continue;
      map[y] = `${map[y].slice(0, x)}P${map[y].slice(x + 1)}`;
      assert.ok(solve({ ...level, map }, { thread: rules.thread }).door, `${level.id} from ${place}`);
    }
    assert.ok(parsed.door);
  }
});

test('every gate matters and every plate opens one', () => {
  for (const level of tower) {
    const gates = level.objects.flatMap((o) => (o.type === 'gate' ? [o.id] : []));
    const plates = level.objects.flatMap((o) => (o.type === 'plate' ? [o.gate] : []));
    assert.deepEqual([...gates].sort(), [...plates].sort(), level.id);
    if (gates.length > 0) assert.ok(!solve(level, { thread: rules.thread, shut: true }).door, level.id);
  }
});

test('a checkpoint from the old maps never leaves the player over a pit', () => {
  // Altars of 0.6 in 3-1 and 3-2: today there is no floor there.
  assert.equal(standable(parseLevel(tower[0]), 22 * 32 + 16, 512), false);
  assert.equal(standable(parseLevel(tower[1]), 11 * 32 + 16, 512), false);
  for (const level of levels()) {
    const parsed = parseLevel(level);
    for (const { tx, ty } of parsed.spawns.filter((s) => s.kind === 'altar' || s.kind === 'lantern')) {
      assert.ok(standable(parsed, tx * 32 + 16, (ty + 1) * 32), `${level.id} ${tx}`);
    }
  }
});

test('every shard of the thread rooms is within reach', () => {
  for (const level of tower) {
    const { seen } = solve(level, { thread: rules.thread });
    for (const shard of parseLevel(level).spawns.filter((spawn) => spawn.kind === 'shard')) {
      assert.ok(seen.has(`${shard.tx},${shard.ty}`), shard.id);
    }
  }
});

test('lanterns and plates stand on something', () => {
  for (const level of tower) {
    const spots = [
      ...parseLevel(level).spawns.filter((spawn) => spawn.kind === 'lantern'),
      ...level.objects.flatMap((o) => (o.type === 'plate' ? [o] : [])),
    ];
    for (const { tx, ty } of spots) assert.match(level.map[ty + 1][tx], /[#=]/, `${level.id} ${tx},${ty}`);
  }
});

test('the longest flight costs less than the bar, with every body', () => {
  for (const level of tower) {
    const { longest } = solve(level, { thread: rules.thread });
    for (const { stats, id } of CHARACTERS) {
      const tilesPerSecond = (235 * stats.speed * ASTRAL.speedBoost) / ASTRAL.worldTimeScale / 32;
      const cost = (longest / tilesPerSecond) * ASTRAL.drain * stats.drain + 4;
      assert.ok(cost <= stats.maxEnergy * rules.bar, `${level.id} ${id}: ${cost.toFixed(0)}`);
    }
  }
});

test('in the tower waiting fills the whole bar: nobody is left stranded', () => {
  for (const { stats } of CHARACTERS) {
    const vitals = new Vitals(stats, 3, 0);
    vitals.setCapacity(stats.maxEnergy * rules.bar);
    vitals.reserve = rules.reserve;
    vitals.pace = rules.pace;
    for (let i = 0; i < 60; i += 1) vitals.update(1, false);
    assert.equal(vitals.energy, vitals.maxEnergy);
  }
});

test('the echo is born late and repeats where the astral was', () => {
  const echo = new Echo(1);
  assert.equal(echo.push(0, { x: 1, y: 1 }), null);
  assert.equal(echo.push(0.5, { x: 2, y: 2 }), null);
  assert.deepEqual(echo.push(1, { x: 3, y: 3 }), { x: 1, y: 1 });
  echo.clear();
  assert.equal(echo.push(2, { x: 4, y: 4 }), null);
});

test('every room has an emblem of its own on the map', () => {
  const emblems = levels().map((level) => emblemFor(level.id));
  assert.ok(emblems.every((emblem) => emblem !== null));
  assert.equal(new Set(emblems).size, emblems.length);
});

test('the range of the astral shortens as you climb, and reaches across every slab', () => {
  const ranges = [0, 1, 2].map((index) => rulesFor(index).thread);
  assert.ok(ranges[0] > ranges[1] && ranges[1] > ranges[2]);
  for (const level of levels()) {
    const range = rulesFor(Number(level.id[0]) - 1).thread;
    for (const row of level.map) {
      for (const slab of row.match(/~[~.]*~/g) ?? []) assert.ok(slab.length + 4 <= range, level.id);
    }
  }
});

test('each voice lengthens the bar once, and a saved run remembers it', () => {
  const run = new Run('iris');
  run.seen.add('ally:3-1:Lumen');
  run.seen.add('ally:3-1:Lumen');
  run.seen.add('sign:3-1:6');
  assert.equal(run.voices, 1);
  assert.equal(new Run('iris', run.toSave()).voices, 1);
});

test('lamps save once and without a flash', () => {
  const scene = readFileSync(new URL('../src/scenes/GameScene.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(scene, /main\.flash/);
  assert.match(scene, /lightLamp\(lamp: Lamp\): void \{\n\s+if \(this\.run\.lit\.has\(lamp\.id\)\) return;/);
});

test('the light of a lamp covers a small place around it', () => {
  const lamp = { x: 100, y: 512 };
  assert.ok(covered([lamp], { x: 100 + SAFE_RADIUS, y: 512 }));
  assert.ok(!covered([lamp], { x: 101 + SAFE_RADIUS, y: 512 }));
  assert.ok(!covered([], lamp));
  for (const { thread } of [0, 1, 2].map((index) => rulesFor(index))) assert.ok(SAFE_RADIUS * 3 < thread * 32);
});

test('no room has life potions: an altar in every room heals instead', () => {
  for (const level of levels()) {
    assert.ok(!level.map.join('').includes('+'), level.id);
    assert.equal(parseLevel(level).spawns.filter((spawn) => spawn.kind === 'altar').length, 1, level.id);
  }
});

test('a lamp is lit by whoever goes by, on foot or in a jump, and not from below', () => {
  const lamp = { x: 400, y: 512 };
  assert.ok(passes(lamp, { x: 420, y: 512 }));
  assert.ok(passes(lamp, { x: 400, y: 512 - 115 }), 'over it, at the top of a jump');
  assert.ok(!passes(lamp, { x: 440, y: 512 }));
  assert.ok(!passes(lamp, { x: 400, y: 600 }));
});
