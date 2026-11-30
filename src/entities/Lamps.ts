import Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import { covered, SAFE_RADIUS } from '../systems/safety';
import { nearestAnchor, type Point } from '../systems/thread';

export interface Lamp extends Point {
  id: string;
  kind: 'altar' | 'lantern';
  lit: boolean;
  view: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  field: Phaser.GameObjects.Image;
}

/** Altars and lanterns: off until someone passes, then a soft light and a safe place. */
export class Lamps {
  readonly all: Lamp[];
  private readonly scene: Phaser.Scene;
  private t = 0;

  constructor(scene: Phaser.Scene, level: ParsedLevel, room: string, lit: ReadonlySet<string>) {
    this.scene = scene;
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
        field: image('sphere', y - 22, DEPTH.fx)
          .setDisplaySize(SAFE_RADIUS * 2, SAFE_RADIUS * 2)
          .setTint(0xffd08a)
          .setAlpha(0),
      };
      if (lit.has(lamp.id)) this.show(lamp, 0);
      return [lamp];
    });
  }

  /** Lights it slowly, with no flash. */
  show(lamp: Lamp, duration = 900): void {
    lamp.lit = true;
    lamp.view.clearTint();
    if (duration === 0) {
      lamp.glow.setAlpha(0.4);
      lamp.field.setAlpha(0.6);
      return;
    }
    this.scene.tweens.add({ targets: lamp.glow, alpha: 0.4, duration, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: lamp.field, alpha: 0.6, duration, ease: 'Sine.easeInOut' });
  }

  near(at: Point, radius: number, kind?: Lamp['kind']): Lamp | null {
    return nearestAnchor(kind ? this.all.filter((lamp) => lamp.kind === kind) : this.all, at, radius);
  }

  /** Nobody is hit inside the light of a lamp. */
  safe(at: Point): boolean {
    return covered(this.all.filter((lamp) => lamp.lit), at);
  }

  /** The flame breathes; the lantern within reach of the astral swells. */
  step(dt: number, astral: Point | null, reach: number): void {
    this.t += dt;
    const target = astral ? this.near(astral, reach, 'lantern') : null;
    for (const lamp of this.all) {
      const breath = lamp.lit ? Math.sin(this.t * 2 + lamp.x) * 0.12 : 0;
      lamp.glow.setScale((lamp === target ? 3.2 : 2.6) + breath);
      if (!lamp.lit) lamp.glow.setAlpha(lamp === target ? 0.35 : 0);
    }
  }
}
