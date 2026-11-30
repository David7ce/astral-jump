/**
 * All UI copy lives here, in both languages. Adding a string means adding it to
 * ES and EN; TypeScript refuses the build if EN misses one.
 */
import type { Lang } from '../types';

const ES = {
  'title.tagline': 'La torre se paró a medianoche. Sal de tu cuerpo para subir.',
  'title.new': 'NUEVA PARTIDA',
  'title.continue': 'CONTINUAR',
  'title.choose': 'ELIGE CUERPO',
  'title.map': 'MAPA DEL MUNDO',
  'title.enter': 'ENTRAR',
  'title.jam': 'Game Off 2026 · tema SHIFT',
  'title.best': 'Récord {time}',
  'title.saved': 'Partida: capítulo {chapter} · {name}',
  'title.player': 'JUGADOR · {name} · P',

  'title.newConfirm': '¿EMPEZAR DE CERO?',
  'title.newHint': 'Pulsa otra vez para empezar de cero y perder la partida guardada',
  'title.times': 'TIEMPOS',
  'title.atticItem': 'EL ÁTICO',
  'title.atticLocked': 'EL ÁTICO {n}/{total}',
  'title.atticHint': 'Reúne las {total} esquirlas para abrir el ático',
  'title.players': 'CAMBIAR JUGADOR',
  'title.langItem': 'IDIOMA: ES',
  'title.sound': 'SONIDO: {state}',
  'title.help.keys': '↑ ↓ menú · ← → cuerpo · ENTER elegir · en juego: ESPACIO saltar, SHIFT proyección',
  'title.help.pad': '↑ ↓ menú · ← → cuerpo · A elegir · en juego: A saltar, B proyección',
  'title.help.touch': 'Toca un cuerpo y una opción del menú',

  'times.title': 'TIEMPOS',
  'times.scope': 'Mejor partida de cada jugador y cuerpo en este navegador',
  'times.empty': 'Nadie ha terminado la torre todavía',
  'times.player': 'JUGADOR',
  'times.body': 'CUERPO',
  'times.shards': 'ESQUIRLAS',
  'times.time': 'TIEMPO',
  'times.back': 'ESC · volver al título',

  'players.who': '¿QUIÉN JUEGA?',
  'players.subtitle': 'Elige un jugador o crea uno nuevo',
  'players.play': 'JUGAR',
  'players.noRun': 'Sin partida guardada',
  'players.progress': 'Salas {rooms}/{totalRooms} · Esquirlas {shards}/{total}',
  'players.help': '← → elegir · ENTER jugar · N nuevo jugador · ESC volver',
  'players.name': 'NUEVO JUGADOR',
  'players.placeholder': 'Tu nombre',
  'players.create': 'CREAR Y JUGAR',
  'players.record': 'Récord {time}',
  'players.noRecord': 'Sin récord',
  'players.attic': 'Ático',
  'players.chapter': 'Capítulo {n}',
  'players.delete': 'BORRAR · X',
  'players.rename': 'RENOMBRAR · F2',
  'players.renameHint': 'Escribe el nombre nuevo · ENTER guardar · ESC cancelar',
  'players.saveName': 'GUARDAR NOMBRE',
  'players.confirm': '¿Borrar este jugador?\nX otra vez: sí\nESC: no',
  'players.needName': 'Escribe un nombre para empezar',
  'players.hint': 'Cada jugador guarda su partida, su récord y su ático en este navegador',

  'hud.chapter': '{n} · {name}',
  'hud.time': 'TIEMPO {time}',
  'hud.shards': 'ESQUIRLAS {n}',
  'hud.astral': 'ASTRAL',
  'hud.energy': 'ENERGÍA',
  'hud.hp': 'VIDA',
  'hud.locked': 'AGOTADA',
  'hud.hint': 'SHIFT',

  'toast.saved': 'Zona de guardado',
  'toast.energy': '+ energía',
  'toast.health': '+ vida',
  'toast.shard': 'Esquirla {n}',
  'toast.empty': 'Sin energía astral',
  'toast.respawn': 'Vuelves al último guardado',
  'toast.level': '{name}',
  'toast.astral': 'Proyección astral',
  'toast.material': 'Cuerpo material',
  'toast.shardBonus': 'Las esquirlas te sostienen',

  'pause.title': 'PAUSA',
  'pause.resume': 'Continuar',
  'pause.lang': 'Idioma: {lang}',
  'pause.restart': 'Reiniciar zona',
  'pause.mute': 'Silencio: {state}',
  'pause.quit': 'Volver al título',
  'pause.on': 'sí',
  'pause.off': 'no',
  'pause.map': 'Mapa del mundo',
  'pause.hint': '↑ ↓ elegir · ENTER activar · ESC volver',

  'story.chapter': 'CAPÍTULO {n}',
  'story.chapterEnd': 'FIN DEL CAPÍTULO {n}',
  'story.next': 'CONTINUAR',
  'story.ending': 'FIN DEL PROTOTIPO',
  'story.bonus': 'CAPÍTULO EXTRA',
  'story.credits': 'VER CRÉDITOS',
  'story.thanks':
    'Gracias por jugar. Lo siguiente: más capítulos, más aliados y una torre entera que recordar.',

  'credits.title': 'CRÉDITOS',
  'credits.by': 'Un juego de David7ce',
  'credits.role.design': 'Diseño, código y arte',
  'credits.role.music': 'Música y sonido',
  'credits.role.engine': 'Motor',
  'credits.role.tools': 'Herramientas',
  'credits.role.jam': 'Jam',
  'credits.thanks': 'Gracias por jugar',
  'credits.run': '{body} · {shards}/{total} esquirlas · {time}',
  'credits.record': 'Récord {time}',
  'credits.record.new': '¡Nuevo récord! {time}',
  'credits.attic': 'Ático desbloqueado: pulsa T en el título',
  'credits.ai':
    'Hecho con OpenCode y Claude Code · DeepSeek V4.1 Flash · GPT-6 Luna · Claude Sonnet 5.5 · Claude Opus 5.5',
  'credits.back': 'ESPACIO o ENTER para volver',

  'dialogue.more': 'ESPACIO / clic para seguir',
  'dialogue.close': 'ESPACIO / clic para cerrar',

  'level.intro': '{name}',
  'door.locked': 'La puerta no responde todavía',

  'touch.left': '◀',
  'touch.right': '▶',
  'touch.jump': 'SALTO',
  'touch.astral': 'ASTRAL',
} as const;

const EN: Record<keyof typeof ES, string> = {
  'title.tagline': 'The tower stopped at midnight. Leave your body to climb it.',
  'title.new': 'NEW GAME',
  'title.continue': 'CONTINUE',
  'title.choose': 'CHOOSE A BODY',
  'title.map': 'WORLD MAP',
  'title.enter': 'ENTER',
  'title.jam': 'Game Off 2026 · theme SHIFT',
  'title.best': 'Best {time}',
  'title.saved': 'Save: chapter {chapter} · {name}',
  'title.player': 'PLAYER · {name} · P',

  'title.newConfirm': 'START OVER?',
  'title.newHint': 'Press again to start over and lose the saved run',
  'title.times': 'TIMES',
  'title.atticItem': 'THE ATTIC',
  'title.atticLocked': 'THE ATTIC {n}/{total}',
  'title.atticHint': 'Collect all {total} shards to open the attic',
  'title.players': 'CHANGE PLAYER',
  'title.langItem': 'LANGUAGE: EN',
  'title.sound': 'SOUND: {state}',
  'title.help.keys': '↑ ↓ menu · ← → body · ENTER choose · in game: SPACE jump, SHIFT project',
  'title.help.pad': '↑ ↓ menu · ← → body · A choose · in game: A jump, B project',
  'title.help.touch': 'Tap a body and a menu option',

  'times.title': 'TIMES',
  'times.scope': 'Best run of each player and body in this browser',
  'times.empty': 'Nobody has finished the tower yet',
  'times.player': 'PLAYER',
  'times.body': 'BODY',
  'times.shards': 'SHARDS',
  'times.time': 'TIME',
  'times.back': 'ESC · back to title',

  'players.who': "WHO'S PLAYING?",
  'players.subtitle': 'Choose a player or create a new one',
  'players.play': 'PLAY',
  'players.noRun': 'No saved run',
  'players.progress': 'Rooms {rooms}/{totalRooms} · Shards {shards}/{total}',
  'players.help': '← → choose · ENTER play · N new player · ESC back',
  'players.name': 'NEW PLAYER',
  'players.placeholder': 'Your name',
  'players.create': 'CREATE AND PLAY',
  'players.record': 'Best {time}',
  'players.noRecord': 'No record',
  'players.attic': 'Attic',
  'players.chapter': 'Chapter {n}',
  'players.delete': 'DELETE · X',
  'players.rename': 'RENAME · F2',
  'players.renameHint': 'Type the new name · ENTER save · ESC cancel',
  'players.saveName': 'SAVE NAME',
  'players.confirm': 'Delete this player?\nX again: yes\nESC: no',
  'players.needName': 'Type a name to start',
  'players.hint': 'Each player keeps its run, its record and its attic in this browser',

  'hud.chapter': '{n} · {name}',
  'hud.time': 'TIME {time}',
  'hud.shards': 'SHARDS {n}',
  'hud.astral': 'ASTRAL',
  'hud.energy': 'ENERGY',
  'hud.hp': 'LIFE',
  'hud.locked': 'SPENT',
  'hud.hint': 'SHIFT',

  'toast.saved': 'Save point',
  'toast.energy': '+ energy',
  'toast.health': '+ life',
  'toast.shard': 'Shard {n}',
  'toast.empty': 'Out of astral energy',
  'toast.respawn': 'Back to the last save',
  'toast.level': '{name}',
  'toast.astral': 'Astral projection',
  'toast.material': 'Material body',
  'toast.shardBonus': 'The shards hold you up',

  'pause.title': 'PAUSED',
  'pause.resume': 'Resume',
  'pause.lang': 'Language: {lang}',
  'pause.restart': 'Restart room',
  'pause.mute': 'Mute: {state}',
  'pause.quit': 'Back to title',
  'pause.on': 'on',
  'pause.off': 'off',
  'pause.map': 'World map',
  'pause.hint': '↑ ↓ choose · ENTER select · ESC back',

  'story.chapter': 'CHAPTER {n}',
  'story.chapterEnd': 'END OF CHAPTER {n}',
  'story.next': 'CONTINUE',
  'story.ending': 'END OF THE PROTOTYPE',
  'story.bonus': 'BONUS CHAPTER',
  'story.credits': 'CREDITS',
  'story.thanks':
    'Thanks for playing. Next: more chapters, more allies, and a whole tower to remember.',

  'credits.title': 'CREDITS',
  'credits.by': 'A game by David7ce',
  'credits.role.design': 'Design, code and art',
  'credits.role.music': 'Music and sound',
  'credits.role.engine': 'Engine',
  'credits.role.tools': 'Tools',
  'credits.role.jam': 'Jam',
  'credits.thanks': 'Thanks for playing',
  'credits.run': '{body} · {shards}/{total} shards · {time}',
  'credits.record': 'Best {time}',
  'credits.record.new': 'New best! {time}',
  'credits.attic': 'Attic unlocked: press T on the title',
  'credits.ai':
    'Made with OpenCode and Claude Code · DeepSeek V4.1 Flash · GPT-6 Luna · Claude Sonnet 5.5 · Claude Opus 5.5',
  'credits.back': 'SPACE or ENTER to return',

  'dialogue.more': 'SPACE / click to continue',
  'dialogue.close': 'SPACE / click to close',

  'level.intro': '{name}',
  'door.locked': 'The door is not ready yet',

  'touch.left': '◀',
  'touch.right': '▶',
  'touch.jump': 'JUMP',
  'touch.astral': 'ASTRAL',
};

export type StringKey = keyof typeof ES;

const TABLES: Record<Lang, Record<StringKey, string>> = { es: ES, en: EN };

export function t(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string {
  const template = TABLES[lang][key] ?? ES[key];
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole
  );
}

export function lines(lang: Lang, set: { es: string[]; en: string[] }): string[] {
  return set[lang].length > 0 ? set[lang] : set.es;
}
