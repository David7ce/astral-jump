import type Phaser from 'phaser';

/**
 * A phone held upright shows the game lying down, as big as the screen allows:
 * the page turns a quarter (style.css, `.is-turned`), so it also works with the
 * rotation locked and on iPhones, which cannot lock it from a page. Phaser
 * measures as if nothing had turned; only the pointer is converted.
 */
let turned = false;

export function isTurned(): boolean {
  return turned;
}

/** Page coordinates to the ones of the turned stage. */
export function unturn(x: number, y: number, pageWidth: number): { x: number; y: number } {
  return { x: y, y: pageWidth - x };
}

/** Before the game exists: Phaser measures its parent while it is being built. */
export function prepareTurn(parent: HTMLElement): void {
  const native = parent.getBoundingClientRect.bind(parent);
  parent.getBoundingClientRect = () =>
    turned ? new DOMRect(0, 0, parent.clientWidth, parent.clientHeight) : native();
}

export function wireTurn(game: Phaser.Game, touch: () => boolean): () => void {
  const measureCanvas = () => {
    const { canvas } = game;
    const native = HTMLCanvasElement.prototype.getBoundingClientRect.bind(canvas);
    canvas.getBoundingClientRect = () =>
      turned ? new DOMRect(canvas.offsetLeft, canvas.offsetTop, canvas.offsetWidth, canvas.offsetHeight) : native();
    const transform = game.input.transformPointer.bind(game.input);
    game.input.transformPointer = (pointer, pageX, pageY, wasMove) => {
      const at = turned ? unturn(pageX, pageY, window.innerWidth) : { x: pageX, y: pageY };
      transform(pointer, at.x, at.y, wasMove);
    };
  };
  const update = () => {
    turned = touch() && window.innerHeight > window.innerWidth;
    document.body.classList.toggle('is-turned', turned);
    if (game.isBooted) {
      game.scale.getParentBounds();
      game.scale.refresh();
    }
  };
  const ready = () => {
    measureCanvas();
    update();
  };
  if (game.isBooted) ready();
  else game.events.once('ready', ready);
  window.addEventListener('resize', update);
  return update;
}
