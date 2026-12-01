/** The bridges of the astral: where it has stood, they hold the body for a while. No Phaser. */
import type { ParsedLevel } from '../content/level';

/** Seconds a bridge holds the body after the astral has stood on it, and how long it warns. */
export const BRIDGE = { hold: 4, warn: 1.2 } as const;

export class Bridges {
  /** The bridge each slab belongs to: slabs side by side are one. */
  private readonly of = new Map<string, number>();
  private readonly left: number[] = [];

  constructor(level: ParsedLevel) {
    const slabs = level.tiles.filter(({ kind }) => kind === 'astral').sort((a, b) => a.ty - b.ty || a.tx - b.tx);
    for (const { tx, ty } of slabs) {
      // A hole of one slab does not cut a bridge in two.
      const before = this.of.get(`${tx - 1},${ty}`) ?? this.of.get(`${tx - 2},${ty}`);
      const bridge = before ?? this.left.push(0) - 1;
      this.of.set(`${tx},${ty}`, bridge);
    }
  }

  /** The astral stands there. Says whether the bridge has just become firm. */
  tread(tx: number, ty: number): boolean {
    const bridge = this.of.get(`${tx},${ty}`);
    if (bridge === undefined) return false;
    const fresh = this.left[bridge] === 0;
    this.left[bridge] = BRIDGE.hold;
    return fresh;
  }

  /** Is that slab of the same bridge? */
  same(tx: number, ty: number, other: { tx: number; ty: number }): boolean {
    return this.of.get(`${tx},${ty}`) === this.of.get(`${other.tx},${other.ty}`);
  }

  /** It only wears away under the body: the astral has all its time. */
  step(dt: number): void {
    this.left.forEach((seconds, bridge) => {
      this.left[bridge] = Math.max(0, seconds - dt);
    });
  }

  holds(tx: number, ty: number): boolean {
    return this.remaining(tx, ty) > 0;
  }

  remaining(tx: number, ty: number): number {
    const bridge = this.of.get(`${tx},${ty}`);
    return bridge === undefined ? 0 : this.left[bridge];
  }
}
