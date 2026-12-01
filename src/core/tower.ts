import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { characterKey, makeRawTexture } from './art';
import { mulberry32 } from './rng';

export const GROUND = 430;
/** How far over the foot of the tower the picture goes: the camera climbs it. */
export const SUMMIT = -470;
export const CLOCK = { x: 650, y: 42, r: 50 };
export const LAMP = { x: 806, y: -76 };
const TOWER = { left: 516, right: 784 };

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
    this.seat = scene.add.image(TOWER.right + 4, -65, 'stalker-seat').setOrigin(0.5, 1).setScale(0.9).setTint(0x5a4a64).setDepth(DEPTH.platforms + 2).setVisible(false);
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

  /**
   * Up there, the shade that climbed behind: it appears by the lantern, asleep, the
   * sun comes up in front of it, and it wakes, in a body of light.
   */
  wake(): void {
    const { scene, seat } = this;
    const sun = scene.add.container(884, 60).setDepth(DEPTH.sky + 1);
    sun.add([
      scene.add.image(0, 0, 'glow').setTint(0xffb066).setBlendMode(Phaser.BlendModes.ADD).setScale(8).setAlpha(0.3),
      scene.add.image(0, 0, 'glow').setTint(0xffd890).setBlendMode(Phaser.BlendModes.ADD).setScale(3.4).setAlpha(0.35),
      scene.add.circle(0, 0, 34, 0xffe2a0),
    ]);
    // The lamp is low: it is the sun that lights it.
    for (const lamp of this.lamp) lamp.setScale(lamp.scale * 0.5);
    seat.setVisible(true).setAlpha(0).setScale(1.15);
    scene.tweens.add({ targets: seat, alpha: 1, delay: 700, duration: 1100 });
    scene.tweens.add({ targets: sun, y: -190, delay: 1200, duration: 4600, ease: 'Sine.easeOut' });
    scene.time.delayedCall(4300, () => {
      const flash = scene.add.image(seat.x, seat.y - 16, 'glow').setTint(0xffe2a0).setBlendMode(Phaser.BlendModes.ADD).setScale(0.3).setAlpha(0.7).setDepth(DEPTH.fx);
      scene.tweens.add({ targets: flash, scale: 1.8, alpha: 0, duration: 1100, onComplete: () => flash.destroy() });
      // It gets up to look.
      seat.clearTint().setTexture('stalker-lit');
      scene.tweens.add({ targets: seat, y: seat.y - 5, duration: 260, yoyo: true, ease: 'Sine.easeOut' });
    });
  }

  /** The lantern left up there, and the one who sits beside it. */
  light(delay = 0): void {
    this.seat.setVisible(true);
    this.scene.tweens.add({ targets: this.lamp, alpha: 1, delay, duration: 1300 });
    this.scene.tweens.add({ targets: this.lamp[0], scale: 1.25, delay: delay + 1300, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  /** Someone on foot, with their own steps. */
  walker(body: string, x: number): { image: Phaser.GameObjects.Image; walk: (to: number, duration: number, then?: () => void) => void; door: (into: boolean, duration: number) => void } {
    const { scene } = this;
    const foot = GROUND + 4;
    const shade = scene.add.ellipse(x, foot, 44, 8, 0x05030b, 0.5).setDepth(DEPTH.actors - 1);
    const image = scene.add.image(x, foot, characterKey(body, 'idle')).setOrigin(0.5, 1).setScale(1.7).setDepth(DEPTH.actors);
    // They breathe while they wait.
    const breath = scene.tweens.add({ targets: image, scaleY: 1.73, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const walk = (to: number, duration: number, then?: () => void) => {
      const from = image.x;
      breath.pause();
      image.setFlipX(to < from);
      scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration,
        ease: 'Sine.easeOut',
        onUpdate: (tween) => {
          const at = from + (to - from) * (tween.getValue() ?? 1);
          // A whole stride, step by step: one foot, both together, the other, both together.
          const stride = (Math.abs(at) / 13) % 4;
          image.setTexture(characterKey(body, stride < 1 ? 'walkA' : stride < 2 ? 'idle' : stride < 3 ? 'walkB' : 'idle'));
          image.setPosition(at, foot - (stride % 2 < 1 ? 0 : 2.5)).setScale(1.7);
          shade.setPosition(at, foot).setSize(stride % 2 < 1 ? 50 : 40, 8);
        },
        onComplete: () => {
          image.setTexture(characterKey(body, 'idle')).setPosition(to, foot);
          shade.setPosition(to, foot).setSize(44, 8);
          breath.resume();
          then?.();
        },
      });
    };
    // The steps of the door: up into the dark of it, or out of it.
    const door = (into: boolean, duration: number) => {
      const [inside, outside] = [{ y: foot - 20, alpha: 0 }, { y: foot, alpha: 1 }];
      const [from, to] = into ? [outside, inside] : [inside, outside];
      image.setPosition(image.x, from.y).setAlpha(from.alpha);
      shade.setAlpha(from.alpha * 0.5);
      scene.tweens.add({ targets: image, ...to, duration });
      scene.tweens.add({ targets: shade, alpha: to.alpha * 0.5, duration });
    };
    return { image, walk, door };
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
      if (x > TOWER.left - 26 && x < TOWER.right + 26) continue;
      const blade = scene.add.triangle(x, GROUND + 3, 0, 0, 4, 0, 2, -9 - rng() * 15, 0x15111f).setOrigin(0, 0).setDepth(DEPTH.player + 1);
      this.wind.push(scene.tweens.add({ targets: blade, angle: { from: -7, to: 9 }, duration: 1300 + rng() * 900, delay: x * 1.6, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
    }
  }

  /** Old, wide and square, of the kind that calls a whole valley. The bell is what it is for. */
  private stone(): void {
    const { scene } = this;
    const g = scene.add.graphics().setDepth(DEPTH.tiles + 1);
    const { left, right } = TOWER;
    const mid = (left + right) / 2;
    const rng = mulberry32(19);
    const wall = (x: number, y: number, w: number, h: number) => {
      g.fillStyle(0x171128, 1).fillRect(x, y, w, h);
      for (let by = y; by < y + h; by += 15) {
        let bx = x - rng() * 14;
        while (bx < x + w) {
          const long = 18 + rng() * 20;
          const from = Math.max(x, bx);
          const size = Math.min(bx + long, x + w) - from - 2;
          const shade = rng();
          if (size > 3 && by + 13 <= y + h) {
            g.fillStyle(shade > 0.78 ? 0x32264a : shade > 0.45 ? 0x241b38 : shade < 0.1 ? 0x0f0b1b : 0x1d1630, 1).fillRect(from + 1, by + 1, size, 13);
            if (shade > 0.86) g.fillStyle(0x46365c, 1).fillRect(from + 1, by + 1, size, 1);
          }
          bx += long;
        }
      }
      g.fillStyle(0x0a0714, 0.4).fillRect(x + w * 0.74, y, w * 0.26, h);
    };
    const cornice = (y: number, out: number, h: number) => {
      g.fillStyle(0x2c2142, 1).fillRect(left - out, y, right - left + out * 2, h);
      g.fillStyle(0x54416a, 1).fillRect(left - out, y, right - left + out * 2, 2);
      g.fillStyle(0x0a0714, 0.6).fillRect(left - out, y + h, right - left + out * 2, 3);
    };
    const quoins = (from: number, to: number) => {
      for (let y = from, i = 0; y < to - 16; y += 22, i += 1) {
        const w = i % 2 ? 24 : 14;
        g.fillStyle(0x3b2d54, 1).fillRect(left, y, w, 19);
        g.fillStyle(0x2c2142, 1).fillRect(right - w, y, w, 19);
      }
    };
    // Three bodies, each a little narrower in its lines than the one below.
    wall(left, 148, right - left, GROUND - 148);
    wall(left, -62, right - left, 210);
    quoins(156, GROUND - 20);
    quoins(-54, 146);
    cornice(140, 12, 10);
    // A foot that spreads into the ground, with two steps.
    g.fillStyle(0x221a36, 1);
    for (let i = 0; i < 20; i += 1) g.fillRect(left - 20 + i * 0.9, GROUND - 4 - i * 2, right - left + 40 - i * 1.8, 3);
    g.fillStyle(0x2c2142, 1).fillRect(mid - 52, GROUND - 8, 104, 12).fillRect(mid - 42, GROUND - 16, 84, 9);
    g.fillStyle(0x54416a, 1).fillRect(mid - 52, GROUND - 8, 104, 1).fillRect(mid - 42, GROUND - 16, 84, 1);
    // The door, under its arch of stones.
    for (let i = 0; i <= 10; i += 1) {
      const a = Math.PI + (i / 10) * Math.PI;
      g.fillStyle(i % 2 ? 0x4a3a62 : 0x3a2d52, 1).fillRect(mid + Math.cos(a) * 37 - 7, GROUND - 88 + Math.sin(a) * 37 - 7, 14, 14);
    }
    g.fillStyle(0x3a2d52, 1).fillRect(mid - 42, GROUND - 88, 12, 72).fillRect(mid + 30, GROUND - 88, 12, 72);
    g.fillStyle(0x05030b, 1).fillRect(mid - 30, GROUND - 88, 60, 72).fillCircle(mid, GROUND - 88, 30);
    // Narrow windows, and nobody behind them.
    for (const [x, y] of [[mid - 76, 186], [mid + 68, 214], [mid - 8, 168]]) {
      g.fillStyle(0x3a2d52, 1).fillRect(x - 3, y - 3, 14, 36);
      g.fillStyle(0x05030b, 1).fillRect(x, y, 8, 30);
    }
    // Ivy on the foot: the last that lives.
    for (let i = 0; i < 15; i += 1) {
      const x = left - 8 + i * 8 + rng() * 6;
      const high = (30 + rng() * 150) * (1 - i / 22);
      for (let y = 0; y < high; y += 5) {
        const leaf = rng();
        g.fillStyle(leaf > 0.66 ? 0x4a6040 : leaf > 0.33 ? 0x33482f : 0x243424, 1).fillRect(x + Math.sin(y / 15 + i) * 7, GROUND - 10 - y, 5, 4);
      }
    }
    // The bell house: one great arch, open to the sky on both sides.
    const floor = -62;
    const spring = -190;
    const reach = 92;
    const roof = -318;
    for (let dx = left - mid; dx < right - mid; dx += 2) {
      const inner = Math.abs(dx) < reach ? spring - Math.sqrt(reach * reach - dx * dx) : floor;
      g.fillStyle(0x1d1630, 1).fillRect(mid + dx, roof, 2, inner - roof);
    }
    for (const side of [-1, 1]) {
      const x = side < 0 ? left : mid + reach;
      const w = right - mid - reach;
      wall(x, spring, w, floor - spring);
      g.fillStyle(0x3b2d54, 1).fillRect(x - 3, spring - 6, w + 6, 9);
      g.fillStyle(0x54416a, 1).fillRect(x - 3, spring - 6, w + 6, 2);
    }
    for (let i = 0; i <= 14; i += 1) {
      const a = Math.PI + (i / 14) * Math.PI;
      g.fillStyle(i === 7 ? 0x6a5480 : i % 2 ? 0x4a3a62 : 0x3a2d52, 1).fillRect(mid + Math.cos(a) * (reach + 9) - 9, spring + Math.sin(a) * (reach + 9) - 9, 18, 18);
    }
    quoins(roof + 8, spring);
    cornice(floor - 4, 14, 12);
    g.fillStyle(0x3b2d54, 1);
    for (let x = left - 8; x < right + 8; x += 20) g.fillRect(x, floor + 8, 9, 7);
    cornice(roof - 8, 18, 12);
    // A low roof of old tiles, with its vane.
    for (let i = 0; i < 12; i += 1) {
      const y = roof - 14 - i * 7;
      const half = (right - left) / 2 + 28 - i * 11.5;
      g.fillStyle(i % 2 ? 0x4a2a34 : 0x3c222e, 1).fillRect(mid - half, y, half * 2, 8);
      for (let x = mid - half + (i % 2 ? 4 : 10); x < mid + half - 6; x += 13) g.fillStyle(0x5e3840, 1).fillRect(x, y, 8, 2);
    }
    g.fillStyle(0x150f22, 1).fillRect(mid - 1, roof - 138, 3, 50).fillRect(mid - 15, roof - 128, 30, 2).fillTriangle(mid + 15, roof - 133, mid + 15, roof - 121, mid + 27, roof - 127);
    // The bell, as big as the arch lets it be.
    scene.add.image(mid, spring + 14, 'glow').setTint(0xffb45c).setBlendMode(Phaser.BlendModes.ADD).setScale(3.4).setAlpha(0.2).setDepth(DEPTH.tiles);
    scene.add.image(mid, spring - 74, 'yoke').setScale(1.1).setDepth(DEPTH.tiles + 1);
    scene.add.image(mid, spring - 72, 'great-bell').setOrigin(0.5, 0).setScale(1.42).setDepth(DEPTH.tiles + 1);
    scene.add.image(mid, spring + 84, 'clapper').setOrigin(0.5, 0.3).setScale(1.2).setDepth(DEPTH.tiles);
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
