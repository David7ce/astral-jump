/** How the enemies think. No Phaser: numbers in, numbers out. Distances in pixels. */
import { TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import type { Point } from './thread';

export type FoeKind = 'walker' | 'charger' | 'stalker' | 'wisp' | 'seeker' | 'turncoat';
export type Plane = 'material' | 'astral';

/** In which plane each enemy can touch you. The turncoat changes when you do. */
export const PLANES: Record<FoeKind, readonly Plane[]> = {
  walker: ['material'],
  charger: ['material'],
  stalker: ['material'],
  wisp: ['astral'],
  seeker: ['astral'],
  turncoat: ['material', 'astral'],
};

export function isFoe(kind: string): kind is FoeKind {
  return kind in PLANES;
}

export const FOE = {
  stalker: { speed: 46 },
  charger: { patrol: 46, run: 215, sight: 6 * TILE, warn: 0.5, dash: 0.9, rest: 1, trip: 0.45 },
  seeker: { speed: 80, back: 95, sight: 7 * TILE },
  turncoat: { walk: 54, fly: 72, back: 170, rise: 0.5 },
  /** Seconds asleep after the light, and after landing a hit. */
  asleep: 4,
  spent: 1.6,
  /** The light: radius of its sphere in tiles, energy, seconds between two. */
  light: { tiles: 4, cost: 12, wait: 1.2 },
} as const;

/** What Midnight turns each enemy into. */
export function midnightKind(kind: FoeKind): FoeKind {
  if (kind === 'walker') return 'charger';
  if (kind === 'wisp') return 'seeker';
  return kind;
}

/**
 * Tiles an enemy on foot may use around its spawn: floor below, nothing solid in
 * the way, and never next to a lantern, an altar, the spawn or the door. The
 * stalker does come up to a lantern: in its light it stands by a body and hurts nobody.
 */
export function stretch(level: ParsedLevel, tx: number, ty: number, reach = 7, toLanterns = false): { from: number; to: number } {
  const at = new Map(level.tiles.map((tile) => [`${tile.tx},${tile.ty}`, tile.kind]));
  const havens = [
    ...level.spawns.filter((spawn) => spawn.kind === 'lantern' || spawn.kind === 'altar' || spawn.kind === 'ally'),
    ...level.plates,
    level.player,
    level.door,
  ].filter((haven) => Math.abs(haven.ty - ty) < 3);
  const ok = (x: number): boolean => {
    const here = at.get(`${x},${ty}`);
    const floor = at.get(`${x},${ty + 1}`);
    if (here === 'wall' || here === 'ground' || here === 'hazard' || level.gates.includes(x)) return false;
    if (floor !== 'ground' && floor !== 'platform') return false;
    return havens.every((haven) => Math.abs(haven.tx - x) > ('kind' in haven && haven.kind === 'ally' ? 2 : toLanterns && 'kind' in haven && haven.kind === 'lantern' ? 0 : 1));
  };
  let from = tx;
  let to = tx;
  while (from > tx - reach && ok(from - 1)) from -= 1;
  while (to < tx + reach && ok(to + 1)) to += 1;
  return { from, to };
}

/** One step of something that flies: it chases what it sees near home, or goes back. */
export function seek(at: Point, home: Point, prey: Point | null, dt: number, speed: number, back: number): Point {
  const chasing = prey !== null && Math.hypot(prey.x - home.x, prey.y - home.y) <= FOE.seeker.sight;
  const goal = chasing ? prey : home;
  const far = Math.hypot(goal.x - at.x, goal.y - at.y);
  if (far < 0.01) return { x: goal.x, y: goal.y };
  const step = Math.min(far, (chasing ? speed : back) * dt);
  return { x: at.x + ((goal.x - at.x) / far) * step, y: at.y + ((goal.y - at.y) / far) * step };
}

export interface Charge {
  mode: 'patrol' | 'warn' | 'run' | 'trip' | 'sit' | 'rest';
  left: number;
  dir: 1 | -1;
}

/** Jumped over while it runs: it goes past, and loses its feet. */
export function trip(state: Charge): Charge {
  return state.mode === 'run' ? { ...state, mode: 'trip', left: FOE.charger.trip } : state;
}

/** The charger walks, stops to warn, runs in a straight line and gets tired. */
export function charge(state: Charge, x: number, prey: number | null, dt: number): Charge {
  const { warn, dash, rest, sight } = FOE.charger;
  if (state.mode === 'patrol') {
    if (prey === null || Math.abs(prey - x) > sight) return state;
    return { mode: 'warn', left: warn, dir: prey < x ? -1 : 1 };
  }
  const left = state.left - dt;
  if (left > 0) return { ...state, left };
  if (state.mode === 'warn') return { ...state, mode: 'run', left: dash };
  if (state.mode === 'run') return { ...state, mode: 'rest', left: rest };
  if (state.mode === 'trip') return { ...state, mode: 'sit', left: rest * 2 };
  return { ...state, mode: 'patrol', left: 0 };
}
