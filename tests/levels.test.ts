import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, levels, totalShards } from '../src/content/chapters.ts';
import { ASTRAL_SOLID, MATERIAL_SOLID, parseLevel } from '../src/content/level.ts';
import { Run } from '../src/core/run.ts';

test('every level parses and is 20 rows tall', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    assert.equal(parsed.height, 20, `${level.id} height`);
    assert.ok(parsed.width >= 40, `${level.id} width ${parsed.width}`);
    assert.ok(parsed.door, `${level.id} has a door`);
    assert.ok(parsed.player, `${level.id} has a spawn`);
  }
});

test('every level has ground under the spawn and under the door', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    const solids = new Set(
      parsed.tiles
        .filter((tile) => tile.kind === 'ground' || tile.kind === 'platform')
        .map((tile) => `${tile.tx},${tile.ty}`)
    );
    assert.ok(
      solids.has(`${parsed.player.tx},${parsed.player.ty + 1}`),
      `${level.id}: spawn at ${parsed.player.tx},${parsed.player.ty} has no floor`
    );
    assert.ok(
      solids.has(`${parsed.door.tx},${parsed.door.ty + 1}`),
      `${level.id}: door at ${parsed.door.tx},${parsed.door.ty} has no floor`
    );
  }
});

test('every ally marker has an object with the same tile and vice versa', () => {
  for (const chapter of CHAPTERS) {
    for (const level of chapter.levels) {
      const marks = new Set(
        parseLevel(level)
          .spawns.filter((spawn) => spawn.kind === 'ally')
          .map((spawn) => `${spawn.tx},${spawn.ty}`)
      );
      const specs = new Set(
        level.objects
          .filter((object) => object.type === 'ally')
          .map((object) => `${object.tx},${object.ty}`)
      );
      assert.deepEqual([...marks].sort(), [...specs].sort(), `${level.id} allies`);
    }
  }
});

test('both worlds keep a floor: ground is solid in each, walls only in one', () => {
  assert.ok(MATERIAL_SOLID.has('ground') && ASTRAL_SOLID.has('ground'));
  assert.ok(MATERIAL_SOLID.has('wall') && !ASTRAL_SOLID.has('wall'));
  assert.ok(!MATERIAL_SOLID.has('astral') && ASTRAL_SOLID.has('astral'));
});

test('three main chapters, three levels each, and nine shards', () => {
  const main = CHAPTERS.filter((chapter) => !chapter.bonus);
  assert.equal(main.length, 3);
  for (const chapter of main) assert.equal(chapter.levels.length, 3);
  assert.equal(totalShards(), 9);
});

test('side scrolling rooms end at a door near their edge, with enemies', () => {
  const main = CHAPTERS.filter((entry) => !entry.bonus);
  main.forEach((chapter) => {
    const level = chapter.levels[2];
    const parsed = parseLevel(level);
    assert.equal(parsed.width, 80, `${level.id} width`);
    assert.equal(level.exit, undefined, `${level.id} ends at its door, not the screen edge`);
    assert.ok(
      parsed.door.tx >= parsed.width - 6,
      `${level.id} door at ${parsed.door.tx} sits before the last columns`
    );
    assert.equal(level.map[16][parsed.width - 1], '#');
    assert.ok(parsed.spawns.filter((spawn) => spawn.kind === 'walker').length >= 4, `${level.id} walkers`);
    assert.ok(parsed.spawns.filter((spawn) => spawn.kind === 'wisp').length >= 3, `${level.id} wisps`);
    assert.ok(parsed.spawns.some((spawn) => spawn.kind === 'potion'), `${level.id} has a potion`);
  });
});

test('no door is glued to the last column', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    assert.ok(
      parsed.door.tx <= parsed.width - 3,
      `${level.id}: door at ${parsed.door.tx} of ${parsed.width} leaves no room on screen`
    );
  }
});

test('ledges in the passages sit within one jump of the floor below', () => {
  // A material jump clears about 3.5 tiles; a ledge 4 rows up needs flight.
  for (const chapter of CHAPTERS.filter((entry) => !entry.bonus)) {
    const parsed = parseLevel(chapter.levels[2]);
    const solid = new Set(
      parsed.tiles
        .filter((tile) => tile.kind === 'ground' || tile.kind === 'platform')
        .map((tile) => `${tile.tx},${tile.ty}`)
    );
    const segments: Array<{ x0: number; x1: number; y: number }> = [];
    for (const tile of parsed.tiles.filter((entry) => entry.kind === 'platform')) {
      const last = segments[segments.length - 1];
      if (last && last.y === tile.ty && last.x1 === tile.tx - 1) last.x1 = tile.tx;
      else segments.push({ x0: tile.tx, x1: tile.tx, y: tile.ty });
    }
    for (const segment of segments) {
      // Some standing surface at most 3 rows lower and 4 columns away.
      let reachable = false;
      for (let x = segment.x0 - 4; x <= segment.x1 + 4 && !reachable; x += 1) {
        for (let y = segment.y + 1; y <= segment.y + 3; y += 1) {
          if (solid.has(`${x},${y}`) && !solid.has(`${x},${y - 1}`)) reachable = true;
        }
      }
      assert.ok(reachable, `${chapter.levels[2].id}: ledge at ${segment.x0},${segment.y} is out of reach`);
    }
  }
});

test('the attic is one bonus room outside the main run', () => {
  const bonus = CHAPTERS.filter((chapter) => chapter.bonus);
  assert.equal(bonus.length, 1);
  assert.equal(bonus[0].levels.length, 1);
  const parsed = parseLevel(bonus[0].levels[0]);
  assert.equal(parsed.spawns.filter((spawn) => spawn.kind === 'shard').length, 0, 'no shards');

  const run = new Run('iris');
  run.chapterIndex = 2;
  run.levelIndex = run.chapter.levels.length - 1;
  assert.equal(run.advance(), 'end', 'the tower still ends the run');

  run.timeMs = 5000;
  run.startBonus();
  assert.equal(run.isBonus, true);
  assert.equal(run.chapterIndex, CHAPTERS.findIndex((chapter) => chapter.bonus));
  assert.equal(run.timeMs, 0);
  assert.equal(run.shards.size, totalShards(), 'the attic run carries every shard');
});

test('a ragged map is rejected by the parser', () => {
  const bad = { id: 'bad', name: { es: '', en: '' }, map: ['###', '####'], objects: [] };
  assert.throws(() => parseLevel(bad), /expected 3/);
});
