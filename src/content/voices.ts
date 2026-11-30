import type { CharacterId, Localized } from '../types';

/** What each body thinks when a chapter begins and in the last room. */
const VOICES: Record<CharacterId, Record<string, Localized>> = {
  iris: {
    '1-1': { es: 'Iris: «He dibujado esta torre cien veces. Nunca tuvo este muro.»', en: 'Iris: "I have drawn this tower a hundred times. It never had this wall."' },
    '2-1': { es: 'Iris: «Nada gira por girar. Alguien espera esta hora.»', en: 'Iris: "Nothing turns for its own sake. Someone is waiting for this hour."' },
    '3-1': { es: 'Iris: «Un mapa es un cordón que otros pueden seguir.»', en: 'Iris: "A map is a cord for others to follow."' },
    '3-5': { es: 'Iris: «Este es el único lugar que no supe dibujar.»', en: 'Iris: "This is the one place I could not draw."' },
    '4-1': { es: 'Iris: «Aquí están los nombres que faltaban en mis mapas.»', en: 'Iris: "Here are the names my maps were missing."' },
  },
  nao: {
    '1-1': { es: 'Nao: «Caer nunca me dio miedo. Parar, sí.»', en: 'Nao: "Falling never scared me. Standing still did."' },
    '2-1': { es: 'Nao: «Una rueda es una cuerda floja que se muerde la cola.»', en: 'Nao: "A wheel is a tightrope biting its own tail."' },
    '3-1': { es: 'Nao: «Toda mi vida sobre una cuerda, y ahora la cuerda sale de mí.»', en: 'Nao: "All my life on a wire, and now the wire comes out of me."' },
    '3-5': { es: 'Nao: «No mires abajo. Hoy, abajo, está mi cuerpo.»', en: 'Nao: "Do not look down. Today, down there is my body."' },
    '4-1': { es: 'Nao: «Tan arriba, y por fin sin vértigo.»', en: 'Nao: "So high up, and no vertigo at last."' },
  },
  vero: {
    '1-1': { es: 'Vero: «Peso demasiado para volar. Por eso vuelvo siempre.»', en: 'Vero: "I weigh too much to fly. That is why I always come back."' },
    '2-1': { es: 'Vero: «Yo también paré un reloj una vez. No sirvió.»', en: 'Vero: "I stopped a clock once too. It did not help."' },
    '3-1': { es: 'Vero: «Un farol es un ancla que se deja ver.»', en: 'Vero: "A lantern is an anchor you can see."' },
    '3-5': { es: 'Vero: «Si el cordón aguanta, yo también.»', en: 'Vero: "If the cord holds, so do I."' },
    '4-1': { es: 'Vero: «Aquí puedo soltar lo que cargo.»', en: 'Vero: "Here I can put down what I carry."' },
  },
};

export function voiceFor(body: CharacterId, room: string): Localized | null {
  return VOICES[body][room] ?? null;
}
