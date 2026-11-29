import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOK_KEY,
  createProfile,
  deleteProfile,
  findProfile,
  memoryStore,
  normaliseName,
  openBook,
  profileKey,
  readBook,
  renameProfile,
  selectProfile,
  type LegacyStore,
} from '../src/core/profiles.ts';

const legacy: LegacyStore = {
  saveKey: 'astral-jump.save.v1',
  settingsKey: 'astral-jump.settings.v1',
  progressFields: ['bestTimeMs', 'bonusUnlocked'],
  name: 'Jugador 1',
};

test('names are trimmed, collapsed and cut to sixteen characters', () => {
  assert.equal(normaliseName('  Ana   Luz  '), 'Ana Luz');
  assert.equal(normaliseName('\tNao\n'), 'Nao');
  assert.equal(normaliseName(''), '');
  assert.equal(Array.from(normaliseName('x'.repeat(40))).length, 16);
});

test('a new player becomes active and keeps the others alone', () => {
  const store = memoryStore();
  const ana = createProfile(store, ' Ana ') as { id: string; name: string };
  assert.equal(ana.name, 'Ana');
  assert.equal(readBook(store)?.active, ana.id);

  store.setItem(profileKey(ana.id, 'save'), '{"version":1,"chapterIndex":2}');
  const beto = createProfile(store, 'Beto') as { id: string };
  assert.equal(readBook(store)?.profiles.length, 2);
  assert.equal(readBook(store)?.active, beto.id);
  // Beto has no save of his own and Ana's run is still there.
  assert.equal(store.getItem(profileKey(beto.id, 'save')), null);
  assert.equal(store.getItem(profileKey(ana.id, 'save')), '{"version":1,"chapterIndex":2}');

  selectProfile(store, ana.id);
  assert.equal(readBook(store)?.active, ana.id);
  renameProfile(store, ana.id, '  Ana   María ');
  assert.equal(findProfile(readBook(store)!, ana.id)?.name, 'Ana María');
});

test('an empty name is refused and changes nothing', () => {
  const store = memoryStore();
  assert.equal(createProfile(store, '   '), null);
  assert.equal(store.getItem(BOOK_KEY), null);
});

test('deleting a player removes its data and picks another', () => {
  const store = memoryStore();
  const ana = createProfile(store, 'Ana') as { id: string };
  const beto = createProfile(store, 'Beto') as { id: string };
  store.setItem(profileKey(ana.id, 'save'), '{}');
  store.setItem(profileKey(ana.id, 'progress'), '{}');

  deleteProfile(store, ana.id);
  const book = readBook(store)!;
  assert.equal(book.profiles.length, 1);
  assert.equal(book.active, beto.id);
  assert.equal(store.getItem(profileKey(ana.id, 'save')), null);
  assert.equal(store.getItem(profileKey(ana.id, 'progress')), null);

  deleteProfile(store, beto.id);
  assert.equal(readBook(store)?.profiles.length, 0);
  assert.equal(readBook(store)?.active, null);
});

test('the old single save becomes the first player, once', () => {
  const store = memoryStore();
  store.setItem(
    'astral-jump.save.v1',
    JSON.stringify({ version: 1, chapterIndex: 1, levelIndex: 0 })
  );
  store.setItem(
    'astral-jump.settings.v1',
    JSON.stringify({ mute: true, language: 'en', bestTimeMs: 93000, bonusUnlocked: true })
  );

  const book = openBook(store, legacy);
  assert.equal(book.profiles.length, 1);
  const [player] = book.profiles;
  assert.equal(book.active, player.id);
  assert.equal(player.name, 'Jugador 1');
  assert.equal(
    store.getItem(profileKey(player.id, 'save')),
    JSON.stringify({ version: 1, chapterIndex: 1, levelIndex: 0 })
  );
  const progress = JSON.parse(store.getItem(profileKey(player.id, 'progress')) ?? '{}');
  assert.deepEqual(progress, { bestTimeMs: 93000, bonusUnlocked: true });

  // The old keys are left as a backup and never read again.
  assert.ok(store.getItem('astral-jump.save.v1'));
  assert.ok(store.getItem('astral-jump.settings.v1'));

  const again = openBook(store, legacy);
  assert.equal(again.profiles.length, 1);
  assert.equal(again.active, book.active);
});

test('a fresh browser opens with no player and writes nothing yet', () => {
  const store = memoryStore();
  const book = openBook(store, legacy);
  assert.equal(book.profiles.length, 0);
  assert.equal(book.active, null);
  assert.equal(store.getItem(BOOK_KEY), null);
});
