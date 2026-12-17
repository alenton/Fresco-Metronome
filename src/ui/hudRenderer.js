import { LOGICAL_WIDTH } from '../core/viewport.js';

const HUD_COLORS = Object.freeze({
  panelFill: 'rgba(22, 27, 35, 0.94)',
  panelInset: 'rgba(14, 18, 24, 0.72)',
  goldLeaf: '#c9983f',
  goldBright: '#ecc875',
  divider: 'rgba(201, 152, 63, 0.28)',
  parchment: '#f2e6cf',
  parchmentMuted: 'rgba(242, 230, 207, 0.68)',
  syncGreen: '#6fd18f',
  syncGold: '#e9c163',
  moistureWet: '#8cc79c',
  moistureWarn: '#df9d46',
  moistureCrit: '#d95338',
});

function formatClock(totalSeconds) {
  const clamped = Math.max(0, totalSeconds || 0);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped * 10) % 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function traceHeaderFrame(ctx, cx, cy, width, height, cut = 10) {
  const x0 = cx - width * 0.5;
  const y0 = cy - height * 0.5;
  const x1 = cx + width * 0.5;
  const y1 = cy + height * 0.5;

  ctx.beginPath();
  ctx.moveTo(x0 + cut, y0);
  ctx.lineTo(x1 - cut, y0);
  ctx.lineTo(x1, y0 + cut);
  ctx.lineTo(x1, y1 - cut);
  ctx.lineTo(x1 - cut, y1);
  ctx.lineTo(x0 + cut, y1);
  ctx.lineTo(x0, y1 - cut);
  ctx.lineTo(x0, y0 + cut);
  ctx.closePath();
}

function drawDivider(ctx, x) {
  ctx.strokeStyle = HUD_COLORS.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, 40);
  ctx.lineTo(x, 84);
  ctx.stroke();
}

function drawDiamond(ctx, cx, cy, radius) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx + radius, cy);
  ctx.lineTo(cx, cy + radius);
  ctx.lineTo(cx - radius, cy);
  ctx.closePath();
}

/**
 * Renders the diegetic Renaissance workshop HUD bar at the top of the 1280x720 stage:
 * - Current Level (1-7), Name, and Elapsed Clock
 * - Target vs. Current Scaffold BPM + 4-Beat Visualizer
 * - Sync Progress Bars + Platform Lock Pips
 * - Overall Plaster Moisture Gauge + Peak Dryness Alert
 */
export function renderWorkshopHud(
  ctx,
  {
    levelNumber = 1,
    totalLevels = 7,
    levelName = "Apprentice's Arch",
    playTime = 0,
    metronome = null,
    platforms = [],
    plasterSystem = null,
    stageSyncProgress = null,
  }
) {
  ctx.save();

  // Outer engraved slate & gold header housing (y = 32..92, x = 46..1234).
  ctx.fillStyle = HUD_COLORS.panelFill;
  traceHeaderFrame(ctx, LOGICAL_WIDTH * 0.5, 62, 1188, 60, 10);
  ctx.fill();

  ctx.strokeStyle = HUD_COLORS.goldLeaf;
  ctx.lineWidth = 1.4;
  traceHeaderFrame(ctx, LOGICAL_WIDTH * 0.5, 62, 1188, 60, 10);
  ctx.stroke();

  ctx.textBaseline = 'middle';

  // --- Section 1: Level (1-7), Title, Elapsed Time (x = 64..326) ---
  const badgeX = 64;
  const badgeY = 40;
  const badgeW = 68;
  const badgeH = 19;
  ctx.fillStyle = 'rgba(201, 152, 63, 0.2)';
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
  ctx.strokeStyle = HUD_COLORS.goldLeaf;
  ctx.lineWidth = 1;
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

  ctx.textAlign = 'center';
  ctx.fillStyle = HUD_COLORS.goldBright;
  ctx.font = '700 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`LVL ${levelNumber} / ${totalLevels}`, badgeX + badgeW * 0.5, badgeY + badgeH * 0.5 + 0.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_COLORS.goldBright;
  ctx.font = '600 14px "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';
  ctx.fillText(String(levelName).toUpperCase(), 140, 49.5, 186);

  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('TIME', 64, 74);

  ctx.fillStyle = HUD_COLORS.parchment;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(formatClock(playTime), 102, 74);

  // Subtle status indicator for active platform count.
  const lockedCount = Array.isArray(platforms)
    ? platforms.filter((p) => p.isLockedInSync).length
    : 0;
  const totalPlats = Array.isArray(platforms) ? platforms.length : 0;
  if (totalPlats > 0) {
    ctx.fillStyle =
      lockedCount === totalPlats ? HUD_COLORS.syncGreen : HUD_COLORS.parchmentMuted;
    ctx.font = '600 11px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.fillText(`LOCKS ${lockedCount}/${totalPlats}`, 176, 74);
  }

  drawDivider(ctx, 333);

  // --- Section 2: Target vs. Current BPM & Beat Visualizer (x = 344..622) ---
  const targetBpm = metronome ? metronome.getBpm() : 80;
  const activeDrivers = Array.isArray(platforms)
    ? platforms.filter((p) => p.hasFreqDriver)
    : [];
  const avgCurrentBpm =
    activeDrivers.length > 0
      ? Math.round(
          activeDrivers.reduce((sum, p) => sum + p.effectiveBpm, 0) / activeDrivers.length
        )
      : null;

  const allFreqMatched =
    totalPlats > 0 && platforms.every((p) => p.isFreqMatched);

  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('TARGET', 345, 49);

  ctx.fillStyle = HUD_COLORS.goldBright;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${targetBpm} BPM`, 392, 49);

  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('CURRENT', 466, 49);

  ctx.fillStyle = allFreqMatched
    ? HUD_COLORS.syncGreen
    : avgCurrentBpm !== null
      ? HUD_COLORS.parchment
      : HUD_COLORS.moistureWarn;
  ctx.font = '700 13px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(avgCurrentBpm !== null ? `${avgCurrentBpm} BPM` : '-- BPM', 522, 49);

  // 4-beat measure visualizer + sweeping beat-phase pulse bar.
  const beatIndex = metronome ? metronome.beatIndex : 0;
  const beatPulse = metronome ? metronome.beatPulse : 0;
  const beatPhase = metronome ? metronome.getBeatPhase() : 0;
  const activeBeatSlot = beatIndex % 4;

  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('BEAT', 345, 74);

  for (let b = 0; b < 4; b += 1) {
    const px = 388 + b * 17;
    const py = 74;
    const isCurrent = b === activeBeatSlot;
    const isDownbeat = b === 0;
    const pipR = isCurrent ? 5.2 + beatPulse * 1.4 : isDownbeat ? 4.4 : 3.8;

    drawDiamond(ctx, px, py, pipR);
    if (isCurrent) {
      ctx.fillStyle = isDownbeat ? '#fff0b3' : HUD_COLORS.goldBright;
    } else {
      ctx.fillStyle = 'rgba(201, 152, 63, 0.22)';
    }
    ctx.fill();
    ctx.strokeStyle = isCurrent ? '#fff7dc' : 'rgba(201, 152, 63, 0.55)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Beat sweep phase bar right next to the 4 beat diamonds.
  const sweepX = 466;
  const sweepY = 70;
  const sweepW = 144;
  const sweepH = 8;
  ctx.fillStyle = HUD_COLORS.panelInset;
  ctx.fillRect(sweepX, sweepY, sweepW, sweepH);

  const sweepFill = Math.max(0.03, 1 - beatPhase);
  ctx.fillStyle =
    beatPulse > 0.4
      ? '#ffe694'
      : `rgba(201, 152, 63, ${(0.45 + beatPulse * 0.45).toFixed(2)})`;
  ctx.fillRect(sweepX, sweepY, sweepW * sweepFill, sweepH);

  ctx.strokeStyle = 'rgba(201, 152, 63, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sweepX, sweepY, sweepW, sweepH);

  drawDivider(ctx, 630);

  // --- Section 3: Sync Progress Bars & Overall Plaster Moisture Gauge (x = 640..868) ---
  const syncRatio =
    typeof stageSyncProgress === 'number'
      ? Math.min(1, Math.max(0, stageSyncProgress))
      : totalPlats > 0
        ? platforms.reduce((sum, p) => sum + p.syncProgress, 0) / totalPlats
        : 0;
  const syncPct = Math.round(syncRatio * 100);

  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('SYNC', 642, 49);

  const syncBarX = 696;
  const syncBarY = 44;
  const syncBarW = 114;
  const syncBarH = 10;

  ctx.fillStyle = HUD_COLORS.panelInset;
  ctx.fillRect(syncBarX, syncBarY, syncBarW, syncBarH);

  if (syncRatio > 0.005) {
    ctx.fillStyle = lockedCount === totalPlats && totalPlats > 0 ? HUD_COLORS.syncGreen : HUD_COLORS.syncGold;
    ctx.fillRect(syncBarX, syncBarY, syncBarW * syncRatio, syncBarH);
  }
  ctx.strokeStyle = 'rgba(201, 152, 63, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(syncBarX, syncBarY, syncBarW, syncBarH);

  // Individual platform lock pips inside/beside sync readout.
  ctx.textAlign = 'right';
  ctx.fillStyle =
    lockedCount === totalPlats && totalPlats > 0 ? HUD_COLORS.syncGreen : HUD_COLORS.parchment;
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(`${syncPct}%`, 856, 49);

  // Overall Plaster Moisture Gauge (100% wet lime -> 0% dry stone) + Peak warning.
  const avgSat = plasterSystem ? plasterSystem.getAverageSaturation() : 0;
  const peakSat = plasterSystem ? plasterSystem.getPeakSaturation() : 0;
  const moistureRatio = Math.min(1, Math.max(0, 1 - avgSat));
  const moisturePct = Math.round(moistureRatio * 100);
  const peakPct = Math.round(peakSat * 100);

  ctx.textAlign = 'left';
  ctx.fillStyle = peakSat >= 0.7 ? '#ffae94' : HUD_COLORS.parchmentMuted;
  ctx.font = '600 10.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText('PLASTER', 642, 74);

  const moistBarX = 696;
  const moistBarY = 69;
  const moistBarW = 114;
  const moistBarH = 10;

  ctx.fillStyle = HUD_COLORS.panelInset;
  ctx.fillRect(moistBarX, moistBarY, moistBarW, moistBarH);

  const moistColor =
    peakSat >= 0.75
      ? HUD_COLORS.moistureCrit
      : peakSat >= 0.45 || moistureRatio < 0.6
        ? HUD_COLORS.moistureWarn
        : HUD_COLORS.moistureWet;
  if (moistureRatio > 0.005) {
    ctx.fillStyle = moistColor;
    ctx.fillRect(moistBarX, moistBarY, moistBarW * moistureRatio, moistBarH);

    // Diagonal warning tick pattern when plaster approaches hardening threshold (colorblind cue).
    if (peakSat >= 0.7) {
      ctx.strokeStyle = 'rgba(24, 18, 12, 0.55)';
      ctx.lineWidth = 1.2;
      const fillW = moistBarW * moistureRatio;
      ctx.beginPath();
      for (let tx = 4; tx < fillW - 2; tx += 8) {
        ctx.moveTo(moistBarX + tx, moistBarY + moistBarH);
        ctx.lineTo(moistBarX + tx + 4, moistBarY);
      }
      ctx.stroke();
    }
  }
  ctx.strokeStyle = peakSat >= 0.75 ? '#ffae94' : 'rgba(201, 152, 63, 0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(moistBarX, moistBarY, moistBarW, moistBarH);

  ctx.textAlign = 'right';
  ctx.fillStyle = peakSat >= 0.75 ? '#ffb396' : HUD_COLORS.parchment;
  ctx.font = '700 11.5px "Segoe UI", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    peakSat >= 0.65 ? `!${peakPct}%` : `${moisturePct}%`,
    856,
    74
  );

  drawDivider(ctx, 868);

  ctx.restore();
}
