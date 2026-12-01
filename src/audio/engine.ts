/**
 * Web Audio, no files. The chain is: instruments → music filter → master
 * compressor → speakers, with a generated plate reverb feeding back in.
 *
 * Browsers only allow sound after a gesture, so nothing is created until the
 * title screen is touched or a key is pressed.
 */
export type SfxName =
  | 'jump'
  | 'land'
  | 'astralIn'
  | 'astralOut'
  | 'denied'
  | 'potion'
  | 'shard'
  | 'hurt'
  | 'die'
  | 'save'
  | 'door'
  | 'blip'
  | 'type'
  | 'lamp'
  | 'charge'
  | 'stalk'
  | 'saw'
  | 'echo'
  | 'bell'
  | 'dawn'
  | 'tick'
  | 'win';

const MASTER = 0.72;

/** The D of the bell, and the semitones over it at which the shades join: no third among them. */
const BELL_D = 73.42;
const CHIMES = [24, 31, 26, 36, 33, 38, 31, 43];

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private reverb: ConvolverNode | null = null;
  private started = false;
  private muted = false;
  musicVolume = 1;
  sfxVolume = 1;
  private playingSfx = false;

  get context(): AudioContext | null {
    return this.ctx;
  }

  get running(): boolean {
    return this.started && this.ctx !== null;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Node music instruments connect into; the astral filter lives downstream. */
  get musicInput(): AudioNode | null {
    return this.musicFilter;
  }

  ensure(): AudioContext {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : MASTER;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 20;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.25;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 12000;
      filter.Q.value = 0.4;

      const reverb = ctx.createConvolver();
      reverb.buffer = this.impulse(ctx, 2.6, 2.4);

      const reverbGain = ctx.createGain();
      reverbGain.gain.value = 0.5;

      filter.connect(master);
      reverb.connect(reverbGain).connect(master);
      master.connect(compressor).connect(ctx.destination);

      this.ctx = ctx;
      this.master = master;
      this.musicFilter = filter;
      this.reverb = reverb;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  start(): void {
    this.ensure();
    this.started = true;
  }

  toggleMute(): boolean {
    this.applyMute(!this.muted);
    return this.muted;
  }

  applyMute(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : MASTER, this.ctx.currentTime, 0.05);
    }
  }

  setVolumes(music: number, sfx: number): void {
    this.musicVolume = music;
    this.sfxVolume = sfx;
  }

  /** Every sound goes through `tone` or `noise`; this is the fader of its side. */
  private get fader(): number {
    return this.playingSfx ? this.sfxVolume : this.musicVolume;
  }

  /** Slow the air down: the music is heard from underwater while projected. */
  setAstral(active: boolean, seconds = 0.35): void {
    if (!this.ctx || !this.musicFilter) return;
    const now = this.ctx.currentTime;
    this.musicFilter.frequency.cancelScheduledValues(now);
    this.musicFilter.frequency.setTargetAtTime(active ? 900 : 12000, now, seconds / 3);
  }

  private impulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
      }
    }
    return buffer;
  }

  private send(node: AudioNode, amount: number): void {
    if (!this.reverb) return;
    const gain = this.ctx!.createGain();
    gain.gain.value = amount;
    node.connect(gain).connect(this.reverb);
  }

  /** A single enveloped oscillator; the building block of every sound here. */
  tone(options: {
    freq: number;
    to?: number;
    type?: OscillatorType;
    dur?: number;
    gain?: number;
    delay?: number;
    attack?: number;
    wet?: number;
    filter?: number;
    detune?: number;
    /** Absolute AudioContext time, used by the sequencer. */
    at?: number;
  }): void {
    if (!this.ctx || !this.musicFilter) return;
    const {
      freq,
      to = freq,
      type = 'sine',
      dur = 0.2,
      gain: level = 0.16,
      delay = 0,
      attack = 0.008,
      wet = 0,
      filter,
      detune = 0,
      at,
    } = options;
    const gain = level * this.fader;
    // An exponential ramp cannot end at zero.
    if (gain <= 0) return;
    const ctx = this.ctx;
    const start = at ?? ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur);
    osc.detune.value = detune;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    let last: AudioNode = osc;
    if (filter) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = filter;
      last.connect(lp);
      last = lp;
    }
    last.connect(env);
    env.connect(this.musicFilter);
    if (wet > 0) this.send(env, wet);

    osc.start(start);
    osc.stop(start + dur + 0.03);
  }

  noise(dur = 0.25, level = 0.12, cutoff = 1400, delay = 0, at?: number): void {
    if (!this.ctx || !this.musicFilter) return;
    const gain = level * this.fader;
    if (gain <= 0) return;
    const ctx = this.ctx;
    const start = at ?? ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const env = ctx.createGain();
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    source.connect(filter).connect(env).connect(this.musicFilter);
    source.start(start);
  }

  /** The small bell of the nth shade that lights up. */
  chime(nth: number): void {
    if (!this.ctx) return;
    this.playingSfx = true;
    const freq = BELL_D * 2 ** ((CHIMES[nth % CHIMES.length] + (nth >= CHIMES.length ? 12 : 0)) / 12);
    const level = 0.9 / Math.sqrt(1 + nth * 0.25);
    for (const [ratio, dur, gain] of [[1, 2.6, 0.06], [2.76, 1.2, 0.022], [5.4, 0.5, 0.01]]) {
      this.tone({ freq: freq * ratio, type: 'sine', dur, gain: gain * level, attack: 0.003, wet: 0.5 });
    }
    this.playingSfx = false;
  }

  sfx(name: SfxName): void {
    if (!this.ctx) return;
    this.playingSfx = true;
    this.playSfx(name);
    this.playingSfx = false;
  }

  private playSfx(name: SfxName): void {
    switch (name) {
      case 'jump':
        this.tone({ freq: 300, to: 520, type: 'triangle', dur: 0.16, gain: 0.1 });
        break;
      case 'land':
        this.noise(0.09, 0.1, 700);
        this.tone({ freq: 120, to: 70, type: 'sine', dur: 0.12, gain: 0.12 });
        break;
      case 'astralIn':
        this.tone({ freq: 220, to: 880, type: 'sine', dur: 0.5, gain: 0.1, wet: 0.5 });
        this.tone({ freq: 330, to: 1320, type: 'triangle', dur: 0.6, gain: 0.05, wet: 0.6 });
        this.noise(0.4, 0.05, 2600);
        break;
      case 'astralOut':
        this.tone({ freq: 660, to: 165, type: 'sine', dur: 0.34, gain: 0.1, wet: 0.4 });
        break;
      case 'denied':
        this.tone({ freq: 190, to: 150, type: 'square', dur: 0.1, gain: 0.06 });
        break;
      case 'potion':
        this.tone({ freq: 620, type: 'sine', dur: 0.1, gain: 0.1 });
        this.tone({ freq: 930, type: 'sine', dur: 0.16, gain: 0.09, delay: 0.07 });
        break;
      case 'shard':
        this.tone({ freq: 1046, type: 'sine', dur: 0.2, gain: 0.1, wet: 0.4 });
        this.tone({ freq: 1568, type: 'sine', dur: 0.34, gain: 0.08, delay: 0.09, wet: 0.5 });
        break;
      case 'hurt':
        this.tone({ freq: 240, to: 90, type: 'sawtooth', dur: 0.24, gain: 0.13 });
        this.noise(0.2, 0.1, 900);
        break;
      case 'die':
        this.tone({ freq: 320, to: 60, type: 'sawtooth', dur: 0.8, gain: 0.16, wet: 0.3 });
        this.noise(0.6, 0.12, 600);
        break;
      case 'save':
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          this.tone({ freq, type: 'sine', dur: 0.7, gain: 0.07, delay: index * 0.09, wet: 0.5 });
        });
        break;
      case 'door':
        this.tone({ freq: 110, to: 330, type: 'triangle', dur: 1.1, gain: 0.12, wet: 0.4 });
        this.noise(0.9, 0.07, 1200);
        break;
      case 'blip':
        this.tone({ freq: 520, type: 'square', dur: 0.045, gain: 0.035 });
        break;
      case 'lamp':
        // A match and a warm note: short, because the tower has many lamps.
        this.noise(0.12, 0.05, 2400);
        this.tone({ freq: 392, type: 'sine', dur: 0.3, gain: 0.07, wet: 0.3 });
        this.tone({ freq: 587.33, type: 'sine', dur: 0.36, gain: 0.05, delay: 0.06, wet: 0.4 });
        break;
      case 'charge':
        this.tone({ freq: 90, to: 180, type: 'sawtooth', dur: 0.4, gain: 0.08 });
        this.noise(0.14, 0.06, 500);
        this.noise(0.14, 0.06, 500, 0.2);
        break;
      case 'stalk':
        this.tone({ freq: 138.6, to: 130.8, type: 'triangle', dur: 0.7, gain: 0.08, wet: 0.4 });
        this.tone({ freq: 196, to: 185, type: 'sine', dur: 0.7, gain: 0.05, wet: 0.5 });
        break;
      case 'saw':
        this.noise(0.1, 0.03, 4200);
        this.tone({ freq: 760, to: 620, type: 'sawtooth', dur: 0.09, gain: 0.012 });
        break;
      case 'echo':
        this.tone({ freq: 660, to: 220, type: 'sine', dur: 0.8, gain: 0.07, wet: 0.8 });
        this.tone({ freq: 663, to: 208, type: 'sine', dur: 0.8, gain: 0.05, delay: 0.16, wet: 0.8 });
        break;
      case 'bell':
        // A big bronze bell on D: hum, prime, minor tierce, quint and nominal, each
        // one doubled a hair apart so it beats, the high ones dying first.
        [
          [73.4, 6.5, 0.12], [146.8, 5.2, 0.13], [174.7, 4, 0.085], [220.2, 3.2, 0.05],
          [294.4, 2.8, 0.07], [442, 1.8, 0.04], [588.8, 1.3, 0.035], [785.6, 0.8, 0.022], [1177, 0.45, 0.014],
        ].forEach(([freq, dur, gain]) => {
          this.tone({ freq, type: 'sine', dur, gain, attack: 0.004, wet: 0.5 });
          this.tone({ freq: freq * 1.0035, type: 'sine', dur: dur * 0.9, gain: gain * 0.55, attack: 0.012, wet: 0.5 });
        });
        // The clapper: a dull thud and a short metal edge.
        this.noise(0.09, 0.1, 900);
        this.noise(0.03, 0.05, 5200);
        this.tone({ freq: 98, to: 52, type: 'triangle', dur: 0.22, gain: 0.12 });
        break;
      case 'dawn':
        // An open D, neither major nor minor; the note that decides it comes last and
        // very low. It is the voice of the one who stayed dark.
        [[0, 0.07], [12, 0.06], [19, 0.05], [24, 0.035]].forEach(([semitones, gain]) =>
          this.tone({ freq: BELL_D * 2 ** (semitones / 12), type: 'sine', dur: 7, gain, attack: 1.6, wet: 0.7 })
        );
        this.tone({ freq: BELL_D * 2 ** (28 / 12), type: 'sine', dur: 4.5, gain: 0.03, attack: 1.8, delay: 2.4, wet: 0.8 });
        break;
      case 'tick':
        this.noise(0.03, 0.09, 1600);
        this.tone({ freq: 820, to: 640, type: 'triangle', dur: 0.05, gain: 0.07, wet: 0.3 });
        break;
      case 'type':
        this.noise(0.018, 0.035, 3200);
        this.tone({ freq: 1150 + Math.random() * 350, type: 'triangle', dur: 0.022, gain: 0.018 });
        break;
      case 'win':
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          this.tone({ freq, type: 'triangle', dur: 0.9, gain: 0.08, delay: index * 0.13, wet: 0.5 });
        });
        break;
    }
  }
}

export const audio = new AudioEngine();
