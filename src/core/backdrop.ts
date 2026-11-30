/**
 * Parallax background. Every world has its own landscape and its own hour: the
 * sky is drawn twice (how the room starts and how it ends) and the two cross-fade
 * as the player crosses the room, so walking is also watching time pass. A
 * screen-wide light wash carries the same hour onto the tiles and the actors.
 * A colder astral sky, shared by every world, fades in while projected.
 *
 * Textures are generated on first use of a world, not at boot.
 */
import Phaser from 'phaser';
import { DEPTH, VIEW_H, VIEW_W } from '../config';
import { mulberry32 } from './rng';
import { makeRawTexture } from './art';

const LAYER_W = 1440;

type Stops = readonly [string, string, string, string];
type Skyline = 'city' | 'gears' | 'clouds' | 'rafters';

interface SkyLook {
  stops: Stops;
  /** Sun or moon, its centre and colour; null for none. */
  body: { kind: 'sun' | 'moon'; x: number; y: number; r: number; colour: string; glow: string } | null;
  stars: number;
  /** Aurora or nebula wash colour. */
  wash: string;
  aurora?: boolean;
}

export interface WorldLook {
  start: SkyLook;
  end: SkyLook;
  skyline: Skyline;
  far: string;
  near: string;
  windows: string;
  /** Light wash at the start and the end of the room, as [r, g, b, alpha]. */
  light: readonly [readonly [number, number, number, number], readonly [number, number, number, number]];
}

const NIGHT: SkyLook = {
  stops: ['#080a1c', '#151436', '#332148', '#4a2c4f'],
  body: { kind: 'moon', x: 1120, y: 105, r: 26, colour: '#f4dcae', glow: 'rgba(255,225,170,0.45)' },
  stars: 0.95,
  wash: 'rgba(120,70,160,0.22)',
};

/** One look per chapter, in chapter order; the last one is reused past the end. */
export const WORLDS: readonly WorldLook[] = [
  // El umbral: you arrive at dusk; by the end of a room it is night.
  {
    start: {
      stops: ['#2b2552', '#6a3f6e', '#d9785a', '#f6c27a'],
      body: { kind: 'sun', x: 980, y: 455, r: 44, colour: '#ffd27a', glow: 'rgba(255,170,90,0.55)' },
      stars: 0.12,
      wash: 'rgba(255,140,110,0.2)',
    },
    end: NIGHT,
    skyline: 'city',
    far: '#3a2448',
    near: '#1a1226',
    windows: 'rgba(255,196,120,0.75)',
    light: [
      [255, 170, 110, 0.16],
      [90, 100, 190, 0.18],
    ],
  },
  // Las ruedas: brass midnight inside the clockwork.
  {
    start: {
      stops: ['#04070e', '#0d1b22', '#1d3532', '#3b4628'],
      body: { kind: 'moon', x: 360, y: 140, r: 48, colour: '#f1d99a', glow: 'rgba(240,200,120,0.45)' },
      stars: 0.8,
      wash: 'rgba(200,160,80,0.16)',
    },
    end: {
      stops: ['#03050b', '#0a141c', '#162a2a', '#2c3620'],
      body: { kind: 'moon', x: 1060, y: 110, r: 48, colour: '#f1d99a', glow: 'rgba(240,200,120,0.4)' },
      stars: 1,
      wash: 'rgba(120,200,170,0.14)',
    },
    skyline: 'gears',
    far: '#1f2a22',
    near: '#0c120f',
    windows: 'rgba(240,190,90,0.8)',
    light: [
      [210, 190, 140, 0.12],
      [120, 150, 170, 0.16],
    ],
  },
  // La torre astral: above the clouds before dawn; the sun comes up as you climb.
  {
    start: {
      stops: ['#060a24', '#18205a', '#3f3a80', '#7a5a92'],
      body: { kind: 'moon', x: 260, y: 90, r: 22, colour: '#e6ecff', glow: 'rgba(200,215,255,0.4)' },
      stars: 0.85,
      wash: 'rgba(140,120,230,0.2)',
    },
    end: {
      stops: ['#24408a', '#6f7fc4', '#f0a3a0', '#ffd99a'],
      body: { kind: 'sun', x: 1060, y: 430, r: 52, colour: '#fff0b8', glow: 'rgba(255,200,140,0.6)' },
      stars: 0.05,
      wash: 'rgba(255,190,170,0.22)',
    },
    skyline: 'clouds',
    far: '#4a4a86',
    near: '#2a2654',
    windows: 'rgba(170,230,255,0.75)',
    light: [
      [120, 120, 220, 0.18],
      [255, 200, 160, 0.14],
    ],
  },
  // El ático: out of time; an aurora over the rafters.
  {
    start: {
      stops: ['#06030f', '#160c2a', '#24163f', '#2d1d48'],
      body: null,
      stars: 1,
      wash: 'rgba(110,255,190,0.16)',
      aurora: true,
    },
    end: {
      stops: ['#08041a', '#1c0f34', '#2e1a4e', '#3a2256'],
      body: null,
      stars: 1,
      wash: 'rgba(200,120,255,0.18)',
      aurora: true,
    },
    skyline: 'rafters',
    far: '#24183a',
    near: '#120c1e',
    windows: 'rgba(160,255,210,0.7)',
    light: [
      [150, 230, 200, 0.14],
      [190, 140, 240, 0.16],
    ],
  },
];

export function worldLook(chapterIndex: number): WorldLook {
  return WORLDS[Phaser.Math.Clamp(chapterIndex, 0, WORLDS.length - 1)];
}

function drawSky(look: SkyLook, seed: number): (ctx: CanvasRenderingContext2D) => void {
  return (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, look.stops[0]);
    g.addColorStop(0.45, look.stops[1]);
    g.addColorStop(0.78, look.stops[2]);
    g.addColorStop(1, look.stops[3]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LAYER_W, VIEW_H);

    const nebula = ctx.createRadialGradient(430, 210, 30, 430, 210, 420);
    nebula.addColorStop(0, look.wash);
    nebula.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nebula;
    ctx.fillRect(0, 0, LAYER_W, VIEW_H);

    if (look.aurora) {
      for (let band = 0; band < 3; band += 1) {
        ctx.beginPath();
        const baseY = 90 + band * 55;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= LAYER_W; x += 24) {
          ctx.lineTo(x, baseY + Math.sin(x / 140 + band * 1.7) * 26 + Math.sin(x / 53 + band) * 8);
        }
        ctx.lineTo(LAYER_W, baseY + 70);
        ctx.lineTo(0, baseY + 70);
        ctx.closePath();
        const a = ctx.createLinearGradient(0, baseY - 30, 0, baseY + 70);
        a.addColorStop(0, 'rgba(0,0,0,0)');
        a.addColorStop(0.4, band === 1 ? 'rgba(190,120,255,0.22)' : 'rgba(110,255,190,0.2)');
        a.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = a;
        ctx.fill();
      }
    }

    const rng = mulberry32(seed);
    for (let i = 0; i < 260; i += 1) {
      const x = Math.floor(rng() * LAYER_W);
      const y = Math.floor(rng() * VIEW_H * 0.8);
      const size = rng() > 0.9 ? 2 : 1;
      const alpha = (0.25 + rng() * 0.7) * look.stars;
      if (alpha < 0.03) continue;
      ctx.fillStyle = `rgba(255,240,214,${alpha.toFixed(3)})`;
      ctx.fillRect(x, y, size, size);
    }

    const body = look.body;
    if (body) {
      const halo = ctx.createRadialGradient(body.x, body.y, body.r * 0.4, body.x, body.y, body.r * 3.6);
      halo.addColorStop(0, body.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(body.x - body.r * 4, body.y - body.r * 4, body.r * 8, body.r * 8);
      ctx.fillStyle = body.colour;
      ctx.beginPath();
      ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
      ctx.fill();
      if (body.kind === 'moon') {
        ctx.fillStyle = 'rgba(90,70,120,0.3)';
        ctx.beginPath();
        ctx.arc(body.x - body.r * 0.3, body.y - body.r * 0.2, body.r * 0.23, 0, Math.PI * 2);
        ctx.arc(body.x + body.r * 0.35, body.y + body.r * 0.3, body.r * 0.15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sun bands, the way a low sun looks through haze.
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        for (let i = 1; i < 4; i += 1) ctx.fillRect(body.x - body.r, body.y + i * (body.r / 4), body.r * 2, 2);
      }
    }
  };
}

function drawCity(near: boolean, colour: string, lit: string, seed: number) {
  return (ctx: CanvasRenderingContext2D) => {
    const rng = mulberry32(seed);
    let x = -40;
    while (x < LAYER_W + 60) {
      const w = 40 + Math.floor(rng() * (near ? 70 : 90));
      const h = 110 + Math.floor(rng() * (near ? 190 : 240));
      ctx.fillStyle = colour;
      ctx.fillRect(x, VIEW_H - h, w, h);
      if (rng() > 0.45) {
        ctx.beginPath();
        ctx.moveTo(x + w / 2, VIEW_H - h - 34 - rng() * 30);
        ctx.lineTo(x + w / 2 - 9, VIEW_H - h);
        ctx.lineTo(x + w / 2 + 9, VIEW_H - h);
        ctx.closePath();
        ctx.fill();
      }
      const cols = Math.max(1, Math.floor(w / 18));
      for (let cx = 0; cx < cols; cx += 1) {
        for (let cy = VIEW_H - h + 20; cy < VIEW_H - 16; cy += 22) {
          if (rng() > 0.72) {
            ctx.fillStyle = lit;
            ctx.fillRect(x + 8 + cx * 18, cy, 5, 7);
          }
        }
      }
      x += w + 10 + Math.floor(rng() * 40);
    }
  };
}

function gear(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, teeth: number, phase: number) {
  ctx.beginPath();
  for (let i = 0; i < teeth * 2; i += 1) {
    const a = phase + (i / (teeth * 2)) * Math.PI * 2;
    const rr = i % 2 === 0 ? r : r * 0.84;
    const a2 = phase + ((i + 1) / (teeth * 2)) * Math.PI * 2;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    ctx.lineTo(x + Math.cos(a2) * rr, y + Math.sin(a2) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function drawGears(near: boolean, colour: string, lit: string, seed: number) {
  return (ctx: CanvasRenderingContext2D) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = colour;
    let x = near ? 40 : 0;
    while (x < LAYER_W + 120) {
      const r = (near ? 60 : 90) + rng() * (near ? 60 : 110);
      const y = VIEW_H - r * (0.35 + rng() * 0.5);
      ctx.fillStyle = colour;
      gear(ctx, x, y, r, 10 + Math.floor(rng() * 8), rng() * Math.PI);
      ctx.fillStyle = lit;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      x += r * (1.3 + rng() * 0.9);
    }
    // Shafts and a floor line tie the wheels together.
    ctx.fillStyle = colour;
    ctx.fillRect(0, VIEW_H - (near ? 40 : 70), LAYER_W, near ? 40 : 70);
    for (let px = 30; px < LAYER_W; px += near ? 180 : 240) ctx.fillRect(px, VIEW_H - (near ? 220 : 320), near ? 10 : 14, near ? 220 : 320);
  };
}

function drawClouds(near: boolean, colour: string, lit: string, seed: number) {
  return (ctx: CanvasRenderingContext2D) => {
    const rng = mulberry32(seed);
    if (!near) {
      // Far spires poking through the cloud sea.
      for (let x = 60; x < LAYER_W; x += 180 + rng() * 160) {
        const h = 160 + rng() * 200;
        const w = 22 + rng() * 26;
        ctx.fillStyle = colour;
        ctx.fillRect(x, VIEW_H - h, w, h);
        ctx.beginPath();
        ctx.moveTo(x + w / 2, VIEW_H - h - 50);
        ctx.lineTo(x - 4, VIEW_H - h);
        ctx.lineTo(x + w + 4, VIEW_H - h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = lit;
        ctx.fillRect(x + w / 2 - 3, VIEW_H - h + 18, 6, 9);
      }
    }
    // The cloud sea: overlapping round puffs along a wavy line.
    ctx.fillStyle = colour;
    const base = near ? VIEW_H - 60 : VIEW_H - 120;
    for (let x = -40; x < LAYER_W + 80; x += 26) {
      const r = (near ? 40 : 30) + rng() * (near ? 34 : 26);
      ctx.beginPath();
      ctx.arc(x, base + Math.sin(x / 90) * 14, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(0, base, LAYER_W, VIEW_H - base);
  };
}

function drawRafters(near: boolean, colour: string, lit: string, seed: number) {
  return (ctx: CanvasRenderingContext2D) => {
    const rng = mulberry32(seed);
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    if (!near) {
      // A pitched roof frame.
      ctx.lineWidth = 14;
      for (let x = 0; x < LAYER_W + 300; x += 300) {
        ctx.beginPath();
        ctx.moveTo(x - 150, VIEW_H);
        ctx.lineTo(x, VIEW_H - 360);
        ctx.lineTo(x + 150, VIEW_H);
        ctx.stroke();
        ctx.fillRect(x - 6, VIEW_H - 360, 12, 360);
      }
      ctx.fillRect(0, VIEW_H - 250, LAYER_W, 10);
      return;
    }
    // Shelves of names: tall cases with lit spines.
    let x = -20;
    while (x < LAYER_W + 40) {
      const w = 70 + rng() * 60;
      const h = 150 + rng() * 140;
      ctx.fillStyle = colour;
      ctx.fillRect(x, VIEW_H - h, w, h);
      for (let y = VIEW_H - h + 14; y < VIEW_H - 14; y += 24) {
        for (let bx = x + 6; bx < x + w - 8; bx += 7) {
          if (rng() > 0.8) {
            ctx.fillStyle = lit;
            ctx.fillRect(bx, y, 3, 14);
          }
        }
      }
      x += w + 30 + rng() * 60;
    }
  };
}

const SKYLINES: Record<Skyline, (near: boolean, colour: string, lit: string, seed: number) => (ctx: CanvasRenderingContext2D) => void> = {
  city: drawCity,
  gears: drawGears,
  clouds: drawClouds,
  rafters: drawRafters,
};

/** The title, the map and the story cards keep the original night. */
export function ensureBackdropTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('bg-sky')) return;
  makeRawTexture(scene, 'bg-sky', LAYER_W, VIEW_H, drawSky(NIGHT, 12));
  makeRawTexture(scene, 'bg-sky-astral', LAYER_W, VIEW_H, drawSky({
    stops: ['#040a22', '#0b1b48', '#123a63', '#1d5a7a'],
    body: { kind: 'moon', x: 1120, y: 105, r: 26, colour: '#d9f6ff', glow: 'rgba(190,240,255,0.5)' },
    stars: 0.95,
    wash: 'rgba(90,190,255,0.22)',
  }, 13));
  makeRawTexture(scene, 'bg-far', LAYER_W, VIEW_H, drawCity(false, '#191636', 'rgba(230,186,110,0.65)', 40));
  makeRawTexture(scene, 'bg-near', LAYER_W, VIEW_H, drawCity(true, '#0e0c1e', 'rgba(120,220,235,0.75)', 41));
}

/** Texture keys for one world, generated the first time the world is entered. */
export function ensureWorldTextures(scene: Phaser.Scene, chapterIndex: number) {
  const index = Phaser.Math.Clamp(chapterIndex, 0, WORLDS.length - 1);
  const look = WORLDS[index];
  const keys = {
    start: `bg-w${index}-start`,
    end: `bg-w${index}-end`,
    far: `bg-w${index}-far`,
    near: `bg-w${index}-near`,
  };
  if (!scene.textures.exists(keys.start)) {
    const draw = SKYLINES[look.skyline];
    makeRawTexture(scene, keys.start, LAYER_W, VIEW_H, drawSky(look.start, 100 + index));
    makeRawTexture(scene, keys.end, LAYER_W, VIEW_H, drawSky(look.end, 100 + index));
    makeRawTexture(scene, keys.far, LAYER_W, VIEW_H, draw(false, look.far, look.windows, 200 + index));
    makeRawTexture(scene, keys.near, LAYER_W, VIEW_H, draw(true, look.near, look.windows, 300 + index));
  }
  return { look, keys };
}

export class Backdrop {
  private readonly late: Phaser.GameObjects.Image;
  private readonly astral: Phaser.GameObjects.Image;
  private readonly far: Phaser.GameObjects.Image;
  private readonly near: Phaser.GameObjects.Image;
  private readonly haze: Phaser.GameObjects.Image;
  private readonly light: Phaser.GameObjects.Rectangle;
  private readonly look: WorldLook;
  private active = false;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, worldHeight: number, chapterIndex = 0) {
    this.scene = scene;
    ensureBackdropTextures(scene);
    const { look, keys } = ensureWorldTextures(scene, chapterIndex);
    this.look = look;

    const bottom = worldHeight - VIEW_H;
    const sky = (key: string) =>
      scene.add.image(0, 0, key).setOrigin(0, 0).setScrollFactor(0.04).setDepth(DEPTH.sky);
    sky(keys.start);
    this.late = sky(keys.end).setAlpha(0);
    this.astral = sky('bg-sky-astral').setAlpha(0);
    this.far = scene.add
      .image(0, bottom, keys.far)
      .setOrigin(0, 0)
      .setScrollFactor(0.22)
      .setDepth(DEPTH.far);
    this.near = scene.add
      .image(0, bottom, keys.near)
      .setOrigin(0, 0)
      .setScrollFactor(0.42)
      .setDepth(DEPTH.far + 1)
      .setAlpha(0.9);
    this.haze = scene.add
      .image(VIEW_W / 2, VIEW_H / 2, 'fog')
      .setScrollFactor(0)
      .setDepth(DEPTH.fog)
      .setAlpha(0)
      .setScale(4.4, 2.6)
      .setBlendMode(Phaser.BlendModes.SCREEN);
    // The hour of the day, laid over the whole room under the HUD.
    this.light = scene.add
      .rectangle(0, 0, VIEW_W, VIEW_H, 0xffffff, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.fog - 1)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.update(0, 0, 0);
  }

  /** The astral sky only shows through the mask. */
  maskAstral(mask: Phaser.Display.Masks.GeometryMask): void {
    this.astral.setMask(mask);
  }

  setAstral(active: boolean, duration = 260): void {
    if (active === this.active) return;
    this.active = active;
    this.scene.tweens.add({
      targets: this.astral,
      alpha: active ? 1 : 0,
      duration,
      ease: 'Sine.easeInOut',
    });
    this.scene.tweens.add({
      targets: this.haze,
      alpha: active ? 0.5 : 0,
      duration: duration * 1.6,
      ease: 'Sine.easeInOut',
    });
    this.scene.tweens.add({
      targets: [this.far, this.near],
      alpha: active ? 0.75 : 0.9,
      duration,
    });
  }

  /**
   * `progress` is how far across the room the player is (0..1): the sky moves
   * from its start hour to its end hour and the light wash follows it.
   */
  update(time: number, astralAmount: number, progress = 0): void {
    this.haze.x = VIEW_W / 2 + Math.sin(time / 4200) * 90;
    this.haze.y = VIEW_H / 2 + Math.cos(time / 3100) * 30;
    this.haze.alpha = astralAmount * 0.45;

    const p = Phaser.Math.Clamp(progress, 0, 1);
    // Ease so the change is felt in the middle of the room, not at its edges.
    const hour = p * p * (3 - 2 * p);
    this.late.setAlpha(hour);

    const [a, b] = this.look.light;
    const mix = (i: number) => a[i] + (b[i] - a[i]) * hour;
    // Multiply darkens by (1 - alpha) towards the colour; the projection lifts it.
    const strength = mix(3) * (1 - astralAmount * 0.7);
    const colour = Phaser.Display.Color.GetColor(
      Math.round(255 - (255 - mix(0)) * strength * 4),
      Math.round(255 - (255 - mix(1)) * strength * 4),
      Math.round(255 - (255 - mix(2)) * strength * 4)
    );
    this.light.setFillStyle(colour, 1);
  }

  get astralAmount(): number {
    return this.astral.alpha;
  }
}
