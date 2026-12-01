// Tiny WebAudio synth — one job: every sound the game makes, with no audio files.
// All sounds are oscillators and filtered noise, built at run time. If the browser
// has no audio yet (or the page runs headless for a screenshot), every call is a no-op.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastShootAt = 0;
    this.lastExplosionAt = 0;
  }

  // Call from a user gesture; safe to call any time, does nothing twice.
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, cutoff) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
  }

  shoot() {
    const now = performance.now();
    if (now - this.lastShootAt < 60) return;
    this.lastShootAt = now;
    this.tone(920, 0.07, 'square', 0.045, 240);
  }

  collect(combo) {
    const base = 520 + Math.min(combo, 8) * 55;
    this.tone(base, 0.09, 'sine', 0.12, base * 1.6);
  }

  explosion(big) {
    const now = performance.now();
    if (now - this.lastExplosionAt < 50) return;
    this.lastExplosionAt = now;
    this.noise(big ? 0.45 : 0.22, big ? 0.3 : 0.18, big ? 900 : 1600);
    this.tone(big ? 160 : 220, 0.25, 'sawtooth', 0.1, 40);
  }

  hit() {
    this.noise(0.35, 0.32, 700);
    this.tone(300, 0.3, 'sawtooth', 0.16, 50);
  }

  wave() {
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.12, 'triangle', 0.12), i * 90);
    });
  }

  powerup() {
    this.tone(660, 0.1, 'sine', 0.12, 990);
    setTimeout(() => this.tone(990, 0.14, 'sine', 0.12, 1320), 90);
  }

  dash() {
    this.noise(0.12, 0.1, 2400);
  }

  gameOver() {
    [392, 311, 233].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.28, 'triangle', 0.14), i * 170);
    });
  }
}

export const sounds = new SoundBank();
