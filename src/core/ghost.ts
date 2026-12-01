/**
 * Development only. Like the shadow car of a racing game: each room finished in one
 * go leaves its tape, the best one is kept, and it runs beside whoever plays. The
 * tests start from it: `tools/playtest/ghost.mjs` plays the same keys again.
 */
import type Phaser from 'phaser';

export interface Tape {
  room: string;
  body: string;
  ms: number;
  /** [ms, x, y, astral] every frame. */
  path: Array<[number, number, number, 0 | 1]>;
  /** [ms, key code, down] */
  keys: Array<[number, number, 0 | 1]>;
}

interface Room extends Phaser.Scene {
  run: { level: { id: string }; character: { id: string }; timeMs: number; midnight: boolean; tutorial: boolean };
  player: Phaser.GameObjects.Sprite;
  astral: { active: boolean };
  dead: boolean;
  finishing: boolean;
  checkpointed?: boolean;
}

const clock = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

export function race(game: Phaser.Game, log: (kind: string, data: object) => void): void {
  let player: Phaser.GameObjects.Sprite | null = null;
  let start = 0;
  let tape: Tape | null = null;
  let best: Tape | null = null;
  let shadow: Phaser.GameObjects.Image | null = null;
  let label: Phaser.GameObjects.Text | null = null;
  let clean = false;
  let done = false;
  let at = 0;
  let last = '';
  const held = new Set<number>();

  const key = (event: KeyboardEvent, down: 0 | 1) => {
    if (event.repeat) return;
    if (down) held.add(event.keyCode);
    else held.delete(event.keyCode);
    const room = game.scene.getScene('game') as Room | null;
    if (tape && room && !done) tape.keys.push([Math.round(room.run.timeMs - start), event.keyCode, down]);
  };
  window.addEventListener('keydown', (event) => key(event, 1));
  window.addEventListener('keyup', (event) => key(event, 0));

  game.events.on('poststep', () => {
    const room = game.scene.getScene('game') as Room | null;
    if (!room?.scene.isActive() || !room.player?.active) return;
    if (room.player !== player) {
      // A fresh room, a restart, or coming back after a death: only a whole try counts.
      const again = last === room.run.level.id && tape !== null && !done;
      player = room.player;
      start = room.run.timeMs;
      last = room.run.level.id;
      clean = !room.run.tutorial && !room.run.midnight && !(again && room.player.x > 300);
      done = false;
      at = 0;
      best = null;
      tape = { room: last, body: room.run.character.id, ms: 0, path: [], keys: [...held].map((code) => [0, code, 1] as [number, number, 1]) };
      shadow = room.add.image(0, 0, `hero-${tape.body}-idle`).setOrigin(0.5, 1).setTintFill(0xffd890).setAlpha(0.34).setDepth(24).setVisible(false);
      label = room.add.text(480, 116, '', { fontFamily: 'monospace', fontSize: '13px', color: '#ffd890' }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
      const asked = tape;
      void fetch(`/__play/ghost?room=${asked.room}&body=${asked.body}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((found: Tape | null) => {
          if (tape === asked) best = found;
        })
        .catch(() => undefined);
    }
    if (!tape || done) return;
    const ms = Math.round(room.run.timeMs - start);
    if (room.dead) {
      clean = false;
      return;
    }
    tape.path.push([ms, Math.round(room.player.x), Math.round(room.player.y), room.astral.active ? 1 : 0]);
    if (best && shadow) {
      while (at < best.path.length - 1 && best.path[at + 1][0] <= ms) at += 1;
      const [, x, y, astral] = best.path[at];
      shadow.setVisible(true).setPosition(x, y).setTintFill(astral ? 0x8fe6ff : 0xffd890);
    }
    if (!room.finishing) return;
    done = true;
    tape.ms = ms;
    const gain = best ? ms - best.ms : 0;
    log('time', { room: tape.room, body: tape.body, ms, best: best?.ms ?? null, clean });
    label?.setText(!clean ? `${clock(ms)} · sin sombra: hubo muerte` : best ? `${clock(ms)}  ${gain < 0 ? '▼' : '▲ +'}${(gain / 1000).toFixed(2)}${gain < 0 ? ' · mejor tiempo' : ''}` : `${clock(ms)} · primera sombra`);
    if (clean) void fetch('/__play/ghost', { method: 'POST', body: JSON.stringify(tape) }).catch(() => undefined);
  });
}
