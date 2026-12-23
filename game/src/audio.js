// Synthesized WebAudio: engine hum, item chimes, boost whoosh, crowd.
// Everything is generated; the game ships no audio files and makes no
// network requests. Audio only starts after a user gesture.

export class KartAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startEngine();
  }

  startEngine() {
    const ctx = this.ctx;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 62;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  setEngine(speedRatio, racing) {
    if (!this.ctx || !this.engineOsc) return;
    const t = this.ctx.currentTime;
    const freq = 58 + Math.abs(speedRatio) * 168;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
    const gain = this.muted || !racing ? 0 : 0.028 + Math.abs(speedRatio) * 0.05;
    this.engineGain.gain.setTargetAtTime(gain, t, 0.09);
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  countBeep(final) {
    this.tone(final ? 880 : 440, final ? 0.42 : 0.16, 'square', 0.12);
  }

  pickup() {
    this.tone(740, 0.1, 'triangle', 0.18);
    this.tone(1108, 0.14, 'triangle', 0.18, null, 0.07);
    this.tone(1479, 0.2, 'triangle', 0.16, null, 0.14);
  }

  boost() {
    this.tone(220, 0.5, 'sawtooth', 0.1, 940);
    this.tone(440, 0.5, 'triangle', 0.12, 1560);
  }

  shield() { this.tone(520, 0.3, 'sine', 0.16, 780); }

  slip() { this.tone(900, 0.34, 'sine', 0.15, 240); }

  bump() { this.tone(120, 0.12, 'square', 0.14, 70); }

  lap() {
    this.tone(659, 0.14, 'triangle', 0.17);
    this.tone(988, 0.22, 'triangle', 0.17, null, 0.11);
  }

  fanfare() {
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, i) => this.tone(n, 0.3, 'triangle', 0.18, null, i * 0.14));
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
