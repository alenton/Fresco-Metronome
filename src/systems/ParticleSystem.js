import { NODE_CHARGE } from '../entities/Node.js';

const MAX_PARTICLES = 260;

const GOLD_LEAF_COLORS = ['#fff5c4', '#f6d167', '#dfa638', '#c68421'];
const WET_PLASTER_COLORS = ['#fff9ea', '#efe1c2', '#dfcea8'];
const DRY_PLASTER_COLORS = ['#b9ae9a', '#988e7c', '#746c5e'];
const POS_SPARK_COLORS = ['#fff0ad', '#ffbe4d', '#ff7b36'];
const NEG_SPARK_COLORS = ['#dcf5ff', '#80ccff', '#3a86e8'];
const SHATTER_SHARD_COLORS = ['#f0c869', '#3f7cc2', '#a64832', '#2f2419'];

function randomRange(min, max) {
  return min + Math.random() * (max - min);
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Manages pooled 2D canvas particles and tactile screen feedback:
 * - Gold-leaf sparkles on cadence lock
 * - Wet plaster flecks / dry stone chips during node sliding
 * - Electric repulsion sparks on same-charge near-misses
 * - Shatter debris + decaying camera shake and tint flash on failure
 */
export class ParticleSystem {
  constructor({ maxParticles = MAX_PARTICLES } = {}) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.flashColor = 'rgba(255, 255, 255, 0)';
    this.flashAlpha = 0;
    this.flashDuration = 0;
    this.flashElapsed = 0;

    this._slideEmitCooldown = 0;
    this._sparkEmitCooldown = 0;
  }

  /**
   * Clears all active particles, camera shake, and screen flashes.
   */
  reset() {
    this.particles.length = 0;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this.flashAlpha = 0;
    this.flashDuration = 0;
    this.flashElapsed = 0;
    this._slideEmitCooldown = 0;
    this._sparkEmitCooldown = 0;
  }

  /**
   * Triggers a decaying camera shake pulse.
   * @param {number} [intensity] Max displacement in logical pixels.
   * @param {number} [duration] Duration in seconds.
   */
  triggerShake(intensity = 6.5, duration = 0.42) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration - this.shakeTime, duration);
    this.shakeTime = 0;
  }

  /**
   * Triggers a brief translucent color flash overlay across the stage.
   * @param {string} rgbaBase CSS rgb/rgba base color (alpha handled dynamically).
   * @param {number} [peakAlpha]
   * @param {number} [duration]
   */
  triggerFlash(rgbPrefix = '255, 224, 130', peakAlpha = 0.22, duration = 0.26) {
    this.flashColor = rgbPrefix;
    this.flashAlpha = Math.max(this.flashAlpha, peakAlpha);
    this.flashDuration = Math.max(0.05, duration);
    this.flashElapsed = 0;
  }

  /**
   * Returns current decaying camera shake offset in logical pixels.
   * @returns {{ x: number, y: number }}
   */
  getShakeOffset() {
    if (this.shakeDuration <= 0 || this.shakeTime >= this.shakeDuration) {
      return { x: 0, y: 0 };
    }
    const progress = this.shakeTime / this.shakeDuration;
    const decay = (1 - progress) * (1 - progress);
    const mag = this.shakeIntensity * decay;
    const phase = this.shakeTime * 74;
    return {
      x: Math.sin(phase * 1.6) * mag,
      y: Math.cos(phase * 2.1) * mag,
    };
  }

  /**
   * Emits fluttering gold-leaf sparkles when a platform locks cadence synchronization.
   * @param {number} x
   * @param {number} y
   * @param {number} [count]
   */
  emitGoldLeafBurst(x, y, count = 22) {
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + randomRange(-0.22, 0.22);
      const speed = randomRange(42, 145);
      this._spawn({
        kind: 'goldLeaf',
        x: x + randomRange(-18, 18),
        y: y + randomRange(-8, 8),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - randomRange(25, 65),
        gravity: 90,
        drag: 2.2,
        size: randomRange(3.2, 6.2),
        rotation: randomRange(0, Math.PI * 2),
        spin: randomRange(-8, 8),
        life: randomRange(0.55, 1.05),
        color: pickRandom(GOLD_LEAF_COLORS),
        flutterPhase: randomRange(0, Math.PI * 2),
      });
    }
  }

  /**
   * Emits wet lime droplets or dry chalk chips when sliding a node along a rail.
   * @param {number} x
   * @param {number} y
   * @param {number} dirX
   * @param {number} dirY
   * @param {number} [plasterSaturation]
   * @param {number} [distanceMoved]
   */
  emitPlasterFlecks(x, y, dirX, dirY, plasterSaturation = 0, distanceMoved = 10) {
    if (distanceMoved < 0.5 || this._slideEmitCooldown > 0) {
      return;
    }
    this._slideEmitCooldown = 0.028;

    const isDry = plasterSaturation >= 0.45;
    const palette = isDry ? DRY_PLASTER_COLORS : WET_PLASTER_COLORS;
    const count = Math.min(5, Math.max(2, Math.round(distanceMoved / 8)));
    const backAngle = Math.atan2(-dirY, -dirX);

    for (let i = 0; i < count; i += 1) {
      const spread = randomRange(-0.95, 0.95);
      const ang = backAngle + spread;
      const speed = randomRange(32, 96);
      this._spawn({
        kind: isDry ? 'chip' : 'droplet',
        x: x - dirX * 10 + randomRange(-6, 6),
        y: y - dirY * 10 + randomRange(-6, 6),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - randomRange(10, 32),
        gravity: isDry ? 220 : 170,
        drag: 3.1,
        size: isDry ? randomRange(2.2, 4.2) : randomRange(2.0, 3.6),
        rotation: randomRange(0, Math.PI * 2),
        spin: randomRange(-6, 6),
        life: randomRange(0.24, 0.46),
        color: pickRandom(palette),
      });
    }
  }

  /**
   * Emits electric repulsion sparks on adjacent same-charge near-misses.
   * @param {number} x
   * @param {number} y
   * @param {'+' | '-'} [charge]
   * @param {number} [severity]
   * @param {number} [count]
   */
  emitRepulsionSparks(x, y, charge = NODE_CHARGE.POSITIVE, severity = 0.6, count = 4) {
    const palette = charge === NODE_CHARGE.POSITIVE ? POS_SPARK_COLORS : NEG_SPARK_COLORS;
    const clampedSev = Math.min(1, Math.max(0.2, severity));

    for (let i = 0; i < count; i += 1) {
      const ang = randomRange(0, Math.PI * 2);
      const speed = randomRange(90, 210) * (0.7 + clampedSev * 0.5);
      this._spawn({
        kind: 'spark',
        x: x + randomRange(-8, 8),
        y: y + randomRange(-8, 8),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        gravity: 60,
        drag: 4.5,
        size: randomRange(2.0, 3.4),
        rotation: ang,
        spin: 0,
        life: randomRange(0.16, 0.34),
        color: pickRandom(palette),
      });
    }
  }

  /**
   * Updates rate-limited proximity sparks for active ChargeHazard warning arcs.
   * @param {number} dt
   * @param {Array<Object>} warningArcs
   */
  emitWarningArcSparks(dt, warningArcs) {
    this._sparkEmitCooldown = Math.max(0, this._sparkEmitCooldown - dt);
    if (!Array.isArray(warningArcs) || warningArcs.length === 0 || this._sparkEmitCooldown > 0) {
      return;
    }

    let emitted = false;
    for (const arc of warningArcs) {
      if (arc.severity < 0.38) {
        continue;
      }
      const originX = arc.junctionPoint
        ? arc.junctionPoint.x
        : (arc.nodeA.x + arc.nodeB.x) * 0.5;
      const originY = arc.junctionPoint
        ? arc.junctionPoint.y
        : (arc.nodeA.y + arc.nodeB.y) * 0.5;
      this.emitRepulsionSparks(originX, originY, arc.charge, arc.severity, 3);
      emitted = true;
    }

    if (emitted) {
      this._sparkEmitCooldown = 0.065;
    }
  }

  /**
   * Emits shattering mosaic shards, stone rubble, and spark streaks on level failure.
   * @param {number} x
   * @param {number} y
   * @param {'shortCircuit' | 'plasterOverwhelm'} [kind]
   * @param {'+' | '-'} [charge]
   */
  emitFailureShatter(x, y, kind = 'shortCircuit', charge = NODE_CHARGE.POSITIVE) {
    const isShort = kind === 'shortCircuit';
    const shardCount = isShort ? 26 : 22;

    for (let i = 0; i < shardCount; i += 1) {
      const ang = (i / shardCount) * Math.PI * 2 + randomRange(-0.25, 0.25);
      const speed = randomRange(75, 240);
      this._spawn({
        kind: 'chip',
        x: x + randomRange(-12, 12),
        y: y + randomRange(-12, 12),
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - randomRange(30, 80),
        gravity: 280,
        drag: 1.5,
        size: randomRange(3.2, 6.4),
        rotation: randomRange(0, Math.PI * 2),
        spin: randomRange(-12, 12),
        life: randomRange(0.45, 0.85),
        color: isShort ? pickRandom(SHATTER_SHARD_COLORS) : pickRandom(DRY_PLASTER_COLORS),
      });
    }

    if (isShort) {
      this.emitRepulsionSparks(x, y, charge, 1.0, 16);
      this.triggerShake(7.5, 0.46);
      this.triggerFlash(
        charge === NODE_CHARGE.POSITIVE ? '255, 132, 56' : '96, 186, 255',
        0.26,
        0.3
      );
    } else {
      this.triggerShake(5.5, 0.45);
      this.triggerFlash('178, 166, 146', 0.22, 0.32);
    }
  }

  /**
   * Advances all active particles, cooldowns, camera shake, and screen flash timers.
   * @param {number} dt
   */
  update(dt) {
    if (dt <= 0) {
      return;
    }

    this._slideEmitCooldown = Math.max(0, this._slideEmitCooldown - dt);

    if (this.shakeTime < this.shakeDuration) {
      this.shakeTime = Math.min(this.shakeDuration, this.shakeTime + dt);
    }

    if (this.flashAlpha > 0 && this.flashDuration > 0) {
      this.flashElapsed += dt;
      if (this.flashElapsed >= this.flashDuration) {
        this.flashAlpha = 0;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }

      const damp = Math.max(0, 1 - p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;
    }
  }

  /**
   * Renders all pooled particles and optional subtle full-stage flash overlay.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} [width]
   * @param {number} [height]
   */
  render(ctx, width = 1280, height = 720) {
    if (this.particles.length > 0) {
      ctx.save();
      for (const p of this.particles) {
        const lifeRatio = 1 - p.age / p.life;
        const alpha = Math.min(1, lifeRatio * 1.35);

        if (p.kind === 'goldLeaf') {
          this._drawGoldLeaf(ctx, p, alpha);
        } else if (p.kind === 'spark') {
          this._drawSpark(ctx, p, alpha);
        } else if (p.kind === 'chip') {
          this._drawChip(ctx, p, alpha);
        } else {
          this._drawDroplet(ctx, p, alpha);
        }
      }
      ctx.restore();
    }

    if (this.flashAlpha > 0 && this.flashDuration > 0) {
      const t = 1 - this.flashElapsed / this.flashDuration;
      const alpha = Math.max(0, this.flashAlpha * t);
      if (alpha > 0.005) {
        ctx.save();
        ctx.fillStyle = `rgba(${this.flashColor}, ${alpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
      }
    }
  }

  _drawGoldLeaf(ctx, p, alpha) {
    const flutter = 0.45 + 0.55 * Math.abs(Math.cos(p.age * 13 + p.flutterPhase));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.scale(1, flutter);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.lineTo(p.size * 0.65, 0);
    ctx.lineTo(0, p.size);
    ctx.lineTo(-p.size * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawSpark(ctx, p, alpha) {
    const tailX = p.x - p.vx * 0.032;
    const tailY = p.y - p.vy * 0.032;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawChip(ctx, p, alpha) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size * 0.5, -p.size * 0.4, p.size, p.size * 0.8);
    ctx.restore();
  }

  _drawDroplet(ctx, p, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _spawn(particle) {
    if (this.particles.length >= this.maxParticles) {
      this.particles.shift();
    }
    this.particles.push({
      age: 0,
      gravity: 0,
      drag: 0,
      spin: 0,
      flutterPhase: 0,
      ...particle,
    });
  }
}
