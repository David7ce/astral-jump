import type Phaser from 'phaser';

/** A row of drawn keys. A lone '+' or '/' is written between keys, not as one. */
export function keyRow(scene: Phaser.Scene, tokens: readonly string[], size = 13): Phaser.GameObjects.Container {
  const row = scene.add.container(0, 0);
  let x = 0;
  for (const token of tokens) {
    const loose = token === '+' || token === '/';
    const label = scene.add
      .text(0, 0, token, { fontFamily: 'monospace', fontSize: `${size}px`, color: loose ? '#98a6c4' : '#f2e8d5' })
      .setOrigin(0.5);
    const width = loose ? label.width : Math.max(size + 13, label.width + 14);
    label.setX(x + width / 2);
    if (!loose) {
      const h = size + 11;
      const cap = scene.add.graphics();
      cap.fillStyle(0x05040c, 1).fillRoundedRect(x, -h / 2 + 2, width, h, 4);
      cap.fillStyle(0x2a2745, 1).fillRoundedRect(x, -h / 2, width, h, 4);
      cap.lineStyle(1.5, 0x6d7fa8, 1).strokeRoundedRect(x, -h / 2, width, h, 4);
      row.add(cap);
    }
    row.add(label);
    x += width + 6;
  }
  return row.setSize(Math.max(0, x - 6), size + 13);
}
