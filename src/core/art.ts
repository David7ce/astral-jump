/**
 * Every visible pixel is generated here. No sprite sheets, no fonts, no files:
 * the repository is the whole game and there is nothing to license.
 *
 * Sprites are authored on a 16-unit grid and drawn at UNIT (2) pixels per unit,
 * which is what makes the picture read as pixel art on a 960×540 canvas.
 */
import Phaser from 'phaser';
import { UNIT } from '../config';
import { mulberry32 } from './rng';
import type { CharPalette } from '../types';

// ---------------------------------------------------------------------------
// Palette
// ---------------------------------------------------------------------------

export const INK = '#0b0a14';

export const STONE = {
  base: '#2a2440',
  dark: '#1c1830',
  mid: '#372f52',
  light: '#473c68',
  moss: '#5d7f6b',
  mossLight: '#82a888',
  edge: '#0f0c1b',
} as const;

export type Pose = 'idle' | 'walkA' | 'walkB' | 'jump' | 'fall' | 'crouch';

// ---------------------------------------------------------------------------
// Pen: draws in art units, writes real pixels
// ---------------------------------------------------------------------------

export class Pen {
  readonly ctx: CanvasRenderingContext2D;
  readonly scale: number;

  constructor(ctx: CanvasRenderingContext2D, scale = UNIT) {
    this.ctx = ctx;
    this.scale = scale;
  }

  rect(x: number, y: number, w: number, h: number, colour: string): void {
    this.ctx.fillStyle = colour;
    this.ctx.fillRect(x * this.scale, y * this.scale, w * this.scale, h * this.scale);
  }

  px(x: number, y: number, colour: string): void {
    this.rect(x, y, 1, 1, colour);
  }

  /** Draws an ASCII sprite: `.` is transparent, every other char is a key. */
  rows(rows: readonly string[], palette: Record<string, string>, ox = 0, oy = 0): void {
    for (let y = 0; y < rows.length; y += 1) {
      const row = rows[y];
      for (let x = 0; x < row.length; x += 1) {
        const colour = palette[row[x]];
        if (colour) this.px(ox + x, oy + y, colour);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Texture helpers
// ---------------------------------------------------------------------------

export function makeTexture(
  scene: Phaser.Scene,
  key: string,
  wUnits: number,
  hUnits: number,
  draw: (pen: Pen) => void
): string {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, wUnits * UNIT, hUnits * UNIT);
  if (!texture) throw new Error(`could not create texture ${key}`);
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(new Pen(ctx));
  texture.refresh();
  return key;
}

/** For backgrounds and gradients, where art units would only get in the way. */
export function makeRawTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): string {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) throw new Error(`could not create texture ${key}`);
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
  return key;
}

// ---------------------------------------------------------------------------
// Tiles
// ---------------------------------------------------------------------------

function speckle(pen: Pen, seed: number, count: number, colour: string, base = 0): void {
  const rng = mulberry32(seed);
  for (let i = 0; i < count; i += 1) {
    pen.px(base + Math.floor(rng() * 16), base + Math.floor(rng() * 16), colour);
  }
}

export function makeTiles(scene: Phaser.Scene): void {
  // Plain stone: brick courses with a lit top edge.
  for (let variant = 0; variant < 2; variant += 1) {
    makeTexture(scene, `tile-ground-${variant}`, 16, 16, (pen) => {
      pen.rect(0, 0, 16, 16, STONE.base);
      const rng = mulberry32(90 + variant * 17);
      for (let row = 0; row < 4; row += 1) {
        const y = row * 4;
        pen.rect(0, y, 16, 1, STONE.dark);
        const offset = row % 2 === 0 ? 0 : 4;
        for (let bx = offset; bx < 16; bx += 8) pen.rect(bx, y, 1, 4, STONE.dark);
        pen.rect(0, y + 1, 16, 1, STONE.mid);
      }
      speckle(pen, 33 + variant, 10, STONE.light);
      for (let i = 0; i < 6; i += 1) {
        pen.px(Math.floor(rng() * 16), Math.floor(rng() * 16), STONE.dark);
      }
    });
  }

  // Ground cap: moss on top of the stone, the thing that says "you can stand here".
  makeTexture(scene, 'tile-ground-top', 16, 16, (pen) => {
    pen.rect(0, 0, 16, 16, STONE.base);
    const rng = mulberry32(7);
    for (let row = 1; row < 4; row += 1) {
      pen.rect(0, row * 4, 16, 1, STONE.dark);
      for (let bx = (row % 2) * 4; bx < 16; bx += 8) pen.rect(bx, row * 4, 1, 4, STONE.dark);
    }
    pen.rect(0, 0, 16, 4, STONE.moss);
    pen.rect(0, 0, 16, 1, STONE.mossLight);
    for (let x = 0; x < 16; x += 1) {
      const drop = Math.floor(rng() * 3);
      pen.rect(x, 4, 1, drop, STONE.moss);
    }
    for (let i = 0; i < 5; i += 1) {
      pen.px(Math.floor(rng() * 16), 1 + Math.floor(rng() * 3), '#a9c9a4');
    }
  });

  // One-way-looking ledge, drawn as a slab with a metal lip.
  makeTexture(scene, 'tile-platform', 16, 6, (pen) => {
    pen.rect(0, 0, 16, 6, STONE.edge);
    pen.rect(0, 0, 16, 4, STONE.light);
    pen.rect(0, 0, 16, 1, '#6a5a92');
    pen.rect(0, 4, 16, 1, STONE.dark);
    pen.rect(2, 2, 3, 1, '#57497c');
    pen.rect(9, 2, 4, 1, '#57497c');
    pen.rect(14, 1, 1, 3, '#8a76c0');
  });

  // Astral slab: only solid while projected, so it is drawn as a ghost.
  makeTexture(scene, 'tile-astral', 16, 6, (pen) => {
    pen.rect(0, 0, 16, 6, '#0d2a44');
    pen.rect(0, 0, 16, 4, '#2f7fa8');
    pen.rect(0, 0, 16, 1, '#b6f4ff');
    pen.rect(1, 2, 5, 1, '#6fd8ff');
    pen.rect(9, 2, 4, 1, '#6fd8ff');
    pen.rect(0, 5, 16, 1, '#123f5e');
  });

  // A veil: the opposite of a wall. Threads of light, not stone, so it reads as
  // something a body can push through and a projection cannot.
  makeTexture(scene, 'tile-veil', 16, 16, (pen) => {
    for (let x = 1; x < 16; x += 4) {
      pen.rect(x, 0, 1, 16, '#f2c46b');
      pen.rect(x + 1, 0, 1, 16, '#8a5a2c');
    }
    for (let y = 3; y < 16; y += 8) {
      pen.rect(3, y, 2, 2, '#ffe9b8');
      pen.rect(11, y + 4, 2, 1, '#ffe9b8');
    }
  });

  // A wall: the thing the astral body walks through. It reads as carved stone,
  // not as floor, so the player learns which surface is which.
  makeTexture(scene, 'tile-wall', 16, 16, (pen) => {
    pen.rect(0, 0, 16, 16, '#231c3a');
    pen.rect(0, 0, 16, 1, '#0e0a1a');
    pen.rect(0, 15, 16, 1, '#0e0a1a');
    for (let x = 0; x < 16; x += 4) {
      pen.rect(x, 0, 1, 16, '#171228');
      pen.rect(x + 1, 0, 1, 16, '#2e2650');
    }
    pen.rect(0, 7, 16, 1, '#191430');
    const rng = mulberry32(71);
    for (let i = 0; i < 8; i += 1) {
      pen.px(2 + Math.floor(rng() * 12), 2 + Math.floor(rng() * 12), '#3d3363');
    }
    // A rune, so the wall looks like it was made to hold something in.
    pen.rect(6, 4, 1, 5, '#4a3f75');
    pen.rect(7, 5, 2, 1, '#4a3f75');
    pen.rect(9, 4, 1, 5, '#4a3f75');
    pen.rect(7, 10, 2, 1, '#4a3f75');
  });

  // Spikes come out of a hole in the stone: the hole is `tile-pit`, under them.
  makeTexture(scene, 'tile-hazard', 16, 8, (pen) => {
    for (const x of [1, 5, 9, 13]) {
      pen.rect(x + 1, 0, 1, 3, '#ff9aa4');
      pen.rect(x, 3, 3, 3, '#d85a6a');
      pen.rect(x, 3, 1, 5, '#6b2b3d');
      pen.rect(x + 1, 6, 2, 2, '#8e3a4c');
    }
  });
  makeTexture(scene, 'tile-pit', 16, 9, (pen) => {
    pen.rect(0, 0, 16, 9, '#07050d');
    for (const x of [1, 5, 9, 13]) {
      pen.rect(x, 0, 3, 4, '#5a2436');
      pen.rect(x, 4, 3, 3, '#2c1220');
    }
    for (const [x, h] of [[0, 2], [3, 1], [7, 2], [10, 1], [14, 2]]) pen.rect(x, 9 - h, 2, h, '#1c1426');
  });

  makeTexture(scene, 'tile-pad', 16, 4, (pen) => {
    pen.rect(0, 0, 16, 4, '#120f1e');
    pen.rect(0, 0, 16, 3, '#5f6a8a');
    pen.rect(0, 0, 16, 1, '#9fb0d8');
    pen.rect(2, 2, 2, 1, '#2b3350');
    pen.rect(12, 2, 2, 1, '#2b3350');
  });
}

// ---------------------------------------------------------------------------
// Pickups and props
// ---------------------------------------------------------------------------

interface SpriteSpec {
  rows: readonly string[];
  palette: Record<string, string>;
}

const POTION_ROWS = [
  '..oooo..',
  '.#oooo#.',
  '.#....#.',
  '##....##',
  '#cccccc#',
  '#cCccCc#',
  '#cccccc#',
  '#cCccCc#',
  '.#cccc#.',
  '..####..',
] as const;

const SPRITES: Record<string, SpriteSpec> = {
  'pickup-energy': {
    rows: POTION_ROWS,
    palette: { '#': '#0d0a16', o: '#8a5a3c', c: '#39d6d0', C: '#c8fffb' },
  },
  shard: {
    rows: [
      '...##...',
      '..#LL#..',
      '.#LccL#.',
      '.#LccL#.',
      '..#cc#..',
      '..####..',
      '...#cc#.',
      '...#cc#.',
      '....##..',
      '........',
    ],
    palette: { '#': '#0d0a16', L: '#ffd88f', c: '#f2a94a' },
  },
  walker: {
    rows: [
      '....####....',
      '..##dddd##..',
      '.#dddddddd#.',
      '#dddddddddd#',
      '#ddEdddEddd#',
      '#dddddddddd#',
      '#dddddddddd#',
      '.#dddddddd#.',
      '..##dddd##..',
      '...#.#.#....',
      '..#..#..#...',
      '............',
    ],
    palette: { '#': '#0a0a12', d: '#3a2f52', E: '#ff8a5c' },
  },
  charger: {
    rows: [
      '.#..........#...',
      '#H#........#H#..',
      '#HH########HH#..',
      '.#HddddddddH#...',
      '..#dddddddddd#..',
      '.#ddddddEdddEd#.',
      '.#dddddddddddd#.',
      '.#ddddddddddHH#.',
      '.#dddddddddddd#.',
      '..#dddddddddd#..',
      '..#d#d#..#d#d#..',
      '..##.##..##.##..',
    ],
    palette: { '#': '#0a0a12', d: '#6a2f3a', E: '#ffd06a', H: '#d8b890' },
  },
  stalker: {
    rows: [
      '....####....',
      '...#dddd#...',
      '..#dddddd#..',
      '..#dEddEd#..',
      '..#dddddd#..',
      '..#dd##dd#..',
      '.#dddddddd#.',
      '.#d#dddd#d#.',
      '.#d#dddd#d#.',
      '.#d#dddd#d#.',
      '.#d#dddd#d#.',
      '..##dddd##..',
      '...#dddd#...',
      '...#d##d#...',
      '...#d##d#...',
      '..#dd##dd#..',
      '..###..###..',
    ],
    palette: { '#': '#0a0a12', d: '#4a5a6e', E: '#ff5a6a' },
  },
  // The stalker on its way: one leg, and the other.
  'stalker-walkA': {
    rows: [
      '....####....',
      '...#dddd#...',
      '..#dddddd#..',
      '..#ddddEE#..',
      '..#dddddd#..',
      '..#dd##dd#..',
      '..#dddddd#..',
      '.##dddddd##.',
      '.#d#ddddd#d#',
      '#dd#dddd#dd#',
      '#d#.dddd.#d#',
      '.#.#dddd#.#.',
      '...#dddd#...',
      '..#dd##dd#..',
      '.#dd#..#dd#.',
      '#dd#....#dd#',
      '###......###',
    ],
    palette: { '#': '#0a0a12', d: '#4a5a6e', E: '#ff5a6a' },
  },
  'stalker-walkB': {
    rows: [
      '............',
      '....####....',
      '...#dddd#...',
      '..#dddddd#..',
      '..#ddddEE#..',
      '..#dddddd#..',
      '..#dd##dd#..',
      '..#dddddd#..',
      '.#dddddddd#.',
      '.#d#dddd#d#.',
      '.#d#dddd#d#.',
      '..##dddd##..',
      '...#dddd#...',
      '...#dddd#...',
      '....#dd#....',
      '....#ddd#...',
      '....#####...',
    ],
    palette: { '#': '#0a0a12', d: '#4a5a6e', E: '#ff5a6a' },
  },
  // The stalker with its head raised to the moon.
  'stalker-up': {
    rows: [
      '.....####...',
      '...##dEdE#..',
      '..#dddddd#..',
      '..#dddddd#..',
      '..#d##ddd#..',
      '...#dddd#...',
      '.#dddddddd#.',
      '.#d#dddd#d#.',
      '.#d#dddd#d#.',
      '.#d#dddd#d#.',
      '.#d#dddd#d#.',
      '..##dddd##..',
      '...#dddd#...',
      '...#d##d#...',
      '...#d##d#...',
      '..#dd##dd#..',
      '..###..###..',
    ],
    palette: { '#': '#0a0a12', d: '#4a5a6e', E: '#ff5a6a' },
  },
  // Seated on the edge, its back to whoever comes: no eyes to fear.
  'stalker-seat': {
    rows: [
      '....####....',
      '...#dddd#...',
      '..#dddddd#..',
      '..#dddddd#..',
      '..#dddddd#..',
      '...#dddd#...',
      '.##dddddd##.',
      '#dd#dddd#dd#',
      '#dd#dddd#dd#',
      '#dddddddddd#',
      '.##########.',
    ],
    palette: { '#': '#0a0a12', d: '#4a5a6e' },
  },
  turncoat: {
    rows: [
      '.....##.....',
      '....#LL#....',
      '...#LddL#...',
      '..#LddddL#..',
      '..#dEddEd#..',
      '..#dddddd#..',
      '.#dddddddd#.',
      '.#ddLddLdd#.',
      '#dddLddLddd#',
      '#dddddddddd#',
      '#dd#dddd#dd#',
      '.##.####.##.',
    ],
    palette: { '#': '#0a0a12', d: '#7a3a7a', L: '#ff9ad8', E: '#eafcff' },
  },
  seeker: {
    rows: [
      'L..LLLL..L',
      '.LLccccLL.',
      '.LccccccL.',
      'LccCCCCccL',
      'LcCC##CCcL',
      'LcCC##CCcL',
      'LccCCCCccL',
      '.LccccccL.',
      '.LLccccLL.',
      'L..LLLL..L',
    ],
    palette: { L: '#8a3a9e', c: '#e06aff', C: '#fff0ff', '#': '#1a0820' },
  },
  cutter: {
    rows: [
      '.....##.....',
      '..#..##..#..',
      '.###rrrr###.',
      '..#rrrrrr#..',
      '..rrr##rrr..',
      '##rr#..#rr##',
      '##rr#..#rr##',
      '..rrr##rrr..',
      '..#rrrrrr#..',
      '.###rrrr###.',
      '..#..##..#..',
      '.....##.....',
    ],
    palette: { '#': '#3a0d1a', r: '#ff6a7a' },
  },
  bell: {
    rows: [
      '......##......',
      '.....#LL#.....',
      '.....#LL#.....',
      '....##CC##....',
      '...#CCccLL#...',
      '..#CCccccLL#..',
      '..#CccccccL#..',
      '..#CccccccL#..',
      '..#CccccccL#..',
      '..#CccccccL#..',
      '.#CCccccccLL#.',
      '.#CccccccccL#.',
      '#CCcccccccLLL#',
      '#LLLLLLLLLLLL#',
      '.############.',
      '.....#CC#.....',
      '......##......',
    ],
    palette: { '#': '#0d0a16', L: '#a86a2c', c: '#f2a94a', C: '#ffe7ad' },
  },
  lantern: {
    rows: [
      '....##....',
      '...#LL#...',
      '..######..',
      '..#cCCc#..',
      '..#cCCc#..',
      '..#cCCc#..',
      '..######..',
      '....LL....',
      '....LL....',
      '....LL....',
      '....LL....',
      '....LL....',
      '....LL....',
      '....LL....',
      '....LL....',
      '....LL....',
      '....LL....',
      '...LLLL...',
      '..######..',
    ],
    palette: { '#': '#0d0a16', L: '#6b4a2c', c: '#ffb44d', C: '#ffe7ad' },
  },
  wisp: {
    rows: [
      '...LL...',
      '..LccL..',
      '.LccccL.',
      'LccCCccL',
      'LccCCccL',
      '.LccccL.',
      '..LccL..',
      '...LL...',
    ],
    palette: { L: '#2a6f9e', c: '#63d2ff', C: '#eafcff' },
  },
  lumen: {
    rows: [
      '............',
      '....LLLL....',
      '...LMMMML...',
      '..LMMMMMML..',
      '..LMMMMMML..',
      '..LMMMMMML..',
      '..LMMMMMML..',
      '...LMMMML...',
      '....LLLL....',
      '.....LL.....',
      '....L..L....',
      '.....LL.....',
      '......L.....',
      '.....L......',
      '......L.....',
      '............',
      '.....L......',
      '............',
      '............',
      '............',
    ],
    palette: { L: '#aebcea', M: '#f4f6ff' },
  },
  ally: {
    rows: [
      '....####....',
      '...#LLLL#...',
      '...#L##L#...',
      '....####....',
      '...######...',
      '..#cccccc#..',
      '..#cCcccc#..',
      '..#cccccc#..',
      '..#cccccc#..',
      '..########..',
      '...#cccc#...',
      '...#cccc#...',
      '...#cccc#...',
      '..#cccccc#..',
      '..#cccccc#..',
      '..#cccccc#..',
      '..#cccccc#..',
      '..#cccccc#..',
      '..########..',
      '............',
    ],
    palette: { '#': '#0d0a16', L: '#e9cf9a', c: '#4b6f96', C: '#7fa3c8' },
  },
  altar: {
    rows: [
      '.......##.......',
      '......#cc#......',
      '......#cc#......',
      '.....######.....',
      '....##cccc##....',
      '....#cCcccc#....',
      '....########....',
      '...##########...',
      '..#LLLLLLLLLL#..',
      '..#LddddddddL#..',
      '..#LddddddddL#..',
      '..#LddddddddL#..',
      '..#LddddddddL#..',
      '..#LddddddddL#..',
      '..#LddddddddL#..',
      '..############..',
      '..#LLLLLLLLLL#..',
      '..############..',
    ],
    palette: { '#': '#0d0a16', L: '#6b5a8e', d: '#3a2f52', c: '#ffb44d', C: '#ffe7ad' },
  },
  door: {
    rows: [
      '.....######.....',
      '...##LLLLLL##...',
      '..#LL######LL#..',
      '.#LL#cccccc#LL#.',
      '.#L#cccccccc#L#.',
      '.#L#cCccccCc#L#.',
      '.#L#cccccccc#L#.',
      '.#L#ccCccccC#L#.',
      '.#L#cccccccc#L#.',
      '.#L#cccccccc#L#.',
      '.#L#cccccccc#L#.',
      '.#L#cccccccc#L#.',
      '.#L#cccccccc#L#.',
      '.#L#cccccccc#L#.',
      '.#L#cccccccc#L#.',
      '.#L#cccccccc#L#.',
      '.#LL########LL#.',
      '.#LLLLLLLLLLLL#.',
      '.##############.',
      '................',
    ],
    palette: { '#': '#0d0a16', L: '#7c6bb0', c: '#1b1440', C: '#c9b6ff' },
  },
  gear: {
    rows: [
      '.....####.....',
      '..#..####..#..',
      '.###.####.###.',
      '.############.',
      '.####....####.',
      '####..##..####',
      '####.####.####',
      '####.####.####',
      '####..##..####',
      '.####....####.',
      '.############.',
      '.###.####.###.',
      '..#..####..#..',
      '.....####.....',
    ],
    palette: { '#': '#6d6a92' },
  },
  spark: {
    rows: ['..##..', '.####.', '######', '######', '.####.', '..##..'],
    palette: { '#': '#e8fbff' },
  },
};

/** Size of the great bell, in units, and the row its crown hangs from. */
export const BELL_W = 56;
export const BELL_H = 60;

/**
 * The bell of the tower: cast bronze, old, with its crown, its bands, a frieze that
 * nobody can read any more, and a lip worn by the clapper. One row at a time.
 */
function greatBell(scene: Phaser.Scene): void {
  makeTexture(scene, 'great-bell', BELL_W, BELL_H, (pen) => {
    const mid = BELL_W / 2;
    // Crown: the loops it hangs by.
    for (const [x, w, y, h] of [[mid - 9, 4, 2, 9], [mid - 2, 4, 0, 11], [mid + 5, 4, 2, 9], [mid - 9, 18, 2, 3]]) {
      pen.rect(x - 1, y, w + 2, h, '#1a0d0a');
      pen.rect(x, y + 1, w, h - 1, '#a8682e');
      pen.rect(x, y + 1, 1, h - 1, '#f0bd6a');
    }
    const RAMP = ['#3a1c12', '#5c2f18', '#834823', '#a8682e', '#c98a3c', '#e6ae56', '#fbd88c', '#fff0c4'];
    const top = 11;
    const rows = BELL_H - top - 1;
    for (let row = 0; row < rows; row += 1) {
      const t = row / (rows - 1);
      // Shoulder, a straight waist, and the flare of the lip.
      const shoulder = Math.min(1, Math.sqrt(t / 0.13));
      const half = Math.round((11 + 4.5 * Math.min(1, t / 0.5)) * shoulder + 11 * Math.max(0, (t - 0.5) / 0.5) ** 2.1);
      const y = top + row;
      pen.rect(mid - half - 1, y, half * 2 + 2, 1, '#1a0d0a');
      for (let x = -half; x < half; x += 1) {
        const u = (x + 0.5) / half;
        // Light from the left, a soft second one from the right, and the round between.
        let light = 0.36 + 0.62 * Math.exp(-(((u + 0.42) / 0.24) ** 2)) + 0.2 * Math.exp(-(((u - 0.74) / 0.14) ** 2)) - 0.3 * Math.max(0, u) - 0.24 * Math.max(0, -u - 0.72) * 3;
        const band = [0.13, 0.17, 0.46, 0.5, 0.76, 0.8, 0.95].some((at) => Math.abs(t - at) < 0.011);
        if (band) light += 0.22;
        if ([0.15, 0.48, 0.78].some((at) => Math.abs(t - at) < 0.013)) light -= 0.22;
        // The frieze: letters worn by the hands and the rain.
        if (t > 0.24 && t < 0.38 && (x + 40) % 5 < 3 && ((x * 7 + row * 3) % 5 !== 0) && ((Math.floor((x + 40) / 5) * 3 + row) % 4 !== 0)) light -= 0.16;
        // A ring of small moons over the lip.
        if (t > 0.6 && t < 0.69) {
          const c = ((x + 60) % 10) - 5;
          const r = (t - 0.645) * 48;
          if (c * c + r * r < 7) light += 0.26;
        }
        const step = Math.max(0, Math.min(RAMP.length - 1, Math.floor(light * RAMP.length + ((x + row) % 2 ? 0.22 : -0.22))));
        pen.px(mid + x, y, RAMP[step]);
        // Patina, where the rain runs.
        if ((x * 13 + row * 7) % 61 === 0 && t > 0.2) pen.px(mid + x, y, '#5f9a86');
        if (t > 0.5 && (x * 5 + row) % 47 === 0) pen.px(mid + x, y, '#3f6f66');
      }
    }
    pen.rect(mid - 27, BELL_H - 1, 54, 1, '#1a0d0a');
  });
  makeTexture(scene, 'clapper', 10, 30, (pen) => {
    pen.rect(4, 0, 2, 20, '#2a1a16');
    pen.rect(4, 0, 1, 20, '#5a3a2a');
    pen.rect(2, 18, 6, 9, '#1a0d0a');
    pen.rect(3, 18, 4, 8, '#6a4226');
    pen.rect(3, 19, 1, 5, '#b07a44');
    pen.rect(4, 27, 2, 3, '#3a2418');
  });
  // The yoke: an old beam with its irons.
  makeTexture(scene, 'yoke', 72, 14, (pen) => {
    pen.rect(0, 3, 72, 9, '#150c10');
    pen.rect(1, 4, 70, 7, '#4a2e22');
    pen.rect(1, 4, 70, 1, '#7a5238');
    for (let x = 4; x < 70; x += 7) pen.rect(x, 6 + (x % 3), 5, 1, '#36201a');
    for (const x of [14, 33, 53]) {
      pen.rect(x, 1, 6, 13, '#120e18');
      pen.rect(x + 1, 2, 1, 11, '#4a4660');
    }
  });
}

/** A colour taken most of the way to pale gold, keeping its light and shade. */
function warm(color: string): string {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  const shade = (r + g + b) / 765;
  return `#${[[226, 255], [184, 248], [112, 214]].map(([low, high]) => Math.round(low + (high - low) * shade).toString(16).padStart(2, '0')).join('')}`;
}

export function makeProps(scene: Phaser.Scene): void {
  for (const [key, spec] of Object.entries(SPRITES)) {
    const width = Math.max(...spec.rows.map((row) => row.length));
    makeTexture(scene, key, width, spec.rows.length, (pen) => {
      pen.rows(spec.rows, spec.palette);
    });
  }

  // What the light leaves of each enemy: the same figure, in a body of pale gold.
  for (const key of ['walker', 'charger', 'stalker', 'stalker-up', 'stalker-seat', 'turncoat', 'wisp', 'seeker'] as const) {
    const { rows, palette } = SPRITES[key];
    const light = Object.fromEntries(Object.entries(palette).map(([char, color]) => [char, char === '#' ? '#a8793a' : warm(color)]));
    makeTexture(scene, `${key}-lit`, Math.max(...rows.map((row) => row.length)), rows.length, (pen) => {
      pen.rows(rows, light);
    });
  }

  greatBell(scene);

  // The gear is drawn by hand because a string would be unreadable at this size.
  makeTexture(scene, 'gear', 16, 16, (pen) => {
    pen.rect(2, 0, 3, 3, '#6d6a92');
    pen.rect(11, 0, 3, 3, '#6d6a92');
    pen.rect(0, 2, 3, 3, '#6d6a92');
    pen.rect(13, 2, 3, 3, '#6d6a92');
    pen.rect(2, 13, 3, 3, '#6d6a92');
    pen.rect(11, 13, 3, 3, '#6d6a92');
    pen.rect(0, 11, 3, 3, '#6d6a92');
    pen.rect(13, 11, 3, 3, '#6d6a92');
    pen.rect(3, 3, 10, 10, '#4b4770');
    pen.rect(4, 4, 8, 8, '#3a3660');
    pen.rect(6, 6, 4, 4, '#1a1730');
    pen.rect(7, 7, 2, 2, '#8b86b8');
    pen.rect(4, 4, 8, 1, '#7d78a8');
  });

  // A soft radial glow, used for lights and for the astral aura.
  makeRawTexture(scene, 'glow', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.42)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  });

  // The sphere is light, not glass: a glow that thickens towards the edge...
  makeRawTexture(scene, 'sphere', 512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, 'rgba(120,200,255,0.1)');
    g.addColorStop(0.55, 'rgba(120,200,255,0.03)');
    g.addColorStop(0.82, 'rgba(130,210,255,0.16)');
    g.addColorStop(0.93, 'rgba(170,230,255,0.4)');
    g.addColorStop(1, 'rgba(150,220,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  });

  // ...and ether: soft wisps that drift inside it, gone before the edge.
  makeRawTexture(scene, 'aether', 512, 512, (ctx) => {
    const rng = mulberry32(77);
    for (let wisp = 0; wisp < 26; wisp += 1) {
      const radius = 70 + Math.sqrt(rng()) * 165;
      const start = rng() * Math.PI * 2;
      const violet = rng() > 0.65;
      for (let i = 0; i < 24; i += 1) {
        const a = start + i * 0.035;
        const r = radius + Math.sin(i / 5 + wisp) * 10;
        const size = 26 * Math.sin((Math.PI * (i + 1)) / 25) + 4;
        const x = 256 + Math.cos(a) * r;
        const y = 256 + Math.sin(a) * r;
        const puff = ctx.createRadialGradient(x, y, 0, x, y, size);
        puff.addColorStop(0, violet ? 'rgba(190,150,255,0.05)' : 'rgba(150,225,255,0.06)');
        puff.addColorStop(1, 'rgba(150,200,255,0)');
        ctx.fillStyle = puff;
        ctx.fillRect(x - size, y - size, size * 2, size * 2);
      }
    }
    const fade = ctx.createRadialGradient(256, 256, 190, 256, 256, 256);
    fade.addColorStop(0, 'rgba(0,0,0,1)');
    fade.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 512, 512);
    ctx.globalCompositeOperation = 'source-over';
  });

  // Life: three of these, always.
  makeTexture(scene, 'heart', 7, 6, (pen) => {
    pen.rows(
      ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'],
      { '#': '#e04a60' }
    );
    pen.px(1, 1, '#ff9fae');
    pen.px(2, 1, '#ff9fae');
    pen.px(3, 2, '#ffd3da');
  });

  makeRawTexture(scene, 'fog', 256, 128, (ctx) => {
    const g = ctx.createRadialGradient(128, 64, 8, 128, 64, 118);
    g.addColorStop(0, 'rgba(150,190,255,0.55)');
    g.addColorStop(0.6, 'rgba(90,130,220,0.22)');
    g.addColorStop(1, 'rgba(40,60,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
  });
}

// ---------------------------------------------------------------------------
// The hero: parametric, so a new character is a palette and six numbers
// ---------------------------------------------------------------------------

export const HERO_W = 16;
export const HERO_H = 24;

export function characterKey(id: string, pose: Pose): string {
  return `hero-${id}-${pose}`;
}

function drawHero(pen: Pen, p: CharPalette, pose: Pose): void {
  const walking = pose === 'walkA' || pose === 'walkB';
  const bob = pose === 'crouch' ? 5 : pose === 'walkA' ? 1 : 0;
  const legFront = pose === 'walkA' ? 5 : pose === 'walkB' ? 4 : 5;
  const legBack = pose === 'walkA' ? 4 : pose === 'walkB' ? 5 : 5;

  // Cloak, drawn behind everything and flaring towards the floor.
  for (let y = 8 + bob; y < 21; y += 1) {
    const spread = Math.min(4, Math.floor((y - 8 - (pose === 'crouch' ? 3 : 0)) / 3));
    pen.rect(8 - spread, y, 2 * spread, 1, p.clothDark);
  }
  pen.rect(3 + bob, 9, 2, 9, p.clothDark);

  // Legs.
  if (pose === 'jump') {
    pen.rect(5, 18, 2, 4, p.cloth);
    pen.rect(9, 19, 2, 3, p.cloth);
    pen.rect(5, 22, 3, 1, INK);
    pen.rect(9, 22, 3, 1, INK);
  } else if (pose === 'crouch') {
    pen.rect(3, 22, 4, 1, INK);
    pen.rect(9, 22, 4, 1, INK);
  } else if (pose === 'fall') {
    pen.rect(5, 18, 2, 4, p.cloth);
    pen.rect(9, 18, 2, 4, p.cloth);
    pen.rect(4, 22, 3, 1, INK);
    pen.rect(9, 22, 3, 1, INK);
  } else {
    pen.rect(5, 18, 2, legBack, p.cloth);
    pen.rect(9, 18, 2, legFront, p.cloth);
    pen.rect(4, 18 + legBack, 3, 1, INK);
    pen.rect(9, 18 + legFront, 3, 1, INK);
  }

  // Torso and belt.
  pen.rect(5, 8 + bob, 6, 9, p.cloth);
  pen.rect(5, 8 + bob, 6, 1, p.trim);
  pen.rect(5, 15 + bob, 6, 1, p.trim);
  pen.rect(6, 10 + bob, 1, 4, p.clothDark);
  pen.rect(9, 10 + bob, 1, 4, p.clothDark);

  // Arms.
  if (pose === 'jump') {
    pen.rect(3, 7, 2, 5, p.cloth);
    pen.rect(11, 7, 2, 5, p.cloth);
    pen.px(3, 7, p.skin);
    pen.px(12, 7, p.skin);
  } else if (walking) {
    const swing = pose === 'walkA' ? 1 : -1;
    pen.rect(3, 9 + swing, 2, 5, p.cloth);
    pen.rect(11, 9 - swing, 2, 5, p.cloth);
    pen.px(3, 13 + swing, p.skin);
    pen.px(12, 13 - swing, p.skin);
  } else {
    pen.rect(3, 9 + bob, 2, 5, p.cloth);
    pen.rect(11, 9 + bob, 2, 5, p.cloth);
    pen.px(3, 13 + bob, p.skin);
    pen.px(12, 13 + bob, p.skin);
  }

  // Head.
  pen.rect(5, 2 + bob, 6, 7, p.skin);
  pen.rect(6, 1 + bob, 4, 1, p.skin);
  pen.rect(6, 9 + bob, 4, 1, p.skin);
  pen.rect(4, 3 + bob, 1, 4, p.skin);
  pen.px(9, 5 + bob, p.eye);

  // Hair: the silhouette is what tells the three of them apart.
  pen.rect(5, 0 + bob, 6, 3, p.hair);
  pen.rect(4, 2 + bob, 2, 4, p.hair);
  pen.rect(10, 1 + bob, 2, 3, p.hair);
  pen.rect(5, 0 + bob, 3, 1, p.hairLight);
  pen.rect(11, 2 + bob, 1, 3, p.hairDark);

  // A couple of pixels of highlight, so the character is not a flat blob.
  pen.px(6, 12 + bob, p.hairLight);
  pen.px(9, 7 + bob, p.hairLight);
}

export function buildCharacterTextures(
  scene: Phaser.Scene,
  id: string,
  palette: CharPalette
): Record<Pose, string> {
  const poses: Pose[] = ['idle', 'walkA', 'walkB', 'jump', 'fall', 'crouch'];
  const out = {} as Record<Pose, string>;
  for (const pose of poses) {
    out[pose] = makeTexture(scene, characterKey(id, pose), HERO_W, HERO_H, (pen) =>
      drawHero(pen, palette, pose)
    );
  }
  makeAstralTextures(scene, id);
  return out;
}

export function astralKey(id: string): string {
  return `astral-${id}`;
}

/** The poses of the astral: standing, its two steps, and its legs trailing in flight. */
const ASTRAL_POSES = ['idle', 'walkA', 'walkB', 'jump'] as const;
export type AstralPose = (typeof ASTRAL_POSES)[number];

export function astralPose(id: string, pose: AstralPose): string {
  return pose === 'idle' ? astralKey(id) : `${astralKey(id)}-${pose}`;
}

/**
 * The astral body: the same person, whole, with legs that turn into light on the way
 * down, inside an aura that hangs under them like a tail.
 */
function makeAstralTextures(scene: Phaser.Scene, id: string): void {
  const w = HERO_W * UNIT;
  const h = HERO_H * UNIT;
  for (const pose of ASTRAL_POSES) {
    const source = scene.textures.get(characterKey(id, pose)).getSourceImage() as HTMLCanvasElement;
    makeRawTexture(scene, astralPose(id, pose), w, h + 16, (ctx) => {
      // The legs, as light: their own shape in cyan, fading towards the feet.
      ctx.drawImage(source, 0, 30, w, h - 30, 0, 30, w, h - 30);
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(96,190,255,0.42)';
      ctx.fillRect(0, 30, w, h - 30);
      ctx.globalCompositeOperation = 'destination-in';
      const fade = ctx.createLinearGradient(0, 30, 0, h + 4);
      fade.addColorStop(0, 'rgba(0,0,0,1)');
      fade.addColorStop(0.65, 'rgba(0,0,0,0.95)');
      fade.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, h + 16);
      // The aura behind everything.
      ctx.globalCompositeOperation = 'destination-over';
      const tail = ctx.createLinearGradient(0, 24, 0, h + 16);
      tail.addColorStop(0, 'rgba(168,236,255,0.34)');
      tail.addColorStop(0.6, 'rgba(140,210,255,0.2)');
      tail.addColorStop(1, 'rgba(120,190,255,0)');
      ctx.fillStyle = tail;
      ctx.beginPath();
      ctx.moveTo(6, 26);
      ctx.quadraticCurveTo(3, 50, w / 2 - 2, h + 16);
      ctx.quadraticCurveTo(w - 3, 50, w - 6, 26);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(source, 0, 0, w, 31, 0, 0, w, 31);
    });
  }
}
