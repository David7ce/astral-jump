/** The light of the body: a sphere that stone cuts. No Phaser. */
import type { Point } from './thread';

export type Solid = (x: number, y: number) => boolean;

/** Pixels between two looks along a ray. */
const STEP = 4;

/** How far light goes from there towards an angle, up to `radius`, before stone stops it. */
export function ray(from: Point, angle: number, radius: number, solid: Solid): Point {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let far = 0;
  while (far < radius) {
    const next = Math.min(radius, far + STEP);
    if (solid(from.x + dx * next, from.y + dy * next)) break;
    far = next;
  }
  return { x: from.x + dx * far, y: from.y + dy * far };
}

/** The edge of the sphere: whole in the air, a dome on the ground. */
export function sphereEdge(from: Point, radius: number, rays: number, solid: Solid): Point[] {
  return Array.from({ length: rays }, (_, i) => ray(from, (i / rays) * Math.PI * 2, radius, solid));
}

/** What is seen is what happens: lit only with a clear way to the body. */
export function lights(from: Point, to: Point, radius: number, solid: Solid): boolean {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  if (far > radius) return false;
  const end = ray(from, Math.atan2(to.y - from.y, to.x - from.x), far, solid);
  return Math.hypot(end.x - to.x, end.y - to.y) <= STEP;
}
