/** The emblem of each room on the world map: a texture of the game, not its plan. */
const EMBLEMS: Record<string, string> = {
  '1-1': 'astral-self',
  '1-2': 'walker',
  '1-3': 'wisp',
  '1-4': 'altar',
  '2-1': 'gear',
  '2-2': 'charger',
  '2-3': 'stalker',
  '2-4': 'shard',
  '3-1': 'lantern',
  '3-2': 'turncoat',
  '3-3': 'cutter',
  '3-4': 'seeker',
  '3-5': 'great-bell',
  '4-1': 'ally',
};

export function emblemFor(room: string): string | null {
  return EMBLEMS[room] ?? null;
}
