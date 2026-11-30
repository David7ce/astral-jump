import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAB, LAB_BAR, LAB_LEVEL, LAB_THREAD } from '../src/lab/room.ts';
import { cutsThread, Echo, hunt, leash, nearestAnchor } from '../src/systems/thread.ts';
import { parseLevel } from '../src/content/level.ts';
import { ASTRAL } from '../src/config.ts';
import { CHARACTERS } from '../src/content/characters.ts';
import { Vitals } from '../src/systems/vitals.ts';
import { levels } from '../src/content/chapters.ts';
import { thumbnail } from '../src/content/thumbnail.ts';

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

test('the lab room parses and is not part of the game', () => {
  const parsed = parseLevel(LAB_LEVEL);
  assert.equal(parsed.height, 20);
  assert.ok(!levels().some((level) => level.id === LAB_LEVEL.id));
});

test('every anchor of the lab stands on something', () => {
  for (const { tx, ty } of LAB.anchors) {
    assert.match(LAB_LEVEL.map[ty + 1][tx], /[#=]/, `${tx},${ty}`);
    assert.equal(LAB_LEVEL.map[ty][tx], '.');
  }
});

test('from each stretch the next anchor is within reach of the thread', () => {
  for (const [from, to] of LAB.route) {
    const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
    assert.ok(far <= LAB_THREAD - 0.5, `${from} -> ${to} is ${far.toFixed(1)}`);
  }
});

test('no thread reaches two anchors ahead: each one has to be earned', () => {
  for (let i = 2; i < LAB.anchors.length; i += 1) {
    const a = LAB.anchors[i - 2];
    const b = LAB.anchors[i];
    assert.ok(Math.hypot(b.tx - a.tx, b.ty - a.ty) > LAB_THREAD, `${i}`);
  }
});

test('each plate opens a gate that exists', () => {
  for (const plate of LAB.plates) assert.ok(LAB.gates.some((gate) => gate.id === plate.gate));
});

test('a room thumbnail covers the whole room and marks its door', () => {
  for (const level of levels()) {
    const cells = thumbnail(parseLevel(level), 120, 36);
    assert.ok(cells.length > 10, level.id);
    for (const c of cells) {
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= 120.01 && c.y + c.h <= 36.01, level.id);
    }
    assert.equal(cells.filter((c) => c.kind === 'door').length, 1, level.id);
  }
});

test('the bar starts short and grows with the voices and the pills', () => {
  const vitals = new Vitals(CHARACTERS[0].stats, 3, 120);
  vitals.setCapacity(LAB_BAR.start);
  assert.equal(vitals.maxEnergy, LAB_BAR.start);
  assert.equal(vitals.energy, LAB_BAR.start, 'nothing left over the new edge');
  vitals.energy = 10;
  vitals.grow(15);
  assert.equal(vitals.maxEnergy, LAB_BAR.start + 15);
  assert.equal(vitals.energy, 25, 'what it grows comes full');
});

test('the short bar is enough for every stretch, with room to hesitate', () => {
  const tilesPerSecond = (235 * ASTRAL.speedBoost) / ASTRAL.worldTimeScale / 32;
  for (const [from, to] of LAB.route) {
    const tiles = Math.hypot(to[0] - from[0], to[1] - from[1]);
    assert.ok((tiles / tilesPerSecond) * ASTRAL.drain * 1.4 + 4 <= LAB_BAR.start, `${from} -> ${to}`);
  }
});

test('in the lab waiting fills the whole bar, and faster', () => {
  const vitals = new Vitals(CHARACTERS[0].stats, 3, 0);
  vitals.setCapacity(LAB_BAR.start);
  vitals.reserve = 1;
  vitals.pace = LAB_BAR.pace;
  for (let i = 0; i < 12; i += 1) vitals.update(1, false);
  assert.equal(vitals.energy, LAB_BAR.start);
});

test('a hunter walks to the body and never leaves its stretch', () => {
  assert.equal(hunt(100, 200, 50, 1, 0, 300), 150);
  assert.equal(hunt(100, 110, 50, 1, 0, 300), 110);
  assert.equal(hunt(100, 900, 500, 1, 0, 300), 300);
});

test('the echo is born late and repeats where the astral was', () => {
  const echo = new Echo(1);
  assert.equal(echo.push(0, { x: 1, y: 1 }), null);
  assert.equal(echo.push(0.5, { x: 2, y: 2 }), null);
  assert.deepEqual(echo.push(1, { x: 3, y: 3 }), { x: 1, y: 1 });
  echo.clear();
  assert.equal(echo.push(2, { x: 4, y: 4 }), null);
});

test('the hunter by a lantern cannot reach who has just arrived', () => {
  for (const hunter of LAB.hunters) {
    for (const anchor of LAB.anchors) {
      assert.ok(anchor.tx < hunter.from - 1 || anchor.tx > hunter.to + 1, `${hunter.tx} and ${anchor.tx}`);
    }
  }
});

test('the three voices stand on their marks', () => {
  for (const ally of LAB_LEVEL.objects) {
    assert.equal(ally.type, 'ally');
    assert.equal(LAB_LEVEL.map[ally.ty][ally.tx], 'n');
  }
});
