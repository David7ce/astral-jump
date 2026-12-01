import type { Localized } from '../types';

/** What is let go of on the way up, in the order the shards are found, wherever each one hangs. */
const LET_GO: readonly Localized[] = [
  { es: 'El miedo a no despertar.', en: 'The fear of not waking up.' },
  { es: 'El miedo a caer.', en: 'The fear of falling.' },
  { es: 'Querer que alguien viniera a buscarme.', en: 'Wanting someone to come and find me.' },
  { es: 'Creer que nadie me veía.', en: 'Believing nobody saw me.' },
  { es: 'Agarrarme a lo que no sujeta.', en: 'Clinging to what cannot hold me.' },
  { es: 'Seguir lo que brilla.', en: 'Following what shines.' },
  { es: 'Tener que poder con todo.', en: 'Having to bear it all.' },
  { es: 'Saber antes de andar.', en: 'Having to know before I walk.' },
  { es: 'Preguntar para qué.', en: 'Asking what for.' },
];

/** The words of the nth shard found, counting from one. */
export function letGo(nth: number): Localized | null {
  return LET_GO[nth - 1] ?? null;
}
