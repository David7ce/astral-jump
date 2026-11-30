/** The title menu as data, so its rules can be tested without a scene. */
export type MenuId = 'continue' | 'new' | 'map' | 'times' | 'attic' | 'midnight' | 'players' | 'lang' | 'sound';

export interface MenuItem {
  id: MenuId;
  enabled: boolean;
}

export function titleMenu(state: { hasSave: boolean; attic: boolean; midnight?: boolean }): MenuItem[] {
  const items: MenuItem[] = [
    { id: 'new', enabled: true },
    { id: 'map', enabled: true },
    { id: 'times', enabled: true },
    { id: 'attic', enabled: state.attic },
    { id: 'midnight', enabled: state.midnight === true },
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

export type HelpKey = 'title.help.pad' | 'title.help.touch' | 'title.help.keys';

export function helpFor(device: { pad: boolean; touch: boolean }): HelpKey {
  if (device.pad) return 'title.help.pad';
  return device.touch ? 'title.help.touch' : 'title.help.keys';
}
