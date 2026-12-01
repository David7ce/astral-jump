/** A tiny typed emitter: systems talk through events instead of holding references. */
export type Listener<T> = (payload: T) => void;

export class Emitter<Events extends object> {
  private readonly listeners = new Map<keyof Events, Set<Listener<never>>>();

  on<K extends keyof Events>(key: K, fn: Listener<Events[K]>): () => void {
    let set = this.listeners.get(key);
    if (!set) {
      set = new Set();
      this.listeners.set(key, set);
    }
    set.add(fn as Listener<never>);
    return () => this.off(key, fn);
  }

  off<K extends keyof Events>(key: K, fn: Listener<Events[K]>): void {
    this.listeners.get(key)?.delete(fn as Listener<never>);
  }

  emit<K extends keyof Events>(key: K, payload: Events[K]): void {
    const set = this.listeners.get(key);
    if (!set) return;
    for (const fn of [...set]) (fn as Listener<Events[K]>)(payload);
  }
}

export interface GameEvents {
  'astral:enter': { free: boolean };
  'astral:exit': { reason: 'manual' | 'recall' | 'empty' | 'hurt' | 'level' };
  'astral:denied': { reason: 'empty' | 'burnout' };
  'potion:taken': Record<string, never>;
  'shard:taken': { id: string; total: number };
  'checkpoint:saved': { healed: boolean };
}

export type Bus = Emitter<GameEvents>;
