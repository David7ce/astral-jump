/** The hour of each room, from the beginning of its chapter's sky (0) to the end (1). */
const HOURS: Record<string, readonly [number, number]> = {
  // The last sunset remembered. It ends in 1-3; from 1-4 on it is night.
  '1-1': [0, 0.15],
  '1-2': [0.15, 0.4],
  '1-3': [0.4, 1],
  '1-4': [1, 1],
  // Night all the way up: it only dawns with the bell.
  '3-1': [0, 0],
  '3-2': [0, 0],
  '3-3': [0, 0],
  '3-4': [0, 0],
  '3-5': [0, 0],
};

/** `across` is how far into the room; `chapter`, how far into the chapter, for the rooms with no hour of their own. */
export function hourOf(room: string, across: number, chapter: number): number {
  const hours = HOURS[room];
  const p = Math.min(1, Math.max(0, hours ? across : chapter));
  // Eased, so the change is felt in the middle and not at the edges.
  const eased = p * p * (3 - 2 * p);
  return hours ? hours[0] + (hours[1] - hours[0]) * eased : eased;
}
