/** The rules of the thread between the body and the astral. No Phaser. */
export interface Point {
  x: number;
  y: number;
}

/** Keeps the astral inside the length of its thread. */
export function leash(body: Point, astral: Point, length: number): Point & { taut: boolean } {
  const dx = astral.x - body.x;
  const dy = astral.y - body.y;
  const far = Math.hypot(dx, dy);
  if (far <= length) return { x: astral.x, y: astral.y, taut: false };
  return { x: body.x + (dx / far) * length, y: body.y + (dy / far) * length, taut: true };
}

export function nearestAnchor<T extends Point>(anchors: readonly T[], at: Point, radius: number): T | null {
  let best: T | null = null;
  let bestFar = radius;
  for (const anchor of anchors) {
    const far = Math.hypot(anchor.x - at.x, anchor.y - at.y);
    if (far <= bestFar) {
      best = anchor;
      bestFar = far;
    }
  }
  return best;
}

export function cutsThread(a: Point, b: Point, cutter: Point, radius: number): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((cutter.x - a.x) * dx + (cutter.y - a.y) * dy) / length));
  return Math.hypot(cutter.x - (a.x + dx * t), cutter.y - (a.y + dy * t)) <= radius;
}

/** Times the body can be left before touching a lantern. */
export class Charges {
  left: number;
  readonly max: number;

  constructor(max: number) {
    this.max = max;
    this.left = max;
  }

  spend(): void {
    this.left = Math.max(0, this.left - 1);
  }

  refill(): void {
    this.left = this.max;
  }
}

/** Step of a hunter towards the body, inside its stretch. */
export function hunt(x: number, target: number, speed: number, dt: number, from: number, to: number): number {
  const step = Math.min(Math.abs(target - x), speed * dt) * Math.sign(target - x);
  return Math.max(from, Math.min(to, x + step));
}

/** Where the astral was `delay` seconds ago; null before the echo is born. */
export class Echo {
  private path: Array<Point & { t: number }> = [];
  private readonly delay: number;

  constructor(delay: number) {
    this.delay = delay;
  }

  clear(): void {
    this.path = [];
  }

  push(t: number, at: Point): Point | null {
    this.path.push({ t, x: at.x, y: at.y });
    let past: Point | null = null;
    while (this.path.length > 0 && this.path[0].t <= t - this.delay) past = this.path.shift()!;
    return past ? { x: past.x, y: past.y } : null;
  }
}
