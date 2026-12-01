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
        'La torre se paró a medianoche y nadie dentro ha vuelto a soñar.',
        'Tu cuerpo no puede cruzar sus muros. Tu cuerpo astral, sí.',
        'Mantén SHIFT para proyectarte: el tiempo se ralentiza y el mundo se vuelve astral.',
      ],
      en: [
        'The tower stopped at midnight and nobody inside has dreamed since.',
        'Your body cannot cross its walls. Your astral self can.',
        'Hold SHIFT to project: time slows down and the world turns astral.',
      ],
    },
    outro: {
      es: [
        'La primera puerta cede.',
        'Arriba, algo de latón gira sin descanso y cuenta un tiempo que ya no existe.',
      ],
      en: [
        'The first door gives way.',
        'Above, something brass turns without rest, counting a time that no longer is.',
      ],
    },
    theme: 'threshold',
    levels: [
      {
        id: '1-1',
        name: name('El muro que no estaba', 'The wall that was not there'),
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
          ...............*
          ..............====
          ..........p..........WW.......................
          ........====.........WW.....................===
          .....................WW
          ...P..S..............WW..............^^..........D..
          #############################~~~.~~#####################
          #############################......#####################
          #############################......#####################
          #############################......#####################
        `),
        objects: [],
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
    subtitle: name('el tiempo que la torre perdió', 'the time the tower lost'),
    story: {
      es: [
        'Las ruedas de latón miden el tiempo que la torre perdió.',
        'Los que se quedaron aquí ven tu cuerpo cuando lo dejas vacío.',
        'Las pociones sostienen la proyección. Las esquirlas, la memoria.',
      ],
      en: [
        'The brass wheels measure the time the tower lost.',
        'Those who stayed here see your body when you leave it empty.',
        'Potions hold the projection up. Shards, your memory.',
      ],
    },
    outro: {
      es: [
        'El mecanismo se detiene por primera vez en años.',
        'La torre respira, y tú también.',
      ],
      en: ['The mechanism stops for the first time in years.', 'The tower breathes, and so do you.'],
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
          { type: 'sign', tx: 5, text: name('E: ilumina a quien camina delante de ti, y no te hará daño', 'E: shine on whoever walks ahead of you, and it will not hurt you') },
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
    subtitle: name('lo que dejaron encendido los demás', 'what the others left burning'),
    story: {
      es: [
        'En lo alto, la puerta astral espera a quien recuerde su nombre.',
        'No subes sin compañía: otros proyectores dejaron faroles encendidos en la escalera.',
        'Aquí un cordón de oro te ata al cuerpo: solo un farol puede llevarlo más lejos.',
      ],
      en: [
        'At the top, the astral door waits for whoever remembers its name.',
        'You are not alone: other projectors left lanterns burning on the stair.',
        'Here a golden cord ties you to your body: only a lantern can take it further.',
      ],
    },
    outro: {
      es: ['La puerta se abre hacia dentro.', 'Y amanece.'],
      en: ['The door opens inwards.', 'And the sun comes up.'],
    },
    theme: 'tower',
    levels: TOWER_LEVELS,
  },
  {
    id: 'attic',
    name: name('El ático', 'The attic'),
    subtitle: name('donde la torre guarda lo que olvidó', 'where the tower keeps what it forgot'),
    bonus: true,
    story: {
      es: [
        'La puerta del ático solo se abre para quien vuelve con las nueve esquirlas.',
        'Aquí no hay escaleras: la torre guarda lo que olvidó de sí misma.',
        'Dos voces siguen despiertas. Ninguna es la tuya.',
      ],
      en: [
        'The attic door only opens for the one who returns with all nine shards.',
        'There are no stairs here: the tower keeps what it forgot about itself.',
        'Two voices are still awake. Neither of them is yours.',
      ],
    },
    outro: {
      es: [
        'El ático no guarda objetos: guarda nombres.',
        'El tuyo estaba escrito desde antes de que subieras.',
        'La torre ya puede dormir. Tú también.',
      ],
      en: [
        'The attic does not keep objects: it keeps names.',
        'Yours was written before you climbed.',
        'The tower can sleep now. So can you.',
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
                'Soy el Archivista. Anoto a quien sube, no a quien llega.',
                'La torre se paró porque alguien olvidó su nombre a medianoche. Los demás seguimos aquí por no soltar el nuestro.',
                'Trajiste las nueve esquirlas: son tus recuerdos. Escríbelos antes de cruzar ese muro.',
              ],
              en: [
                'I am the Archivist. I write down who climbs, not who arrives.',
                'The tower stopped because someone forgot their name at midnight. The rest of us stay by not letting go of ours.',
                'You brought the nine shards: they are your memories. Write them down before you cross that wall.',
              ],
            },
          },
          {
            type: 'ally',
            tx: 43,
            ty: 6,
            name: 'Nadir',
            gift: 60,
            lines: {
              es: [
                'Llegaste. Yo subí primero, hace tanto que ya no recuerdo mi cuerpo.',
                'El ático no es una sala: es la torre recordándose.',
                'Deja algo tuyo aquí y la puerta de abajo se abrirá para el siguiente.',
              ],
              en: [
                'You made it. I climbed first, so long ago that I no longer remember my body.',
                'The attic is not a room: it is the tower remembering itself.',
                'Leave something of yours here and the door below will open for the next one.',
              ],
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
                .......................WW......................Vw...............................
                .......................WW...................w..V.......................w........
                .......................WW......................V......w......=====..............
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
  name: name('El primer velo', 'The first veil'),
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
  es: [
    'La torre vuelve a dar la hora.',
    'Tu cuerpo, por fin, pesa; tu cuerpo astral, por fin, descansa.',
    'Amanece sobre el umbral.',
  ],
  en: [
    'The tower strikes the hour again.',
    'Your body, at last, has weight; your astral self, at last, rests.',
    'The sun comes up over the threshold.',
  ],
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
