/** What each chapter asks for: the early rooms teach, the late ones combine. */
export interface ChapterRules {
  /** Width of the energy bar, times what the body brings. */
  bar: number;
  /** Enemies on foot also hit the body left behind. */
  bodyVulnerable: boolean;
  /** The light that puts enemies on foot to sleep. */
  light: boolean;
  /** Length of the thread in tiles; 0 means the body follows the astral. */
  thread: number;
  /** Fraction of the bar that waiting fills, and how fast. */
  reserve: number;
  pace: number;
  /** Colour of the stone. */
  stone: number;
}

const LEARN: ChapterRules = {
  bar: 1,
  bodyVulnerable: false,
  light: false,
  thread: 0,
  reserve: 0.25,
  pace: 1,
  stone: 0xffffff,
};
const WHEELS: ChapterRules = { ...LEARN, bar: 1.1, bodyVulnerable: true, light: true, stone: 0xe0bd84 };
const THREAD: ChapterRules = { ...WHEELS, bar: 1.2, thread: 8, reserve: 1, pace: 2, stone: 0xa4b6ff };
const ATTIC: ChapterRules = { ...WHEELS, bar: 1.2, stone: 0xb79ae0 };

const RULES = [LEARN, WHEELS, THREAD, ATTIC];

/** The widest bar of the tower: the HUD draws it full length. */
export const MAX_BAR = Math.max(...RULES.map((rules) => rules.bar));

/** Midnight forgives nothing: the body is in danger from the first room. */
export function rulesFor(chapterIndex: number, midnight = false): ChapterRules {
  const rules = RULES[chapterIndex] ?? LEARN;
  return midnight ? { ...rules, bodyVulnerable: true, light: true } : rules;
}

export const MIDNIGHT_HP = 1;
