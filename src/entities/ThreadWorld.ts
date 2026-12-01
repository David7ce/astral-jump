import Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import { Echo, leash, type Point } from '../systems/thread';
import type { EchoSpec, LevelObject } from '../types';
import type { Lamp, Lamps } from './Lamps';
import type { Player } from './Player';

/** What the thread needs from the room. */
export interface ThreadHost {
  scene: Phaser.Scene;
  player: Player;
  lamps: Lamps;
  /** How far the astral goes, in tiles. */
  length: () => number;
  /** The body left behind, or null while the player is in it. */
  ghost: () => Point | null;
  hurt: (fromX: number) => boolean;
  refill: () => void;
  sound: (name: 'saw' | 'echo') => void;
  /** The body has just travelled to a lantern. */
  arrived: (lamp: Lamp) => void;
}

const feet = (tx: number, ty: number): Point => ({ x: tx * TILE + TILE / 2, y: (ty + 1) * TILE });

/** How close to a lantern the astral has to let go, in pixels. */
export const LANTERN_REACH = 88;

/** The thread, plates and gates, cutters and echoes: what ties body and astral. */
export class ThreadWorld {
  private readonly host: ThreadHost;
  private readonly gates = new Map<string, Phaser.GameObjects.Rectangle>();
  private readonly plates: Array<{ at: Point; gate: string; view: Phaser.GameObjects.Rectangle }> = [];
  private readonly cutters: Array<{ view: Phaser.GameObjects.Image; x: number; from: number; to: number; period: number }> = [];
  private readonly echoes: Array<{ spec: EchoSpec; path: Echo; view: Phaser.GameObjects.Image }> = [];
  private clock = 0;
  private hum = 0;

  constructor(host: ThreadHost, objects: readonly LevelObject[]) {
    this.host = host;
    const { scene, player } = host;

    for (const object of objects) {
      if (object.type === 'gate') {
        const gate = scene.add
          .rectangle(object.tx * TILE + TILE / 2, 8 * TILE, 18, 16 * TILE, 0x6a4a2c)
          .setStrokeStyle(2, 0xf2c46b)
          .setDepth(DEPTH.tiles + 2);
        scene.physics.add.existing(gate, true);
        scene.physics.add.collider(player, gate);
        this.gates.set(object.id, gate);
      } else if (object.type === 'plate') {
        const at = feet(object.tx, object.ty);
        const view = scene.add
          .rectangle(at.x, at.y, 44, 8, 0xf2c46b)
          .setOrigin(0.5, 1)
          .setDepth(DEPTH.platforms);
        this.plates.push({ at, gate: object.gate, view });
      } else if (object.type === 'cutter') {
        const x = object.tx * TILE + TILE / 2;
        // Its rail, so the player can read where it goes before trusting it.
        scene.add
          .rectangle(x, object.from * TILE, 2, (object.to - object.from) * TILE, 0xff6a7a, 0.25)
          .setOrigin(0.5, 0)
          .setDepth(DEPTH.platforms);
        this.cutters.push({
          view: scene.add.image(x, 0, 'cutter').setDepth(DEPTH.actors),
          x,
          from: object.from * TILE,
          to: object.to * TILE,
          period: object.period,
        });
      } else if (object.type === 'echo') {
        const view = scene.add
          .image(0, 0, player.texture.key)
          .setOrigin(0.5, 1)
          .setTintFill(0x8a3a6a)
          .setAlpha(0.75)
          .setDepth(DEPTH.actors)
          .setVisible(false);
        this.echoes.push({ spec: object, path: new Echo(object.delay), view });
      }
    }

  }

  /** Once per frame, after the player has moved. */
  step(dt: number): void {
    this.clock += dt;
    const { player } = this.host;
    const ghost = this.host.ghost();

    for (const cutter of this.cutters) {
      const t = (1 - Math.cos((this.clock / cutter.period) * Math.PI * 2)) / 2;
      cutter.view.setPosition(cutter.x, cutter.from + (cutter.to - cutter.from) * t).setAngle(this.clock * 220);
    }
    this.stepPlates(ghost);

    if (!ghost) {
      // The body warms itself at a lantern: the bar comes back whole.
      if (player.onGround && this.host.lamps.near(player, 30, 'lantern')) this.host.refill();
      for (const echo of this.echoes) this.hush(echo);
      return;
    }
    this.pull(ghost, this.host.length() * TILE);
    if (this.stepEchoes(ghost)) return;

    // A saw is heard before it is met, faster the closer it is.
    const near = Math.min(...this.cutters.map(({ view }) => Math.hypot(view.x - player.x, view.y - player.y)));
    this.hum -= dt;
    if (near < 5 * TILE && this.hum <= 0) {
      this.hum = 0.1 + (near / TILE) * 0.05;
      this.host.sound('saw');
    }

    // The cord never breaks: a cutter only hurts what it touches.
    for (const cutter of this.cutters) {
      if (Math.hypot(cutter.view.x - player.x, cutter.view.y - (player.y - 24)) <= 28) {
        this.host.hurt(cutter.x);
        return;
      }
    }
  }

  /** Is there a closed gate in that column? */
  shut(tx: number): boolean {
    for (const gate of this.gates.values()) {
      if (Math.floor(gate.x / TILE) === tx && (gate.body as Phaser.Physics.Arcade.StaticBody).enable) return true;
    }
    return false;
  }

  private stepPlates(ghost: Point | null): void {
    const { player } = this.host;
    const body = ghost ?? (player.onGround ? { x: player.x, y: player.y } : null);
    for (const plate of this.plates) {
      const down = body !== null && Math.abs(body.x - plate.at.x) < 26 && Math.abs(body.y - plate.at.y) < 8;
      plate.view.setScale(1, down ? 0.4 : 1);
      const gate = this.gates.get(plate.gate);
      if (!gate) continue;
      // A gate never closes on top of whoever is crossing it.
      const inside = Math.abs(player.x - gate.x) < 24;
      const open = down || (inside && !(gate.body as Phaser.Physics.Arcade.StaticBody).enable);
      gate.setAlpha(open ? 0.15 : 1);
      (gate.body as Phaser.Physics.Arcade.StaticBody).enable = !open;
    }
  }

  private pull(ghost: Point, length: number): void {
    const { player } = this.host;
    const held = leash(ghost, player, length);
    if (held.taut) {
      const body = player.body;
      body.position.x += held.x - player.x;
      body.position.y += held.y - player.y;
      player.setPosition(held.x, held.y);
      const out = Math.sign(held.x - ghost.x);
      if (body.velocity.x * out > 0) body.velocity.x = 0;
      const up = Math.sign(held.y - ghost.y);
      if (body.velocity.y * up > 0) body.velocity.y = 0;
    }
  }

  private hush(echo: { path: Echo; view: Phaser.GameObjects.Image }): void {
    echo.path.clear();
    echo.view.setVisible(false);
  }

  private stepEchoes(ghost: Point): boolean {
    const { player } = this.host;
    for (const echo of this.echoes) {
      if (ghost.x < echo.spec.from * TILE || ghost.x > (echo.spec.to + 1) * TILE) {
        this.hush(echo);
        continue;
      }
      const at = echo.path.push(this.clock, player);
      if (at && !echo.view.visible) this.host.sound('echo');
      echo.view.setVisible(at !== null);
      if (!at) continue;
      echo.view.setPosition(at.x, at.y).setFlipX(at.x > player.x);
      if (Math.hypot(at.x - player.x, at.y - player.y) <= 20) {
        this.host.hurt(at.x);
        return true;
      }
    }
    return false;
  }

  /** The lantern that takes the body, if the astral let go next to one. */
  comeBack(): Point | null {
    const lantern = this.host.lamps.near(this.host.player, LANTERN_REACH, 'lantern');
    if (!lantern) return null;
    this.host.refill();
    this.host.arrived(lantern);
    return { x: lantern.x, y: lantern.y };
  }
}
