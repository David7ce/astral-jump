import Phaser from 'phaser';
import { RECITAL } from '../audio/engine';
import { ASTRAL, DEPTH, PLAYER, TILE } from '../config';
import type { ParsedLevel, SpawnPoint } from '../content/level';
import { charge, FOE, midnightKind, PLANES, seek, stretch, trip, type Charge, type FoeKind } from '../systems/bestiary';
import { lights, type Solid } from '../systems/light';
import type { Point } from '../systems/thread';

/** What the enemies can know about the room, once per frame. Points are feet. */
export interface FoeSight {
  dt: number;
  astral: boolean;
  player: Point;
  /** The body left behind, while it can be hit. */
  body: Point | null;
  veilAt: (x: number, y: number) => boolean;
  /** Inside the light of a lamp: nobody goes in, nobody is hit. */
  safe: (at: Point) => boolean;
  /** Something to be heard, if the player is close enough. */
  cry: (name: 'charge' | 'stalk' | 'dim', at: Point) => void;
}

interface Foe {
  readonly kind: FoeKind;
  readonly x: number;
  step(sight: FoeSight): void;
  /** Does it touch a body with its feet there, in the material plane? */
  hitsBody(at: Point): boolean;
  hitsAstral(at: Point): boolean;
  /** Stops if it stands on the ground; says whether it did. `light` makes it luminous. */
  sleep(seconds: number, light?: boolean): boolean;
  /** For good: the bell has rung. */
  redeem(): void;
  remove(): void;
  readonly y: number;
  readonly awake: boolean;
}

/** The same figure in its body of light. */
const lit = (key: string): string => (key.endsWith('-lit') ? key : `${key}-lit`);

const haloFor = (scene: Phaser.Scene): Phaser.GameObjects.Image =>
  scene.add
    .image(0, 0, 'glow')
    .setTint(0xffd27a)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(1.2)
    .setDepth(DEPTH.actors - 1)
    .setVisible(false);

const shine = (halo: Phaser.GameObjects.Image): void => {
  halo.setVisible(true).setAlpha(0);
  halo.scene.tweens.add({ targets: halo, alpha: 0.55, scale: 1.5, duration: 900, ease: 'Sine.easeOut' });
};

const heart = (at: Point): Point => ({ x: at.x, y: at.y - 22 });

/** A step into the light of a lamp; coming out of one is always allowed. */
const barred = (sight: FoeSight, at: Point, next: Point): boolean =>
  !sight.safe({ x: at.x, y: at.y + 22 }) && sight.safe({ x: next.x, y: next.y + 22 });

/** Everything that walks: shade, charger, stalker, and the turncoat on its feet. */
class GroundFoe implements Foe {
  readonly kind: FoeKind;
  private readonly view: Phaser.GameObjects.Image;
  private readonly from: number;
  private readonly to: number;
  private readonly floor: number;
  private readonly half: number;
  private readonly height: number;
  private dir: 1 | -1;
  private asleep = 0;
  /** Turned by the light into who it was, and not only stopped after landing a hit. */
  private luminous = false;
  private readonly halo: Phaser.GameObjects.Image;
  private mode: Charge;
  /** Turncoat: seconds since the player projected, and whether it has risen. */
  private rising = 0;
  private flying = false;
  private hunting = false;
  /** Charger: was the player in front of it a frame ago? */
  private wasAhead = false;
  private seat: Point = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, kind: FoeKind, spawn: SpawnPoint, level: ParsedLevel) {
    this.kind = kind;
    const range = stretch(level, spawn.tx, spawn.ty, kind === 'walker' ? 14 : 7, kind === 'stalker');
    this.from = range.from * TILE + TILE / 2;
    this.to = range.to * TILE + TILE / 2;
    this.floor = (spawn.ty + 1) * TILE;
    this.dir = spawn.tx % 2 === 0 ? 1 : -1;
    this.mode = { mode: 'patrol', left: 0, dir: this.dir };
    this.view = scene.add
      .image(spawn.tx * TILE + TILE / 2, this.floor, kind)
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.actors);
    this.half = kind === 'walker' ? 9 : 12;
    this.height = this.view.height - 6;
    this.halo = haloFor(scene);
  }

  get x(): number {
    return this.view.x;
  }

  get y(): number {
    return this.view.y;
  }

  step(sight: FoeSight): void {
    // The material world is slow while projected; what hunts the body is not.
    const slow = sight.astral ? sight.dt / ASTRAL.worldTimeScale : sight.dt;
    this.asleep = Math.max(0, this.asleep - sight.dt);
    if (this.asleep === 0 || this.flying) {
      if (this.kind === 'walker') this.patrol(FOE_WALK, slow);
      else if (this.kind === 'charger') this.charger(sight, slow);
      else if (this.kind === 'stalker') this.stalker(sight);
      else this.turncoat(sight, slow);
    }
    const faded = sight.astral && sight.body === null && !this.flying;
    this.view.setAlpha(this.luminous ? 1 : this.asleep > 0 ? 0.35 : faded ? 0.32 : 1);
    const lit = this.luminous;
    this.glow();
    if (lit && !this.luminous) sight.cry('dim', this.view);
  }

  /** Its body of light, and a little aura. It flickers in its last second, before the shadow is back. */
  private glow(): void {
    if (!this.luminous) return;
    if (this.asleep === 0 || this.flying) {
      this.luminous = false;
      if (!this.flying) this.view.setTexture(this.kind);
      this.view.setTint(0xffffff);
      this.halo.setVisible(false);
      return;
    }
    // The others look at you and doubt before they go back. The stalker looks at the
    // moon, not at you, and does not: it knows what it is looking for.
    const stalker = this.kind === 'stalker';
    const steady = stalker || this.asleep > 1 || Math.floor(this.asleep * 10) % 2 === 0;
    this.view.setTexture(steady ? lit(stalker ? 'stalker-up' : this.kind) : this.kind).setTint(0xffffff);
    this.halo
      .setVisible(true)
      .setPosition(this.view.x, this.floor - this.view.height / 2)
      .setAlpha((steady ? 0.5 : 0.2) * Math.min(1, 0.4 + this.asleep / FOE.asleep));
  }

  get shines(): boolean {
    return this.luminous;
  }

  redeem(): void {
    this.view.setAngle(0).setScale(1).setAlpha(1).setTexture(lit(this.view.texture.key)).setTint(0xffffff);
    shine(this.halo.setPosition(this.view.x, this.view.y - (this.flying ? 0 : this.view.height / 2)));
  }

  remove(): void {
    this.view.destroy();
    this.halo.destroy();
  }

  get awake(): boolean {
    return this.asleep === 0 && !this.flying;
  }

  private patrol(speed: number, dt: number): void {
    this.advance(this.dir * speed * dt);
    if (this.view.x >= this.to) this.dir = -1;
    else if (this.view.x <= this.from) this.dir = 1;
  }

  /** Moves inside its stretch; false when it ran into the end of it. */
  private advance(dx: number): boolean {
    const x = Phaser.Math.Clamp(this.view.x + dx, this.from, this.to);
    const free = x === this.view.x + dx;
    this.view.x = x;
    if (dx !== 0) this.view.setFlipX(dx < 0);
    return free;
  }

  private charger(sight: FoeSight, dt: number): void {
    const prey = sight.astral ? sight.body : sight.player;
    const level = prey !== null && prey.y > this.floor - TILE * 2 && prey.y < this.floor + TILE / 2;
    const before = this.mode.mode;
    this.mode = charge(this.mode, this.view.x, level ? prey.x : null, dt);
    if (before === 'patrol' && this.mode.mode === 'warn') sight.cry('charge', this.view);
    this.view.setTint(this.mode.mode === 'warn' ? 0xffd0a0 : 0xffffff);
    if (this.mode.mode === 'warn') {
      this.view.setFlipX(this.mode.dir < 0).setAngle(Math.sin(this.mode.left * 60) * 5);
      return;
    }
    this.view.setAngle(0);
    this.stumble(sight, dt);
    if (this.mode.mode === 'run') {
      if (!this.advance(this.mode.dir * FOE.charger.run * dt)) {
        this.mode = { mode: 'rest', left: FOE.charger.rest, dir: this.mode.dir };
      }
    } else if (this.mode.mode === 'patrol') this.patrol(FOE.charger.patrol, dt);
  }

  /** Whoever jumps over it while it runs sends it past them, onto its seat. */
  private stumble(sight: FoeSight, dt: number): void {
    const { mode, dir, left } = this.mode;
    const ahead = (sight.player.x - this.view.x) * dir > 0;
    const over = !sight.astral && sight.player.y < this.floor - 8 && sight.player.y > this.floor - 4 * TILE;
    if (mode === 'run' && this.wasAhead && !ahead && over) {
      this.mode = trip(this.mode);
      sight.cry('charge', this.view);
    } else if (mode === 'trip') {
      const spent = 1 - left / FOE.charger.trip;
      this.advance(dir * FOE.charger.run * (1 - spent) * dt);
      this.view.setAngle(dir * 28 * Math.sin(spent * Math.PI));
    }
    this.view.setScale(1, this.mode.mode === 'sit' ? 0.72 : 1);
    this.wasAhead = ahead;
  }

  /** It only moves when the body is left alone, and the slow world does not slow it. */
  private stalker(sight: FoeSight): void {
    const target = sight.body ?? sight.player;
    if (sight.body && !this.hunting) sight.cry('stalk', this.view);
    this.hunting = sight.body !== null;
    if (sight.body) {
      const far = sight.body.x - this.view.x;
      this.advance(Math.sign(far) * Math.min(Math.abs(far), FOE.stalker.speed * sight.dt));
    }
    this.view.setFlipX(target.x < this.view.x).setTint(sight.body ? 0xffb0b0 : 0xffffff);
  }

  /** It rises when it sees the astral, and comes down where it took off. */
  private turncoat(sight: FoeSight, dt: number): void {
    this.rising = sight.astral ? this.rising + sight.dt : 0;
    const prey = sight.astral && this.asleep === 0 ? sight.player : null;
    if (!this.flying) {
      const far = prey ? Phaser.Math.Distance.Between(this.view.x, this.floor, prey.x, prey.y) : Infinity;
      if (far > FOE.seeker.sight) this.patrol(FOE.turncoat.walk, dt);
      else if (this.rising >= FOE.turncoat.rise) {
        this.seat = { x: this.view.x, y: this.floor - this.view.height / 2 };
        this.setFlying(true);
      }
      return;
    }
    this.fly(sight, this.seat, prey, FOE.turncoat.fly, FOE.turncoat.back);
    const home = Math.abs(this.view.y - this.seat.y) < 1 && Math.abs(this.view.x - this.seat.x) < 1;
    const gone = prey === null || Phaser.Math.Distance.BetweenPoints(this.seat, heart(prey)) > FOE.seeker.sight;
    if (home && gone) this.setFlying(false);
  }

  private fly(sight: FoeSight, seat: Point, prey: Point | null, speed: number, back: number): void {
    const next = seek(this.view, seat, prey ? heart(prey) : null, sight.dt, speed, back);
    if (sight.astral && (sight.veilAt(next.x, next.y) || barred(sight, this.view, next))) return;
    this.view.setPosition(next.x, next.y);
  }

  private setFlying(on: boolean): void {
    if (on === this.flying) return;
    this.flying = on;
    this.view
      .setTexture(on ? 'seeker' : 'turncoat')
      .setOrigin(0.5, on ? 0.5 : 1)
      .setTint(on ? 0xff9ad8 : 0xffffff);
    this.view.setY(on ? this.seat.y : this.floor);
  }

  hitsBody(at: Point): boolean {
    // On its seat it has forgotten what it ran for.
    if (this.asleep > 0 || this.flying || this.mode.mode === 'trip' || this.mode.mode === 'sit') return false;
    return (
      Math.abs(at.x - this.view.x) < this.half + PLAYER.width / 2 - 4 &&
      at.y > this.floor - this.height + 4 &&
      at.y - PLAYER.height < this.floor
    );
  }

  hitsAstral(at: Point): boolean {
    if (!this.flying) return false;
    const { x, y } = heart(at);
    return Phaser.Math.Distance.Between(this.view.x, this.view.y, x, y) < 24;
  }

  sleep(seconds: number, light = false): boolean {
    this.asleep = Math.max(this.asleep, seconds);
    if (light && !this.flying) this.luminous = true;
    this.mode = { mode: 'patrol', left: 0, dir: this.mode.dir };
    this.view.setAngle(0).setScale(1);
    return !this.flying;
  }
}

const FOE_WALK = 78;

/** What only exists for the astral: the wisp drifts, the seeker comes for you. */
class AirFoe implements Foe {
  readonly kind: FoeKind;
  private readonly view: Phaser.GameObjects.Image;
  private readonly home: Point;
  private readonly phase: number;
  private t = 0;
  private spent = 0;

  constructor(scene: Phaser.Scene, kind: FoeKind, spawn: SpawnPoint) {
    this.kind = kind;
    this.home = { x: spawn.tx * TILE + TILE / 2, y: spawn.ty * TILE };
    this.phase = spawn.tx * 0.7;
    this.view = scene.add
      .image(this.home.x, this.home.y, kind)
      .setScale(1.6)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setDepth(DEPTH.actors);
    scene.tweens.add({
      targets: this.view,
      scale: { from: 1.4, to: 1.8 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  get x(): number {
    return this.view.x;
  }

  get y(): number {
    return this.view.y;
  }

  step(sight: FoeSight): void {
    this.t += sight.dt;
    this.spent = Math.max(0, this.spent - sight.dt);
    this.view.setAlpha(this.spent > 0 ? 0.4 : sight.astral ? 1 : 0.25);
    if (this.kind === 'wisp') {
      this.view.x = this.home.x + Math.sin(this.t * 1.3 + this.phase) * TILE * 0.9;
      this.view.y = this.home.y + Math.cos(this.t * 0.9 + this.phase) * TILE * 0.6;
      this.view.setTint(sight.astral ? 0xd8fbff : 0x88b8e8);
      return;
    }
    const prey = sight.astral && this.spent === 0 ? heart(sight.player) : null;
    const next = seek(this.view, this.home, prey, sight.dt, FOE.seeker.speed, FOE.seeker.back);
    // A veil stops whatever is astral, them included.
    if (sight.astral && (sight.veilAt(next.x, next.y) || barred(sight, this.view, next))) return;
    this.view.setPosition(next.x, next.y);
  }

  remove(): void {
    this.view.destroy();
  }

  get awake(): boolean {
    return this.spent === 0;
  }

  hitsBody(): boolean {
    return false;
  }

  hitsAstral(at: Point): boolean {
    const { x, y } = heart(at);
    return this.spent === 0 && Phaser.Math.Distance.Between(this.view.x, this.view.y, x, y) < 26;
  }

  redeem(): void {
    this.view.setAlpha(1).setTexture(lit(this.kind)).setTint(0xffffff);
    shine(haloFor(this.view.scene).setPosition(this.view.x, this.view.y));
  }

  sleep(seconds: number): boolean {
    this.spent = seconds;
    return false;
  }
}

/** Every enemy of the room, in both planes. The scene only asks who hit what. */
export class Foes {
  private readonly all: Foe[];

  constructor(scene: Phaser.Scene, level: ParsedLevel, spawns: Array<SpawnPoint & { kind: FoeKind }>, midnight: boolean) {
    this.all = spawns.map((spawn) => {
      const kind = midnight ? midnightKind(spawn.kind) : spawn.kind;
      return PLANES[kind].includes('material')
        ? new GroundFoe(scene, kind, spawn, level)
        : new AirFoe(scene, kind, spawn);
    });
  }

  /**
   * Moves them all. `hurt` says whether the hit counted; whoever lands one is
   * spent for a moment, so nobody is hit twice before they can step away.
   */
  step(sight: FoeSight, hurt: (fromX: number) => boolean): void {
    for (const foe of this.all) foe.step(sight);
    for (const foe of this.all) {
      const body = sight.astral ? sight.body : sight.player;
      const hit =
        (body !== null && !sight.safe(body) && foe.hitsBody(body)) ||
        (sight.astral && !sight.safe(sight.player) && foe.hitsAstral(sight.player));
      if (!hit) continue;
      if (hurt(foe.x)) foe.sleep(FOE.spent);
      return;
    }
  }

  /** Is something on foot, and awake, close to that body? */
  threatens(body: Point): boolean {
    return this.all.some(
      (foe) =>
        foe.awake &&
        PLANES[foe.kind].includes('material') &&
        Math.abs(foe.x - body.x) < 4 * TILE &&
        Math.abs(foe.y - body.y) < 40
    );
  }

  /** Who is close enough to be met; what is astral, only from the astral. */
  around(at: Point, astral: boolean): FoeKind[] {
    return this.all
      .filter((foe) => Math.abs(foe.x - at.x) < 7 * TILE && Math.abs(foe.y - at.y) < 6 * TILE)
      .map(({ kind }) => kind)
      .filter((kind) => PLANES[kind].includes('material') || astral);
  }

  /** Out of the room: the stalker, once it is somewhere else. */
  dismiss(kind: FoeKind): void {
    for (const foe of this.all.filter((one) => one.kind === kind)) {
      this.all.splice(this.all.indexOf(foe), 1);
      foe.remove();
    }
  }

  /** Where that one stands, if it is in the room. */
  find(kind: FoeKind): Point | null {
    const foe = this.all.find((one) => one.kind === kind);
    return foe ? { x: foe.x, y: foe.y } : null;
  }

  /** The bell of the tower: one by one they remember, each with its small bell, and stay so. */
  redeem(nth: number): void {
    this.all[nth]?.redeem();
    // Those with no small bell left for them go with the last one.
    if (nth === RECITAL.chimes - 1) for (const foe of this.all.slice(RECITAL.chimes)) foe.redeem();
  }

  /** The light of the body: for a moment, whoever it reaches remembers who it was. */
  dazzle(from: Point, solid: Solid): number {
    return this.near(from, solid).filter((foe) => foe.sleep(FOE.asleep, true)).length;
  }

  /** Would the light reach anyone from there? */
  inLight(from: Point, solid: Solid): boolean {
    return this.near(from, solid).some((foe) => foe.awake);
  }

  private near(from: Point, solid: Solid): Foe[] {
    const radius = FOE.light.tiles * TILE;
    return this.all.filter(
      (foe) => PLANES[foe.kind].includes('material') && lights(from, { x: foe.x, y: foe.y - 14 }, radius, solid)
    );
  }
}
