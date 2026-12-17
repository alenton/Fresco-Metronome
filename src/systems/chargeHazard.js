import { NODE_CHARGE } from '../entities/Node.js';
import { RAIL_ORIENTATION, formatRailLabel } from '../entities/Rail.js';

const RAIL_TOUCH_EPSILON_PX = 2.5;
const WARNING_DIRECT_DISTANCE_PX = 165;
const WARNING_PATH_DISTANCE_PX = 215;
const WARNING_JUNCTION_PROXIMITY_PX = 95;
const DISCHARGE_DURATION_SEC = 0.48;

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getChargeLabel(charge) {
  return charge === NODE_CHARGE.POSITIVE ? '+ Sun-Gold' : '- Lapis-Cobalt';
}

function buildCrackPaths(cx, cy, seed) {
  const rng = createRng(seed);
  const paths = [];
  const count = 9;
  for (let i = 0; i < count; i += 1) {
    const baseAngle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const segments = [];
    let px = cx;
    let py = cy;
    const steps = 4;
    for (let s = 0; s < steps; s += 1) {
      const len = 18 + rng() * 24;
      const ang = baseAngle + (rng() - 0.5) * 0.55;
      px += Math.cos(ang) * len;
      py += Math.sin(ang) * len;
      segments.push({ x: px, y: py });
    }
    paths.push(segments);
  }
  return paths;
}

function drawJaggedBolt(ctx, x1, y1, x2, y2, jitterAmp, seed, colors) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    return;
  }

  const nx = -dy / dist;
  const ny = dx / dist;
  const steps = Math.max(4, Math.min(14, Math.floor(dist / 18)));
  const rng = createRng(seed);

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const taper = Math.sin(t * Math.PI);
      const offset = (rng() - 0.5) * 2 * jitterAmp * taper;
      ctx.lineTo(x1 + dx * t + nx * offset, y1 + dy * t + ny * offset);
    }
    ctx.lineTo(x2, y2);
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.strokeStyle = colors.outer;
  ctx.lineWidth = colors.outerWidth;
  trace();
  ctx.stroke();

  ctx.strokeStyle = colors.core;
  ctx.lineWidth = colors.coreWidth;
  trace();
  ctx.stroke();
  ctx.restore();
}

/**
 * Enforces the Same-Charge Rail Rule:
 * - Emits warning arcs when identically charged nodes are adjacent across connected rails or close proximity.
 * - Triggers a shattering discharge sequence and Game Over fail state when identical nodes enter
 *   or touch the same rail segment simultaneously.
 */
export class ChargeHazardSystem {
  /**
   * @param {Object} [options]
   * @param {(violation: Object) => void} [options.onShortCircuit]
   */
  constructor({ onShortCircuit = null } = {}) {
    this.onShortCircuit = onShortCircuit;
    this.warningArcs = [];
    this.activeDischarge = null;
    this.lastViolation = null;
    this._sweptTouches = [];
    this._notifiedShortCircuit = false;
  }

  /**
   * Clears warning arcs, discharge state, and swept junction buffers.
   */
  reset() {
    this.warningArcs = [];
    this.activeDischarge = null;
    this.lastViolation = null;
    this._sweptTouches = [];
    this._notifiedShortCircuit = false;
  }

  /**
   * Returns true while a shattering short-circuit discharge animation is playing out.
   */
  isDischarging() {
    return Boolean(this.activeDischarge && this.activeDischarge.elapsed < this.activeDischarge.duration);
  }

  /**
   * Returns current screen-shake offset in logical pixels while discharging.
   * @returns {{ x: number, y: number }}
   */
  getShakeOffset() {
    if (!this.isDischarging()) {
      return { x: 0, y: 0 };
    }
    const { elapsed, duration } = this.activeDischarge;
    const progress = elapsed / duration;
    const mag = (1 - progress) * 6.5;
    const t = elapsed * 68;
    return {
      x: Math.sin(t * 1.7) * mag,
      y: Math.cos(t * 2.3) * mag,
    };
  }

  /**
   * Records a node movement step so fast drag movements cannot tunnel past a shared junction
   * touching another identical-charge node's rail.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {{ fromRailId: string, fromT: number, toRailId: string, toT: number }} moveInfo
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   */
  recordNodeMove(node, moveInfo, railNetwork) {
    if (!node || !moveInfo || !railNetwork) {
      return;
    }

    const legs =
      Array.isArray(moveInfo.legs) && moveInfo.legs.length > 0
        ? moveInfo.legs
        : moveInfo.fromRailId === moveInfo.toRailId
          ? [{ railId: moveInfo.fromRailId, fromT: moveInfo.fromT, toT: moveInfo.toT }]
          : [];

    for (const leg of legs) {
      const seg = railNetwork.getSegment(leg.railId);
      if (!seg) {
        continue;
      }

      if (leg.railId !== node.railId) {
        const pt = seg.getPointAt((leg.fromT + leg.toT) * 0.5);
        this._sweptTouches.push({
          nodeId: node.id,
          touchedRailId: seg.id,
          x: pt.x,
          y: pt.y,
        });
      }

      if (!Array.isArray(seg.junctionRefs)) {
        continue;
      }
      const minT = Math.min(leg.fromT, leg.toT);
      const maxT = Math.max(leg.fromT, leg.toT);
      for (const jRef of seg.junctionRefs) {
        if (jRef.t >= minT - 1e-4 && jRef.t <= maxT + 1e-4) {
          const connectedIds = railNetwork.getConnectedIds(jRef.junctionId);
          for (const cid of connectedIds) {
            if (cid !== seg.id) {
              this._sweptTouches.push({
                nodeId: node.id,
                touchedRailId: cid,
                x: jRef.x,
                y: jRef.y,
              });
            }
          }
        }
      }
    }
  }

  /**
   * Advances discharge timer or scans the board for adjacent warnings & same-rail violations.
   * @param {number} dt
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   * @returns {Object | null} Violation object if a short-circuit started or finished.
   */
  update(dt, railNetwork, nodes) {
    if (this.activeDischarge) {
      this.activeDischarge.elapsed += dt;
      if (
        this.activeDischarge.elapsed >= this.activeDischarge.duration &&
        !this._notifiedShortCircuit
      ) {
        this._notifiedShortCircuit = true;
        if (typeof this.onShortCircuit === 'function') {
          this.onShortCircuit(this.lastViolation);
        }
      }
      return this.lastViolation;
    }

    return this.evaluate(railNetwork, nodes);
  }

  /**
   * Immediately evaluates same-charge adjacency warnings and rail collisions.
   * @param {import('../entities/Rail.js').RailNetwork} railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} nodes
   * @returns {Object | null} Violation details if a short-circuit triggered.
   */
  evaluate(railNetwork, nodes) {
    if (this.activeDischarge || !railNetwork || !Array.isArray(nodes)) {
      this._sweptTouches = [];
      return this.lastViolation;
    }

    this.warningArcs = [];
    const swept = this._sweptTouches;
    this._sweptTouches = [];

    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        if (!a.sharesPolarityWith(b)) {
          continue;
        }

        const violation = this._detectPairViolation(a, b, railNetwork, swept);
        if (violation) {
          this._beginDischarge(violation);
          return violation;
        }

        const warning = this._detectPairWarning(a, b, railNetwork);
        if (warning) {
          this.warningArcs.push(warning);
        }
      }
    }

    return null;
  }

  _detectPairViolation(a, b, railNetwork, swept) {
    if (!a.railId || !b.railId) {
      return null;
    }

    if (a.railId === b.railId) {
      return this._makeViolation(
        a,
        b,
        a.railId,
        'occupy',
        (a.x + b.x) * 0.5,
        (a.y + b.y) * 0.5,
        railNetwork
      );
    }

    const segA = railNetwork.getSegment(a.railId);
    const segB = railNetwork.getSegment(b.railId);

    if (segB && segB.type !== RAIL_ORIENTATION.JUNCTION) {
      const projA = segB.projectPoint(a.x, a.y);
      if (projA.distance <= RAIL_TOUCH_EPSILON_PX) {
        return this._makeViolation(a, b, segB.id, 'touch', a.x, a.y, railNetwork);
      }
    }

    if (segA && segA.type !== RAIL_ORIENTATION.JUNCTION) {
      const projB = segA.projectPoint(b.x, b.y);
      if (projB.distance <= RAIL_TOUCH_EPSILON_PX) {
        return this._makeViolation(a, b, segA.id, 'touch', b.x, b.y, railNetwork);
      }
    }

    for (const s of swept) {
      if (s.nodeId === a.id && s.touchedRailId === b.railId) {
        return this._makeViolation(a, b, b.railId, 'touch', s.x, s.y, railNetwork);
      }
      if (s.nodeId === b.id && s.touchedRailId === a.railId) {
        return this._makeViolation(a, b, a.railId, 'touch', s.x, s.y, railNetwork);
      }
    }

    const directDist = Math.hypot(a.x - b.x, a.y - b.y);
    if (directDist <= a.radius + b.radius - 2) {
      return this._makeViolation(
        a,
        b,
        a.railId,
        'contact',
        (a.x + b.x) * 0.5,
        (a.y + b.y) * 0.5,
        railNetwork
      );
    }

    return null;
  }

  _makeViolation(nodeA, nodeB, railId, kind, contactX, contactY, railNetwork = null) {
    const label = getChargeLabel(nodeA.charge);
    const chargeSymbol = nodeA.charge === NODE_CHARGE.POSITIVE ? '+' : '-';
    const seg = railNetwork ? railNetwork.getSegment(railId) : null;
    const railLabel = seg ? seg.label : formatRailLabel(railId);
    const slotA = nodeA.slotNumber ? `#${nodeA.slotNumber}` : nodeA.id;
    const slotB = nodeB.slotNumber ? `#${nodeB.slotNumber}` : nodeB.id;

    let cause;
    if (kind === 'contact') {
      cause = `Identical ${chargeSymbol} Charges Collided on ${railLabel}`;
    } else if (kind === 'touch') {
      cause = `Identical ${chargeSymbol} Charges Touched ${railLabel}`;
    } else {
      cause = `Identical ${chargeSymbol} Charges Shared ${railLabel}`;
    }

    const detail = `Tiles ${slotA} & ${slotB} (${label}) entered the same brass rail track.`;
    const advice =
      'Tip: Park one same-polarity tile on an empty bridge or spur before routing the second across.';
    const reason = `Short-circuit! ${cause} (${slotA} & ${slotB}).`;

    return {
      type: 'shortCircuit',
      nodeA,
      nodeB,
      charge: nodeA.charge,
      chargeSymbol,
      railId,
      railLabel,
      kind,
      contactX,
      contactY,
      headline: 'SHORT-CIRCUIT DISCHARGE',
      cause,
      detail,
      advice,
      reason,
    };
  }

  _beginDischarge(violation) {
    this.warningArcs = [];
    this.lastViolation = violation;
    violation.nodeA.isShortCircuited = true;
    violation.nodeB.isShortCircuited = true;
    violation.nodeA.isDragging = false;
    violation.nodeB.isDragging = false;

    this.activeDischarge = {
      ...violation,
      elapsed: 0,
      duration: DISCHARGE_DURATION_SEC,
      cracks: buildCrackPaths(
        violation.contactX,
        violation.contactY,
        Math.round(violation.contactX * 13 + violation.contactY * 7)
      ),
    };
  }

  _detectPairWarning(a, b, railNetwork) {
    const directDist = Math.hypot(a.x - b.x, a.y - b.y);
    const segA = railNetwork.getSegment(a.railId);
    const segB = railNetwork.getSegment(b.railId);
    if (!segA || !segB) {
      return null;
    }

    // Find shared junction if the two occupied segments are directly adjacent.
    let sharedJunction = null;
    if (segA.junctionRefs && segB.junctionRefs) {
      for (const jA of segA.junctionRefs) {
        const matchB = segB.junctionRefs.find((jB) => jB.junctionId === jA.junctionId);
        if (matchB && railNetwork.canTraverse(segA.id, segB.id)) {
          const distA = Math.hypot(a.x - jA.x, a.y - jA.y);
          const distB = Math.hypot(b.x - jA.x, b.y - jA.y);
          const minEndpointDist = Math.min(distA, distB);
          const pathDist = distA + distB;
          if (!sharedJunction || pathDist < sharedJunction.pathDist) {
            sharedJunction = {
              x: jA.x,
              y: jA.y,
              pathDist,
              minEndpointDist,
            };
          }
        }
      }
    }

    if (
      sharedJunction &&
      (sharedJunction.pathDist <= WARNING_PATH_DISTANCE_PX ||
        sharedJunction.minEndpointDist <= WARNING_JUNCTION_PROXIMITY_PX)
    ) {
      const pathSeverity = 1 - sharedJunction.pathDist / WARNING_PATH_DISTANCE_PX;
      const proxSeverity = 1 - sharedJunction.minEndpointDist / WARNING_JUNCTION_PROXIMITY_PX;
      const severity = Math.min(1, Math.max(0.2, pathSeverity, proxSeverity));
      return {
        nodeA: a,
        nodeB: b,
        charge: a.charge,
        junctionPoint: { x: sharedJunction.x, y: sharedJunction.y },
        severity,
      };
    }

    if (directDist <= WARNING_DIRECT_DISTANCE_PX) {
      const severity = Math.min(
        1,
        Math.max(0.18, 1 - directDist / WARNING_DIRECT_DISTANCE_PX)
      );
      return {
        nodeA: a,
        nodeB: b,
        charge: a.charge,
        junctionPoint: null,
        severity,
      };
    }

    return null;
  }

  /**
   * Renders active adjacent warning arcs and shattering short-circuit discharge visuals.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  render(ctx, elapsed = 0) {
    this.renderWarnings(ctx, elapsed);
    this.renderDischarge(ctx, elapsed);
  }

  /**
   * Renders warning arcs and threatened junction rings beneath node tile faces.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  renderWarnings(ctx, elapsed = 0) {
    if (this.warningArcs.length === 0) {
      return;
    }

    const flickerStep = Math.floor(elapsed * 24);
    for (let i = 0; i < this.warningArcs.length; i += 1) {
      const arc = this.warningArcs[i];
      const isPos = arc.charge === NODE_CHARGE.POSITIVE;
      const colors = isPos
        ? {
            outer: `rgba(255, 118, 42, ${(0.38 + arc.severity * 0.4).toFixed(3)})`,
            core: `rgba(255, 240, 178, ${(0.65 + arc.severity * 0.32).toFixed(3)})`,
            outerWidth: 5 + arc.severity * 3,
            coreWidth: 1.8,
          }
        : {
            outer: `rgba(74, 172, 255, ${(0.38 + arc.severity * 0.4).toFixed(3)})`,
            core: `rgba(222, 246, 255, ${(0.65 + arc.severity * 0.32).toFixed(3)})`,
            outerWidth: 5 + arc.severity * 3,
            coreWidth: 1.8,
          };

      const seedBase = flickerStep * 97 + i * 31;
      const jitter = 7 + arc.severity * 9;

      if (arc.junctionPoint) {
        const jx = arc.junctionPoint.x;
        const jy = arc.junctionPoint.y;

        drawJaggedBolt(ctx, arc.nodeA.x, arc.nodeA.y, jx, jy, jitter, seedBase, colors);
        drawJaggedBolt(ctx, jx, jy, arc.nodeB.x, arc.nodeB.y, jitter, seedBase + 13, colors);

        // Pulsing danger halo right on the threatened junction hub.
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 14);
        ctx.save();
        ctx.strokeStyle = isPos
          ? `rgba(255, 110, 48, ${(0.45 + pulse * 0.35).toFixed(3)})`
          : `rgba(92, 188, 255, ${(0.45 + pulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(jx, jy, 17 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        drawJaggedBolt(
          ctx,
          arc.nodeA.x,
          arc.nodeA.y,
          arc.nodeB.x,
          arc.nodeB.y,
          jitter,
          seedBase,
          colors
        );
      }
    }
  }

  /**
   * Renders shattering cracks and high-energy short-circuit discharge bolts over tiles.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   */
  renderDischarge(ctx, elapsed = 0) {
    if (!this.activeDischarge) {
      return;
    }

    const d = this.activeDischarge;
    const progress = Math.min(1, d.elapsed / d.duration);
    const isPos = d.charge === NODE_CHARGE.POSITIVE;
    const flickerSeed = Math.floor(elapsed * 32) * 53;

    // 1. Expanding electrical flash ring at the discharge contact point.
    ctx.save();
    const flashRadius = 18 + progress * 110;
    const flashAlpha = Math.max(0, 1 - progress * 0.85);
    const grad = ctx.createRadialGradient(
      d.contactX,
      d.contactY,
      2,
      d.contactX,
      d.contactY,
      flashRadius
    );
    grad.addColorStop(0, `rgba(255, 252, 232, ${(flashAlpha * 0.85).toFixed(3)})`);
    grad.addColorStop(
      0.4,
      isPos
        ? `rgba(255, 128, 48, ${(flashAlpha * 0.52).toFixed(3)})`
        : `rgba(88, 186, 255, ${(flashAlpha * 0.52).toFixed(3)})`
    );
    grad.addColorStop(1, 'rgba(255, 128, 48, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(d.contactX, d.contactY, flashRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Shattered plaster crack fracture lines radiating from contact point.
    ctx.strokeStyle = 'rgba(32, 22, 16, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const segs of d.cracks) {
      ctx.beginPath();
      ctx.moveTo(d.contactX, d.contactY);
      const visibleCount = Math.max(1, Math.ceil(segs.length * Math.min(1, progress * 2.2)));
      for (let i = 0; i < visibleCount; i += 1) {
        ctx.lineTo(segs[i].x, segs[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 3. Blazing twin arc bolts between the colliding identical nodes.
    const boltColors = isPos
      ? {
          outer: 'rgba(232, 68, 38, 0.78)',
          core: 'rgba(255, 248, 210, 0.96)',
          outerWidth: 9,
          coreWidth: 3,
        }
      : {
          outer: 'rgba(56, 152, 248, 0.78)',
          core: 'rgba(236, 250, 255, 0.96)',
          outerWidth: 9,
          coreWidth: 3,
        };
    drawJaggedBolt(
      ctx,
      d.nodeA.x,
      d.nodeA.y,
      d.nodeB.x,
      d.nodeB.y,
      18,
      flickerSeed,
      boltColors
    );
    drawJaggedBolt(
      ctx,
      d.nodeA.x,
      d.nodeA.y,
      d.nodeB.x,
      d.nodeB.y,
      14,
      flickerSeed + 19,
      boltColors
    );
  }
}
