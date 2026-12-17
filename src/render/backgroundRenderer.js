import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../core/viewport.js';

const PIER_WIDTH = 126;
const ARCH_CENTER_X = LOGICAL_WIDTH * 0.5;
const ARCH_SPRING_Y = 256;
const ARCH_INNER_R = 1346;
const ARCH_OUTER_R = 1400;
const ARCH_CENTER_Y = 1494; // Inner crown = 1494 - 1346 = 148, outer crown = 94
const OCULUS_X = LOGICAL_WIDTH * 0.5;
const OCULUS_Y = 192;

/**
 * Deterministic PRNG (Mulberry32) for procedural stonework, wood grain, and dust motes.
 * @param {number} seed
 * @returns {() => number}
 */
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createOffscreenCanvas(width, height) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  return null;
}

function traceRoundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width * 0.5, height * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Procedural Renaissance dome, stonework, timber scaffold, and ambient lighting renderer.
 * Static architectural layers are cached offscreen to keep 60 FPS frame budgets lightweight.
 */
export class BackgroundRenderer {
  constructor() {
    this._cacheCanvas = null;
    this._cacheScale = 0;
    this._dustMotes = this._createDustMotes();
  }

  /**
   * Renders the full layered Renaissance background (cached architecture + live lighting).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} elapsed
   * @param {{ dpr?: number, washAlpha?: number }} [options]
   */
  render(ctx, elapsed = 0, options = {}) {
    const { dpr = 1, washAlpha = 0 } = options;
    const targetScale = Math.min(2, Math.max(1, Math.ceil(dpr)));

    this._ensureStaticCache(targetScale);

    if (this._cacheCanvas) {
      ctx.drawImage(this._cacheCanvas, 0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    } else {
      this._drawStaticArchitecture(ctx);
    }

    this._drawDynamicRigging(ctx, elapsed);
    this._drawAmbientLighting(ctx, elapsed);

    if (washAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(243, 231, 207, ${washAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    this._drawInnerFrameBorder(ctx);
  }

  /**
   * Invalidates the cached offscreen static buffer (useful if theme options change).
   */
  invalidateCache() {
    this._cacheCanvas = null;
    this._cacheScale = 0;
  }

  _ensureStaticCache(scale) {
    if (this._cacheCanvas && this._cacheScale === scale) {
      return;
    }

    const canvas = createOffscreenCanvas(
      Math.round(LOGICAL_WIDTH * scale),
      Math.round(LOGICAL_HEIGHT * scale)
    );
    if (!canvas) {
      return;
    }

    const cacheCtx = canvas.getContext('2d', { alpha: false });
    if (!cacheCtx) {
      return;
    }

    cacheCtx.setTransform(scale, 0, 0, scale, 0, 0);
    this._drawStaticArchitecture(cacheCtx);

    this._cacheCanvas = canvas;
    this._cacheScale = scale;
  }

  _createDustMotes() {
    const rng = createRng(167903);
    const motes = [];
    for (let i = 0; i < 28; i += 1) {
      motes.push({
        baseX: 220 + rng() * 840,
        baseY: 130 + rng() * 500,
        radius: 0.9 + rng() * 1.7,
        speedX: (rng() - 0.5) * 7,
        speedY: -3 - rng() * 5.5,
        phase: rng() * Math.PI * 2,
        alpha: 0.16 + rng() * 0.26,
      });
    }
    return motes;
  }

  _drawStaticArchitecture(ctx) {
    this._drawDomeVaultAndPlaster(ctx);
    this._drawArchedStonework(ctx);
    this._drawTimberScaffolding(ctx);
  }

  _drawDomeVaultAndPlaster(ctx) {
    // Deep sunlit cathedral plaster backdrop fading from warm Florentine oculus to slate-umber edges.
    const vaultGrad = ctx.createRadialGradient(
      OCULUS_X,
      OCULUS_Y,
      24,
      ARCH_CENTER_X,
      360,
      LOGICAL_WIDTH * 0.72
    );
    vaultGrad.addColorStop(0, '#fcf3de');
    vaultGrad.addColorStop(0.28, '#efe0bf');
    vaultGrad.addColorStop(0.65, '#d7bc90');
    vaultGrad.addColorStop(1, '#8c7457');

    ctx.fillStyle = vaultGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Distant coffered cupola bays radiating downward from the central oculus.
    ctx.save();
    const ribCount = 12;
    const cofferRings = [72, 136, 212, 300];
    const frescoTints = [
      'rgba(166, 72, 50, 0.11)',
      'rgba(47, 93, 128, 0.12)',
      'rgba(201, 152, 63, 0.11)',
    ];

    for (let r = 0; r < cofferRings.length - 1; r += 1) {
      const rInner = cofferRings[r];
      const rOuter = cofferRings[r + 1];
      for (let i = 0; i < ribCount; i += 1) {
        const a0 = (i / ribCount) * Math.PI * 2;
        const a1 = ((i + 1) / ribCount) * Math.PI * 2;
        const padA = 0.02;

        ctx.fillStyle = frescoTints[(r + i) % frescoTints.length];
        ctx.beginPath();
        ctx.arc(OCULUS_X, OCULUS_Y, rOuter - 5, a0 + padA, a1 - padA);
        ctx.arc(OCULUS_X, OCULUS_Y, rInner + 5, a1 - padA, a0 + padA, true);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(72, 54, 36, 0.13)';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        const insetR0 = rInner + 11;
        const insetR1 = rOuter - 11;
        if (insetR1 > insetR0 + 6) {
          ctx.strokeStyle = 'rgba(201, 152, 63, 0.16)';
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(OCULUS_X, OCULUS_Y, insetR1, a0 + padA * 1.6, a1 - padA * 1.6);
          ctx.arc(OCULUS_X, OCULUS_Y, insetR0, a1 - padA * 1.6, a0 + padA * 1.6, true);
          ctx.closePath();
          ctx.stroke();
        }
      }
    }

    // Glowing oculus ring skylight inside the dome vault.
    const oculusGrad = ctx.createRadialGradient(OCULUS_X, OCULUS_Y, 6, OCULUS_X, OCULUS_Y, 76);
    oculusGrad.addColorStop(0, 'rgba(255, 252, 238, 0.94)');
    oculusGrad.addColorStop(0.55, 'rgba(248, 228, 182, 0.65)');
    oculusGrad.addColorStop(1, 'rgba(232, 196, 116, 0)');
    ctx.fillStyle = oculusGrad;
    ctx.beginPath();
    ctx.arc(OCULUS_X, OCULUS_Y, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(92, 69, 43, 0.28)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(OCULUS_X, OCULUS_Y, 64, 0, Math.PI * 2);
    ctx.stroke();

    // Central wet-plaster fresco wall backing for crisp legibility of rails & nodes.
    const wallGrad = ctx.createRadialGradient(
      ARCH_CENTER_X,
      390,
      50,
      ARCH_CENTER_X,
      390,
      460
    );
    wallGrad.addColorStop(0, 'rgba(247, 237, 215, 0.72)');
    wallGrad.addColorStop(0.75, 'rgba(234, 216, 182, 0.48)');
    wallGrad.addColorStop(1, 'rgba(196, 169, 128, 0.14)');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(160, 150, 960, 500);

    // Faint sinopia plaster guide lines.
    ctx.strokeStyle = 'rgba(164, 74, 50, 0.11)';
    ctx.lineWidth = 1;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(ARCH_CENTER_X, 156);
    ctx.lineTo(ARCH_CENTER_X, 640);
    ctx.moveTo(220, 392);
    ctx.lineTo(1060, 392);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  _drawArchedStonework(ctx) {
    const rng = createRng(481516);
    const stonePalette = ['#cbb79a', '#bfa888', '#b59d7d', '#d3c1a5', '#a99173'];

    ctx.save();

    // Left and right flanking masonry piers + upper spandrel stone fill above the arch.
    const drawPier = (xStart, pierWidth, alignRight) => {
      const courseH = 34;
      for (let row = 0; row * courseH < LOGICAL_HEIGHT; row += 1) {
        const y = row * courseH;
        const offset = (row % 2) * 30;
        let x = xStart - offset;
        while (x < xStart + pierWidth) {
          const blockW = 54 + Math.floor(rng() * 24);
          const bx = Math.max(xStart, x);
          const bw = Math.min(x + blockW, xStart + pierWidth) - bx;
          if (bw > 6) {
            ctx.fillStyle = stonePalette[Math.floor(rng() * stonePalette.length)];
            ctx.fillRect(bx, y, bw, courseH);

            ctx.fillStyle = 'rgba(255, 246, 224, 0.24)';
            ctx.fillRect(bx + 1, y + 1, Math.max(0, bw - 2), 2);

            ctx.fillStyle = 'rgba(38, 29, 20, 0.3)';
            ctx.fillRect(bx, y + courseH - 2, bw, 2);

            ctx.strokeStyle = 'rgba(48, 37, 27, 0.44)';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(bx, y, bw, courseH);

            ctx.fillStyle = 'rgba(48, 36, 24, 0.14)';
            for (let s = 0; s < 3; s += 1) {
              ctx.fillRect(
                bx + 4 + rng() * Math.max(2, bw - 8),
                y + 5 + rng() * (courseH - 10),
                1.5,
                1.5
              );
            }
          }
          x += blockW;
        }
      }

      const shadeGrad = ctx.createLinearGradient(
        alignRight ? xStart : xStart + pierWidth - 26,
        0,
        alignRight ? xStart + 26 : xStart + pierWidth,
        0
      );
      if (alignRight) {
        shadeGrad.addColorStop(0, 'rgba(30, 24, 18, 0.45)');
        shadeGrad.addColorStop(1, 'rgba(30, 24, 18, 0)');
      } else {
        shadeGrad.addColorStop(0, 'rgba(30, 24, 18, 0)');
        shadeGrad.addColorStop(1, 'rgba(30, 24, 18, 0.45)');
      }
      ctx.fillStyle = shadeGrad;
      ctx.fillRect(xStart, 0, pierWidth, LOGICAL_HEIGHT);

      // Carved terracotta cornice caps at springline & lower plinth.
      const edgeX = alignRight ? xStart - 8 : xStart;
      for (const bandY of [ARCH_SPRING_Y - 4, 636]) {
        ctx.fillStyle = '#974530';
        ctx.fillRect(edgeX, bandY, pierWidth + 8, 14);
        ctx.strokeStyle = '#312319';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(edgeX, bandY, pierWidth + 8, 14);

        ctx.fillStyle = 'rgba(232, 196, 116, 0.35)';
        ctx.fillRect(edgeX + 2, bandY + 2, pierWidth + 4, 2);
      }
    };

    drawPier(0, PIER_WIDTH, false);
    drawPier(LOGICAL_WIDTH - PIER_WIDTH, PIER_WIDTH, true);

    // Upper spandrel masonry courses tucked cleanly behind the arch extrados.
    const halfSpan = ARCH_CENTER_X - PIER_WIDTH;
    const halfAngle = Math.asin(halfSpan / ARCH_INNER_R);
    const startAngle = -Math.PI * 0.5 - halfAngle - 0.01;
    const endAngle = -Math.PI * 0.5 + halfAngle + 0.01;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(PIER_WIDTH, 0);
    ctx.lineTo(LOGICAL_WIDTH - PIER_WIDTH, 0);
    ctx.lineTo(LOGICAL_WIDTH - PIER_WIDTH, ARCH_SPRING_Y);
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_OUTER_R, endAngle, startAngle, true);
    ctx.lineTo(PIER_WIDTH, ARCH_SPRING_Y);
    ctx.closePath();
    ctx.clip();

    const spandrelH = 30;
    for (let row = 0; row * spandrelH < ARCH_SPRING_Y; row += 1) {
      const y = row * spandrelH;
      let x = PIER_WIDTH - (row % 2) * 32;
      while (x < LOGICAL_WIDTH - PIER_WIDTH) {
        const w = 58 + Math.floor(rng() * 24);
        ctx.fillStyle = stonePalette[Math.floor(rng() * stonePalette.length)];
        ctx.fillRect(x, y, w, spandrelH);
        ctx.strokeStyle = 'rgba(48, 37, 27, 0.38)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x, y, w, spandrelH);
        x += w;
      }
    }
    ctx.restore();

    // Arch drop shadow cast onto rear dome vault.
    ctx.strokeStyle = 'rgba(26, 20, 14, 0.28)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y + 8, ARCH_INNER_R + 22, startAngle, endAngle);
    ctx.stroke();

    // Terracotta extrados trim ring along the outer arch curve.
    ctx.fillStyle = '#994732';
    ctx.beginPath();
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_OUTER_R + 12, startAngle, endAngle);
    ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, ARCH_OUTER_R - 2, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2d2117';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Individual radial stone voussoirs + central gilded keystone.
    const voussoirCount = 25;
    const angleStep = (endAngle - startAngle) / voussoirCount;
    const midIdx = Math.floor(voussoirCount / 2);

    for (let i = 0; i < voussoirCount; i += 1) {
      const a0 = startAngle + i * angleStep;
      const a1 = a0 + angleStep;
      const isKeystone = i === midIdx;
      const rIn = isKeystone ? ARCH_INNER_R - 8 : ARCH_INNER_R;
      const rOut = isKeystone ? ARCH_OUTER_R + 8 : ARCH_OUTER_R;

      ctx.beginPath();
      ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, rOut, a0, a1);
      ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, rIn, a1, a0, true);
      ctx.closePath();

      ctx.fillStyle = isKeystone
        ? '#dcc08e'
        : stonePalette[Math.floor(rng() * stonePalette.length)];
      ctx.fill();

      ctx.strokeStyle = '#31251b';
      ctx.lineWidth = isKeystone ? 1.8 : 1.3;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 245, 220, 0.32)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(ARCH_CENTER_X, ARCH_CENTER_Y, rIn + 3, a0 + 0.004, a1 - 0.004);
      ctx.stroke();

      if (isKeystone) {
        const midA = (a0 + a1) * 0.5;
        const kx = ARCH_CENTER_X + Math.cos(midA) * ((rIn + rOut) * 0.5);
        const ky = ARCH_CENTER_Y + Math.sin(midA) * ((rIn + rOut) * 0.5);
        ctx.fillStyle = '#c9983f';
        ctx.beginPath();
        ctx.arc(kx, ky, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2c2015';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  _drawWoodBeam(ctx, x1, y1, x2, y2, thickness, seed = 1) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const length = Math.hypot(dx, dy);
    if (length < 1) {
      return;
    }
    const angle = Math.atan2(dy, dx);
    const rng = createRng(seed);

    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(angle);

    const halfT = thickness * 0.5;

    ctx.fillStyle = 'rgba(18, 13, 9, 0.34)';
    ctx.fillRect(0, -halfT + 4, length, thickness + 2);

    const woodGrad = ctx.createLinearGradient(0, -halfT, 0, halfT);
    woodGrad.addColorStop(0, '#8f6038');
    woodGrad.addColorStop(0.28, '#774c2a');
    woodGrad.addColorStop(0.75, '#59361c');
    woodGrad.addColorStop(1, '#3e2310');

    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, -halfT, length, thickness);

    ctx.strokeStyle = 'rgba(38, 20, 8, 0.34)';
    ctx.lineWidth = 1;
    const grainCount = Math.max(2, Math.floor(thickness / 5));
    for (let g = 0; g < grainCount; g += 1) {
      const gy = -halfT + 3 + (g + 0.5) * ((thickness - 6) / grainCount);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let seg = 28; seg <= length; seg += 28) {
        const wave = (rng() - 0.5) * 2.2;
        ctx.lineTo(seg, gy + wave);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(235, 198, 138, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(1, -halfT + 1.5);
    ctx.lineTo(length - 1, -halfT + 1.5);
    ctx.stroke();

    ctx.strokeStyle = '#26170c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, -halfT, length, thickness);

    ctx.restore();
  }

  _drawRopeLashing(ctx, cx, cy, size = 18) {
    ctx.save();
    ctx.translate(cx, cy);

    const drawDiagonalWrap = (rot) => {
      ctx.save();
      ctx.rotate(rot);
      for (let i = -1; i <= 1; i += 1) {
        const offset = i * 4.2;
        ctx.strokeStyle = '#2a1d11';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(-size * 0.6, offset);
        ctx.lineTo(size * 0.6, offset);
        ctx.stroke();

        ctx.strokeStyle = '#c8a56d';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-size * 0.56, offset);
        ctx.lineTo(size * 0.56, offset);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 240, 200, 0.45)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(-size * 0.5, offset - 0.8);
        ctx.lineTo(size * 0.5, offset - 0.8);
        ctx.stroke();
      }
      ctx.restore();
    };

    drawDiagonalWrap(Math.PI * 0.25);
    drawDiagonalWrap(-Math.PI * 0.25);

    ctx.restore();
  }

  _drawPulleyBlock(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = '#5a381d';
    ctx.strokeStyle = '#24160b';
    ctx.lineWidth = 1.5;
    traceRoundedRect(ctx, -11, -15, 22, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#b4873a';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2b1e10';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#2b1e10';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawTimberScaffolding(ctx) {
    // Diagonal knee braces in upper corners & lower side bays.
    this._drawWoodBeam(ctx, 92, 232, 224, 108, 15, 11);
    this._drawWoodBeam(ctx, 1188, 232, 1056, 108, 15, 12);
    this._drawWoodBeam(ctx, 92, 412, 198, 290, 14, 13);
    this._drawWoodBeam(ctx, 1188, 412, 1082, 290, 14, 14);
    this._drawWoodBeam(ctx, 92, 616, 196, 492, 14, 15);
    this._drawWoodBeam(ctx, 1188, 616, 1084, 492, 14, 16);

    // Upper gallery cross-beams (split cleanly into left/right tie beams so the center arch keystone remains visible).
    this._drawWoodBeam(ctx, 48, 108, 306, 108, 18, 21);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 306, 108, LOGICAL_WIDTH - 48, 108, 18, 22);

    // Side cantilevered scaffold platforms.
    this._drawWoodBeam(ctx, 56, 290, 206, 290, 16, 23);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 206, 290, LOGICAL_WIDTH - 56, 290, 16, 24);
    this._drawWoodBeam(ctx, 56, 492, 206, 492, 16, 25);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 206, 492, LOGICAL_WIDTH - 56, 492, 16, 26);

    // Main vertical scaffold standards on left and right towers.
    this._drawWoodBeam(ctx, 88, 28, 88, LOGICAL_HEIGHT - 24, 20, 31);
    this._drawWoodBeam(ctx, 154, 28, 154, LOGICAL_HEIGHT - 24, 18, 32);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 154, 28, LOGICAL_WIDTH - 154, LOGICAL_HEIGHT - 24, 18, 33);
    this._drawWoodBeam(ctx, LOGICAL_WIDTH - 88, 28, LOGICAL_WIDTH - 88, LOGICAL_HEIGHT - 24, 20, 34);

    // Lower workshop deck plank & supporting floor joists.
    this._drawWoodBeam(ctx, 36, 658, LOGICAL_WIDTH - 36, 658, 24, 41);
    for (let x = 250; x <= 1030; x += 260) {
      this._drawWoodBeam(ctx, x, 668, x, LOGICAL_HEIGHT - 20, 16, 50 + x);
    }

    // Static vertical rigging ropes along outer scaffold shafts + pulley blocks.
    for (const rx of [121, LOGICAL_WIDTH - 121]) {
      ctx.save();
      ctx.strokeStyle = 'rgba(26, 18, 10, 0.35)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(rx + 2, 120);
      ctx.lineTo(rx + 2, 652);
      ctx.stroke();

      ctx.strokeStyle = '#c59e62';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(rx, 120);
      ctx.lineTo(rx, 652);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(92, 64, 30, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rx, 120);
      ctx.lineTo(rx, 652);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      this._drawPulleyBlock(ctx, rx, 146);
    }

    // Hemp rope lashings at major scaffold timber joints.
    const lashingPoints = [
      [88, 108],
      [154, 108],
      [LOGICAL_WIDTH - 154, 108],
      [LOGICAL_WIDTH - 88, 108],
      [88, 290],
      [154, 290],
      [LOGICAL_WIDTH - 154, 290],
      [LOGICAL_WIDTH - 88, 290],
      [88, 492],
      [154, 492],
      [LOGICAL_WIDTH - 154, 492],
      [LOGICAL_WIDTH - 88, 492],
      [88, 658],
      [154, 658],
      [LOGICAL_WIDTH - 154, 658],
      [LOGICAL_WIDTH - 88, 658],
    ];
    for (const [lx, ly] of lashingPoints) {
      this._drawRopeLashing(ctx, lx, ly, 20);
    }
  }

  _drawDynamicRigging(ctx, elapsed) {
    // Two gently swaying brass workshop lanterns suspended cleanly inside the upper scaffold tie beams.
    const lanterns = [
      { anchorX: 256, anchorY: 117, length: 76, phase: 0.2 },
      { anchorX: LOGICAL_WIDTH - 256, anchorY: 117, length: 76, phase: 1.9 },
    ];

    for (const lantern of lanterns) {
      const sway = Math.sin(elapsed * 0.95 + lantern.phase) * 0.032;
      const tipX = lantern.anchorX + Math.sin(sway) * lantern.length;
      const tipY = lantern.anchorY + Math.cos(sway) * lantern.length;

      ctx.save();

      // Wrought-iron mounting ring at timber anchor.
      ctx.strokeStyle = '#302319';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lantern.anchorX, lantern.anchorY, 3.5, 0, Math.PI * 2);
      ctx.stroke();

      // Hemp rope cord.
      ctx.strokeStyle = '#332314';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(lantern.anchorX, lantern.anchorY + 2);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = '#c8a368';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(lantern.anchorX, lantern.anchorY + 2);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Warm flickering oil-lantern glow halo.
      const flicker = 0.88 + Math.sin(elapsed * 7.3 + lantern.phase * 4) * 0.07;
      const halo = ctx.createRadialGradient(tipX, tipY + 14, 4, tipX, tipY + 14, 92 * flicker);
      halo.addColorStop(0, 'rgba(255, 224, 145, 0.42)');
      halo.addColorStop(0.45, 'rgba(236, 174, 78, 0.16)');
      halo.addColorStop(1, 'rgba(236, 174, 78, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(tipX, tipY + 14, 96, 0, Math.PI * 2);
      ctx.fill();

      // Brass lantern housing.
      ctx.translate(tipX, tipY);
      ctx.rotate(-sway * 0.7);

      ctx.fillStyle = '#31251b';
      ctx.strokeStyle = '#c9983f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-8, 2);
      ctx.lineTo(8, 2);
      ctx.lineTo(10, 22);
      ctx.lineTo(-10, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 226, 138, ${(0.86 * flicker).toFixed(3)})`;
      ctx.fillRect(-5, 6, 10, 12);

      ctx.fillStyle = '#9c732e';
      ctx.beginPath();
      ctx.moveTo(-11, 2);
      ctx.lineTo(0, -6);
      ctx.lineTo(11, 2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  _drawAmbientLighting(ctx, elapsed) {
    ctx.save();

    // Volumetric golden sunbeams streaming diagonally from the dome oculus.
    const beamBreath = 0.88 + Math.sin(elapsed * 0.55) * 0.12;
    const rays = [
      { topX: 590, topW: 48, botX: 330, botW: 210, alpha: 0.08 * beamBreath },
      { topX: 640, topW: 62, botX: 620, botW: 250, alpha: 0.09 * beamBreath },
      { topX: 690, topW: 46, botX: 930, botW: 200, alpha: 0.07 * beamBreath },
    ];

    for (const ray of rays) {
      const grad = ctx.createLinearGradient(ray.topX, OCULUS_Y - 24, ray.botX, 668);
      grad.addColorStop(0, `rgba(255, 244, 206, ${(ray.alpha * 1.45).toFixed(4)})`);
      grad.addColorStop(0.55, `rgba(255, 232, 175, ${ray.alpha.toFixed(4)})`);
      grad.addColorStop(1, 'rgba(255, 232, 175, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ray.topX - ray.topW * 0.5, OCULUS_Y - 24);
      ctx.lineTo(ray.topX + ray.topW * 0.5, OCULUS_Y - 24);
      ctx.lineTo(ray.botX + ray.botW * 0.5, 668);
      ctx.lineTo(ray.botX - ray.botW * 0.5, 668);
      ctx.closePath();
      ctx.fill();
    }

    // Drifting sunlit plaster dust motes.
    for (const mote of this._dustMotes) {
      const x =
        210 +
        (((mote.baseX - 210 + elapsed * mote.speedX + Math.sin(elapsed * 0.8 + mote.phase) * 14) %
          860 +
          860) %
          860);
      const y =
        130 +
        (((mote.baseY - 130 + elapsed * mote.speedY) % 510 + 510) % 510);
      const twinkle = 0.65 + Math.sin(elapsed * 2.1 + mote.phase) * 0.35;

      ctx.fillStyle = `rgba(255, 244, 205, ${(mote.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Atmospheric edge vignette framing the dome workspace.
    const vig = ctx.createRadialGradient(
      ARCH_CENTER_X,
      360,
      340,
      ARCH_CENTER_X,
      360,
      LOGICAL_WIDTH * 0.68
    );
    vig.addColorStop(0, 'rgba(18, 14, 10, 0)');
    vig.addColorStop(0.76, 'rgba(20, 16, 12, 0.14)');
    vig.addColorStop(1, 'rgba(14, 12, 10, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.restore();
  }

  _drawInnerFrameBorder(ctx) {
    const outerPad = 20;
    const innerPad = 28;

    ctx.save();
    ctx.strokeStyle = '#252d39';
    ctx.lineWidth = 2;
    ctx.strokeRect(
      outerPad,
      outerPad,
      LOGICAL_WIDTH - outerPad * 2,
      LOGICAL_HEIGHT - outerPad * 2
    );

    ctx.strokeStyle = '#c9983f';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(
      innerPad,
      innerPad,
      LOGICAL_WIDTH - innerPad * 2,
      LOGICAL_HEIGHT - innerPad * 2
    );

    const offsets = [
      [46, 46],
      [LOGICAL_WIDTH - 46, 46],
      [46, LOGICAL_HEIGHT - 46],
      [LOGICAL_WIDTH - 46, LOGICAL_HEIGHT - 46],
    ];
    for (const [rx, ry] of offsets) {
      ctx.save();
      ctx.translate(rx, ry);
      ctx.strokeStyle = '#c9983f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#c9983f';
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(3.5, 0);
      ctx.lineTo(0, 3.5);
      ctx.lineTo(-3.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
