import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../core/viewport.js';

export const RAIL_ORIENTATION = Object.freeze({
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
  JUNCTION: 'junction',
});

export const SWITCH_AXIS = Object.freeze({
  ALL: 'all',
  HORIZONTAL: 'horizontal',
  VERTICAL: 'vertical',
});

const DIRECTION_MODIFIERS = new Set([
  'upper',
  'lower',
  'top',
  'bot',
  'bottom',
  'mid',
  'middle',
  'center',
  'west',
  'east',
  'north',
  'south',
  'left',
  'right',
  'outer',
  'inner',
  'slow',
  'fast',
  'freq',
  'phase',
]);

const RAIL_WORD_MAP = Object.freeze({
  top: 'Top',
  bot: 'Bottom',
  bottom: 'Bottom',
  freq: 'Frequency',
  mid: 'Center',
  col: 'Column',
  spur: 'Spur',
  pier: 'Pier',
  crown: 'Cupola Crown',
  base: 'Base Chord',
  meridian: 'Central Meridian',
  plat: 'Platform',
  scaffold: 'Scaffold',
  bridge: 'Bridge',
  rib: 'Rib',
  bay: 'Buffer Bay',
  span: 'Span',
  rail: 'Rail',
  bar: 'Transfer Bar',
});

/**
 * Formats a rail id or segment into a human-readable Renaissance workshop rail label.
 * @param {string | { id?: string, label?: string }} railOrId
 * @returns {string}
 */
export function formatRailLabel(railOrId) {
  if (!railOrId) {
    return 'Scaffold Rail';
  }
  if (typeof railOrId === 'object') {
    if (railOrId.label) {
      return String(railOrId.label);
    }
    railOrId = railOrId.id || '';
  }

  const cleaned = String(railOrId).replace(/^l\d+-/i, '').trim();
  if (!cleaned) {
    return 'Scaffold Rail';
  }

  const tokens = cleaned.split(/[-_\s]+/).filter(Boolean);
  if (tokens.length === 0) {
    return 'Scaffold Rail';
  }

  // Reorder "rail-upper" / "bridge-mid" / "spur-center" so positional modifiers lead naturally.
  if (
    tokens.length === 2 &&
    (tokens[0].toLowerCase() === 'rail' ||
      tokens[0].toLowerCase() === 'bridge' ||
      tokens[0].toLowerCase() === 'spur' ||
      tokens[0].toLowerCase() === 'bay' ||
      tokens[0].toLowerCase() === 'col' ||
      tokens[0].toLowerCase() === 'pier' ||
      tokens[0].toLowerCase() === 'rib') &&
    DIRECTION_MODIFIERS.has(tokens[1].toLowerCase())
  ) {
    tokens.reverse();
  }

  const formatted = tokens.map((raw) => {
    const lower = raw.toLowerCase();
    if (RAIL_WORD_MAP[lower]) {
      return RAIL_WORD_MAP[lower];
    }
    if (lower === 'r') {
      return 'Rail';
    }
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });

  return formatted.join(' ');
}

const DEFAULT_RAIL_WIDTH = 26;
const DEFAULT_GROOVE_WIDTH = 12;
const DEFAULT_JUNCTION_RADIUS = 20;
const EPSILON = 1.5;

const RAIL_COLORS = Object.freeze({
  shadow: 'rgba(20, 14, 9, 0.36)',
  ironBacking: '#261d16',
  brassLight: '#ecd088',
  brassMid: '#c4933b',
  brassDark: '#7b551c',
  brassRim: '#2e2116',
  grooveWall: '#433324',
  groovePlasterTop: '#efe1c5',
  groovePlasterBottom: '#d8c298',
  grooveGuide: 'rgba(130, 96, 48, 0.34)',
  rivetGold: '#f0d38b',
  switchOpen: '#c9983f',
  switchClosed: '#8f3f2d',
});

function inferOrientation(spec) {
  if (spec.type) {
    return spec.type;
  }
  if (spec.orientation) {
    return spec.orientation;
  }
  if (typeof spec.x === 'number' && typeof spec.y === 'number' && spec.x1 === undefined) {
    return RAIL_ORIENTATION.JUNCTION;
  }
  const dx = Math.abs((spec.x2 ?? 0) - (spec.x1 ?? 0));
  const dy = Math.abs((spec.y2 ?? 0) - (spec.y1 ?? 0));
  if (dx <= EPSILON && dy <= EPSILON) {
    return RAIL_ORIENTATION.JUNCTION;
  }
  return dx >= dy ? RAIL_ORIENTATION.HORIZONTAL : RAIL_ORIENTATION.VERTICAL;
}

function drawRivet(ctx, x, y, radius = 2.6) {
  ctx.save();
  ctx.fillStyle = RAIL_COLORS.brassDark;
  ctx.beginPath();
  ctx.arc(x, y, radius + 0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = RAIL_COLORS.rivetGold;
  ctx.beginPath();
  ctx.arc(x - 0.35, y - 0.35, radius * 0.72, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = RAIL_COLORS.brassRim;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Represents a single horizontal, vertical, or junction rail segment with
 * geometry projection, topology metadata, and layered brass/plaster rendering.
 */
export class RailSegment {
  /**
   * @param {Object} spec
   * @param {string} spec.id
   * @param {'horizontal' | 'vertical' | 'junction'} [spec.type]
   * @param {number} [spec.x1]
   * @param {number} [spec.y1]
   * @param {number} [spec.x2]
   * @param {number} [spec.y2]
   * @param {number} [spec.x]
   * @param {number} [spec.y]
   * @param {number} [spec.railWidth]
   * @param {number} [spec.grooveWidth]
   * @param {number} [spec.junctionRadius]
   * @param {boolean} [spec.isSwitchGate]
   * @param {'all' | 'horizontal' | 'vertical'} [spec.openAxis]
   * @param {number} [spec.plasterRateMultiplier]
   * @param {string} [spec.zone]
   */
  constructor(spec) {
    if (!spec || !spec.id) {
      throw new Error('RailSegment requires a non-empty id.');
    }

    this.id = String(spec.id);
    this.label = spec.label ? String(spec.label) : formatRailLabel(this.id);
    this.type = inferOrientation(spec);
    this.railWidth = spec.railWidth ?? DEFAULT_RAIL_WIDTH;
    this.grooveWidth = spec.grooveWidth ?? DEFAULT_GROOVE_WIDTH;
    this.junctionRadius = spec.junctionRadius ?? DEFAULT_JUNCTION_RADIUS;
    this.plasterRateMultiplier = spec.plasterRateMultiplier ?? 1;
    this.plasterProgress = spec.plasterProgress ?? 0;
    this.zone = spec.zone || 'center';
    this.obstacles = Array.isArray(spec.obstacles) ? [...spec.obstacles] : [];

    this.isSwitchGate = Boolean(spec.isSwitchGate);
    this.openAxis = spec.openAxis || SWITCH_AXIS.ALL;

    this.connectedIds = new Set(Array.isArray(spec.connectedIds) ? spec.connectedIds : []);
    this.junctionRefs = [];
    this.endCaps = { start: 'cap', end: 'cap' };

    if (this.type === RAIL_ORIENTATION.JUNCTION) {
      const jx = typeof spec.x === 'number' ? spec.x : spec.x1 ?? 0;
      const jy = typeof spec.y === 'number' ? spec.y : spec.y1 ?? 0;
      this.x = jx;
      this.y = jy;
      this.x1 = jx;
      this.y1 = jy;
      this.x2 = jx;
      this.y2 = jy;
      this.length = 0;
    } else if (this.type === RAIL_ORIENTATION.HORIZONTAL) {
      const y = ((spec.y1 ?? 0) + (spec.y2 ?? spec.y1 ?? 0)) * 0.5;
      const rawX1 = spec.x1 ?? 0;
      const rawX2 = spec.x2 ?? rawX1;
      this.x1 = Math.min(rawX1, rawX2);
      this.x2 = Math.max(rawX1, rawX2);
      this.y1 = y;
      this.y2 = y;
      this.x = (this.x1 + this.x2) * 0.5;
      this.y = y;
      this.length = this.x2 - this.x1;
    } else if (this.type === RAIL_ORIENTATION.VERTICAL) {
      const x = ((spec.x1 ?? 0) + (spec.x2 ?? spec.x1 ?? 0)) * 0.5;
      const rawY1 = spec.y1 ?? 0;
      const rawY2 = spec.y2 ?? rawY1;
      this.x1 = x;
      this.x2 = x;
      this.y1 = Math.min(rawY1, rawY2);
      this.y2 = Math.max(rawY1, rawY2);
      this.x = x;
      this.y = (this.y1 + this.y2) * 0.5;
      this.length = this.y2 - this.y1;
    } else {
      throw new Error(`Unsupported rail orientation: "${this.type}"`);
    }
  }

  /**
   * Returns world coordinates along the segment at normalized parameter t in [0, 1].
   * @param {number} t
   * @returns {{ x: number, y: number, t: number }}
   */
  getPointAt(t) {
    const clamped = Math.min(1, Math.max(0, t));
    if (this.type === RAIL_ORIENTATION.JUNCTION || this.length === 0) {
      return { x: this.x, y: this.y, t: 0 };
    }
    return {
      x: this.x1 + (this.x2 - this.x1) * clamped,
      y: this.y1 + (this.y2 - this.y1) * clamped,
      t: clamped,
    };
  }

  /**
   * Projects a world coordinate onto this rail segment and returns normalized t and distance.
   * @param {number} px
   * @param {number} py
   * @returns {{ x: number, y: number, t: number, distance: number }}
   */
  projectPoint(px, py) {
    if (this.type === RAIL_ORIENTATION.JUNCTION || this.length === 0) {
      return {
        x: this.x,
        y: this.y,
        t: 0,
        distance: Math.hypot(px - this.x, py - this.y),
      };
    }

    const dx = this.x2 - this.x1;
    const dy = this.y2 - this.y1;
    const lenSq = dx * dx + dy * dy;
    const rawT = ((px - this.x1) * dx + (py - this.y1) * dy) / lenSq;
    const t = Math.min(1, Math.max(0, rawT));
    const x = this.x1 + dx * t;
    const y = this.y1 + dy * t;
    return {
      x,
      y,
      t,
      distance: Math.hypot(px - x, py - y),
    };
  }

  /**
   * Checks whether a point lies within the interactive rail channel envelope.
   * @param {number} px
   * @param {number} py
   * @param {number} [tolerance]
   * @returns {boolean}
   */
  containsPoint(px, py, tolerance = this.railWidth * 0.75) {
    return this.projectPoint(px, py).distance <= tolerance;
  }

  /**
   * Checks if a junction switch-gate permits passage for the given rail axis.
   * @param {'horizontal' | 'vertical'} axis
   * @returns {boolean}
   */
  allowsAxis(axis) {
    if (!this.isSwitchGate || this.openAxis === SWITCH_AXIS.ALL) {
      return true;
    }
    return this.openAxis === axis;
  }

  /**
   * Toggles switch-gate orientation between horizontal and vertical (when applicable).
   */
  toggleSwitchAxis() {
    if (!this.isSwitchGate) {
      return this.openAxis;
    }
    this.openAxis =
      this.openAxis === SWITCH_AXIS.HORIZONTAL
        ? SWITCH_AXIS.VERTICAL
        : SWITCH_AXIS.HORIZONTAL;
    return this.openAxis;
  }

  /**
   * Renders a single segment across all five brass/plaster passes.
   * Prefer RailNetwork.render(ctx) when drawing interconnected segments.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    this.renderPass(ctx, 'shadow');
    this.renderPass(ctx, 'brassOuter');
    this.renderPass(ctx, 'grooveWall');
    this.renderPass(ctx, 'groove');
    this.renderPass(ctx, 'hardware');
  }

  /**
   * Renders a specific architectural layer pass for seamless multi-rail composition.
   * @param {CanvasRenderingContext2D} ctx
   * @param {'shadow' | 'brassOuter' | 'grooveWall' | 'groove' | 'hardware'} pass
   */
  renderPass(ctx, pass) {
    if (this.type === RAIL_ORIENTATION.JUNCTION) {
      this._renderJunctionPass(ctx, pass);
      return;
    }
    this._renderLinearPass(ctx, pass);
  }

  _renderLinearPass(ctx, pass) {
    const isH = this.type === RAIL_ORIENTATION.HORIZONTAL;
    const halfW = this.railWidth * 0.5;
    const halfGroove = this.grooveWidth * 0.5;
    const startPad = this.endCaps.start === 'cap' ? halfW * 0.45 : 0;
    const endPad = this.endCaps.end === 'cap' ? halfW * 0.45 : 0;
    const x0 = isH ? this.x1 - startPad : this.x - halfW;
    const y0 = isH ? this.y - halfW : this.y1 - startPad;
    const w = isH ? this.length + startPad + endPad : this.railWidth;
    const h = isH ? this.railWidth : this.length + startPad + endPad;

    ctx.save();

    if (pass === 'shadow') {
      ctx.fillStyle = RAIL_COLORS.shadow;
      ctx.fillRect(x0 + 2, y0 + 5, w, h + 1);

      ctx.fillStyle = RAIL_COLORS.ironBacking;
      ctx.fillRect(x0 - 2, y0 - 2, w + 4, h + 4);
      ctx.restore();
      return;
    }

    if (pass === 'brassOuter') {
      const grad = isH
        ? ctx.createLinearGradient(0, y0, 0, y0 + h)
        : ctx.createLinearGradient(x0, 0, x0 + w, 0);
      grad.addColorStop(0, RAIL_COLORS.brassLight);
      grad.addColorStop(0.28, RAIL_COLORS.brassMid);
      grad.addColorStop(0.76, RAIL_COLORS.brassDark);
      grad.addColorStop(1, RAIL_COLORS.brassLight);

      ctx.fillStyle = grad;
      ctx.fillRect(x0, y0, w, h);

      // Subtle bevel edge lines along outer brass rails.
      ctx.strokeStyle = 'rgba(255, 245, 210, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (isH) {
        ctx.moveTo(x0, y0 + 1.5);
        ctx.lineTo(x0 + w, y0 + 1.5);
      } else {
        ctx.moveTo(x0 + 1.5, y0);
        ctx.lineTo(x0 + 1.5, y0 + h);
      }
      ctx.stroke();

      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x0, y0, w, h);
      ctx.restore();
      return;
    }

    if (pass === 'grooveWall') {
      const gx = isH ? this.x1 : this.x - halfGroove;
      const gy = isH ? this.y - halfGroove : this.y1;
      const gw = isH ? this.length : this.grooveWidth;
      const gh = isH ? this.grooveWidth : this.length;

      ctx.fillStyle = RAIL_COLORS.grooveWall;
      ctx.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
      ctx.restore();
      return;
    }

    if (pass === 'groove') {
      const gx = isH ? this.x1 : this.x - halfGroove;
      const gy = isH ? this.y - halfGroove : this.y1;
      const gw = isH ? this.length : this.grooveWidth;
      const gh = isH ? this.grooveWidth : this.length;

      const plasterGrad = isH
        ? ctx.createLinearGradient(0, gy, 0, gy + gh)
        : ctx.createLinearGradient(gx, 0, gx + gw, 0);
      plasterGrad.addColorStop(0, RAIL_COLORS.groovePlasterBottom);
      plasterGrad.addColorStop(0.45, RAIL_COLORS.groovePlasterTop);
      plasterGrad.addColorStop(1, RAIL_COLORS.groovePlasterBottom);

      ctx.fillStyle = plasterGrad;
      ctx.fillRect(gx, gy, gw, gh);

      // Subtle brass guide wire and rhythmic spacing tick marks along channel floor.
      ctx.strokeStyle = RAIL_COLORS.grooveGuide;
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(this.x1, this.y1);
      ctx.lineTo(this.x2, this.y2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = 'rgba(56, 40, 26, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let d = 36; d < this.length - 20; d += 48) {
        if (isH) {
          ctx.moveTo(this.x1 + d, this.y - halfGroove + 1);
          ctx.lineTo(this.x1 + d, this.y - halfGroove + 3.5);
          ctx.moveTo(this.x1 + d, this.y + halfGroove - 1);
          ctx.lineTo(this.x1 + d, this.y + halfGroove - 3.5);
        } else {
          ctx.moveTo(this.x - halfGroove + 1, this.y1 + d);
          ctx.lineTo(this.x - halfGroove + 3.5, this.y1 + d);
          ctx.moveTo(this.x + halfGroove - 1, this.y1 + d);
          ctx.lineTo(this.x + halfGroove - 3.5, this.y1 + d);
        }
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (pass === 'hardware') {
      // Brass end-stop caps at unconnected rail terminations.
      if (this.endCaps.start === 'cap') {
        this._drawEndCap(ctx, this.x1, this.y1, isH ? -1 : 0, isH ? 0 : -1);
      }
      if (this.endCaps.end === 'cap') {
        this._drawEndCap(ctx, this.x2, this.y2, isH ? 1 : 0, isH ? 0 : 1);
      }

      // Rivets along outer brass rail flanges.
      const flangeOffset = halfW - 3.5;
      for (let d = 48; d < this.length - 36; d += 96) {
        if (isH) {
          drawRivet(ctx, this.x1 + d, this.y - flangeOffset, 2.1);
          drawRivet(ctx, this.x1 + d, this.y + flangeOffset, 2.1);
        } else {
          drawRivet(ctx, this.x - flangeOffset, this.y1 + d, 2.1);
          drawRivet(ctx, this.x + flangeOffset, this.y1 + d, 2.1);
        }
      }

      // Pre-hardened stone obstacle blocks sealing segments of the rail.
      if (Array.isArray(this.obstacles) && this.obstacles.length > 0) {
        for (const obs of this.obstacles) {
          this._drawObstacleBlock(ctx, obs, isH);
        }
      }
      ctx.restore();
    }
  }

  _drawObstacleBlock(ctx, obs, isH) {
    const minT = Math.min(1, Math.max(0, obs.minT ?? 0));
    const maxT = Math.min(1, Math.max(0, obs.maxT ?? 0));
    if (maxT <= minT || this.length <= 0) {
      return;
    }

    const blockThickness = this.railWidth - 4;
    const halfT = blockThickness * 0.5;
    const startPx = minT * this.length;
    const spanPx = (maxT - minT) * this.length;
    const bx = isH ? this.x1 + startPx : this.x - halfT;
    const by = isH ? this.y - halfT : this.y1 + startPx;
    const bw = isH ? spanPx : blockThickness;
    const bh = isH ? blockThickness : spanPx;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 15, 10, 0.35)';
    ctx.fillRect(bx + 2, by + 3, bw, bh);

    const stoneGrad = isH
      ? ctx.createLinearGradient(0, by, 0, by + bh)
      : ctx.createLinearGradient(bx, 0, bx + bw, 0);
    stoneGrad.addColorStop(0, '#8d8476');
    stoneGrad.addColorStop(0.5, '#6d665b');
    stoneGrad.addColorStop(1, '#4c463d');

    ctx.fillStyle = stoneGrad;
    ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = '#2a2219';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, by, bw, bh);

    // Chiseled fracture marks indicating solid stone lockout.
    ctx.strokeStyle = 'rgba(34, 26, 19, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    if (isH) {
      ctx.moveTo(bx + bw * 0.25, by + 3);
      ctx.lineTo(bx + bw * 0.45, by + bh * 0.55);
      ctx.lineTo(bx + bw * 0.38, by + bh - 3);
      ctx.moveTo(bx + bw * 0.72, by + 4);
      ctx.lineTo(bx + bw * 0.6, by + bh - 4);
    } else {
      ctx.moveTo(bx + 3, by + bh * 0.28);
      ctx.lineTo(bx + bw * 0.55, by + bh * 0.48);
      ctx.lineTo(bx + bw - 3, by + bh * 0.38);
      ctx.moveTo(bx + 4, by + bh * 0.72);
      ctx.lineTo(bx + bw - 4, by + bh * 0.62);
    }
    ctx.stroke();

    // Inner brass clamp rim on the exposed face.
    ctx.fillStyle = RAIL_COLORS.brassMid;
    if (isH) {
      if (minT > 0.01) ctx.fillRect(bx - 2, by - 1, 4, bh + 2);
      if (maxT < 0.99) ctx.fillRect(bx + bw - 2, by - 1, 4, bh + 2);
    } else {
      if (minT > 0.01) ctx.fillRect(bx - 1, by - 2, bw + 2, 4);
      if (maxT < 0.99) ctx.fillRect(bx - 1, by + bh - 2, bw + 2, 4);
    }
    ctx.restore();
  }

  _drawEndCap(ctx, ex, ey, dirX, dirY) {
    const isH = dirX !== 0;
    const capThickness = 9;
    const capSpan = this.railWidth + 6;
    const cx = ex + dirX * (capThickness * 0.5 + 1);
    const cy = ey + dirY * (capThickness * 0.5 + 1);
    const w = isH ? capThickness : capSpan;
    const h = isH ? capSpan : capThickness;

    ctx.save();
    ctx.fillStyle = RAIL_COLORS.brassMid;
    ctx.fillRect(cx - w * 0.5, cy - h * 0.5, w, h);
    ctx.strokeStyle = RAIL_COLORS.brassRim;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - w * 0.5, cy - h * 0.5, w, h);

    if (isH) {
      drawRivet(ctx, cx, cy - 8, 2);
      drawRivet(ctx, cx, cy + 8, 2);
    } else {
      drawRivet(ctx, cx - 8, cy, 2);
      drawRivet(ctx, cx + 8, cy, 2);
    }
    ctx.restore();
  }

  _renderJunctionPass(ctx, pass) {
    const r = this.junctionRadius;
    const halfGroove = this.grooveWidth * 0.5;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (pass === 'shadow') {
      ctx.fillStyle = RAIL_COLORS.shadow;
      ctx.beginPath();
      ctx.arc(2, 5, r + 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = RAIL_COLORS.ironBacking;
      ctx.beginPath();
      ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (pass === 'brassOuter') {
      const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 3, 0, 0, r);
      grad.addColorStop(0, RAIL_COLORS.brassLight);
      grad.addColorStop(0.55, RAIL_COLORS.brassMid);
      grad.addColorStop(1, RAIL_COLORS.brassDark);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (pass === 'grooveWall') {
      const chamberR = halfGroove + 3;
      ctx.fillStyle = RAIL_COLORS.grooveWall;
      ctx.beginPath();
      ctx.arc(0, 0, chamberR + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (pass === 'groove') {
      // Open recessed plaster junction chamber seamlessly connecting intersecting rails.
      const chamberR = halfGroove + 3;
      ctx.fillStyle = RAIL_COLORS.groovePlasterTop;
      ctx.beginPath();
      ctx.arc(0, 0, chamberR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (pass === 'hardware') {
      // Ornate junction collar ring and four diagonal corner rivets.
      ctx.strokeStyle = 'rgba(240, 211, 139, 0.52)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3.5, 0, Math.PI * 2);
      ctx.stroke();

      const rivetDist = r - 4.5;
      for (let i = 0; i < 4; i += 1) {
        const angle = Math.PI * 0.25 + (i * Math.PI) / 2;
        drawRivet(ctx, Math.cos(angle) * rivetDist, Math.sin(angle) * rivetDist, 2.0);
      }

      // Optional switch-gate indicator paddles for Level 5+ gated intersections.
      if (this.isSwitchGate) {
        this._drawSwitchGateOverlay(ctx, halfGroove);
      }

      ctx.restore();
    }
  }

  _drawSwitchGateOverlay(ctx, halfGroove) {
    const gateW = 4;
    const gateL = this.grooveWidth + 2;

    ctx.save();
    if (this.openAxis === SWITCH_AXIS.HORIZONTAL) {
      // Block vertical entry gates visually with warm bronze/terracotta bars.
      ctx.fillStyle = RAIL_COLORS.switchClosed;
      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1;
      for (const sy of [-halfGroove - 5, halfGroove + 1]) {
        ctx.fillRect(-gateL * 0.5, sy, gateL, gateW);
        ctx.strokeRect(-gateL * 0.5, sy, gateL, gateW);
      }
    } else if (this.openAxis === SWITCH_AXIS.VERTICAL) {
      // Block horizontal entry gates visually.
      ctx.fillStyle = RAIL_COLORS.switchClosed;
      ctx.strokeStyle = RAIL_COLORS.brassRim;
      ctx.lineWidth = 1;
      for (const sx of [-halfGroove - 5, halfGroove + 1]) {
        ctx.fillRect(sx, -gateL * 0.5, gateW, gateL);
        ctx.strokeRect(sx, -gateL * 0.5, gateW, gateL);
      }
    }
    ctx.restore();
  }
}

/**
 * Graph and multi-pass renderer for an interconnected network of horizontal,
 * vertical, and junction rail segments.
 */
export class RailNetwork {
  /**
   * @param {Object} [options]
   * @param {Array<Object | RailSegment>} [options.segments]
   * @param {boolean} [options.autoJunctions]
   */
  constructor({ segments = [], autoJunctions = true } = {}) {
    this.segments = [];
    this.segmentMap = new Map();
    this.adjacency = new Map();
    this._orderedSegments = [];
    this._hasSwitchGates = false;
    this._renderCache = null;
    this._renderCacheScale = 0;

    for (const segSpec of segments) {
      this.addSegment(segSpec);
    }

    if (autoJunctions) {
      this.buildAutoJunctions();
    }
    this.rebuildTopology();
  }

  /**
   * Invalidates any cached offscreen rendering of the static rail geometry.
   */
  invalidateCache() {
    this._renderCache = null;
    this._renderCacheScale = 0;
  }

  /**
   * Adds a RailSegment (or raw spec object) to the network.
   * @param {Object | RailSegment} segSpec
   * @returns {RailSegment}
   */
  addSegment(segSpec) {
    const segment = segSpec instanceof RailSegment ? segSpec : new RailSegment(segSpec);
    if (this.segmentMap.has(segment.id)) {
      throw new Error(`Duplicate rail segment id: "${segment.id}"`);
    }
    this.segments.push(segment);
    this.segmentMap.set(segment.id, segment);
    this.adjacency.set(segment.id, new Set(segment.connectedIds));
    this.invalidateCache();
    return segment;
  }

  /**
   * Retrieves a rail segment by id.
   * @param {string} id
   * @returns {RailSegment | null}
   */
  getSegment(id) {
    return this.segmentMap.get(id) || null;
  }

  /**
   * Returns all segments matching a given orientation ('horizontal' | 'vertical' | 'junction').
   * @param {string} type
   * @returns {RailSegment[]}
   */
  getSegmentsByType(type) {
    return this.segments.filter((segment) => segment.type === type);
  }

  /**
   * Automatically inserts junction hubs where horizontal and vertical rails cross or meet
   * if no junction already exists at that intersection coordinate.
   */
  buildAutoJunctions() {
    const horizontals = this.getSegmentsByType(RAIL_ORIENTATION.HORIZONTAL);
    const verticals = this.getSegmentsByType(RAIL_ORIENTATION.VERTICAL);
    const existingJunctions = this.getSegmentsByType(RAIL_ORIENTATION.JUNCTION);

    const hasJunctionAt = (x, y) =>
      existingJunctions.some((j) => Math.hypot(j.x - x, j.y - y) <= EPSILON * 2);

    let autoCounter = 1;
    for (const hRail of horizontals) {
      for (const vRail of verticals) {
        const withinX =
          vRail.x >= hRail.x1 - EPSILON && vRail.x <= hRail.x2 + EPSILON;
        const withinY =
          hRail.y >= vRail.y1 - EPSILON && hRail.y <= vRail.y2 + EPSILON;
        if (withinX && withinY && !hasJunctionAt(vRail.x, hRail.y)) {
          let id = `junction-auto-${autoCounter}`;
          while (this.segmentMap.has(id)) {
            autoCounter += 1;
            id = `junction-auto-${autoCounter}`;
          }
          autoCounter += 1;
          const junction = this.addSegment({
            id,
            type: RAIL_ORIENTATION.JUNCTION,
            x: vRail.x,
            y: hRail.y,
          });
          existingJunctions.push(junction);
        }
      }
    }
  }

  /**
   * Recomputes segment adjacency, junction anchor parameters, and open/capped rail ends.
   */
  rebuildTopology() {
    for (const segment of this.segments) {
      segment.junctionRefs = [];
      segment.endCaps = { start: 'cap', end: 'cap' };
      this.adjacency.set(segment.id, new Set(segment.connectedIds));
    }

    const linearRails = this.segments.filter(
      (s) => s.type === RAIL_ORIENTATION.HORIZONTAL || s.type === RAIL_ORIENTATION.VERTICAL
    );
    const junctions = this.getSegmentsByType(RAIL_ORIENTATION.JUNCTION);

    const link = (aId, bId) => {
      if (aId === bId) return;
      this.adjacency.get(aId)?.add(bId);
      this.adjacency.get(bId)?.add(aId);
      this.segmentMap.get(aId)?.connectedIds.add(bId);
      this.segmentMap.get(bId)?.connectedIds.add(aId);
    };

    // Connect linear rails with junctions lying on them.
    for (const rail of linearRails) {
      for (const junction of junctions) {
        const proj = rail.projectPoint(junction.x, junction.y);
        if (proj.distance <= EPSILON * 2) {
          link(rail.id, junction.id);
          rail.junctionRefs.push({ junctionId: junction.id, t: proj.t, x: junction.x, y: junction.y });

          if (Math.hypot(junction.x - rail.x1, junction.y - rail.y1) <= EPSILON * 2) {
            rail.endCaps.start = 'junction';
          }
          if (Math.hypot(junction.x - rail.x2, junction.y - rail.y2) <= EPSILON * 2) {
            rail.endCaps.end = 'junction';
          }
        }
      }
      rail.junctionRefs.sort((a, b) => a.t - b.t);
    }

    // Link linear rails that share a junction directly as traversal neighbors.
    for (const junction of junctions) {
      const attached = [...(this.adjacency.get(junction.id) || [])];
      for (let i = 0; i < attached.length; i += 1) {
        for (let j = i + 1; j < attached.length; j += 1) {
          link(attached[i], attached[j]);
        }
      }
    }

    // Connect collinear or touching endpoints directly even if no explicit junction sits there.
    for (let i = 0; i < linearRails.length; i += 1) {
      for (let j = i + 1; j < linearRails.length; j += 1) {
        const a = linearRails[i];
        const b = linearRails[j];
        const ptsA = [
          { x: a.x1, y: a.y1, end: 'start' },
          { x: a.x2, y: a.y2, end: 'end' },
        ];
        const ptsB = [
          { x: b.x1, y: b.y1, end: 'start' },
          { x: b.x2, y: b.y2, end: 'end' },
        ];
        for (const pa of ptsA) {
          for (const pb of ptsB) {
            if (Math.hypot(pa.x - pb.x, pa.y - pb.y) <= EPSILON * 2) {
              link(a.id, b.id);
              a.endCaps[pa.end] = 'junction';
              b.endCaps[pb.end] = 'junction';
            }
          }
        }
      }
    }

    this._orderedSegments = [...linearRails, ...junctions];
    this._hasSwitchGates = junctions.some((j) => j.isSwitchGate);
    this.invalidateCache();
  }

  /**
   * Returns connected segment ids for a given segment id.
   * @param {string} segmentId
   * @returns {string[]}
   */
  getConnectedIds(segmentId) {
    return [...(this.adjacency.get(segmentId) || [])];
  }

  /**
   * Returns whether two segments are connected (respecting switch-gate junctions if any).
   * @param {string} fromId
   * @param {string} toId
   * @returns {boolean}
   */
  canTraverse(fromId, toId) {
    const neighbors = this.adjacency.get(fromId);
    if (!neighbors || !neighbors.has(toId)) {
      return false;
    }

    const fromSeg = this.getSegment(fromId);
    const toSeg = this.getSegment(toId);
    if (!fromSeg || !toSeg) {
      return false;
    }

    if (fromSeg.type === RAIL_ORIENTATION.JUNCTION && toSeg.type !== RAIL_ORIENTATION.JUNCTION) {
      return fromSeg.allowsAxis(toSeg.type);
    }
    if (toSeg.type === RAIL_ORIENTATION.JUNCTION && fromSeg.type !== RAIL_ORIENTATION.JUNCTION) {
      return toSeg.allowsAxis(fromSeg.type);
    }

    // Direct linear-to-linear traversal across an intermediate switch-gate junction.
    if (
      fromSeg.type !== RAIL_ORIENTATION.JUNCTION &&
      toSeg.type !== RAIL_ORIENTATION.JUNCTION &&
      fromSeg.type !== toSeg.type
    ) {
      for (const ref of fromSeg.junctionRefs) {
        const j = this.getSegment(ref.junctionId);
        if (j && this.adjacency.get(j.id)?.has(toId)) {
          if (!j.allowsAxis(fromSeg.type) || !j.allowsAxis(toSeg.type)) {
            return false;
          }
        }
      }
    }

    return true;
  }

  /**
   * Finds the closest point across the rail network to world coordinate (px, py).
   * @param {number} px
   * @param {number} py
   * @param {number} [maxDistance]
   * @returns {{ segment: RailSegment, t: number, x: number, y: number, distance: number } | null}
   */
  findNearestPoint(px, py, maxDistance = Infinity) {
    let best = null;
    for (const segment of this.segments) {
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
    return best;
  }

  /**
   * Renders the entire interconnected rail network using five layered passes,
   * caching static geometry offscreen for lightweight 60 FPS frame budgets.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [dpr]
   */
  render(ctx, dpr = 1) {
    if (this.segments.length === 0) {
      return;
    }

    const ordered = this._orderedSegments.length > 0 ? this._orderedSegments : this.segments;
    if (!this._hasSwitchGates && typeof ctx.drawImage === 'function') {
      const targetScale = Math.min(2, Math.max(1, Math.ceil(dpr || 1)));
      if (this._ensureRenderCache(targetScale, ordered)) {
        ctx.drawImage(this._renderCache, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
        return;
      }
    }

    this._renderOrderedPasses(ctx, ordered);
  }

  _ensureRenderCache(scale, ordered) {
    if (this._renderCache && this._renderCacheScale === scale) {
      return true;
    }
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
      return false;
    }
    const cacheCanvas = document.createElement('canvas');
    cacheCanvas.width = LOGICAL_WIDTH * scale;
    cacheCanvas.height = LOGICAL_HEIGHT * scale;
    const offCtx = cacheCanvas.getContext('2d');
    if (!offCtx) {
      return false;
    }

    offCtx.save();
    offCtx.scale(scale, scale);
    this._renderOrderedPasses(offCtx, ordered);
    offCtx.restore();

    this._renderCache = cacheCanvas;
    this._renderCacheScale = scale;
    return true;
  }

  _renderOrderedPasses(ctx, ordered) {
    for (const pass of ['shadow', 'brassOuter', 'grooveWall', 'groove', 'hardware']) {
      for (const segment of ordered) {
        segment.renderPass(ctx, pass);
      }
    }
  }
}
