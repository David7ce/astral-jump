/**
 * Prototype of the thread, one room, outside the game. It only exists in the
 * `lab` build and in development.
 */
import { parseTemplate } from '../content/level';
import type { LevelDef } from '../types';

/** Length of the thread, in tiles. */
export const LAB_THREAD = 6;
/** Times SHIFT can be used before finding a lantern. */
export const LAB_CHARGES = 3;

export const LAB_LEVEL: LevelDef = {
  id: 'lab',
  name: { es: 'El hilo', en: 'The thread' },
  map: parseTemplate(`
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..............W...........................WW...................
    .........W..........===.W.................==........WW...................
    .........W..............W...........................WW...................
    ..P..n...W..............W...n....................n..WW..............D....
    #######################################........##########################
    #######################################........##########################
    #######################################........##########################
    #######################################........##########################
  `),
  objects: [
    {
      type: 'ally',
      tx: 5,
      ty: 15,
      name: 'Lumen',
      lines: {
        es: [
          'Mira tu hilo. Es lo que te deja volver.',
          'Yo solté el mío para llegar más lejos. Llegué. Pero ya no tengo a dónde volver.',
          'Tienes tres salidas. Cada farol te las devuelve.',
        ],
        en: [
          'Look at your thread. It is what lets you come back.',
          'I let go of mine to get further. I did. But there is nowhere left to come back to.',
          'You can leave three times. Every lantern gives them back.',
        ],
      },
    },
    {
      type: 'ally',
      tx: 28,
      ty: 15,
      name: 'Oria',
      lines: {
        es: [
          'Los que acechan tu cuerpo fueron personas. Buscan uno vacío para volver.',
          'No los odies. La luz (E) solo los duerme.',
        ],
        en: [
          'Those who stalk your body were people. They want an empty one to come back to.',
          'Do not hate them. The light (E) only puts them to sleep.',
        ],
      },
    },
    {
      type: 'ally',
      tx: 49,
      ty: 15,
      name: 'Sella',
      lines: {
        es: ['Detrás de este muro vive tu eco. Hace lo mismo que tú, un instante después.', 'No te quedes quieto.'],
        en: ['Your echo lives behind this wall. It does what you do, a moment later.', 'Do not stand still.'],
      },
    },
  ],
};

export const LAB = {
  anchors: [
    { tx: 3, ty: 15 },
    { tx: 12, ty: 15 },
    { tx: 26, ty: 15 },
    { tx: 36, ty: 15 },
    { tx: 42, ty: 12 },
    { tx: 47, ty: 15 },
    { tx: 55, ty: 15 },
    { tx: 64, ty: 15 },
  ],
  plates: [
    { tx: 31, ty: 15, gate: 'a' },
    { tx: 59, ty: 15, gate: 'b' },
  ],
  gates: [
    { tx: 34, id: 'a' },
    { tx: 62, id: 'b' },
  ],
  /** They go up and down across the thread; `period` in seconds. */
  cutters: [
    { tx: 40, from: 8, to: 15, period: 3.2 },
    { tx: 45, from: 8, to: 15, period: 2.6 },
    { tx: 63, from: 9, to: 15, period: 3 },
  ],
  /** They walk to the body when it is left alone. `E` puts them to sleep. */
  hunters: [
    { tx: 15, from: 14, to: 23, speed: 46 },
    { tx: 58, from: 57, to: 61, speed: 30 },
  ],
  /** Inside this stretch the echo follows the astral, `delay` seconds behind. */
  echo: { from: 49, to: 57, delay: 0.9 },
  /** Where the body is expected to wait, and the anchor it reaches from there. */
  route: [
    [[8, 15], [12, 15]],
    [[22, 12], [26, 15]],
    [[31, 15], [36, 15]],
    [[38, 15], [42, 12]],
    [[43, 12], [47, 15]],
    [[51, 15], [55, 15]],
    [[59, 15], [64, 15]],
  ],
  signs: [
    { tx: 7, es: 'Suelta SHIFT junto a un farol y tu cuerpo irá a él', en: 'Let go of SHIFT by a lantern and your body goes there' },
    { tx: 14, es: 'E: luz. Duerme a quien acecha tu cuerpo', en: 'E: light. It puts to sleep what stalks your body' },
    { tx: 30, es: 'Tu cuerpo pesa', en: 'Your body has weight' },
    { tx: 37, es: 'Lo que cruza el hilo, lo corta', en: 'Whatever crosses the thread cuts it' },
  ],
} as const;
