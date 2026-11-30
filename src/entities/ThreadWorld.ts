import Phaser from 'phaser';
import { DEPTH, TILE } from '../config';
import type { ParsedLevel } from '../content/level';
import { cutsThread, Echo, leash, nearestAnchor, type Point } from '../systems/thread';
import type { EchoSpec, LevelObject } from '../types';
import type { Player } from './Player';

/** What the thread needs from the room. */
export interface ThreadHost {
  scene: Phaser.Scene;
  player: Player;
  /** Length of the thread in tiles; 0 leaves the astral loose. */
  length: number;
  /** The body left behind, or null while the player is in it. */
  ghost: () => Point | null;
  hurt: (fromX: number) => boolean;
  refill: () => void;
  /** The body has just travelled to a lantern. */
  arrived: (at: Point) => void;
}

const feet = (tx: number, ty: number): Point => ({ x: tx * TILE + TILE / 2, y: (ty + 1) * TILE });

/** How close to a lantern the astral has to let go, in pixels. */
export const LANTERN_REACH = 44;

/** Lanterns, plates and gates, cutters and echoes: what ties body and astral. */
export class ThreadWorld {
  private readonly host: ThreadHost;
  private readonly lanterns: Array<Point & { glow: Phaser.GameObjects.Image }>;
  private readonly gates = new Map<string, Phaser.GameObjects.Rectangle>();
  private readonly plates: Array<{ at: Point; gate: string; view: Phaser.GameObjects.Rectangle }> = [];
  private readonly cutters: Array<{ view: Phaser.GameObjects.Image; x: number; from: number; to: number; period: number }> = [];
  private readonly echoes: Array<{ spec: EchoSpec; path: Echo; view: Phaser.GameObjects.Image }> = [];
  private readonly ring: Phaser.GameObjects.Arc;
  private clock = 0;

  constructor(host: ThreadHost, level: ParsedLevel, objects: readonly LevelObject[]) {
    this.host = host;
    const { scene, player } = host;

    this.lanterns = level.spawns
      .filter((spawn) => spawn.kind === 'lantern')
      .map(({ tx, ty }) => {
        const at = feet(tx, ty);
        scene.add.image(at.x, at.y, 'lantern').setOrigin(0.5, 1).setDepth(DEPTH.platforms);
        const glow = scene.add
          .image(at.x, at.y - 34, 'glow')
          .setTint(0xffc46b)
          .setAlpha(0.35)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(DEPTH.astralGlow);
        return { ...at, glow };
      });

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

    this.ring = scene.add
      .circle(0, 0, Math.max(1, host.length) * TILE)
      .setStrokeStyle(1, 0xf2c46b, 0.35)
      .setDepth(DEPTH.fx)
      .setVisible(false);
  }

  /** Once per frame, after the player has moved. */
  step(dt: number): void {
    this.clock += dt;
    const { player, length } = this.host;
    const ghost = this.host.ghost();

    for (const cutter of this.cutters) {
      const t = (1 - Math.cos((this.clock / cutter.period) * Math.PI * 2)) / 2;
      cutter.view.setPosition(cutter.x, cutter.from + (cutter.to - cutter.from) * t).setAngle(this.clock * 220);
    }
    this.stepPlates(ghost);

    this.ring.setVisible(ghost !== null && length > 0);
    for (const lantern of this.lanterns) lantern.glow.setScale(1).setAlpha(0.35);
    if (!ghost) {
      // The body warms itself at a lantern: the bar comes back whole.
      if (player.onGround && nearestAnchor(this.lanterns, player, 30)) this.host.refill();
      for (const echo of this.echoes) this.hush(echo);
      return;
    }
    if (length > 0) this.pull(ghost, length * TILE);
    nearestAnchor(this.lanterns, player, LANTERN_REACH)?.glow.setScale(1.7).setAlpha(0.9);
    if (this.stepEchoes(ghost)) return;

    const from = { x: ghost.x, y: ghost.y - 26 };
    const to = { x: player.x, y: player.y - 24 };
    for (const cutter of this.cutters) {
      if (cutsThread(from, to, cutter.view, 14)) {
        this.host.hurt(cutter.x);
        return;
      }
    }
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
    this.ring.setPosition(ghost.x, ghost.y - 22);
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
    this.ring.setStrokeStyle(held.taut ? 2 : 1, 0xf2c46b, held.taut ? 0.9 : 0.35);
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
    const lantern = nearestAnchor(this.lanterns, this.host.player, LANTERN_REACH);
    if (!lantern) return null;
    this.host.refill();
    this.host.arrived({ x: lantern.x, y: lantern.y });
    return { x: lantern.x, y: lantern.y };
  }
}
