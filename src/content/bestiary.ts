import type { FoeKind } from '../systems/bestiary';
import type { Localized } from '../types';

export interface BeastEntry {
  kind: FoeKind;
  name: Localized;
  text: Localized;
}

/** In the order they are met on the way up. Each one is written down when it is first seen. */
export const BESTIARY: readonly BeastEntry[] = [
  {
    kind: 'walker',
    name: { es: 'La sombra', en: 'The shade' },
    text: { es: 'Va y viene por su trozo de suelo. No te busca.', en: 'It comes and goes over its stretch of floor. It is not looking for you.' },
  },
  {
    kind: 'wisp',
    name: { es: 'El fuego fatuo', en: 'The wisp' },
    text: { es: 'Brilla, y a su alrededor sigue oscuro. Solo toca al astral.', en: 'It shines, and all around it stays dark. It only touches the astral.' },
  },
  {
    kind: 'charger',
    name: { es: 'El embestidor', en: 'The charger' },
    text: { es: 'Tiembla, corre y olvida hacia dónde. Si lo saltas, tropieza.', en: 'It trembles, runs and forgets where to. Jump over it and it trips.' },
  },
  {
    kind: 'stalker',
    name: { es: 'El acechador', en: 'The stalker' },
    text: { es: 'Quieto, te mira. Cuando dejas el cuerpo, camina hacia él. No corre.', en: 'Still, it watches you. When you leave your body, it walks to it. It does not run.' },
  },
  {
    kind: 'seeker',
    name: { es: 'El buscador', en: 'The seeker' },
    text: { es: 'Solo ve tu astral. Vuelve al cuerpo y te pierde.', en: 'It only sees your astral. Go back to your body and it loses you.' },
  },
  {
    kind: 'turncoat',
    name: { es: 'El cambiante', en: 'The turncoat' },
    text: { es: 'Cambia de mundo cuando cambias tú. Al volver, sigue donde estaba.', en: 'It changes worlds when you do. Back again, it goes on where it was.' },
  },
];

/** How many of them this player has met. */
export function met(seen: readonly string[] | undefined): number {
  return BESTIARY.filter(({ kind }) => seen?.includes(kind)).length;
}
