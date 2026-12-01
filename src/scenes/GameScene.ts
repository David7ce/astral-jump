import Phaser from 'phaser';
import { ASTRAL, DEPTH, PLAYER, TILE, VIEW_H, VIEW_W } from '../config';
import { forDevice, lines, t } from '../content/strings';
import { CHAPTERS, totalShards } from '../content/chapters';
import { decorColumns } from '../content/decor';
import { nextVolume } from '../core/volume';
import { blinkTo, DoubleTap } from '../systems/blink';
import { LINE, shiftState } from '../ui/layout';
import { MAX_BAR, reachFor, VOICE_BAR, VOICES_HEARD_MAX } from '../content/rules';
import { letGo } from '../content/shards';
import { voiceFor } from '../content/voices';
import { ASTRAL_SOLID, MATERIAL_SOLID, parseLevel, standable, type ParsedLevel, type SpawnPoint, type TileKind } from '../content/level';
import { Emitter, type Bus, type GameEvents } from '../core/events';
import { Input } from '../core/input';
import { gamepad } from '../core/gamepad';
import { activeProfile, lanternNames, loadSettings, saveSettings, writeSave } from '../core/save';
import { completeLevel } from '../core/progress';
import type { Run } from '../core/run';
import { audio, RECITAL } from '../audio/engine';
import { music } from '../audio/music';
import { Backdrop } from '../core/backdrop';
import { Vitals } from '../systems/vitals';
import { AstralSystem } from '../systems/astral';
import { Player } from '../entities/Player';
import { Foes } from '../entities/Enemy';
import { Lamps, type Lamp } from '../entities/Lamps';
import { Sphere } from '../entities/Sphere';
import { LANTERN_REACH, ThreadWorld } from '../entities/ThreadWorld';
import { FOE, isFoe, type FoeKind } from '../systems/bestiary';
import { BRIDGE, Bridges } from '../systems/bridges';
import { lastWall } from '../systems/climb';
import { hourOf } from '../systems/hours';
import { stairAt } from '../systems/stairs';
import { sphereEdge } from '../systems/light';
import type { Point } from '../systems/thread';
import { MovingPlatform, Spinner, type Carried } from '../entities/Platforms';
import { Hud } from '../ui/hud';
import { Dialogue } from '../ui/dialogue';
import { PauseMenu, type PauseEntry } from '../ui/pause';
import { Coach } from '../ui/coach';
import { LightGuide } from '../ui/lightguide';
import { drawIcon } from '../ui/icons';
import { CloseUp } from '../ui/closeup';
import { Belfry } from '../entities/Belfry';
import { Climber } from '../entities/Climber';
import { buildScenery } from '../entities/Scenery';
import { drawStairs } from '../entities/Stairs';
import { FalseLights, Lights } from '../entities/Lights';
import { showTouchPad } from '../ui/touch';
import { hudScale, isTouch } from '../core/device';
import type { AllySpec, Lang, LevelObject, SignSpec, StairsSpec } from '../types';

interface GameData {
  run: Run;
  /** True when coming back from a death: use the checkpoint, not the spawn. */
  respawn?: boolean;
  /** Development only: start here, with no fade. */
  at?: { x: number; y: number };
}

interface Pickup {
  image: Phaser.GameObjects.Image;
  kind: 'potion' | 'shard';
  id: string;
}

interface AllyRuntime {
  spec: AllySpec;
  image: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
}

/** Columns of 1-1 where the lanterns of the players burn, off the way of anything else. */
const LANTERN_SPOTS = [8, 10, 12, 14, 18, 42, 44, 46, 48];

/** Seconds a direction held since before waking up is not trusted at an edge. */
const DROWSY = 1.2;

/** How far whoever talks to you keeps the others away. */
const FRIEND_RADIUS = 3.2 * TILE;

/** How much of a veil shows while it does not block. */
const VEIL_ALPHA = 0.3;

export class GameScene extends Phaser.Scene {
  private run!: Run;
  private lang: Lang = 'es';
  private bus!: Bus;
  private keys!: Input;
  private vitals!: Vitals;
  private astral!: AstralSystem;
  private player!: Player;
  private hud!: Hud;
  private dialogue!: Dialogue;
  private backdrop!: Backdrop;
  private level!: ParsedLevel;

  private worldW = 0;
  private worldH = 0;
  private groundGroup!: Phaser.Physics.Arcade.StaticGroup;
  private ledgeGroup!: Phaser.Physics.Arcade.StaticGroup;
  private wallGroup!: Phaser.Physics.Arcade.StaticGroup;
  private slabGroup!: Phaser.Physics.Arcade.StaticGroup;
  private hazardGroup!: Phaser.Physics.Arcade.StaticGroup;

  private wallTiles: Phaser.GameObjects.Image[] = [];
  private slabTiles: Phaser.GameObjects.Image[] = [];
  private veilTiles: Phaser.GameObjects.Image[] = [];
  private veilGroup!: Phaser.Physics.Arcade.StaticGroup;
  private cells = new Map<string, TileKind>();
  private wallCells = new Set<string>();

  private movers: MovingPlatform[] = [];
  private spinners: Spinner[] = [];
  private foes!: Foes;
  private threads!: ThreadWorld;
  private signs: SignSpec[] = [];
  private pickups: Pickup[] = [];
  private allies: AllyRuntime[] = [];
  private door!: Phaser.GameObjects.Image;
  /** Only the last room of the tower has one. */
  private belfry: Belfry | null = null;
  /** The stalker of the last room, and whether the bell had already rung there. */
  private climber: Climber | null = null;
  private rung = false;
  /** Ends the bell; and whether this player had already heard it before. */
  private endBell: (() => void) | null = null;
  private heard = false;
  private seenFoes = new Set<string>();
  private moonOut = false;
  private stairs: StairsSpec[] = [];
  private onStairs = false;
  private looksUp = false;
  /** Just woken up in the body, with that direction still held. */
  private drowsy: { dir: number; left: number } | null = null;
  private bridges!: Bridges;
  private lamps!: Lamps;
  private sphere!: Sphere;
  private hidden: Lights | null = null;
  private lures!: FalseLights;

  private motes!: Phaser.GameObjects.Particles.ParticleEmitter;
  private astralVeil!: Phaser.GameObjects.Rectangle;
  /** The body left behind while projected, and the thread that ties it. */
  private ghost: Phaser.GameObjects.Image | null = null;
  private thread: Phaser.GameObjects.Graphics | null = null;
  /** Lit under the astral wherever the body could come to it. */
  private footing: Phaser.GameObjects.Ellipse | null = null;
  private pauseMenu!: PauseMenu;
  private coach: Coach | null = null;
  private lightGuide: LightGuide | null = null;
  /** A click or a tap since the last frame: it moves the dialogue on. */
  private clicked = false;

  /** The moving thing the body was left on, and whether it was left standing. */
  private ghostRide: Carried | null = null;
  private ghostStood = false;
  /** Last place where the body stood on something that does not move. */
  private safe: Point | null = null;
  private lightWait = 0;
  private bodyInDanger = false;
  private tap = new DoubleTap(0.28);
  /** Two taps down: with one thumb on the cross, down and up cannot go together. */
  private downTap = new DoubleTap(0.32);
  private wasDown = false;
  private blinkWait = 0;
  private invuln = 0;
  private wasOnGround = true;
  private dead = false;
  private finishing = false;
  private taughtAstral = false;
  private elapsed = 0;

  constructor() {
    super('game');
  }

  create(data: GameData): void {
    this.run = data.run;
    this.lang = loadSettings().language;
    this.dead = false;
    this.finishing = false;
    this.taughtAstral = false;
    // A moment to look around before anything can hit.
    this.invuln = data.respawn ? 1 : 0;
    this.elapsed = 0;
    this.safe = null;
    this.ghostRide = null;
    this.footing = null;
    this.bodyInDanger = false;
    this.belfry = null;
    this.climber = null;
    this.rung = false;
    this.seenFoes = new Set(loadSettings().seenFoes);
    this.bridges = new Bridges(parseLevel(this.run.level));
    this.endBell = null;
    this.drowsy = null;
    this.heard = (loadSettings().completedLevels ?? []).includes('3-5');
    this.lightWait = 0;
    this.wallTiles = [];
    this.slabTiles = [];
    this.veilTiles = [];
    this.ghost = null;
    this.thread = null;
    this.cells.clear();
    this.wallCells.clear();
    this.movers = [];
    this.spinners = [];
    this.stairs = [];
    this.onStairs = false;
    this.looksUp = false;
    this.signs = [];
    this.pickups = [];
    this.allies = [];
    this.pauseMenu = new PauseMenu(this, () => this.lang, () => this.pauseEntries(), () => `${this.run.level.id} · ${this.run.level.name[this.lang]}`);

    this.calmWorld();
    this.tap = new DoubleTap(0.28);
    this.downTap = new DoubleTap(0.32);
    this.wasDown = false;
    this.blinkWait = 0;
    this.bus = new Emitter<GameEvents>();
    const rules = this.run.rules;
    const { stats } = this.run.character;
    this.vitals = new Vitals({ ...stats, maxHp: this.run.maxHp }, this.run.hp);
    this.vitals.setCapacity(stats.maxEnergy * rules.bar + VOICE_BAR * this.run.voices);
    // Every room starts with a full bar, the longer it is the later the chapter.
    this.vitals.energy = this.vitals.maxEnergy;
    this.vitals.reserve = rules.reserve;
    this.vitals.pace = rules.pace;
    this.astral = new AstralSystem(this.vitals, this.bus);

    this.level = parseLevel(this.run.level);
    const last = this.run.isLastLevelOfChapter && rules.anchored && !this.run.tutorial;
    // Back from the map to a tower whose bell has rung: the wall is still not there.
    this.rung = last && this.run.replay && (loadSettings().completedLevels ?? []).includes(this.run.level.id);
    if (this.rung) {
      const gone = lastWall(this.level);
      this.level.tiles = this.level.tiles.filter(({ kind, tx }) => kind !== 'wall' || !gone.includes(tx));
    }
    this.worldW = this.level.width * TILE;
    this.worldH = this.level.height * TILE;

    this.cameras.main.setBackgroundColor('#080a1c');
    this.cameras.main.setBounds(0, 0, this.worldW, this.worldH);
    this.physics.world.setBounds(0, 0, this.worldW, this.worldH);

    this.backdrop = new Backdrop(this, this.worldH, this.run.chapterIndex);
    this.buildTiles();
    this.buildDecor();
    this.buildLanterns();
    buildScenery(this, this.level, this.run.level.id);
    this.moonOut = false;
    this.buildObjects();
    this.buildSpawns(data.respawn === true, data.at);
    this.buildUi();
    const met = last ? this.foes.find('stalker') : null;
    this.climber = last ? new Climber(this, met?.x ?? 0) : null;
    if (this.rung) {
      this.foes.dismiss('stalker');
      this.climber?.sit(this.edge());
      this.backdrop.dawn(1);
    }
    this.sphere = new Sphere(this, reachFor(rules, this.run.voices) * TILE);
    this.hidden = this.run.tutorial ? null : new Lights(this, this.level);
    this.lures = new FalseLights(this, this.run.level.objects);
    this.backdrop.maskAstral(this.sphere.mask);
    this.astralVeil.setMask(this.sphere.mask);
    this.wireEvents();

    this.keys = new Input(this);
    this.clicked = false;
    this.input.on('pointerdown', () => {
      this.clicked = true;
    });
    // Nobody should die because the window lost the focus.
    const onBlur = () => {
      this.input.keyboard?.resetKeys();
      if (!this.pauseMenu.isOpen && !this.dialogue.isOpen && !this.dead && !this.finishing) this.openPause();
    };
    this.game.events.on(Phaser.Core.Events.BLUR, onBlur);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, onBlur);
      this.keys.destroy();
      showTouchPad(false);
      this.calmWorld();
    });

    music.play(this.run.chapter.theme);
    music.setAstral(false);
    music.setVolume(0.9);

    if (isTouch()) new CloseUp(this);
    this.showCapacity();
    if (!data.at) this.cameras.main.fadeIn(420, 5, 4, 12);
  }

  private showCapacity(): void {
    this.hud.setCapacity(
      this.vitals.maxEnergy /
        (this.run.character.stats.maxEnergy * MAX_BAR + VOICE_BAR * VOICES_HEARD_MAX),
      this.vitals.reserve
    );
  }

  /**
   * The scene clock and the music filter outlive the room. Leaving while
   * projected (restart, map, title) must not leave them slowed and muffled.
   */
  private calmWorld(): void {
    this.time.timeScale = 1;
    audio.setAstral(false);
    music.setAstral(false);
  }

  // -------------------------------------------------------------------------
  // Building
  // -------------------------------------------------------------------------

  private buildTiles(): void {
    this.groundGroup = this.physics.add.staticGroup();
    this.ledgeGroup = this.physics.add.staticGroup();
    this.wallGroup = this.physics.add.staticGroup();
    this.slabGroup = this.physics.add.staticGroup();
    this.veilGroup = this.physics.add.staticGroup();
    this.hazardGroup = this.physics.add.staticGroup();

    for (const tile of this.level.tiles) {
      const key = `${tile.tx},${tile.ty}`;
      this.cells.set(key, tile.kind);
      if (tile.kind === 'wall') this.wallCells.add(key);
    }

    for (const tile of this.level.tiles) {
      const cx = tile.tx * TILE + TILE / 2;
      switch (tile.kind) {
        case 'ground': {
          const above = this.cells.get(`${tile.tx},${tile.ty - 1}`);
          const capped = above !== 'ground' && above !== 'wall';
          const texture = capped
            ? 'tile-ground-top'
            : tile.tx % 3 === 0
              ? 'tile-ground-1'
              : 'tile-ground-0';
          const image = this.groundGroup.create(cx, tile.ty * TILE + TILE / 2, texture) as
            Phaser.Physics.Arcade.Image;
          image.setDepth(DEPTH.tiles).setTint(this.run.rules.stone);
          break;
        }
        case 'wall': {
          const image = this.wallGroup.create(
            cx,
            tile.ty * TILE + TILE / 2,
            'tile-wall'
          ) as Phaser.Physics.Arcade.Image;
          image.setDepth(DEPTH.tiles + 1).setTint(this.run.rules.stone);
          this.wallTiles.push(image);
          break;
        }
        case 'platform': {
          const image = this.ledgeGroup.create(cx, tile.ty * TILE + 4, 'tile-platform') as
            Phaser.Physics.Arcade.Image;
          image.setDepth(DEPTH.platforms).setTint(this.run.rules.stone);
          break;
        }
        case 'astral': {
          const image = this.slabGroup.create(cx, tile.ty * TILE + 4, 'tile-astral') as
            Phaser.Physics.Arcade.Image;
          image.setDepth(DEPTH.astralOverlay).setAlpha(0.16);
          this.slabTiles.push(image);
          break;
        }
        case 'veil': {
          const image = this.veilGroup.create(
            cx,
            tile.ty * TILE + TILE / 2,
            'tile-veil'
          ) as Phaser.Physics.Arcade.Image;
          image.setDepth(DEPTH.astralOverlay).setAlpha(VEIL_ALPHA);
          this.veilTiles.push(image);
          break;
        }
        case 'hazard': {
          const image = this.hazardGroup.create(cx, tile.ty * TILE + TILE - 8, 'tile-hazard') as
            Phaser.Physics.Arcade.Image;
          image.setDepth(DEPTH.tiles + 1);
          // Only drawn: the floor is where it was, and so is the harm.
          this.add.image(cx, (tile.ty + 1) * TILE, 'tile-pit').setOrigin(0.5, 0).setDepth(DEPTH.tiles + 1);
          break;
        }
      }
    }
  }

  /** Columns behind everything that moves. Depth only: they collide with nothing. */
  private buildDecor(): void {
    for (const tx of decorColumns(this.level)) {
      // The belfry has pillars of its own.
      if (this.run.level.id === '3-5' && tx > 96) continue;
      const x = tx * TILE + TILE / 2;
      const top = (this.run.chapterIndex === 2 ? 12 : 9) * TILE;
      const tall = 16 * TILE - top;
      const column = this.add.graphics().setDepth(DEPTH.tiles - 2);
      column.fillStyle(0x0b0916, 0.9);
      column.fillRect(x - 7, top, 14, tall);
      column.fillRect(x - 11, 16 * TILE - 10, 22, 10);
      column.fillStyle(0x2e2650, 0.9);
      column.fillRect(x - 4, top, 2, tall - 10);
      if (this.run.chapterIndex === 1) {
        // The wheels: brass on top of every shaft.
        this.add.image(x, top, 'gear').setTint(0x3a2c18).setDepth(DEPTH.tiles - 2);
      } else if (this.run.chapterIndex === 2) {
        // The astral tower is broken: the shafts end in a splinter of light.
        column.fillStyle(0x0b0916, 0.9);
        column.fillTriangle(x - 7, top, x + 7, top, x + 5, top - 26);
        column.fillStyle(0x8fe6ff, 0.7);
        column.fillRect(x + 2, top - 22, 2, 18);
      } else {
        column.fillStyle(0x0b0916, 0.9);
        column.fillRect(x - 13, top - 10, 26, 10);
      }
    }
  }

  /** At the foot of the tower burn the lanterns of the players of this browser who left theirs. */
  private buildLanterns(): void {
    if (this.run.tutorial || this.run.level.id !== '1-1') return;
    lanternNames().slice(0, LANTERN_SPOTS.length).forEach((name, index) => {
      const x = LANTERN_SPOTS[index] * TILE + TILE / 2;
      const y = 16 * TILE;
      this.add.image(x, y - 34, 'glow').setTint(0xffb45c).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5).setAlpha(0.4).setDepth(DEPTH.astralGlow);
      this.add.image(x, y, 'lantern').setOrigin(0.5, 1).setDepth(DEPTH.tiles + 1);
      this.add.text(x, y - 62, name, { fontFamily: 'monospace', fontSize: '13px', color: '#fff0c8' }).setOrigin(0.5).setStroke('#1a0f1c', 4).setDepth(DEPTH.tiles + 1);
    });
  }

  private buildObjects(): void {
    for (const object of this.run.level.objects as LevelObject[]) {
      if (object.type === 'mover') this.movers.push(new MovingPlatform(this, object));
      else if (object.type === 'spinner') this.spinners.push(new Spinner(this, object));
      else if (object.type === 'sign') this.signs.push(object);
      else if (object.type === 'stairs') {
        this.stairs.push(object);
        drawStairs(this, object);
      }
    }
  }

  private buildSpawns(respawn: boolean, at?: { x: number; y: number }): void {
    const checkpoint =
      respawn &&
      this.run.checkpoint &&
      this.run.checkpoint.chapterIndex === this.run.chapterIndex &&
      this.run.checkpoint.levelIndex === this.run.levelIndex &&
      standable(this.level, this.run.checkpoint.x, this.run.checkpoint.y)
        ? this.run.checkpoint
        : null;

    this.lamps = new Lamps(this, this.level, this.run.level.id, this.run.lit);
    // Whoever continues from a lamp finds it burning.
    const home = checkpoint && this.lamps.near(checkpoint, 48);
    if (home) {
      this.run.lit.add(home.id);
      this.lamps.show(home, 0.4);
    }

    const spawnX = at ? at.x : checkpoint ? checkpoint.x : this.level.player.tx * TILE + TILE / 2;
    const spawnY = at ? at.y : checkpoint ? checkpoint.y : this.level.player.ty * TILE + TILE;

    for (const spawn of this.level.spawns) {
      const x = spawn.tx * TILE + TILE / 2;
      const y = spawn.ty * TILE + TILE;

      switch (spawn.kind) {
        case 'potion': {
          const image = this.add
            .image(x, y - 6, 'pickup-energy')
            .setOrigin(0.5, 1)
            .setDepth(DEPTH.actors);
          this.tweens.add({
            targets: image,
            y: image.y - 6,
            duration: 1300,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.pickups.push({
            image,
            kind: spawn.kind,
            id: spawn.id,
          });
          break;
        }
        case 'shard': {
          if (this.run.shards.has(spawn.id)) break;
          const glow = this.add
            .image(x, y - 20, 'glow')
            .setTint(0xffc46b)
            .setAlpha(0.45)
            .setScale(0.7)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(DEPTH.astralGlow);
          const image = this.add
            .image(x, y - 20, 'shard')
            .setScale(1.4)
            .setDepth(DEPTH.actors)
            .setData('glow', glow);
          this.tweens.add({
            targets: [image, glow],
            y: { from: y - 24, to: y - 14 },
            duration: 1600,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
          this.tweens.add({
            targets: glow,
            alpha: { from: 0.25, to: 0.6 },
            duration: 1100,
            yoyo: true,
            repeat: -1,
          });
          this.pickups.push({
            image,
            kind: 'shard',
            id: spawn.id,
          });
          break;
        }
        case 'door':
          break;
        case 'ally': {
          const spec = this.run.level.objects.find(
            (object): object is AllySpec =>
              object.type === 'ally' && object.tx === spawn.tx && object.ty === spawn.ty
          );
          if (!spec) break;
          const glow = this.add
            .image(x, y - 34, 'glow')
            .setTint(spec.astral ? 0xdfe6ff : 0x8fe6ff)
            .setAlpha(0.32)
            .setScale(spec.astral ? 1.8 : 1)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(spec.astral ? DEPTH.actors : DEPTH.astralGlow);
          const image = this.add
            .image(x, y, spec.astral ? 'lumen' : 'ally')
            .setOrigin(0.5, 1)
            .setScale(1.3)
            .setDepth(DEPTH.actors);
          this.allies.push({ spec, image, glow });
          break;
        }
      }
    }

    this.buildDoor();

    this.player = new Player(this, spawnX, spawnY, this.run.character);    this.player.body.setCollideWorldBounds(false);
    this.player.setProjected(false);

    this.physics.add.collider(this.player, this.groundGroup);
    this.addLedge(this.ledgeGroup);
    this.physics.add.collider(this.player, this.wallGroup, undefined, () =>
      this.astral.active ? false : true
    );
    // Bridges: down through them with the down key, never up. The body only while they hold.
    this.physics.add.collider(this.player, this.slabGroup, undefined, (_player, other) => {
      const slab = other as Phaser.Physics.Arcade.Image;
      if (!this.astral.active && !this.bridges.holds(Math.floor(slab.x / TILE), Math.floor(slab.y / TILE))) return false;
      const { body } = this.player;
      const solid = slab.body as Phaser.Physics.Arcade.StaticBody;
      const above = body.prev.y + body.height <= solid.top + 6;
      const under = body.prev.y >= solid.bottom - 6;
      return above ? !this.keys.downHeld && !this.player.lettingGo : under;
    });
    this.physics.add.collider(this.player, this.veilGroup, undefined, () => this.astral.active);
    this.physics.add.overlap(this.player, this.hazardGroup, () => this.hurt(this.player.x));

    this.foes = new Foes(
      this,
      this.level,
      this.level.spawns.filter((spawn): spawn is SpawnPoint & { kind: FoeKind } => isFoe(spawn.kind)),
      this.run.midnight
    );
    this.threads = new ThreadWorld(
      {
        scene: this,
        player: this.player,
        lamps: this.lamps,
        length: () => reachFor(this.run.rules, this.run.voices),
        ghost: () => this.leftBody(),
        hurt: (x) => this.hurt(x),
        refill: () => this.vitals.refillEnergy(this.vitals.maxEnergy),
        sound: (name) => audio.sfx(name),
        arrived: (lamp) => this.arriveAt(lamp),
      },
      this.run.level.objects
    );

    for (const mover of this.movers) {
      this.addLedge(mover.image);
    }
    for (const spinner of this.spinners) {
      for (const pad of spinner.pads) this.addLedge(pad.image);
    }

    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setDeadzone(220, 110);
  }

  /**
   * Ledges, movers and wheels: solid for the body. The astral goes through them
   * from below and from the sides, rests on top, and drops with the down key.
   */
  private addLedge(ledge: Phaser.Types.Physics.Arcade.ArcadeColliderType): void {
    this.physics.add.collider(this.player, ledge, undefined, (_player, other) => {
      if (!this.astral.active) return !this.player.lettingGo;
      const { body } = this.player;
      const top = (other as Phaser.Physics.Arcade.Image).body!.top;
      return !this.keys.downHeld && body.velocity.y >= 0 && body.prev.y + body.height <= top + 6;
    });
  }

  private buildDoor(): void {
    const x = this.level.door.tx * TILE + TILE / 2;
    const y = this.level.door.ty * TILE + TILE;
    const glow = this.add
      .image(x, y - 34, 'glow')
      .setTint(0xc9b6ff)
      .setAlpha(0.4)
      .setScale(1.6)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.astralGlow);
    this.tweens.add({
      targets: glow,
      alpha: { from: 0.25, to: 0.6 },
      duration: 1800,
      yoyo: true,
      repeat: -1,
    });
    this.door = this.add
      .image(x, y, 'door')
      .setOrigin(0.5, 1)
      .setScale(1.7)
      .setDepth(DEPTH.platforms);
    if (this.run.isLastLevelOfChapter && this.run.rules.anchored) this.belfry = new Belfry(this, x, y, this.edge().x + 22);
  }

  /** Three strokes: the tower gives the hour again, and the sun comes up with them. */
  private ringBell(done: () => void): void {
    const { belfry } = this;
    if (!belfry) {
      done();
      return;
    }
    this.hud.hush();
    // The music steps aside: the recital is all that is heard.
    music.stop();
    const { x, y } = this.door;
    const { main } = this.cameras;
    main.stopFollow();
    main.setFollowOffset(0, 0);
    main.pan(x + 40, y - 170, 1800, 'Sine.easeInOut');
    this.player.setFlipX(false);
    this.time.delayedCall(450, () => {
      audio.recital();
      // All but one. It did not want the body: it wanted to get here.
      this.foes.dismiss('stalker');
      belfry.heal = () => {
        this.vitals.heal(1);
        this.hud.setHp(this.vitals.hp, this.vitals.maxHp);
        this.run.hp = this.vitals.hp;
      };
      belfry.play((nth) => this.foes.redeem(nth));
      this.openWall();
      this.backdropDawn();
      if (!this.rung) {
        this.time.delayedCall(500, () => this.climber?.arrive(x - 15.5 * TILE, this.edge(), (at) => this.stairHeight(at) ?? y));
      }
    });
    const after = (seconds: number, what: () => void) => this.time.delayedCall(450 + seconds * 1000, what);
    after(9.4, () => {
      const words = voiceFor(this.run.character.id, 'bell');
      if (words) this.hud.speak(words[this.lang]);
    });
    // Not lit by you, like the others: left, as someone left them for you.
    after(13.2, () => this.hangLantern(x - 46, y));
    this.endBell = () => {
      this.endBell = null;
      this.hud.hush();
      done();
    };
    after(RECITAL.end, () => this.endBell?.());
  }

  private backdropDawn(): void {
    this.time.delayedCall(5200, () => this.backdrop.dawn(8000));
  }

  /** In 1-4 the moon waits behind the last veil, for whoever crosses it with the body. */
  private watchMoon(): void {
    if (this.moonOut || this.run.level.id !== '1-4' || this.astral.active) return;
    const last = Math.max(...this.level.tiles.filter(({ kind }) => kind === 'veil').map(({ tx }) => tx));
    if (this.player.x < (last + 1) * TILE) return;
    this.moonOut = true;
    this.backdrop.shineMoon(1);
  }

  private hangLantern(x: number, y: number): void {
    audio.sfx('lamp');
    // Only its head, from a hook of the door: this one has no post.
    const lamp = this.add.image(x, y - 58, 'lantern').setOrigin(0.5, 0).setScale(1.3).setAlpha(0).setDepth(DEPTH.platforms);
    lamp.setCrop(0, 0, lamp.width, 15);
    const hook = this.add.graphics().setAlpha(0).setDepth(DEPTH.platforms);
    hook.lineStyle(2, 0x2e2650, 1).lineBetween(x, y - 62, x + 14, y - 62).lineBetween(x, y - 62, x, y - 56);
    const glow = this.add.image(x, y - 49, 'glow').setTint(0xffb45c).setBlendMode(Phaser.BlendModes.ADD).setScale(2.2).setAlpha(0).setDepth(DEPTH.astralGlow);
    this.tweens.add({ targets: [lamp, hook], alpha: 1, duration: 500 });
    this.tweens.add({ targets: glow, alpha: 0.7, duration: 1200 });
  }

  /** The far end of the room, where the floor stops and the sky begins. */
  private edge(): Point {
    const floor = this.level.tiles.filter(({ kind, ty }) => kind === 'ground' && ty === 16).map(({ tx }) => tx);
    return { x: (Math.max(...floor) + 1) * TILE - 22, y: (this.level.door.ty + 1) * TILE };
  }

  /** The last wall turns into light, and is not there. */
  private openWall(): void {
    const gone = lastWall(parseLevel(this.run.level));
    const tiles = this.wallTiles.filter((tile) => gone.includes(Math.floor(tile.x / TILE)));
    this.wallTiles = this.wallTiles.filter((tile) => !tiles.includes(tile));
    for (const tile of tiles) tile.setTintFill(0xfff0c8);
    this.tweens.add({ targets: tiles, alpha: 0, duration: 1100, ease: 'Sine.easeIn' });
  }

  /** The SHIFT key is drawn until it has been learned; a phone has it under the thumb. */
  private teachesKey(): boolean {
    return !isTouch();
  }

  private buildUi(): void {
    this.hud = new Hud(this, this.lang, { key: this.teachesKey() });
    this.dialogue = new Dialogue(this, this.lang);

    this.hud.setRoom(this.run.tutorial ? '' : (this.run.midnight ? '☾ ' : '') + this.run.level.id);
    this.hud.setShards(this.run.shards.size);
    this.hud.setTime(this.run.timeMs);
    this.hud.setHp(this.vitals.hp, this.vitals.maxHp);
    this.hud.setEnergy(this.vitals.ratio, false, this.astral.locked);
    this.buildPauseButton();
    this.lightGuide = new LightGuide(this);
    this.coach = this.run.tutorial ? new Coach(this, this.lang, () => this.leaveLessons()) : null;

    this.astralVeil = this.add
      .rectangle(0, 0, VIEW_W, VIEW_H, 0x2f5fbf, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.fog - 1)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.motes = this.add.particles(0, 0, 'spark', {
      x: { min: 0, max: VIEW_W },
      y: { min: 0, max: VIEW_H },
      lifespan: 5200,
      speedY: { min: -26, max: -8 },
      speedX: { min: -8, max: 8 },
      scale: { start: 0.5, end: 0 },
      alpha: { start: 0.7, end: 0 },
      quantity: 1,
      frequency: 140,
      blendMode: 'ADD',
    });
    this.motes.setScrollFactor(0).setDepth(DEPTH.fog);
    this.motes.stop();

    this.time.delayedCall(500, () => {
      const voice = voiceFor(this.run.character.id, this.run.level.id);
      const title = t(this.lang, 'toast.level', { name: this.run.level.name[this.lang] });
      this.hud.toast(title, 'plain');
      if (voice && !this.dialogue.isOpen) this.hud.speak(voice[this.lang]);
    });
  }

  private buildPauseButton(): void {
    // A finger needs more room than a pointer.
    const [w, h] = isTouch() ? [70, 64] : [44, 44];
    const k = hudScale();
    const at: [number, number] = [VIEW_W - 28 * k, LINE * k];
    const icon = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);
    drawIcon(icon, 'pause', 0xf2e8d5);
    icon.setScale(k).setPosition(...at);
    this.add
      .zone(...at, w, h)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => drawIcon(icon, 'pause', 0x8fe6ff))
      .on('pointerout', () => drawIcon(icon, 'pause', 0xf2e8d5))
      .on('pointerdown', () => {
        if (!this.pauseMenu.isOpen && !this.dialogue.isOpen && !this.dead && !this.finishing) this.openPause();
      });
  }

  private wireEvents(): void {
    this.bus.on('astral:enter', () => {
      this.onAstral(true);
      if (!this.taughtAstral) {
        this.taughtAstral = true;
        this.hud.toast(t(this.lang, this.run.rules.anchored ? 'toast.thread' : 'toast.astral'), 'good');
      }
    });
    this.bus.on('astral:exit', ({ reason }) => {
      const left = this.ghost ? { x: this.ghost.x, y: this.ghost.y } : null;
      const astral = { x: this.player.x, y: this.player.y };
      const back = this.wakeUpAt(reason);
      if (back) this.placeBody(back);
      // Waking up somewhere else with a key still down must not walk off an edge.
      if (back && reason !== 'manual' && reason !== 'level') this.drowsy = { dir: this.keys.moveX, left: DROWSY };
      else if (back && left && Math.hypot(back.x - astral.x, back.y - astral.y) > 40) this.drowsy = { dir: this.keys.moveX, left: DROWSY };
      this.onAstral(false);
      // The body goes to where the astral stands, or the astral comes back to it.
      const moved = left !== null && Math.hypot(this.player.x - left.x, this.player.y - left.y) > 24;
      if (reason !== 'level' && reason !== 'hurt' && left) this.passage(moved ? left : astral, moved);
      if (reason === 'empty') {
        if (!this.run.rules.anchored) this.unstick();
        this.hud.toast(t(this.lang, 'toast.empty'), 'bad');
      }
    });
    this.bus.on('astral:denied', ({ reason }) => {
      audio.sfx('denied');
      if (reason === 'burnout') this.hud.toast(t(this.lang, 'toast.empty'), 'bad');
    });
    this.bus.on('potion:taken', () => {
      this.hud.toast(t(this.lang, 'toast.energy'), 'good');
    });
    this.bus.on('shard:taken', ({ total }) => {
      this.hud.setShards(total);
      const count = t(this.lang, 'toast.shard', { n: `${total}/${totalShards()}` });
      const words = letGo(total);
      this.hud.toast(words ? `${count}\n${words[this.lang]}` : count, 'good');
    });
    this.bus.on('checkpoint:saved', ({ healed }) => {
      this.hud.toast(t(this.lang, healed ? 'toast.savedHeal' : 'toast.saved'), 'good');
    });
  }

  // -------------------------------------------------------------------------
  // Frame
  // -------------------------------------------------------------------------

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;
    gamepad.update();
    this.keys.poll(gamepad.state);
    this.hud.update(dt);
    const clicked = this.clicked;
    this.clicked = false;
    const playing = !this.pauseMenu.isOpen && !this.dialogue.isOpen && !this.dead && !this.finishing;
    const ready =
      this.run.rules.light &&
      !this.astral.active &&
      this.lightWait === 0 &&
      this.vitals.energy >= FOE.light.cost &&
      this.foes.inLight(this.heart(), this.opaque);
    // The first room that has light teaches it, until it is used once.
    const learning = this.run.level.id === '2-1' && !this.run.seen.has('lesson:light');
    showTouchPad(!this.pauseMenu.isOpen, { light: this.run.rules.light, ready, learning, idle: !playing });
    this.lightGuide?.update(this.lang, { unlocked: this.run.rules.light, playing, ready, learning, after: this.hud.afterBar });

    if (this.pauseMenu.isOpen) {
      this.updatePause();
      return;
    }

    if (this.dialogue.isOpen) {
      // All of them are spent: one press must not answer twice.
      const advance = [this.keys.consume('interact'), this.keys.consume('jump'), this.keys.consume('navConfirm'), clicked].some(Boolean);
      this.dialogue.update(dt, advance);
      return;
    }

    if (this.dead || this.finishing) {
      // Only whoever has already heard it may cut it short.
      const press = [this.keys.consume('interact'), this.keys.consume('jump'), this.keys.consume('navConfirm'), clicked].some(Boolean);
      if (press && this.heard) this.endBell?.();
      this.sphere.step(dt, null, this.player);
      this.paintWorlds();
      return;
    }

    this.run.timeMs += dt * 1000;
    this.hud.setTime(this.run.timeMs);

    if (this.keys.consume('pause')) {
      this.openPause();
      return;
    }
    if (this.keys.consume('mute')) this.toggleMute();
    if (this.keys.consume('quit') && this.run.tutorial) {
      this.leaveLessons();
      return;
    }
    if (this.keys.consume('restart')) {
      this.restartLevel(false);
      return;
    }

    if (this.invuln > 0) {
      this.invuln = Math.max(0, this.invuln - dt);
      this.player.setAlpha(this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0 ? 0.35 : 1);
    }

    // Leaving the body inside a veil would wedge the astral in it.
    this.climbStairs();
    const held = this.keys.astralHeld && (this.astral.active || !this.embeddedIn('veil'));
    this.lightWait = Math.max(0, this.lightWait - dt);
    if (this.keys.consume('interact')) this.light();
    this.treadBridges(dt);
    this.astral.update(dt, held, this.canMaterialise());
    this.coach?.update(this.player.x, this.astral.active);
    this.hud.setEnergy(this.vitals.ratio, this.astral.active, this.astral.locked);
    this.hud.setHp(this.vitals.hp, this.vitals.maxHp);
    this.showKey();

    let jump = this.keys.consume('jump');
    const down = this.keys.downHeld;
    const twice = down && !this.wasDown && this.downTap.press(this.elapsed);
    this.wasDown = down;
    // Down twice, or down and jump: the body lets go of the ledge instead of jumping.
    if ((twice || (jump && down)) && !this.astral.active && this.onLedge()) {
      this.player.letGo();
      jump = false;
    }
    this.blinkWait = Math.max(0, this.blinkWait - dt);
    if (jump && this.astral.active && this.tap.press(this.elapsed)) this.blink();
    const jumped = this.player.move(
      dt,
      this.awakeMove(dt),
      jump,
      this.keys.jumpHeld,
      this.astral.speedScale,
      this.astral.active,
      this.keys.downHeld
    );
    if (jumped) audio.sfx('jump');
    if (!this.wasOnGround && this.player.onGround) audio.sfx('land');
    this.wasOnGround = this.player.onGround;

    this.updatePlatforms(dt);
    this.climbStairs();

    // The world has a ceiling and walls of its own: flight must not leave the map.
    const body = this.player.body;
    if (body.top < 0) {
      body.position.y = 0;
      if (body.velocity.y < 0) this.player.setVelocityY(0);
    }
    if (body.left < 0) body.position.x = 0;
    if (body.right > this.worldW) body.position.x = this.worldW - body.width;

    if (!this.astral.active && this.standsOnStone()) this.safe = { x: this.player.x, y: this.player.y };

    this.threads.step(dt);
    if (this.astral.active) this.drawThread();
    if (!this.dead) {
      this.foes.step(
        {
          dt,
          astral: this.astral.active,
          player: { x: this.player.x, y: this.player.y },
          body: this.run.rules.bodyVulnerable ? this.leftBody() : null,
          safe: (at) => this.lamps.safe(at) || this.byAFriend(at),
          cry: (name, at) => {
            if (Math.abs(at.x - this.player.x) >= VIEW_W / 2) return;
            if (name === 'dim') audio.dim();
            else audio.sfx(name);
          },
          veilAt: (x, y) => this.cells.get(`${Math.floor(x / TILE)},${Math.floor(y / TILE)}`) === 'veil',
        },
        (x) => this.hurt(x)
      );
    }
    if (this.dead) return;
    this.meet();
    this.readSigns();
    this.warnBody();

    this.checkPickups();
    this.checkLamps();
    this.lamps.step(dt, this.leftBody() ? this.player : null, LANTERN_REACH);
    this.sphere.step(dt, this.leftBody(), this.player);
    this.showFooting();
    const lit = this.hidden?.step(dt, this.astral.active ? this.player : null, (x, y) => this.sphere.holds(x, y)) ?? 0;
    if (lit > 0) {
      this.vitals.refillEnergy(ASTRAL.lightEnergy * lit);
      audio.sfx('shard');
    }
    const caught = this.lures.step(
      dt,
      this.astral.active ? this.player : null,
      this.leftBody(),
      (x, y) => this.sphere.holds(x, y),
      (x, y) => {
        const kind = this.cells.get(`${Math.floor(x / TILE)},${Math.floor(y / TILE)}`);
        return kind !== undefined && ASTRAL_SOLID.has(kind);
      }
    );
    const lanterns = this.lamps.all.filter((lamp) => lamp.kind === 'lantern' && lamp.lit);
    if (this.climber?.step(lanterns, this.foes.find('stalker'), this.player)) this.foes.dismiss('stalker');
    if (caught > 0) {
      this.vitals.drainEnergy(ASTRAL.lightEnergy * caught);
      audio.sfx('denied');
    }
    this.paintWorlds();
    this.checkDoor();
    this.checkAllies();

    if (this.player.y > this.worldH + 90) {
      // With the thread, what falls is the astral: it only wakes up.
      if (this.astral.active && this.run.rules.anchored) this.astral.forceExit('hurt');
      else this.die();
    }

    // The hour runs across the whole chapter: room 1 starts it, the last room ends it.
    const rooms = this.run.chapter.levels.length;
    const across = Phaser.Math.Clamp(this.player.x / this.worldW, 0, 1);
    this.backdrop.update(this.elapsed * 1000, this.backdrop.astralAmount, hourOf(this.run.level.id, across, (this.run.levelIndex + across) / rooms));
    this.watchMoon();
  }

  private updatePlatforms(dt: number): void {
    for (const mover of this.movers) mover.update();
    // The wheels are moved by hand: the slow world has to slow them too.
    for (const spinner of this.spinners) spinner.update(this.astral.active ? dt / ASTRAL.worldTimeScale : dt);

    const carried: Array<{ dx: number; dy: number; supports: boolean }> = [];
    // Arcade already carries a body standing on a platform that moves by
    // velocity, so only the pads we reposition by hand are carried here.
    for (const spinner of this.spinners) {
      for (const pad of spinner.pads) {
        carried.push({ dx: pad.dx, dy: pad.dy, supports: pad.supports(this.player.body) });
      }
    }
    for (const entry of carried) {
      if (entry.supports) this.player.carryBy(entry.dx, entry.dy);
    }
    // The body rides whatever it was left on.
    if (this.ghost && this.ghostRide) {
      this.ghost.x += this.ghostRide.dx;
      this.ghost.y += this.ghostRide.dy;
    }
    for (const mover of this.movers) mover.commit();
    for (const spinner of this.spinners) {
      for (const pad of spinner.pads) pad.commit();
    }
  }

  // -------------------------------------------------------------------------
  // World queries
  // -------------------------------------------------------------------------

  /** The body left behind while projected. */
  private leftBody(): Point | null {
    return this.astral.active && this.ghost ? { x: this.ghost.x, y: this.ghost.y } : null;
  }

  private padUnder(): Carried | null {
    return (
      [...this.movers, ...this.spinners.flatMap((spinner) => spinner.pads)].find((pad) =>
        pad.supports(this.player.body)
      ) ?? null
    );
  }

  /** A moving floor under the feet or just below them: as forgiving as stone. */
  private padBelow(): Carried | null {
    const pads = [...this.movers, ...this.spinners.flatMap((spinner) => spinner.pads)];
    return this.padUnder() ?? pads.find((pad) => pad.catches(this.player.body)) ?? null;
  }

  /** On a ledge, a mover or a wheel, with no firm ground under either foot. */
  private onLedge(): boolean {
    if (!this.player.onGround) return false;
    if (this.padUnder()) return true;
    const { body } = this.player;
    const row = Math.floor((body.bottom + 2) / TILE);
    const under = [body.left + 1, body.right - 1].map((x) => this.cells.get(`${Math.floor(x / TILE)},${row}`));
    return under.includes('platform') && under.every((kind) => kind === undefined || kind === 'platform');
  }

  private standsOnStone(): boolean {
    if (!this.player.onGround) return false;
    const tx = Math.floor(this.player.x / TILE);
    const kind = this.cells.get(`${tx},${Math.floor((this.player.body.bottom + 2) / TILE)}`);
    return kind === 'ground' || kind === 'platform';
  }

  /**
   * Where the player wakes up. A blow always returns them to the body (to firm
   * ground, if it was left in the air); with the thread, only a lantern moves it.
   */
  private wakeUpAt(reason: 'manual' | 'recall' | 'empty' | 'hurt' | 'level'): Point | null {
    if (!this.ghost || reason === 'level') return null;
    const body = { x: this.ghost.x, y: this.ghost.y };
    if (reason === 'hurt') return this.ghostStood ? body : (this.safe ?? body);
    if (reason === 'recall') return this.ghostStood ? body : (this.safe ?? body);
    if (!this.run.rules.anchored) {
      // Let go over a moving floor: the body appears standing on it.
      if (reason !== 'manual') return null;
      const pad = this.standsOnStone() ? null : this.padBelow();
      if (pad) return { x: this.player.x, y: pad.top };
      return this.settled() ? null : this.landing();
    }
    // Left in the air, the body is on firm ground when its astral comes back to it.
    return (reason === 'manual' ? this.threads.comeBack() : null) ?? (this.ghostStood ? body : (this.safe ?? body));
  }

  private placeBody({ x, y }: Point): void {
    this.player.setPosition(x, y);
    this.player.body.reset(x, y);
  }

  /** A lantern took the body: it is a save point too. */
  private arriveAt(lamp: Lamp): void {
    this.invuln = Math.max(this.invuln, 0.6);
    this.lightLamp(lamp);
  }

  /** Once per run: a soft light that stays, a save and a place nobody can hit. */
  private lightLamp(lamp: Lamp): void {
    if (this.run.lit.has(lamp.id)) return;
    this.run.lit.add(lamp.id);
    this.lamps.show(lamp);
    const healed = lamp.kind === 'altar' && this.vitals.hp < this.vitals.maxHp;
    if (healed) this.vitals.heal(1);
    this.run.checkpoint = {
      chapterIndex: this.run.chapterIndex,
      levelIndex: this.run.levelIndex,
      x: lamp.x,
      y: lamp.y,
    };
    this.run.hp = this.vitals.hp;
    if (this.run.persists) writeSave(this.run.toSave());
    audio.sfx('lamp');
    this.bus.emit('checkpoint:saved', { healed });
  }

  /** The body blushes when something is about to reach it. */
  private warnBody(): void {
    const body = this.leftBody();
    const danger =
      body !== null && this.run.rules.bodyVulnerable && !this.lamps.safe(body) && this.foes.threatens(body);
    if (danger && !this.bodyInDanger) audio.sfx('denied');
    this.bodyInDanger = danger;
    if (!this.ghost) return;
    const beat = Math.sin(this.elapsed * 14) > 0;
    this.ghost.setTint(danger ? (beat ? 0xff5a5a : 0xffb0a0) : 0x8fe6ff);
  }

  /** Inside the sphere the room looks astral; outside it stays as it was. */
  private paintWorlds(): void {
    const { stone } = this.run.rules;
    const paint = (tile: Phaser.GameObjects.Image, on: number, off: number) => {
      const inside = this.sphere.holds(tile.x, tile.y);
      const alpha = inside ? on : off;
      if (tile.alpha === alpha) return inside;
      tile.setAlpha(alpha);
      return inside;
    };
    for (const tile of this.wallTiles) tile.setTint(paint(tile, 0.5, 1) ? 0xa8ecff : stone);
    for (const tile of this.slabTiles) {
      // A bridge that holds the body shows it, and flickers before it stops.
      const left = this.bridges.remaining(Math.floor(tile.x / TILE), Math.floor(tile.y / TILE));
      const firm = left > BRIDGE.warn || (left > 0 && Math.floor(left * 9) % 2 === 0);
      paint(tile, 1, firm ? 0.92 : 0.16);
      tile.setTint(left > 0 ? 0xfff0c8 : 0xffffff);
    }
    for (const tile of this.veilTiles) paint(tile, 1, VEIL_ALPHA);
    for (const { spec, image, glow } of this.allies) {
      if (!spec.astral) continue;
      const whole = this.sphere.holds(image.x, image.y - 24);
      image.setAlpha(whole ? 1 : 0.16);
      glow.setAlpha(whole ? 0.7 : 0.2);
    }
  }

  /**
   * You can only come back to the body with your feet on something that exists
   * in the material world. Letting go in mid-air, inside a wall or on an astral
   * slab returns to where the body was left.
   */
  /** Just woken up with a direction still held: it walks, but not off an edge nor into spikes. Jumping says one is awake. */
  private awakeMove(dt: number): number {
    const asked = this.keys.moveX;
    if (!this.drowsy) return asked;
    this.drowsy.left -= dt;
    if (asked !== this.drowsy.dir || this.drowsy.left <= 0 || asked === 0 || this.astral.active || this.keys.jumpHeld) {
      this.drowsy = null;
      return asked;
    }
    return this.perilAhead(asked) ? 0 : asked;
  }

  private perilAhead(dir: number): boolean {
    if (!this.player.onGround) return false;
    const tx = Math.floor((this.player.x + dir * 20) / TILE);
    const ty = Math.floor((this.player.body.bottom - 2) / TILE);
    const floor = this.cells.get(`${tx},${ty + 1}`);
    if (this.cells.get(`${tx},${ty}`) === 'hazard') return true;
    return floor !== 'ground' && floor !== 'platform' && this.padUnder() === null && !this.bridges.holds(tx, ty + 1);
  }

  /** The slab under the feet, if there is one. */
  private slabBelow(gap = 4): { tx: number; ty: number } | null {
    const { body } = this.player;
    const ty = Math.floor((body.bottom + gap) / TILE);
    for (const x of [this.player.x, body.left + 2, body.right - 2]) {
      const tx = Math.floor(x / TILE);
      if (this.cells.get(`${tx},${ty}`) === 'astral') return { tx, ty };
    }
    return null;
  }

  private treadBridges(dt: number): void {
    const slab = this.slabBelow();
    if (!this.astral.active) this.bridges.step(dt);
    else if (slab && this.player.onGround && this.bridges.tread(slab.tx, slab.ty)) {
      audio.firm();
      // A run of light along it, from where it was stepped on.
      for (const tile of this.slabTiles) {
        const tx = Math.floor(tile.x / TILE);
        const ty = Math.floor(tile.y / TILE);
        if (!this.bridges.same(tx, ty, slab)) continue;
        const flash = this.add.image(tile.x, tile.y, 'glow').setTint(0xfff0c8).setBlendMode(Phaser.BlendModes.ADD).setScale(1, 0.4).setAlpha(0).setDepth(DEPTH.fx);
        this.tweens.add({ targets: flash, alpha: 0.9, delay: Math.abs(tx - slab.tx) * 45, duration: 110, yoyo: true, hold: 60, onComplete: () => flash.destroy() });
      }
    }
  }

  /** Where the astral stands, or is about to, the bridge takes the body. */
  private overBridge(): boolean {
    const slab = this.slabBelow() ?? this.slabBelow(20);
    return slab !== null && this.bridges.holds(slab.tx, slab.ty);
  }

  /** It stands there, or is about to. */
  private settled(): boolean {
    return !this.embeddedInWall() && (this.standsOnStone() || this.stoneJustBelow() || this.overBridge());
  }

  /**
   * A shoulder in the wall, or a foot past the edge, is no reason to lose the whole
   * way: the closest spot within a step where the body fits and has floor.
   */
  private landing(): Point | null {
    const { body } = this.player;
    const free = (x: number, y: number) => {
      for (const px of [x - body.halfWidth + 1, x + body.halfWidth - 1]) {
        for (const py of [y - 2, y - body.halfHeight, y - body.height + 2]) {
          const kind = this.cells.get(`${Math.floor(px / TILE)},${Math.floor(py / TILE)}`);
          if (kind === 'wall' || kind === 'ground' || kind === 'hazard') return false;
        }
      }
      return true;
    };
    for (const dx of [0, 6, -6, 12, -12, 18, -18, 24, -24]) {
      for (const gap of [2, 8, 26]) {
        const x = this.player.x + dx;
        const row = Math.floor((body.bottom + gap) / TILE);
        const kind = this.cells.get(`${Math.floor(x / TILE)},${row}`);
        if ((kind === 'ground' || kind === 'platform') && free(x, row * TILE)) return { x, y: row * TILE };
      }
    }
    return null;
  }

  private canMaterialise(): boolean {
    // With the thread the body never moves with the astral: it can always return.
    if (this.run.rules.anchored) return true;
    return (!this.embeddedInWall() && (this.settled() || this.padBelow() !== null)) || this.landing() !== null;
  }

  /** Skimming the ground is standing on it: nobody lets go on the exact pixel. */
  private stoneJustBelow(): boolean {
    const { body } = this.player;
    const tx = Math.floor(this.player.x / TILE);
    return [8, 26].some((gap) => {
      const kind = this.cells.get(`${tx},${Math.floor((body.bottom + gap) / TILE)}`);
      return kind === 'ground' || kind === 'platform';
    });
  }

  /** Is any part of the body inside a wall cell? */
  private embeddedInWall(): boolean {
    return this.embeddedIn('wall');
  }

  private embeddedIn(kind: TileKind): boolean {
    const body = this.player.body;
    const x0 = Math.floor(body.left / TILE);
    const x1 = Math.floor((body.right - 1) / TILE);
    const y0 = Math.floor(body.top / TILE);
    const y1 = Math.floor((body.bottom - 1) / TILE);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (this.cells.get(`${x},${y}`) === kind) return true;
      }
    }
    return false;
  }

  /** If the bar ran out inside a wall, find the nearest free tile. */
  private unstick(): void {
    if (this.canMaterialise()) return;
    // Running dry in open air is not a trap: only a body wedged in masonry has
    // to be pulled out, otherwise the rescue would teleport a player who was
    // simply mid-flight when the energy hit zero.
    if (!this.embeddedInWall()) return;
    const body = this.player.body;
    const originX = Math.floor(this.player.x / TILE);
    const originY = Math.floor((body.top + body.height / 2) / TILE);
    for (let step = 1; step <= 6; step += 1) {
      for (const [dx, dy] of [
        [0, -step],
        [step, 0],
        [-step, 0],
        [0, step],
      ]) {
        const tx = originX + dx;
        const ty = originY + dy;
        if (!this.wallCells.has(`${tx},${ty}`) && !this.wallCells.has(`${tx},${ty - 1}`)) {
          const x = tx * TILE + TILE / 2;
          const y = ty * TILE + TILE;
          this.player.body.reset(x, y);
          this.player.setPosition(x, y);
          return;
        }
      }
    }
  }

  /** Whoever is met for the first time goes into the bestiary. */
  private meet(): void {
    if (this.run.tutorial) return;
    const fresh = this.foes.around(this.player, this.astral.active).filter((kind) => !this.seenFoes.has(kind));
    if (fresh.length === 0) return;
    for (const kind of fresh) this.seenFoes.add(kind);
    const settings = loadSettings();
    saveSettings({ ...settings, seenFoes: [...new Set([...(settings.seenFoes ?? []), ...fresh])] });
  }

  private readSigns(): void {
    if (this.signs.length === 0 || this.player.x < this.signs[0].tx * TILE) return;
    const sign = this.signs.shift();
    if (sign && !this.run.seen.has(`sign:${this.run.level.id}:${sign.tx}`)) {
      this.run.seen.add(`sign:${this.run.level.id}:${sign.tx}`);
      this.hud.toast(forDevice(sign.text[this.lang]), 'good');
    }
  }

  // -------------------------------------------------------------------------
  // Interactions
  // -------------------------------------------------------------------------

  private checkPickups(): void {
    const px = this.player.x;
    const py = this.player.y - 22;
    for (const pickup of this.pickups) {
      if (!pickup.image.active) continue;
      if (Phaser.Math.Distance.Between(px, py, pickup.image.x, pickup.image.y - 10) > 34) continue;

      if (pickup.kind === 'shard') {
        this.run.shards.add(pickup.id);
        const settings = loadSettings();
        saveSettings({ ...settings, collectedShards: [...new Set([...(settings.collectedShards ?? []), pickup.id])] });
        this.vitals.refillEnergy(ASTRAL.shardEnergy);
        audio.sfx('shard');
        this.bus.emit('shard:taken', { id: pickup.id, total: this.run.shards.size });
        const glow = pickup.image.getData('glow') as Phaser.GameObjects.Image | undefined;
        glow?.destroy();
      } else {
        this.vitals.refillEnergy(ASTRAL.potionEnergy);
        audio.sfx('potion');
        this.bus.emit('potion:taken', {});
      }
      pickup.image.destroy();
    }
  }

  private checkLamps(): void {
    if (this.lamps.all.length === 0) return;
    const lamp = this.lamps.passing(this.player);
    if (!lamp) return;
    // With the thread, the astral only lights what can take the body.
    if (this.run.rules.anchored && this.astral.active && lamp.kind === 'altar') return;
    this.lightLamp(lamp);
  }

  private checkDoor(): void {
    if (!this.door || (this.run.rules.anchored && this.astral.active)) return;
    const near =
      Phaser.Math.Distance.Between(this.player.x, this.player.y, this.door.x, this.door.y - 30) <
      64;
    if (near) this.finishLevel();
  }

  /** The height of the stairs there, if there are any. */
  private stairHeight(x: number): number | null {
    for (const stairs of this.stairs) {
      const y = stairAt(stairs, x);
      if (y !== null) return y;
    }
    return null;
  }

  /** Walking up and down them, with no jump: the feet follow the line of the steps. */
  private climbStairs(): void {
    if (this.stairs.length === 0) return;
    const { body } = this.player;
    const floor = this.stairHeight(this.player.x);
    const near = floor !== null && body.velocity.y >= 0 && body.bottom >= floor - (this.onStairs ? 18 : 2);
    this.onStairs = near;
    if (!near || floor === null) return;
    body.position.y += floor - body.bottom;
    body.velocity.y = 0;
    body.blocked.down = true;
    // From here the bell is seen: the camera lifts its eyes.
    if (!this.looksUp && !this.finishing) {
      this.looksUp = true;
      this.tweens.add({ targets: this.cameras.main.followOffset, x: -140, y: 150, duration: 2200, ease: 'Sine.easeInOut' });
    }
  }

  /** Whoever talks to you is a safe place too: nobody is hit, and nobody flies in. */
  private byAFriend(at: Point): boolean {
    return this.allies.some(({ image }) => Math.hypot(image.x - at.x, image.y - at.y) <= FRIEND_RADIUS);
  }

  private checkAllies(): void {
    for (const ally of this.allies) {
      // With a body, talking needs both feet on the ground; a soul without one hears in flight.
      if (ally.spec.astral ? !this.astral.active : this.astral.active || !this.player.onGround) continue;
      const near =
        Phaser.Math.Distance.Between(
          this.player.x,
          this.player.y,
          ally.image.x,
          ally.image.y - 24
        ) < (ally.spec.reach ?? 54);
      if (!near) continue;
      const { again } = ally.spec;
      const key = `${again ? 'again' : 'ally'}:${this.run.level.id}:${ally.spec.name}`;
      if (this.run.seen.has(key)) continue;
      this.run.seen.add(key);
      if (!again) {
        this.vitals.grow(VOICE_BAR);
        this.showCapacity();
        this.sphere.radius = reachFor(this.run.rules, this.run.voices) * TILE;
      }
      if (ally.spec.gift) {
        this.vitals.refillEnergy(ally.spec.gift);
        audio.sfx('save');
      }
      this.talk(ally.spec);
      return;
    }
  }

  private talk(spec: AllySpec): void {
    // Who speaks to the astral does not send it back to its body.
    if (!spec.astral) this.astral.forceExit('level');
    this.physics.pause();
    // One text at a time: what the hud was saying gives way.
    this.hud.hush();
    this.hud.quiet();
    this.dialogue.show((this.lang === 'en' && spec.nameEn) || spec.name, lines(this.lang, spec.lines).map((line) => line.replace('{name}', activeProfile()?.name ?? '')), () => {
      if (!spec.again) this.hud.toast(t(this.lang, 'toast.voice'), 'good');
      // The moon, as if it answered.
      if (spec.astral) this.backdrop.shineMoon(0.85);
      this.physics.resume();
      this.keys.flush();
      // Time to look around again before anything can hurt.
      this.invuln = Math.max(this.invuln, 1.2);
    });
  }

  // -------------------------------------------------------------------------
  // Astral
  // -------------------------------------------------------------------------

  /** A sphere of light around the body: whoever it reaches remembers. Stone cuts it. */
  private light(): void {
    if (!this.run.rules.light || this.astral.active || this.lightWait > 0 || !this.vitals.spend(FOE.light.cost)) {
      audio.sfx('denied');
      return;
    }
    this.lightWait = FOE.light.wait;
    const from = this.heart();
    const radius = FOE.light.tiles * TILE;
    const edge = sphereEdge(from, radius, 180, this.opaque);
    // A soft ball of light; the stone around it is the mask that cuts it.
    const cut = this.make.graphics({}, false);
    cut.fillStyle(0xffffff).fillPoints(edge.map(({ x, y }) => new Phaser.Math.Vector2(x, y)), true);
    const ball = (key: string, size: number, tint: number) =>
      this.add
        .image(from.x, from.y, key)
        .setDisplaySize(size, size)
        .setTint(tint)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setMask(cut.createGeometryMask())
        .setDepth(DEPTH.fx);
    const balls = [ball('glow', radius * 2.2, 0xffd890), ball('sphere', radius * 2, 0xffcf80)];
    for (const image of balls) {
      const { scale } = image;
      image.setAlpha(0.85).setScale(scale * 0.25);
      this.tweens.add({ targets: image, scale, duration: 160, ease: 'Sine.easeOut' });
    }
    this.tweens.add({
      targets: balls,
      alpha: 0,
      delay: 240,
      duration: 480,
      onComplete: () => {
        for (const image of balls) image.clearMask(true).destroy();
        cut.destroy();
      },
    });
    const seen = this.climber?.shine(from, radius, this.opaque) === true;
    const reached = this.foes.dazzle(from, this.opaque) + (seen ? 1 : 0);
    // Learned when it reaches someone, not when it is wasted on nobody.
    if (reached > 0) this.run.seen.add('lesson:light');
    audio.illume(reached);
  }

  private heart(): Point {
    return { x: this.player.x, y: this.player.y - 24 };
  }

  /** What stops the light: stone, ledges, walls and closed gates. */
  private readonly opaque = (x: number, y: number): boolean => {
    const tx = Math.floor(x / TILE);
    const kind = this.cells.get(`${tx},${Math.floor(y / TILE)}`);
    return (kind !== undefined && MATERIAL_SOLID.has(kind)) || this.threads.shut(tx);
  };

  /** Astral jump: two quick taps of jump, through walls but never a veil. */
  private blink(): void {
    if (this.blinkWait > 0 || this.run.rules.anchored) return;
    const body = this.player.body;
    const dir = this.keys.moveX < 0 ? -1 : this.keys.moveX > 0 ? 1 : this.player.facing;
    const from = this.player.x;
    const x = blinkTo(
      { x: from, top: body.top, bottom: body.bottom },
      dir,
      this.level.width,
      (tx, ty) => this.cells.get(`${tx},${ty}`)
    );
    // Nothing to gain against a veil: do not charge for it.
    if (Math.abs(x - from) < TILE || !this.vitals.spend(ASTRAL.blinkCost)) {
      audio.sfx('denied');
      return;
    }
    this.blinkWait = ASTRAL.blinkWait;
    const y = this.player.y;
    const streak = this.add
      .rectangle((from + x) / 2, y - 28, Math.abs(x - from), 10, 0x8fe6ff, 0.6)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setDepth(DEPTH.player - 1);
    this.tweens.add({ targets: streak, alpha: 0, scaleY: 0.1, duration: 120, onComplete: () => streak.destroy() });
    this.player.setPosition(x, y);
    body.reset(x, y);
    audio.sfx('blip');
  }

  private onAstral(active: boolean): void {
    this.physics.world.timeScale = active ? ASTRAL.worldTimeScale : 1;
    this.time.timeScale = active ? ASTRAL.worldTimeScale : 1;
    this.tweens.timeScale = active ? ASTRAL.worldTimeScale : 1;

    this.player.setProjected(active);
    this.backdrop.setAstral(active);
    audio.setAstral(active);
    music.setAstral(active);
    audio.sfx(active ? 'astralIn' : 'astralOut');

    this.tweens.add({
      targets: this.astralVeil,
      alpha: active ? 0.16 : 0,
      duration: 220,
    });

    if (active) {
      this.motes.start();
      this.leaveBody();
    } else {
      this.motes.stop();
      this.rejoinBody();
    }
  }

  /** The body stays where the projection started, with a thread to the astral. */
  private leaveBody(): void {
    const x = this.player.x;
    const y = this.player.y;
    this.ghost?.destroy();
    this.thread?.destroy();
    this.ghostStood = this.player.onGround;
    this.ghostRide = this.padUnder();

    this.ghost = this.add
      .image(x, y, this.player.texture.key)
      .setOrigin(0.5, 1)
      .setTint(0x8fe6ff)
      .setAlpha(this.run.rules.bodyVulnerable ? 0.6 : 0.3)
      .setFlipX(this.player.flipX)
      .setDepth(DEPTH.player - 2);
    this.thread = this.add.graphics().setDepth(DEPTH.player - 2);
    this.drawThread();
  }

  private rejoinBody(): void {
    this.ghost?.destroy();
    this.ghost = null;
    this.thread?.destroy();
    this.thread = null;
    this.footing?.setVisible(false);
  }

  /** Here the body can come: a ring at the feet says so before letting go. */
  private showFooting(): void {
    // Up in the tower only a lantern takes the body: there the ring is at its foot.
    const lantern = this.astral.active && this.run.rules.anchored ? this.lamps.near(this.player, LANTERN_REACH, 'lantern') : null;
    const ready = this.astral.active && (this.run.rules.anchored ? lantern !== null : this.canMaterialise());
    if (!ready) {
      this.footing?.setVisible(false);
      return;
    }
    this.footing ??= this.add.ellipse(0, 0, 40, 10).setStrokeStyle(2, 0xd9f7ff, 1).setDepth(DEPTH.player + 1);
    const pad = this.padUnder() ?? this.padBelow();
    this.footing
      .setVisible(true)
      .setPosition(lantern?.x ?? this.player.x, lantern?.y ?? (!this.standsOnStone() && pad ? pad.top : this.player.y))
      .setAlpha(0.55 + 0.3 * Math.sin(this.elapsed * 9));
  }

  /**
   * One body is left and the other taken: what was there comes apart into light,
   * the light crosses, and the body is made of it again.
   */
  private passage(from: Point, whole: boolean): void {
    const { x, y } = this.player;
    const key = this.player.texture.key;
    const figure = (at: Point) =>
      this.add.image(at.x, at.y, key).setOrigin(0.5, 1).setFlipX(this.player.flipX).setTintFill(0xd9f7ff).setDepth(DEPTH.player + 1);
    if (Math.hypot(x - from.x, y - from.y) > 12) {
      const old = figure(from).setAlpha(whole ? 0.9 : 0.5);
      this.tweens.add({ targets: old, scaleX: 0.1, scaleY: 1.35, alpha: 0, duration: 200, ease: 'Sine.easeIn', onComplete: () => old.destroy() });
      for (let i = 0; i < 12; i += 1) {
        const high = 4 + (i / 11) * 38;
        const mote = this.add
          .image(from.x + Math.sin(i * 2.4) * 9, from.y - high, 'glow')
          .setTint(this.run.rules.anchored ? 0xffe9b8 : 0xd9f7ff)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(0.22)
          .setDepth(DEPTH.fx);
        this.tweens.add({ targets: mote, x, y: y - high, delay: 40 + i * 8, duration: 220, ease: 'Cubic.easeInOut', onComplete: () => mote.destroy() });
      }
    }
    // Made again out of light, wherever the body goes meanwhile.
    const fresh = figure({ x, y });
    this.tweens.add({
      targets: fresh,
      alpha: { from: 1, to: 0 },
      scaleX: { from: 0.5, to: 1 },
      scaleY: { from: 1.3, to: 1 },
      duration: 400,
      ease: 'Sine.easeInOut',
      onUpdate: () => fresh.setPosition(this.player.x, this.player.y),
      onComplete: () => fresh.destroy(),
    });
  }

  private drawThread(): void {
    const ghost = this.ghost;
    const thread = this.thread;
    if (!ghost || !thread) return;
    const ax = ghost.x;
    const ay = ghost.y - 20;
    const { x: bx, y: by } = this.player.chest;
    // Taut: it barely gives, and less the further it is pulled.
    const sag = Math.max(1, 5 - Math.hypot(bx - ax, by - ay) * 0.015);
    const steps = 12;

    // Silver while the body follows, gold once the tower ties you to it.
    const [metal, halo] = this.run.rules.anchored ? [0xf2c46b, 0xffe9b8] : [0xd5def0, 0xffffff];
    thread.clear();
    for (const [width, alpha] of [[6, 0.16], [1.5, 0.95]]) {
      thread.lineStyle(width, metal, alpha);
      thread.beginPath();
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const x = ax + (bx - ax) * t;
        const y = ay + (by - ay) * t + Math.sin(Math.PI * t) * sag;
        if (i === 0) thread.moveTo(x, y);
        else thread.lineTo(x, y);
      }
      thread.strokePath();
    }
    thread.fillStyle(halo, 0.9);
    thread.fillCircle(bx, by, 1.6);
  }

  // -------------------------------------------------------------------------
  // Damage and flow
  // -------------------------------------------------------------------------

  /** Says whether the hit counted. */
  private hurt(fromX: number): boolean {
    if (this.invuln > 0 || this.dead || this.finishing) return false;
    const projected = this.astral.active;
    this.invuln = PLAYER.hurtMs / 1000;
    this.astral.forceExit('hurt');
    const died = this.vitals.hurt(1);
    audio.sfx('hurt');
    this.cameras.main.shake(140, 0.008);
    // Waking up is push enough: a shove from there could end in a pit.
    if (projected) this.player.body.setVelocity(0, 0);
    else {
      this.player.body.setVelocity(
        this.player.x < fromX ? -PLAYER_KNOCK_X : PLAYER_KNOCK_X,
        -PLAYER_KNOCK_Y
      );
    }
    this.hud.setHp(this.vitals.hp, this.vitals.maxHp);
    if (died) this.die();
    return true;
  }

  private die(): void {
    if (this.dead) return;
    this.dead = true;
    this.astral.forceExit('level');
    audio.sfx('die');
    this.player.kill();
    this.cameras.main.shake(240, 0.012);
    this.cameras.main.fadeOut(420, 5, 4, 12);
    this.time.delayedCall(600, () => this.restartLevel(true));
  }

  /**
   * The door takes the player in: they walk to it, light widens in the gap and
   * swallows them. The last one of the tower and of the attic takes its time.
   */
  private openDoor(last: boolean, done: () => void): void {
    const { x, y } = this.door;
    const slow = last ? 2.2 : 1;
    const light = this.add
      .rectangle(x, y, 4, last ? 96 : 62, 0xfff0c8, 0.95)
      .setOrigin(0.5, 1)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(0.2, 0)
      .setDepth(DEPTH.player - 1);
    const halo = this.add
      .image(x, y - 34, 'glow')
      .setTint(0xffe2a8)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setDepth(DEPTH.player - 1);
    this.tweens.add({ targets: light, scaleY: 1, duration: 180 * slow, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: light, scaleX: last ? 12 : 8, delay: 180 * slow, duration: 320 * slow, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: halo, alpha: 0.9, scale: last ? 6 : 2.6, duration: 560 * slow, ease: 'Sine.easeOut' });
    this.player.setFlipX(x < this.player.x);
    this.tweens.add({ targets: this.player, x, y, duration: 260 * slow, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: this.player, alpha: 0, scaleX: 0.7, scaleY: 0.7, delay: 260 * slow, duration: 300 * slow });
    if (last) {
      for (let ring = 0; ring < 3; ring += 1) {
        const circle = this.add.circle(x, y - 34, 12).setStrokeStyle(2, 0xf2c46b, 0.9).setDepth(DEPTH.fx);
        this.tweens.add({ targets: circle, scale: 14, alpha: 0, delay: 350 + ring * 260, duration: 900, onComplete: () => circle.destroy() });
      }
    }
    audio.sfx('door');
    // After the bell, nothing else has to sound: its last note is still there.
    if (last && !this.belfry) audio.sfx('win');
    this.time.delayedCall(260 * slow, () => this.cameras.main.fadeOut(420 * slow, 255, 240, 200));
    this.time.delayedCall(720 * slow, done);
  }

  private restartLevel(fromDeath: boolean): void {
    this.run.hp = this.run.maxHp;
    this.run.refill();
    this.scene.restart({ run: this.run, respawn: fromDeath });
  }

  private finishLevel(): void {
    if (this.finishing) return;
    this.finishing = true;
    this.astral.forceExit('level');
    this.run.hp = this.vitals.hp;
    this.run.refill();
    if (!this.run.tutorial) {
      saveSettings(completeLevel(loadSettings(), this.run.chapterIndex, this.run.levelIndex));
    }
    if (this.run.replay && this.run.shards.size >= totalShards()) {
      saveSettings({ ...loadSettings(), bonusUnlocked: true });
    }
    // Freeze the room: nothing may hurt, push or drop the player any more.
    this.physics.pause();
    this.player.body.enable = false;
    const last = this.run.isLastLevelOfChapter && this.run.chapterIndex >= CHAPTERS.findIndex((c) => c.id === 'tower');
    this.ringBell(() => this.openDoor(last, () => {
      if (this.run.tutorial) {
        this.leaveLessons();
        return;
      }
      if (this.run.replay) {
        this.scene.start('world-map', { character: this.run.character.id, selectedId: this.run.level.id });
        return;
      }
      if (!this.run.isLastLevelOfChapter) {
        this.run.levelIndex += 1;
        this.run.checkpoint = null;
        if (this.run.persists) writeSave(this.run.toSave());
        this.scene.restart({ run: this.run });
      } else {
        this.scene.start('story', {
          run: this.run,
          kind: 'outro',
          chapterIndex: this.run.chapterIndex,
        });
      }
    }));
  }

  /** Finished or skipped: on to the run that was waiting, or back to the title. */
  private leaveLessons(): void {
    saveSettings({ ...loadSettings(), tutorialDone: true });
    const { next } = this.run;
    if (next) this.scene.start('story', { run: next, kind: 'story', chapterIndex: 0 });
    else this.scene.start('title', { focus: 'tutorial' });
  }

  // -------------------------------------------------------------------------
  // Pause and settings
  // -------------------------------------------------------------------------

  private toggleMute(): void {
    const muted = audio.toggleMute();
    saveSettings({ ...loadSettings(), mute: muted });
    this.pauseMenu.refresh();
  }

  private showKey(): void {
    this.hud.setKey(
      shiftState({
        held: this.keys.astralHeld,
        active: this.astral.active,
        locked: this.astral.locked,
        energy: this.vitals.energy,
      })
    );
  }

  private changeVolume(channel: 'music' | 'sfx', value: number): void {
    const music = channel === 'music' ? value : audio.musicVolume;
    const sfx = channel === 'sfx' ? value : audio.sfxVolume;
    audio.setVolumes(music, sfx);
    saveSettings({ ...loadSettings(), musicVolume: music, sfxVolume: sfx });
    if (channel === 'sfx') audio.sfx('shard');
  }

  private toggleLanguage(): void {
    this.lang = this.lang === 'es' ? 'en' : 'es';
    saveSettings({ ...loadSettings(), language: this.lang });
    this.rebuildUi();
    this.coach?.setLang(this.lang);
    this.pauseMenu.rebuild();
  }

  /** Rebuilds the HUD and the dialogue with the current language. */
  private rebuildUi(): void {
    const ratio = this.vitals.ratio;
    this.hud.destroy();
    this.dialogue.destroy();
    this.hud = new Hud(this, this.lang, { key: this.teachesKey() });
    this.dialogue = new Dialogue(this, this.lang);
    this.hud.setRoom(this.run.tutorial ? '' : (this.run.midnight ? '☾ ' : '') + this.run.level.id);
    this.hud.setShards(this.run.shards.size);
    this.hud.setTime(this.run.timeMs);
    this.hud.setHp(this.vitals.hp, this.vitals.maxHp);
    this.hud.setEnergy(ratio, this.astral.active, this.astral.locked);
    this.showCapacity();
    this.showKey();
  }

  private pauseEntries(): PauseEntry[] {
    const say = (key: Parameters<typeof t>[1]) => () => t(this.lang, key);
    const volume = (channel: 'music' | 'sfx', get: () => number): PauseEntry => ({
      icon: () => channel,
      label: say(`pause.${channel}`),
      value: () => `${Math.round(get() * 100)} %`,
      level: { get, set: (value) => this.changeVolume(channel, value) },
      run: () => this.changeVolume(channel, nextVolume(get())),
    });
    return [
      { icon: () => 'play', label: say('pause.resume'), run: () => this.closePause() },
      {
        icon: () => 'restart',
        label: say('pause.restart'),
        value: () => (isTouch() ? '' : 'R'),
        run: () => {
          this.closePause();
          this.restartLevel(false);
        },
      },
      { icon: () => 'keys', label: say('pause.controls'), run: () => this.pauseMenu.showControls() },
      { ...volume('music', () => audio.musicVolume), gap: true },
      volume('sfx', () => audio.sfxVolume),
      {
        icon: () => (audio.isMuted ? 'mute' : 'sfx'),
        label: say('pause.mute'),
        value: () => t(this.lang, audio.isMuted ? 'pause.on' : 'pause.off'),
        run: () => this.toggleMute(),
      },
      {
        icon: () => 'lang',
        label: say('pause.lang'),
        value: () => (this.lang === 'es' ? 'Español' : 'English'),
        run: () => this.toggleLanguage(),
      },
      this.run.tutorial
        ? {
            icon: () => 'skip',
            label: say('pause.skip'),
            gap: true,
            run: () => {
              this.closePause();
              this.leaveLessons();
            },
          }
        : {
            icon: () => 'map',
            label: say('pause.map'),
            gap: true,
            run: () => {
              this.closePause();
              this.scene.start('world-map', { character: this.run.character.id });
            },
          },
      {
        icon: () => 'exit',
        label: say('pause.quit'),
        run: () => {
          this.closePause();
          this.scene.start('title', {});
        },
      },
    ];
  }

  private openPause(): void {
    this.physics.pause();
    this.keys.flush();
    this.pauseMenu.open();
  }

  private closePause(): void {
    this.physics.resume();
    this.pauseMenu.close();
    this.keys.flush();
  }

  private updatePause(): void {
    // ESC is both: spend the two, or the second one would close the menu as well.
    if ([this.keys.consume('pause'), this.keys.consume('back')].some(Boolean)) {
      if (!this.pauseMenu.back()) this.closePause();
      return;
    }
    if (this.keys.consume('mute')) this.toggleMute();
    this.pauseMenu.update(this.keys);
  }
}

const PLAYER_KNOCK_X = 240;
const PLAYER_KNOCK_Y = 300;
