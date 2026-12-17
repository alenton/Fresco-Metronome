const LOCK_CHIME_NOTES_HZ = [587.33, 739.99, 880.0, 1174.66]; // D5, F#5, A5, D6

function createNoiseBuffer(audioCtx, durationSec = 1.5) {
  const sampleRate = audioCtx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = audioCtx.createBuffer(1, length, sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    channel[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

/**
 * Procedural Web Audio API synthesizer for G1679: Fresco Metronome.
 * Generates hardwood metronome clicks, stone-on-brass slide friction, harmonic lock chimes,
 * electrostatic proximity crackles, and shattering failure effects with zero external audio files.
 */
export class Soundscape {
  /**
   * @param {Object} [options]
   * @param {boolean} [options.muted]
   * @param {number} [options.masterVolume]
   * @param {typeof AudioContext | null} [options.AudioContextClass]
   */
  constructor({ muted = false, masterVolume = 0.72, AudioContextClass = null } = {}) {
    this.muted = Boolean(muted);
    this.masterVolume = Math.min(1, Math.max(0, masterVolume));
    this._AudioContextClass = AudioContextClass;

    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this._noiseBuffer = null;

    this._slideVoice = null;
    this._slideActivity = 0;
    this._slidePlaster = 0;
    this._crackleCooldown = 0;

    this.stats = {
      ticks: 0,
      lockChimes: 0,
      freqHints: 0,
      crackles: 0,
      shatters: 0,
      clears: 0,
    };
  }

  /**
   * Unlocks / lazily initializes the Web Audio context from a user gesture.
   * @returns {boolean} True if an AudioContext is ready.
   */
  unlock() {
    if (!this._ensureContext()) {
      return false;
    }
    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      try {
        const res = this.ctx.resume();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore resume errors in restricted contexts.
      }
    }
    return true;
  }

  /**
   * Mutes or unmutes all procedural audio.
   * @param {boolean} nextMuted
   * @returns {boolean}
   */
  setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (this.muted) {
      this.silenceContinuous();
    }
    if (this.masterGain && this.ctx) {
      const target = this.muted ? 0 : this.masterVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  /**
   * Toggles mute state and returns the new muted boolean.
   * @returns {boolean}
   */
  toggleMute() {
    return this.setMuted(!this.muted);
  }

  /**
   * Immediately fades out continuous friction and crackle timers (e.g. on pause).
   */
  silenceContinuous() {
    this._slideActivity = 0;
    this._crackleCooldown = 0;
    if (this._slideVoice && this.ctx) {
      this._slideVoice.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
  }

  /**
   * Updates continuous slide friction decay and proximity crackle intervals.
   * @param {number} dt
   * @param {number} [warningSeverity] Max warning severity in [0, 1] across adjacent same-charge nodes.
   */
  update(dt, warningSeverity = 0) {
    if (dt <= 0) {
      return;
    }

    // Smoothly decay slide friction after movement stops.
    this._slideActivity = Math.max(0, this._slideActivity - dt * 11);
    if (this._slideVoice && this.ctx && !this.muted) {
      const now = this.ctx.currentTime;
      const dryBoost = 0.045 + this._slidePlaster * 0.085;
      const targetGain = this._slideActivity * dryBoost;
      const stoneFreq = 680 + this._slidePlaster * 1100;

      this._slideVoice.gain.gain.setTargetAtTime(targetGain, now, 0.025);
      this._slideVoice.stoneFilter.frequency.setTargetAtTime(stoneFreq, now, 0.03);
    }

    // Electrostatic crackle warnings when same-charge nodes are adjacent.
    if (warningSeverity > 0.05) {
      this._crackleCooldown -= dt;
      if (this._crackleCooldown <= 0) {
        this.playProximityCrackle(warningSeverity);
        this._crackleCooldown = Math.max(0.065, 0.28 - warningSeverity * 0.2);
      }
    } else {
      this._crackleCooldown = 0;
    }
  }

  /**
   * Records slide movement so the stone-on-brass friction layer responds smoothly.
   * @param {number} distancePx
   * @param {number} [plasterSaturation]
   */
  notifySlideMotion(distancePx, plasterSaturation = 0) {
    if (distancePx <= 0.15) {
      return;
    }
    this._slidePlaster = Math.min(1, Math.max(0, plasterSaturation));
    this._slideActivity = Math.min(1, Math.max(this._slideActivity, Math.min(1, distancePx / 12)));

    if (!this.muted && this._ensureContext()) {
      this._ensureSlideVoice();
    }
  }

  /**
   * Synthesizes a hardwood Renaissance metronome tick with bar-accent emphasis.
   * @param {boolean} [isAccent]
   * @param {number} [bpm]
   */
  playMetronomeTick(isAccent = false, bpm = 80) {
    this.stats.ticks += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    const baseFreq = isAccent ? 1140 : 860;
    const endFreq = isAccent ? 410 : 310;
    const peak = isAccent ? 0.42 : 0.3;

    // 1. Resonant wooden body knock.
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.032);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 1.1, now);
    filter.Q.setValueAtTime(3.6, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);

    // 2. Crisp mechanical woodblock click transient.
    this._triggerNoiseBurst({
      startTime: now,
      duration: 0.016,
      filterType: 'bandpass',
      frequency: isAccent ? 2800 : 2200 + Math.min(400, Math.max(0, bpm - 80) * 4),
      q: 2.5,
      gainPeak: isAccent ? 0.24 : 0.16,
    });
  }

  /**
   * Synthesizes a subtle warm brass resonance ping when a platform hits BPM match.
   */
  playFreqMatchChime() {
    this.stats.freqHints += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    this._playBellPartial(now, 440, 0.09, 0.24, 'sine');
    this._playBellPartial(now + 0.02, 659.25, 0.05, 0.22, 'sine');
  }

  /**
   * Synthesizes a luminous harmonic chime chord when a platform locks cadence sync.
   * @param {number} [lockedCount]
   * @param {number} [totalCount]
   */
  playPlatformLockChime(lockedCount = 1, totalCount = 1) {
    this.stats.lockChimes += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    const idx = Math.max(0, Math.min(LOCK_CHIME_NOTES_HZ.length - 1, lockedCount - 1));
    const rootHz = LOCK_CHIME_NOTES_HZ[idx];

    this._playBellPartial(now, rootHz, 0.2, 0.62, 'sine');
    this._playBellPartial(now, rootHz * 1.5, 0.11, 0.54, 'triangle');
    this._playBellPartial(now + 0.02, rootHz * 2, 0.07, 0.48, 'sine');

    if (lockedCount >= totalCount && totalCount > 0) {
      this._playBellPartial(now + 0.08, rootHz * 2.5, 0.08, 0.72, 'sine');
    }
  }

  /**
   * Synthesizes an electrostatic proximity spark crackle for adjacent identical charges.
   * @param {number} [severity]
   */
  playProximityCrackle(severity = 0.5) {
    this.stats.crackles += 1;
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    const s = Math.min(1, Math.max(0.15, severity));
    const freq = 2600 + Math.random() * 2400;

    this._triggerNoiseBurst({
      startTime: now,
      duration: 0.024,
      filterType: 'bandpass',
      frequency: freq,
      q: 4.5,
      gainPeak: 0.09 + s * 0.14,
    });

    const zap = this.ctx.createOscillator();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(220 + s * 140, now);
    zap.frequency.exponentialRampToValueAtTime(95, now + 0.025);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.03 + s * 0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    zap.connect(g);
    g.connect(this.masterGain);
    zap.start(now);
    zap.stop(now + 0.03);
  }

  /**
   * Synthesizes a shattering fail effect for short-circuits or hardened plaster overwhelm.
   * @param {'shortCircuit' | 'plasterOverwhelm'} [kind]
   */
  playShatterFail(kind = 'shortCircuit') {
    this.stats.shatters += 1;
    this.silenceContinuous();
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;

    if (kind === 'shortCircuit') {
      // High-energy arc snap.
      const arc = this.ctx.createOscillator();
      arc.type = 'sawtooth';
      arc.frequency.setValueAtTime(1650, now);
      arc.frequency.exponentialRampToValueAtTime(125, now + 0.22);

      const arcGain = this.ctx.createGain();
      arcGain.gain.setValueAtTime(0.28, now);
      arcGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
      arc.connect(arcGain);
      arcGain.connect(this.masterGain);
      arc.start(now);
      arc.stop(now + 0.25);

      // Ceramic/fresco glass shards.
      const shardFreqs = [2180, 1740, 2640, 1420];
      shardFreqs.forEach((freq, idx) => {
        this._playBellPartial(now + idx * 0.035, freq, 0.09, 0.28, 'triangle');
      });
    }

    // Low masonry collapse thud & crumbling stone noise tail.
    const thud = this.ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(125, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.34);

    const thudGain = this.ctx.createGain();
    thudGain.gain.setValueAtTime(0.42, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.38);

    this._triggerNoiseBurst({
      startTime: now,
      duration: 0.44,
      filterType: 'bandpass',
      frequency: kind === 'shortCircuit' ? 1400 : 720,
      q: 1.1,
      gainPeak: 0.34,
    });
  }

  /**
   * Synthesizes a triumphant harmonic arpeggio when clearing a fresco level.
   */
  playLevelClear() {
    this.stats.clears += 1;
    this.silenceContinuous();
    if (this.muted || !this._ensureContext()) {
      return;
    }

    const now = this.ctx.currentTime;
    LOCK_CHIME_NOTES_HZ.forEach((freq, idx) => {
      this._playBellPartial(now + idx * 0.08, freq, 0.18, 0.72, 'sine');
      this._playBellPartial(now + idx * 0.08, freq * 1.5, 0.07, 0.52, 'triangle');
    });
  }

  /**
   * Tears down continuous audio nodes and closes AudioContext cleanly.
   */
  destroy() {
    this.silenceContinuous();
    if (this._slideVoice) {
      try {
        this._slideVoice.source.stop();
      } catch {
        // Ignore already-stopped source.
      }
      this._slideVoice = null;
    }
    if (this.ctx && typeof this.ctx.close === 'function') {
      try {
        const res = this.ctx.close();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch {
        // Ignore close errors.
      }
      this.ctx = null;
    }
  }

  _ensureContext() {
    if (this.ctx) {
      return true;
    }

    const AudioCtx =
      this._AudioContextClass ||
      (typeof window !== 'undefined' &&
        (window.AudioContext || window.webkitAudioContext));
    if (!AudioCtx) {
      return false;
    }

    try {
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = this.muted ? 0 : this.masterVolume;

      if (typeof ctx.createDynamicsCompressor === 'function') {
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.ratio.value = 6;
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);
        this.compressor = compressor;
      } else {
        masterGain.connect(ctx.destination);
      }

      this.ctx = ctx;
      this.masterGain = masterGain;
      this._noiseBuffer = createNoiseBuffer(ctx, 1.5);
      return true;
    } catch {
      return false;
    }
  }

  _ensureSlideVoice() {
    if (this._slideVoice || !this.ctx || !this._noiseBuffer) {
      return;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = this._noiseBuffer;
    source.loop = true;

    const stoneFilter = this.ctx.createBiquadFilter();
    stoneFilter.type = 'bandpass';
    stoneFilter.frequency.value = 720;
    stoneFilter.Q.value = 1.6;

    const brassFilter = this.ctx.createBiquadFilter();
    brassFilter.type = 'bandpass';
    brassFilter.frequency.value = 2150;
    brassFilter.Q.value = 4.2;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    source.connect(stoneFilter);
    source.connect(brassFilter);
    stoneFilter.connect(gain);
    brassFilter.connect(gain);
    gain.connect(this.masterGain);

    source.start();
    this._slideVoice = { source, stoneFilter, brassFilter, gain };
  }

  _playBellPartial(startTime, freq, peakGain, duration, type = 'sine') {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _triggerNoiseBurst({ startTime, duration, filterType, frequency, q, gainPeak }) {
    if (!this._noiseBuffer) {
      return;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(startTime, Math.random() * 0.4, duration + 0.02);
  }
}
