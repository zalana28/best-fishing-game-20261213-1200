// Every sound in Lantern Pier is synthesised with WebAudio at play time:
// no audio files, nothing to download. The context only starts after the
// player's first click or key press, as browsers require.

export class PierAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  wake() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startWaves();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.15, from = 1200, to = 300, delay = 0 } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.master);
    src.start(t0);
  }

  startWaves() {
    if (!this.ctx || this.ambientStarted) return;
    this.ambientStarted = true;
    const len = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.97 + white * 0.03;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const amp = this.ctx.createGain();
    amp.gain.value = 0.05;
    const swell = this.ctx.createOscillator();
    swell.frequency.value = 0.09;
    const swellGain = this.ctx.createGain();
    swellGain.gain.value = 0.022;
    swell.connect(swellGain).connect(amp.gain);
    src.connect(filter).connect(amp).connect(this.master);
    src.start();
    swell.start();
  }

  cast() { this.noise(0.35, { gain: 0.10, from: 2400, to: 500 }); }
  plop() {
    this.tone(420, 0.16, { type: 'sine', gain: 0.22, slideTo: 90 });
    this.noise(0.12, { gain: 0.08, from: 900, to: 300 });
  }
  nibble() { this.tone(880, 0.07, { type: 'triangle', gain: 0.07 }); }
  bite() {
    this.tone(1175, 0.12, { type: 'triangle', gain: 0.20 });
    this.tone(1568, 0.18, { type: 'triangle', gain: 0.18, delay: 0.09 });
    this.noise(0.2, { gain: 0.12, from: 700, to: 200 });
  }
  hookSet(perfect) {
    this.tone(perfect ? 1047 : 784, 0.14, { type: 'square', gain: 0.06 });
    this.noise(0.15, { gain: 0.14, from: 600, to: 180 });
  }
  reelClick() { this.noise(0.03, { gain: 0.05, from: 3200, to: 2400 }); }
  splash(big = false) { this.noise(big ? 0.5 : 0.25, { gain: big ? 0.22 : 0.12, from: 800, to: 160 }); }
  snap() {
    this.tone(1900, 0.09, { type: 'sawtooth', gain: 0.10, slideTo: 300 });
    this.noise(0.18, { gain: 0.16, from: 2600, to: 400 });
  }
  escape() { this.tone(520, 0.35, { type: 'triangle', gain: 0.12, slideTo: 210 }); }
  coin() {
    this.tone(1319, 0.09, { type: 'square', gain: 0.05 });
    this.tone(1760, 0.22, { type: 'square', gain: 0.05, delay: 0.07 });
  }
  buy() {
    this.coin();
    this.tone(1047, 0.2, { type: 'triangle', gain: 0.12, delay: 0.12 });
  }
  denied() { this.tone(196, 0.2, { type: 'square', gain: 0.06 }); }
  fanfare(rarity) {
    const base = rarity === 'legendary' ? 659 : rarity === 'epic' ? 587 : 523;
    const notes = [1, 1.25, 1.5, 2];
    notes.forEach((mult, i) => {
      this.tone(base * mult, 0.32, { type: 'triangle', gain: 0.16, delay: i * 0.11 });
    });
    if (rarity === 'legendary' || rarity === 'epic') {
      this.tone(base * 2.5, 0.5, { type: 'sine', gain: 0.14, delay: 0.46 });
    }
  }
  bird() {
    const f = 2200 + Math.random() * 900;
    this.tone(f, 0.09, { type: 'sine', gain: 0.035, slideTo: f * 1.3 });
    this.tone(f * 1.15, 0.08, { type: 'sine', gain: 0.03, delay: 0.13, slideTo: f * 0.9 });
  }
  bell() {
    this.tone(659, 1.1, { type: 'sine', gain: 0.14 });
    this.tone(1319, 0.7, { type: 'sine', gain: 0.05 });
  }
}
