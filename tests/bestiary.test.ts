import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ASTRAL, PHYSICS, TILE } from '../src/config.ts';
import { CHAPTERS, levels } from '../src/content/chapters.ts';
import { CHARACTERS } from '../src/content/characters.ts';
import { MAX_BAR, rulesFor } from '../src/content/rules.ts';
import { voiceFor } from '../src/content/voices.ts';
import { parseLevel } from '../src/content/level.ts';
import { Run } from '../src/core/run.ts';
import { titleMenu } from '../src/core/menu.ts';
import { charge, FOE, isFoe, midnightKind, PLANES, seek, stretch, type FoeKind, trip } from '../src/systems/bestiary.ts';

const foesOf = (chapter: number) =>
  new Set(CHAPTERS[chapter].levels.flatMap((level) => parseLevel(level).spawns.map((s) => s.kind).filter(isFoe)));
const ground = (kind: string) => isFoe(kind) && PLANES[kind].includes('material');

test('every chapter of the tower has enemies in both planes', () => {
  for (const index of [0, 1, 2]) {
    const planes = new Set([...foesOf(index)].flatMap((kind) => PLANES[kind as FoeKind]));
    assert.deepEqual([...planes].sort(), ['astral', 'material'], `chapter ${index + 1}`);
  }
});

test('the bestiary grows: each chapter brings enemies the one before did not have', () => {
  assert.deepEqual([...foesOf(0)].sort(), ['walker', 'wisp']);
  for (const kind of ['charger', 'stalker']) assert.ok(foesOf(1).has(kind as FoeKind), kind);
  for (const kind of ['seeker', 'turncoat']) {
    assert.ok(!foesOf(1).has(kind as FoeKind), kind);
    assert.ok(foesOf(2).has(kind as FoeKind), kind);
  }
});

test('the rules get harder and the bar longer chapter by chapter', () => {
  const [one, two, three] = [0, 1, 2].map((i) => rulesFor(i));
  assert.ok(one.bar < two.bar && two.bar < three.bar && three.bar <= MAX_BAR);
  assert.deepEqual([one, two, three].map((r) => r.bodyVulnerable), [false, true, true]);
  assert.deepEqual([one, two, three].map((r) => r.anchored), [false, false, true]);
  assert.equal(new Set([one, two, three].map((r) => r.stone)).size, 3);
});

test('only the rooms of the thread use lanterns, plates and cutters', () => {
  CHAPTERS.forEach((chapter, index) => {
    for (const level of chapter.levels) {
      const parts = level.objects.filter((o) => ['cutter', 'plate', 'gate', 'echo'].includes(o.type)).length;
      const lanterns = parseLevel(level).spawns.filter((s) => s.kind === 'lantern').length;
      assert.equal(lanterns > 0, rulesFor(index).anchored, level.id);
      if (!rulesFor(index).anchored) assert.equal(parts, 0, level.id);
    }
  });
});

test('the last room asks for everything at once', () => {
  const last = CHAPTERS[2].levels.at(-1)!;
  const kinds = new Set<string>([...last.objects.map((o) => o.type), ...parseLevel(last).spawns.map((s) => s.kind), ...parseLevel(last).tiles.map((t) => t.kind)]);
  for (const part of ['cutter', 'plate', 'gate', 'echo', 'stalker', 'charger', 'turncoat', 'seeker', 'wisp', 'wall', 'veil', 'platform']) {
    assert.ok(kinds.has(part), part);
  }
});

test('every enemy on foot has room to walk and keeps off what the player needs', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    for (const spawn of parsed.spawns.filter((s) => ground(s.kind))) {
      assert.match(level.map[spawn.ty + 1][spawn.tx], /[#=]/, spawn.id);
      const { from, to } = stretch(parsed, spawn.tx, spawn.ty);
      assert.ok(to - from >= 1, `${spawn.id} walks ${from}-${to}`);
      for (const haven of parsed.spawns.filter((s) => s.kind === 'lantern' && s.ty === spawn.ty)) {
        assert.ok(haven.tx < from || haven.tx > to, `${spawn.id} and lantern ${haven.tx}`);
        assert.ok(Math.abs(haven.tx - spawn.tx) > 1, `${spawn.id} is born on a lantern`);
      }
      for (let x = from; x <= to; x += 1) {
        assert.ok(!['W', '#', '^'].includes(level.map[spawn.ty][x]), `${spawn.id} inside ${x}`);
      }
    }
  }
});

test('what flies after you is slower than you, with every body', () => {
  for (const { stats, id } of CHARACTERS) {
    const own = (PHYSICS.runSpeed * stats.speed * ASTRAL.speedBoost) / ASTRAL.worldTimeScale;
    assert.ok(FOE.seeker.speed < own * 0.75, id);
    assert.ok(FOE.turncoat.fly < own * 0.75, id);
    assert.ok(FOE.charger.run <= PHYSICS.runSpeed, 'the charger never outruns a body for long');
  }
});

test('a seeker chases near its home and goes back when you leave', () => {
  const home = { x: 0, y: 0 };
  assert.deepEqual(seek(home, home, { x: 100, y: 0 }, 1, 60, 90), { x: 60, y: 0 });
  assert.deepEqual(seek({ x: 100, y: 0 }, home, null, 1, 60, 90), { x: 10, y: 0 });
  const beyond = { x: FOE.seeker.sight + 1, y: 0 };
  assert.deepEqual(seek({ x: 50, y: 0 }, home, beyond, 0.1, 60, 90), { x: 41, y: 0 });
  assert.deepEqual(seek(home, home, home, 1, 60, 90), home);
});

test('a charger warns before it runs, and rests after', () => {
  let state = charge({ mode: 'patrol', left: 0, dir: 1 }, 100, 40, 0.1);
  assert.deepEqual([state.mode, state.dir], ['warn', -1]);
  state = charge(state, 100, 400, FOE.charger.warn);
  assert.deepEqual([state.mode, state.dir], ['run', -1], 'it does not turn halfway');
  state = charge(state, 60, 400, FOE.charger.dash);
  assert.equal(state.mode, 'rest');
  state = charge(state, 60, null, FOE.charger.rest);
  assert.equal(state.mode, 'patrol');
  assert.equal(charge(state, 60, null, 1).mode, 'patrol', 'with nobody in sight it only walks');
  assert.equal(charge(state, 0, 7 * TILE, 1).mode, 'patrol');
});

test('a charger jumped over trips, sits twice as long as it rests, and gets up', () => {
  const patrol = { mode: 'patrol', left: 0, dir: 1 } as const;
  assert.deepEqual(trip(patrol), patrol, 'only a run can be tripped');
  let state = trip({ mode: 'run', left: 0.5, dir: 1 });
  assert.equal(state.mode, 'trip');
  state = charge(state, 0, 40, FOE.charger.trip);
  assert.deepEqual([state.mode, state.left], ['sit', FOE.charger.rest * 2]);
  state = charge(state, 0, 40, FOE.charger.rest);
  assert.equal(state.mode, 'sit');
  assert.equal(charge(state, 0, null, FOE.charger.rest).mode, 'patrol');
});

test('midnight makes every enemy chase and gives one heart', () => {
  assert.equal(midnightKind('walker'), 'charger');
  assert.equal(midnightKind('wisp'), 'seeker');
  assert.equal(midnightKind('turncoat'), 'turncoat');
  const run = new Run('iris');
  run.midnight = true;
  assert.equal(run.maxHp, 1);
  assert.ok(run.rules.bodyVulnerable && run.rules.light);
  assert.equal(new Run('iris', run.toSave()).midnight, true);
  assert.equal(new Run('iris', new Run('iris').toSave()).midnight, false);
});

test('midnight keeps its planes: nothing changes side, it only gets worse', () => {
  for (const kind of Object.keys(PLANES) as FoeKind[]) assert.deepEqual(PLANES[midnightKind(kind)], PLANES[kind]);
});

test('midnight is listed but locked until the tower is finished', () => {
  const item = (open?: boolean) => titleMenu({ hasSave: false, attic: false, midnight: open }).find((i) => i.id === 'midnight');
  assert.equal(item()?.enabled, false);
  assert.equal(item(true)?.enabled, true);
});

test('each body has its own voice, in rooms that exist and both languages', () => {
  const ids = ['1-1', '2-1', '3-1', '3-5', '4-1'];
  for (const id of ids) {
    assert.ok(levels().some((level) => level.id === id), id);
    const said = CHARACTERS.map((c) => voiceFor(c.id, id)!);
    assert.equal(new Set(said.map((v) => v.es)).size, 3, id);
    for (const { es, en } of said) assert.ok(es && en && es !== en);
  }
});

test('every texture of the bestiary is drawn', () => {
  const art = readFileSync(new URL('../src/core/art.ts', import.meta.url), 'utf8');
  for (const kind of [...Object.keys(PLANES), 'lantern', 'cutter']) assert.match(art, new RegExp(`\\n  ${kind}: \\{`), kind);
});

test('the wake-up rules: a blow goes back to the body, the pause waits for the focus', () => {
  const scene = readFileSync(new URL('../src/scenes/GameScene.ts', import.meta.url), 'utf8');
  assert.match(scene, /reason === 'hurt'\) return this\.ghostStood \? body : \(this\.safe \?\? body\)/);
  assert.match(scene, /Core\.Events\.BLUR/);
});

test('every sound the game asks for exists', () => {
  const engine = readFileSync(new URL('../src/audio/engine.ts', import.meta.url), 'utf8');
  for (const name of ['lamp', 'charge', 'stalk', 'saw', 'echo', 'bell', 'type']) assert.match(engine, new RegExp(`case '${name}':`), name);
});

test('what ties you to the body has one name', () => {
  const dir = ['chapters', 'tower', 'voices', 'strings'];
  for (const file of dir) {
    const text = readFileSync(new URL(`../src/content/${file}.ts`, import.meta.url), 'utf8');
    const copy = (text.match(/'[^'\n]* [^'\n]*'/g) ?? []).join(' ');
    assert.doesNotMatch(copy, /\bhilo\b|\bthread\b/i, file);
  }
});
