import { RAIL_ORIENTATION } from './Rail.js';

export const NODE_CHARGE = Object.freeze({
  POSITIVE: '+',
  NEGATIVE: '-',
});

const DEFAULT_NODE_RADIUS = 21;

const POSITIVE_THEME = Object.freeze({
  haloInner: 'rgba(255, 214, 98, 0.56)',
  haloMid: 'rgba(232, 165, 44, 0.22)',
  haloOuter: 'rgba(232, 165, 44, 0)',
  rimLight: '#f6d884',
  rimMid: '#cb9332',
  rimDark: '#754c12',
  outline: '#2e1d0a',
  tesserae: ['#f6d467', '#e5b03e', '#d38a26', '#fae28a'],
  grout: '#6e4915',
  coreBg: '#fff3ce',
  glyph: '#5a3609',
  focusRing: '#ffe596',
});

const NEGATIVE_THEME = Object.freeze({
  haloInner: 'rgba(104, 178, 250, 0.52)',
  haloMid: 'rgba(46, 108, 186, 0.22)',
  haloOuter: 'rgba(46, 108, 186, 0)',
  rimLight: '#b3cde8',
  rimMid: '#5a7ea6',
  rimDark: '#23364f',
  outline: '#101b29',
  tesserae: ['#2a5d99', '#3b79bf', '#1f4575', '#4b8cd4'],
  grout: '#15273f',
  coreBg: '#d8e8fa',
  glyph: '#112a4a',
  pyriteFleck: '#e4be66',
  focusRing: '#9cd0ff',
});

/**
 * Normalizes polarity inputs ('+', 'positive', 1, '-', 'negative', -1) to '+' or '-'.
 * @param {string | number} rawCharge
 * @returns {'+' | '-'}
 */
export function normalizeCharge(rawCharge) {
  if (rawCharge === '+' || rawCharge === 'positive' || rawCharge === 1) {
    return NODE_CHARGE.POSITIVE;
  }
  if (rawCharge === '-' || rawCharge === 'negative' || rawCharge === -1) {
    return NODE_CHARGE.NEGATIVE;
  }
  throw new Error(`Invalid node charge: "${rawCharge}"`);
}

function hashIdToPhase(id) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) % 360;
  }
  return (hash * Math.PI) / 180;
}

function traceMedallionShape(ctx, radius, isPositive, yOffset = 0) {
  ctx.beginPath();
  if (isPositive) {
    ctx.arc(0, yOffset, radius, 0, Math.PI * 2);
    return;
  }
  // Distinct chamfered octagonal shield profile for negative polarity (shape-differentiated accessibility).
  const cut = radius * 0.42;
  const r = radius * 0.98;
  ctx.moveTo(-r + cut, yOffset - r);
  ctx.lineTo(r - cut, yOffset - r);
  ctx.lineTo(r, yOffset - r + cut);
  ctx.lineTo(r, yOffset + r - cut);
  ctx.lineTo(r - cut, yOffset + r);
  ctx.lineTo(-r + cut, yOffset + r);
  ctx.lineTo(-r, yOffset + r - cut);
  ctx.lineTo(-r, yOffset - r + cut);
  ctx.closePath();
}

/**
 * Represents a movable charged mosaic tile ('+' Sun-Gold or '-' Lapis-Lazuli)
 * snapped to a RailNetwork segment with glow halos and tactile Renaissance tesserae.
 */
export class ChargedNode {
  /**
   * @param {Object} spec
   * @param {string} spec.id
   * @param {'+' | '-' | 'positive' | 'negative' | 1 | -1} spec.charge
   * @param {string | null} [spec.railId]
   * @param {number} [spec.t]
   * @param {number} [spec.x]
   * @param {number} [spec.y]
   * @param {number} [spec.radius]
   * @param {import('./Rail.js').RailNetwork | null} [spec.railNetwork]
   */
  constructor({
    id,
    charge,
    railId = null,
    t = 0.5,
    x = 0,
    y = 0,
    radius = DEFAULT_NODE_RADIUS,
    slotNumber = null,
    railNetwork = null,
  }) {
    if (!id) {
      throw new Error('ChargedNode requires a non-empty id.');
    }

    this.id = String(id);
    this.charge = normalizeCharge(charge);
    this.railId = railId ? String(railId) : null;
    this.t = Math.min(1, Math.max(0, t));
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.slotNumber = slotNumber;

    this.isDragging = false;
    this.isHovered = false;
    this.isSelected = false;
    this.isLocked = false;
    this.isShortCircuited = false;
    this.resonanceGlow = 0;
    this.pulsePhase = hashIdToPhase(this.id);

    if (railNetwork && this.railId) {
      this.snapToRail(railNetwork, this.railId, this.t);
    }

    this.homeRailId = this.railId;
    this.homeT = this.t;
  }

  /**
   * Returns true if both nodes carry identical charge ('+'/'+' or '-'/'-').
   * @param {ChargedNode} other
   * @returns {boolean}
   */
  sharesPolarityWith(other) {
    return Boolean(other && other.charge === this.charge);
  }

  /**
   * Snaps this node to a specific rail segment and normalized position t in [0, 1].
   * @param {import('./Rail.js').RailNetwork} railNetwork
   * @param {string} railId
   * @param {number} [t]
   * @returns {{ x: number, y: number, railId: string, t: number }}
   */
  snapToRail(railNetwork, railId, t = 0.5) {
    if (!railNetwork) {
      throw new Error('snapToRail requires a RailNetwork.');
    }
    const segment = railNetwork.getSegment(railId);
    if (!segment) {
      throw new Error(`Cannot snap node "${this.id}" to unknown rail "${railId}".`);
    }

    const clampedT = segment.type === RAIL_ORIENTATION.JUNCTION ? 0 : Math.min(1, Math.max(0, t));
    const pt = segment.getPointAt(clampedT);
    this.railId = segment.id;
    this.t = pt.t;
    this.x = pt.x;
    this.y = pt.y;
    return { x: this.x, y: this.y, railId: this.railId, t: this.t };
  }

  /**
   * Re-synchronizes world coordinates (x, y) from current (railId, t).
   * @param {import('./Rail.js').RailNetwork} railNetwork
   */
  syncPosition(railNetwork) {
    if (!railNetwork || !this.railId) {
      return;
    }
    const segment = railNetwork.getSegment(this.railId);
    if (!segment) {
      return;
    }
    const pt = segment.getPointAt(this.t);
    this.x = pt.x;
    this.y = pt.y;
  }

  /**
   * Snaps this node to the nearest point on the RailNetwork within maxDistance.
   * Prefers linear horizontal/vertical segments over point junctions when both coincide.
   * @param {import('./Rail.js').RailNetwork} railNetwork
   * @param {number} px
   * @param {number} py
   * @param {number} [maxDistance]
   * @param {{ preferLinear?: boolean }} [options]
   * @returns {{ railId: string, t: number, x: number, y: number, distance: number } | null}
   */
  snapToPoint(railNetwork, px, py, maxDistance = Infinity, options = {}) {
    if (!railNetwork) {
      return null;
    }
    const { preferLinear = true } = options;

    let best = null;
    for (const segment of railNetwork.segments) {
      if (preferLinear && segment.type === RAIL_ORIENTATION.JUNCTION) {
        continue;
      }
      const proj = segment.projectPoint(px, py);
      if (proj.distance <= maxDistance && (!best || proj.distance < best.distance)) {
        best = {
          segment,
          t: proj.t,
          x: proj.x,
          y: proj.y,
          distance: proj.distance,
        };
      }
    }

    if (!best && preferLinear) {
      best = railNetwork.findNearestPoint(px, py, maxDistance);
    }
    if (!best) {
      return null;
    }

    this.railId = best.segment.id;
    this.t = best.t;
    this.x = best.x;
    this.y = best.y;
    return {
      railId: this.railId,
      t: this.t,
      x: this.x,
      y: this.y,
      distance: best.distance,
    };
  }

  /**
   * Restores the node to its initial spawn rail and position.
   * @param {import('./Rail.js').RailNetwork} railNetwork
   */
  resetToHome(railNetwork) {
    this.isDragging = false;
    this.isHovered = false;
    this.isSelected = false;
    this.isLocked = false;
    this.isShortCircuited = false;
    this.resonanceGlow = 0;
    if (railNetwork && this.homeRailId) {
      this.snapToRail(railNetwork, this.homeRailId, this.homeT);
    }
  }

  /**
   * Hit-tests whether a logical coordinate falls inside the node's interactive disc.
   * @param {number} px
   * @param {number} py
   * @param {number} [extraPadding]
   * @returns {boolean}
   */
  containsPoint(px, py, extraPadding = 6) {
    return Math.hypot(px - this.x, py - this.y) <= this.radius + extraPadding;
  }

  /**
   * Renders the mosaic tile, glow halo, bezel, tessera inlay, and polarity symbol.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [elapsed]
   */
  render(ctx, elapsed = 0) {
    const isPositive = this.charge === NODE_CHARGE.POSITIVE;
    const theme = isPositive ? POSITIVE_THEME : NEGATIVE_THEME;

    const liftScale = this.isDragging ? 1.07 : this.isHovered ? 1.035 : 1;
    const r = this.radius;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.8 + this.pulsePhase);
    const activeBoost = this.isDragging ? 0.35 : this.isHovered ? 0.2 : 0;
    const resonanceBoost = Math.min(0.4, Math.max(0, this.resonanceGlow) * 0.4);

    ctx.save();
    ctx.translate(this.x, this.y);

    // 1. Ambient charge glow halo.
    const haloRadius = r * (1.95 + pulse * 0.2 + activeBoost * 0.45 + resonanceBoost * 0.4);
    const haloGrad = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, haloRadius);
    if (this.isShortCircuited) {
      haloGrad.addColorStop(0, 'rgba(225, 72, 46, 0.78)');
      haloGrad.addColorStop(0.55, 'rgba(214, 96, 44, 0.32)');
      haloGrad.addColorStop(1, 'rgba(214, 96, 44, 0)');
    } else {
      haloGrad.addColorStop(0, theme.haloInner);
      haloGrad.addColorStop(0.52, theme.haloMid);
      haloGrad.addColorStop(1, theme.haloOuter);
    }
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Scale lift for active hover/drag.
    ctx.scale(liftScale, liftScale);

    // 2. Soft drop shadow onto the underlying rail track.
    ctx.fillStyle = this.isDragging ? 'rgba(18, 13, 8, 0.48)' : 'rgba(18, 13, 8, 0.36)';
    traceMedallionShape(ctx, r + 1.5, isPositive, this.isDragging ? 5.5 : 3.5);
    ctx.fill();

    // 3. Keyboard selection reticle & hover/drag focus ring.
    if (this.isSelected && !this.isDragging) {
      ctx.save();
      ctx.strokeStyle = theme.focusRing;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      traceMedallionShape(ctx, r + 6.5, isPositive, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (this.isDragging || this.isHovered) {
      ctx.strokeStyle = theme.focusRing;
      ctx.lineWidth = this.isDragging ? 2.2 : 1.5;
      traceMedallionShape(ctx, r + 4, isPositive, 0);
      ctx.stroke();
    }

    // 4. Outer metallic medallion rim (circular brass sun for '+', octagonal steel shield for '-').
    const rimGrad = ctx.createLinearGradient(-r, -r, r, r);
    rimGrad.addColorStop(0, theme.rimLight);
    rimGrad.addColorStop(0.5, theme.rimMid);
    rimGrad.addColorStop(1, theme.rimDark);

    ctx.fillStyle = rimGrad;
    traceMedallionShape(ctx, r, isPositive, 0);
    ctx.fill();

    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 1.6;
    traceMedallionShape(ctx, r, isPositive, 0);
    ctx.stroke();

    // 5. Interior mosaic tesserae inlay (distinct geometry per polarity).
    const mosaicR = r - 3.6;
    if (isPositive) {
      this._drawSunGoldMosaic(ctx, mosaicR, theme);
    } else {
      this._drawLapisMosaic(ctx, mosaicR, theme);
    }

    // 6. Specular ceramic mosaic glaze highlight along top-left rim.
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (isPositive) {
      ctx.arc(0, 0, mosaicR - 1, Math.PI * 1.05, Math.PI * 1.68);
    } else {
      const hr = mosaicR * 0.92;
      ctx.moveTo(-hr, -hr * 0.25);
      ctx.lineTo(-hr * 0.55, -hr);
      ctx.lineTo(hr * 0.45, -hr);
    }
    ctx.stroke();

    // 7. Central polarity boss and crisp '+' or '-' symbol.
    this._drawPolarityEmblem(ctx, r, isPositive, theme);

    // 8. Optional hardened plaster lock ring indicator.
    if (this.isLocked) {
      ctx.strokeStyle = 'rgba(182, 174, 158, 0.92)';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      traceMedallionShape(ctx, r + 1.5, isPositive, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 9. Compact numeric key slot badge (1-6) for keyboard selection visibility.
    if (typeof this.slotNumber === 'number' && this.slotNumber >= 1) {
      const bx = r * 0.78;
      const by = r * 0.78;
      ctx.fillStyle = this.isSelected ? theme.focusRing : '#1d242e';
      ctx.strokeStyle = theme.outline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = this.isSelected ? '#1a140d' : '#f2e6cf';
      ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(this.slotNumber), bx, by + 0.5);
    }

    ctx.restore();
  }

  _drawSunGoldMosaic(ctx, mosaicR, theme) {
    // 12 radial sunburst tessera wedges separated by warm bronze grout lines.
    const wedges = 12;
    const step = (Math.PI * 2) / wedges;
    const innerR = mosaicR * 0.44;

    ctx.save();
    ctx.fillStyle = theme.grout;
    ctx.beginPath();
    ctx.arc(0, 0, mosaicR, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < wedges; i += 1) {
      const a0 = i * step + 0.03;
      const a1 = (i + 1) * step - 0.03;
      ctx.fillStyle = theme.tesserae[i % theme.tesserae.length];
      ctx.beginPath();
      ctx.arc(0, 0, mosaicR - 0.8, a0, a1);
      ctx.arc(0, 0, innerR, a1, a0, true);
      ctx.closePath();
      ctx.fill();
    }

    // Gold leaf outer ring teeth at cardinal points.
    ctx.fillStyle = theme.rimLight;
    for (let k = 0; k < 4; k += 1) {
      const ang = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(
        Math.cos(ang) * (mosaicR + 1.7),
        Math.sin(ang) * (mosaicR + 1.7),
        1.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLapisMosaic(ctx, mosaicR, theme) {
    // Deep lapis-lazuli inlaid square/diamond tessera pattern clipped inside octagonal shield.
    ctx.save();
    traceMedallionShape(ctx, mosaicR, false, 0);
    ctx.clip();

    ctx.fillStyle = theme.grout;
    ctx.fillRect(-mosaicR, -mosaicR, mosaicR * 2, mosaicR * 2);

    ctx.rotate(Math.PI * 0.25);
    const cell = 7.2;
    const half = Math.ceil(mosaicR / cell) + 1;
    let idx = 0;
    for (let gx = -half; gx <= half; gx += 1) {
      for (let gy = -half; gy <= half; gy += 1) {
        const x = gx * cell - cell * 0.5 + 0.7;
        const y = gy * cell - cell * 0.5 + 0.7;
        ctx.fillStyle = theme.tesserae[(Math.abs(gx * 3 + gy * 5) + idx) % theme.tesserae.length];
        ctx.fillRect(x, y, cell - 1.4, cell - 1.4);

        // Authentic gold pyrite fleck in select lapis tesserae.
        if ((gx + gy * 2) % 3 === 0) {
          ctx.fillStyle = theme.pyriteFleck;
          ctx.fillRect(x + 1.4, y + 1.4, 1.4, 1.4);
        }
        idx += 1;
      }
    }
    ctx.restore();
  }

  _drawPolarityEmblem(ctx, r, isPositive, theme) {
    const bossR = r * 0.48;

    ctx.save();
    ctx.fillStyle = theme.coreBg;
    ctx.beginPath();
    if (isPositive) {
      ctx.arc(0, 0, bossR, 0, Math.PI * 2);
    } else {
      // Subtle diamond plaque for '-' to reinforce shape differentiation alongside color.
      ctx.moveTo(0, -bossR * 1.08);
      ctx.lineTo(bossR * 1.08, 0);
      ctx.lineTo(0, bossR * 1.08);
      ctx.lineTo(-bossR * 1.08, 0);
      ctx.closePath();
    }
    ctx.fill();

    ctx.strokeStyle = theme.outline;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Crisp '+' or '-' glyph bar.
    const arm = bossR * 0.56;
    ctx.strokeStyle = theme.glyph;
    ctx.lineWidth = 2.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-arm, 0);
    ctx.lineTo(arm, 0);
    if (isPositive) {
      ctx.moveTo(0, -arm);
      ctx.lineTo(0, arm);
    }
    ctx.stroke();
    ctx.restore();
  }
}
