import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BESTIARY, met } from '../src/content/bestiary.ts';
import { titleMenu } from '../src/core/menu.ts';
import { PLANES } from '../src/systems/bestiary.ts';

test('the bestiary has every enemy once, in both languages', () => {
  assert.deepEqual(BESTIARY.map(({ kind }) => kind).sort(), Object.keys(PLANES).sort());
  for (const { name, text } of BESTIARY) assert.ok(name.es && name.en && text.es && text.en);
});

test('it starts empty and counts only who has been met', () => {
  assert.equal(met(undefined), 0);
  assert.equal(met(['wisp', 'nobody', 'stalker']), 2);
});

test('it is in the menu, and belongs to the player', () => {
  assert.ok(titleMenu({ hasSave: false, attic: false }).some(({ id }) => id === 'bestiary'));
  const save = readFileSync(new URL('../src/core/save.ts', import.meta.url), 'utf8');
  assert.match(save, /seenFoes: progress\.seenFoes/);
  assert.match(save, /seenFoes: settings\.seenFoes/);
});

test('the recorder never reaches a build: only the development hook loads it', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8');
  assert.ok(main.indexOf("import('./core/recorder')") > main.indexOf('if (import.meta.env.DEV)'));
  assert.doesNotMatch(main, /from '\.\/core\/(recorder|ghost)'/);
});
