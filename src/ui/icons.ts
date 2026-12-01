import type Phaser from 'phaser';

export type Icon = 'play' | 'restart' | 'keys' | 'music' | 'sfx' | 'mute' | 'lang' | 'map' | 'exit' | 'skip' | 'pause';

/** Small drawn icons, centred on 0,0 in a box of 18: no font has to carry them. */
export function drawIcon(g: Phaser.GameObjects.Graphics, icon: Icon, colour: number): void {
  g.clear();
  g.fillStyle(colour, 1);
  g.lineStyle(2, colour, 1);
  switch (icon) {
    case 'play':
      g.fillTriangle(-5, -8, -5, 8, 8, 0);
      break;
    case 'pause':
      // Over the open sky, without a band behind it.
      g.fillStyle(0x05040c, 1);
      g.fillRect(-8, -9, 8, 18);
      g.fillRect(0, -9, 8, 18);
      g.fillStyle(colour, 1);
      g.fillRect(-6, -7, 4, 14);
      g.fillRect(2, -7, 4, 14);
      break;
    case 'skip':
      g.fillTriangle(-8, -7, -8, 7, 0, 0);
      g.fillTriangle(0, -7, 0, 7, 7, 0);
      g.fillRect(6, -7, 2, 14);
      break;
    case 'restart':
      g.beginPath();
      g.arc(0, 0, 7, -0.6, Math.PI * 1.45);
      g.strokePath();
      g.fillTriangle(0, -12, 0, -2, 6, -7);
      break;
    case 'keys':
      g.strokeRoundedRect(-9, -6, 18, 12, 2);
      for (const x of [-6, -2, 2, 6]) g.fillRect(x - 1, -3, 2, 2);
      g.fillRect(-5, 1, 10, 2);
      break;
    case 'music':
      g.fillCircle(-4, 6, 3);
      g.fillCircle(6, 4, 3);
      g.fillRect(-3, -8, 2, 14);
      g.fillRect(7, -9, 2, 13);
      g.fillRect(-3, -9, 12, 3);
      break;
    case 'sfx':
    case 'mute':
      g.fillRect(-9, -3, 5, 6);
      g.fillTriangle(-6, 0, 1, -8, 1, 8);
      if (icon === 'mute') {
        g.lineBetween(4, -4, 10, 4);
        g.lineBetween(10, -4, 4, 4);
      } else {
        for (const r of [5, 9]) {
          g.beginPath();
          g.arc(0, 0, r, -0.8, 0.8);
          g.strokePath();
        }
      }
      break;
    case 'lang':
      g.strokeCircle(0, 0, 8);
      g.strokeEllipse(0, 0, 7, 16);
      g.lineBetween(-8, 0, 8, 0);
      break;
    case 'map':
      g.strokeRect(-9, -7, 18, 14);
      g.lineBetween(-3, -7, -3, 7);
      g.lineBetween(3, -7, 3, 7);
      break;
    case 'exit':
      g.strokeRect(-9, -8, 10, 16);
      g.lineBetween(-4, 0, 6, 0);
      g.fillTriangle(4, -5, 4, 5, 10, 0);
      break;
  }
}
