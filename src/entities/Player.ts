import Phaser from 'phaser';
import { ASTRAL, DEPTH, PHYSICS, PLAYER } from '../config';
import type { CharacterDef } from '../types';
import { astralKey, characterKey, type Pose, astralPose } from '../core/art';
import { gather, leanFor } from '../systems/glide';

/**
 * The body. One class, three characters; the stats only change numbers.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  readonly def: CharacterDef;
  facing: 1 | -1 = 1;
  projected = false;

  private rush = 0;
  private lift = 0;
  /** Squatting: it does not walk. */
  crouching = false;
  /** Seconds left in which ledges let the body through. */
  private falling = 0;
  private coyote = 0;
  private buffer = 0;
  private jumpHeld = true;
  private walkTimer = 0;
  private pose: Pose = 'idle';
  private glow: Phaser.GameObjects.Image;
  /** What is seen while projected; the sprite underneath keeps the physics. */
  private spirit: Phaser.GameObjects.Image;
  private echoes: Phaser.GameObjects.Image[] = [];
  private trail: Array<{ x: number; y: number; angle: number }> = [];
  private trailTimer = 0;
  private drift = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, def: CharacterDef) {
    super(scene, x, y, characterKey(def.id, 'idle'));
    this.def = def;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    // Everything else in the room sets a depth; without one the body stays at 0
    // and gets buried under the tiles it is supposed to stand in front of.
    this.setDepth(DEPTH.player);

    this.setOrigin(0.5, 1);
    this.body.setSize(PLAYER.width, PLAYER.height);
    this.body.setOffset((32 - PLAYER.width) / 2, 48 - PLAYER.height);
    this.body.setMaxVelocity(600, PHYSICS.maxFall);
    this.setCollideWorldBounds(false);

    this.glow = scene.add
      .image(x, y - 24, 'glow')
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setTint(0x8fe6ff)
      .setAlpha(0)
      .setScale(1.1)
      .setDepth(DEPTH.player - 1);

    const ghostly = (alpha: number) =>
      scene.add
        .image(x, y - 24, astralKey(def.id))
        .setTint(0xc4f1ff)
        .setAlpha(alpha)
        .setVisible(false)
        .setDepth(DEPTH.player);
    this.echoes = [0.2, 0.14, 0.09, 0.05].map((alpha) =>
      ghostly(alpha).setBlendMode(Phaser.BlendModes.SCREEN).setDepth(DEPTH.player - 1)
    );
    this.spirit = ghostly(0.85);
  }

  /** The chest of the astral, where its cord is tied. */
  get chest(): { x: number; y: number } {
    return { x: this.spirit.x, y: this.spirit.y - 2 };
  }

  get onGround(): boolean {
    return this.body.blocked.down || this.body.touching.down;
  }

  /** The scene passes the horizontal intent and the two edges. */
  move(
    dt: number,
    moveX: number,
    jumpEdge: boolean,
    jumpHeld: boolean,
    speedScale: number,
    flying: boolean,
    down = false
  ): boolean {
    const stats = this.def.stats;
    this.falling = Math.max(0, this.falling - dt);
    this.crouching = down && !flying && this.onGround;
    if (this.crouching) moveX = 0;
    const speed = PHYSICS.runSpeed * stats.speed * speedScale;
    this.rush = gather(this.rush, flying && moveX !== 0 && moveX === this.facing, dt, ASTRAL.rushTime);
    this.lift = gather(this.lift, flying && jumpHeld, dt, ASTRAL.rushTime);
    const target = moveX * speed * (1 + (ASTRAL.rush / ASTRAL.speedBoost) * this.rush);
    const rate =
      moveX === 0
        ? flying
          ? ASTRAL.drag
          : this.onGround
          ? PHYSICS.groundDrag
          : PHYSICS.airDrag
        : this.onGround
          ? PHYSICS.groundAccel
          : PHYSICS.airAccel;

    const vx = this.body.velocity.x;
    const step = rate * dt;
    this.body.setVelocityX(
      vx < target ? Math.min(target, vx + step) : Math.max(target, vx - step)
    );

    if (moveX !== 0) this.facing = moveX > 0 ? 1 : -1;
    this.setFlipX(this.facing === -1);

    // Projected: the body floats. Holding jump rises, gravity is soft.
    if (flying) {
      this.body.setGravityY(-PHYSICS.gravity * (1 - ASTRAL.flyGravity));
      if (jumpHeld) this.body.setVelocityY(-ASTRAL.flySpeed * (1 + 0.5 * this.lift));
      else if (down && !this.onGround) this.body.setVelocityY(PLAYER.diveFly);
      this.coyote = 0;
      this.buffer = 0;
      this.jumpHeld = jumpHeld;
      this.applyPose(dt, moveX !== 0, jumpHeld);
      return false;
    }
    this.body.setGravityY(down && !this.onGround ? PLAYER.dive : 0);

    if (this.onGround) this.coyote = PHYSICS.coyoteMs / 1000;
    else this.coyote = Math.max(0, this.coyote - dt);

    if (jumpEdge) this.buffer = PHYSICS.jumpBufferMs / 1000;
    else this.buffer = Math.max(0, this.buffer - dt);

    let jumped = false;
    if (this.buffer > 0 && this.coyote > 0) {
      this.body.setVelocityY(-PHYSICS.jumpSpeed * stats.jump);
      this.buffer = 0;
      this.coyote = 0;
      jumped = true;
    }

    // Releasing jump early cuts the arc; holding it keeps the full height.
    if (!jumpHeld && this.jumpHeld && this.body.velocity.y < -140) {
      this.body.setVelocityY(this.body.velocity.y * PHYSICS.jumpCut);
    }
    this.jumpHeld = jumpHeld;

    this.applyPose(dt, moveX !== 0, jumped);
    return jumped;
  }

  private applyPose(dt: number, walking: boolean, jumped: boolean): void {
    let next: Pose;
    if (this.crouching && !jumped) {
      this.walkTimer = 0;
      next = 'crouch';
    } else if (jumped) {
      next = 'jump';
    } else if (!this.onGround) {
      next = this.body.velocity.y < 0 ? 'jump' : 'fall';
    } else if (walking) {
      this.walkTimer += dt;
      next = Math.floor(this.walkTimer / 0.14) % 2 === 0 ? 'walkA' : 'walkB';
    } else {
      this.walkTimer = 0;
      next = 'idle';
    }
    if (next !== this.pose) {
      this.pose = next;
      this.setTexture(characterKey(this.def.id, next));
    }
  }

  /** Lets go of the ledge under the feet. */
  letGo(): void {
    this.falling = PLAYER.letGo;
    this.coyote = 0;
  }

  get lettingGo(): boolean {
    return this.falling > 0;
  }

  setProjected(on: boolean): void {
    this.projected = on;
    this.rush = 0;
    this.lift = 0;
    this.glow.setAlpha(on ? 0.45 : 0);
    this.setAlpha(1);
    this.setVisible(!on);
    this.spirit.setPosition(this.x, this.y - 30);
    this.spirit.setVisible(on).setAngle(0);
    for (const echo of this.echoes) echo.setVisible(false);
    this.trail = [];
    this.trailTimer = 0;
  }

  /** Displacement of the platform under the feet, applied by the scene. */
  carryBy(dx: number, dy: number): void {
    if (dx === 0 && dy === 0) return;
    this.body.position.x += dx;
    this.body.position.y += dy;
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    this.glow.setPosition(this.x, this.y - PLAYER.height / 2 - 4);
    if (this.projected) this.glide(delta);
  }

  /** Calm flight: lean into the movement, breathe while still, leave a wake. */
  private glide(delta: number): void {
    this.drift += delta;
    const ease = 1 - Math.exp(-delta / 130);
    const target = leanFor(this.body.velocity.x, this.onGround);
    this.spirit.angle += (target - this.spirit.angle) * ease;
    this.spirit
      .setPosition(this.x, this.y - 30 + Math.sin(this.drift / 520) * 3)
      .setFlipX(this.facing === -1)
      .setScale(1 + 0.16 * this.rush, 1 - 0.08 * this.rush);

    // It walks where it stands, and lets its legs trail when it flies.
    const walks = this.onGround && Math.abs(this.body.velocity.x) > 20;
    const pose = !this.onGround ? 'jump' : walks ? (Math.floor(this.drift / 130) % 2 === 0 ? 'walkA' : 'walkB') : 'idle';
    this.spirit.setTexture(astralPose(this.def.id, pose));

    this.trailTimer += delta;
    if (this.trailTimer >= 45) {
      this.trailTimer = 0;
      this.trail.unshift({ x: this.spirit.x, y: this.spirit.y, angle: this.spirit.angle });
      this.trail.length = Math.min(this.trail.length, 9);
    }
    this.echoes.forEach((echo, index) => {
      const past = this.trail[index * 2 + (this.rush > 0.4 ? 1 : 2)];
      // Two more appear in its wake once it has gathered speed.
      echo.setVisible(past !== undefined && (index < 2 || this.rush > 0.4));
      if (past) echo.setPosition(past.x, past.y).setAngle(past.angle).setFlipX(this.facing === -1);
    });
  }

  kill(): void {
    this.body.setVelocity(0, 0);
    this.body.enable = false;
    this.setVisible(false);
    this.glow.setVisible(false);
    this.spirit.setVisible(false);
    for (const echo of this.echoes) echo.setVisible(false);
  }
}
