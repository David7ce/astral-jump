import Phaser from 'phaser';
import { DEPTH } from '../config';
import { followSpot } from '../systems/climb';
import { lights, type Solid } from '../systems/light';
import type { Point } from '../systems/thread';

/** Pixels a second: it never runs. */
const WALK = 104;

/**
 * The stalker once it is no longer an enemy: it comes up by the lanterns the player
 * lights, always one behind and never seen moving, and at the bell it sits down.
 */
export class Climber {
  private readonly scene: Phaser.Scene;
  private readonly view: Phaser.GameObjects.Image;
  private readonly met: number;
  private at: Point | null = null;
  /** What it casts on the stone: long, away from the sun. */
  private readonly shade: Phaser.GameObjects.Ellipse;
  private seated = false;

  /** `met` is the column, in pixels, where it waits at the beginning. */
  constructor(scene: Phaser.Scene, met: number) {
    this.scene = scene;
    this.met = met;
    this.shade = scene.add.ellipse(0, 0, 30, 7, 0x05040c, 0.45).setDepth(DEPTH.actors - 1).setVisible(false);
    this.view = scene.add.image(0, 0, 'stalker').setOrigin(0.5, 1).setDepth(DEPTH.actors).setVisible(false);
  }

  /** Says whether it has just left the place where it was met. */
  step(lit: readonly Point[], waiting: Point | null, player: Point): boolean {
    if (this.seated) return false;
    this.view.setFlipX(player.x < this.view.x);
    const spot = followSpot(lit, this.met);
    if (!spot || (this.at && spot.x <= this.at.x)) return false;
    // Nobody sees it walk: it moves while neither place is on the screen.
    const { worldView } = this.scene.cameras.main;
    const seen = (p: Point | null) => p !== null && p.x > worldView.x - 40 && p.x < worldView.right + 40;
    if (seen(spot) || seen(this.at ?? waiting)) return false;
    const left = this.at === null;
    this.at = spot;
    this.view.setPosition(spot.x, spot.y).setVisible(true);
    this.shade.setPosition(spot.x, spot.y).setVisible(true);
    return left;
  }

  /**
   * The bell: it comes up the stairs, step by step, goes by without a look, slows
   * down before the edge, and sits facing the sky. `floor` is the stone under it.
   */
  arrive(from: number, to: Point, floor: (x: number) => number): void {
    this.seated = true;
    const { scene, view, shade } = this;
    const seconds = (to.x - from) / WALK;
    view.setTexture('stalker').setFlipX(false).setPosition(from, floor(from)).setAlpha(0).setVisible(true).setDepth(DEPTH.player + 2);
    shade.setVisible(true).setDepth(DEPTH.player + 1);
    scene.tweens.add({ targets: view, alpha: 1, duration: 900 });
    // Walks by distance, not by time: the feet never slide.
    scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: seconds * 1000,
      ease: (t: number) => (t < 0.82 ? t * 1.09 : 0.8938 + (t - 0.82) * 1.09 - ((t - 0.82) ** 2) * 2.78),
      onUpdate: (tween) => {
        const t = Math.min(1, tween.getValue() ?? 0);
        const x = from + (to.x - from) * t;
        const stride = (x / 15) % 4;
        const y = floor(x);
        view.setTexture(stride < 1 ? 'stalker-walkA' : stride < 2 ? 'stalker-walkB' : stride < 3 ? 'stalker-walkA' : 'stalker-walkB');
        view.setFlipX(false).setPosition(x, y - (stride % 2 >= 1 ? 2 : 0));
        // The lower the sun is, the longer the shade, to the side it does not come from.
        const long = 30 + t * 34;
        shade.setPosition(x - long * 0.22 * t, y).setSize(long, 7).setAlpha(0.25 + t * 0.3);
      },
      onComplete: () => {
        view.setTexture('stalker').setPosition(to.x, to.y);
        // A moment on its feet, looking, before it sits.
        scene.time.delayedCall(700, () => this.sit(to));
      },
    });
  }

  sit(at: Point): void {
    this.seated = true;
    this.at = at;
    this.shade.setPosition(at.x - 8, at.y).setSize(46, 7).setVisible(true);
    this.view.setTexture('stalker-seat').setAngle(0).setAlpha(1).setFlipX(false).setPosition(at.x, at.y).setVisible(true).setDepth(DEPTH.actors);
  }

  /** Lit on its seat, it looks at whoever did it for a moment, and goes back to the sky. */
  shine(from: Point, radius: number, solid: Solid): boolean {
    if (!this.seated || !this.at || !lights(from, { x: this.at.x, y: this.at.y - 14 }, radius, solid)) return false;
    this.view.setTexture('stalker').setFlipX(from.x < this.at.x);
    this.scene.time.delayedCall(1400, () => this.at && this.sit(this.at));
    return true;
  }
}
