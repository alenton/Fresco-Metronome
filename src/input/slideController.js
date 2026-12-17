import { RAIL_ORIENTATION } from '../entities/Rail.js';

const DEFAULT_KEYBOARD_SPEED = 360;
const POINTER_JUNCTION_CAPTURE_PX = 24;
const KEYBOARD_JUNCTION_ASSIST_PX = 26;
const PERPENDICULAR_PULL_MIN_PX = 10;
const AWAY_FROM_JUNCTION_MIN_PX = 6;
const JUNCTION_HYSTERESIS_PX = 4;

const DIRECTION_BY_KEY = Object.freeze({
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
});

function getSlotIndexFromEvent(event) {
  const code = event.code || '';
  if (code.startsWith('Digit') && code.length === 6) {
    const num = Number(code.slice(5));
    if (num >= 1 && num <= 6) return num - 1;
  }
  if (code.startsWith('Numpad') && code.length === 7) {
    const num = Number(code.slice(6));
    if (num >= 1 && num <= 6) return num - 1;
  }
  const keyNum = Number(event.key);
  if (Number.isInteger(keyNum) && keyNum >= 1 && keyNum <= 6) {
    return keyNum - 1;
  }
  return -1;
}

function clampTargetTForObstacles(segment, fromT, toT) {
  if (!segment || !Array.isArray(segment.obstacles) || segment.obstacles.length === 0) {
    return toT;
  }
  const padT = segment.length > 0 ? Math.min(0.035, 16 / segment.length) : 0;
  let clamped = toT;
  for (const obs of segment.obstacles) {
    const rawMin = Math.min(obs.minT ?? 0, obs.maxT ?? 0);
    const rawMax = Math.max(obs.minT ?? 0, obs.maxT ?? 0);
    const minStop = Math.max(0, rawMin - padT);
    const maxStop = Math.min(1, rawMax + padT);

    if (fromT <= rawMin && clamped > minStop) {
      clamped = Math.min(clamped, Math.min(fromT, minStop) === fromT ? minStop : Math.max(fromT, minStop));
    } else if (fromT >= rawMax && clamped < maxStop) {
      clamped = Math.max(clamped, Math.max(fromT, maxStop) === fromT ? maxStop : Math.min(fromT, maxStop));
    }
  }
  return clamped;
}

/**
 * Manages click/touch dragging and keyboard selection + sliding of ChargedNodes
 * constrained along an interconnected RailNetwork.
 */
export class SlideController {
  /**
   * @param {Object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {import('../core/viewport.js').CanvasViewport} options.viewport
   * @param {import('../entities/Rail.js').RailNetwork} options.railNetwork
   * @param {import('../entities/Node.js').ChargedNode[]} [options.nodes]
   * @param {() => boolean} [options.isActive]
   * @param {number} [options.slideSpeed]
   * @param {(node: Object, info: Object) => void} [options.onNodeMoved]
   * @param {(node: Object | null, index: number) => void} [options.onNodeSelected]
   */
  constructor({
    canvas,
    viewport,
    railNetwork,
    nodes = [],
    isActive = () => true,
    slideSpeed = DEFAULT_KEYBOARD_SPEED,
    getRailSpeedMultiplier = null,
    onNodeMoved = null,
    onNodeSelected = null,
  }) {
    this.canvas = canvas;
    this.viewport = viewport;
    this.railNetwork = railNetwork;
    this.nodes = nodes;
    this.isActive = isActive;
    this.slideSpeed = slideSpeed;
    this.getRailSpeedMultiplier = getRailSpeedMultiplier;
    this.onNodeMoved = onNodeMoved;
    this.onNodeSelected = onNodeSelected;

    this.selectedIndex = nodes.length > 0 ? 0 : -1;
    this.dragState = null;
    this.heldDirections = new Set();

    this._syncSelectionFlags();
  }

  /**
   * Replaces the active rail network and node list (e.g. on level load or reset).
   * @param {{ railNetwork?: Object, nodes?: Array }} next
   */
  setLevelData({ railNetwork, nodes }) {
    this.clearInputState();
    if (railNetwork) {
      this.railNetwork = railNetwork;
    }
    if (Array.isArray(nodes)) {
      this.nodes = nodes;
      this.selectedIndex = nodes.length > 0 ? 0 : -1;
    }
    this._syncSelectionFlags();
  }

  /**
   * Returns the currently selected node, or null if none exist.
   */
  getSelectedNode() {
    if (this.selectedIndex < 0 || this.selectedIndex >= this.nodes.length) {
      return null;
    }
    return this.nodes[this.selectedIndex];
  }

  /**
   * Returns true if a pointer drag is currently active.
   */
  isDragging() {
    return Boolean(this.dragState);
  }

  /**
   * Clears active drag state and held keyboard directions.
   */
  clearInputState() {
    if (this.dragState) {
      this._releaseDrag(this.dragState.pointerId);
    }
    this.heldDirections.clear();
  }

  /**
   * Selects a node by 0-based index.
   * @param {number} index
   * @returns {boolean}
   */
  selectNodeByIndex(index) {
    if (index < 0 || index >= this.nodes.length) {
      return false;
    }
    this.selectedIndex = index;
    this._syncSelectionFlags();
    if (typeof this.onNodeSelected === 'function') {
      this.onNodeSelected(this.getSelectedNode(), this.selectedIndex);
    }
    return true;
  }

  /**
   * Cycles keyboard selection forward (+1) or backward (-1).
   * @param {number} [step]
   * @returns {boolean}
   */
  cycleSelection(step = 1) {
    if (this.nodes.length === 0) {
      return false;
    }
    const base = this.selectedIndex >= 0 ? this.selectedIndex : 0;
    const next = (base + step + this.nodes.length * 4) % this.nodes.length;
    return this.selectNodeByIndex(next);
  }

  /**
   * Handles pointerdown on the canvas; returns true if a node drag started.
   * @param {PointerEvent} event
   * @returns {boolean}
   */
  handlePointerDown(event) {
    if (!this.isActive()) {
      return false;
    }
    if (typeof event.button === 'number' && event.button !== 0) {
      return false;
    }

    const point = this.viewport.screenToLogical(event.clientX, event.clientY);
    if (!point.inside) {
      return false;
    }

    // Prioritize unlocked interactive nodes over locked nodes when opposite charges overlap.
    let hitIndex = -1;
    let bestPriority = -1;
    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      const candidate = this.nodes[i];
      if (!candidate.containsPoint(point.x, point.y)) continue;
      const priority = (candidate.isLocked ? 0 : 4) + (candidate.isSelected ? 2 : 0);
      if (priority > bestPriority) {
        bestPriority = priority;
        hitIndex = i;
      }
    }
    if (hitIndex < 0) {
      return false;
    }

    const node = this.nodes[hitIndex];
    this.selectNodeByIndex(hitIndex);

    if (node.isLocked) {
      return true;
    }

    node.isDragging = true;
    this.dragState = {
      node,
      pointerId: event.pointerId ?? 0,
      grabDx: node.x - point.x,
      grabDy: node.y - point.y,
    };

    if (this.canvas && typeof this.canvas.setPointerCapture === 'function' && event.pointerId !== undefined) {
      try {
        this.canvas.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic pointer ids in headless/test contexts.
      }
    }

    return true;
  }

  /**
   * Handles pointermove for active node dragging.
   * @param {PointerEvent} event
   * @returns {boolean} True if an active drag consumed the move.
   */
  handlePointerMove(event) {
    if (!this.dragState) {
      return false;
    }
    if (!this.isActive()) {
      this.clearInputState();
      return false;
    }
    const pointerId = event.pointerId ?? 0;
    if (pointerId !== this.dragState.pointerId) {
      return false;
    }

    const point = this.viewport.screenToLogical(event.clientX, event.clientY);
    const desiredX = point.x + this.dragState.grabDx;
    const desiredY = point.y + this.dragState.grabDy;
    const node = this.dragState.node;
    const speedMult = this.getRailSpeedMultiplier
      ? this.getRailSpeedMultiplier(node.railId, node)
      : 1;

    if (node.isLocked || speedMult <= 0) {
      this._releaseDrag(pointerId);
      return false;
    }

    const targetX =
      speedMult < 0.999 ? node.x + (desiredX - node.x) * speedMult : desiredX;
    const targetY =
      speedMult < 0.999 ? node.y + (desiredY - node.y) * speedMult : desiredY;

    this.slideNodeToward(node, targetX, targetY);
    return true;
  }

  /**
   * Handles pointerup / pointercancel to conclude node dragging.
   * @param {PointerEvent} event
   * @returns {boolean} True if a drag was active and ended.
   */
  handlePointerUp(event) {
    if (!this.dragState) {
      return false;
    }
    const pointerId = event.pointerId ?? 0;
    if (pointerId !== this.dragState.pointerId) {
      return false;
    }
    this._releaseDrag(pointerId);
    return true;
  }

  /**
   * Handles keydown for node selection (Tab / 1-6) and directional sliding (WASD / Arrows).
   * @param {KeyboardEvent} event
   * @returns {boolean} True if the input controller handled the key event.
   */
  handleKeyDown(event) {
    if (!this.isActive()) {
      return false;
    }

    if (event.code === 'Tab') {
      event.preventDefault();
      if (!event.repeat) {
        this.cycleSelection(event.shiftKey ? -1 : 1);
      }
      return true;
    }

    const slotIdx = getSlotIndexFromEvent(event);
    if (slotIdx >= 0) {
      event.preventDefault();
      if (!event.repeat) {
        this.selectNodeByIndex(slotIdx);
      }
      return true;
    }

    const dir = DIRECTION_BY_KEY[event.code];
    if (dir) {
      event.preventDefault();
      this.heldDirections.add(dir);
      return true;
    }

    return false;
  }

  /**
   * Handles keyup to stop directional keyboard sliding.
   * @param {KeyboardEvent} event
   */
  handleKeyUp(event) {
    const dir = DIRECTION_BY_KEY[event.code];
    if (dir) {
      this.heldDirections.delete(dir);
    }
  }

  /**
   * Advances keyboard-driven sliding in the fixed-timestep simulation loop.
   * @param {number} dt
   */
  update(dt) {
    if (!this.isActive()) {
      if (this.heldDirections.size > 0 || this.dragState) {
        this.clearInputState();
      }
      return;
    }

    if (this.dragState || this.heldDirections.size === 0) {
      return;
    }

    const selected = this.getSelectedNode();
    if (!selected || selected.isLocked) {
      return;
    }

    let dirX = 0;
    let dirY = 0;
    if (this.heldDirections.has('left')) dirX -= 1;
    if (this.heldDirections.has('right')) dirX += 1;
    if (this.heldDirections.has('up')) dirY -= 1;
    if (this.heldDirections.has('down')) dirY += 1;

    if (dirX === 0 && dirY === 0) {
      return;
    }

    const speedMult = this.getRailSpeedMultiplier
      ? this.getRailSpeedMultiplier(selected.railId, selected)
      : 1;
    if (speedMult <= 0) {
      return;
    }

    this.slideNodeByDirection(selected, dirX, dirY, this.slideSpeed * dt * speedMult);
  }

  /**
   * Slides a node smoothly along connected rails toward world target (targetX, targetY).
   * Supports up to two junction transitions per call for fluid corner/T-junction dragging.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {number} targetX
   * @param {number} targetY
   * @returns {number} Distance moved in logical pixels.
   */
  slideNodeToward(node, targetX, targetY) {
    if (!node || node.isLocked || !this.railNetwork) {
      return 0;
    }

    const startRailId = node.railId;
    const startT = node.t;
    const startX = node.x;
    const startY = node.y;
    const legs = [];

    for (let hop = 0; hop < 2; hop += 1) {
      const seg = this.railNetwork.getSegment(node.railId);
      if (!seg || seg.type === RAIL_ORIENTATION.JUNCTION || seg.length <= 0) {
        break;
      }

      const legFromT = node.t;
      const currProj = seg.projectPoint(targetX, targetY);
      const turn = this._findBestPointerTurn(seg, node.t, currProj, targetX, targetY);

      if (turn) {
        const clampedToJunction = clampTargetTForObstacles(seg, node.t, turn.jRef.t);
        if (Math.abs(clampedToJunction - legFromT) > 1e-4) {
          legs.push({
            railId: seg.id,
            fromT: legFromT,
            toT: clampedToJunction,
            distance: Math.abs(clampedToJunction - legFromT) * seg.length,
          });
        }
        if (Math.abs(clampedToJunction - turn.jRef.t) <= 1e-4) {
          node.snapToRail(this.railNetwork, turn.nextSeg.id, turn.nextEntryT);
          continue;
        }
        node.snapToRail(this.railNetwork, seg.id, clampedToJunction);
        break;
      }

      const clampedT = clampTargetTForObstacles(seg, node.t, currProj.t);
      if (Math.abs(clampedT - legFromT) > 1e-4) {
        legs.push({
          railId: seg.id,
          fromT: legFromT,
          toT: clampedT,
          distance: Math.abs(clampedT - legFromT) * seg.length,
        });
      }
      node.snapToRail(this.railNetwork, seg.id, clampedT);
      break;
    }

    const distance = Math.hypot(node.x - startX, node.y - startY);
    this._emitMoveIfChanged(node, startRailId, startT, startX, startY, distance, legs);
    return distance;
  }

  /**
   * Slides a node along connected rails in direction (dirX, dirY) by stepDistance px,
   * automatically assisting turns into nearby orthogonal junctions.
   * @param {import('../entities/Node.js').ChargedNode} node
   * @param {number} dirX
   * @param {number} dirY
   * @param {number} stepDistance
   * @returns {number} Distance moved in logical pixels.
   */
  slideNodeByDirection(node, dirX, dirY, stepDistance) {
    if (!node || node.isLocked || !this.railNetwork || stepDistance <= 0) {
      return 0;
    }

    const seg = this.railNetwork.getSegment(node.railId);
    if (!seg || seg.type === RAIL_ORIENTATION.JUNCTION || seg.length <= 0) {
      return 0;
    }

    const startRailId = node.railId;
    const startT = node.t;
    const startX = node.x;
    const startY = node.y;
    const legs = [];

    const isH = seg.type === RAIL_ORIENTATION.HORIZONTAL;
    const primaryDir = Math.sign(isH ? dirX : dirY);
    const perpDir = Math.sign(isH ? dirY : dirX);
    const perpType = isH ? RAIL_ORIENTATION.VERTICAL : RAIL_ORIENTATION.HORIZONTAL;

    if (perpDir !== 0) {
      const junctionMatch = this._findKeyboardTurnJunction(
        seg,
        node.t,
        primaryDir,
        perpDir,
        perpType
      );

      if (junctionMatch) {
        const distToJunction = Math.abs(junctionMatch.jRef.t - node.t) * seg.length;
        if (distToJunction > stepDistance && primaryDir === 0) {
          // Pure perpendicular input near a junction glides smoothly into the intersection.
          const deltaT = Math.sign(junctionMatch.jRef.t - node.t) * (stepDistance / seg.length);
          const nextT = clampTargetTForObstacles(seg, node.t, node.t + deltaT);
          if (Math.abs(nextT - node.t) > 1e-4) {
            legs.push({
              railId: seg.id,
              fromT: node.t,
              toT: nextT,
              distance: Math.abs(nextT - node.t) * seg.length,
            });
          }
          node.snapToRail(this.railNetwork, seg.id, nextT);
        } else if (distToJunction <= stepDistance + 1.5) {
          // Enter junction and continue remaining distance along the perpendicular rail.
          const clampedJunctionT = clampTargetTForObstacles(seg, node.t, junctionMatch.jRef.t);
          if (Math.abs(clampedJunctionT - node.t) > 1e-4) {
            legs.push({
              railId: seg.id,
              fromT: node.t,
              toT: clampedJunctionT,
              distance: Math.abs(clampedJunctionT - node.t) * seg.length,
            });
          }
          if (Math.abs(clampedJunctionT - junctionMatch.jRef.t) <= 1e-4) {
            const remainingDist = Math.max(0, stepDistance - distToJunction);
            const nextSeg = junctionMatch.nextSeg;
            const entryT = junctionMatch.nextEntryT;
            const deltaT = nextSeg.length > 0 ? (perpDir * remainingDist) / nextSeg.length : 0;
            const nextT = clampTargetTForObstacles(nextSeg, entryT, entryT + deltaT);
            if (Math.abs(nextT - entryT) > 1e-4) {
              legs.push({
                railId: nextSeg.id,
                fromT: entryT,
                toT: nextT,
                distance: Math.abs(nextT - entryT) * nextSeg.length,
              });
            }
            node.snapToRail(this.railNetwork, nextSeg.id, nextT);
          } else {
            node.snapToRail(this.railNetwork, seg.id, clampedJunctionT);
          }
        } else if (primaryDir !== 0) {
          const deltaT = (primaryDir * stepDistance) / seg.length;
          const nextT = clampTargetTForObstacles(seg, node.t, node.t + deltaT);
          if (Math.abs(nextT - node.t) > 1e-4) {
            legs.push({
              railId: seg.id,
              fromT: node.t,
              toT: nextT,
              distance: Math.abs(nextT - node.t) * seg.length,
            });
          }
          node.snapToRail(this.railNetwork, seg.id, nextT);
        }

        const distance = Math.hypot(node.x - startX, node.y - startY);
        this._emitMoveIfChanged(node, startRailId, startT, startX, startY, distance, legs);
        return distance;
      }
    }

    if (primaryDir !== 0) {
      const deltaT = (primaryDir * stepDistance) / seg.length;
      const nextT = clampTargetTForObstacles(seg, node.t, node.t + deltaT);
      if (Math.abs(nextT - node.t) > 1e-4) {
        legs.push({
          railId: seg.id,
          fromT: node.t,
          toT: nextT,
          distance: Math.abs(nextT - node.t) * seg.length,
        });
      }
      node.snapToRail(this.railNetwork, seg.id, nextT);
    }

    const distance = Math.hypot(node.x - startX, node.y - startY);
    this._emitMoveIfChanged(node, startRailId, startT, startX, startY, distance, legs);
    return distance;
  }

  _findBestPointerTurn(seg, nodeT, currProj, targetX, targetY) {
    if (!seg.junctionRefs || seg.junctionRefs.length === 0) {
      return null;
    }

    const isH = seg.type === RAIL_ORIENTATION.HORIZONTAL;
    const perpendicularPull = isH ? Math.abs(targetY - seg.y) : Math.abs(targetX - seg.x);
    if (perpendicularPull < PERPENDICULAR_PULL_MIN_PX) {
      return null;
    }

    const minT = Math.min(nodeT, currProj.t);
    const maxT = Math.max(nodeT, currProj.t);
    let bestTurn = null;

    for (const jRef of seg.junctionRefs) {
      const distFromNode = Math.abs(nodeT - jRef.t) * seg.length;
      const crossedJunction = jRef.t >= minT - 1e-4 && jRef.t <= maxT + 1e-4;
      if (distFromNode > POINTER_JUNCTION_CAPTURE_PX && !crossedJunction) {
        continue;
      }

      const neighbors = this.railNetwork.getConnectedIds(jRef.junctionId);
      for (const candId of neighbors) {
        const candSeg = this.railNetwork.getSegment(candId);
        if (
          !candSeg ||
          candSeg.id === seg.id ||
          candSeg.type === RAIL_ORIENTATION.JUNCTION ||
          candSeg.type === seg.type ||
          candSeg.length <= 0
        ) {
          continue;
        }
        if (!this.railNetwork.canTraverse(seg.id, candSeg.id)) {
          continue;
        }

        const candProj = candSeg.projectPoint(targetX, targetY);
        const awayFromJunction = Math.hypot(candProj.x - jRef.x, candProj.y - jRef.y);
        if (awayFromJunction < AWAY_FROM_JUNCTION_MIN_PX) {
          continue;
        }
        if (candProj.distance + JUNCTION_HYSTERESIS_PX >= currProj.distance) {
          continue;
        }

        const entryProj = candSeg.projectPoint(jRef.x, jRef.y);
        const score = candProj.distance;
        if (!bestTurn || score < bestTurn.score) {
          bestTurn = {
            jRef,
            nextSeg: candSeg,
            nextEntryT: entryProj.t,
            score,
          };
        }
      }
    }

    return bestTurn;
  }

  _findKeyboardTurnJunction(seg, nodeT, primaryDir, perpDir, perpType) {
    if (!seg.junctionRefs || seg.junctionRefs.length === 0) {
      return null;
    }

    let bestMatch = null;
    for (const jRef of seg.junctionRefs) {
      const distPx = Math.abs(jRef.t - nodeT) * seg.length;
      if (distPx > KEYBOARD_JUNCTION_ASSIST_PX) {
        continue;
      }
      if (primaryDir !== 0 && Math.sign(jRef.t - nodeT) !== primaryDir && distPx > 1.5) {
        continue;
      }

      const neighbors = this.railNetwork.getConnectedIds(jRef.junctionId);
      for (const candId of neighbors) {
        const candSeg = this.railNetwork.getSegment(candId);
        if (!candSeg || candSeg.type !== perpType || candSeg.length <= 0) {
          continue;
        }
        if (!this.railNetwork.canTraverse(seg.id, candSeg.id)) {
          continue;
        }

        const entryProj = candSeg.projectPoint(jRef.x, jRef.y);
        const testTarget = clampTargetTForObstacles(
          candSeg,
          entryProj.t,
          perpDir < 0 ? 0 : 1
        );
        const hasRoom = Math.abs(testTarget - entryProj.t) > 0.005;
        if (!hasRoom) {
          continue;
        }

        if (!bestMatch || distPx < bestMatch.distPx) {
          bestMatch = {
            jRef,
            nextSeg: candSeg,
            nextEntryT: entryProj.t,
            distPx,
          };
        }
      }
    }

    return bestMatch;
  }

  _emitMoveIfChanged(node, fromRailId, fromT, fromX, fromY, distance, legs = []) {
    if (distance > 0.001 && typeof this.onNodeMoved === 'function') {
      this.onNodeMoved(node, {
        fromRailId,
        fromT,
        fromX,
        fromY,
        toRailId: node.railId,
        toT: node.t,
        toX: node.x,
        toY: node.y,
        distance,
        legs,
      });
    }
  }

  _releaseDrag(pointerId) {
    if (!this.dragState) {
      return;
    }
    this.dragState.node.isDragging = false;
    if (
      this.canvas &&
      typeof this.canvas.releasePointerCapture === 'function' &&
      pointerId !== undefined
    ) {
      try {
        if (
          typeof this.canvas.hasPointerCapture !== 'function' ||
          this.canvas.hasPointerCapture(pointerId)
        ) {
          this.canvas.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore if pointer capture wasn't active.
      }
    }
    this.dragState = null;
  }

  _syncSelectionFlags() {
    for (let i = 0; i < this.nodes.length; i += 1) {
      this.nodes[i].isSelected = i === this.selectedIndex;
    }
  }
}
