import { RAIL_ORIENTATION, formatRailLabel } from '../entities/Rail.js';

const DEFAULT_BASE_DRY_RATE = 0.022; // ~45s to reach 100% if unworked
const WIPE_SWEEP_FACTOR = 2.6; // Sliding across ~38% of a rail resets 100% -> 0%
const TACKY_THRESHOLD = 0.35;
const HARDENING_THRESHOLD = 0.7;
const LOCK_THRESHOLD = 0.92;
const OVERWHELM_DURATION_SEC = 0.45;

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildRailCrackMap(segment) {
  const rng = createRng(hashString(segment.id) ^ 0x9e3779b9);
  const cracks = [];
  const count = Math.max(4, Math.floor(segment.length / 42));
  for (let i = 0; i < count; i += 1) {
    const tCenter = (i + 0.25 + rng() * 0.5) / count;
    const span = (10 + rng() * 14) / Math.max(1, segment.length);
    const zigzag = [
      { tOffset: -span, perpOffset: (rng() - 0.5) * 6 },
      { tOffset: -span * 0.25, perpOffset: (rng() - 0.5) * 8 },
      { tOffset: span * 0.35, perpOffset: (rng() - 0.5) * 8 },
      { tOffset: span, perpOffset: (rng() - 0.5) * 6 },
    ];
    cracks.push({
      tCenter,
      threshold: 0.52 + (i % 3) * 0.12 + rng() * 0.1,
      zigzag,
    });
  }
  return cracks;
}

/**
 * Tracks drying lime plaster saturation (0..1) across each linear rail segment:
 * - Unworked plaster dries over time from glossy wet lime to cracked dry stone.
 * - Sliding nodes smooth and reset plaster saturation along the traversed rail.
 * - Hardening plaster slows node sliding, locks nodes near 92%+, and overwhelms the stage at 100%.
 */
export class PlasterSystem {
  /**
   * @param {Object} [options]
   * @param {number} [options.baseDryRate] Saturation units per second (e.g. 0.022 = 2.2%/sec).
   * @param {number} [options.wipeFactor] Fraction reset per normalized rail distance slid.
   * @param {(event: Object) => void} [options.onOverwhelm]
   */
  constructor({
    baseDryRate = DEFAULT_BASE_DRY_RATE,
    wipeFactor = WIPE_SWEEP_FACTOR,
    onOverwhelm = null,
  } = {}) {
    this.baseDryRate = Math.max(0, baseDryRate);
    this.wipeFactor = Math.max(0.1, wipeFactor);
    this.onOverwhelm = onOverwhelm;

    this.rails = new Map(); // railId -> { saturation, crackMap, lastWipeTime }
    this.splashes = [];
    this.overwhelmState = null;
    this._notifiedOverwhelm = false;
    this._elapsed = 0;
  }

  /**
   * Configures drying speed and resets plaster state for the provided RailNetwork.
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {{ baseDryRate?: number, initialSaturation?: number }} [options]
   */
  configure(railNetwork, { baseDryRate, initialSaturation = 0 } = {}) {
    if (typeof baseDryRate === 'number') {
      this.baseDryRate = Math.max(0, baseDryRate);
    }
    this.reset(railNetwork, initialSaturation);
  }

  /**
   * Resets all linear rails to initialSaturation (default 0) and clears overwhelm state.
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {number} [initialSaturation]
   */
  reset(railNetwork, initialSaturation = 0) {
    this.rails.clear();
    this.splashes = [];
    this.overwhelmState = null;
    this._notifiedOverwhelm = false;
    this._elapsed = 0;

    if (!railNetwork || !Array.isArray(railNetwork.segments)) {
      return;
    }

    const clampedInit = Math.min(0.99, Math.max(0, initialSaturation));
    for (const seg of railNetwork.segments) {
      if (seg.type === RAIL_ORIENTATION.JUNCTION) {
        seg.plasterProgress = 0;
        continue;
      }
      seg.plasterProgress = clampedInit;
      this.rails.set(seg.id, {
        saturation: clampedInit,
        crackMap: buildRailCrackMap(seg),
        lastWipeTime: -10,
      });
    }
  }

  /**
   * Returns current plaster saturation [0, 1] for a given rail segment.
   * @param {string} railId
   * @returns {number}
   */
  getSaturation(railId) {
    return this.rails.get(railId)?.saturation ?? 0;
  }

  /**
   * Sets saturation explicitly for a rail segment (primarily for tests/setup).
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {string} railId
   * @param {number} value
   */
  setSaturation(railNetwork, railId, value) {
    const clamped = Math.min(1, Math.max(0, value));
    const entry = this.rails.get(railId);
    if (entry) {
      entry.saturation = clamped;
    }
    const seg = railNetwork?.getSegment(railId);
    if (seg) {
      seg.plasterProgress = clamped;
    }
  }

  /**
   * Returns peak saturation across all tracked rail segments in [0, 1].
   */
  getPeakSaturation() {
    let peak = 0;
    for (const entry of this.rails.values()) {
      if (entry.saturation > peak) {
        peak = entry.saturation;
      }
    }
    return peak;
  }

  /**
   * Returns average saturation across all tracked rail segments in [0, 1].
   */
  getAverageSaturation() {
    if (this.rails.size === 0) {
      return 0;
    }
    let sum = 0;
    for (const entry of this.rails.values()) {
      sum += entry.saturation;
    }
    return sum / this.rails.size;
  }

  /**
   * Returns sliding speed multiplier in [0, 1] for a rail segment based on plaster dryness.
   * Allows non-locked rescue nodes coming from adjacent rails to crawl onto hardened segments.
   * @param {string} railId
   * @param {import('../entities/Node.js').ChargedNode | null} [node]
   * @returns {number}
   */
  getSpeedMultiplier(railId, node = null) {
    const sat = this.getSaturation(railId);
    if (sat >= LOCK_THRESHOLD) {
      return node && !node.isLocked ? 0.35 : 0;
    }
    if (sat <= TACKY_THRESHOLD) {
      return 1;
    }
    const ratio = (sat - TACKY_THRESHOLD) / (LOCK_THRESHOLD - TACKY_THRESHOLD);
    return 1 - ratio * 0.65; // Smoothly slows from 1.0 down to 0.35 before stone lock
  }

  /**
   * Returns true if plaster has reached 100% saturation and is playing overwhelm animation.
   */
  isOverwhelmed() {
    return Boolean(this.overwhelmState);
  }

  /**
   * Returns true while the overwhelm sequence is actively animating before Game Over.
   */
  isOverwhelming() {
    return Boolean(
      this.overwhelmState && this.overwhelmState.elapsed < this.overwhelmState.duration
    );
  }

  /**
   * Trowels and resets wet/hardening plaster when a node slides along a rail segment.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {{ fromRailId: string, toRailId: string, distance: number }} moveInfo
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   */
  onNodeMoved(node, moveInfo, railNetwork) {
    if (this.overwhelmState || !node || !moveInfo || !railNetwork) {
      return;
    }

    const legs =
      Array.isArray(moveInfo.legs) && moveInfo.legs.length > 0
        ? moveInfo.legs
        : [{ railId: moveInfo.toRailId, distance: moveInfo.distance }];

    let maxWipedSat = 0;
    for (const leg of legs) {
      const seg = railNetwork.getSegment(leg.railId);
      const entry = this.rails.get(leg.railId);
      if (!seg || !entry || seg.length <= 0 || leg.distance <= 0.1) {
        continue;
      }

      const wipeAmount = (leg.distance / seg.length) * this.wipeFactor;
      const prevSat = entry.saturation;
      entry.saturation = Math.max(0, prevSat - wipeAmount);
      entry.lastWipeTime = this._elapsed;
      seg.plasterProgress = entry.saturation;
      maxWipedSat = Math.max(maxWipedSat, prevSat);
    }

    if (maxWipedSat > 0.04 && this.splashes.length < 48) {
      this.splashes.push({
        x: node.x,
        y: node.y,
        age: 0,
        duration: 0.42,
        radius: 12 + Math.min(10, maxWipedSat * 14),
      });
    }
  }

  /**
   * Advances plaster drying across all linear rails, updates node lock states, and triggers
   * overwhelm if any rail hits 100% saturation.
   * @param {number} dt
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   */
  update(dt, railNetwork, nodes = []) {
    if (dt <= 0) {
      return;
    }

    this._elapsed += dt;
    this._updateSplashes(dt);

    if (this.overwhelmState) {
      this.overwhelmState.elapsed += dt;
      if (
        this.overwhelmState.elapsed >= this.overwhelmState.duration &&
        !this._notifiedOverwhelm
      ) {
        this._notifiedOverwhelm = true;
        if (typeof this.onOverwhelm === 'function') {
          this.onOverwhelm(this.overwhelmState);
        }
      }
      return;
    }

    if (!railNetwork) {
      return;
    }

    for (const seg of railNetwork.segments) {
      if (seg.type === RAIL_ORIENTATION.JUNCTION) {
        continue;
      }
      let entry = this.rails.get(seg.id);
      if (!entry) {
        entry = {
          saturation: seg.plasterProgress || 0,
          crackMap: buildRailCrackMap(seg),
          lastWipeTime: -10,
        };
        this.rails.set(seg.id, entry);
      }

      const rate = this.baseDryRate * (seg.plasterRateMultiplier ?? 1);
      entry.saturation = Math.min(1, entry.saturation + rate * dt);
      seg.plasterProgress = entry.saturation;

      if (entry.saturation >= 1) {
        this._triggerOverwhelm(seg, nodes);
        break;
      }
    }

    this._syncNodeLocks(nodes);
  }

  _syncNodeLocks(nodes) {
    if (!Array.isArray(nodes)) {
      return;
    }
    for (const node of nodes) {
      if (node.isShortCircuited) {
        continue;
      }
      const sat = this.getSaturation(node.railId);
      node.isLocked = sat >= LOCK_THRESHOLD;
      if (node.isLocked && node.isDragging) {
        node.isDragging = false;
      }
    }
  }

  _triggerOverwhelm(segment, nodes) {
    this._syncNodeLocks(nodes);
    const railLabel = segment.label || formatRailLabel(segment.id);
    const lockedCount = Array.isArray(nodes)
      ? nodes.filter((n) => n && n.railId === segment.id && n.isLocked).length
      : 0;
    const cause = `Lime Plaster Hardened on ${railLabel}`;
    const detail =
      lockedCount > 0
        ? `${railLabel} reached 100% stone crust saturation, locking ${lockedCount} tile(s).`
        : `${railLabel} dried to 100% stone saturation before a slider could smooth it.`;
    const advice =
      'Tip: Keep an eye on amber PLASTER alerts in the top gauge and sweep sliders across neglected rails.';

    this.overwhelmState = {
      type: 'plasterOverwhelm',
      railId: segment.id,
      railLabel,
      x: segment.x,
      y: segment.y,
      elapsed: 0,
      duration: OVERWHELM_DURATION_SEC,
      headline: 'LIME PLASTER OVERWHELM',
      cause,
      detail,
      advice,
      reason: `Lime plaster reached 100% stone crust! ${cause}.`,
    };
  }

  _updateSplashes(dt) {
    for (let i = this.splashes.length - 1; i >= 0; i -= 1) {
      this.splashes[i].age += dt;
      if (this.splashes[i].age >= this.splashes[i].duration) {
        this.splashes.splice(i, 1);
      }
    }
  }

  /**
   * Renders in-groove plaster sheen, stone crust progression, fracture cracks,
   * danger glows, and trowel splash ripples.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {number} [elapsed]
   */
  render(ctx, railNetwork, elapsed = 0) {
    if (!railNetwork) {
      return;
    }

    for (const seg of railNetwork.segments) {
      if (seg.type === RAIL_ORIENTATION.JUNCTION) {
        continue;
      }
      const entry = this.rails.get(seg.id);
      if (!entry) {
        continue;
      }
      this._renderRailPlaster(ctx, seg, entry, elapsed);
    }

    this._renderSplashes(ctx);
  }

  _renderRailPlaster(ctx, seg, entry, elapsed) {
    const sat = entry.saturation;
    const isH = seg.type === RAIL_ORIENTATION.HORIZONTAL;
    const halfGroove = seg.grooveWidth * 0.5;
    const gx = isH ? seg.x1 : seg.x - halfGroove;
    const gy = isH ? seg.y - halfGroove : seg.y1;
    const gw = isH ? seg.length : seg.grooveWidth;
    const gh = isH ? seg.grooveWidth : seg.length;

    ctx.save();

    // 1. Fresh glossy wet lime sheen when saturation is low (< 40%).
    if (sat < 0.4) {
      const wetAlpha = (1 - sat / 0.4) * 0.42;
      ctx.fillStyle = `rgba(255, 250, 232, ${wetAlpha.toFixed(3)})`;
      if (isH) {
        ctx.fillRect(gx + 6, seg.y - 2.2, Math.max(0, gw - 12), 2.4);
      } else {
        ctx.fillRect(seg.x - 2.2, gy + 6, 2.4, Math.max(0, gh - 12));
      }
    }

    // 2. Drying lime crust creeping inward from both ends & across channel as saturation rises.
    if (sat > 0.08) {
      const crustAlpha = Math.min(0.92, sat * 0.95);
      const rCol = Math.round(210 - sat * 96);
      const gCol = Math.round(196 - sat * 88);
      const bCol = Math.round(168 - sat * 74);
      ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${crustAlpha.toFixed(3)})`;

      const encroach = Math.min(0.5, sat * 0.55);
      if (isH) {
        const edgeW = gw * encroach;
        ctx.fillRect(gx, gy, edgeW, gh);
        ctx.fillRect(gx + gw - edgeW, gy, edgeW, gh);
        if (sat > 0.35) {
          ctx.fillStyle = `rgba(${rCol - 14}, ${gCol - 14}, ${bCol - 14}, ${(
            (sat - 0.35) *
            0.85
          ).toFixed(3)})`;
          ctx.fillRect(gx, gy, gw, gh);
        }
      } else {
        const edgeH = gh * encroach;
        ctx.fillRect(gx, gy, gw, edgeH);
        ctx.fillRect(gx, gy + gh - edgeH, gw, edgeH);
        if (sat > 0.35) {
          ctx.fillStyle = `rgba(${rCol - 14}, ${gCol - 14}, ${bCol - 14}, ${(
            (sat - 0.35) *
            0.85
          ).toFixed(3)})`;
          ctx.fillRect(gx, gy, gw, gh);
        }
      }
    }

    // 3. Dry stone fracture cracks forming inside the channel once saturation > 52% (batched per rail).
    if (sat > 0.52) {
      ctx.strokeStyle = `rgba(38, 30, 22, ${Math.min(0.92, (sat - 0.4) * 1.4).toFixed(3)})`;
      ctx.lineWidth = sat >= LOCK_THRESHOLD ? 1.7 : 1.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      let hasCracks = false;
      ctx.beginPath();
      for (const crack of entry.crackMap) {
        if (sat < crack.threshold) {
          continue;
        }
        hasCracks = true;
        for (let k = 0; k < crack.zigzag.length; k += 1) {
          const pt = crack.zigzag[k];
          const t = Math.min(0.98, Math.max(0.02, crack.tCenter + pt.tOffset));
          const cx = isH ? seg.x1 + seg.length * t : seg.x + pt.perpOffset;
          const cy = isH ? seg.y + pt.perpOffset : seg.y1 + seg.length * t;
          if (k === 0) {
            ctx.moveTo(cx, cy);
          } else {
            ctx.lineTo(cx, cy);
          }
        }
      }
      if (hasCracks) {
        ctx.stroke();
      }
    }

    // 4. Danger pulse rim & subtle rail saturation indicator when >= 68%.
    if (sat >= HARDENING_THRESHOLD) {
      const danger = (sat - HARDENING_THRESHOLD) / (1 - HARDENING_THRESHOLD);
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 9);
      ctx.strokeStyle = `rgba(196, 68, 42, ${(0.35 + danger * 0.5 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(
        (isH ? seg.x1 : seg.x - seg.railWidth * 0.5) - 1,
        (isH ? seg.y - seg.railWidth * 0.5 : seg.y1) - 1,
        (isH ? seg.length : seg.railWidth) + 2,
        (isH ? seg.railWidth : seg.length) + 2
      );

      // Compact unobtrusive % pill near rail start/top.
      const badgeX = isH ? seg.x1 + 36 : seg.x;
      const badgeY = isH ? seg.y - 21 : seg.y1 + 26;
      ctx.fillStyle = sat >= LOCK_THRESHOLD ? '#7f2f21' : 'rgba(28, 32, 40, 0.9)';
      ctx.fillRect(badgeX - 20, badgeY - 8, 40, 16);
      ctx.strokeStyle = sat >= LOCK_THRESHOLD ? '#ffb396' : '#e09a56';
      ctx.lineWidth = 1;
      ctx.strokeRect(badgeX - 20, badgeY - 8, 40, 16);

      ctx.fillStyle = '#fff1db';
      ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(sat * 100)}%`, badgeX, badgeY + 0.5);
    }

    ctx.restore();
  }

  _renderSplashes(ctx) {
    if (this.splashes.length === 0) {
      return;
    }
    ctx.save();
    for (const splash of this.splashes) {
      const progress = splash.age / splash.duration;
      const alpha = (1 - progress) * 0.55;
      const r = splash.radius * (0.65 + progress * 0.75);
      ctx.strokeStyle = `rgba(255, 250, 232, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2 * (1 - progress * 0.6);
      ctx.beginPath();
      ctx.arc(splash.x, splash.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
