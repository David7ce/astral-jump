/**
 * Local player profiles. One browser holds as many players as you make; each
 * one owns its run, its record and its attic. Everything lives in localStorage,
 * so the same code works inside the itch iframe and in the single-file build:
 * there is no server and no account.
 *
 * The old single-save keys (`astral-jump.save.v1` and `astral-jump.settings.v1`)
 * are read once, on the first launch after profiles existed, and copied into a
 * recovered player. They are never read again and never deleted, so an older
 * build would still find its save.
 */
export interface Profile {
  /** Stable id used in the storage keys; never shown. */
  id: string;
  name: string;
  createdAt: number;
}

export interface ProfileBook {
  version: 1;
  /** The player the game reads and writes right now. */
  active: string | null;
  profiles: Profile[];
}

/** localStorage in the game, a Map in the tests. */
export interface Store {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const BOOK_KEY = 'astral-jump.profiles.v1';
/** Long enough for a real name, short enough to fit on a card. */
export const NAME_MAX = 16;

const KEY_ROOT = 'astral-jump';

export function memoryStore(): Store {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

export function profileKey(id: string, data: 'save' | 'progress'): string {
  return `${KEY_ROOT}.p.${id}.${data}.v1`;
}

/** Trims, collapses spaces, drops control characters and cuts to NAME_MAX. */
export function normaliseName(raw: string): string {
  return Array.from(raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim())
    .slice(0, NAME_MAX)
    .join('');
}

export function readBook(store: Store): ProfileBook | null {
  let raw: string | null = null;
  try {
    raw = store.getItem(BOOK_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const book = JSON.parse(raw) as ProfileBook;
    if (!book || book.version !== 1 || !Array.isArray(book.profiles)) return null;
    return {
      version: 1,
      active: typeof book.active === 'string' ? book.active : null,
      profiles: book.profiles.filter(
        (profile) =>
          profile !== null &&
          typeof profile.id === 'string' &&
          typeof profile.name === 'string' &&
          typeof profile.createdAt === 'number'
      ),
    };
  } catch {
    return null;
  }
}

export function writeBook(store: Store, book: ProfileBook): void {
  try {
    store.setItem(BOOK_KEY, JSON.stringify(book));
  } catch {
    // Private mode and full quotas are not a reason to crash a game.
  }
}

function newId(now: number): string {
  return `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function findProfile(book: ProfileBook, id: string | null): Profile | null {
  if (!id) return null;
  return book.profiles.find((profile) => profile.id === id) ?? null;
}

export function activeProfile(book: ProfileBook): Profile | null {
  return findProfile(book, book.active);
}

export interface NewProfileOptions {
  id?: string;
  now?: number;
}

export function createProfile(
  store: Store,
  name: string,
  options: NewProfileOptions = {}
): Profile | null {
  const clean = normaliseName(name);
  if (!clean) return null;
  const book = readBook(store) ?? { version: 1, active: null, profiles: [] };
  const now = options.now ?? Date.now();
  const profile: Profile = { id: options.id ?? newId(now), name: clean, createdAt: now };
  book.profiles.push(profile);
  book.active = profile.id;
  writeBook(store, book);
  return profile;
}

export function selectProfile(store: Store, id: string): Profile | null {
  const book = readBook(store);
  if (!book) return null;
  const profile = findProfile(book, id);
  if (!profile) return null;
  book.active = profile.id;
  writeBook(store, book);
  return profile;
}

export function renameProfile(store: Store, id: string, name: string): Profile | null {
  const clean = normaliseName(name);
  const book = readBook(store);
  if (!book || !clean) return null;
  const profile = findProfile(book, id);
  if (!profile) return null;
  profile.name = clean;
  writeBook(store, book);
  return profile;
}

/**
 * Removes the player and everything it owned. If it was the active one, the
 * first remaining player takes over so the game still has somewhere to write.
 */
export function deleteProfile(store: Store, id: string): ProfileBook | null {
  const book = readBook(store);
  if (!book) return null;
  const exists = findProfile(book, id) !== null;
  if (!exists) return book;
  book.profiles = book.profiles.filter((profile) => profile.id !== id);
  if (book.active === id) book.active = book.profiles[0]?.id ?? null;
  try {
    store.removeItem(profileKey(id, 'save'));
    store.removeItem(profileKey(id, 'progress'));
  } catch {
    // A store that cannot forget is a store that will show it again.
  }
  writeBook(store, book);
  return book;
}

export interface LegacyStore {
  /** Old save key from before profiles existed. */
  saveKey: string;
  /** Old settings key that mixed device settings with player progress. */
  settingsKey: string;
  /** Settings fields that belong to a player, not to the device. */
  progressFields: readonly string[];
  /** Name for the player recovered from an older save. */
  name: string;
}

/**
 * Returns the book, creating it (and recovering the old single save as the
 * first player) the first time. With nothing to recover it does not write, so
 * a fresh browser still opens on the "who plays?" card.
 */
export function openBook(store: Store, legacy: LegacyStore): ProfileBook {
  const existing = readBook(store);
  if (existing) return existing;
  const book: ProfileBook = { version: 1, active: null, profiles: [] };
  if (!recover(store, book, legacy)) return book;
  writeBook(store, book);
  return book;
}

function recover(store: Store, book: ProfileBook, legacy: LegacyStore): boolean {
  let oldSave: string | null = null;
  try {
    oldSave = store.getItem(legacy.saveKey);
  } catch {
    oldSave = null;
  }
  let oldSettings: Record<string, unknown> = {};
  try {
    const raw = store.getItem(legacy.settingsKey);
    oldSettings = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    oldSettings = {};
  }
  const progress: Record<string, unknown> = {};
  for (const field of legacy.progressFields) {
    if (oldSettings && Object.prototype.hasOwnProperty.call(oldSettings, field)) {
      progress[field] = oldSettings[field];
    }
  }
  if (!oldSave && Object.keys(progress).length === 0) return false;

  const now = Date.now();
  const profile: Profile = {
    id: newId(now),
    name: normaliseName(legacy.name) || 'Player 1',
    createdAt: now,
  };
  book.profiles.push(profile);
  book.active = profile.id;
  try {
    if (oldSave) store.setItem(profileKey(profile.id, 'save'), oldSave);
    if (Object.keys(progress).length > 0) {
      store.setItem(profileKey(profile.id, 'progress'), JSON.stringify(progress));
    }
  } catch {
    // If the copy fails the old keys are still there for the next attempt.
  }
  return true;
}
