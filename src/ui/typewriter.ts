/** Writes a text letter by letter and ticks as it goes. No Phaser. */
export class Typewriter {
  private text = '';
  private shown = 0;
  private ticked = 0;
  private readonly tick: () => void;
  private readonly speed: number;

  constructor(tick: () => void, speed = 58) {
    this.tick = tick;
    this.speed = speed;
  }

  start(text: string): void {
    this.text = text;
    this.shown = 0;
    this.ticked = 0;
  }

  get done(): boolean {
    return this.shown >= this.text.length;
  }

  /** One key out of three sounds, and never on a space: a murmur, not a drill. */
  step(dt: number): string {
    this.shown = Math.min(this.text.length, this.shown + dt * this.speed);
    const letters = Math.floor(this.shown);
    if (letters >= this.ticked + 3) {
      this.ticked = letters;
      if (this.text[letters - 1]?.trim()) this.tick();
    }
    return this.text.slice(0, letters);
  }

  finish(): string {
    this.shown = this.text.length;
    return this.text;
  }
}
