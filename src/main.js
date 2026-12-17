import {
  CanvasViewport,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
} from './core/viewport.js';

const PALETTE = {
  parchmentCenter: '#f3e7cf',
  parchmentMid: '#e6d3af',
  parchmentEdge: '#cfb386',
  inkDark: '#2a1f15',
  inkMuted: 'rgba(44, 32, 21, 0.56)',
  sinopia: 'rgba(164, 74, 50, 0.16)',
  sepiaLine: 'rgba(58, 43, 29, 0.15)',
  goldLeaf: '#c9983f',
  goldBright: '#e8c474',
  slateAccent: '#252d39',
};

/**
 * Draws a four-point Renaissance drafting rosette at (cx, cy).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} radius
 */
function drawCornerRosette(ctx, cx, cy, radius) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = PALETTE.goldLeaf;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.36);
  ctx.lineTo(radius * 0.36, 0);
  ctx.lineTo(0, radius * 0.36);
  ctx.lineTo(-radius * 0.36, 0);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Root application controller for G1679: Fresco Metronome.
 * Manages the render loop, logical canvas stage, and subsystem lifecycle.
 */
class FrescoMetronomeApp {
  /**
   * @param {Object} elements
   * @param {HTMLCanvasElement} elements.canvas
   * @param {HTMLElement} elements.viewportEl
   * @param {HTMLElement[]} elements.frameEls
   */
  constructor({ canvas, viewportEl, frameEls }) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Unable to acquire 2D rendering context.');
    }

    this.canvas = canvas;
    this.ctx = ctx;
    this.viewport = new CanvasViewport({
      canvas,
      viewportEl,
      frameEls,
    });

    this._rafId = null;
    this._running = false;
    this._lastTimestamp = 0;
    this._elapsed = 0;
    this._boundFrame = (now) => this._tick(now);

    this.viewport.onResize = () => this.render(performance.now());
  }

  /**
   * Starts the animation loop.
   */
  start() {
    if (this._running) {
      return;
    }
    this._running = true;
    this._lastTimestamp = performance.now();
    this.render(this._lastTimestamp);
    this._rafId = requestAnimationFrame(this._boundFrame);
  }

  /**
   * Stops the animation loop and releases viewport listeners.
   */
  destroy() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.viewport.destroy();
  }

  /**
   * Advances simulation time and redraws the current frame.
   * @param {number} now
   */
  _tick(now) {
    if (!this._running) {
      return;
    }
    const rawDt = (now - this._lastTimestamp) / 1000;
    const dt = Math.min(Math.max(rawDt, 0), 0.1);
    this._lastTimestamp = now;
    this._elapsed += dt;

    this.update(dt);
    this.render(now);

    this._rafId = requestAnimationFrame(this._boundFrame);
  }

  /**
   * Updates per-frame state.
   * @param {number} _dt
   */
  update(_dt) {
    // Phase 1 initializes the viewport and ambient studio stage.
  }

  /**
   * Renders the Renaissance parchment fresco stage in 1280x720 logical coordinates.
   * @param {number} _now
   */
  render(_now) {
    if (!this.viewport) {
      return;
    }
    const ctx = this.ctx;
    this.viewport.applyTransform(ctx);

    this._drawParchmentBackdrop(ctx);
    this._drawDomeBlueprint(ctx);
    this._drawInnerFrame(ctx);
    this._drawAtelierCrest(ctx);
  }

  _drawParchmentBackdrop(ctx) {
    const centerX = LOGICAL_WIDTH * 0.5;
    const centerY = LOGICAL_HEIGHT * 0.46;

    const bgGrad = ctx.createRadialGradient(
      centerX,
      centerY,
      80,
      centerX,
      centerY,
      LOGICAL_WIDTH * 0.68
    );
    bgGrad.addColorStop(0, PALETTE.parchmentCenter);
    bgGrad.addColorStop(0.62, PALETTE.parchmentMid);
    bgGrad.addColorStop(1, PALETTE.parchmentEdge);

    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle warm workshop lamp shimmer centered on the oculus.
    const pulse = 0.045 + Math.sin(this._elapsed * 1.1) * 0.012;
    const glow = ctx.createRadialGradient(centerX, 340, 10, centerX, 340, 380);
    glow.addColorStop(0, `rgba(255, 246, 218, ${pulse.toFixed(4)})`);
    glow.addColorStop(1, 'rgba(255, 246, 218, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  _drawDomeBlueprint(ctx) {
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = 345;

    ctx.save();

    // Subtle architectural drafting grid (80px module).
    ctx.strokeStyle = 'rgba(60, 44, 28, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 80; x < LOGICAL_WIDTH; x += 80) {
      ctx.moveTo(x, 24);
      ctx.lineTo(x, LOGICAL_HEIGHT - 24);
    }
    for (let y = 80; y < LOGICAL_HEIGHT; y += 80) {
      ctx.moveTo(24, y);
      ctx.lineTo(LOGICAL_WIDTH - 24, y);
    }
    ctx.stroke();

    // Concentric dome vault guidelines in sepia & sinopia ink.
    const vaultRadii = [145, 220, 305, 420, 560];
    vaultRadii.forEach((radius, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? PALETTE.sepiaLine : PALETTE.sinopia;
      ctx.lineWidth = idx === 2 ? 1.25 : 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Diagonal dome rib lines radiating from the oculus center.
    ctx.strokeStyle = 'rgba(58, 43, 29, 0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 12; i += 1) {
      const angle = (i * Math.PI) / 6;
      ctx.moveTo(cx + Math.cos(angle) * 145, cy + Math.sin(angle) * 145);
      ctx.lineTo(cx + Math.cos(angle) * 560, cy + Math.sin(angle) * 560);
    }
    ctx.stroke();

    // Center plumb axis.
    ctx.strokeStyle = 'rgba(164, 74, 50, 0.22)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(cx, 30);
    ctx.lineTo(cx, LOGICAL_HEIGHT - 30);
    ctx.moveTo(36, cy);
    ctx.lineTo(LOGICAL_WIDTH - 36, cy);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  _drawInnerFrame(ctx) {
    const outerPad = 20;
    const innerPad = 28;

    ctx.save();

    // Outer dark-slate ink border.
    ctx.strokeStyle = PALETTE.slateAccent;
    ctx.lineWidth = 2;
    ctx.strokeRect(
      outerPad,
      outerPad,
      LOGICAL_WIDTH - outerPad * 2,
      LOGICAL_HEIGHT - outerPad * 2
    );

    // Inner gold-leaf fillet rule.
    ctx.strokeStyle = PALETTE.goldLeaf;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(
      innerPad,
      innerPad,
      LOGICAL_WIDTH - innerPad * 2,
      LOGICAL_HEIGHT - innerPad * 2
    );

    // Subtle calibration ticks along top & bottom edges.
    ctx.strokeStyle = 'rgba(42, 31, 21, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 120; x <= LOGICAL_WIDTH - 120; x += 80) {
      const tickLen = x === LOGICAL_WIDTH / 2 ? 10 : 6;
      ctx.moveTo(x, outerPad);
      ctx.lineTo(x, outerPad + tickLen);
      ctx.moveTo(x, LOGICAL_HEIGHT - outerPad);
      ctx.lineTo(x, LOGICAL_HEIGHT - outerPad - tickLen);
    }
    ctx.stroke();

    const rosetteOffset = 46;
    drawCornerRosette(ctx, rosetteOffset, rosetteOffset, 10);
    drawCornerRosette(ctx, LOGICAL_WIDTH - rosetteOffset, rosetteOffset, 10);
    drawCornerRosette(ctx, rosetteOffset, LOGICAL_HEIGHT - rosetteOffset, 10);
    drawCornerRosette(ctx, LOGICAL_WIDTH - rosetteOffset, LOGICAL_HEIGHT - rosetteOffset, 10);

    ctx.restore();
  }

  _drawAtelierCrest(ctx) {
    const cx = LOGICAL_WIDTH * 0.5;
    const cy = 345;

    ctx.save();

    // Central oculus medallion behind the cartouche plaque.
    ctx.strokeStyle = 'rgba(37, 45, 57, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 182, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(201, 152, 63, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 172, 0, Math.PI * 2);
    ctx.stroke();

    // Chamfered Renaissance parchment cartouche plaque.
    const plaqueW = 540;
    const plaqueH = 196;
    const cut = 18;
    const x0 = cx - plaqueW * 0.5;
    const y0 = cy - plaqueH * 0.5;
    const x1 = cx + plaqueW * 0.5;
    const y1 = cy + plaqueH * 0.5;

    const traceChamferRect = (inset) => {
      const ix0 = x0 + inset;
      const iy0 = y0 + inset;
      const ix1 = x1 - inset;
      const iy1 = y1 - inset;
      const icut = Math.max(4, cut - inset * 0.5);
      ctx.beginPath();
      ctx.moveTo(ix0 + icut, iy0);
      ctx.lineTo(ix1 - icut, iy0);
      ctx.lineTo(ix1, iy0 + icut);
      ctx.lineTo(ix1, iy1 - icut);
      ctx.lineTo(ix1 - icut, iy1);
      ctx.lineTo(ix0 + icut, iy1);
      ctx.lineTo(ix0, iy1 - icut);
      ctx.lineTo(ix0, iy0 + icut);
      ctx.closePath();
    };

    ctx.fillStyle = 'rgba(243, 231, 207, 0.94)';
    traceChamferRect(0);
    ctx.fill();

    ctx.strokeStyle = PALETTE.slateAccent;
    ctx.lineWidth = 2;
    traceChamferRect(0);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldLeaf;
    ctx.lineWidth = 1.25;
    traceChamferRect(7);
    ctx.stroke();

    // Minimalist metronome-spire ornament above title.
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 72);
    ctx.lineTo(cx - 16, cy - 38);
    ctx.lineTo(cx + 16, cy - 38);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = PALETTE.goldLeaf;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 42);
    ctx.lineTo(cx + 11, cy - 68);
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldBright;
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx + 11, cy - 68, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Title typography.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '600 40px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText('FRESCO METRONOME', cx, cy + 2);

    // Ornate gold & slate divider rule.
    ctx.strokeStyle = PALETTE.goldLeaf;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 180, cy + 32);
    ctx.lineTo(cx - 14, cy + 32);
    ctx.moveTo(cx + 14, cy + 32);
    ctx.lineTo(cx + 180, cy + 32);
    ctx.stroke();

    ctx.fillStyle = PALETTE.goldLeaf;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 26);
    ctx.lineTo(cx + 6, cy + 32);
    ctx.lineTo(cx, cy + 38);
    ctx.lineTo(cx - 6, cy + 32);
    ctx.closePath();
    ctx.fill();

    // Subtitle.
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = '600 14px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText('G1679  ·  RENAISSANCE DOME ATELIER', cx, cy + 58);

    // Bottom viewport specification plate.
    ctx.fillStyle = 'rgba(44, 32, 21, 0.5)';
    ctx.font = '500 12px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(
      `1280 × 720 LOGICAL STAGE  ·  16:9 VIEWPORT  ·  DPR ${this.viewport.dpr.toFixed(2)}×`,
      cx,
      LOGICAL_HEIGHT - 44
    );

    ctx.restore();
  }
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const viewportEl = document.getElementById('atelier-viewport');
  const frameEl = document.getElementById('fresco-frame');
  const matEl = document.getElementById('parchment-mat');
  const stageEl = document.getElementById('canvas-stage');

  if (!canvas || !viewportEl) {
    throw new Error('Required viewport DOM elements are missing.');
  }

  const app = new FrescoMetronomeApp({
    canvas,
    viewportEl,
    frameEls: [frameEl, matEl, stageEl],
  });
  app.start();

  window.__FRESCO_APP__ = app;
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
