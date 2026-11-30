import type Phaser from 'phaser';

/**
 * Fixes a container to the screen with all it holds. The container's own
 * `setScrollFactor(0, 0, true)` skips children that never set theirs, and the
 * pointer is tested against each child: with the camera moved, nothing answers.
 */
export function pin(container: Phaser.GameObjects.Container): Phaser.GameObjects.Container {
  container.setScrollFactor(0);
  for (const child of container.list) {
    const nested = child as Phaser.GameObjects.Container;
    if (Array.isArray(nested.list)) pin(nested);
    else (child as Phaser.GameObjects.Text).setScrollFactor(0);
  }
  return container;
}
