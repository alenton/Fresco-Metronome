const DEFAULT_BPM = 80;
const MIN_BPM = 30;
const MAX_BPM = 220;
const MAX_SWING_RAD = (32 * Math.PI) / 180;
const DEFAULT_RAMP_SEC = 1.25;
const SHIFT_WARNING_LEAD_SEC = 3.0;

function clampBpm(bpm) {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Number(bpm) || DEFAULT_BPM));
}

function smoothstep(t) {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

/**
 * Normalizes declarative tempoSchedule entries (one-shot { atTime, bpm } or
 * recurring { everySeconds, sequence }) into sorted timeline checkpoints or cyclic rules.
 */
function normalizeSchedule(tempoSchedule) {
  const oneShots = [];
  let cyclicRule = null;

  if (!Array.isArray(tempoSchedule)) {
    return { oneShots, cyclicRule };
  }

  for (const entry of tempoSchedule) {
    if (!entry) continue;
    if (typeof entry.everySeconds === 'number' && Array.isArray(entry.sequence) && entry.sequence.length > 0) {
      cyclicRule = {
        everySeconds: Math.max(1, entry.everySeconds),
        startAt: typeof entry.startAt === 'number' ? entry.startAt : entry.everySeconds,
        sequence: entry.sequence.map((b) => clampBpm(b)),
        rampDuration: typeof entry.rampDuration === 'number' ? entry.rampDuration : DEFAULT_RAMP_SEC,
        label: entry.label || 'Tempo Shift',
      };
    } else if (typeof entry.atTime === 'number' && typeof entry.bpm === 'number') {
      oneShots.push({
        atTime: Math.max(0, entry.atTime),
        bpm: clampBpm(entry.bpm),
        rampDuration: typeof entry.rampDuration === 'number' ? entry.rampDuration : DEFAULT_RAMP_SEC,
        label: entry.label || 'Tempo Shift',
      });
    }
  }

  oneShots.sort((a, b) => a.atTime - b.atTime);
  return { oneShots, cyclicRule };
}

/**
 * Swinging Renaissance pendulum metronome and dynamic BPM tempo controller.
 * Accumulates continuous beat phase so dynamic tempo changes never snap the pendulum angle.
 */
export class Metronome {
  /**
   * @param {Object} [options]
   * @param {number} [options.bpm]
   * @param {Array<Object>} [options.tempoSchedule]
   * @param {number} [options.anchorX]
   * @param {number} [options.anchorY]
   * @param {(event: Object) => void} [options.onBeat]
   * @param {(event: Object) => void} [options.onTempoShift]
   */
  constructor({
    bpm = DEFAULT_BPM,
    tempoSchedule = [],
    anchorX = 640,
    anchorY = 152,
    onBeat = null,
    onTempoShift = null,
  } = {}) {
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.onBeat = onBeat;
    this.onTempoShift = onTempoShift;

    this.initialBpm = clampBpm(bpm);
    this.currentBpm = this.initialBpm;
    this.targetBpm = this.initialBpm;
    this.previousBpm = this.initialBpm;

    this.elapsed = 0;
    this.beatAccumulator = 0;
    this.beatIndex = 0;
    this.beatPulse = 0;
    this.shiftFlash = 0;
    this.activeShiftLabel = '';

    this._rampElapsed = 0;
    this._rampDuration = 0;
    this._oneShots = [];
    this._nextOneShotIdx = 0;
    this._cyclicRule = null;
    this._lastCycleIndex = -1;

    this.configure({ bpm, tempoSchedule, onBeat, onTempoShift });
  }

  /**
   * Configures base BPM, scheduled tempo shifts, and callbacks, then resets state.
   */
  configure({ bpm = DEFAULT_BPM, tempoSchedule = [], onBeat, onTempoShift } = {}) {
    this.initialBpm = clampBpm(bpm);
    if (onBeat !== undefined) this.onBeat = onBeat;
    if (onTempoShift !== undefined) this.onTempoShift = onTempoShift;

    const parsed = normalizeSchedule(tempoSchedule);
    this._oneShots = parsed.oneShots;
    this._cyclicRule = parsed.cyclicRule;

    this.reset();
  }

  /**
   * Resets elapsed time, pendulum phase, beat counters, and active BPM to initialBpm.
   */
  reset() {
    this.currentBpm = this.initialBpm;
    this.targetBpm = this.initialBpm;
    this.previousBpm = this.initialBpm;
    this.elapsed = 0;
    this.beatAccumulator = 0;
    this.beatIndex = 0;
    this.beatPulse = 0;
    this.shiftFlash = 0;
    this.activeShiftLabel = '';
    this._rampElapsed = 0;
    this._rampDuration = 0;
    this._nextOneShotIdx = 0;
    this._lastCycleIndex = -1;
  }

  /**
   * Schedules an immediate or ramped shift to a new target BPM.
   * @param {number} bpm
   * @param {{ rampDuration?: number, label?: string }} [options]
   */
  setTargetBpm(bpm, { rampDuration = DEFAULT_RAMP_SEC, label = '' } = {}) {
    const nextBpm = clampBpm(bpm);
    if (Math.abs(nextBpm - this.targetBpm) < 0.01 && this._rampDuration <= 0) {
      return;
    }

    const fromBpm = this.currentBpm;
    this.previousBpm = fromBpm;
    this.targetBpm = nextBpm;
    this.activeShiftLabel = label;
    this.shiftFlash = 1;

    if (rampDuration <= 0.001) {
      this.currentBpm = nextBpm;
      this._rampElapsed = 0;
      this._rampDuration = 0;
    } else {
      this._rampElapsed = 0;
      this._rampDuration = rampDuration;
    }

    if (typeof this.onTempoShift === 'function') {
      this.onTempoShift({
        fromBpm,
        targetBpm: nextBpm,
        rampDuration: this._rampDuration,
        label,
        time: this.elapsed,
      });
    }
  }

  /**
   * Advances tempo schedules, smooth BPM interpolation, and continuous beat phase.
   * @param {number} dt
   */
  update(dt) {
    if (dt <= 0) {
      return;
    }

    this.elapsed += dt;
    this._evaluateTempoSchedules();

    // Smooth BPM ramp interpolation.
    if (this._rampDuration > 0) {
      this._rampElapsed += dt;
      const ratio = Math.min(1, this._rampElapsed / this._rampDuration);
      this.currentBpm =
        this.previousBpm + (this.targetBpm - this.previousBpm) * smoothstep(ratio);
      if (ratio >= 1) {
        this.currentBpm = this.targetBpm;
        this._rampDuration = 0;
      }
    }

    // Accumulate continuous beat phase and detect integer beat crossings.
    const prevBeat = this.beatAccumulator;
    this.beatAccumulator += (this.currentBpm / 60) * dt;

    const prevInt = Math.floor(prevBeat);
    const nextInt = Math.floor(this.beatAccumulator);
    if (nextInt > prevInt) {
      this.beatIndex = nextInt;
      this.beatPulse = 1;
      if (typeof this.onBeat === 'function') {
        this.onBeat({
          beatIndex: this.beatIndex,
          bpm: this.currentBpm,
          targetBpm: this.targetBpm,
          isAccent: this.beatIndex % 4 === 0,
          time: this.elapsed,
        });
      }
    }

    this.beatPulse = Math.max(0, this.beatPulse - dt * 3.6);
    this.shiftFlash = Math.max(0, this.shiftFlash - dt * 0.95);
  }

  _evaluateTempoSchedules() {
    while (
      this._nextOneShotIdx < this._oneShots.length &&
      this.elapsed >= this._oneShots[this._nextOneShotIdx].atTime
    ) {
      const event = this._oneShots[this._nextOneShotIdx];
      this._nextOneShotIdx += 1;
      this.setTargetBpm(event.bpm, {
        rampDuration: event.rampDuration,
        label: event.label,
      });
    }

    if (this._cyclicRule && this.elapsed >= this._cyclicRule.startAt) {
      const cyclePos = Math.floor(
        (this.elapsed - this._cyclicRule.startAt) / this._cyclicRule.everySeconds
      );
      if (cyclePos > this._lastCycleIndex) {
        this._lastCycleIndex = cyclePos;
        const seq = this._cyclicRule.sequence;
        const nextBpm = seq[cyclePos % seq.length];
        this.setTargetBpm(nextBpm, {
          rampDuration: this._cyclicRule.rampDuration,
          label: this._cyclicRule.label,
        });
      }
    }
  }

  /**
   * Returns current rounded BPM for HUD display.
   */
  getBpm() {
    return Math.round(this.currentBpm);
  }

  /**
   * Returns fractional progress [0, 1) within the current beat.
   */
  getBeatPhase() {
    return this.beatAccumulator - Math.floor(this.beatAccumulator);
  }

  /**
   * Returns seconds per beat at the current instantaneous BPM.
   */
  getBeatInterval() {
    return 60 / this.currentBpm;
  }

  /**
   * Returns normalized pendulum displacement in [-1, 1]; crosses 0 cleanly on every beat.
   */
  getNormalizedSwing() {
    return Math.sin(this.beatAccumulator * Math.PI);
  }

  /**
   * Returns current pendulum arm angle in radians.
   */
  getPendulumAngle() {
    return MAX_SWING_RAD * this.getNormalizedSwing();
  }

  /**
   * Returns [0, 1] proximity to the nearest beat tick (1.0 = exact beat crossing).
   */
  getBeatProximity() {
    const phase = this.getBeatPhase();
    return 1 - 2 * Math.min(phase, 1 - phase);
  }

  /**
   * Returns info about the next scheduled tempo shift if one exists.
   * @returns {{ targetBpm: number, secondsRemaining: number, label: string } | null}
   */
  getNextShiftInfo() {
    let best = null;

    if (this._nextOneShotIdx < this._oneShots.length) {
      const next = this._oneShots[this._nextOneShotIdx];
      best = {
        targetBpm: next.bpm,
        secondsRemaining: Math.max(0, next.atTime - this.elapsed),
        label: next.label,
      };
    }

    if (this._cyclicRule) {
      let nextTime;
      let nextCycleIdx;
      if (this.elapsed < this._cyclicRule.startAt) {
        nextTime = this._cyclicRule.startAt;
        nextCycleIdx = 0;
      } else {
        nextCycleIdx = this._lastCycleIndex + 1;
        nextTime = this._cyclicRule.startAt + nextCycleIdx * this._cyclicRule.everySeconds;
      }
      const rem = Math.max(0, nextTime - this.elapsed);
      if (!best || rem < best.secondsRemaining) {
        best = {
          targetBpm: this._cyclicRule.sequence[nextCycleIdx % this._cyclicRule.sequence.length],
          secondsRemaining: rem,
          label: this._cyclicRule.label,
        };
      }
    }

    return best;
  }

  /**
   * Renders the Renaissance brass pendulum, graduated arc scale, sliding bob weight,
   * beat pulse jewel, and live BPM tracker plaque.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const cx = this.anchorX;
    const py = this.anchorY;
    const arcRadius = 74;
    const rodLength = 80;
    const angle = this.getPendulumAngle();
    const isShifting = this._rampDuration > 0 || this.shiftFlash > 0.05;

    ctx.save();

    // 1. Graduated brass tempo arc scale hanging beneath the arch keystone.
    const arcStart = Math.PI * 0.5 - MAX_SWING_RAD - 0.12;
    const arcEnd = Math.PI * 0.5 + MAX_SWING_RAD + 0.12;

    ctx.strokeStyle = 'rgba(26, 19, 12, 0.35)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, py + 3, arcRadius, arcStart, arcEnd);
    ctx.stroke();

    ctx.strokeStyle = '#31251b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, py, arcRadius, arcStart, arcEnd);
    ctx.stroke();

    ctx.strokeStyle = '#c9983f';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(cx, py, arcRadius, arcStart, arcEnd);
    ctx.stroke();

    // Degree tick marks along the brass scale arc.
    ctx.strokeStyle = '#2a1e14';
    ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i += 1) {
      const tickAngle = Math.PI * 0.5 + (i / 2) * MAX_SWING_RAD;
      const rIn = i === 0 ? arcRadius - 7 : arcRadius - 5;
      const rOut = i === 0 ? arcRadius + 7 : arcRadius + 5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(tickAngle) * rIn, py + Math.sin(tickAngle) * rIn);
      ctx.lineTo(cx + Math.cos(tickAngle) * rOut, py + Math.sin(tickAngle) * rOut);
      ctx.stroke();
    }

    // 2. Center beat pulse jewel & expanding beat ring at bottom-center (angle = 0).
    const jewelX = cx;
    const jewelY = py + arcRadius;
    if (this.beatPulse > 0.01) {
      const ringR = 7 + (1 - this.beatPulse) * 18;
      ctx.strokeStyle = `rgba(255, 226, 134, ${(this.beatPulse * 0.88).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(jewelX, jewelY, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = this.beatPulse > 0.35 ? '#fff3be' : '#d6a447';
    ctx.strokeStyle = '#2a1d11';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(jewelX, jewelY - 6.5);
    ctx.lineTo(jewelX + 6.5, jewelY);
    ctx.lineTo(jewelX, jewelY + 6.5);
    ctx.lineTo(jewelX - 6.5, jewelY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 3. Swinging brass pendulum arm and BPM-calibrated sliding bob weight.
    const tipX = cx - Math.sin(angle) * rodLength;
    const tipY = py + Math.cos(angle) * rodLength;

    // Arm shadow.
    ctx.strokeStyle = 'rgba(20, 14, 9, 0.32)';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 2, py + 3);
    ctx.lineTo(tipX + 2, tipY + 3);
    ctx.stroke();

    // Brass rod.
    ctx.strokeStyle = '#2c2015';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(cx, py);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#e6c271';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, py);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    // Mechanical bob weight position slides higher (closer to pivot) at faster BPMs.
    const bpmNorm = Math.min(1, Math.max(0, (this.currentBpm - 60) / 80));
    const bobDist = 60 - bpmNorm * 24;
    const bobX = cx - Math.sin(angle) * bobDist;
    const bobY = py + Math.cos(angle) * bobDist;

    if (this.beatPulse > 0.05) {
      const glow = ctx.createRadialGradient(bobX, bobY, 2, bobX, bobY, 20);
      glow.addColorStop(0, `rgba(255, 224, 130, ${(this.beatPulse * 0.55).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bobX, bobY, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(bobX, bobY);
    ctx.rotate(angle);
    ctx.fillStyle = '#c8953b';
    ctx.strokeStyle = '#291c10';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-9, -7);
    ctx.lineTo(9, -7);
    ctx.lineTo(6.5, 8);
    ctx.lineTo(-6.5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f3d485';
    ctx.fillRect(-5, -4, 10, 2.5);
    ctx.restore();

    // Pivot crown cap.
    ctx.fillStyle = '#b98934';
    ctx.strokeStyle = '#291c10';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f5d98c';
    ctx.beginPath();
    ctx.arc(cx, py, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 4. Compact BPM tracker escutcheon plaque below the arc (y = 236..266).
    const plaqueW = 166;
    const plaqueH = 28;
    const plaqueX = cx - plaqueW * 0.5;
    const plaqueY = py + arcRadius + 13;

    ctx.fillStyle = 'rgba(24, 30, 39, 0.94)';
    ctx.beginPath();
    ctx.moveTo(plaqueX + 7, plaqueY);
    ctx.lineTo(plaqueX + plaqueW - 7, plaqueY);
    ctx.lineTo(plaqueX + plaqueW, plaqueY + 7);
    ctx.lineTo(plaqueX + plaqueW, plaqueY + plaqueH - 7);
    ctx.lineTo(plaqueX + plaqueW - 7, plaqueY + plaqueH);
    ctx.lineTo(plaqueX + 7, plaqueY + plaqueH);
    ctx.lineTo(plaqueX, plaqueY + plaqueH - 7);
    ctx.lineTo(plaqueX, plaqueY + 7);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isShifting
      ? '#f5b855'
      : this.beatPulse > 0.45
        ? '#f3d589'
        : '#c9983f';
    ctx.lineWidth = isShifting || this.beatPulse > 0.45 ? 1.8 : 1.25;
    ctx.stroke();

    // Left beat indicator dot inside plaque.
    const dotX = plaqueX + 20;
    const dotY = plaqueY + plaqueH * 0.5;
    ctx.fillStyle =
      this.beatPulse > 0.25
        ? `rgba(255, 224, 128, ${(0.55 + this.beatPulse * 0.45).toFixed(2)})`
        : 'rgba(201, 152, 63, 0.35)';
    ctx.beginPath();
    ctx.arc(dotX, dotY, 4 + this.beatPulse * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isShifting ? '#ffd880' : '#f4e8ce';
    ctx.font = '700 14px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(`${this.getBpm()} BPM`, cx + 6, plaqueY + plaqueH * 0.5 + 0.5);

    // 5. Upcoming tempo shift telegraph pill + dial countdown indicator 3s before shift.
    const nextShift = this.getNextShiftInfo();
    if (
      nextShift &&
      nextShift.secondsRemaining <= SHIFT_WARNING_LEAD_SEC &&
      Math.abs(nextShift.targetBpm - this.currentBpm) >= 0.5
    ) {
      const warnPulse = 0.68 + 0.32 * Math.sin(this.elapsed * 12);
      const secsLeft = Math.max(1, Math.min(3, Math.ceil(nextShift.secondsRemaining)));
      const warnText = `NEXT ${Math.round(nextShift.targetBpm)} BPM · ${secsLeft}s`;
      const warnW = 152;
      const warnH = plaqueH - 2;
      const warnX = plaqueX + plaqueW + 12;
      const warnY = plaqueY + 1;
      const countdownRatio = Math.min(
        1,
        Math.max(0, 1 - nextShift.secondsRemaining / SHIFT_WARNING_LEAD_SEC)
      );

      // Subtle amber telegraph halo around the pendulum pivot & arc dial.
      ctx.strokeStyle = `rgba(232, 134, 64, ${(0.48 * warnPulse).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, py, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = `rgba(155, 68, 44, ${(0.9 * warnPulse).toFixed(3)})`;
      ctx.fillRect(warnX, warnY, warnW, warnH);
      ctx.strokeStyle = '#f2c878';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(warnX, warnY, warnW, warnH);

      // Countdown progress bar along bottom edge of telegraph pill.
      ctx.fillStyle = '#ffd982';
      ctx.fillRect(warnX + 2, warnY + warnH - 3.5, (warnW - 4) * countdownRatio, 2);

      ctx.fillStyle = '#fff3dc';
      ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText(warnText, warnX + warnW * 0.5, warnY + (warnH - 3) * 0.5 + 0.5);
    }

    ctx.restore();
  }
}
