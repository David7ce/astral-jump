import type Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import { lightSpots, lure } from '../systems/lights';
import type { Point } from '../systems/thread';
import type { FalseLightSpec, LevelObject } from '../types';

const REACH = 30;
/** Phaser.BlendModes.ADD, without importing the engine for a number. */
const ADD = 1;

interface Light {
  x: number;
  y: number;
  halo: Phaser.GameObjects.Image;
  core: Phaser.GameObjects.Star;
  /** What it gilds: the stone below. A false one has none. */
  pool: Phaser.GameObjects.Image;
}

/** Small good things that only exist under the sphere, and only the astral can take. */
export class Lights {
  private readonly lights: Light[];
  private readonly scene: Phaser.Scene;
  private time = 0;

  constructor(scene: Phaser.Scene, level: ParsedLevel) {
    this.scene = scene;
    const stone = new Set(level.tiles.filter(({ kind }) => kind === 'ground' || kind === 'platform').map(({ tx, ty }) => `${tx},${ty}`));
    this.lights = lightSpots(level).map(({ tx, ty }) => {
      const x = tx * TILE + TILE / 2;
      const y = ty * TILE + TILE / 2;
      const halo = scene.add.image(x, y, 'glow').setTint(0xffe9a8).setBlendMode(ADD).setDepth(DEPTH.astralOverlay).setAlpha(0);
      const core = scene.add.star(x, y, 4, 3, 9, 0xfff6d8).setDepth(DEPTH.astralOverlay).setAlpha(0);
      let floor = ty;
      while (floor < level.height && !stone.has(`${tx},${floor}`)) floor += 1;
      const pool = scene.add
        .image(x, floor * TILE + 3, 'glow')
        .setTint(0xffc860)
        .setBlendMode(ADD)
        .setScale(3, 0.55)
        .setDepth(DEPTH.astralOverlay)
        .setAlpha(0);
      return { x, y, halo, core, pool };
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
      const { x, y, halo, core, pool } = light;
      if (astral && holds(x, y) && Math.hypot(astral.x - x, astral.y - 24 - y) < REACH) {
        taken += 1;
        this.lights.splice(this.lights.indexOf(light), 1);
        this.scene.tweens.add({ targets: core, scale: 2.6, alpha: 0, duration: 300, onComplete: () => core.destroy() });
        this.scene.tweens.add({ targets: halo, scale: 2, alpha: 0, duration: 300, onComplete: () => halo.destroy() });
        this.scene.tweens.add({ targets: pool, alpha: 0, duration: 300, onComplete: () => pool.destroy() });
        continue;
      }
      const seen = holds(x, y) ? 1 : 0;
      const alpha = core.alpha + (seen - core.alpha) * Math.min(1, dt * 10);
      core.setAlpha(alpha).setAngle(Math.sin(this.time * 1.6 + x) * 20).setY(y + Math.sin(this.time * 2 + x) * 3);
      pool.setAlpha(alpha * 0.6);
      halo.setAlpha(alpha * (0.55 + 0.2 * Math.sin(this.time * 4 + x))).setY(core.y);
    }
    return taken;
  }
}

/** They shine like the good ones, but leave the stone dark, do not wait, and take what the others give. */
export class FalseLights {
  private readonly lights: Array<{ at: Point; home: Point; halo: Phaser.GameObjects.Image; core: Phaser.GameObjects.Star }>;
  private readonly scene: Phaser.Scene;
  private time = 0;

  constructor(scene: Phaser.Scene, objects: readonly LevelObject[]) {
    this.scene = scene;
    this.lights = objects
      .filter((object): object is FalseLightSpec => object.type === 'false-light')
      .map(({ tx, ty }) => {
        const home = { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
        const halo = scene.add.image(home.x, home.y, 'glow').setTint(0xd4e6ff).setBlendMode(ADD).setDepth(DEPTH.astralOverlay).setAlpha(0);
        const core = scene.add.star(home.x, home.y, 4, 3, 9, 0xf2f7ff).setDepth(DEPTH.astralOverlay).setAlpha(0);
        return { at: home, home, halo, core };
      });
  }

  get left(): number {
    return this.lights.length;
  }

  /** Returns how many were caught. `blocked` is what stops whatever is astral. */
  step(dt: number, astral: Point | null, body: Point | null, holds: (x: number, y: number) => boolean, blocked: (x: number, y: number) => boolean): number {
    this.time += dt;
    const heart = astral && { x: astral.x, y: astral.y - 24 };
    let caught = 0;
    for (const light of [...this.lights]) {
      const { at, home, halo, core } = light;
      if (heart && holds(at.x, at.y) && Math.hypot(heart.x - at.x, heart.y - at.y) < REACH) {
        caught += 1;
        this.lights.splice(this.lights.indexOf(light), 1);
        this.scene.tweens.add({ targets: [core, halo], scale: 0.1, alpha: 0, duration: 260, onComplete: () => [core, halo].forEach((part) => part.destroy()) });
        continue;
      }
      const next = lure(at, home, heart, body, dt);
      if (!blocked(next.x, next.y)) light.at = next;
      const alpha = core.alpha + ((holds(light.at.x, light.at.y) ? 1 : 0) - core.alpha) * Math.min(1, dt * 10);
      core.setPosition(light.at.x, light.at.y).setAlpha(alpha).setAngle(this.time * 60);
      halo.setPosition(light.at.x, light.at.y).setAlpha(alpha * (0.5 + 0.15 * Math.sin(this.time * 7)));
    }
    return caught;
  }
}
