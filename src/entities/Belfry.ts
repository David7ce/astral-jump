import Phaser from 'phaser';
import { RECITAL } from '../audio/engine';
import { DEPTH, TILE, VIEW_H, VIEW_W } from '../config';
import { makeRawTexture } from '../core/art';

/** The top of the tower: an open terrace, two pillars, and the bell between them. */
export class Belfry {
  readonly bell: Phaser.GameObjects.Image;
  private readonly scene: Phaser.Scene;
  private readonly at: { x: number; y: number };
  private readonly clapper: Phaser.GameObjects.Arc;
  private swing = 0;

  /** `edge` is where the floor ends, in pixels. */
  constructor(scene: Phaser.Scene, x: number, y: number, edge: number) {
    this.scene = scene;
    this.at = { x, y };
    const back = scene.add.graphics().setDepth(DEPTH.tiles - 1);
    const beam = y - 262;
    for (const side of [-1, 1]) {
      const px = x + side * 112;
      back.fillStyle(0x17132b, 1).fillRect(px - 15, beam + 18, 30, y - beam - 18);
      back.fillStyle(0x2e2650, 1).fillRect(px - 15, beam + 18, 4, y - beam - 18);
      for (let h = beam + 40; h < y - 16; h += 26) back.fillStyle(0x0e0b1c, 1).fillRect(px - 15, h, 30, 2);
      back.fillStyle(0x231c3a, 1).fillRect(px - 22, y - 14, 44, 14).fillRect(px - 21, beam + 10, 42, 12);
    }
    back.fillStyle(0x1b1533, 1).fillRect(x - 146, beam - 8, 292, 20);
    back.fillStyle(0x3a3060, 1).fillRect(x - 146, beam - 8, 292, 3);
    back.fillStyle(0x15112a, 1).fillTriangle(x - 158, beam - 8, x + 158, beam - 8, x, beam - 74);
    back.fillStyle(0x2e2650, 1).fillTriangle(x - 120, beam - 12, x + 120, beam - 12, x, beam - 60);
    back.fillStyle(0x15112a, 1).fillTriangle(x - 104, beam - 12, x + 104, beam - 12, x, beam - 52);
    // A balustrade, broken near the edge: there is where one can sit.
    for (let px = x + 150; px < edge - 70; px += 24) {
      const tall = px > edge - 130 ? 14 : 30;
      back.fillStyle(0x231c3a, 1).fillRect(px, y - tall, 9, tall);
      back.fillStyle(0x3a3060, 1).fillRect(px, y - tall, 2, tall);
    }
    if (edge - 130 > x + 150) back.fillStyle(0x2e2650, 1).fillRect(x + 146, y - 34, edge - 130 - x - 146, 6);
    back.fillStyle(0x0e0b1c, 1).fillRect(x - 3, beam + 12, 6, 14);

    scene.add.image(x, beam + 70, 'glow').setTint(0xffb45c).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.25).setScale(3).setDepth(DEPTH.astralGlow);
    this.bell = scene.add.image(x, beam + 22, 'bell').setOrigin(0.5, 0).setScale(3.4).setDepth(DEPTH.platforms);
    this.clapper = scene.add.circle(x, beam + 22 + this.bell.displayHeight - 4, 7, 0x6a3f1c).setDepth(DEPTH.platforms - 1);
  }

  /** The whole recital to the eye. `heard` says which small bell sounds, for the shade it belongs to. */
  play(heard: (nth: number) => void): void {
    const { scene, at } = this;
    this.sunrise();
    for (const when of RECITAL.strokes) scene.time.delayedCall(when * 1000, () => this.stroke());
    for (let nth = 0; nth < RECITAL.chimes; nth += 1) {
      scene.time.delayedCall(RECITAL.chime(nth) * 1000, () => {
        heard(nth);
        this.answer(nth);
      });
    }
    // The note that was missing: one light, low, where the one who stayed dark sits.
    scene.time.delayedCall(RECITAL.last * 1000, () => {
      const note = scene.add.image(at.x + 7 * TILE - 16, at.y - 20, 'glow').setTint(0xfff0c8).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3).setAlpha(0).setDepth(DEPTH.fx);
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
        const a = Phaser.Math.DegToRad(this.bell.angle * 1.5);
        const long = this.bell.displayHeight - 4;
        this.clapper.setPosition(this.bell.x - Math.sin(a) * long, this.bell.y + Math.cos(a) * long);
      },
    });
  }

  private stroke(): void {
    const { scene } = this;
    this.swing = this.swing > 0 ? -19 : 19;
    scene.cameras.main.shake(140, 0.0022);
    for (let i = 0; i < 3; i += 1) {
      const ring = scene.add.circle(this.bell.x, this.bell.y + 60, 20).setStrokeStyle(2 - i * 0.5, 0xffd890, 0.7 - i * 0.2).setDepth(DEPTH.fx);
      scene.tweens.add({ targets: ring, radius: 620, alpha: 0, delay: i * 180, duration: 2400, ease: 'Sine.easeOut', onComplete: () => ring.destroy() });
    }
  }

  /** From all the tower below, a light goes up and stays in the sky. */
  private answer(nth: number): void {
    const { scene, at } = this;
    const x = at.x - 360 + ((nth * 263) % 720);
    const spark = scene.add.image(x, at.y + 190, 'glow').setTint(0xffe2a0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.55).setDepth(DEPTH.fx);
    const sky = at.y - 300 + ((nth * 97) % 150);
    scene.tweens.add({ targets: spark, y: sky, duration: 3400, ease: 'Sine.easeOut' });
    scene.tweens.add({ targets: spark, x: x + (nth % 2 ? 26 : -26), duration: 850, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: spark, scale: 0.26, delay: 2600, duration: 900 });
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
