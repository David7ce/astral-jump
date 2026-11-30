/** Which lesson the player is in. It goes by columns, so dying or walking back loses nothing. */
export type Lesson = 'move' | 'jump' | 'cross' | 'fly' | 'blink' | 'door';

export const LESSONS: ReadonlyArray<{ id: Lesson; until: number }> = [
  { id: 'move', until: 8 },
  { id: 'jump', until: 13 },
  { id: 'cross', until: 24 },
  { id: 'fly', until: 40 },
  { id: 'blink', until: 53 },
  { id: 'door', until: Infinity },
];

/** A lesson is over once the body, not the astral, is past its column. */
export function lessonAt(current: number, column: number, astral: boolean): number {
  let index = current;
  while (!astral && index < LESSONS.length - 1 && column >= LESSONS[index].until) index += 1;
  return index;
}
