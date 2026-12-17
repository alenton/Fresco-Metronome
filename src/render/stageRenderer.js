import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../core/viewport.js';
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
  ctx.font = '600 14px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 0.5);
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
  { elapsed, dpr, buttons, hoveredButtonId, backgroundRenderer = null }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.08, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 328;

  ctx.save();
  ctx.strokeStyle = 'rgba(37, 45, 57, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 186, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(201, 152, 63, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 176, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  drawChamferPlaque(ctx, { cx, cy, width: 560, height: 214, cut: 18 });

  // Pendulum emblem inside title cartouche.
  const swing = Math.sin(elapsed * 2.2) * 0.35;
  const pivotX = cx;
  const pivotY = cy - 42;
  const armLen = 30;
  const tipX = pivotX + Math.sin(swing) * armLen;
  const tipY = pivotY - Math.cos(swing) * armLen;

  ctx.save();
  ctx.strokeStyle = PALETTE.inkDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 78);
  ctx.lineTo(cx - 16, cy - 40);
  ctx.lineTo(cx + 16, cy - 40);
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
  ctx.fillText('FRESCO METRONOME', cx, cy + 2);

  drawOrnamentalDivider(ctx, cx, cy + 32, 180);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 14px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('G1679  ·  RENAISSANCE DOME ATELIER', cx, cy + 60);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(44, 32, 21, 0.72)';
  ctx.font = '600 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('PRESS ENTER OR SPACE TO ENTER THE SCAFFOLD', cx, 558);
  ctx.restore();

  drawFooterPlate(ctx, `1280 × 720 LOGICAL STAGE  ·  DPR ${dpr.toFixed(2)}×`);
}

export function renderLevelIntroScreen(
  ctx,
  { elapsed, dpr = 1, levelTitle, levelSubtitle, progress, buttons, hoveredButtonId, backgroundRenderer = null }
) {
  drawAtelierBackdrop(ctx, elapsed, { dpr, washAlpha: 0.14, backgroundRenderer });

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 345;
  drawChamferPlaque(ctx, { cx, cy, width: 580, height: 264, cut: 18 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('PREPARING DOME SCAFFOLD', cx, cy - 82);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(levelTitle, cx, cy - 40);

  drawOrnamentalDivider(ctx, cx, cy - 10, 175);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '500 16px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(levelSubtitle, cx, cy + 20);

  // Brass countdown progress rail.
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
}

export function renderPlayingStage(
  ctx,
  {
    elapsed,
    dpr = 1,
    levelTitle,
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
  }
) {
  const shake = chargeHazard ? chargeHazard.getShakeOffset() : { x: 0, y: 0 };

  ctx.save();
  if (shake.x !== 0 || shake.y !== 0) {
    ctx.translate(shake.x, shake.y);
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
    railNetwork.render(ctx);
  }

  if (plasterSystem && railNetwork) {
    plasterSystem.render(ctx, railNetwork, elapsed);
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

  ctx.restore();

  // Top Renaissance workshop header bar (kept steady outside screen-shake).
  ctx.save();
  ctx.fillStyle = 'rgba(24, 30, 39, 0.92)';
  traceChamferRect(ctx, LOGICAL_WIDTH * 0.5, 62, 1176, 56, 10);
  ctx.fill();

  ctx.strokeStyle = PALETTE.goldLeaf;
  ctx.lineWidth = 1.4;
  traceChamferRect(ctx, LOGICAL_WIDTH * 0.5, 62, 1176, 56, 10);
  ctx.stroke();

  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.goldBright;
  ctx.font = '600 16px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(levelTitle.toUpperCase(), 76, 62);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2e6cf';
  ctx.font = '600 15px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`ELAPSED  ${formatElapsedClock(playTime)}`, 436, 62);

  // Stage peak lime plaster saturation gauge.
  const peakSat = plasterSystem ? plasterSystem.getPeakSaturation() : 0;
  const peakPct = Math.round(peakSat * 100);
  const meterX = 638;
  const meterY = 56;
  const meterW = 166;
  const meterH = 12;

  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(232, 196, 116, 0.85)';
  ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('PLASTER', meterX - 10, 62);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(meterX, meterY, meterW, meterH);

  const barColor =
    peakSat >= 0.75 ? '#d8553a' : peakSat >= 0.4 ? '#d99e48' : '#e2d2ad';
  if (peakSat > 0.005) {
    ctx.fillStyle = barColor;
    ctx.fillRect(meterX, meterY, meterW * Math.min(1, peakSat), meterH);
  }

  ctx.strokeStyle = peakSat >= 0.75 ? '#ffae94' : 'rgba(201, 152, 63, 0.75)';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(meterX, meterY, meterW, meterH);

  ctx.textAlign = 'left';
  ctx.fillStyle = peakSat >= 0.75 ? '#ffb396' : '#f2e6cf';
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${peakPct}%`, meterX + meterW + 10, 62);

  ctx.restore();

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
  const cy = 355;
  drawChamferPlaque(ctx, { cx, cy, width: 460, height: 344, cut: 18 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 12px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('SIMULATION SUSPENDED', cx, cy - 126);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('PAUSED', cx, cy - 88);

  drawOrnamentalDivider(ctx, cx, cy - 56, 130);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '600 14px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`FROZEN AT ${formatElapsedClock(playTime)}`, cx, cy - 28);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

export function renderLevelClearOverlay(ctx, { levelTitle, playTime, buttons, hoveredButtonId }) {
  drawScrimOverlay(ctx, 'rgba(26, 22, 14, 0.56)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 355;
  drawChamferPlaque(ctx, { cx, cy, width: 500, height: 308, cut: 18 });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.goldLeaf;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('CADENCE SYNCHRONIZED', cx, cy - 104);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO PRESERVED', cx, cy - 64);

  drawOrnamentalDivider(ctx, cx, cy - 34, 150);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '500 16px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(`${levelTitle}  ·  ${formatElapsedClock(playTime)}`, cx, cy + 2);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}

export function renderGameOverOverlay(ctx, { reason, playTime, buttons, hoveredButtonId }) {
  drawScrimOverlay(ctx, 'rgba(28, 16, 15, 0.68)');

  const cx = LOGICAL_WIDTH * 0.5;
  const cy = 355;
  drawChamferPlaque(ctx, {
    cx,
    cy,
    width: 520,
    height: 324,
    cut: 18,
    accentColor: PALETTE.terracotta,
  });

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = PALETTE.terracotta;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('WORKSHOP FAILURE', cx, cy - 110);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '600 34px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText('FRESCO SHATTERED', cx, cy - 70);

  drawOrnamentalDivider(ctx, cx, cy - 40, 150);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '500 15px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(reason || 'The lime plaster hardened before cadence stabilized.', cx, cy - 8);

  ctx.fillStyle = 'rgba(44, 32, 21, 0.6)';
  ctx.font = '600 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`ELAPSED  ${formatElapsedClock(playTime)}`, cx, cy + 24);
  ctx.restore();

  for (const button of buttons) {
    drawCanvasButton(ctx, button, button.id === hoveredButtonId);
  }
}
