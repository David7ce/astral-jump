import type { CharacterId, Localized } from '../types';

/** What each body thinks when a chapter begins, in the last room and when the `bell` rings. */
const VOICES: Record<CharacterId, Record<string, Localized>> = {
  iris: {
    '1-1': { es: 'Iris: «He dibujado esta torre cien veces. Nunca tuvo este muro.»', en: 'Iris: "I have drawn this tower a hundred times. It never had this wall."' },
    '2-1': { es: 'Iris: «Cuento las vueltas antes de saltar. Ya he contado demasiadas.»', en: 'Iris: "I count the turns before I jump. I have counted too many."' },
    '3-1': { es: 'Iris: «Un mapa es un cordón que otros pueden seguir.»', en: 'Iris: "A map is a cord for others to follow."' },
    '3-5': { es: 'Iris: «Este es el único lugar que no supe dibujar.»', en: 'Iris: "This is the one place I could not draw."' },
    '4-1': { es: 'Iris: «Aquí están los nombres que faltaban en mis mapas.»', en: 'Iris: "Here are the names my maps were missing."' },
    'bell': { es: 'Iris: «Ya no me hace falta ver el borde.»', en: 'Iris: "I no longer need to see the edge."' },
  },
  nao: {
    '1-1': { es: 'Nao: «Caer me asusta menos que parar.»', en: 'Nao: "Falling scares me less than stopping."' },
    '2-1': { es: 'Nao: «Una rueda es una cuerda floja que se muerde la cola.»', en: 'Nao: "A wheel is a tightrope biting its own tail."' },
    '3-1': { es: 'Nao: «Toda mi vida sobre una cuerda, y ahora la cuerda sale de mí.»', en: 'Nao: "All my life on a wire, and now the wire comes out of me."' },
    '3-5': { es: 'Nao: «No mires abajo. Hoy, abajo, está mi cuerpo.»', en: 'Nao: "Do not look down. Today, down there is my body."' },
    '4-1': { es: 'Nao: «Tan arriba, y ninguna prisa por bajar.»', en: 'Nao: "So high up, and no hurry to come down."' },
    'bell': { es: 'Nao: «Ahora sé quedarme.»', en: 'Nao: "Now I know how to stay."' },
  },
  vero: {
    '1-1': { es: 'Vero: «Siempre cargo con algo de otros. Hoy dejo hasta mi cuerpo.»', en: 'Vero: "I always carry something that belongs to others. Today I leave even my body."' },
    '2-1': { es: 'Vero: «Yo también paré un reloj una vez. No sirvió.»', en: 'Vero: "I stopped a clock once too. It did not help."' },
    '3-1': { es: 'Vero: «Un farol es un ancla que se deja ver.»', en: 'Vero: "A lantern is an anchor you can see."' },
    '3-5': { es: 'Vero: «Si el cordón aguanta, yo también.»', en: 'Vero: "If the cord holds, so do I."' },
    '4-1': { es: 'Vero: «Vengo con las manos vacías. No sabía que se podía.»', en: 'Vero: "I come empty-handed. I did not know I could."' },
    'bell': { es: 'Vero: «Lo suelto aquí, donde sí es.»', en: 'Vero: "I let it go here. This is the place."' },
  },
};

export function voiceFor(body: CharacterId, room: string): Localized | null {
  return VOICES[body][room] ?? null;
}
