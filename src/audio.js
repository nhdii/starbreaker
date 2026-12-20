/* Procedural Web Audio API sound synthesizer for Starbreaker */
(function () {
  window.Starbreaker = window.Starbreaker || {};

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.noiseBuffer = null;
      try {
        const saved = localStorage.getItem('starbreaker_muted');
        if (saved === '1') this.muted = true;
      } catch (_) {}
    }

    ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.buildNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    buildNoiseBuffer() {
      if (!this.ctx) return;
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 0.6;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }

    toggleMute() {
      this.muted = !this.muted;
      try {
        localStorage.setItem('starbreaker_muted', this.muted ? '1' : '0');
      } catch (_) {}
      if (!this.muted) this.playPickup();
      return this.muted;
    }

    tone(type, freqStart, freqEnd, duration, gainPeak, delay = 0) {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    noise(duration, filterFreqStart, filterFreqEnd, gainPeak, filterType = 'lowpass', delay = 0) {
      const ctx = this.ensure();
      if (!ctx || !this.noiseBuffer) return;
      const t = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreqStart, t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, filterFreqEnd), t + duration);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t);
      src.stop(t + duration + 0.02);
    }

    playShoot(weapon) {
      const pitchJitter = 0.94 + Math.random() * 0.12;
      if (weapon === 'plasma') {
        this.tone('sawtooth', 420 * pitchJitter, 110, 0.11, 0.06);
        this.tone('triangle', 840 * pitchJitter, 240, 0.08, 0.04);
      } else if (weapon === 'spread') {
        this.tone('triangle', 640 * pitchJitter, 180, 0.08, 0.045);
        this.noise(0.05, 2200, 600, 0.03, 'bandpass');
      } else if (weapon === 'twin') {
        this.tone('square', 780 * pitchJitter, 280, 0.06, 0.032);
      } else {
        this.tone('triangle', 740 * pitchJitter, 220, 0.07, 0.045);
      }
    }

    playHit(crit = false) {
      if (crit) {
        this.tone('sine', 1200, 480, 0.06, 0.055);
      } else {
        this.tone('sine', 480, 210, 0.035, 0.025);
      }
    }

    playExplosion(size = 'sm') {
      if (size === 'boss') {
        this.noise(0.55, 900, 70, 0.22, 'lowpass');
        this.tone('sawtooth', 140, 32, 0.55, 0.16);
        this.tone('sine', 95, 28, 0.5, 0.18, 0.06);
        this.noise(0.42, 1600, 120, 0.14, 'bandpass', 0.12);
      } else if (size === 'lg') {
        this.noise(0.3, 1200, 110, 0.13, 'lowpass');
        this.tone('sawtooth', 190, 42, 0.24, 0.09);
      } else {
        this.noise(0.14, 1500, 200, 0.075, 'lowpass');
        this.tone('triangle', 260, 70, 0.1, 0.05);
      }
    }

    playPlayerHit(shielded) {
      if (shielded) {
        this.tone('sine', 900, 320, 0.12, 0.09);
        this.tone('triangle', 1350, 540, 0.08, 0.05);
      } else {
        this.noise(0.18, 900, 150, 0.14, 'lowpass');
        this.tone('sawtooth', 180, 55, 0.2, 0.12);
      }
    }

    playDash() {
      this.noise(0.16, 400, 2600, 0.07, 'bandpass');
      this.tone('sine', 240, 620, 0.11, 0.05);
    }

    playEmp() {
      this.tone('sine', 160, 920, 0.18, 0.11);
      this.tone('sawtooth', 420, 48, 0.48, 0.12, 0.05);
      this.noise(0.42, 2400, 120, 0.14, 'lowpass', 0.04);
    }

    playPickup() {
      this.tone('sine', 660, 880, 0.09, 0.07);
      this.tone('sine', 880, 1320, 0.13, 0.06, 0.07);
    }

    playWarning() {
      this.tone('sawtooth', 440, 440, 0.18, 0.07, 0);
      this.tone('sawtooth', 587, 587, 0.18, 0.07, 0.22);
      this.tone('sawtooth', 440, 440, 0.26, 0.08, 0.44);
    }

    playLevelClear() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        this.tone('triangle', f, f * 1.01, 0.22, 0.08, idx * 0.09);
      });
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      notes.forEach((f, idx) => {
        this.tone('triangle', f, f, idx === notes.length - 1 ? 0.5 : 0.16, 0.09, idx * 0.1);
      });
    }

    playSelect() {
      this.tone('sine', 520, 740, 0.07, 0.05);
    }
  }

  window.Starbreaker.SoundEngine = SoundEngine;
})();
