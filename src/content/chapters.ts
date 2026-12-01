/**
 * The game is data: chapters hold story, a music theme and their levels; a level
 * is an ASCII map plus a handful of objects. A new chapter is one more object in
 * this array and no scene changes.
 *
 * Tiles: `.` empty · `#` ground · `W` wall (material only) · `=` ledge (both
 * worlds) · `~` astral slab (astral only) · `V` veil (stops the astral only) · `^` spikes · `P` spawn · `D` door ·
 * `S` save altar · `p` energy potion · `*` shard · `e` walker ·
 * `w` wisp · `n` ally · `c` charger · `h` stalker · `k` seeker · `g` turncoat ·
 * `L` lantern.
 */
import type { ChapterDef, LevelDef, Localized } from '../types';
import { parseLevel, parseTemplate } from './level';
import { TOWER_LEVELS } from './tower';

const map = parseTemplate;
const name = (es: string, en: string): Localized => ({ es, en });

export const CHAPTERS: readonly ChapterDef[] = [
  {
    id: 'threshold',
    name: name('El umbral', 'The threshold'),
    subtitle: name('donde el cuerpo deja de mandar', 'where the body stops deciding'),
    story: {
      es: [
        'La torre parece vacía. El atardecer que ves es el último que recuerdas.',
        'Tu cuerpo no cruza muros. Tú sí.',
        'Ahí se queda, quieto. No lo has perdido: te sigue.',
      ],
      en: [
        'The tower looks empty. The sunset you see is the last one you remember.',
        'Your body cannot cross walls. You can.',
        'There it stays, still. You have not lost it: it follows you.',
      ],
    },
    outro: {
      es: [
        'Crees que nadie te ha visto.',
        'Subiste igual.',
      ],
      en: [
        'You think nobody saw you.',
        'You climbed anyway.',
      ],
    },
    theme: 'threshold',
    levels: [
      {
        id: '1-1',
        name: name('El muro que no estaba', 'The wall that was not there'),
        map: map(`
          .....................WW.......
          .....................WW.......
          .....................WW.......
          .....................WW.......
          .....................WW.......
          .....................WW.......
          .....................WW.......
          .....................WW.......
          .....................WW.......
          .....................WW.......
          ...............*.....WW.......
          ..............====...WW.......
          ..........p..........WW.......................
          ........====.........WW.....................===
          .....................WW.......
          ...P..S..............WW....n.........^^..........D..
          #############################~~~.~~#####################
          #############################......#####################
          #############################......#####################
          #############################......#####################
        `),
        objects: [
          { type: 'sign', tx: 17, text: name('Mantén SHIFT para salir del cuerpo', 'Hold SHIFT to leave your body') },
          {
            type: 'ally',
            tx: 27,
            ty: 15,
            name: 'Lumen',
            astral: true,
            lines: {
              es: ['Cuando no sepas qué es luz, mira a quién alumbra.'],
              en: ['When you cannot tell what is light, look at who it shines on.'],
            },
          },
        ],
      },
      {
        id: '1-2',
        name: name('El mecanismo dormido', 'The sleeping mechanism'),
        map: map(`
          .
          .
          .
          .
          .
          .
          .
          .
          .
          .
          .
          .
          ............................................*
          ...........................................===
          .
          ..P........S............^^..p.e....................D.
          ##############.........###########............##########
          ##############.........###########............##########
          ##############.........###########............##########
          ##############.........###########............##########
        `),
        objects: [
          { type: 'mover', tx: 14, ty: 14, axis: 'x', distance: 7, period: 7, length: 3 },
          { type: 'mover', tx: 35, ty: 14, axis: 'x', distance: 7, period: 7, length: 3 },
        ],
      },
    ],
  },
  {
    id: 'wheels',
    name: name('Las ruedas', 'The wheels'),
    subtitle: name('donde todo se repite', 'where everything repeats'),
    story: {
      es: [
        'Aquí nadie habla. Solo se oye el tictac.',
        'Ven tu cuerpo cuando lo dejas. Creen que está vacío.',
        'Tu luz no les quema. Les pregunta.',
      ],
      en: [
        'Nobody speaks here. There is only the ticking.',
        'They see your body when you leave it. They think it is empty.',
        'Your light does not burn them. It asks.',
      ],
    },
    outro: {
      es: [
        'Las ruedas se paran, y con ellas el tictac.',
        'En el silencio, oyes tus propios pasos. Y otros, más lejos.',
      ],
      en: [
        'The wheels stop, and the ticking with them.',
        'In the silence, you hear your own steps. And others, further off.',
      ],
    },
    theme: 'wheels',
    levels: [
      {
        id: '2-1',
        name: name('Dos vueltas', 'Two turns'),
        map: map(`
          .
          .
          .
          .
          .
          .
          .
          .
          .
          .
          .
          ................................*
          ..........................................w
          .
          .
          ..P.....S................e..............p...^^......D.
          ###########..........#######..........#########.....####
          ###########..........#######..........#########.....####
          ###########..........#######..........#########.....####
          ###########..........#######..........#########.....####
        `),
        objects: [
          { type: 'spinner', tx: 15, ty: 13, radius: 2.6, pads: 4, period: 7 },
          { type: 'spinner', tx: 32, ty: 13, radius: 2.6, pads: 4, period: -8 },
          { type: 'mover', tx: 47, ty: 15, axis: 'x', distance: 4, period: 5, length: 2 },
          { type: 'sign', tx: 5, text: name('E: ilumina a quien esté cerca, y no te hará daño', 'E: shine on whoever is near, and they will not hurt you') },
        ],
      },
      {
        id: '2-2',
        name: name('El pozo', 'The well'),
        map: map(`
          .
          .
          .
          .
          .............................................c..D..
          ........................................===============
          ........................WW......w....*
          ........................WW........====
          .....................S..WW.....
          ....................====WW.=====
          ................*
          ...............p
          .............====
          .
          .
          ......====
          ..P
          ##############
          ##############
          ##############
        `),
        objects: [
          { type: 'sign', tx: 37, text: name('El embestidor avisa antes de correr: salta', 'The charger warns before it runs: jump') },
        ],
      },
    ],
  },
  {
    id: 'tower',
    name: name('La torre astral', 'The astral tower'),
    subtitle: name('donde el cuerpo se queda', 'where the body stays behind'),
    story: {
      es: [
        'Un cordón de oro te ata al cuerpo, que ya no te sigue.',
        'En la escalera hay faroles. Alguien los dejó y siguió subiendo.',
        'Solo hay suelo donde otro se paró a pensar en ti.',
      ],
      en: [
        'A golden cord ties you to your body, which no longer follows.',
        'There are lanterns on the stair. Someone left them and kept climbing.',
        'There is ground only where someone stopped to think of you.',
      ],
    },
    outro: {
      es: [],
      en: [],
    },
    theme: 'tower',
    levels: TOWER_LEVELS,
  },
  {
    id: 'attic',
    name: name('El ático', 'The attic'),
    subtitle: name('donde no hace falta traer nada', 'where you need bring nothing'),
    bonus: true,
    story: {
      es: [
        'Solo se abre a quien ha soltado las nueve.',
        'Aquí ya no queda nada que soltar.',
      ],
      en: [
        'It only opens for those who have let go of all nine.',
        'There is nothing left here to let go of.',
      ],
    },
    outro: {
      es: [
        'Lumen no está en el libro.',
        'Dicen que dio su nombre a alguien que lo necesitaba.',
      ],
      en: [
        'Lumen is not in the book.',
        'They say Lumen gave that name to someone who needed it.',
      ],
    },
    theme: 'finale',
    levels: [
      {
        id: '4-1',
        name: name('La habitación de los nombres', 'The room of names'),
        map: map(`
          ........................................................
          ........................................................
          ........................................................
          ........................................................
          ........................................................
          ...................................................D....
          ...........................................n...=========
          ..........................................====..........
          ....................................k...................
          .................WW..................====...............
          .................WW.....................................
          .................WW.............====....................
          .................WW.....................................
          .................WW........====.........................
          .................WW.....................................
          ...P...S...n.....WW.....^^^....p........................
          ########################################################
          ########################################################
          ########################################################
          ########################################################
        `),
        objects: [
          {
            type: 'ally',
            tx: 11,
            ty: 15,
            name: 'El Archivista',
            nameEn: 'The Archivist',
            gift: 35,
            lines: {
              es: [
                'Anoto a quien sube, no a quien llega.',
                'No has traído nada. Por eso pesabas tan poco.',
              ],
              en: [
                'I write down who climbs, not who arrives.',
                'You brought nothing. That is why you weighed so little.',
              ],
            },
          },
          {
            type: 'ally',
            tx: 43,
            ty: 6,
            name: 'El Archivista',
            nameEn: 'The Archivist',
            again: true,
            gift: 60,
            lines: {
              es: ['Aquí está tu farol.', '{name}'],
              en: ['Here is your lantern.', '{name}'],
            },
          },
        ],
      },
    ],
  },
];

/**
 * The third room of each main chapter is a wide side-scrolling passage. They are
 * appended after the original rooms so saved chapter/level indices and shard
 * coordinates stay valid. Chapter 3 keeps all of its rooms in `tower.ts`.
 */
CHAPTERS[0].levels.push({
  id: '1-3',
  name: name('La galería rota', 'The broken gallery'),
  map: map(`
                ....................................V...........................................
                ....................................V...........................................
                ....................................V...........................................
                ....................................V...........................................
                ....................................V...........................................
                ....................................V...........................................
                ....................................V...........................................
                ....................................V...........................................
                ....................................V...........................................
                ....................................V........................w..................
                ....................................V.......=====......WW.......................
                ................WW..................V..................WW.......................
                ................WW..................V..........w.......WW.........w.............
                ................WW..................V.=====............WW.=======...............
                ................WW..................V..................WW.......................
                ..P...S....p....WW...e.............pV.............e....WW..^^^^^....e.....eD....
                ##########################~~~~~~################################################
                ##########################......################################################
                ##########################......################################################
                ##########################......################################################
  `),
  objects: [],
});

CHAPTERS[1].levels.push({
  id: '2-3',
  name: name('El corredor de las horas', 'The corridor of hours'),
  map: map(`
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                ...............................................V................................
                .......................WW......................Vw.....w.........................
                .......................WW...................w..V.......................w........
                .......................WW......................V.............=====..............
                .......................WW......................V................................
                ..P...S..p.............WW..e.............p.h...V..............^^^...c.....eD....
                ###########..........########..........############~~~~~~~######################
                ###########..........########..........############.......######################
                ###########..........########..........############.......######################
                ###########..........########..........############.......######################
  `),
  objects: [
    { type: 'mover', tx: 11, ty: 14, axis: 'x', distance: 6, period: 6, length: 3 },
    { type: 'spinner', tx: 34, ty: 13, radius: 2.6, pads: 4, period: 7 },
    { type: 'sign', tx: 38, text: name('El acechador camina hacia tu cuerpo cuando lo dejas solo', 'The stalker walks to your body when you leave it alone') },
  ],
});

/**
 * Fourth rooms: the veils. A veil is the opposite of a wall, so these rooms ask
 * for the body and for the astral in turns. Appended for the same reason as the
 * passages: saved indices and shard coordinates stay valid.
 */
CHAPTERS[0].levels.push({
  id: '1-4',
  name: name('Detrás del velo', 'Behind the veil'),
  map: map(`
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V......w............WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW.......w......V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..............V.......WW....V.....WW..............V...................WW........
    ..P...S....p..V.......WW....V..ep.WW.p.........p..V..^^^^^^^^.....e...WW...D....
    ########################################~~~~~~##################################
    ########################################......##################################
    ########################################......##################################
    ########################################......##################################
  `),
  objects: [],
});

CHAPTERS[1].levels.push({
  id: '2-4',
  name: name('El contrapeso', 'The counterweight'),
  map: map(`
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V...........w.V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WWw.....V.......
    ...................V.............WWw..V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ...................V.............WW...V.............V...........WW......V.......
    ..P...S............V..........p.hWW...V..c..........V........p..WW.e.^^.V...D...
    ##########.........V........#################.......V......#####################
    ##########.........V........#################.......V......#####################
    ##########.........V........#################.......V......#####################
    ##########.........V........#################.......V......#####################
  `),
  objects: [
    { type: 'sign', tx: 28, text: name('Ilumínalo antes de dejar tu cuerpo', 'Shine on it before you leave your body') },
    { type: 'mover', tx: 10, ty: 16, axis: 'x', distance: 15, period: 6.5, length: 3 },
    { type: 'mover', tx: 45, ty: 16, axis: 'x', distance: 11, period: 5, length: 3 },
  ],
});

export const ENDING = {
  es: ['Vine a buscar algo.', 'Dejé una luz.'],
  en: ['I came looking for something.', 'I left a light.'],
};

export function levels(): LevelDef[] {
  return CHAPTERS.flatMap((chapter) => chapter.levels);
}

export function totalShards(): number {
  let total = 0;
  for (const level of levels()) {
    for (const row of level.map) total += [...row].filter((char) => char === '*').length;
  }
  return total;
}

/** Every shard id in the game, used by the attic run, which starts with them. */
export function shardIds(): string[] {
  return levels().flatMap((level) =>
    parseLevel(level)
      .spawns.filter((spawn) => spawn.kind === 'shard')
      .map((spawn) => spawn.id)
  );
}
