// Procedural Web Audio Synthesizer for AETHER // Orbital Pulse
// Zero external audio files — unlocks cleanly on first user interaction.

class AetherAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.droneOsc = null;
    this.droneGain = null;
    this.muted = false;
    this.unlocked = false;
    // F# Minor Pentatonic + upper octaves (dreamy luminous sci-fi feel)
    this.scale = [
      185.0, 220.0, 246.94, 277.18, 329.63,
      369.99, 440.0, 493.88, 554.37, 659.25,
      739.99, 880.0, 987.77, 1108.73, 1318.51
    ];
    try {
      this.muted = localStorage.getItem("aether_muted") === "1";
    } catch (_) {
      this.muted = false;
    }
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;

      // Soft limiter/compressor to prevent clipping on chain detonations
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.ratio.value = 6;
      this.master.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this._startAmbientDrone();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  setMuted(muted) {
    this.muted = muted;
    try {
      localStorage.setItem("aether_muted", muted ? "1" : "0");
    } catch (_) {}
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _startAmbientDrone() {
    if (!this.ctx || this.droneOsc) return;
    const now = this.ctx.currentTime;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 210;

    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.0, now);

    const osc1 = this.ctx.createOscillator();
    osc1.type = "sawtooth";
    osc1.frequency.value = 46.25; // F#1

    const osc2 = this.ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = 92.5; // F#2

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.22;
    lfoGain.gain.value = 75;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.master);

    osc1.start();
    osc2.start();
    lfo.start();
    this.droneOsc = osc1;
  }

  setDroneIntensity(level) {
    if (!this.droneGain || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, level));
    this.droneGain.gain.setTargetAtTime(0.04 + clamped * 0.08, this.ctx.currentTime, 0.25);
  }

  playTone(freq, type = "sine", duration = 0.2, volume = 0.2, slideTo = null) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playNoiseBurst(duration = 0.16, filterFreq = 900, volume = 0.16) {
    if (this.muted || !this.ctx || this.ctx.state !== "running") return;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  playCharge() {
    this.playTone(130, "sine", 0.22, 0.08, 220);
  }

  playDash() {
    this.playTone(420, "triangle", 0.22, 0.24, 90);
    this.playTone(185, "sine", 0.18, 0.22, 62);
    this.playNoiseBurst(0.18, 1800, 0.14);
  }

  playKill(combo = 1) {
    const idx = Math.min(this.scale.length - 1, Math.max(0, combo - 1));
    const f = this.scale[idx];
    this.playTone(f, "triangle", 0.26, 0.22, f * 1.02);
    this.playTone(f * 2, "sine", 0.16, 0.08);
    this.playNoiseBurst(0.08, 2400, 0.08);
  }

  playPickup(combo = 1) {
    const idx = Math.min(this.scale.length - 1, Math.max(0, (combo + 3) % this.scale.length));
    const f = this.scale[idx];
    this.playTone(f, "sine", 0.24, 0.14, f * 1.25);
  }

  playGraze() {
    this.playTone(880, "sine", 0.09, 0.08, 1320);
  }

  playSingularityBoom() {
    this.playTone(140, "sawtooth", 0.55, 0.28, 32);
    this.playTone(75, "sine", 0.65, 0.34, 24);
    this.playNoiseBurst(0.45, 520, 0.24);
    // Shimmer chord
    [369.99, 554.37, 739.99].forEach((f, i) => {
      setTimeout(() => this.playTone(f, "sine", 0.45, 0.07), i * 35);
    });
  }

  playBossHit() {
    this.playTone(220, "sawtooth", 0.14, 0.18, 110);
    this.playNoiseBurst(0.1, 900, 0.12);
  }

  playBossShatter() {
    this.playSingularityBoom();
    const chord = [369.99, 440.0, 554.37, 739.99, 880.0, 1108.73];
    chord.forEach((f, i) => {
      setTimeout(() => this.playTone(f, "triangle", 0.65, 0.12), i * 55);
    });
  }

  playPlayerHit() {
    this.playTone(165, "sawtooth", 0.35, 0.28, 42);
    this.playNoiseBurst(0.32, 360, 0.25);
  }

  playWaveUp() {
    const notes = [369.99, 493.88, 659.25];
    notes.forEach((f, i) => {
      setTimeout(() => this.playTone(f, "sine", 0.35, 0.11), i * 70);
    });
  }

  playZenChime(index) {
    const f = this.scale[index % this.scale.length];
    this.playTone(f, "sine", 0.55, 0.16);
    this.playTone(f * 1.5, "triangle", 0.38, 0.06);
  }

  playPowerup(kind = "shield") {
    if (kind === "overdrive") {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        setTimeout(() => this.playTone(f, "triangle", 0.28, 0.15), i * 45);
      });
    } else if (kind === "nova") {
      this.playTone(220, "sawtooth", 0.42, 0.22, 48);
      this.playTone(659.25, "sine", 0.4, 0.14, 1318.5);
    } else {
      this.playTone(369.99, "sine", 0.24, 0.15, 554.37);
      setTimeout(() => this.playTone(739.99, "sine", 0.3, 0.12), 70);
    }
  }
}

window.AetherAudio = AetherAudio;
