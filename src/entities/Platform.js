import { NODE_CHARGE } from './Node.js';

const DEFAULT_MIN_BPM = 50;
const DEFAULT_MAX_BPM = 140;
const DEFAULT_IDLE_BPM = 36;
const DEFAULT_BPM_TOLERANCE = 4.5;
const DEFAULT_PHASE_TOLERANCE = 0.14;
const DEFAULT_LOCK_HOLD_SEC = 0.45;
const SLEW_RATE = 14;

/**
 * Computes shortest signed circular phase difference in [-0.5, 0.5].
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function wrapPhaseDiff(a, b) {
  let diff = (((a - b) % 1) + 1) % 1;
  if (diff > 0.5) {
    diff -= 1;
  }
  return diff;
}

/**
 * Returns true when every platform in the list has achieved full cadence synchronization lock.
 * @param {ScaffoldPlatform[]} platforms
 * @returns {boolean}
 */
export function areAllPlatformsSynced(platforms) {
  return Array.isArray(platforms) && platforms.length > 0 && platforms.every((p) => p.isLockedInSync);
}

/**
 * Hanging Renaissance scaffold platform whose oscillation frequency and phase
 * are modulated by ChargedNode positions on coupled rails, locking into sync
 * when aligned with the active Metronome cadence.
 */
export class ScaffoldPlatform {
  /**
   * @param {Object} spec
   * @param {string} spec.id
   * @param {string} [spec.label]
   * @param {number} spec.anchorX
   * @param {number} spec.anchorY
   * @param {number} [spec.width]
   * @param {number} [spec.height]
   * @param {number} [spec.amplitude]
   * @param {'vertical' | 'horizontal'} [spec.axis]
   * @param {string[]} [spec.coupledRailIds]
   * @param {string[]} [spec.freqRailIds]
   * @param {string[]} [spec.phaseRailIds]
   * @param {number} [spec.minBpm]
   * @param {number} [spec.maxBpm]
   * @param {number} [spec.idleBpm]
   * @param {number} [spec.bpmTolerance]
   * @param {number} [spec.phaseTolerance]
   * @param {number} [spec.lockHoldDuration]
   * @param {number} [spec.initialPhase]
   */
  constructor({
    id,
    label = 'Scaffold',
    anchorX,
    anchorY,
    width = 80,
    height = 16,
    amplitude = 34,
    axis = 'vertical',
    coupledRailIds = [],
    freqRailIds = null,
    phaseRailIds = null,
    minBpm = DEFAULT_MIN_BPM,
    maxBpm = DEFAULT_MAX_BPM,
    idleBpm = DEFAULT_IDLE_BPM,
    bpmTolerance = DEFAULT_BPM_TOLERANCE,
    phaseTolerance = DEFAULT_PHASE_TOLERANCE,
    lockHoldDuration = DEFAULT_LOCK_HOLD_SEC,
    initialPhase = 0,
  }) {
    if (!id) {
      throw new Error('ScaffoldPlatform requires a non-empty id.');
    }

    this.id = String(id);
    this.label = label;
    this.anchorX = anchorX;
    this.anchorY = anchorY;
    this.width = width;
    this.height = height;
    this.amplitude = amplitude;
    this.axis = axis;

    const baseRails = Array.isArray(coupledRailIds) ? [...coupledRailIds] : [];
    this.freqRailIds = Array.isArray(freqRailIds) ? [...freqRailIds] : baseRails;
    this.phaseRailIds = Array.isArray(phaseRailIds) ? [...phaseRailIds] : baseRails;

    this.minBpm = minBpm;
    this.maxBpm = maxBpm;
    this.idleBpm = idleBpm;
    this.bpmTolerance = bpmTolerance;
    this.phaseTolerance = phaseTolerance;
    this.lockHoldDuration = Math.max(0.05, lockHoldDuration);
    this.initialPhase = initialPhase;

    this.reset();
  }

  /**
   * Resets dynamic cadence, phase, and synchronization lock state.
   */
  reset() {
    this.effectiveBpm = this.idleBpm;
    this.targetBpm = this.idleBpm;
    this.phaseAccumulator = this.initialPhase;
    this.phaseBias = 0;
    this.targetPhaseBias = 0;
    this.hasFreqDriver = false;
    this.hasPhaseDriver = false;

    this.freqError = Infinity;
    this.phaseError = 0.5;
    this.isFreqMatched = false;
    this.isAligned = false;
    this.isLockedInSync = false;
    this.syncProgress = 0;
    this.beatFlash = 0;

    this.x = this.anchorX;
    this.y = this.anchorY;
  }

  /**
   * Returns normalized total phase [0, 1) including node-driven phase bias.
   */
  getEffectivePhase() {
    return (((this.phaseAccumulator + this.phaseBias) % 1) + 1) % 1;
  }

  /**
   * Updates node-to-platform coupling, oscillation kinematics, and metronome sync status.
   * @param {number} dt
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   * @param {import('../systems/Metronome.js').Metronome} metronome
   */
  update(dt, nodes, metronome) {
    if (dt <= 0) {
      return;
    }

    this._sampleNodeCoupling(nodes);

    const blend = 1 - Math.exp(-SLEW_RATE * dt);
    this.effectiveBpm += (this.targetBpm - this.effectiveBpm) * blend;
    this.phaseBias += (this.targetPhaseBias - this.phaseBias) * blend;

    const prevTotalPhase = this.phaseAccumulator + this.phaseBias;
    this.phaseAccumulator += (this.effectiveBpm / 60) * dt;
    const nextTotalPhase = this.phaseAccumulator + this.phaseBias;

    if (Math.floor(nextTotalPhase) > Math.floor(prevTotalPhase)) {
      this.beatFlash = 1;
    }
    this.beatFlash = Math.max(0, this.beatFlash - dt * 3.8);

    this._evaluateSynchronization(dt, metronome);

    const wave = Math.sin(this.getEffectivePhase() * Math.PI * 2);
    if (this.axis === 'horizontal') {
      this.x = this.anchorX + wave * this.amplitude;
      this.y = this.anchorY;
    } else {
      this.x = this.anchorX;
      this.y = this.anchorY + wave * this.amplitude;
    }
  }

  _sampleNodeCoupling(nodes) {
    const freqSet = new Set(this.freqRailIds);
    const phaseSet = new Set(this.phaseRailIds);

    let posCount = 0;
    let posTSum = 0;
    let negCount = 0;
    let negTSum = 0;

    if (Array.isArray(nodes)) {
      for (const node of nodes) {
        if (!node || !node.railId) continue;
        if (node.charge === NODE_CHARGE.POSITIVE && freqSet.has(node.railId)) {
          posCount += 1;
          posTSum += node.t;
        } else if (node.charge === NODE_CHARGE.NEGATIVE && phaseSet.has(node.railId)) {
          negCount += 1;
          negTSum += node.t;
        }
      }
    }

    if (posCount > 0) {
      const avgT = Math.min(1, Math.max(0, posTSum / posCount));
      this.targetBpm = this.minBpm + avgT * (this.maxBpm - this.minBpm);
      this.hasFreqDriver = true;
    } else {
      this.targetBpm = this.idleBpm;
      this.hasFreqDriver = false;
    }

    if (negCount > 0) {
      const avgNegT = Math.min(1, Math.max(0, negTSum / negCount));
      this.targetPhaseBias = avgNegT - 0.5;
      this.hasPhaseDriver = true;
    } else {
      this.hasPhaseDriver = false;
    }
  }

  _evaluateSynchronization(dt, metronome) {
    if (!metronome || !this.hasFreqDriver) {
      this.freqError = Infinity;
      this.phaseError = 0.5;
      this.isFreqMatched = false;
      this.isAligned = false;
      this.isLockedInSync = false;
      this.syncProgress = Math.max(0, this.syncProgress - dt * 1.5);
      return;
    }

    const metBpm = metronome.currentBpm;
    const metPhase = metronome.getBeatPhase();
    const platPhase = this.getEffectivePhase();

    this.freqError = Math.abs(this.effectiveBpm - metBpm);
    const signedPhaseDiff = wrapPhaseDiff(platPhase, metPhase);
    this.phaseError = Math.abs(signedPhaseDiff);
    this.isFreqMatched = this.freqError <= this.bpmTolerance;

    // If already locked in and frequency remains matched while '-' isn't actively driving
    // this platform elsewhere, preserve brass escapement beat lock.
    const holdExistingLock = this.isLockedInSync && this.isFreqMatched && !this.hasPhaseDriver;
    const phaseInWindow = this.phaseError <= this.phaseTolerance || !this.hasPhaseDriver;

    this.isAligned = this.isFreqMatched && (phaseInWindow || holdExistingLock);

    if (this.isAligned) {
      this.syncProgress = Math.min(1, this.syncProgress + dt / this.lockHoldDuration);
      if (this.syncProgress >= 1) {
        this.isLockedInSync = true;
      }
      // Subtle escapement magnetic damping draws residual phase error smoothly to zero.
      this.phaseAccumulator -= signedPhaseDiff * Math.min(1, dt * 6);
    } else {
      this.syncProgress = Math.max(0, this.syncProgress - dt * 1.4);
      if (this.syncProgress < 0.75 || !this.isFreqMatched) {
        this.isLockedInSync = false;
      }
    }
  }

  /**
   * Renders the fixed rigging datum frame, suspension ropes, wooden/brass platform gondola,
   * and live cadence/phase lock telemetry gauge.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../systems/Metronome.js').Metronome | null} [metronome]
   */
  render(ctx, metronome = null) {
    const ax = this.anchorX;
    const ay = this.anchorY;
    const halfW = this.width * 0.5;
    const halfH = this.height * 0.5;

    ctx.save();

    // 1. Vertical travel guide rail & golden datum bracket behind the platform.
    const travelSpan = this.amplitude + 12;
    ctx.strokeStyle = 'rgba(42, 31, 21, 0.28)';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    if (this.axis === 'horizontal') {
      ctx.moveTo(ax - travelSpan, ay);
      ctx.lineTo(ax + travelSpan, ay);
    } else {
      ctx.moveTo(ax, ay - travelSpan);
      ctx.lineTo(ax, ay + travelSpan);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Stationary center datum pointer chevrons.
    const bracketColor = this.isLockedInSync
      ? '#6fd18f'
      : this.isFreqMatched
        ? '#f0cb72'
        : 'rgba(201, 152, 63, 0.6)';
    ctx.fillStyle = bracketColor;
    ctx.strokeStyle = '#251a10';
    ctx.lineWidth = 1.1;
    for (const side of [-1, 1]) {
      const bx = ax + side * (halfW + 9);
      ctx.beginPath();
      ctx.moveTo(bx, ay);
      ctx.lineTo(bx + side * 8, ay - 5);
      ctx.lineTo(bx + side * 8, ay + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Hemp suspension ropes running from upper scaffold crossbeam down to platform shackles.
    const ropeTopY = 117;
    for (const side of [-1, 1]) {
      const rx = this.x + side * (halfW - 10);
      const ry = this.y - halfH;
      ctx.strokeStyle = 'rgba(24, 17, 10, 0.32)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rx + 1.5, ropeTopY);
      ctx.lineTo(rx + 1.5, ry);
      ctx.stroke();

      ctx.strokeStyle = '#c5a066';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, ropeTopY);
      ctx.lineTo(rx, ry);
      ctx.stroke();
    }

    // 3. Oscillating timber & brass platform deck.
    const px = this.x - halfW;
    const py = this.y - halfH;

    // Cast shadow.
    ctx.fillStyle = 'rgba(18, 13, 9, 0.34)';
    ctx.fillRect(px + 2, py + 4, this.width, this.height);

    // Oak plank body.
    const woodGrad = ctx.createLinearGradient(0, py, 0, py + this.height);
    woodGrad.addColorStop(0, '#96653b');
    woodGrad.addColorStop(0.5, '#734826');
    woodGrad.addColorStop(1, '#4a2b13');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(px, py, this.width, this.height);

    ctx.strokeStyle = '#26170c';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(px, py, this.width, this.height);

    // Brass corner shackles & center cadence jewel.
    ctx.fillStyle = this.isLockedInSync ? '#79db98' : '#d4a348';
    ctx.strokeStyle = '#281b10';
    ctx.lineWidth = 1.2;
    for (const side of [-1, 1]) {
      const sx = this.x + side * (halfW - 10);
      ctx.fillRect(sx - 4, py - 3, 8, this.height + 6);
      ctx.strokeRect(sx - 4, py - 3, 8, this.height + 6);
    }

    // Center beat-pulse gem on platform face.
    const gemAlpha = this.isLockedInSync ? 0.95 : 0.4 + this.beatFlash * 0.6;
    ctx.fillStyle = this.isLockedInSync
      ? `rgba(128, 240, 166, ${gemAlpha.toFixed(2)})`
      : `rgba(255, 224, 130, ${gemAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4.5 + this.beatFlash * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4. Compact Cadence & Sync Telemetry Plaque mounted cleanly beneath travel zone.
    const badgeY =
      this.axis === 'horizontal' ? ay + this.height * 0.5 + 32 : ay + this.amplitude + 36;
    this._renderCadenceBadge(ctx, ax, badgeY, metronome);

    ctx.restore();
  }

  _renderCadenceBadge(ctx, cx, cy, metronome) {
    const badgeW = 98;
    const badgeH = 44;
    const x0 = cx - badgeW * 0.5;
    const y0 = cy - badgeH * 0.5;

    ctx.save();
    ctx.fillStyle = 'rgba(24, 30, 39, 0.92)';
    ctx.fillRect(x0, y0, badgeW, badgeH);

    ctx.strokeStyle = this.isLockedInSync
      ? '#6fd18f'
      : this.isFreqMatched
        ? '#f0cb72'
        : '#a57c36';
    ctx.lineWidth = this.isLockedInSync ? 1.8 : 1.25;
    ctx.strokeRect(x0, y0, badgeW, badgeH);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Colorblind status icon badge at top-right corner of the plaque (checkmark on lock, diamond on BPM match).
    if (this.isLockedInSync) {
      ctx.strokeStyle = '#8ee9aa';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x0 + badgeW - 13, y0 + 8.5);
      ctx.lineTo(x0 + badgeW - 10, y0 + 11.5);
      ctx.lineTo(x0 + badgeW - 5, y0 + 5.5);
      ctx.stroke();
    } else if (this.isFreqMatched) {
      ctx.fillStyle = '#ffe18c';
      ctx.beginPath();
      ctx.moveTo(x0 + badgeW - 9, y0 + 4.5);
      ctx.lineTo(x0 + badgeW - 5, y0 + 8.5);
      ctx.lineTo(x0 + badgeW - 9, y0 + 12.5);
      ctx.lineTo(x0 + badgeW - 13, y0 + 8.5);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(232, 196, 116, 0.85)';
    ctx.font = '600 9px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(this.label.toUpperCase(), cx - (this.isLockedInSync || this.isFreqMatched ? 4 : 0), y0 + 8.5);

    const bpmText = this.hasFreqDriver ? `${Math.round(this.effectiveBpm)} BPM` : 'NO + NODE';
    ctx.fillStyle = this.isLockedInSync
      ? '#8ee9aa'
      : this.isFreqMatched
        ? '#ffe18c'
        : '#f2e6cf';
    ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(bpmText, cx, y0 + 21);

    // Tuning needle bar (left = too slow, center = BPM match, right = too fast).
    const barW = badgeW - 14;
    const barX = x0 + 7;
    const needleY = y0 + 31;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(barX, needleY - 1, barW, 2);

    ctx.fillStyle = 'rgba(232, 196, 116, 0.7)';
    ctx.fillRect(cx - 0.75, needleY - 3, 1.5, 6);

    if (metronome && this.hasFreqDriver) {
      const rawDiff = this.effectiveBpm - metronome.currentBpm;
      const diff = Math.max(-35, Math.min(35, rawDiff));
      const pipX = cx + (diff / 35) * (barW * 0.45);
      ctx.fillStyle = this.isFreqMatched ? '#ffe18c' : '#e08458';
      ctx.beginPath();
      if (this.isFreqMatched) {
        ctx.arc(pipX, needleY, 2.7, 0, Math.PI * 2);
      } else {
        // Directional chevron pointing toward target center for non-color tuning clarity.
        const dir = rawDiff < 0 ? 1 : -1;
        ctx.moveTo(pipX + dir * 3.5, needleY);
        ctx.lineTo(pipX - dir * 2.5, needleY - 3);
        ctx.lineTo(pipX - dir * 2.5, needleY + 3);
        ctx.closePath();
      }
      ctx.fill();
    }

    // Bottom synchronization lock fill bar.
    const syncY = y0 + badgeH - 6.5;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(barX, syncY, barW, 3);

    if (this.syncProgress > 0.01) {
      ctx.fillStyle = this.isLockedInSync ? '#6fd18f' : '#e6bd64';
      ctx.fillRect(barX, syncY, barW * this.syncProgress, 3);
    }

    ctx.restore();
  }
}
