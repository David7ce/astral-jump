import type Phaser from 'phaser';
import { ThreadLab, LabRun, type LabHost } from './ThreadLab';

export function startLab(game: Phaser.Game, body = 'iris'): void {
  const run = new LabRun(body);
  run.replay = true;
  for (const scene of game.scene.getScenes(true)) game.scene.stop(scene.scene.key);
  game.scene.start('game', { run, lab: (host: LabHost) => new ThreadLab(host) });
}
