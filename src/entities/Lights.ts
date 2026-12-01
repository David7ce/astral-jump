import type Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import { lightSpots } from '../systems/lights';
import type { Point } from '../systems/thread';

const REACH = 30;
/** Phaser.BlendModes.ADD, without importing the engine for a number. */
const ADD = 1;

interface Light {
  x: number;
  y: number;
  halo: Phaser.GameObjects.Image;
  core: Phaser.GameObjects.Star;
}

/** Small good things that only exist under the sphere, and only the astral can take. */
export class Lights {
  private readonly lights: Light[];
  private readonly scene: Phaser.Scene;
  private time = 0;

  constructor(scene: Phaser.Scene, level: ParsedLevel) {
    this.scene = scene;
    this.lights = lightSpots(level).map(({ tx, ty }) => {
      const x = tx * TILE + TILE / 2;
      const y = ty * TILE + TILE / 2;
      const halo = scene.add.image(x, y, 'glow').setTint(0xffe9a8).setBlendMode(ADD).setDepth(DEPTH.astralOverlay).setAlpha(0);
      const core = scene.add.star(x, y, 4, 3, 9, 0xfff6d8).setDepth(DEPTH.astralOverlay).setAlpha(0);
      return { x, y, halo, core };
    });
  }

  get left(): number {
    return this.lights.length;
  }

  /** `astral` is null while the player is in the body. Returns how many were taken. */
  step(dt: number, astral: Point | null, holds: (x: number, y: number) => boolean): number {
    this.time += dt;
    let taken = 0;
    for (const light of [...this.lights]) {
      const { x, y, halo, core } = light;
      if (astral && holds(x, y) && Math.hypot(astral.x - x, astral.y - 24 - y) < REACH) {
        taken += 1;
        this.lights.splice(this.lights.indexOf(light), 1);
        this.scene.tweens.add({ targets: core, scale: 2.6, alpha: 0, duration: 300, onComplete: () => core.destroy() });
        this.scene.tweens.add({ targets: halo, scale: 2, alpha: 0, duration: 300, onComplete: () => halo.destroy() });
        continue;
      }
      const seen = holds(x, y) ? 1 : 0;
      const alpha = core.alpha + (seen - core.alpha) * Math.min(1, dt * 10);
      core.setAlpha(alpha).setAngle(Math.sin(this.time * 1.6 + x) * 20).setY(y + Math.sin(this.time * 2 + x) * 3);
      halo.setAlpha(alpha * (0.55 + 0.2 * Math.sin(this.time * 4 + x))).setY(core.y);
    }
    return taken;
  }
}
