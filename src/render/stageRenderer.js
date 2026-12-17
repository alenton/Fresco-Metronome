import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../core/viewport.js';
import { renderWorkshopHud } from '../ui/hudRenderer.js';
import { BackgroundRenderer } from './backgroundRenderer.js';

let fallbackBackgroundRenderer = null;

function getBackgroundRenderer(renderer) {
  if (renderer) {
    return renderer;
  }
  if (!fallbackBackgroundRenderer) {
    fallbackBackgroundRenderer = new BackgroundRenderer();
  }
  return fallbackBackgroundRenderer;
}

export const PALETTE = Object.freeze({
  parchmentCenter: '#f3e7cf',
  parchmentMid: '#e6d3af',
  parchmentEdge: '#cfb386',
  inkDark: '#2a1f15',
  inkMuted: 'rgba(44, 32, 21, 0.62)',
  sinopia: 'rgba(164, 74, 50, 0.16)',
  sepiaLine: 'rgba(58, 43, 29, 0.15)',
  goldLeaf: '#c9983f',
  goldBright: '#e8c474',
  slateAccent: '#252d39',
  slateDeep: '#181e27',
  terracotta: '#a64832',
  cobalt: '#2f5d80',
});

/**
 * Formats seconds as MM:SS.d for workshop HUD timers.
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatElapsedClock(totalSeconds) {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * Traces a chamfered Renaissance rectangular path centered at (cx, cy).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} width
 * @param {number} height
 * @param {number} cut
 */
export function traceChamferRect(ctx, cx, cy, width, height, cut = 14) {
  const x0 = cx - width * 0.5;
  const y0 = cy - height * 0.5;
  const x1 = cx + width * 0.5;
  const y1 = cy + height * 0.5;
  const c = Math.max(2, Math.min(cut, width * 0.25, height * 0.25));

  ctx.beginPath();
  ctx.moveTo(x0 + c, y0);
  ctx.lineTo(x1 - c, y0);
  ctx.lineTo(x1, y0 + c);
  ctx.lineTo(x1, y1 - c);
  ctx.lineTo(x1 - c, y1);
  ctx.lineTo(x0 + c, y1);
  ctx.lineTo(x0, y1 - c);
  ctx.lineTo(x0, y0 + c);
  ctx.closePath();
}

/**
 * Draws a Renaissance cartouche panel centered at (cx, cy).
 */
export function drawChamferPlaque(
  ctx,
  {
    cx,
    cy,
    width,
    height,
    cut = 16,
    fill = 'rgba(243, 231, 207, 0.95)',
    borderColor = PALETTE.slateAccent,
    accentColor = PALETTE.goldLeaf,
  }
) {
  ctx.save();
  ctx.shadowColor = 'rgba(16, 19, 24, 0.28)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = fill;
  traceChamferRect(ctx, cx, cy, width, height, cut);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  traceChamferRect(ctx, cx, cy, width, height, cut);
  ctx.stroke();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, cx, cy, width - 12, height - 12, Math.max(4, cut - 4));
  ctx.stroke();
  ctx.restore();
}

/**
 * Renders an interactive Renaissance button from a { x, y, w, h, label, variant } spec.
 */
export function drawCanvasButton(ctx, button, isHovered = false) {
  const { x, y, w, h, label, variant = 'primary' } = button;
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;

  let fill = isHovered ? '#313c4b' : PALETTE.slateAccent;
  let border = isHovered ? PALETTE.goldBright : PALETTE.goldLeaf;
  let textColor = '#f5ead4';

  if (variant === 'secondary') {
    fill = isHovered ? 'rgba(222, 196, 154, 0.98)' : 'rgba(235, 217, 184, 0.94)';
    border = isHovered ? PALETTE.inkDark : PALETTE.slateAccent;
    textColor = PALETTE.inkDark;
  } else if (variant === 'danger') {
    fill = isHovered ? '#b9543c' : PALETTE.terracotta;
    border = isHovered ? PALETTE.goldBright : '#e4c291';
    textColor = '#fbf3e4';
  }

  ctx.save();
  if (isHovered) {
    ctx.shadowColor = 'rgba(201, 152, 63, 0.35)';
    ctx.shadowBlur = 12;
  }
  ctx.fillStyle = fill;
  traceChamferRect(ctx, cx, cy, w, h, 8);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = border;
  ctx.lineWidth = isHovered ? 2 : 1.5;
  traceChamferRect(ctx, cx, cy, w, h, 8);
  ctx.stroke();

  ctx.fillStyle = textColor;
  const fontSize = h <= 34 || w <= 165 ? 11.5 : 14;
  ctx.font = `600 ${fontSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 0.5, Math.max(40, w - 12));
  ctx.restore();
}

/**
 * Draws a centered brass-trimmed dark-slate nameplate along the lower scaffold beam.
 */
function drawFooterPlate(ctx, text, y = 660) {
  ctx.save();
  ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  const metrics = ctx.measureText ? ctx.measureText(text) : { width: text.length * 7 };
  const plateW = Math.max(260, Math.ceil(metrics.width + 44));
  const cx = LOGICAL_WIDTH * 0.5;

  ctx.fillStyle = 'rgba(24, 30, 39, 0.92)';
  traceChamferRect(ctx, cx, y, plateW, 28, 7);
  ctx.fill();

  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.1;
  traceChamferRect(ctx, cx, y, plateW, 28, 7);
  ctx.stroke();

  ctx.fillStyle = '#efe0c2';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 0.5);
  ctx.restore();
}

/**
 * Draws the shared procedural Renaissance dome, stonework, timber scaffold, and ambient lighting.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} elapsed
 * @param {{ dpr?: number, washAlpha?: number, backgroundRenderer?: BackgroundRenderer }} [options]
 */
export function drawAtelierBackdrop(ctx, elapsed = 0, options = {}) {
  const { dpr = 1, washAlpha = 0, backgroundRenderer = null } = options;
  const renderer = getBackgroundRenderer(backgroundRenderer);
  renderer.render(ctx, elapsed, { dpr, washAlpha });
}

function drawOrnamentalDivider(ctx, cx, y, halfWidth = 170) {
  ctx.save();
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - halfWidth, y);
  ctx.lineTo(cx - 14, y);
  ctx.moveTo(cx + 14, y);
  ctx.lineTo(cx + halfWidth, y);
  ctx.stroke();

  ctx.fillStyle = PALETTE.goldLeaf;
  ctx.beginPath();
  ctx.moveTo(cx, y - 6);
  ctx.lineTo(cx + 6, y);
  ctx.lineTo(cx, y + 6);
  ctx.lineTo(cx - 6, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function renderTitleScreen(
  ctx,
  {
    elapsed = 0,
    dpr = 1,
    buttons = [],
    hoveredButtonId = null,
    backgroundRenderer = null,
    campaignSummary = null,
  }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.08, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 296;

  drawTitleAtelierIllustration(ctx, cx, cy, elapsed);

  drawChamferPlaque(ctx, { cx, cy, width: 620, height: 274, cut: 18 });

  // Pendulum emblem inside title cartouche.
  const swing = Math.sin(elapsed * 2.2) * 0.36;
  const pivotX = cx;
  const pivotY = cy - 64;
  const armLen = 32;
  const tipX = pivotX + Math.sin(swing) * armLen;
  const tipY = pivotY - Math.cos(swing) * armLen;

  ctx.save();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 102);
  ctx.lineTo(cx - 17, cy - 62);
  ctx.lineTo(cx + 17, cy - 62);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(pivotX, pivotY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  ctx.fillStyle = PALETTE.goldBright;
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 40px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO METRONOME', cx, cy - 16);

  drawOrnamentalDivider(ctx, cx, cy + 14, 210);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 13.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('G1679  ·  RENAISSANCE DOME ATELIER', cx, cy + 38);

  // Three concise pill rules along the lower cartouche frieze.
  const rules = [
    { label: 'SEPARATE  +  &  -  SAME CHARGES', color: '#9c6c22' },
    { label: 'MATCH  PENDULUM  CADENCE', color: PALETTE.slateAccent },
    { label: 'WIPE  WET  LIME  PLASTER', color: PALETTE.terracotta },
  ];
  const chipW = 180;
  const chipGap = 12;
  const startChipX = cx - chipW - chipGap;
  for (let i = 0; i < rules.length; i += 1) {
    const rcx = startChipX + i * (chipW + chipGap);
    const rcy = cy + 72;
    ctx.fillStyle = 'rgba(37, 45, 57, 0.08)';
    traceChamferRect(ctx, rcx, rcy, chipW, 24, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 43, 29, 0.24)';
    ctx.lineWidth = 1;
    traceChamferRect(ctx, rcx, rcy, chipW, 24, 6);
    ctx.stroke();

    ctx.fillStyle = rules[i].color;
    ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(rules[i].label, rcx, rcy + 0.5);
  }

  // Campaign progress badge inside cartouche footer.
  if (campaignSummary) {
    const { totalStars = 0, maxStars = 21, completedCount = 0, totalLevels = 7 } = campaignSummary;
    const summaryText =
      completedCount > 0 || totalStars > 0
        ? `CAMPAIGN PROGRESS  ·  ${completedCount} / ${totalLevels} VAULTS  ·  ${totalStars} / ${maxStars} STARS`
        : 'SEVEN DOME VAULTS  ·  APPRENTICE TO GRAND CUPOLA';
    ctx.fillStyle = completedCount > 0 ? '#7d5717' : 'rgba(44, 32, 21, 0.58)';
    ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(summaryText, cx, cy + 106);
  }
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(44, 32, 21, 0.72)';
  ctx.font = '600 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('ENTER / SPACE: START CAMPAIGN   ·   D / L: DOME MAP', cx, 594);
  ctx.restore();

  drawFooterPlate(ctx, `1280 × 720 LOGICAL STAGE  ·  DPR ${dpr.toFixed(2)}×`);
}

function drawTitleAtelierIllustration(ctx, cx, cy, elapsed) {
  ctx.save();

  // Outer engraved dome compass rings behind cartouche.
  ctx.strokeStyle = 'rgba(37, 45, 57, 0.34)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 238, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(201, 152, 63, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  // Brass astrolabe radial degree ticks.
  ctx.strokeStyle = 'rgba(130, 96, 40, 0.36)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = 224;
    const r1 = i % 3 === 0 ? 246 : 234;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Symmetrical flanking brass rail miniatures & charged mosaic nodes.
  const leftRailX0 = 108;
  const leftRailX1 = 304;
  const rightRailX0 = 976;
  const rightRailX1 = 1172;
  const railY = 300;
  const osc = Math.sin(elapsed * 1.45);

  for (const [x0, x1] of [
    [leftRailX0, leftRailX1],
    [rightRailX0, rightRailX1],
  ]) {
    ctx.fillStyle = 'rgba(42, 31, 21, 0.35)';
    ctx.fillRect(x0, railY - 6, x1 - x0, 12);
    ctx.strokeStyle = PALETTE.goldLeaf;
    ctx.lineWidth = 2;
    ctx.strokeRect(x0, railY - 6, x1 - x0, 12);
  }

  // Left + Sun-Gold mosaic node & right - Lapis-Cobalt mosaic node gently cruising their rails.
  const posX = (leftRailX0 + leftRailX1) * 0.5 + osc * 52;
  const negX = (rightRailX0 + rightRailX1) * 0.5 - osc * 52;

  drawIllustrationNode(ctx, posX, railY, '+', '#e8b64c', '#fff4cc', '#70490f');
  drawIllustrationNode(ctx, negX, railY, '-', '#3a75a6', '#d6ecff', '#16324c');

  // Suspended flanking timber scaffold miniature platforms hanging beside the cupola.
  const swingWave = Math.sin(elapsed * 2.1) * 18;
  drawIllustrationPlatform(ctx, 206, 420 + swingWave, '48 BPM');
  drawIllustrationPlatform(ctx, 1074, 420 - swingWave, 'SYNC');

  ctx.restore();
}

function drawIllustrationNode(ctx, x, y, symbol, fill, core, stroke) {
  ctx.save();
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 28);
  halo.addColorStop(0, symbol === '+' ? 'rgba(244, 198, 86, 0.45)' : 'rgba(66, 134, 196, 0.45)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (symbol === '+') {
    ctx.arc(x, y, 16, 0, Math.PI * 2);
  } else {
    const r = 15.5;
    const cut = 6.5;
    ctx.moveTo(x - r + cut, y - r);
    ctx.lineTo(x + r - cut, y - r);
    ctx.lineTo(x + r, y - r + cut);
    ctx.lineTo(x + r, y + r - cut);
    ctx.lineTo(x + r - cut, y + r);
    ctx.lineTo(x - r + cut, y + r);
    ctx.lineTo(x - r, y + r - cut);
    ctx.lineTo(x - r, y - r + cut);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = core;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 6, y);
  ctx.lineTo(x + 6, y);
  if (symbol === '+') {
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x, y + 6);
  }
  ctx.stroke();
  ctx.restore();
}

function drawIllustrationPlatform(ctx, cx, cy, caption) {
  ctx.save();
  ctx.strokeStyle = 'rgba(184, 146, 86, 0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 26, 316);
  ctx.lineTo(cx - 26, cy - 8);
  ctx.moveTo(cx + 26, 316);
  ctx.lineTo(cx + 26, cy - 8);
  ctx.stroke();

  ctx.fillStyle = '#734826';
  ctx.strokeStyle = '#26170c';
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx - 38, cy - 8, 76, 15);
  ctx.strokeRect(cx - 38, cy - 8, 76, 15);

  ctx.fillStyle = 'rgba(24, 30, 39, 0.85)';
  ctx.fillRect(cx - 30, cy + 16, 60, 18);
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - 30, cy + 16, 60, 18);

  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(caption, cx, cy + 25.5);
  ctx.restore();
}

/**
 * Draws a symmetric 5-point vector star centered at (cx, cy).
 */
export function drawStarGlyph(ctx, cx, cy, outerR = 10, filled = true) {
  const innerR = outerR * 0.44;
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI * 0.5 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();

  if (filled) {
    ctx.fillStyle = '#f1c75b';
    ctx.fill();
    ctx.strokeStyle = '#6c4912';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(42, 31, 21, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 31, 21, 0.34)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
  ctx.restore();
}

function drawPadlockGlyph(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.strokeStyle = 'rgba(58, 43, 29, 0.68)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, -3, 4.5, Math.PI, 0);
  ctx.stroke();

  ctx.fillStyle = 'rgba(58, 43, 29, 0.72)';
  ctx.fillRect(-6, -2, 12, 10);
  ctx.fillStyle = PALETTE.parchmentMid;
  ctx.beginPath();
  ctx.arc(0, 3, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const DOME_MAP_LAYOUT = Object.freeze([
  { index: 0, cx: 245, cy: 500, w: 206, h: 90 },
  { index: 1, cx: 640, cy: 500, w: 206, h: 90 },
  { index: 2, cx: 1035, cy: 500, w: 206, h: 90 },
  { index: 3, cx: 345, cy: 368, w: 206, h: 90 },
  { index: 4, cx: 640, cy: 368, w: 206, h: 90 },
  { index: 5, cx: 935, cy: 368, w: 206, h: 90 },
  { index: 6, cx: 640, cy: 224, w: 244, h: 98 },
]);

/**
 * Renders the 7-level Renaissance Dome Elevation Selector with unlock status, stars, and best times.
 */
export function renderLevelSelectScreen(
  ctx,
  {
    elapsed = 0,
    dpr = 1,
    levels = [],
    progression = null,
    summary = null,
    focusedIndex = 0,
    buttons = [],
    hoveredButtonId = null,
    backgroundRenderer = null,
  }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.14, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;

  // Dome map header plaque.
  drawChamferPlaque(ctx, { cx, cy: 84, width: 620, height: 74, cut: 14 });
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 28px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('GRAND CUPOLA DOME MAP', cx, 72);

  const totalStars = summary?.totalStars ?? 0;
  const maxStars = summary?.maxStars ?? 21;
  const completed = summary?.completedCount ?? 0;
  ctx.fillStyle = '#7d5717';
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${totalStars} / ${maxStars} STARS   ·   ${completed} / ${levels.length || 7} VAULTS PRESERVED`,
    cx,
    102
  );
  ctx.restore();

  // Architectural cupola silhouette arch & sequential progression ribs behind the 7 medallions.
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 96, 40, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(205, 520);
  ctx.quadraticCurveTo(320, 224, 640, 200);
  ctx.quadraticCurveTo(960, 224, 1075, 520);
  ctx.stroke();

  const ribConnections = [
    [0, 1],
    [1, 2],
    [0, 3],
    [1, 4],
    [2, 5],
    [3, 4],
    [4, 5],
    [3, 6],
    [4, 6],
    [5, 6],
  ];
  for (const [aIdx, bIdx] of ribConnections) {
    const a = DOME_MAP_LAYOUT[aIdx];
    const b = DOME_MAP_LAYOUT[bIdx];
    const bothUnlocked =
      progression && progression.isLevelUnlocked(aIdx) && progression.isLevelUnlocked(bIdx);
    ctx.strokeStyle = bothUnlocked ? 'rgba(201, 152, 63, 0.65)' : 'rgba(58, 43, 29, 0.24)';
    ctx.lineWidth = bothUnlocked ? 3.2 : 2;
    ctx.beginPath();
    ctx.moveTo(a.cx, a.cy);
    ctx.lineTo(b.cx, b.cy);
    ctx.stroke();
  }
  ctx.restore();

  // Render the 7 interactive Dome Vault medallions.
  for (let i = 0; i < DOME_MAP_LAYOUT.length; i += 1) {
    const slot = DOME_MAP_LAYOUT[i];
    const levelCfg = levels[i];
    if (!levelCfg) continue;

    const btnId = `select-level-${i + 1}`;
    const isUnlocked = progression ? progression.isLevelUnlocked(i) : true;
    const record = progression
      ? progression.getLevelRecord(levelCfg.id)
      : { completed: false, bestTime: null, stars: 0 };
    const isHovered = hoveredButtonId === btnId;
    const isFocused = focusedIndex === i;

    const fill = !isUnlocked
      ? 'rgba(204, 190, 164, 0.88)'
      : record.completed
        ? isHovered
          ? 'rgba(250, 240, 218, 0.99)'
          : 'rgba(244, 232, 206, 0.96)'
        : isHovered
          ? 'rgba(249, 237, 212, 0.98)'
          : 'rgba(238, 224, 195, 0.95)';
    const borderColor = !isUnlocked
      ? 'rgba(62, 54, 46, 0.55)'
      : isHovered || isFocused
        ? PALETTE.goldLeaf
        : PALETTE.slateAccent;
    const accentColor = !isUnlocked
      ? 'rgba(92, 82, 70, 0.35)'
      : record.completed
        ? '#459664'
        : PALETTE.goldLeaf;

    drawChamferPlaque(ctx, {
      cx: slot.cx,
      cy: slot.cy,
      width: slot.w,
      height: slot.h,
      cut: i === 6 ? 15 : 12,
      fill,
      borderColor,
      accentColor,
    });

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Title & Roman numeral.
    ctx.fillStyle = isUnlocked ? PALETTE.inkDark : 'rgba(58, 43, 29, 0.55)';
    ctx.font =
      i === 6
        ? '700 13.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif'
        : '700 12.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText(`${levelCfg.roman || i + 1} · ${levelCfg.name}`, slot.cx, slot.cy - slot.h * 0.27);

    // Middle row: 3 vector stars or lock emblem.
    if (isUnlocked) {
      const starSpacing = 22;
      for (let s = 0; s < 3; s += 1) {
        drawStarGlyph(
          ctx,
          slot.cx + (s - 1) * starSpacing,
          slot.cy + 1,
          8.5,
          s < record.stars
        );
      }
    } else {
      drawPadlockGlyph(ctx, slot.cx, slot.cy + 1, 1);
    }

    // Footer status strip inside card.
    const footerY = slot.cy + slot.h * 0.29;
    if (!isUnlocked) {
      ctx.fillStyle = 'rgba(58, 43, 29, 0.56)';
      ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText('LOCKED · COMPLETE PRIOR', slot.cx, footerY);
    } else if (record.completed && record.bestTime !== null) {
      ctx.fillStyle = '#265c3b';
      ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText(`BEST ${formatElapsedClock(record.bestTime)}  ·  ${levelCfg.baseBpm} BPM`, slot.cx, footerY);
    } else {
      ctx.fillStyle = '#8b5c1a';
      ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `READY  ·  ${levelCfg.baseBpm} BPM  ·  ${levelCfg.platforms?.length || 1} PLAT`,
        slot.cx,
        footerY
      );
    }
    ctx.restore();
  }

  for (const button of buttons) {
    if (button.visible !== false) {
      drawCanvasButton(ctx, button, button.id === hoveredButtonId);
    }
  }

  drawFooterPlate(ctx, 'CLICK VAULT OR PRESS 1-7 TO ENTER   ·   ARROWS + ENTER   ·   ESC: TITLE');
}

export function renderLevelIntroScreen(
  ctx,
  {
    elapsed = 0,
    dpr = 1,
    levelTitle = '',
    levelSubtitle = '',
    progress = 0,
    isRetry = false,
    tutorialDemo = null,
    buttons = [],
    hoveredButtonId = null,
    backgroundRenderer = null,
  }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.14, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;

  if (isRetry || !tutorialDemo) {
    const cy = 345;
    drawChamferPlaque(ctx, { cx, cy, width: 580, height: 264, cut: 18 });

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = PALETTE.terracotta;
    ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText('RESETTING DOME SCAFFOLD', cx, cy - 82);

    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText(levelTitle, cx, cy - 40);

    drawOrnamentalDivider(ctx, cx, cy - 10, 175);

    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = '500 16px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
    ctx.fillText(levelSubtitle, cx, cy + 20);

    const barW = 360;
    const barH = 10;
    const barX = cx - barW * 0.5;
    const barY = cy + 52;
    ctx.fillStyle = 'rgba(37, 45, 57, 0.16)';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.fillStyle = PALETTE.goldLeaf;
    ctx.fillRect(barX, barY, barW * Math.min(1, Math.max(0, progress)), barH);
    ctx.strokeStyle = PALETTE.slateAccent;
    ctx.lineWidth = 1.25;
    ctx.strokeRect(barX, barY, barW, barH);
    ctx.restore();

    for (const button of buttons) {
      drawCanvasButton(ctx, button, button.id === hoveredButtonId);
    }
    return;
  }

  // Full per-level Interactive Motion Video Tutorial & Instructions Modal (1064 x 554).
  const modalCy = 348;
  drawChamferPlaque(ctx, { cx, cy: modalCy, width: 1064, height: 554, cut: 18 });

  const briefing = tutorialDemo.getBriefingCopy();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Header band.
  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(briefing.eyebrow, cx, 92);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 28px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(levelTitle, cx, 120);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '500 13.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(levelSubtitle, cx, 146);

  drawOrnamentalDivider(ctx, cx, 160, 460);
  ctx.restore();

  // Left Column: Live Interactive Motion Video Simulator + Demo Controls caption.
  tutorialDemo.render(ctx);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tutorialDemo.mode === 'interactive' ? '#265c3b' : 'rgba(44, 32, 21, 0.72)';
  ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    tutorialDemo.mode === 'interactive'
      ? 'SANDBOX LIVE — DRAG ANY + / - TILE ABOVE OR CLICK WATCH TO RESUME DEMO'
      : 'INTERACTIVE MOTION GUIDE — CLICK OR DRAG ANY TILE ABOVE TO TRY YOURSELF!',
    402,
    502
  );

  // Right Column: Level Objectives, Step-by-Step Instructions, Hazard Watch & Controls Card.
  const panelX = 678;
  const panelW = 454;
  const panelCx = panelX + panelW * 0.5;

  // Stage Specs Card.
  ctx.fillStyle = PALETTE.slateDeep;
  traceChamferRect(ctx, panelCx, 192, panelW, 44, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, panelCx, 192, panelW, 44, 8);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('STAGE CONFIGURATION', panelCx, 181);
  ctx.fillStyle = '#f5ead4';
  ctx.font = '600 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(briefing.objective, panelCx, 202);

  // Step-by-step Instructions Card.
  ctx.fillStyle = 'rgba(37, 45, 57, 0.08)';
  traceChamferRect(ctx, panelCx, 316, panelW, 184, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58, 43, 29, 0.28)';
  ctx.lineWidth = 1.1;
  traceChamferRect(ctx, panelCx, 316, panelW, 184, 10);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('HOW TO PLAY THIS LEVEL', panelX + 16, 240);

  let cursorY = 264;
  for (const stepText of briefing.instructions) {
    const lines = wrapCanvasLines(ctx, stepText, panelW - 36).slice(0, 2);
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '600 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    for (const line of lines) {
      ctx.fillText(line, panelX + 16, cursorY);
      cursorY += 17;
    }
    cursorY += 9;
  }

  // Hazard Callout Card.
  ctx.fillStyle = 'rgba(166, 72, 50, 0.14)';
  traceChamferRect(ctx, panelCx, 446, panelW, 56, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.terracotta;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, panelCx, 446, panelW, 56, 8);
  ctx.stroke();

  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 10px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('FAILURE HAZARD WATCH', panelX + 14, 430);

  ctx.fillStyle = '#4c1e14';
  ctx.font = '600 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  const hazardLines = wrapCanvasLines(ctx, briefing.hazard, panelW - 28).slice(0, 2);
  hazardLines.forEach((line, idx) => {
    ctx.fillText(line, panelX + 14, 448 + idx * 15);
  });

  // Controls strip below hazard card.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(briefing.controls, panelCx, 498);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }

  drawFooterPlate(ctx, 'ENTER / SPACE: START LEVEL   ·   DRAG VIDEO TILES TO PRACTICE   ·   H: REPLAY GUIDE IN-GAME');
}

export function renderPlayingStage(
  ctx,
  {
    elapsed,
    dpr = 1,
    levelNumber = 1,
    totalLevels = 7,
    levelName = "Apprentice's Arch",
    levelTitle = '',
    playTime,
    buttons,
    hoveredButtonId,
    backgroundRenderer = null,
    metronome = null,
    platforms = [],
    railNetwork = null,
    plasterSystem = null,
    nodes = [],
    chargeHazard = null,
    particles = null,
    tutorialGuide = null,
    stageSyncProgress = null,
  }
) {
  const hazardShake = chargeHazard ? chargeHazard.getShakeOffset() : { x: 0, y: 0 };
  const particleShake = particles ? particles.getShakeOffset() : { x: 0, y: 0 };
  const shakeX = Math.abs(particleShake.x) > Math.abs(hazardShake.x) ? particleShake.x : hazardShake.x;
  const shakeY = Math.abs(particleShake.y) > Math.abs(hazardShake.y) ? particleShake.y : hazardShake.y;

  ctx.save();
  if (shakeX !== 0 || shakeY !== 0) {
    ctx.translate(shakeX, shakeY);
  }

  drawAtelierBackdrop(ctx, elapsed, { dpr, backgroundRenderer });

  if (metronome) {
    metronome.render(ctx);
  }

  if (Array.isArray(platforms) && platforms.length > 0) {
    for (const platform of platforms) {
      platform.render(ctx, metronome);
    }
  }

  if (railNetwork) {
    railNetwork.render(ctx, dpr);
  }

  if (plasterSystem && railNetwork) {
    plasterSystem.render(ctx, railNetwork, elapsed);
  }

  if (tutorialGuide) {
    tutorialGuide.render(ctx, { railNetwork, nodes, platforms, elapsed });
  }

  if (chargeHazard) {
    chargeHazard.renderWarnings(ctx, elapsed);
  }

  if (Array.isArray(nodes) && nodes.length > 0) {
    const orderedNodes = [...nodes].sort((a, b) => {
      const aActive = a.isShortCircuited ? 3 : a.isDragging ? 2 : a.isHovered ? 1 : 0;
      const bActive = b.isShortCircuited ? 3 : b.isDragging ? 2 : b.isHovered ? 1 : 0;
      return aActive - bActive;
    });
    for (const node of orderedNodes) {
      node.render(ctx, elapsed);
    }
  }

  if (chargeHazard) {
    chargeHazard.renderDischarge(ctx, elapsed);
  }

  if (particles) {
    particles.render(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  ctx.restore();

  const resolvedName =
    levelName || String(levelTitle).replace(/^level\s+[ivx0-9]+\s*·\s*/i, '');

  renderWorkshopHud(ctx, {
    levelNumber,
    totalLevels,
    levelName: resolvedName,
    playTime,
    metronome,
    platforms,
    plasterSystem,
    stageSyncProgress,
  });

  drawFooterPlate(
    ctx,
    'DRAG OR WASD / ARROWS: SLIDE   ·   TAB / 1-6: SELECT   ·   M: MUTE   ·   P: PAUSE   ·   R: RESTART'
  );

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

function drawScrimOverlay(ctx, tint = 'rgba(16, 19, 24, 0.62)') {
  ctx.save();
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.restore();
}

export function renderPauseOverlay(ctx, { playTime, buttons, hoveredButtonId }) {
  drawScrimOverlay(ctx, 'rgba(16, 20, 27, 0.64)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 365;
  drawChamferPlaque(ctx, { cx, cy, width: 460, height: 392, cut: 18 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('SIMULATION SUSPENDED', cx, cy - 148);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('PAUSED', cx, cy - 110);

  drawOrnamentalDivider(ctx, cx, cy - 78, 130);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 14px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`FROZEN AT ${formatElapsedClock(playTime)}`, cx, cy - 50);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

function wrapCanvasLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    const width = ctx.measureText ? ctx.measureText(candidate).width : candidate.length * 7;
    if (width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawDiagnosticEmblem(ctx, cx, cy, kind) {
  ctx.save();
  ctx.fillStyle = kind === 'shortCircuit' ? 'rgba(232, 182, 76, 0.16)' : 'rgba(166, 72, 50, 0.22)';
  ctx.strokeStyle = kind === 'shortCircuit' ? PALETTE.goldBright : '#e57b63';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (kind === 'shortCircuit') {
    // Stylized spark bolt.
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.moveTo(cx + 3, cy - 13);
    ctx.lineTo(cx - 7, cy + 1);
    ctx.lineTo(cx + 1, cy + 1);
    ctx.lineTo(cx - 3, cy + 13);
    ctx.lineTo(cx + 8, cy - 2);
    ctx.lineTo(cx, cy - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Stylized cracked lime stone hexagon/diamond.
    ctx.fillStyle = '#d4c3a3';
    ctx.strokeStyle = '#5a432b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 13);
    ctx.lineTo(cx + 12, cy - 3);
    ctx.lineTo(cx + 8, cy + 11);
    ctx.lineTo(cx - 8, cy + 11);
    ctx.lineTo(cx - 12, cy - 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#732919';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy - 9);
    ctx.lineTo(cx + 2, cy - 1);
    ctx.lineTo(cx - 2, cy + 4);
    ctx.lineTo(cx + 4, cy + 10);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderLevelClearOverlay(
  ctx,
  {
    levelTitle = '',
    playTime = 0,
    clearResult = null,
    buttons = [],
    hoveredButtonId = null,
  }
) {
  drawScrimOverlay(ctx, 'rgba(26, 22, 14, 0.58)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 352;
  drawChamferPlaque(ctx, { cx, cy, width: 560, height: 404, cut: 18 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.goldLeaf;
  ctx.font = '700 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('CADENCE SYNCHRONIZED  ·  STAGE DIAGNOSTIC', cx, cy - 164);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO PRESERVED', cx, cy - 128);

  drawOrnamentalDivider(ctx, cx, cy - 98, 175);

  const earnedStars = clearResult?.earnedStars ?? 3;
  for (let s = 0; s < 3; s += 1) {
    drawStarGlyph(ctx, cx + (s - 1) * 36, cy - 68, 14, s < earnedStars);
  }

  // Engraved slate diagnostic telemetry strip.
  const panelW = 496;
  const panelH = 62;
  const panelCy = cy - 14;
  ctx.fillStyle = PALETTE.slateDeep;
  traceChamferRect(ctx, cx, panelCy, panelW, panelH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.25;
  traceChamferRect(ctx, cx, panelCy, panelW, panelH, 10);
  ctx.stroke();

  for (const divX of [cx - 82, cx + 82]) {
    ctx.strokeStyle = 'rgba(201, 152, 63, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(divX, panelCy - 20);
    ctx.lineTo(divX, panelCy + 20);
    ctx.stroke();
  }

  const moisturePct = clearResult?.moisturePreservedPct ?? 100;
  const bestTimeVal = clearResult?.bestTime ?? playTime;
  const finalBpm = clearResult?.finalBpm ?? 80;
  const timeTag = clearResult?.isNewBestTime ? 'NEW RECORD!' : 'CLEAR TIME';

  const cols = [
    {
      x: cx - 164,
      label: timeTag,
      labelColor: clearResult?.isNewBestTime ? '#79db98' : '#b7a88b',
      value: formatElapsedClock(playTime),
      valueColor: '#f5ead4',
    },
    {
      x: cx,
      label: 'LIME MOISTURE',
      labelColor: '#b7a88b',
      value: `${moisturePct}% SAFE`,
      valueColor: moisturePct >= 40 ? '#79db98' : '#f0cb72',
    },
    {
      x: cx + 164,
      label: `BEST  (${finalBpm} BPM)`,
      labelColor: '#b7a88b',
      value: formatElapsedClock(bestTimeVal),
      valueColor: '#f0cb72',
    },
  ];
  for (const col of cols) {
    ctx.fillStyle = col.labelColor;
    ctx.font = '700 9.5px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(col.label, col.x, panelCy - 14);
    ctx.fillStyle = col.valueColor;
    ctx.font = '700 16px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(col.value, col.x, panelCy + 10);
  }

  // Current vault + next destination summary line.
  const nextCaption = clearResult?.nextLevelTitle
    ? `${levelTitle}  ·  NEXT: ${clearResult.nextLevelTitle}`
    : `${levelTitle}  ·  GRAND CUPOLA MASTERED`;
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 13px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(nextCaption, cx, cy + 36);

  ctx.fillStyle = 'rgba(44, 32, 21, 0.66)';
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('ENTER: CONTINUE   ·   R: REPLAY VAULT   ·   M: MUTE', cx, cy + 172);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

export function renderGameOverOverlay(
  ctx,
  {
    reason = '',
    diagnostics = null,
    playTime = 0,
    buttons = [],
    hoveredButtonId = null,
  }
) {
  drawScrimOverlay(ctx, 'rgba(28, 16, 15, 0.72)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 352;
  drawChamferPlaque(ctx, {
    cx,
    cy,
    width: 620,
    height: 416,
    cut: 18,
    accentColor: PALETTE.terracotta,
  });

  const diagType =
    diagnostics?.type ||
    (/short-circuit|charge|collid/i.test(reason) ? 'shortCircuit' : 'plasterOverwhelm');
  const diagHeadline =
    diagnostics?.headline ||
    (diagType === 'shortCircuit' ? 'SHORT-CIRCUIT DISCHARGE' : 'LIME PLASTER OVERWHELM');
  const diagCause =
    diagnostics?.cause || reason || 'The lime plaster hardened before cadence stabilized.';
  const diagDetail =
    diagnostics?.detail ||
    (diagType === 'shortCircuit'
      ? 'Two identical polarity mosaic tiles occupied or touched the same brass rail.'
      : 'An untended rail groove dried to 100% stone crust saturation.');
  const diagAdvice =
    diagnostics?.advice ||
    (diagType === 'shortCircuit'
      ? 'Tip: Park same-charge tiles on separate bridges or bays before crossing.'
      : 'Tip: Sweep nearby tiles across drying grooves before moisture hits critical levels.');
  const syncPct = diagnostics?.syncPct ?? 0;
  const peakPlasterPct = diagnostics?.peakPlasterPct ?? 0;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 12.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`WORKSHOP FAILURE  ·  ${diagHeadline}`, cx, cy - 170);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO SHATTERED', cx, cy - 134);

  drawOrnamentalDivider(ctx, cx, cy - 104, 195);

  // Dark slate diagnostic cause panel.
  const boxW = 556;
  const boxH = 88;
  const boxCy = cy - 42;
  ctx.fillStyle = PALETTE.slateDeep;
  traceChamferRect(ctx, cx, boxCy, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.terracotta;
  ctx.lineWidth = 1.5;
  traceChamferRect(ctx, cx, boxCy, boxW, boxH, 10);
  ctx.stroke();

  drawDiagnosticEmblem(ctx, cx - 236, boxCy, diagType);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffcfb8';
  ctx.font = '700 15.5px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(diagCause, cx - 196, boxCy - 18);

  ctx.fillStyle = '#ded1b8';
  ctx.font = '500 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  const wrappedDetail = wrapCanvasLines(ctx, diagDetail, 452).slice(0, 2);
  wrappedDetail.forEach((line, idx) => {
    ctx.fillText(line, cx - 196, boxCy + 6 + idx * 17);
  });

  // Coaching advice line.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#733424';
  ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(diagAdvice, cx, cy + 16);

  // Compact 3-column failure telemetry strip.
  const statCy = cy + 48;
  ctx.fillStyle = 'rgba(37, 45, 57, 0.1)';
  traceChamferRect(ctx, cx, statCy, boxW, 38, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(58, 43, 29, 0.22)';
  ctx.lineWidth = 1;
  traceChamferRect(ctx, cx, statCy, boxW, 38, 7);
  ctx.stroke();

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '700 11px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`FAILED AT ${formatElapsedClock(playTime)}`, cx - 175, statCy + 0.5);
  ctx.fillText(`SYNC REACHED ${syncPct}%`, cx, statCy + 0.5);
  ctx.fillText(`PEAK STONE ${peakPlasterPct}%`, cx + 175, statCy + 0.5);

  ctx.fillStyle = 'rgba(44, 32, 21, 0.68)';
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('PRESS R OR ENTER TO RETRY INSTANTLY   ·   ESC: DOME MAP', cx, cy + 186);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}
