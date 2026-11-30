import Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import { covered, passes } from '../systems/safety';
import { nearestAnchor, type Point } from '../systems/thread';

export interface Lamp extends Point {
  id: string;
  kind: 'altar' | 'lantern';
  lit: boolean;
  view: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
}

/** Altars and lanterns: off until someone passes, then a soft light and a safe place. */
export class Lamps {
  readonly all: Lamp[];

  constructor(scene: Phaser.Scene, level: ParsedLevel, room: string, lit: ReadonlySet<string>) {
    this.all = level.spawns.flatMap(({ kind, tx, ty }) => {
      if (kind !== 'altar' && kind !== 'lantern') return [];
      const x = tx * TILE + TILE / 2;
      const y = (ty + 1) * TILE;
      const image = (key: string, at: number, depth: number) => scene.add.image(x, at, key).setDepth(depth);
      const lamp: Lamp = {
        id: `${room}:${tx},${ty}`,
        kind,
        x,
        y,
        lit: false,
        view: image(kind, y, DEPTH.platforms).setOrigin(0.5, 1).setTint(0x8a84a8),
        glow: image('glow', y - 34, DEPTH.astralGlow)
          .setTint(0xffb45c)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(2.6)
          .setAlpha(0),
      };
      if (lit.has(lamp.id)) this.show(lamp, 0.4);
      return [lamp];
    });
  }

  /** Lights it slowly, with no flash. */
  show(lamp: Lamp, at = 0): void {
    lamp.lit = true;
    lamp.view.clearTint();
    lamp.glow.setAlpha(at);
  }

  near(at: Point, radius: number, kind?: Lamp['kind']): Lamp | null {
    return nearestAnchor(kind ? this.all.filter((lamp) => lamp.kind === kind) : this.all, at, radius);
  }

  /** The lamp someone is going by, walking, jumping or flying over it. */
  passing(at: Point): Lamp | null {
    return this.all.find((lamp) => passes(lamp, at)) ?? null;
  }

  /** Nobody is hit inside the light of a lamp. */
  safe(at: Point): boolean {
    return covered(this.all.filter((lamp) => lamp.lit), at);
  }

  /** The lantern the astral can let go at glows a little; nothing changes size. */
  step(dt: number, astral: Point | null, reach: number): void {
    const target = astral ? this.near(astral, reach, 'lantern') : null;
    for (const lamp of this.all) {
      const aim = lamp === target ? 0.75 : 0.4;
      if (lamp.lit) lamp.glow.setAlpha(lamp.glow.alpha + (aim - lamp.glow.alpha) * Math.min(1, dt * 5));
    }
  }
}
