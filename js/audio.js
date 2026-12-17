// js/audio.js
// Motor de audio procedural con Web Audio API (sin archivos externos).

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = false;
    this.sfxVolume = 0.5;
    this.musicVolume = 0.25;
    this.musicInterval = null;
    this.musicIntensity = 1; // 1 a 5 según la ronda
    this.stepIndex = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setSfxEnabled(val) {
    this.sfxEnabled = val;
  }

  setMusicEnabled(val) {
    this.musicEnabled = val;
    if (val) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  setMusicIntensity(level) {
    this.musicIntensity = Math.max(1, Math.min(5, level));
    if (this.musicEnabled) {
      this.stopMusic();
      this.startMusic();
    }
  }

  playTone(freq, duration, type = 'sine', vol = 0.3, delay = 0) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(vol * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playClick() {
    this.playTone(600, 0.05, 'triangle', 0.2);
  }

  playCorrect() {
    this.playTone(523.25, 0.12, 'triangle', 0.4, 0);    // C5
    this.playTone(659.25, 0.12, 'triangle', 0.4, 0.08); // E5
    this.playTone(783.99, 0.25, 'triangle', 0.45, 0.16); // G5
  }

  playWrong() {
    this.playTone(220, 0.18, 'sawtooth', 0.3, 0);
    this.playTone(185, 0.3, 'sawtooth', 0.35, 0.15);
  }

  playEliminate() {
    this.playTone(300, 0.15, 'sawtooth', 0.3, 0);
    this.playTone(200, 0.2, 'sawtooth', 0.3, 0.12);
    this.playTone(120, 0.35, 'sawtooth', 0.35, 0.25);
  }

  playTick(urgent = false) {
    this.playTone(urgent ? 950 : 750, 0.04, 'sine', urgent ? 0.25 : 0.12);
  }

  playWedge() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.playTone(n, 0.2, 'triangle', 0.45, i * 0.09));
  }

  playRoundFanfare() {
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => this.playTone(n, 0.18, 'square', 0.22, i * 0.1));
  }

  playVictory() {
    const melody = [
      { f: 523.25, d: 0.15, t: 0 },
      { f: 523.25, d: 0.15, t: 0.16 },
      { f: 523.25, d: 0.15, t: 0.32 },
      { f: 659.25, d: 0.45, t: 0.48 },
      { f: 587.33, d: 0.15, t: 0.96 },
      { f: 659.25, d: 0.15, t: 1.12 },
      { f: 783.99, d: 0.6, t: 1.28 },
    ];
    melody.forEach((m) => this.playTone(m.f, m.d, 'triangle', 0.45, m.t));
  }

  /**
   * Reproduce un fragmento de melodía de ~3 segundos para "Adivina la canción".
   * notes: array de { f: frecuenciaHz, d: duracionSeg, t: inicioSeg }
   */
  playMelodySnippet(notes = []) {
    this.init();
    if (!this.ctx) return;
    notes.forEach((n) => {
      if (n.f > 0) {
        this.playTone(n.f, n.d, 'triangle', 0.5, n.t);
      }
    });
  }

  startMusic() {
    if (!this.musicEnabled) return;
    this.init();
    if (!this.ctx) return;
    this.stopMusic();

    const tempoMs = Math.max(160, 340 - this.musicIntensity * 35);
    const bassline = [130.81, 130.81, 164.81, 196.0, 146.83, 146.83, 174.61, 196.0];

    this.musicInterval = setInterval(() => {
      if (!this.musicEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const freq = bassline[this.stepIndex % bassline.length] * (this.musicIntensity >= 4 ? 1.5 : 1);
      osc.type = this.musicIntensity >= 4 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.08 * this.musicVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);

      this.stepIndex++;
    }, tempoMs);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const audio = new AudioEngine();
