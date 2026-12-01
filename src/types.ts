export type Facing = 1 | -1;

export type CharacterId = 'iris' | 'nao' | 'vero';

export interface CharPalette {
  skin: string;
  hair: string;
  hairLight: string;
  hairDark: string;
  cloth: string;
  clothDark: string;
  trim: string;
  eye: string;
}

export interface CharacterStats {
  speed: number;
  jump: number;
  maxHp: number;
  maxEnergy: number;
  drain: number;
  regen: number;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: Localized;
  blurb: Localized;
  palette: CharPalette;
  stats: CharacterStats;
}

export type ThemeId = 'menu' | 'threshold' | 'wheels' | 'tower' | 'finale';

/** Every player-facing sentence exists in both languages, side by side. */
export interface Localized {
  es: string;
  en: string;
}

export interface LocalizedLines {
  es: string[];
  en: string[];
}

export interface MoverSpec {
  type: 'mover';
  /** Tile coordinates of the platform's left end. */
  tx: number;
  ty: number;
  axis: 'x' | 'y';
  /** Travel in tiles. */
  distance: number;
  /** Seconds for a full round trip. */
  period: number;
  /** Tiles long. */
  length?: number;
  phase?: number;
}

export interface SpinnerSpec {
  type: 'spinner';
  tx: number;
  ty: number;
  radius: number;
  pads: number;
  /** Seconds per revolution; negative spins the other way. */
  period: number;
}

export interface AllySpec {
  type: 'ally';
  tx: number;
  ty: number;
  /** Also the key of what was said: the Spanish one is in saved games. */
  name: string;
  nameEn?: string;
  lines: LocalizedLines;
  /** Seen pale from the body, whole from the astral, and heard only by the astral. */
  astral?: boolean;
  /** From how far it is heard, in pixels, if not from close. */
  reach?: number;
  /** Someone already met in the room: a second talk, which does not lengthen the bar. */
  again?: boolean;
  /** Energy restored the first time the player talks to them. */
  gift?: number;
}

/** Goes up and down; it hurts the astral on touch, never the cord. Rows in tiles, period in seconds. */
export interface CutterSpec {
  type: 'cutter';
  tx: number;
  from: number;
  to: number;
  period: number;
}

/** The weight of the body on the plate opens the gate. */
export interface PlateSpec {
  type: 'plate';
  tx: number;
  ty: number;
  gate: string;
}

export interface GateSpec {
  type: 'gate';
  tx: number;
  id: string;
}

/** While the body waits inside the stretch, an echo repeats the astral `delay` seconds later. */
export interface EchoSpec {
  type: 'echo';
  from: number;
  to: number;
  delay: number;
}

/** A cold light under the sphere: it leads the astral away from its body, and costs energy. */
export interface FalseLightSpec {
  type: 'false-light';
  tx: number;
  ty: number;
}

/** Wide stairs walked without jumping, from the left end of `from` up to `to`. Rows of the floor at each end. */
export interface StairsSpec {
  type: 'stairs';
  from: number;
  to: number;
  low: number;
  high: number;
}

/** Said once, when the player reaches the column. */
export interface SignSpec {
  type: 'sign';
  tx: number;
  text: Localized;
}

export type LevelObject =
  | MoverSpec
  | SpinnerSpec
  | AllySpec
  | CutterSpec
  | PlateSpec
  | GateSpec
  | EchoSpec
  | FalseLightSpec
  | StairsSpec
  | SignSpec;

export interface LevelDef {
  id: string;
  name: Localized;
  /** ASCII rows, all the same length. See `src/content/level.ts`. */
  map: string[];
  objects: LevelObject[];
}

export interface ChapterDef {
  id: string;
  name: Localized;
  subtitle: Localized;
  /** Shown before the chapter's first level. */
  story: LocalizedLines;
  /** Shown on the card after the chapter's last level. */
  outro: LocalizedLines;
  theme: ThemeId;
  levels: LevelDef[];
  /** Hidden chapter: not part of the main run, opened from the title once unlocked. */
  bonus?: boolean;
}

export interface Checkpoint {
  chapterIndex: number;
  levelIndex: number;
  x: number;
  y: number;
}

export interface SaveData {
  version: 1;
  character: CharacterId;
  chapterIndex: number;
  levelIndex: number;
  checkpoint: Checkpoint | null;
  hp: number;
  energy: number;
  shards: string[];
  seenStory: string[];
  savedAt: number;
  /** Play time so far, in milliseconds. Optional so 0.1 saves still load. */
  timeMs?: number;
  /** The harder run, opened by finishing the tower. */
  midnight?: boolean;
  /** Which tower it climbs; none before 1.2. */
  records?: number;
  /** Rooms of the tower when the run began; none before 0.6. */
  rooms?: number;
}

export interface Settings {
  mute: boolean;
  language: Lang;
  /** Fastest finished run, in milliseconds. */
  bestTimeMs?: number;
  /** Rooms the tower had when that record was set; none before 0.6. */
  bestRooms?: number;
  /** 0..1, device-wide. */
  musicVolume?: number;
  sfxVolume?: number;
  /** True once the run ended with all nine shards: the attic opens on the title. */
  bonusUnlocked?: boolean;
  /** Midnight is open, and its fastest run: apart from the board of times. */
  midnightUnlocked?: boolean;
  midnightBestMs?: number;
  /** Permanent map progress, independent from the active run. */
  completedLevels?: string[];
  unlockedLevels?: string[];
  collectedShards?: string[];
  /** This player reached the end, and left a lantern there. */
  lantern?: boolean;
  /** Enemies this player has met: the bestiary shows them. */
  seenFoes?: string[];
  /** This player finished or skipped the lessons. */
  tutorialDone?: boolean;
}

export type Lang = 'es' | 'en';
