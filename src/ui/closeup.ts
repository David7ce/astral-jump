import Phaser from 'phaser';
import { DEPTH } from '../config';

const ZOOM = 1.25;

/**
 * On a phone the room is seen from closer. The interface has a camera of its own,
 * without zoom: it stays where it was drawn and as big as it was.
 */
export class CloseUp {
  private readonly main: Phaser.Cameras.Scene2D.Camera;
  private readonly ui: Phaser.Cameras.Scene2D.Camera;
  private readonly sorted = new WeakSet<Phaser.GameObjects.GameObject>();
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.main = scene.cameras.main;
    this.main.setZoom(ZOOM);
    this.ui = scene.cameras.add(0, 0, this.main.width, this.main.height, false, 'ui');
    const step = () => this.step();
    step();
    scene.events.on(Phaser.Scenes.Events.POST_UPDATE, step);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.POST_UPDATE, step));
  }

  /** Each object belongs to one camera; new ones are sorted before they are drawn. */
  private step(): void {
    for (const object of this.scene.children.list) {
      if (this.sorted.has(object)) continue;
      this.sorted.add(object);
      const drawn = object as Phaser.GameObjects.Image;
      const interfaceOne = drawn.scrollFactorX === 0 && drawn.depth >= DEPTH.hud - 1;
      (interfaceOne ? this.main : this.ui).ignore(object);
    }
    // The fades are the room's: the interface goes with it.
    const { alpha } = this.main.fadeEffect as unknown as { alpha: number };
    this.ui.setAlpha(1 - Phaser.Math.Clamp(alpha, 0, 1));
  }
}
