import { ASTRAL } from '../config';
import type { CharacterStats } from '../types';

/**
 * Health and the astral bar. Kept free of Phaser so it can be reasoned about (and
 * tested) on its own.
 */
export class Vitals {
  hp: number;
  readonly maxHp: number;
  energy: number;
  maxEnergy: number;
  /** Fraction of the bar that waiting fills, and how fast it does. */
  reserve: number = ASTRAL.reserve;
  pace = 1;
  private readonly drain: number;
  private readonly regen: number;
  private cooldown = 0;

  constructor(stats: CharacterStats, hp = stats.maxHp, energy = stats.maxEnergy) {
    this.maxHp = stats.maxHp;
    this.maxEnergy = stats.maxEnergy;
    this.drain = ASTRAL.drain * stats.drain;
    this.regen = ASTRAL.regen * stats.regen;
    this.hp = Math.max(1, Math.min(hp, this.maxHp));
    this.energy = Math.max(0, Math.min(energy, this.maxEnergy));
  }

  update(dt: number, projected: boolean): void {
    if (projected) {
      this.energy = Math.max(0, this.energy - this.drain * dt);
      this.cooldown = ASTRAL.regenDelay;
      return;
    }
    if (this.cooldown > 0) {
      this.cooldown = Math.max(0, this.cooldown - dt);
      return;
    }
    // Only a reserve comes back on its own: enough to get out of a corner, not
    // enough to cross the room by waiting.
    const reserve = this.maxEnergy * this.reserve;
    if (this.energy < reserve) this.energy = Math.min(reserve, this.energy + this.regen * this.pace * dt);
  }

  get ratio(): number {
    return this.energy / this.maxEnergy;
  }

  spend(amount: number): boolean {
    if (this.energy < amount) return false;
    this.energy -= amount;
    return true;
  }

  /** Taken, not spent: whatever there is, up to that much. */
  drainEnergy(amount: number): void {
    this.energy = Math.max(0, this.energy - amount);
  }

  refillEnergy(amount: number): void {
    this.energy = Math.min(this.maxEnergy, this.energy + amount);
  }

  setCapacity(max: number): void {
    this.maxEnergy = max;
    this.energy = Math.min(this.energy, max);
  }

  /** A longer bar; the new stretch comes full. */
  grow(amount: number): void {
    this.maxEnergy += amount;
    this.energy += amount;
  }

  heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  hurt(amount = 1): boolean {
    if (this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    return this.hp === 0;
  }
}
