import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ASTRAL, TILE } from '../src/config.ts';
import { levels } from '../src/content/chapters.ts';
import { parseLevel, type TileKind } from '../src/content/level.ts';
import { pillSpots } from '../src/core/devjump.ts';
import { CHARACTERS } from '../src/content/characters.ts';
import { Emitter, type GameEvents } from '../src/core/events.ts';
import { AstralSystem } from '../src/systems/astral.ts';
import { Vitals } from '../src/systems/vitals.ts';
import { Run } from '../src/core/run.ts';
import { blinkTo, DoubleTap } from '../src/systems/blink.ts';
import { leanFor } from '../src/systems/glide.ts';

const at = (cells: Record<string, TileKind>) => (x: number, y: number) => cells[`${x},${y}`];
const body = { x: 5 * TILE + 16, top: 15 * TILE + 4, bottom: 16 * TILE };
const reach = ASTRAL.blinkTiles * TILE;

test('after a blow the key has to be let go before projecting again', () => {
  const astral = new AstralSystem(new Vitals(CHARACTERS[0].stats), new Emitter<GameEvents>());
  astral.update(0.1, true, true);
  assert.equal(astral.active, true);
  astral.forceExit('hurt');
  astral.update(0.1, true, true);
  assert.equal(astral.active, false, 'still held');
  astral.update(0.1, false, true);
  astral.update(0.1, true, true);
  assert.equal(astral.active, true, 'pressed again');
});

test('an astral jump crosses its whole reach in the open, both ways', () => {
  assert.equal(blinkTo(body, 1, 100, at({})), body.x + reach);
  assert.equal(blinkTo({ ...body, x: 1000 }, -1, 100, at({})), 1000 - reach);
});

test('an astral jump goes through a wall', () => {
  assert.equal(blinkTo(body, 1, 100, at({ '7,15': 'wall' })), body.x + reach);
});

test('a ledge lets the astral through', () => {
  assert.equal(blinkTo(body, 1, 100, at({ '8,15': 'platform' })), body.x + reach);
});

test('a veil, the ground and a slab stop an astral jump one tile short', () => {
  for (const kind of ['veil', 'ground', 'astral'] as TileKind[]) {
    assert.equal(blinkTo(body, 1, 100, at({ '8,15': kind })), 7 * TILE + 16, kind);
  }
});

test('an astral jump cannot leave the room', () => {
  assert.equal(blinkTo({ ...body, x: 98 * TILE + 16 }, 1, 100, at({})), 99 * TILE + 16);
  assert.equal(blinkTo({ ...body, x: TILE + 16 }, -1, 100, at({})), 16);
});

test('two quick taps make a jump, two slow ones do not, and three make one', () => {
  const tap = new DoubleTap(0.28);
  assert.equal(tap.press(1), false);
  assert.equal(tap.press(1.2), true);
  assert.equal(tap.press(1.4), false);
  assert.equal(tap.press(3), false);
});

test('the glide leans into the movement and rests upright', () => {
  assert.equal(leanFor(0, false), 0);
  assert.ok(leanFor(300, false) > 0 && leanFor(-300, false) < 0);
  assert.ok(Math.abs(leanFor(300, true)) < Math.abs(leanFor(300, false)), 'calmer near the ground');
  assert.ok(Math.abs(leanFor(9999, false)) <= 25, 'a glide, not a missile');
});

test('the attic never touches the saved run', () => {
  const run = new Run('iris');
  assert.equal(run.persists, true);
  run.startBonus();
  assert.equal(run.persists, false);
  const replay = new Run('iris');
  replay.replay = true;
  assert.equal(replay.persists, false);
});

test('scenes decide to write or erase a save only through run.persists', () => {
  const dir = new URL('../src/scenes/', import.meta.url);
  for (const file of readdirSync(dir)) {
    for (const line of readFileSync(new URL(file, dir), 'utf8').split('\n')) {
      if (/\b(writeSave|eraseSave)\(/.test(line)) assert.match(line, /run\.persists/, `${file}: ${line.trim()}`);
    }
  }
});

test('every pill of every room can be jumped to', () => {
  for (const level of levels()) {
    const parsed = parseLevel(level);
    const pills = parsed.spawns.filter((spawn) => spawn.kind === 'potion' || spawn.kind === 'health');
    assert.equal(pillSpots(parsed).length, pills.length, level.id);
  }
  assert.ok(levels().some((level) => pillSpots(parseLevel(level)).length > 1));
});

test('nothing in the game draws wings', () => {
  for (const file of ['core/art.ts', 'entities/Player.ts']) {
    assert.doesNotMatch(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8'), /\bwings?\b|wingFrame/i, file);
  }
});
