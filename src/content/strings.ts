/**
 * All UI copy lives here, in both languages. Adding a string means adding it to
 * ES and EN; TypeScript refuses the build if EN misses one.
 */
import type { Lang } from '../types';

const ES = {
  'title.subtitle': 'Proyección astral',
  'title.tagline': 'La torre se paró a medianoche. Sal de tu cuerpo para subir.',
  'title.new': 'NUEVA PARTIDA',
  'title.continue': 'CONTINUAR',
  'title.erase': 'BORRAR PARTIDA',
  'title.choose': 'ELIGE CUERPO · CLIC O ← →',
  'title.enter': 'ENTRAR',
  'title.jam': 'Game Off 2026 · tema SHIFT',
  'title.best': 'Récord {time}',
  'title.attic': 'ÁTICO · T',
  'title.controls':
    '← → o A D moverse · ESPACIO saltar · SHIFT proyección astral · R reiniciar · ESC pausa · M silencio',
  'title.tip':
    'En el astral el tiempo se ralentiza y las paredes dejan de existir. La barra azul es lo que cuesta.',
  'title.saved': 'Partida: capítulo {chapter} · {name}',
  'title.lang': 'IDIOMA',
  'title.player': 'JUGADOR · {name} · P',

  'players.who': '¿QUIÉN JUEGA?',
  'players.subtitle': 'Elige un jugador o escribe un nombre nuevo',
  'players.empty': 'Todavía no hay jugadores',
  'players.name': 'NUEVO JUGADOR',
  'players.placeholder': 'Tu nombre',
  'players.create': 'CREAR Y JUGAR',
  'players.record': 'Récord {time}',
  'players.noRecord': 'Sin récord',
  'players.attic': 'Ático',
  'players.chapter': 'Cap. {n}',
  'players.delete': 'BORRAR JUGADOR · X',
  'players.rename': 'RENOMBRAR · F2',
  'players.renameHint': 'Escribe el nombre nuevo y pulsa ENTER',
  'players.saveName': 'GUARDAR NOMBRE',
  'players.confirm': 'Pulsa X otra vez para borrar a {name}',
  'players.needName': 'Escribe un nombre para empezar',
  'players.back': 'ESC · volver al título',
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
  'toast.edge': '{name} · avanza hasta el extremo derecho →',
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
  'title.subtitle': 'Astral projection',
  'title.tagline': 'The tower stopped at midnight. Leave your body to climb it.',
  'title.new': 'NEW GAME',
  'title.continue': 'CONTINUE',
  'title.erase': 'ERASE SAVE',
  'title.choose': 'CHOOSE A BODY · CLICK OR ← →',
  'title.enter': 'ENTER',
  'title.jam': 'Game Off 2026 · theme SHIFT',
  'title.best': 'Best {time}',
  'title.attic': 'ATTIC · T',
  'title.controls':
    '← → or A D move · SPACE jump · SHIFT astral projection · R restart · ESC pause · M mute',
  'title.tip':
    'In the astral the world slows down and walls stop being walls. The blue bar is what it costs.',
  'title.saved': 'Save: chapter {chapter} · {name}',
  'title.lang': 'LANGUAGE',
  'title.player': 'PLAYER · {name} · P',

  'players.who': "WHO'S PLAYING?",
  'players.subtitle': 'Choose a player or type a new name',
  'players.empty': 'No players yet',
  'players.name': 'NEW PLAYER',
  'players.placeholder': 'Your name',
  'players.create': 'CREATE AND PLAY',
  'players.record': 'Best {time}',
  'players.noRecord': 'No record',
  'players.attic': 'Attic',
  'players.chapter': 'Ch. {n}',
  'players.delete': 'DELETE PLAYER · X',
  'players.rename': 'RENAME · F2',
  'players.renameHint': 'Type the new name and press ENTER',
  'players.saveName': 'SAVE NAME',
  'players.confirm': 'Press X again to delete {name}',
  'players.needName': 'Type a name to start',
  'players.back': 'ESC · back to title',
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
  'toast.edge': '{name} · reach the right edge →',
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
  'pause.hint': '↑ ↓ choose · ENTER select · ESC back',

  'story.chapter': 'CHAPTER {n}',
  'story.chapterEnd': 'END OF CHAPTER {n}',
  'story.next': 'CONTINUE',
  'story.ending': 'END OF THE PROTOTYPE',
  'story.bonus': 'BONUS CHAPTER',
  'story.credits': 'CREDITS',
  'story.thanks':
    'Thanks for playing. Next: more chapters, more allies, and a whole tower to remember.',

  'credits.title': 'CRÉDITOS',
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
