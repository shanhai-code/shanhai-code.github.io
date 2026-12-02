export class SoundscapeEngine {
  constructor(initialRealm) {
    this.realm = initialRealm;
    this.enabled = false;
    this.ctx = null;
    this.master = null;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.chimeTimer = null;
  }

  toggle() {
    if (!this.enabled) {
      this._start();
    } else {
      this._stop();
    }
    return this.enabled;
  }

  _start() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.0001;

      // 柔和反馈延迟混响
      const delay = this.ctx.createDelay();
      delay.delayTime.value = 0.36;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.35;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.42;

      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.master);
      this.delayNode = delay;

      this.master.connect(this.ctx.destination);
      this._setupDrone();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.32, now, 0.45);
    this.enabled = true;

    this._scheduleChimes();
  }

  _stop() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, 0.25);
    this.enabled = false;
    if (this.chimeTimer) {
      clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  _setupDrone() {
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.14;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc2.type = 'triangle';
    this.droneOsc1.frequency.value = this.realm.droneFreq;
    this.droneOsc2.frequency.value = this.realm.droneFreq * 1.5;

    this.droneOsc1.connect(filter);
    this.droneOsc2.connect(filter);
    filter.connect(droneGain);
    droneGain.connect(this.master);

    this.droneOsc1.start();
    this.droneOsc2.start();
  }

  _scheduleChimes() {
    if (this.chimeTimer) clearInterval(this.chimeTimer);
    this.chimeTimer = setInterval(() => {
      if (!this.enabled) return;
      const freqs = this.realm.scaleFreqs;
      const f = freqs[Math.floor(Math.random() * freqs.length)];
      this._playTone(f, 0.07, 1.9, 'sine');
    }, 2400);
  }

  setRealm(realm) {
    this.realm = realm;
    if (!this.ctx || !this.droneOsc1) return;
    const now = this.ctx.currentTime;
    this.droneOsc1.frequency.setTargetAtTime(realm.droneFreq, now, 0.6);
    this.droneOsc2.frequency.setTargetAtTime(realm.droneFreq * 1.5, now, 0.6);
    if (this.enabled) {
      this._playTone(realm.scaleFreqs[0], 0.12, 2.4, 'sine');
    }
  }

  playPluck(normX, normY) {
    if (!this.enabled || !this.ctx) return;
    const freqs = this.realm.scaleFreqs;
    const idx = Math.min(freqs.length - 1, Math.max(0, Math.floor(normX * freqs.length)));
    const octave = normY < 0.35 ? 2 : 1;
    this._playTone(freqs[idx] * octave, 0.13, 1.4, 'triangle');
  }

  releaseBurst() {
    if (!this.enabled || !this.ctx) return;
    const freqs = this.realm.scaleFreqs;
    [0, 2, 4].forEach((idx, n) => {
      setTimeout(() => {
        if (this.enabled) this._playTone(freqs[idx], 0.12, 2.2, 'sine');
      }, n * 75);
    });
  }

  _playTone(freq, peakGain, duration, type = 'sine') {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master);
    if (this.delayNode) gain.connect(this.delayNode);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }
}
