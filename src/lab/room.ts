/**
 * Prototype of the thread, one room, outside the game. It only exists in the
 * `lab` build and in development.
 */
import { parseTemplate } from '../content/level';
import type { LevelDef } from '../types';

/** Length of the thread, in tiles. */
export const LAB_THREAD = 9;

export const LAB_LEVEL: LevelDef = {
  id: 'lab',
  name: { es: 'El hilo', en: 'The thread' },
  map: parseTemplate(`
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW.................................................
    ........WW...............WW...................==............................
    ........WW..........===..WW.................................................
    ........WW...............WW.................................................
    ..P.....WW........e......WW.............................e..............D....
    ###############.#######.##################..........##.####.################
    ###############.#######.##################..........##.####.################
    ###############.#######.##################..........##.####.################
    ###############.#######.##################..........##.####.################
  `),
  objects: [],
};

export const LAB = {
  anchors: [
    { tx: 12, ty: 15 },
    { tx: 28, ty: 15 },
    { tx: 39, ty: 15 },
    { tx: 46, ty: 11 },
    { tx: 53, ty: 15 },
    { tx: 64, ty: 15 },
  ],
  plates: [
    { tx: 31, ty: 15, gate: 'a' },
    { tx: 57, ty: 15, gate: 'b' },
  ],
  gates: [
    { tx: 36, id: 'a' },
    { tx: 60, id: 'b' },
  ],
  /** They go up and down across the thread; `period` in seconds. */
  cutters: [
    { tx: 44, from: 8, to: 15, period: 3.4 },
    { tx: 50, from: 8, to: 15, period: 2.8 },
  ],
  /** Where the body is expected to wait, and the anchor it reaches from there. */
  route: [
    [[7, 15], [12, 15]],
    [[21, 12], [28, 15]],
    [[31, 15], [39, 15]],
    [[41, 15], [46, 11]],
    [[46, 11], [53, 15]],
    [[57, 15], [64, 15]],
  ],
  signs: [
    { tx: 4, es: 'El hilo es corto. Suelta SHIFT junto a un farol y tu cuerpo irá a él.', en: 'The thread is short. Let go of SHIFT by a lantern and your body goes there.' },
    { tx: 17, es: 'Tu cuerpo se queda solo. Escóndelo arriba.', en: 'Your body is left alone. Hide it up there.' },
    { tx: 30, es: 'Tu cuerpo pesa.', en: 'Your body has weight.' },
    { tx: 40, es: 'Lo que cruza el hilo, lo corta.', en: 'Whatever crosses the thread cuts it.' },
  ],
} as const;
