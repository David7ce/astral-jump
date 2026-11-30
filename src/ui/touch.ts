import type { PadEvent } from '../core/input';

type Control = PadEvent['control'];

let root: HTMLElement | null = null;
/** ASTRAL is a switch: one thumb cannot hold it and fly at the same time. */
let projected = false;
const held = new Map<number, Control>();

function send(control: Control, down: boolean): void {
  root?.querySelector(`[data-touch="${control}"]`)?.classList.toggle('is-down', down);
  window.dispatchEvent(new CustomEvent<PadEvent>('gi:pad', { detail: { control, down } }));
}

function release(id: number): void {
  const control = held.get(id);
  if (control === undefined) return;
  held.delete(id);
  // Another finger may still be on it.
  if (![...held.values()].includes(control)) send(control, false);
}

function press(id: number, control: Control): void {
  if (held.get(id) === control) return;
  release(id);
  held.set(id, control);
  send(control, true);
}

function controlAt(event: PointerEvent): Control | undefined {
  const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-touch]');
  return hit?.dataset.touch as Control | undefined;
}

/**
 * The on-screen pad. It only reports presses; the game keeps the state, so a
 * phone and a keyboard go through exactly the same path.
 */
export function wireTouchPad(element: HTMLElement): void {
  root = element;

  element.addEventListener('pointerdown', (event) => {
    const control = controlAt(event);
    if (!control) return;
    event.preventDefault();
    if (control === 'astral') {
      projected = !projected;
      send('astral', projected);
      return;
    }
    element.setPointerCapture(event.pointerId);
    press(event.pointerId, control);
  });
  // The thumb slides from one arrow to the next without lifting.
  element.addEventListener('pointermove', (event) => {
    const now = held.get(event.pointerId);
    if (now !== 'left' && now !== 'right' && now !== 'down') return;
    const next = controlAt(event);
    if (next === 'left' || next === 'right' || next === 'down') press(event.pointerId, next);
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    element.addEventListener(end, (event) => release(event.pointerId));
  }
  element.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** The astral came back on its own: the switch goes off with it. */
export function dropTouchAstral(): void {
  if (!projected) return;
  projected = false;
  send('astral', false);
}

/** The pad only exists while a room is being played: menus take the whole screen. */
export function showTouchPad(on: boolean, light = true): void {
  if (!root) return;
  if (!on) for (const id of [...held.keys()]) release(id);
  root.classList.toggle('is-off', !on);
  root.classList.toggle('no-light', !light);
}

export function resetTouchPad(): void {
  dropTouchAstral();
  showTouchPad(false);
}
