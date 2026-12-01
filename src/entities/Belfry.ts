import Phaser from 'phaser';
import { RECITAL } from '../audio/engine';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { t } from '../content/strings';
import { makeRawTexture } from '../core/art';
import { loadSettings } from '../core/save';
import { narrate } from '../ui/voice';
import { mulberry32 } from '../core/rng';

/** Those the bell wakes, in the body its light gives them. */
const WOKEN = ['walker-lit', 'charger-lit', 'turncoat-lit', 'wisp-lit', 'stalker-lit', 'seeker-lit'];

/** The top of the tower: an open terrace, a stone arch, and the great bell under it. */
export class Belfry {
  readonly bell: Phaser.GameObjects.Image;
  private readonly scene: Phaser.Scene;
  private readonly at: { x: number; y: number };
  private readonly clapper: Phaser.GameObjects.Image;
  private readonly yoke: Phaser.GameObjects.Image;
  private readonly seat: number;
  private swing = 0;
  private bloomed = 0;

  /** What each stroke gives back to whoever rings it. */
  heal: (() => void) | null = null;

  /** `edge` is where the floor ends, in pixels. */
  constructor(scene: Phaser.Scene, x: number, y: number, edge: number) {
    this.scene = scene;
    this.at = { x, y };
    const back = scene.add.graphics().setDepth(DEPTH.tiles - 1);
    const beam = y - 372;
    const rng = mulberry32(31);
    // Two old piers of rubble and a round arch: a bell gable, like those of the villages.
    const reach = 178;
    const pier = 58;
    const spring = beam + 128;
    const block = (bx: number, by: number, w: number, h: number) => {
      const shade = rng();
      back.fillStyle(shade > 0.75 ? 0x3a3056 : shade < 0.2 ? 0x1a1530 : 0x272042, 1).fillRect(bx + 1, by + 1, w - 2, h - 2);
      if (shade > 0.6) back.fillStyle(0x4c406c, 1).fillRect(bx + 1, by + 1, w - 2, 1);
    };
    back.fillStyle(0x100c1e, 1);
    for (const side of [-1, 1]) back.fillRect(side < 0 ? x - reach - pier : x + reach, spring, pier, y - spring);
    for (let dx = -reach - pier; dx < reach + pier; dx += 2) {
      const inner = Math.abs(dx) < reach ? spring - Math.sqrt(reach * reach - dx * dx) * 0.74 : spring;
      const outer = beam - 34 + Math.abs(dx) * 0.1;
      back.fillStyle(0x1b1631, 1).fillRect(x + dx, outer, 2, inner - outer);
    }
    for (const side of [-1, 1]) {
      const px = side < 0 ? x - reach - pier : x + reach;
      for (let by = spring; by < y - 8; by += 16) {
        const shift = (by / 16) % 2 ? 0 : 14;
        for (let bx = px - shift; bx < px + pier; bx += 28) block(Math.max(px, bx), by, Math.min(28, px + pier - Math.max(px, bx), bx + 28 - px), 16);
      }
      back.fillStyle(0x3a3056, 1).fillRect(px - 8, spring - 8, pier + 16, 11);
      back.fillStyle(0x5a4c7c, 1).fillRect(px - 8, spring - 8, pier + 16, 2);
      back.fillStyle(0x231c3a, 1).fillRect(px - 9, y - 22, pier + 18, 22);
      back.fillStyle(0x3a3056, 1).fillRect(px - 9, y - 22, pier + 18, 2);
    }
    // The stones of the arch, one by one.
    for (let i = 0; i <= 18; i += 1) {
      const a = Math.PI + (i / 18) * Math.PI;
      const ax = x + Math.cos(a) * (reach + 13);
      const ay = spring + Math.sin(a) * (reach + 13) * 0.75;
      back.fillStyle(i === 9 ? 0x6a5a8c : i % 2 ? 0x463a68 : 0x342b52, 1).fillRect(ax - 13, ay - 12, 26, 24);
      back.fillStyle(0x120e20, 1).fillRect(ax + 12, ay - 12, 1, 24);
    }
    // Ivy hanging from it, and two swallows' nests.
    for (let i = 0; i < 22; i += 1) {
      const ix = x - reach - pier + 6 + rng() * (reach + pier) * 2 * (i / 21);
      const top = beam - 28 + Math.abs(ix - x) * 0.1;
      const long = 14 + rng() * (Math.abs(ix - x) > reach ? 150 : 34);
      for (let h = 0; h < long; h += 5) back.fillStyle(rng() > 0.5 ? 0x33503a : 0x263c30, 1).fillRect(ix + Math.sin(h / 12 + i) * 4, top + h, 4, 4);
    }
    back.fillStyle(0x5a4230, 1).fillEllipse(x - reach + 4, spring - 12, 20, 11).fillEllipse(x + reach - 8, spring - 12, 18, 10);

    scene.add.image(x, beam + 130, 'glow').setTint(0xffb45c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.3).setScale(7).setDepth(DEPTH.astralGlow);
    this.yoke = scene.add.image(x, beam + 14, 'yoke').setScale(2).setDepth(DEPTH.platforms - 1);
    this.clapper = scene.add.image(x, beam + 146, 'clapper').setOrigin(0.5, 0).setScale(2.3).setDepth(DEPTH.platforms - 1);
    this.bell = scene.add.image(x, beam + 18, 'great-bell').setOrigin(0.5, 0).setScale(2).setDepth(DEPTH.platforms);
    // Where the floor ends there is room to sit: nothing is built there.
    this.seat = edge - 22;
  }

  /** The whole recital to the eye. `heard` says which small bell sounds, for the shade it belongs to. */
  play(heard: (nth: number) => void): void {
    const { scene, at } = this;
    this.sunrise();
    this.tell();
    for (const when of RECITAL.strokes) scene.time.delayedCall(when * 1000, () => this.stroke());
    for (let nth = 0; nth < RECITAL.chimes; nth += 1) {
      scene.time.delayedCall(RECITAL.chime(nth) * 1000, () => {
        heard(nth);
        this.answer(nth);
      });
    }
    // The note that was missing: one light, low, where the one who stayed dark sits.
    scene.time.delayedCall(RECITAL.last * 1000, () => {
      const note = scene.add.image(this.seat, at.y - 20, 'glow').setTint(0xfff0c8).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3).setAlpha(0).setDepth(DEPTH.fx);
      scene.tweens.add({ targets: note, alpha: 0.55, scale: 2.4, duration: 1800, yoyo: true, ease: 'Sine.easeInOut', onComplete: () => note.destroy() });
    });
    const still = this.bell.angle;
    scene.tweens.addCounter({
      from: 0,
      to: RECITAL.end,
      duration: RECITAL.end * 1000,
      onUpdate: (tween) => {
        // Pushed at each stroke, and left to come to rest.
        const now = tween.getValue() ?? 0;
        const last = [...RECITAL.strokes].reverse().find((when) => when <= now) ?? 0;
        const since = now - last;
        this.bell.setAngle(still + this.swing * Math.sin(since * 3.6) * Math.exp(-since * 0.55));
        this.yoke.setAngle(this.bell.angle * 0.5);
        // The clapper goes late, and the other way.
        const a = Phaser.Math.DegToRad(this.bell.angle);
        this.clapper.setPosition(this.bell.x - Math.sin(a) * 128, this.bell.y + Math.cos(a) * 128).setAngle(-this.swing * 0.9 * Math.sin(since * 3.6 - 0.7) * Math.exp(-since * 0.55));
      },
    });
  }

  private stroke(): void {
    const { scene } = this;
    this.bloom();
    this.heal?.();
    this.swing = this.swing > 0 ? -15 : 15;
    scene.cameras.main.shake(140, 0.0022);
    for (let i = 0; i < 3; i += 1) {
      const ring = scene.add.circle(this.bell.x, this.bell.y + 130, 40).setStrokeStyle(2 - i * 0.5, 0xffd890, 0.7 - i * 0.2).setDepth(DEPTH.fx);
      scene.tweens.add({ targets: ring, radius: 620, alpha: 0, delay: i * 180, duration: 2400, ease: 'Sine.easeOut', onComplete: () => ring.destroy() });
    }
  }

  /** The old bells healed: by where the sound goes, the stone flowers. */
  private bloom(): void {
    const { scene, at } = this;
    for (let i = 0; i < 26; i += 1) {
      const far = 24 + ((this.bloomed * 17 + i * 23) % 330);
      const x = at.x + (i % 2 ? far : -far) * (i % 2 && far > 210 ? 0.6 : 1);
      const high = 7 + ((i * 5 + this.bloomed * 3) % 11);
      const flower = scene.add.graphics({ x, y: at.y + 1 }).setDepth(DEPTH.actors - 1).setScale(1, 0);
      flower.lineStyle(2, 0x5f8a56, 1).lineBetween(0, 0, (i % 3) - 1, -high);
      const colour = [0xfff0c8, 0xf2a0b8, 0xc9b6ff, 0xffd27a][(i + this.bloomed) % 4];
      flower.fillStyle(colour, 1).fillRect(-4, -high - 3, 8, 3).fillRect(-2, -high - 5, 4, 7);
      flower.fillStyle(0xf2a94a, 1).fillRect(-1, -high - 3, 2, 3);
      scene.tweens.add({ targets: flower, scaleY: 1, delay: far * 3.4, duration: 700, ease: 'Back.easeOut' });
    }
    this.bloomed += 1;
  }

  /** From all the tower below, a light goes up and stays in the sky. */
  private answer(nth: number): void {
    const { scene, at } = this;
    const x = at.x - 360 + ((nth * 263) % 720);
    const spark = scene.add.image(x, at.y + 190, 'glow').setTint(0xffe2a0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.55).setDepth(DEPTH.platforms - 3);
    const sky = at.y - 300 + ((nth * 97) % 150);
    scene.tweens.add({ targets: spark, y: sky, duration: 3400, ease: 'Sine.easeOut' });
    scene.tweens.add({ targets: spark, x: x + (nth % 2 ? 26 : -26), duration: 850, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: spark, scale: 0.42, delay: 2600, duration: 900 });
    // Who it is: the same figure as below, made of light, that goes up inside it.
    const who = scene.add.image(x, at.y + 190, WOKEN[nth % WOKEN.length]).setScale(1.3).setAlpha(0.95).setDepth(DEPTH.platforms - 2);
    scene.tweens.add({ targets: who, y: sky, duration: 3400, ease: 'Sine.easeOut' });
    scene.tweens.add({ targets: who, x: x + (nth % 2 ? 26 : -26), duration: 850, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    // And the light that went down from the bell to wake it.
    const thread = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fx);
    const from = { x: this.bell.x, y: this.bell.y + 130 };
    for (const [width, alpha] of [[10, 0.18], [3, 0.8]]) thread.lineStyle(width, 0xffe2a0, alpha).lineBetween(from.x, from.y, x, at.y + 190);
    scene.tweens.add({ targets: thread, alpha: 0, duration: 900, ease: 'Sine.easeOut', onComplete: () => thread.destroy() });
  }

  /** What is happening, in words: most of them are further down, out of the picture. */
  private tell(): void {
    const { scene } = this;
    const words = narrate(scene, t(loadSettings().language, 'bell.reaches')).setAlpha(0);
    scene.tweens.add({ targets: words, alpha: 1, delay: RECITAL.chime(0) * 1000, duration: 900, hold: 5200, yoyo: true, onComplete: () => words.destroy() });
  }

  /** The sun comes up past the edge of the terrace, in one smooth light. */
  private sunrise(): void {
    const { scene, at } = this;
    if (!scene.textures.exists('sunrise')) {
      makeRawTexture(scene, 'sunrise', 1024, 1024, (ctx) => {
        const g = ctx.createRadialGradient(512, 512, 20, 512, 512, 512);
        g.addColorStop(0, 'rgba(255,240,200,0.95)');
        g.addColorStop(0.12, 'rgba(255,214,150,0.7)');
        g.addColorStop(0.4, 'rgba(255,160,110,0.3)');
        g.addColorStop(1, 'rgba(255,120,110,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 1024, 1024);
      });
    }
    const light = scene.add.image(at.x + 300, at.y + 260, 'sunrise').setBlendMode(Phaser.BlendModes.ADD).setScale(1.2).setAlpha(0).setDepth(DEPTH.far + 2);
    const disc = scene.add.circle(at.x + 300, at.y + 260, 46, 0xfff0c0).setAlpha(0).setDepth(DEPTH.far + 3);
    scene.tweens.add({ targets: [light, disc], y: at.y - 20, delay: 5600, duration: 9800, ease: 'Sine.easeOut' });
    scene.tweens.add({ targets: light, alpha: 0.7, scale: 2, delay: 5200, duration: 8600, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: disc, alpha: 1, delay: 6000, duration: 2400 });
    // Rays, turning slowly, so the light is seen to move.
    const rays = scene.add.graphics().setPosition(at.x + 300, at.y - 20).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0).setDepth(DEPTH.far + 2);
    for (let i = 0; i < 11; i += 1) {
      const a = -Math.PI + (i / 10) * Math.PI;
      rays.fillStyle(0xffd8a0, 0.07).fillTriangle(0, 0, Math.cos(a) * 900, Math.sin(a) * 900, Math.cos(a + 0.1) * 900, Math.sin(a + 0.1) * 900);
    }
    scene.tweens.add({ targets: rays, alpha: 0.75, delay: 8600, duration: 4000 });
    scene.tweens.add({ targets: rays, angle: 7, delay: 8600, duration: 9000 });
    const dawn = scene.add.rectangle(0, 0, VIEW_W, VIEW_H, 0xffa860, 0).setOrigin(0).setScrollFactor(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.fog - 1);
    scene.tweens.add({ targets: dawn, fillAlpha: 0.09, delay: 6000, duration: 8000 });
  }
}
