import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { characterKey, makeRawTexture } from './art';
import { mulberry32 } from './rng';

export const GROUND = 430;
/** How far over the foot of the tower the picture goes: the camera climbs it. */
export const SUMMIT = -470;
export const CLOCK = { x: 650, y: 78, r: 52 };
const BELL = { x: 650, y: -252 };
export const LAMP = { x: 742, y: -206 };
const TOWER = { left: 556, right: 744 };

export type Hour = 'dusk' | 'night' | 'dawn' | 'sunset';

const SKIES: Record<Hour, readonly string[]> = {
  dusk: ['#1d1a44', '#4b2f66', '#a8546a', '#f0945a', '#ffcf86'],
  night: ['#03050f', '#0a1030', '#16204e', '#26305f', '#3a3a66'],
  dawn: ['#2a3a78', '#6a6fae', '#c98ea4', '#f6b48c', '#ffe0a8'],
  sunset: ['#1a1030', '#4a2050', '#a03a52', '#e06a3c', '#ffb060'],
};

/** The tower from outside, alone in open country: where the story begins and ends. */
export class Outside {
  private readonly scene: Phaser.Scene;
  private readonly skies: Record<Hour, Phaser.GameObjects.Image>;
  private readonly tint: Phaser.GameObjects.Rectangle;
  private readonly moon: Phaser.GameObjects.Image;
  private readonly hands: Phaser.GameObjects.Graphics;
  private readonly lamp: Phaser.GameObjects.Image[];
  private readonly seat: Phaser.GameObjects.Image;
  private readonly wind: Phaser.Tweens.Tween[] = [];

  constructor(scene: Phaser.Scene, hour: Hour) {
    this.scene = scene;
    scene.cameras.main.setBounds(0, SUMMIT, VIEW_W, VIEW_H - SUMMIT);
    this.skies = Object.fromEntries((Object.keys(SKIES) as Hour[]).map((key) => [key, this.sky(key)])) as Record<Hour, Phaser.GameObjects.Image>;
    for (const [key, sky] of Object.entries(this.skies)) sky.setAlpha(key === hour ? 1 : 0);
    this.moon = scene.add.image(300, -150, 'moon').setScale(1.2).setDepth(DEPTH.sky + 1).setAlpha(hour === 'night' ? 1 : 0.12).setScrollFactor(1, 0.75);
    this.country();
    this.stone();
    this.hands = scene.add.graphics().setDepth(DEPTH.platforms + 2);
    this.time(0.25 + 6);
    this.seat = scene.add.image(TOWER.right - 8, -206, 'stalker-seat').setOrigin(0.5, 1).setScale(0.8).setTint(0x1a1428).setDepth(DEPTH.platforms + 2).setVisible(false);
    const glow = (scale: number, tint: number) => scene.add.image(LAMP.x, LAMP.y, 'glow').setTint(tint).setBlendMode(Phaser.BlendModes.ADD).setScale(scale).setAlpha(0).setDepth(DEPTH.fx);
    this.lamp = [glow(1.5, 0xffb45c), glow(0.22, 0xfff0c8)];
    this.tint = scene.add.rectangle(0, SUMMIT, VIEW_W, VIEW_H - SUMMIT, 0x16225a, 0).setOrigin(0).setDepth(DEPTH.fog).setBlendMode(Phaser.BlendModes.MULTIPLY);
    if (hour === 'night') this.tint.setFillStyle(0x8a96d8, 1);
  }

  /** The sky goes from one hour into another. */
  turn(to: Hour, duration: number): void {
    for (const [key, sky] of Object.entries(this.skies)) this.scene.tweens.add({ targets: sky, alpha: key === to ? 1 : 0, duration, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: this.moon, alpha: to === 'night' ? 1 : 0.1, duration, ease: 'Sine.easeInOut' });
    const wash = to === 'night' ? 0x8a96d8 : 0xffffff;
    const from = Phaser.Display.Color.ValueToColor(to === 'night' ? 0xffffff : 0x8a96d8);
    this.scene.tweens.addCounter({ from: 0, to: 100, duration, onUpdate: (tween) => {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(from, Phaser.Display.Color.ValueToColor(wash), 100, tween.getValue() ?? 100);
      this.tint.setFillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
    } });
  }

  /** Hours on the clock, with their fraction. */
  time(hours: number): void {
    const { x, y, r } = CLOCK;
    this.hands.clear();
    for (const [turn, long, width] of [[hours % 1, r - 13, 3], [(hours % 12) / 12, r - 26, 5]]) {
      const a = turn * Math.PI * 2;
      this.hands.lineStyle(width, 0x1c1830, 1).lineBetween(x, y, x + Math.sin(a) * long, y - Math.cos(a) * long);
    }
  }

  /** Midnight: the wind stops too. */
  hush(): void {
    for (const tween of this.wind) tween.pause();
  }

  /** The lantern left up there, and the one who sits beside it. */
  light(delay = 0): void {
    this.seat.setVisible(true);
    this.scene.tweens.add({ targets: this.lamp, alpha: 1, delay, duration: 1300 });
    this.scene.tweens.add({ targets: this.lamp[0], scale: 1.25, delay: delay + 1300, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Someone on foot, with their own steps. */
  walker(body: string, x: number): { image: Phaser.GameObjects.Image; walk: (to: number, duration: number, then?: () => void) => void } {
    const { scene } = this;
    const image = scene.add.image(x, GROUND + 4, characterKey(body, 'idle')).setOrigin(0.5, 1).setScale(1.7).setDepth(DEPTH.actors);
    const walk = (to: number, duration: number, then?: () => void) => {
      image.setFlipX(to < image.x);
      let step = 0;
      const steps = scene.time.addEvent({ delay: 150, loop: true, callback: () => image.setTexture(characterKey(body, (step += 1) % 2 ? 'walkA' : 'walkB')) });
      scene.tweens.add({ targets: image, x: to, duration, onComplete: () => {
        steps.remove();
        image.setTexture(characterKey(body, 'idle'));
        then?.();
      } });
    };
    return { image, walk };
  }

  private sky(hour: Hour): Phaser.GameObjects.Image {
    const { scene } = this;
    const key = `outside-${hour}`;
    const high = VIEW_H - SUMMIT;
    if (!scene.textures.exists(key)) {
      makeRawTexture(scene, key, VIEW_W, high, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, GROUND - SUMMIT);
        SKIES[hour].forEach((colour, i) => g.addColorStop(i / (SKIES[hour].length - 1), colour));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, VIEW_W, high);
        const stars = { night: 1, dusk: 0.35, dawn: 0.12, sunset: 0.2 }[hour];
        const rng = mulberry32(77);
        for (let i = 0; i < 340; i += 1) {
          const y = rng() * rng() * (GROUND - SUMMIT);
          ctx.fillStyle = `rgba(255,244,220,${((0.2 + rng() * 0.8) * stars).toFixed(3)})`;
          const size = rng() > 0.92 ? 2 : 1;
          ctx.fillRect(Math.floor(rng() * VIEW_W), Math.floor(y), size, size);
        }
        if (hour !== 'night') {
          const sun = ctx.createRadialGradient(170, GROUND - SUMMIT - 6, 10, 170, GROUND - SUMMIT - 6, 330);
          sun.addColorStop(0, 'rgba(255,236,180,0.95)');
          sun.addColorStop(0.1, 'rgba(255,206,130,0.65)');
          sun.addColorStop(1, 'rgba(255,150,90,0)');
          ctx.fillStyle = sun;
          ctx.fillRect(0, 0, VIEW_W, high);
          // Long flat clouds that catch the light from under.
          for (let i = 0; i < 15; i += 1) {
            const x = rng() * VIEW_W;
            const y = GROUND - SUMMIT - 70 - rng() * 420;
            const w = 70 + rng() * 190;
            ctx.fillStyle = `rgba(255,190,150,${(0.1 + rng() * 0.14).toFixed(3)})`;
            for (let row = 0; row < 4; row += 1) ctx.fillRect(Math.floor(x - w / 2 + row * 9), Math.floor(y - row * 3), Math.floor(w - row * 18), 3);
          }
        }
      });
    }
    return scene.add.image(0, SUMMIT, key).setOrigin(0).setDepth(DEPTH.sky);
  }

  /** Hills, a path, and grass in the wind. */
  private country(): void {
    const { scene } = this;
    const hills = scene.add.graphics().setDepth(DEPTH.far);
    for (const [base, rise, long, colour] of [[GROUND - 34, 46, 150, 0x33284e], [GROUND - 12, 30, 105, 0x241b3a]]) {
      hills.fillStyle(colour, 1).beginPath().moveTo(0, VIEW_H);
      for (let x = 0; x <= VIEW_W; x += 8) hills.lineTo(x, base - (Math.sin(x / long + base) * 0.5 + 0.5) * rise);
      hills.lineTo(VIEW_W, VIEW_H).closePath().fillPath();
    }
    const land = scene.add.graphics().setDepth(DEPTH.tiles + 2);
    land.fillStyle(0x0d0a18, 1).fillRect(0, GROUND, VIEW_W, VIEW_H - GROUND);
    land.fillStyle(0x1d1628, 1);
    // The path, worn by those who came before.
    for (let x = 0; x < 600; x += 12) land.fillRect(x, GROUND + 8 + Math.sin(x / 60) * 4, 13, 7 - x / 180);
    const tree = scene.add.graphics().setDepth(DEPTH.tiles);
    const rng = mulberry32(5);
    const branch = (x: number, y: number, a: number, long: number, width: number): void => {
      if (long < 7) return;
      const to = { x: x + Math.cos(a) * long, y: y + Math.sin(a) * long };
      tree.lineStyle(width, 0x0d0a18, 1).lineBetween(x, y, to.x, to.y);
      branch(to.x, to.y, a - 0.28 - rng() * 0.3, long * 0.72, width * 0.68);
      branch(to.x, to.y, a + 0.28 + rng() * 0.3, long * 0.72, width * 0.68);
    };
    branch(70, GROUND + 4, -1.5, 58, 11);
    branch(892, GROUND + 4, -1.65, 46, 9);
    for (let i = 0; i < 74; i += 1) {
      const x = (i * 13.1 + rng() * 9) % VIEW_W;
      if (x > TOWER.left - 34 && x < TOWER.right + 34) continue;
      const blade = scene.add.triangle(x, GROUND + 3, 0, 0, 4, 0, 2, -9 - rng() * 15, 0x15111f).setOrigin(0, 0).setDepth(DEPTH.player + 1);
      this.wind.push(scene.tweens.add({ targets: blade, angle: { from: -7, to: 9 }, duration: 1300 + rng() * 900, delay: x * 1.6, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
    }
  }

  private stone(): void {
    const { scene } = this;
    const g = scene.add.graphics().setDepth(DEPTH.tiles + 1);
    const { left, right } = TOWER;
    const wide = right - left;
    const top = -190;
    const rng = mulberry32(19);
    g.fillStyle(0x151026, 1).fillRect(left, top, wide, GROUND - top);
    // Courses of stone, lit from the side of the sun.
    for (let y = top + 8; y < GROUND; y += 14) {
      for (let x = left + ((y / 14) % 2 ? 0 : 13); x < right - 8; x += 26) {
        const shade = rng();
        if (shade > 0.72) g.fillStyle(0x231a38, 1).fillRect(x + 1, y + 1, Math.min(24, right - x - 2), 12);
        else if (shade < 0.12) g.fillStyle(0x0e0a1a, 1).fillRect(x + 1, y + 1, Math.min(24, right - x - 2), 12);
      }
      g.fillStyle(0x0e0a1a, 0.7).fillRect(left, y, wide, 1);
    }
    g.fillStyle(0x3d2a48, 0.8).fillRect(left, top, 5, GROUND - top);
    g.fillStyle(0x0a0714, 0.55).fillRect(right - 34, top, 34, GROUND - top);
    // Buttresses and foot.
    for (const [x, w] of [[left - 22, 26], [right - 4, 26]]) {
      g.fillStyle(0x120d20, 1).fillRect(x, 130, w, GROUND - 130).fillTriangle(x, 130, x + w, 130, x < left ? x + w : x, 84);
      g.fillStyle(0x2a1f3c, 1).fillRect(x, 130, 3, GROUND - 130);
    }
    g.fillStyle(0x0f0b1b, 1).fillRect(left - 40, GROUND - 22, wide + 80, 26);
    g.fillStyle(0x2a1f3c, 1).fillRect(left - 40, GROUND - 22, wide + 80, 2);
    // The door: dark, with its step.
    const mid = (left + right) / 2;
    g.fillStyle(0x2a1f3c, 1).fillRect(mid - 29, GROUND - 92, 58, 72).fillCircle(mid, GROUND - 92, 29);
    g.fillStyle(0x05030b, 1).fillRect(mid - 22, GROUND - 90, 44, 70).fillCircle(mid, GROUND - 90, 22);
    // Narrow windows, and nobody behind them.
    for (const y of [-110, -40, 190, 256]) g.fillStyle(0x05030b, 1).fillRect(mid - 50, y, 8, 26).fillRect(mid + 42, y + 34, 8, 26);
    // Ivy on the foot: the last that lives.
    for (let i = 0; i < 9; i += 1) {
      const x = left - 6 + i * 9 + rng() * 5;
      const high = 40 + rng() * 90;
      for (let y = 0; y < high; y += 6) g.fillStyle(rng() > 0.5 ? 0x24301f : 0x1a2418, 1).fillRect(x + Math.sin(y / 14 + i) * 5, GROUND - 22 - y, 5, 5);
    }
    // The belfry: an open terrace with the bell between its pillars.
    g.fillStyle(0x1a1330, 1).fillRect(left - 24, top - 16, wide + 48, 18);
    g.fillStyle(0x3d2a48, 1).fillRect(left - 24, top - 16, wide + 48, 3);
    for (const x of [left - 2, left + 44, right - 58, right - 12]) g.fillStyle(0x17112a, 1).fillRect(x, top - 128, 14, 114);
    g.fillStyle(0x1a1330, 1).fillRect(left - 16, top - 142, wide + 32, 16);
    g.fillStyle(0x120d20, 1).fillTriangle(left - 30, top - 142, right + 30, top - 142, mid, top - 262);
    g.fillStyle(0x2a1f3c, 1).fillTriangle(left - 30, top - 142, mid, top - 262, left - 4, top - 142);
    scene.add.image(BELL.x, BELL.y - 60, 'bell').setOrigin(0.5, 0).setScale(1.9).setTint(0x9a7a5a).setDepth(DEPTH.tiles + 1);
    // The clock.
    const { x, y, r } = CLOCK;
    scene.add.image(x, y, 'glow').setTint(0xffc878).setBlendMode(Phaser.BlendModes.ADD).setScale(3.2).setAlpha(0.28).setDepth(DEPTH.tiles + 1);
    const face = scene.add.graphics().setDepth(DEPTH.platforms + 1);
    face.fillStyle(0x2a1f3c, 1).fillCircle(x, y, r + 7);
    face.fillStyle(0xe6d8bc, 1).fillCircle(x, y, r);
    face.fillStyle(0xd2c09c, 1).fillCircle(x, y, r - 22);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      face.fillStyle(0x3a2c18, 1).fillCircle(x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8), i % 3 === 0 ? 3.4 : 1.7);
    }
    face.fillStyle(0x1c1830, 1).fillCircle(x, y, 4);
  }
}
