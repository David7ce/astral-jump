import Phaser from 'phaser';
import { DEPTH } from '../config';
import { followSpot } from '../systems/climb';
import { lights, type Solid } from '../systems/light';
import type { Point } from '../systems/thread';

/** Pixels a second: it never runs. */
const WALK = 62;

/**
 * The stalker once it is no longer an enemy: it comes up by the lanterns the player
 * lights, always one behind and never seen moving, and at the bell it sits down.
 */
export class Climber {
  private readonly scene: Phaser.Scene;
  private readonly view: Phaser.GameObjects.Image;
  private readonly met: number;
  private at: Point | null = null;
  private seated = false;

  /** `met` is the column, in pixels, where it waits at the beginning. */
  constructor(scene: Phaser.Scene, met: number) {
    this.scene = scene;
    this.met = met;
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
    return left;
  }

  /** The bell: it walks in, goes by without a look, and sits facing the sky. */
  arrive(from: Point, to: Point): void {
    this.seated = true;
    this.view.setTexture('stalker').setFlipX(false).setPosition(from.x, from.y).setAlpha(0).setVisible(true).setDepth(DEPTH.player + 2);
    this.scene.tweens.add({ targets: this.view, alpha: 1, duration: 500 });
    this.scene.tweens.add({ targets: this.view, x: to.x, duration: ((to.x - from.x) / WALK) * 1000, onComplete: () => this.sit(to) });
    this.scene.tweens.add({ targets: this.view, angle: { from: -2, to: 2 }, duration: 260, yoyo: true, repeat: Math.floor((to.x - from.x) / WALK / 0.52) });
  }

  sit(at: Point): void {
    this.seated = true;
    this.at = at;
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
