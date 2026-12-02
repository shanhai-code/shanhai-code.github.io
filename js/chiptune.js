export const CHIPTUNE_TRACKS = [
  {
    name: '01 沧海千禧夜 (8-bit)',
    bpm: 128,
    // D 五声音阶：D4=293.66, E4=329.63, G4=392, A4=440, B4=493.88, D5=587.33, E5=659.25
    lead: [587.33, 0, 493.88, 440, 392, 440, 493.88, 0, 587.33, 659.25, 587.33, 493.88, 440, 0, 392, 0],
    bass: [146.83, 0, 146.83, 0, 196.0, 0, 196.0, 0, 220.0, 0, 220.0, 0, 146.83, 0, 146.83, 0],
  },
  {
    name: '02 塞上古风曲 (Chiptune)',
    bpm: 138,
    lead: [440, 523.25, 587.33, 0, 659.25, 587.33, 523.25, 440, 392, 440, 523.25, 0, 440, 392, 329.63, 0],
    bass: [110, 110, 0, 110, 146.83, 146.83, 0, 146.83, 130.81, 0, 164.81, 0, 110, 0, 110, 0],
  },
  {
    name: '03 网吧霓虹雨 (Lo-Fi)',
    bpm: 104,
    lead: [392, 440, 493.88, 587.33, 0, 493.88, 440, 392, 329.63, 392, 440, 0, 493.88, 440, 392, 0],
    bass: [98, 0, 146.83, 0, 123.47, 0, 146.83, 0, 110, 0, 164.81, 0, 98, 0, 146.83, 0],
  },
];

export class ChiptuneEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.playing = false;
    this.trackIndex = 0;
    this.step = 0;
    this.timer = null;
    this.spectrum = new Array(16).fill(0.12);
    this.listeners = new Set();
  }

  onChange(fn) {
    this.listeners.add(fn);
  }

  _emit() {
    for (const fn of this.listeners) fn();
  }

  _ensureCtx() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.22;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.22, this.ctx.currentTime, 0.03);
    }
    this._emit();
    return this.muted;
  }

  playTrack(idx = this.trackIndex) {
    if (!this._ensureCtx()) return;
    this.trackIndex = ((idx % CHIPTUNE_TRACKS.length) + CHIPTUNE_TRACKS.length) % CHIPTUNE_TRACKS.length;
    this.pause();
    this.playing = true;
    const track = CHIPTUNE_TRACKS[this.trackIndex];
    const stepMs = (60 / track.bpm / 2) * 1000;

    this.timer = setInterval(() => {
      const lFreq = track.lead[this.step % track.lead.length];
      const bFreq = track.bass[this.step % track.bass.length];
      if (lFreq > 0) this._beep(lFreq, 0.14, 'square', 0.28);
      if (bFreq > 0) this._beep(bFreq, 0.16, 'triangle', 0.35);
      if (this.step % 4 === 0) this._kickOrHat(this.step % 8 === 0);

      for (let i = 0; i < 16; i++) {
        const hit = lFreq > 0 ? 0.45 + Math.random() * 0.55 : 0.18 + Math.random() * 0.25;
        this.spectrum[i] = Math.max(this.spectrum[i] * 0.65, hit);
      }
      this.step++;
    }, stepMs);

    this._emit();
  }

  pause() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.playing = false;
    this._emit();
  }

  playNote(freq) {
    if (!this._ensureCtx()) return;
    this._beep(freq, 0.24, 'square', 0.32);
    for (let i = 0; i < 16; i++) {
      this.spectrum[i] = 0.35 + Math.random() * 0.65;
    }
  }

  playSfx(type) {
    if (this.muted || !this._ensureCtx()) return;
    if (type === 'click') {
      this._beep(760, 0.04, 'square', 0.18);
    } else if (type === 'eat') {
      this._beep(587.33, 0.06, 'square', 0.24);
      setTimeout(() => this._beep(880, 0.09, 'square', 0.24), 55);
    } else if (type === 'oracle') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this._beep(f, 0.12, 'square', 0.22), idx * 70);
      });
    } else if (type === 'gameover') {
      [392, 349.23, 311.13, 261.63].forEach((f, idx) => {
        setTimeout(() => this._beep(f, 0.14, 'sawtooth', 0.22), idx * 110);
      });
    }
  }

  getSpectrum() {
    for (let i = 0; i < 16; i++) {
      this.spectrum[i] = Math.max(0.08, this.spectrum[i] * (this.playing ? 0.91 : 0.84));
    }
    return this.spectrum;
  }

  _beep(freq, dur, type = 'square', vol = 0.25) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _kickOrHat(isKick) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isKick ? 'triangle' : 'square';
    osc.frequency.setValueAtTime(isKick ? 130 : 900, now);
    osc.frequency.exponentialRampToValueAtTime(isKick ? 42 : 420, now + 0.05);
    g.gain.setValueAtTime(isKick ? 0.25 : 0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.07);
  }
}
