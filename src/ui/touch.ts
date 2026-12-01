import type { PadEvent } from '../core/input';
import { knobAt, stickDirections } from './stick';
import { isTurned } from './turn';

type Control = PadEvent['control'];

let root: HTMLElement | null = null;
/** What each finger holds: on the stick it can be two directions at once. */
const held = new Map<number, readonly Control[]>();
/** The finger on the stick: it keeps it until it lifts, wherever it goes. */
let thumb: number | null = null;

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

function moveKnob(x: number, y: number): void {
  const knob = root?.querySelector<HTMLElement>('.stick i');
  if (knob) knob.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

function release(id: number): void {
  if (id === thumb) {
    thumb = null;
    moveKnob(0, 0);
    root?.querySelector('.stick')?.classList.remove('is-down');
  }
  if (held.has(id)) hold(id, []);
}

/** Where the thumb is from the centre of the stick, as the stick is seen, turned or not. */
function push(event: PointerEvent): void {
  const base = root?.querySelector('.stick')?.getBoundingClientRect();
  if (!base) return;
  const dx = event.clientX - (base.left + base.width / 2);
  const dy = event.clientY - (base.top + base.height / 2);
  const [x, y] = isTurned() ? [dy, -dx] : [dx, dy];
  const radius = base.width / 2;
  const knob = knobAt(x, y, radius * 0.62);
  moveKnob(knob.x, knob.y);
  hold(event.pointerId, stickDirections(x, y, radius * 0.28));
}

/**
 * The on-screen pad: a stick and buttons, all held. It only reports presses; the
 * game keeps the state, so a phone and a keyboard go through the same path.
 */
export function wireTouchPad(element: HTMLElement): void {
  root = element;

  element.addEventListener('pointerdown', (event) => {
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (hit?.closest('.touch__move')) {
      event.preventDefault();
      if (thumb !== null) return;
      thumb = event.pointerId;
      element.setPointerCapture(event.pointerId);
      element.querySelector('.stick')?.classList.add('is-down');
      push(event);
      return;
    }
    const control = hit?.closest<HTMLElement>('[data-touch]')?.dataset.touch as Control | undefined;
    if (!control) return;
    event.preventDefault();
    element.setPointerCapture(event.pointerId);
    hold(event.pointerId, [control]);
  });
  element.addEventListener('pointermove', (event) => {
    if (event.pointerId === thumb) push(event);
  });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    element.addEventListener(end, (event) => release(event.pointerId));
  }
  element.addEventListener('contextmenu', (event) => event.preventDefault());
}

/** The pad only exists while a room is being played: menus take the whole screen. */
/** `idle`: nobody is listening. The buttons stay where they are, dim, so that nothing blinks. */
export function showTouchPad(on: boolean, { light = true, ready = false, learning = false, idle = false } = {}): void {
  if (!root) return;
  if (!on || idle) {
    for (const id of [...held.keys()]) release(id);
    if (thumb !== null) release(thumb);
  }
  root.classList.toggle('is-off', !on);
  root.classList.toggle('is-idle', idle);
  root.classList.toggle('no-light', !light);
  // Someone is in front that it would put to sleep.
  root.classList.toggle('light-ready', ready);
  // Nobody has used it yet: it beats until they do.
  root.classList.toggle('light-learn', light && learning);
}
