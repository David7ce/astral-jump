import type { PadEvent } from '../core/input';
import { crossDirections } from './cross';
import { isTurned } from './turn';

type Control = PadEvent['control'];

let root: HTMLElement | null = null;
/** ASTRAL is a switch: one thumb cannot hold it and fly at the same time. */
let projected = false;
/** What each finger holds: on the cross it can be two directions at once. */
const held = new Map<number, readonly Control[]>();

function send(control: Control, down: boolean): void {
  root?.querySelector(`[data-touch="${control}"]`)?.classList.toggle('is-down', down);
  window.dispatchEvent(new CustomEvent<PadEvent>('gi:pad', { detail: { control, down } }));
}

function hold(id: number, next: readonly Control[]): void {
  const before = new Set([...held.values()].flat());
  if (next.length > 0) held.set(id, next);
  else held.delete(id);
  // Another finger may still be on what this one left.
  const after = new Set([...held.values()].flat());
  for (const control of before) if (!after.has(control)) send(control, false);
  for (const control of after) if (!before.has(control)) send(control, true);
}

function release(id: number): void {
  if (held.has(id) || crossed.has(id)) {
    crossed.delete(id);
    hold(id, []);
  }
}

/** Fingers that went down on the cross: they slide over it until they lift. */
const crossed = new Set<number>();

function elementAt(event: PointerEvent): Element | null {
  return document.elementFromPoint(event.clientX, event.clientY);
}

/** Eight directions, measured on the cross as it is seen, turned or not. */
function onCross(event: PointerEvent): readonly Control[] {
  const cross = root?.querySelector('.touch__move')?.getBoundingClientRect();
  if (!cross) return [];
  const dx = event.clientX - (cross.left + cross.width / 2);
  const dy = event.clientY - (cross.top + cross.height / 2);
  const [x, y] = isTurned() ? [dy, -dx] : [dx, dy];
  return crossDirections(x, y, cross.width * 0.1);
}

/**
 * The on-screen pad. It only reports presses; the game keeps the state, so a
 * phone and a keyboard go through exactly the same path.
 */
export function wireTouchPad(element: HTMLElement): void {
  root = element;

  element.addEventListener('pointerdown', (event) => {
    const hit = elementAt(event);
    if (hit?.closest('.touch__move')) {
      event.preventDefault();
      element.setPointerCapture(event.pointerId);
      crossed.add(event.pointerId);
      hold(event.pointerId, onCross(event));
      return;
    }
    const control = hit?.closest<HTMLElement>('[data-touch]')?.dataset.touch as Control | undefined;
    if (!control) return;
    event.preventDefault();
    if (control === 'astral') {
      projected = !projected;
      send('astral', projected);
      return;
    }
    element.setPointerCapture(event.pointerId);
    hold(event.pointerId, [control]);
  });
  // The thumb slides over the cross without lifting.
  element.addEventListener('pointermove', (event) => {
    if (crossed.has(event.pointerId)) hold(event.pointerId, onCross(event));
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
  if (!on) for (const id of [...held.keys(), ...crossed]) release(id);
  root.classList.toggle('is-off', !on);
  root.classList.toggle('no-light', !light);
}

export function resetTouchPad(): void {
  dropTouchAstral();
  showTouchPad(false);
}
