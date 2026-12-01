/** The title menu as data, so its rules can be tested without a scene. */
export type MenuId = 'continue' | 'new' | 'map' | 'times' | 'bestiary' | 'attic' | 'midnight' | 'players' | 'tutorial' | 'controls' | 'lang' | 'sound';

export interface MenuItem {
  id: MenuId;
  enabled: boolean;
}

export function titleMenu(state: { hasSave: boolean; attic: boolean; midnight?: boolean }): MenuItem[] {
  const items: MenuItem[] = [
    { id: 'new', enabled: true },
    { id: 'map', enabled: true },
    { id: 'times', enabled: true },
    { id: 'bestiary', enabled: true },
    { id: 'attic', enabled: state.attic },
    { id: 'midnight', enabled: state.midnight === true },
    { id: 'tutorial', enabled: true },
    { id: 'controls', enabled: true },
    { id: 'players', enabled: true },
    { id: 'lang', enabled: true },
    { id: 'sound', enabled: true },
  ];
  if (state.hasSave) items.unshift({ id: 'continue', enabled: true });
  return items;
}

export function nextItem(index: number, delta: number, count: number): number {
  return (index + delta + count) % count;
}

/**
 * The map is rows of unequal length: up and down change row and keep the column
 * as far as the new row allows.
 */
export function moveInRows(rows: readonly number[], index: number, dx: number, dy: number): number {
  let row = 0;
  let column = index;
  while (column >= rows[row]) {
    column -= rows[row];
    row += 1;
  }
  if (dy !== 0) {
    row = nextItem(row, dy, rows.length);
    column = Math.min(column, rows[row] - 1);
  }
  if (dx !== 0) column = nextItem(column, dx, rows[row]);
  return rows.slice(0, row).reduce((sum, count) => sum + count, 0) + column;
}

export type HelpKey = 'title.help.pad' | 'title.help.touch' | 'title.help.keys';

export function helpFor(device: { pad: boolean; touch: boolean }): HelpKey {
  if (device.pad) return 'title.help.pad';
  return device.touch ? 'title.help.touch' : 'title.help.keys';
}
