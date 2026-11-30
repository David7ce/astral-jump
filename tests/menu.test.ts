import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { helpFor, nextItem, titleMenu } from '../src/core/menu.ts';
import { CHARACTERS } from '../src/content/characters.ts';

test('a saved run puts continue first', () => {
  const items = titleMenu({ hasSave: true, attic: false });
  assert.equal(items[0].id, 'continue');
  assert.equal(items[1].id, 'new');
});

test('without a save there is nothing to continue', () => {
  assert.equal(titleMenu({ hasSave: false, attic: false })[0].id, 'new');
});

test('the attic stays listed but locked until it is earned', () => {
  const attic = (open: boolean) => titleMenu({ hasSave: false, attic: open }).find((i) => i.id === 'attic');
  assert.equal(attic(false)?.enabled, false);
  assert.equal(attic(true)?.enabled, true);
});

test('moving past either end of the menu wraps', () => {
  assert.equal(nextItem(0, -1, 7), 6);
  assert.equal(nextItem(6, 1, 7), 0);
});

test('the help follows the device, and a pad wins over touch', () => {
  assert.equal(helpFor({ pad: false, touch: false }), 'title.help.keys');
  assert.equal(helpFor({ pad: false, touch: true }), 'title.help.touch');
  assert.equal(helpFor({ pad: true, touch: true }), 'title.help.pad');
});

test('the copy for Nao does not assign a gender', () => {
  const nao = CHARACTERS.find((c) => c.id === 'nao');
  assert.equal(nao?.blurb.es, 'Pies ligeros. Tres golpes, mucha altura.');
  assert.doesNotMatch(nao?.title.es ?? '', /^(El|La) /);
});

test('every way into the title passes data, or Phaser reuses the last focus', () => {
  const dir = new URL('../src/scenes/', import.meta.url);
  const bare = readdirSync(dir).filter((file) =>
    /start\('title'\)/.test(readFileSync(new URL(file, dir), 'utf8'))
  );
  assert.deepEqual(bare, []);
});
