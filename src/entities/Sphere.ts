import Phaser from 'phaser';
import { DEPTH } from '../config';
import type { Point } from '../systems/thread';

/**
 * A sphere of ether around the body: how far the astral goes, and where its world ends.
 * Inside it everything is astral; past its edge the room stays material.
 */
export class Sphere {
  private readonly ball: Phaser.GameObjects.Image;
  private readonly ether: Phaser.GameObjects.Image[];
  private readonly hole: Phaser.GameObjects.Graphics;
  /** Wider with every voice heard. */
  radius: number;
  private grown = 0;
  private last: Point = { x: 0, y: 0 };
  readonly mask: Phaser.Display.Masks.GeometryMask;

  constructor(scene: Phaser.Scene, radius: number) {
    this.radius = radius;
    this.ball = scene.add.image(0, 0, 'sphere').setDepth(DEPTH.fx).setBlendMode(Phaser.BlendModes.SCREEN).setVisible(false);
    this.ether = [0.6, 0.45].map((alpha) =>
      scene.add.image(0, 0, 'aether').setDepth(DEPTH.astralGlow).setBlendMode(Phaser.BlendModes.SCREEN).setAlpha(alpha).setVisible(false)
    );
    this.hole = scene.make.graphics({}, false);
    this.mask = this.hole.createGeometryMask();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.hole.destroy());
  }

  /** How much of its size it has: the world opens from the body and closes into it. */
  get reach(): number {
    return this.radius * this.grown * (2 - this.grown);
  }

  /** Once per frame. `body` is where the feet were left; null closes the sphere. */
  step(dt: number, body: Point | null, astral: Point): void {
    this.grown = Phaser.Math.Clamp(this.grown + (body ? dt / 0.3 : -dt / 0.22), 0, 1);
    if (body) this.last = { x: body.x, y: body.y - 22 };
    this.ball.setVisible(this.grown > 0);
    this.ether.forEach((layer, index) => {
      layer.setVisible(this.grown > 0);
      layer.rotation += dt * (index === 0 ? 0.11 : -0.17);
    });
    this.hole.clear();
    if (this.grown === 0) return;
    const { x, y } = this.last;
    const reach = this.reach;
    for (const layer of this.ether) layer.setPosition(x, y).setDisplaySize(reach * 2, reach * 2);
    this.hole.fillStyle(0xffffff).fillCircle(x, y, reach);
    // The edge lights up as the astral gets close to it.
    const close = body ? Math.hypot(astral.x - x, astral.y - 22 - y) / this.radius : 0;
    const strain = Phaser.Math.Clamp((close - 0.7) / 0.3, 0, 1);
    this.ball
      .setPosition(x, y)
      .setDisplaySize(reach * 2, reach * 2)
      .setTint(strain > 0.95 ? 0xffe0a0 : 0xffffff)
      .setAlpha(0.6 + strain * 0.4);
  }

  /** Is that point in the astral world right now? */
  holds(x: number, y: number): boolean {
    return this.grown > 0 && Math.hypot(x - this.last.x, y - this.last.y) <= this.reach + 18;
  }
}
