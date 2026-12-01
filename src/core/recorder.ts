/**
 * Development only: records a real game, what is seen and what happens, for the
 * one who plays to be the one who tests. `tools/playtest/play.mjs` receives it.
 */
import type Phaser from 'phaser';
import { race } from './ghost';

/** What the recorder reads of the room, if the scene is there. */
interface Room {
  run: { level: { id: string }; shards: Set<string>; character: { id: string }; midnight: boolean };
  player: { x: number; y: number; active: boolean; onGround: boolean };
  astral: { active: boolean };
  vitals: { hp: number; energy: number };
  bus: { on: (name: string, fn: (payload: { reason?: string }) => void) => void };
  dead: boolean;
  finishing: boolean;
}

const SAMPLE_MS = 100;
const SEND_MS = 2000;

export function record(game: Phaser.Game): void {
  const session = new Date().toISOString().replace(/[:.]/g, '-');
  const start = performance.now();
  let pending: object[] = [];
  const log = (kind: string, data: object = {}) => pending.push({ t: Math.round(performance.now() - start), kind, ...data });
  const post = (file: string, body: BodyInit) => fetch(`/__play?session=${session}&file=${file}`, { method: 'POST', body });

  const recorder = new MediaRecorder(game.canvas.captureStream(30), { mimeType: 'video/webm', videoBitsPerSecond: 2_500_000 });
  let order: Promise<unknown> = Promise.resolve();
  recorder.ondataavailable = ({ data }) => {
    if (data.size > 0) order = order.then(() => post('video', data)).catch(() => undefined);
  };
  recorder.onstart = () => log('video');
  recorder.start(SEND_MS);

  race(game, log);

  let bus: Room['bus'] | null = null;
  let before: { room: string; hp: number; dead: boolean; shards: number; finishing: boolean } | null = null;
  window.setInterval(() => {
    const scene = game.scene.getScenes(true)[0]?.scene.key ?? '';
    const room = game.scene.getScene('game') as unknown as Room | null;
    if (scene !== 'game' || !room?.vitals || !room.player?.active) {
      if (before && scene !== 'game') {
        log('scene', { scene });
        before = null;
      }
      return;
    }
    const where = () => ({ room: room.run.level.id, x: Math.round(room.player.x), y: Math.round(room.player.y) });
    if (room.bus !== bus) {
      bus = room.bus;
      bus.on('astral:exit', ({ reason }) => log('exit', { reason, ...where() }));
      bus.on('astral:denied', ({ reason }) => log('denied', { reason, ...where() }));
    }
    const now = { room: room.run.level.id, hp: room.vitals.hp, dead: room.dead, shards: room.run.shards.size, finishing: room.finishing };
    if (now.room !== before?.room) log('room', { ...where(), body: room.run.character.id, midnight: room.run.midnight });
    else {
      if (now.hp < before.hp) log('hurt', { ...where(), hp: now.hp });
      if (now.dead && !before.dead) log('death', where());
      if (now.shards > before.shards) log('shard', where());
      if (now.finishing && !before.finishing) log('door', where());
    }
    before = now;
    log('at', { ...where(), ground: room.player.onGround, astral: room.astral.active, energy: Math.round(room.vitals.energy) });
  }, SAMPLE_MS);

  // "Look at this": marks the moment, to be read with its frames.
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'F9') return;
    event.preventDefault();
    log('mark', { room: before?.room });
  });
  window.addEventListener('error', ({ message }) => log('error', { message }));
  const take = () => {
    const body = pending.map((entry) => `${JSON.stringify(entry)}\n`).join('');
    pending = [];
    return body;
  };
  window.setInterval(() => {
    if (pending.length > 0) void post('events', take()).catch(() => undefined);
  }, SEND_MS);
  window.addEventListener('pagehide', () => navigator.sendBeacon(`/__play?session=${session}&file=events`, take()));
}
