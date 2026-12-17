import { LOGICAL_WIDTH } from '../core/viewport.js';
import { NODE_CHARGE } from '../entities/Node.js';

function drawArrowChevrons(ctx, x, y, dir, color, phase) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < 2; i += 1) {
    const wave = (phase + i * 0.5) % 1;
    const alpha = Math.sin(wave * Math.PI);
    const ox = x + dir * (28 + wave * 18);
    ctx.globalAlpha = Math.max(0.15, alpha * 0.9);
    ctx.beginPath();
    ctx.moveTo(ox - dir * 6, y - 6);
    ctx.lineTo(ox, y);
    ctx.lineTo(ox - dir * 6, y + 6);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Manages non-intrusive interactive tutorial cues for Level 1 (Apprentice's Arch),
 * reacting dynamically to node sliding, BPM/phase matching, and drying lime plaster.
 */
export class TutorialGuide {
  constructor() {
    this.cues = [];
    this.reset();
  }

  /**
   * Configures cues for the active level and resets progress flags.
   * @param {Array<Object>} [cues]
   */
  configure(cues = []) {
    this.cues = Array.isArray(cues) ? [...cues] : [];
    this.reset();
  }

  /**
   * Resets tutorial progression state for a fresh attempt.
   */
  reset() {
    this.totalDistance = 0;
    this.hasSlid = false;
    this.hasTroweledPlaster = false;
    this.activeStep = this.cues.length > 0 ? 'slide' : null;
    this.bannerText = '';
    this.bannerTone = 'gold';
    this.highlightRailId = null;
  }

  /**
   * Returns true if tutorial cues are enabled for the current level.
   */
  isEnabled() {
    return this.cues.length > 0;
  }

  /**
   * Tracks player sliding and troweling actions for adaptive prompt progression.
   * @param {import('../entities/Node.js').ChargedNode} _node
   * @param {{ distance: number }} moveInfo
   * @param {number} [satBefore]
   */
  onNodeMoved(_node, moveInfo, satBefore = 0) {
    if (!this.isEnabled() || !moveInfo) {
      return;
    }
    this.totalDistance += moveInfo.distance || 0;
    if (this.totalDistance >= 20) {
      this.hasSlid = true;
    }
    if (satBefore >= 0.14 && moveInfo.distance >= 8) {
      this.hasTroweledPlaster = true;
    }
  }

  /**
   * Evaluates which non-intrusive cue best guides the player right now.
   */
  update({ platforms = [], plasterSystem = null }) {
    if (!this.isEnabled()) {
      this.activeStep = null;
      this.bannerText = '';
      this.highlightRailId = null;
      return;
    }

    const plasterCue = this.cues.find((c) => c.id === 'plaster');
    const warnThreshold = plasterCue?.warnThreshold ?? 0.22;
    const peakSat = plasterSystem ? plasterSystem.getPeakSaturation() : 0;

    // Identify driest rail if plaster smoothing prompt should surface.
    let driestRailId = null;
    if (plasterSystem && plasterSystem.rails) {
      let maxS = 0;
      for (const [id, entry] of plasterSystem.rails.entries()) {
        if (entry.saturation > maxS) {
          maxS = entry.saturation;
          driestRailId = id;
        }
      }
    }

    const primaryPlatform = platforms[0] || null;
    const freqMatched = Boolean(primaryPlatform && primaryPlatform.isFreqMatched);
    const locked = Boolean(primaryPlatform && primaryPlatform.isLockedInSync);

    if (peakSat >= 0.36 || (peakSat >= warnThreshold && !this.hasTroweledPlaster)) {
      this.activeStep = 'plaster';
      this.bannerTone = 'plaster';
      this.bannerText =
        'Plaster is drying! Slide a tile back and forth across the rail to smooth it wet.';
      this.highlightRailId = driestRailId;
      return;
    }

    this.highlightRailId = null;

    if (!this.hasSlid) {
      this.activeStep = 'slide';
      this.bannerTone = 'gold';
      this.bannerText =
        '1. Drag + Gold right (or press A / D) toward the 80 BPM marker.';
      return;
    }

    if (!freqMatched) {
      this.activeStep = 'tempo';
      this.bannerTone = 'gold';
      this.bannerText =
        'Align + Gold with the 80 BPM mark to match the swinging pendulum speed.';
      return;
    }

    if (!locked) {
      this.activeStep = 'phase';
      this.bannerTone = 'cobalt';
      this.bannerText =
        '2. Slide - Cobalt on the lower rail (Tab / 2, then A / D) to match the beat!';
      return;
    }

    this.activeStep = 'hold';
    this.bannerTone = 'sync';
    this.bannerText = 'Cadence locked! Hold steady — keep plaster smooth until SYNC fills.';
  }

  /**
   * Renders non-intrusive target marks, subtle slide chevrons, and the top-arena cue ribbon.
   */
  render(ctx, { railNetwork = null, nodes = [], platforms = [], elapsed = 0 }) {
    if (!this.isEnabled() || !this.activeStep) {
      return;
    }

    const slideCue = this.cues.find((c) => c.id === 'slide');
    const primaryPlatform = platforms[0] || null;
    const freqMatched = Boolean(primaryPlatform && primaryPlatform.isFreqMatched);

    // 1. Etched 80 BPM target notch on the frequency rail.
    if (slideCue && railNetwork) {
      const targetRail = railNetwork.getSegment(slideCue.railId);
      if (targetRail) {
        const pt = targetRail.getPointAt(slideCue.targetT ?? 1 / 3);
        ctx.save();
        ctx.strokeStyle = freqMatched ? '#6fd18f' : 'rgba(232, 196, 116, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 18);
        ctx.lineTo(pt.x, pt.y - 12);
        ctx.moveTo(pt.x, pt.y + 12);
        ctx.lineTo(pt.x, pt.y + 18);
        ctx.stroke();

        ctx.fillStyle = freqMatched ? '#6fd18f' : '#e6c373';
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - 23);
        ctx.lineTo(pt.x + 5, pt.y - 18);
        ctx.lineTo(pt.x, pt.y - 13);
        ctx.lineTo(pt.x - 5, pt.y - 18);
        ctx.closePath();
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = freqMatched ? '#2e6f45' : 'rgba(44, 32, 21, 0.78)';
        ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
        ctx.fillText(slideCue.targetLabel || '80 BPM', pt.x, pt.y + 27);
        ctx.restore();
      }
    }

    // 2. Subtle animated directional arrows near the active tutorial node.
    const posNode = nodes.find((n) => n.charge === NODE_CHARGE.POSITIVE);
    const negNode = nodes.find((n) => n.charge === NODE_CHARGE.NEGATIVE);
    const animPhase = elapsed * 1.1;

    if ((this.activeStep === 'slide' || this.activeStep === 'tempo') && posNode && slideCue && railNetwork) {
      const targetRail = railNetwork.getSegment(slideCue.railId);
      if (targetRail) {
        const targetPt = targetRail.getPointAt(slideCue.targetT ?? 1 / 3);
        const dir = targetPt.x >= posNode.x ? 1 : -1;
        if (Math.abs(targetPt.x - posNode.x) > 8) {
          drawArrowChevrons(ctx, posNode.x, posNode.y, dir, '#b97719', animPhase);
        }
      }
    } else if (this.activeStep === 'phase' && negNode) {
      drawArrowChevrons(ctx, negNode.x, negNode.y, -1, '#2b5f9e', animPhase);
      drawArrowChevrons(ctx, negNode.x, negNode.y, 1, '#2b5f9e', animPhase);
    } else if (this.activeStep === 'plaster' && this.highlightRailId && railNetwork) {
      const drySeg = railNetwork.getSegment(this.highlightRailId);
      if (drySeg) {
        const pulse = 0.45 + 0.45 * Math.sin(elapsed * 6);
        ctx.save();
        ctx.strokeStyle = `rgba(222, 134, 62, ${(pulse * 0.72).toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(
          drySeg.x1 - 6,
          drySeg.y - drySeg.railWidth * 0.5 - 6,
          drySeg.length + 12,
          drySeg.railWidth + 12
        );
        ctx.restore();
      }
    }

    // 3. Clean floating cue ribbon above upper rail (y = 282..314), clear of metronome (y <= 267).
    if (this.bannerText) {
      this._renderCueBanner(ctx);
    }
  }

  _renderCueBanner(ctx) {
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = 297;

    let border = '#c9983f';
    let pillTag = 'GUIDE';
    if (this.bannerTone === 'cobalt') {
      border = '#5b94d6';
      pillTag = 'PHASE';
    } else if (this.bannerTone === 'plaster') {
      border = '#de8547';
      pillTag = 'PLASTER';
    } else if (this.bannerTone === 'sync') {
      border = '#6fd18f';
      pillTag = 'SYNC';
    }

    ctx.save();
    ctx.font = '600 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    const textW = ctx.measureText ? ctx.measureText(this.bannerText).width : this.bannerText.length * 6.8;
    const boxW = Math.min(720, Math.max(380, Math.ceil(textW + 84)));
    const boxH = 30;
    const x0 = cx - boxW * 0.5;
    const y0 = cy - boxH * 0.5;

    ctx.fillStyle = 'rgba(24, 30, 39, 0.9)';
    ctx.fillRect(x0, y0, boxW, boxH);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(x0, y0, boxW, boxH);

    // Compact left tag pill.
    ctx.fillStyle = border;
    ctx.fillRect(x0 + 6, y0 + 5, 56, boxH - 10);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#181e27';
    ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(pillTag, x0 + 34, cy + 0.5);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f4ead4';
    ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(this.bannerText, x0 + 72, cy + 0.5, boxW - 84);

    ctx.restore();
  }
}
