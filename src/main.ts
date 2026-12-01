import Phaser from 'phaser';
import './style.css';
import { PHYSICS, VIEW_H, VIEW_W } from './config';
import { audio } from './audio/engine';
import { loadSettings } from './core/save';
import { BestiaryScene } from './scenes/BestiaryScene';
import { BootScene } from './scenes/BootScene';
import { CreditsScene } from './scenes/CreditsScene';
import { EndingScene } from './scenes/EndingScene';
import { GameScene } from './scenes/GameScene';
import { IntroScene } from './scenes/IntroScene';
import { ProfileScene } from './scenes/ProfileScene';
import { StoryScene } from './scenes/StoryScene';
import { TimesScene } from './scenes/TimesScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldMapScene } from './scenes/WorldMapScene';
import { CHAPTERS } from './content/chapters';
import { parseLevel } from './content/level';
import { pillSpots } from './core/devjump';
import { Run } from './core/run';
import { showTouchPad, wireTouchPad } from './ui/touch';
import { prepareTurn, wireTurn } from './ui/turn';
import { isTouch, markTouch } from './core/device';

const saved = loadSettings();
audio.setVolumes(saved.musicVolume ?? 1, saved.sfxVolume ?? 1);

const stage = document.getElementById('game');
if (stage) prepareTurn(stage);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#080a1c',
  // The player-name field is a real <input>, so the browser keyboard (and the
  // phone keyboard) does the typing instead of the game listening for keys.
  dom: { createContainer: true },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: PHYSICS.gravity },
      debug: false,
    },
  },
  scene: [BootScene, ProfileScene, TitleScene, IntroScene, StoryScene, GameScene, CreditsScene, WorldMapScene, TimesScene, BestiaryScene, EndingScene],
});

// Browsers only allow audio after a gesture, so the first one anywhere starts it.
const unlock = () => {
  audio.start();
  audio.applyMute(loadSettings().mute);
  // A finger going down is no gesture for iOS, the finger going up is: keep trying.
  if (audio.context?.state !== 'running') return;
  for (const name of GESTURES) window.removeEventListener(name, unlock);
};
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'keydown'] as const;
for (const name of GESTURES) window.addEventListener(name, unlock);

const pad = document.getElementById('touch');
if (pad) {
  wireTouchPad(pad);
  showTouchPad(false);
}
const turn = wireTurn(game, isTouch);
// The words, the pad and the camera follow the device, also if it changes.
const device = () => {
  document.body.classList.toggle('touch-device', isTouch());
  turn();
};
const used = (fingers: boolean) => {
  if (isTouch() === fingers) return;
  markTouch(fingers);
  device();
};
device();
window.addEventListener('touchstart', () => used(true), { passive: true });
window.addEventListener('keydown', (event) => {
  // The keyboard of a phone is not a sign of a computer.
  if (event.isTrusted && event.key !== 'Unidentified') used(false);
});
window.matchMedia('(pointer: coarse)').addEventListener('change', device);

// iPhones have no fullscreen for pages: there the button does not appear.
const full = document.getElementById('full');
if (full && document.fullscreenEnabled) {
  full.hidden = false;
  full.addEventListener('click', () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    const screenTurn = screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> };
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => screenTurn?.lock?.('landscape'))
      .catch(() => undefined);
  });
}

// Dev hook: a browser session (or a Playwright run) can read the live scene
// without guessing from pixels. Stripped from the production bundle.
if (import.meta.env.DEV) {
  (window as unknown as { __game: Phaser.Game }).__game = game;
  (window as unknown as { __audio: typeof audio }).__audio = audio;

  // Straight into any room, or onto any of its pills: __jump('2-4'), __jump('2-4', 1).
  // Also from the address bar: ?room=2-4&pill=1. No menus, no cards, no fades.
  const jump = (id: string, pill?: number, body = 'iris'): boolean => {
    const chapterIndex = CHAPTERS.findIndex((chapter) => chapter.levels.some((level) => level.id === id));
    if (chapterIndex < 0) return false;
    const run = new Run(body);
    run.replay = true;
    run.chapterIndex = chapterIndex;
    run.levelIndex = CHAPTERS[chapterIndex].levels.findIndex((level) => level.id === id);
    const at = pill === undefined ? undefined : pillSpots(parseLevel(run.level))[pill];
    for (const scene of game.scene.getScenes(true)) game.scene.stop(scene.scene.key);
    game.scene.start('game', { run, at: at ?? undefined });
    return true;
  };
  (window as unknown as { __jump: typeof jump }).__jump = jump;
  const lessons = (): void => {
    for (const scene of game.scene.getScenes(true)) game.scene.stop(scene.scene.key);
    game.scene.start('game', { run: Run.lessons('iris', null) });
  };
  (window as unknown as { __lessons: typeof lessons }).__lessons = lessons;
  const query = new URLSearchParams(window.location.search);
  if (query.has('record')) void import('./core/recorder').then(({ record }) => record(game));
  const room = query.get('room');
  if (room) {
    const wait = window.setInterval(() => {
      const [scene] = game.scene.getScenes(true);
      if (!scene || scene.scene.key === 'boot') return;
      window.clearInterval(wait);
      jump(room, query.has('pill') ? Number(query.get('pill')) : undefined);
    }, 16);
  }
}
