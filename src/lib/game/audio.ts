/**
 * Web Audio sound design — every effect is synthesised, no audio files.
 * Bamboo taps, a rising gold "ding" for perfect drops, a low wooden thud for a
 * trimmed rim, and a full steamer avalanche when the tower goes.
 */

type Ctx = AudioContext;

export class SoundEngine {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  muted = false;

  constructor(muted = false) {
    this.muted = muted;
  }

  /** Create or resume the context. Must be called from a user gesture. */
  unlock(): void {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
        this.noise = this.makeNoise(this.ctx);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
    }
  }

  private makeNoise(ctx: Ctx): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private tone(
    freq: number,
    duration: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      delay?: number;
      glideTo?: number;
      attack?: number;
    } = {},
  ): void {
    if (!this.ctx || !this.master || this.muted) return;
    const { type = "sine", gain = 0.2, delay = 0, glideTo, attack = 0.006 } = options;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), start + duration);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + attack);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(this.master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private hit(
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    gain: number,
    delay = 0,
    q = 1,
  ): void {
    if (!this.ctx || !this.master || !this.noise || this.muted) return;
    const ctx = this.ctx;
    const start = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    filter.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter).connect(amp).connect(this.master);
    src.start(start);
    src.stop(start + duration + 0.02);
  }

  /** The steamer leaving the gantry. */
  drop(): void {
    this.hit(0.09, "bandpass", 1400, 0.16, 0, 1.4);
    this.tone(320, 0.1, { type: "triangle", gain: 0.05, glideTo: 220 });
  }

  /** Bamboo meeting bamboo. */
  land(kind: "perfect" | "good" | "miss"): void {
    this.hit(kind === "good" ? 0.16 : 0.12, "lowpass", kind === "good" ? 900 : 700, 0.24);
    this.tone(kind === "good" ? 150 : 180, 0.16, {
      type: "sine",
      gain: 0.22,
      glideTo: kind === "good" ? 90 : 110,
    });
    if (kind === "good") {
      this.hit(0.12, "bandpass", 2400, 0.1, 0.02, 2.2);
    }
  }

  /** Golden perfect — pitch climbs with the combo. */
  perfect(combo: number): void {
    const step = Math.min(combo - 1, 9);
    const base = 660 * Math.pow(2, step / 12);
    this.tone(base, 0.5, { gain: 0.18 });
    this.tone(base * 1.5, 0.38, { gain: 0.12, delay: 0.05 });
    this.tone(base * 2, 0.3, { gain: 0.06, delay: 0.1 });
    this.tone(base * 0.5, 0.24, { type: "triangle", gain: 0.08 });
  }

  stabilise(): void {
    this.tone(523, 0.3, { gain: 0.1 });
    this.tone(784, 0.34, { gain: 0.08, delay: 0.06 });
  }

  milestone(): void {
    this.tone(523, 0.22, { gain: 0.09 });
    this.tone(659, 0.22, { gain: 0.09, delay: 0.08 });
    this.tone(880, 0.3, { gain: 0.1, delay: 0.16 });
  }

  unlockDimSum(): void {
    this.tone(880, 0.2, { gain: 0.05 });
    this.tone(1174, 0.26, { gain: 0.045, delay: 0.07 });
  }

  /** The tower coming down: a rolling avalanche of baskets. */
  topple(): void {
    this.hit(0.9, "lowpass", 1200, 0.34);
    this.tone(110, 0.9, { type: "sawtooth", gain: 0.12, glideTo: 40 });
    for (let i = 0; i < 7; i += 1) {
      this.hit(0.12, "bandpass", 500 + i * 260, 0.12, 0.08 + i * 0.07, 1.2);
      this.tone(140 + i * 22, 0.1, {
        type: "triangle",
        gain: 0.08,
        delay: 0.08 + i * 0.07,
        glideTo: 70,
      });
    }
  }

  ui(): void {
    this.hit(0.05, "bandpass", 2600, 0.07, 0, 2);
    this.tone(520, 0.07, { type: "triangle", gain: 0.05 });
  }
}
