import { NODE_CHARGE } from '../entities/Node.js';

const DEMO_VIEW_W = 508;
const DEMO_VIEW_H = 266;
const MINI_NODE_RADIUS = 14;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

const LEVEL_DEMO_LIBRARY = Object.freeze({
  1: {
    eyebrow: 'APPRENTICE BRIEFING · FUNDAMENTALS',
    objective: '1 Platform  ·  80 BPM Static  ·  2 Tiles (1+, 1-)',
    hazard: 'Untended lime plaster slowly dries — scrub it wet with any tile.',
    controls: 'Drag tiles or use Tab / 1-2 + WASD / Arrows to slide.',
    rails: [
      { id: 'top', x1: 72, y1: 112, x2: 436, y2: 112, plasterRate: 0.025 },
      { id: 'bot', x1: 72, y1: 186, x2: 436, y2: 186, plasterRate: 0.032 },
    ],
    initialNodes: [
      { id: 'n1', charge: '+', railId: 'top', t: 0.14 },
      { id: 'n2', charge: '-', railId: 'bot', t: 0.8 },
    ],
    targetBpm: 80,
    targetT: 0.34,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Tune BPM & Phase',
        duration: 6.2,
        caption: 'Slide + Sun-Gold to match 80 BPM, then slide - Lapis to align beat phase.',
        instructions: [
          '1. Slide the circular + Sun-Gold tile right to the 80 BPM notch.',
          '2. Slide the octagonal - Lapis tile until the platform locks green (✓).',
          '3. Keep all platforms synchronized until the HUD SYNC gauge reaches 100%.',
        ],
        initialPlaster: { top: 0.06, bot: 0.08 },
        demoBpm: 80,
        timeline: [
          { at: 0.0, node: 'n1', railId: 'top', t: 0.14, hand: 'idle' },
          { at: 1.6, node: 'n1', railId: 'top', t: 0.34, hand: 'drag', note: 'Tune + to 80 BPM' },
          { at: 2.3, node: 'n2', railId: 'bot', t: 0.8, hand: 'move' },
          { at: 4.1, node: 'n2', railId: 'bot', t: 0.44, hand: 'drag', note: 'Align - beat phase!' },
          { at: 6.2, node: 'n2', railId: 'bot', t: 0.44, hand: 'hold', note: 'Synced!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Scrub Drying Lime',
        duration: 5.8,
        caption: 'Drying plaster turns stone-gray at 92%+. Slide across rails to smooth it!',
        instructions: [
          '1. Unworked plaster dries along grooves over time (amber warning at 70%).',
          '2. Sweeping any tile back and forth across a drying rail resets lime to wet (0%).',
          '3. Never let any rail hit 100% stone crust!',
        ],
        initialPlaster: { top: 0.15, bot: 0.72 },
        demoBpm: 80,
        timeline: [
          { at: 0.0, node: 'n2', railId: 'bot', t: 0.75, hand: 'idle', note: 'Lower rail drying!' },
          { at: 1.8, node: 'n2', railId: 'bot', t: 0.18, hand: 'drag', note: 'Sweep across groove' },
          { at: 3.4, node: 'n2', railId: 'bot', t: 0.76, hand: 'drag', note: 'Reset to fresh wet lime!' },
          { at: 4.8, node: 'n2', railId: 'bot', t: 0.45, hand: 'drag', note: 'Lime smooth & safe' },
          { at: 5.8, node: 'n2', railId: 'bot', t: 0.45, hand: 'hold' },
        ],
      },
    ],
  },
  2: {
    eyebrow: 'NAVE BRIEFING · BRIDGE & TEMPO SHIFT',
    objective: '2 Platforms  ·  80 -> 100 BPM Shift  ·  3 Tiles (2+, 1-)',
    hazard: 'Keep both + Sun-Gold tiles off the shared center bridge at the same time!',
    controls: 'Drag tiles around the T-junction corner, or press WASD / Arrows.',
    rails: [
      { id: 'top', x1: 72, y1: 100, x2: 436, y2: 100, plasterRate: 0.026 },
      { id: 'mid', x1: 112, y1: 152, x2: 396, y2: 152, plasterRate: 0.026 },
      { id: 'bot', x1: 72, y1: 204, x2: 436, y2: 204, plasterRate: 0.026 },
      { id: 'bridge', x1: 254, y1: 100, x2: 254, y2: 204, plasterRate: 0.03 },
    ],
    initialNodes: [
      { id: 'p1', charge: '+', railId: 'top', t: 0.22 },
      { id: 'm1', charge: '-', railId: 'mid', t: 0.25 },
      { id: 'p2', charge: '+', railId: 'bot', t: 0.78 },
    ],
    targetBpm: 80,
    targetT: 0.34,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Route Center Bridge',
        duration: 6.8,
        caption: 'One - Lapis tile phase-locks both platforms via the central bridge.',
        instructions: [
          '1. Tune both + tiles on Top & Bottom tracks without entering Center Bridge.',
          '2. Route the - Lapis tile up the Center Bridge onto Top Rail to phase-lock North.',
          '3. North remembers its phase bias—ride - down to Bottom Rail to lock South!',
        ],
        initialPlaster: { top: 0.05, mid: 0.1, bot: 0.05, bridge: 0.32 },
        demoBpm: 80,
        timeline: [
          { at: 0.0, node: 'm1', railId: 'mid', t: 0.25, hand: 'idle' },
          { at: 1.3, node: 'm1', railId: 'mid', t: 0.5, hand: 'drag', note: 'Enter bridge' },
          { at: 2.3, node: 'm1', railId: 'bridge', t: 0.0, hand: 'drag' },
          { at: 3.3, node: 'm1', railId: 'top', t: 0.66, hand: 'drag', note: 'Pass + & lock North!' },
          { at: 4.5, node: 'm1', railId: 'top', t: 0.5, hand: 'drag' },
          { at: 5.5, node: 'm1', railId: 'bridge', t: 1.0, hand: 'drag' },
          { at: 6.8, node: 'm1', railId: 'bot', t: 0.32, hand: 'drag', note: 'Lock South Nave!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Mid-Stage 100 BPM',
        duration: 5.6,
        caption: 'At 10s the pendulum accelerates to 100 BPM — slide both + tiles right!',
        instructions: [
          '1. Watch the Metronome telegraph arc light up 3s before 100 BPM kicks in.',
          '2. Re-tune both + tiles slightly further right along their horizontal tracks.',
          '3. Opposite + and - tiles pass cleanly, but + and + never touch!',
        ],
        initialPlaster: { top: 0.1, mid: 0.2, bot: 0.1, bridge: 0.12 },
        demoBpm: 100,
        telegraph: 'SHIFT -> 100 BPM',
        timeline: [
          { at: 0.0, node: 'p1', railId: 'top', t: 0.34, hand: 'idle', note: '100 BPM Surge!' },
          { at: 2.1, node: 'p1', railId: 'top', t: 0.56, hand: 'drag', note: 'Slide upper + to 100 BPM' },
          { at: 2.7, node: 'p2', railId: 'bot', t: 0.72, hand: 'move' },
          { at: 4.5, node: 'p2', railId: 'bot', t: 0.56, hand: 'drag', note: 'Match lower + to 100 BPM' },
          { at: 5.6, node: 'p2', railId: 'bot', t: 0.56, hand: 'hold', note: 'Dual 100 BPM lock!' },
        ],
      },
    ],
  },
  3: {
    eyebrow: 'VAULT BRIEFING · SPLIT-LANE ROUTING',
    objective: '2 Wings Simultaneously  ·  104 BPM  ·  4 Tiles (2+, 2-)',
    hazard: 'Identical charges (-) spark and shatter if both enter the center span!',
    controls: 'Slide left wing & right wing tiles into frequency & phase balance.',
    rails: [
      { id: 'lu', x1: 62, y1: 104, x2: 206, y2: 104, plasterRate: 0.025 },
      { id: 'll', x1: 62, y1: 202, x2: 206, y2: 202, plasterRate: 0.025 },
      { id: 'lb', x1: 134, y1: 104, x2: 134, y2: 202, plasterRate: 0.028 },
      { id: 'cs', x1: 134, y1: 153, x2: 374, y2: 153, plasterRate: 0.032 },
      { id: 'ru', x1: 302, y1: 104, x2: 446, y2: 104, plasterRate: 0.025 },
      { id: 'rl', x1: 302, y1: 202, x2: 446, y2: 202, plasterRate: 0.025 },
      { id: 'rb', x1: 374, y1: 104, x2: 374, y2: 202, plasterRate: 0.028 },
    ],
    initialNodes: [
      { id: 'pl', charge: '+', railId: 'll', t: 0.2 },
      { id: 'nl', charge: '-', railId: 'lu', t: 0.8 },
      { id: 'pr', charge: '+', railId: 'rl', t: 0.8 },
      { id: 'nr', charge: '-', railId: 'ru', t: 0.2 },
    ],
    targetBpm: 104,
    targetT: 0.6,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Never Share Center Span',
        duration: 6.4,
        caption: 'Two same-charge - tiles must NEVER occupy the center bridge together!',
        instructions: [
          '1. Both + and - swap tracks inside each wing (+ goes top, - goes bottom).',
          '2. Buffer one tile safely on its side bridge or end before moving the other.',
          '3. Blue jagged sparks warn you before a same-charge short-circuit happens!',
        ],
        initialPlaster: { lu: 0.08, ll: 0.08, lb: 0.14, cs: 0.45, ru: 0.08, rl: 0.08, rb: 0.14 },
        demoBpm: 104,
        timeline: [
          { at: 0.0, node: 'nl', railId: 'lu', t: 0.8, hand: 'idle' },
          { at: 1.4, node: 'nl', railId: 'lb', t: 0.0, hand: 'drag', note: 'Drop - through wing bridge' },
          { at: 2.4, node: 'nl', railId: 'lb', t: 0.5, hand: 'drag' },
          { at: 3.4, node: 'nl', railId: 'cs', t: 0.26, hand: 'drag', warnPair: ['nl', 'nr'], note: 'Scrub center, keep nr off cs!' },
          { at: 4.5, node: 'nl', railId: 'lb', t: 1.0, hand: 'drag' },
          { at: 6.4, node: 'nl', railId: 'll', t: 0.6, hand: 'drag', note: '- safely parked on Lower!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Lock Both Wings at 104',
        duration: 5.8,
        caption: 'Set both upper + tiles to 104 BPM and align lower - tiles together.',
        instructions: [
          '1. Slide Left + and Right + to 104 BPM along their upper rails.',
          '2. Adjust Left - and Right - along their lower rails to sync both wings.',
          '3. Keep an eye on the Center Span plaster rate (1.15x faster drying).',
        ],
        initialPlaster: { lu: 0.08, ll: 0.08, lb: 0.1, cs: 0.12, ru: 0.08, rl: 0.08, rb: 0.1 },
        demoBpm: 104,
        timeline: [
          { at: 0.0, node: 'pl', railId: 'll', t: 0.35, hand: 'idle' },
          { at: 1.6, node: 'pl', railId: 'lb', t: 0.0, hand: 'drag' },
          { at: 2.6, node: 'pl', railId: 'lu', t: 0.6, hand: 'drag', note: 'Left + locked at 104 BPM' },
          { at: 3.2, node: 'pr', railId: 'rb', t: 0.0, hand: 'move' },
          { at: 4.6, node: 'pr', railId: 'ru', t: 0.6, hand: 'drag', note: 'Right + locked at 104 BPM' },
          { at: 5.8, node: 'pr', railId: 'ru', t: 0.6, hand: 'hold', note: 'Both Vaults Synced!' },
        ],
      },
    ],
  },
  4: {
    eyebrow: 'TEMPO BRIEFING · TELEGRAPHED SHIFTS',
    objective: '2 Galleries  ·  75 -> 110 -> 90 -> 120 BPM  ·  4 Tiles (2+, 2-)',
    hazard: 'Outer vertical ribs dry 65% faster — watch the amber HUD gauge!',
    controls: 'React to the 3-second amber dial warning before tempo shifts.',
    rails: [
      { id: 'top', x1: 92, y1: 100, x2: 416, y2: 100, plasterRate: 0.02 },
      { id: 'bot', x1: 92, y1: 204, x2: 416, y2: 204, plasterRate: 0.02 },
      { id: 'left', x1: 92, y1: 100, x2: 92, y2: 204, plasterRate: 0.048 },
      { id: 'mid', x1: 254, y1: 100, x2: 254, y2: 204, plasterRate: 0.025 },
      { id: 'right', x1: 416, y1: 100, x2: 416, y2: 204, plasterRate: 0.048 },
    ],
    initialNodes: [
      { id: 'pu', charge: '+', railId: 'top', t: 0.25 },
      { id: 'nl', charge: '-', railId: 'left', t: 0.5 },
      { id: 'pl', charge: '+', railId: 'bot', t: 0.72 },
      { id: 'nr', charge: '-', railId: 'right', t: 0.5 },
    ],
    targetBpm: 110,
    targetT: 0.67,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Anticipate 3s Telegraph',
        duration: 6.2,
        caption: 'Watch the amber pendulum ring telegraph BPM shifts 3s ahead!',
        instructions: [
          '1. Every 10s the tempo cycles between 75, 110, 90, and 120 BPM.',
          '2. Use the 3-second amber telegraph prompt to position both + tiles early.',
          '3. Lock Upper & Lower galleries for 4.0s within any tempo window to win!',
        ],
        initialPlaster: { top: 0.1, bot: 0.1, left: 0.2, mid: 0.12, right: 0.2 },
        demoBpm: 110,
        telegraph: 'NEXT 110 BPM (2s)',
        timeline: [
          { at: 0.0, node: 'pu', railId: 'top', t: 0.28, hand: 'idle', note: 'Shifting 75 -> 110 BPM' },
          { at: 2.2, node: 'pu', railId: 'top', t: 0.67, hand: 'drag', note: 'Slide Upper + to 110 BPM' },
          { at: 2.9, node: 'pl', railId: 'bot', t: 0.28, hand: 'move' },
          { at: 5.0, node: 'pl', railId: 'bot', t: 0.67, hand: 'drag', note: 'Slide Lower + to 110 BPM' },
          { at: 6.2, node: 'pl', railId: 'bot', t: 0.67, hand: 'hold', note: '110 BPM Locked!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Scrub Outer Ribs',
        duration: 5.8,
        caption: 'Outer vertical ribs cure 1.65x faster — slide - tiles up & down!',
        instructions: [
          '1. Outer Left & Outer Right vertical columns dry much faster than flat rails.',
          '2. Slide - Lapis tiles all the way top-to-bottom along each outer rib.',
          '3. Avoid bringing both - tiles onto the horizontal tracks simultaneously!',
        ],
        initialPlaster: { top: 0.1, bot: 0.1, left: 0.78, mid: 0.12, right: 0.72 },
        demoBpm: 110,
        timeline: [
          { at: 0.0, node: 'nl', railId: 'left', t: 0.5, hand: 'idle', note: 'Outer ribs 78% dry!' },
          { at: 1.5, node: 'nl', railId: 'left', t: 0.08, hand: 'drag' },
          { at: 2.8, node: 'nl', railId: 'left', t: 0.92, hand: 'drag', note: 'Left rib smoothed wet!' },
          { at: 3.4, node: 'nr', railId: 'right', t: 0.5, hand: 'move' },
          { at: 4.8, node: 'nr', railId: 'right', t: 0.1, hand: 'drag' },
          { at: 5.8, node: 'nr', railId: 'right', t: 0.85, hand: 'drag', note: 'Both outer ribs saved!' },
        ],
      },
    ],
  },
  5: {
    eyebrow: 'LATTICE BRIEFING · BUFFER BAYS',
    objective: '2 Transepts  ·  112 BPM  ·  5 Tiles (3+, 2-)',
    hazard: 'Sequencing trap: climbing Left Column too early hits the mid-bar + tile!',
    controls: 'Park a blocking + tile inside Center Buffer Bay before moving others.',
    rails: [
      { id: 'upper', x1: 72, y1: 86, x2: 436, y2: 86, plasterRate: 0.025 },
      { id: 'mid', x1: 162, y1: 148, x2: 346, y2: 148, plasterRate: 0.025 },
      { id: 'lower', x1: 72, y1: 210, x2: 436, y2: 210, plasterRate: 0.025 },
      { id: 'colL', x1: 162, y1: 86, x2: 162, y2: 210, plasterRate: 0.026 },
      { id: 'colR', x1: 346, y1: 86, x2: 346, y2: 210, plasterRate: 0.026 },
      { id: 'bayC', x1: 254, y1: 112, x2: 254, y2: 184, plasterRate: 0.024 },
      { id: 'bayW', x1: 110, y1: 210, x2: 110, y2: 244, plasterRate: 0.022 },
      { id: 'bayE', x1: 398, y1: 210, x2: 398, y2: 244, plasterRate: 0.022 },
    ],
    initialNodes: [
      { id: 'p1', charge: '+', railId: 'bayW', t: 0.72 },
      { id: 'p2', charge: '+', railId: 'mid', t: 0.2 },
      { id: 'p3', charge: '+', railId: 'bayE', t: 0.72 },
      { id: 'n1', charge: '-', railId: 'upper', t: 0.28 },
      { id: 'n2', charge: '-', railId: 'lower', t: 0.65 },
    ],
    targetBpm: 112,
    targetT: 0.69,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Clear Mid-Bar First',
        duration: 6.6,
        caption: 'Route Mid-Bar + (#2) up onto Upper Rail BEFORE releasing West Bay + (#1)!',
        instructions: [
          '1. Slide tile #2 (+) left onto Left Column and up onto Upper Rail (112 BPM).',
          '2. Now Left Column & Mid-Bar are free—bring #1 (+) up and park it in Center Bay!',
          '3. Bring #3 (+) out of East Bay onto Lower Rail (112 BPM).',
        ],
        initialPlaster: { upper: 0.06, mid: 0.08, lower: 0.06, colL: 0.1, colR: 0.1, bayC: 0.1, bayW: 0.08, bayE: 0.08 },
        demoBpm: 112,
        timeline: [
          { at: 0.0, node: 'p2', railId: 'mid', t: 0.2, hand: 'idle' },
          { at: 1.2, node: 'p2', railId: 'colL', t: 0.5, hand: 'drag', note: 'Clear + (#2) first!' },
          { at: 2.2, node: 'p2', railId: 'upper', t: 0.0, hand: 'drag' },
          { at: 3.1, node: 'p2', railId: 'upper', t: 0.69, hand: 'drag', note: 'Set Upper + to 112 BPM' },
          { at: 3.8, node: 'p1', railId: 'bayW', t: 0.0, hand: 'move' },
          { at: 5.0, node: 'p1', railId: 'colL', t: 0.5, hand: 'drag' },
          { at: 6.6, node: 'p1', railId: 'bayC', t: 0.15, hand: 'drag', note: 'Park #1 safely in Center Bay!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Align Transept Phase',
        duration: 5.4,
        caption: 'With 3 + tiles isolated, align - (#4) & - (#5) to lock both transepts!',
        instructions: [
          '1. Tile #4 (-) slides along Upper Rail without touching tile #2 (+).',
          '2. Tile #5 (-) slides along Lower Rail without touching tile #3 (+).',
          '3. Hold synchronized 112 BPM cadence for 4.0s across the lattice.',
        ],
        initialPlaster: { upper: 0.08, mid: 0.1, lower: 0.08, colL: 0.12, colR: 0.12, bayC: 0.1, bayW: 0.08, bayE: 0.08 },
        demoBpm: 112,
        timeline: [
          { at: 0.0, node: 'n1', railId: 'upper', t: 0.28, hand: 'idle' },
          { at: 2.0, node: 'n1', railId: 'upper', t: 0.48, hand: 'drag', note: 'Align Upper - to beat' },
          { at: 2.7, node: 'n2', railId: 'lower', t: 0.65, hand: 'move' },
          { at: 4.5, node: 'n2', railId: 'lower', t: 0.42, hand: 'drag', note: 'Align Lower - to beat' },
          { at: 5.4, node: 'n2', railId: 'lower', t: 0.42, hand: 'hold', note: 'H-Lattice Synced!' },
        ],
      },
    ],
  },
  6: {
    eyebrow: 'RAPID BRIEFING · BLOCKERS & SURGES',
    objective: '3 Platforms  ·  90 <-> 130 BPM  ·  5 Tiles (3+, 2-) + Stone Blockers',
    hazard: 'Fast-curing lime plaster & chiseled stone dead-ends block rail tips.',
    controls: 'Tune around blocked tips; transfer a - tile onto Mid-Bar for South Choir.',
    rails: [
      { id: 'west', x1: 68, y1: 94, x2: 232, y2: 94, plasterRate: 0.044, obstacles: [{ minT: 0, maxT: 0.16 }] },
      { id: 'east', x1: 276, y1: 94, x2: 440, y2: 94, plasterRate: 0.044, obstacles: [{ minT: 0.84, maxT: 1 }] },
      { id: 'mid', x1: 162, y1: 152, x2: 346, y2: 152, plasterRate: 0.044 },
      { id: 'south', x1: 86, y1: 210, x2: 422, y2: 210, plasterRate: 0.04 },
      { id: 'bw', x1: 162, y1: 94, x2: 162, y2: 210, plasterRate: 0.042 },
      { id: 'be', x1: 346, y1: 94, x2: 346, y2: 210, plasterRate: 0.042 },
      { id: 'spur', x1: 254, y1: 152, x2: 254, y2: 196, plasterRate: 0.02, obstacles: [{ minT: 0.68, maxT: 1 }] },
    ],
    initialNodes: [
      { id: 'pw', charge: '+', railId: 'west', t: 0.36 },
      { id: 'pe', charge: '+', railId: 'east', t: 0.64 },
      { id: 'ps', charge: '+', railId: 'south', t: 0.5 },
      { id: 'nw', charge: '-', railId: 'bw', t: 0.5 },
      { id: 'ne', charge: '-', railId: 'be', t: 0.5 },
    ],
    targetBpm: 130,
    targetT: 0.73,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Stone Ends & 130 BPM',
        duration: 6.0,
        caption: 'Sealed gray stone segments block outer ends — stay in the open track!',
        instructions: [
          '1. Chiseled stone blocks halt tiles cleanly outside locked tips (0–16% / 84–100%).',
          '2. Both 90 BPM and 130 BPM targets sit comfortably inside open brass grooves.',
          '3. Plaster cures rapidly here — keep West, East, and South tracks fresh!',
        ],
        initialPlaster: { west: 0.25, east: 0.25, mid: 0.15, south: 0.2, bw: 0.12, be: 0.12, spur: 0.08 },
        demoBpm: 130,
        telegraph: 'RAPID SURGE -> 130 BPM',
        timeline: [
          { at: 0.0, node: 'pw', railId: 'west', t: 0.36, hand: 'idle' },
          { at: 1.5, node: 'pw', railId: 'west', t: 0.2, hand: 'drag', note: 'Halts cleanly at stone!' },
          { at: 3.3, node: 'pw', railId: 'west', t: 0.73, hand: 'drag', note: '130 BPM clear & wet!' },
          { at: 4.0, node: 'pe', railId: 'east', t: 0.64, hand: 'move' },
          { at: 5.5, node: 'pe', railId: 'east', t: 0.73, hand: 'drag', note: 'East Nave at 130 BPM' },
          { at: 6.0, node: 'pe', railId: 'east', t: 0.73, hand: 'hold' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Lock All 3 Vaults',
        duration: 6.2,
        caption: 'Lock West & East bridges with - tiles, then transfer one - onto Mid-Bar!',
        instructions: [
          '1. Adjust - #4 on West Bridge and - #5 on East Bridge to align West & East Nave.',
          '2. Locked platforms freeze their phase bias! Slide - #4 onto Mid-Bar cleanly.',
          '3. Align South Choir via Mid-Bar while all three + tiles stay locked at BPM.',
        ],
        initialPlaster: { west: 0.12, east: 0.12, mid: 0.55, south: 0.12, bw: 0.1, be: 0.1, spur: 0.08 },
        demoBpm: 130,
        timeline: [
          { at: 0.0, node: 'nw', railId: 'bw', t: 0.5, hand: 'idle' },
          { at: 1.6, node: 'nw', railId: 'bw', t: 0.3, hand: 'drag', note: 'Lock West Nave first!' },
          { at: 2.8, node: 'nw', railId: 'bw', t: 0.5, hand: 'drag' },
          { at: 4.5, node: 'nw', railId: 'mid', t: 0.38, hand: 'drag', note: 'Transfer onto Mid-Bar' },
          { at: 6.2, node: 'nw', railId: 'mid', t: 0.62, hand: 'drag', note: 'Sync South Choir too!' },
        ],
      },
    ],
  },
  7: {
    eyebrow: 'GRAND FINALE BRIEFING · THE CUPOLA',
    objective: '4 Vaults  ·  92->126->82->136 BPM  ·  6 Tiles (3+, 3-)',
    hazard: 'Central meridian stone blocks straight middle drops; outer piers dry rapidly!',
    controls: 'Crown + drives BOTH upper vaults; inner piers lock the 4th South-East vault.',
    rails: [
      { id: 'crown', x1: 158, y1: 82, x2: 350, y2: 82, plasterRate: 0.04 },
      { id: 'upSpan', x1: 94, y1: 128, x2: 414, y2: 128, plasterRate: 0.04 },
      { id: 'loSpan', x1: 94, y1: 174, x2: 414, y2: 174, plasterRate: 0.04 },
      { id: 'base', x1: 158, y1: 220, x2: 350, y2: 220, plasterRate: 0.036 },
      { id: 'colW', x1: 94, y1: 128, x2: 94, y2: 174, plasterRate: 0.042 },
      { id: 'pierW', x1: 158, y1: 82, x2: 158, y2: 220, plasterRate: 0.046 },
      { id: 'meridian', x1: 254, y1: 82, x2: 254, y2: 220, plasterRate: 0.02, obstacles: [{ minT: 0.42, maxT: 0.58 }] },
      { id: 'pierE', x1: 350, y1: 82, x2: 350, y2: 220, plasterRate: 0.046 },
      { id: 'colE', x1: 414, y1: 128, x2: 414, y2: 174, plasterRate: 0.042 },
    ],
    initialNodes: [
      { id: 'pc', charge: '+', railId: 'crown', t: 0.22 },
      { id: 'pu', charge: '+', railId: 'upSpan', t: 0.65 },
      { id: 'pl', charge: '+', railId: 'loSpan', t: 0.35 },
      { id: 'nw', charge: '-', railId: 'colW', t: 0.5 },
      { id: 'ne', charge: '-', railId: 'colE', t: 0.5 },
      { id: 'nb', charge: '-', railId: 'base', t: 0.22 },
    ],
    targetBpm: 126,
    targetT: 0.65,
    chapters: [
      {
        id: 'c1',
        tabLabel: '1. Crown & 4th Vault Transfer',
        duration: 6.8,
        caption: 'Lock NW, NE & SW first—then route East - onto East Pier to lock the 4th vault!',
        instructions: [
          '1. Upper Crown + controls BOTH West & East Cupolas; Upper & Lower Spans drive Naves.',
          '2. Lock NW (Left Column), NE (Right Column), and SW (Base Chord) with - tiles.',
          '3. Slide East - across Upper Span onto East Pier (avoid Base t=1.0!) to sync SE!',
        ],
        initialPlaster: { crown: 0.1, upSpan: 0.1, loSpan: 0.1, base: 0.1, colW: 0.1, pierW: 0.2, meridian: 0.1, pierE: 0.48, colE: 0.1 },
        demoBpm: 126,
        telegraph: 'CUPOLA SURGE -> 126 BPM',
        timeline: [
          { at: 0.0, node: 'ne', railId: 'colE', t: 0.5, hand: 'idle' },
          { at: 1.4, node: 'ne', railId: 'colE', t: 0.25, hand: 'drag', note: '1. Lock East Cupola' },
          { at: 2.5, node: 'ne', railId: 'colE', t: 0.0, hand: 'drag' },
          { at: 3.7, node: 'ne', railId: 'upSpan', t: 0.8, hand: 'drag', note: '2. Cross to East Pier' },
          { at: 5.2, node: 'ne', railId: 'pierE', t: 0.16, hand: 'drag', note: 'Scrub East Pier wet!' },
          { at: 6.8, node: 'ne', railId: 'pierE', t: 0.72, hand: 'drag', note: '3. Lock 4th Vault (SE)!' },
        ],
      },
      {
        id: 'c2',
        tabLabel: '2. Keystone & Shifting Concerto',
        duration: 6.0,
        caption: 'Steer around the central keystone blocker and track multi-stage tempo shifts!',
        instructions: [
          '1. The central meridian stone blocker seals the center cross—route via inner piers.',
          '2. Keep + tiles off piers & Base Chord clear of Pier bottoms to avoid short-circuits.',
          '3. Hold all 4 dome vaults locked together for 4.0s to master the Grand Cupola!',
        ],
        initialPlaster: { crown: 0.15, upSpan: 0.15, loSpan: 0.15, base: 0.15, colW: 0.15, pierW: 0.25, meridian: 0.15, pierE: 0.15, colE: 0.15 },
        demoBpm: 126,
        timeline: [
          { at: 0.0, node: 'pc', railId: 'crown', t: 0.22, hand: 'idle', note: 'Track 92 -> 126 -> 82 -> 136' },
          { at: 2.2, node: 'pc', railId: 'crown', t: 0.65, hand: 'drag', note: 'Match Crown + to 126 BPM' },
          { at: 3.0, node: 'pu', railId: 'upSpan', t: 0.42, hand: 'move' },
          { at: 4.5, node: 'pu', railId: 'upSpan', t: 0.65, hand: 'drag', note: 'Sync Upper + to 126 BPM' },
          { at: 6.0, node: 'pu', railId: 'upSpan', t: 0.65, hand: 'hold', note: 'Grand Cupola Ready!' },
        ],
      },
    ],
  },
});

/**
 * Self-contained interactive motion tutorial simulator & Canvas renderer tailored
 * dynamically per level (Levels 1-7), supporting both choreographed looping video demos
 * and live click-and-drag user sandbox interaction.
 */
export class LevelTutorialDemo {
  constructor() {
    this.levelNumber = 1;
    this.spec = LEVEL_DEMO_LIBRARY[1];
    this.chapterIndex = 0;
    this.mode = 'auto'; // 'auto' | 'interactive'
    this.paused = false;
    this.chapterElapsed = 0;
    this.totalElapsed = 0;

    this.stageRect = { x: 148, y: 170, w: DEMO_VIEW_W, h: DEMO_VIEW_H };
    this.nodes = [];
    this.plaster = new Map();
    this.dragNode = null;
    this.hoveredNode = null;
    this.cautionWarn = null;
    this.cautionTimer = 0;

    this.handX = 160;
    this.handY = 120;
    this.handState = 'idle';
    this.activeNote = '';
    this.syncRatio = 0;

    this.configure(1);
  }

  /**
   * Configures the interactive motion demo for the given 1-based level number.
   * @param {number} levelNumber
   */
  configure(levelNumber = 1) {
    const safeNum = clamp(Math.round(Number(levelNumber) || 1), 1, 7);
    this.levelNumber = safeNum;
    this.spec = LEVEL_DEMO_LIBRARY[safeNum] || LEVEL_DEMO_LIBRARY[1];
    this.chapterIndex = 0;
    this.mode = 'auto';
    this.paused = false;
    this.totalElapsed = 0;
    this._resetChapterState();
  }

  getBriefingCopy() {
    const chapter = this.getActiveChapter();
    return {
      eyebrow: this.spec.eyebrow,
      objective: this.spec.objective,
      hazard: this.spec.hazard,
      controls: this.spec.controls,
      chapterTabLabels: this.spec.chapters.map((c) => c.tabLabel),
      activeCaption: chapter ? chapter.caption : '',
      instructions: chapter ? chapter.instructions : [],
      activeStepIndex: this.chapterIndex,
    };
  }

  getActiveChapter() {
    return this.spec.chapters[this.chapterIndex] || this.spec.chapters[0];
  }

  selectChapter(index) {
    const clamped = clamp(index, 0, this.spec.chapters.length - 1);
    this.chapterIndex = clamped;
    this.mode = 'auto';
    this.paused = false;
    this._resetChapterState();
  }

  togglePlayPause() {
    this.paused = !this.paused;
    return this.paused;
  }

  toggleInteractiveMode() {
    this.mode = this.mode === 'auto' ? 'interactive' : 'auto';
    this.paused = false;
    if (this.mode === 'auto') {
      this._resetChapterState();
    } else {
      this.activeNote = 'Sandbox Active: Drag any + or - tile along the rails!';
    }
    return this.mode;
  }

  _resetChapterState() {
    const chapter = this.getActiveChapter();
    this.chapterElapsed = 0;
    this.dragNode = null;
    this.cautionWarn = null;
    this.cautionTimer = 0;
    this.syncRatio = 0;

    this.nodes = this.spec.initialNodes.map((n) => {
      const rail = this._getRail(n.railId);
      const pt = this._railPoint(rail, n.t);
      return { ...n, x: pt.x, y: pt.y };
    });

    this.plaster.clear();
    const initPlaster = chapter?.initialPlaster || {};
    for (const r of this.spec.rails) {
      this.plaster.set(r.id, initPlaster[r.id] ?? 0.08);
    }

    if (chapter && chapter.timeline && chapter.timeline.length > 0) {
      const k0 = chapter.timeline[0];
      const rail = this._getRail(k0.railId);
      const pt = this._railPoint(rail, k0.t);
      this.handX = pt.x;
      this.handY = pt.y;
      this.handState = k0.hand || 'idle';
      this.activeNote = k0.note || '';
      const targetNode = this.nodes.find((n) => n.id === k0.node);
      if (targetNode) {
        targetNode.railId = k0.railId;
        targetNode.t = k0.t;
        targetNode.x = pt.x;
        targetNode.y = pt.y;
      }
    }
  }

  _getRail(id) {
    return this.spec.rails.find((r) => r.id === id) || this.spec.rails[0];
  }

  _railLength(rail) {
    return Math.hypot(rail.x2 - rail.x1, rail.y2 - rail.y1);
  }

  _railPoint(rail, t) {
    const c = clamp(t, 0, 1);
    return {
      x: rail.x1 + (rail.x2 - rail.x1) * c,
      y: rail.y1 + (rail.y2 - rail.y1) * c,
    };
  }

  _projectToRail(rail, lx, ly) {
    const dx = rail.x2 - rail.x1;
    const dy = rail.y2 - rail.y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0) return { x: rail.x1, y: rail.y1, t: 0, distance: Infinity };
    let t = clamp(((lx - rail.x1) * dx + (ly - rail.y1) * dy) / lenSq, 0, 1);

    // Clamp cleanly outside pre-hardened obstacle blocks inside mini demo rails.
    if (Array.isArray(rail.obstacles)) {
      const len = Math.sqrt(lenSq);
      const padT = len > 0 ? Math.min(0.05, 10 / len) : 0;
      for (const obs of rail.obstacles) {
        if (t >= obs.minT - padT && t <= obs.maxT + padT) {
          const mid = (obs.minT + obs.maxT) * 0.5;
          t = t < mid ? Math.max(0, obs.minT - padT) : Math.min(1, obs.maxT + padT);
        }
      }
    }
    const x = rail.x1 + dx * t;
    const y = rail.y1 + dy * t;
    return { x, y, t, distance: Math.hypot(lx - x, ly - y) };
  }

  _applyMotionSample(node, prevRailId, prevT, nextRailId, nextT) {
    const rail = this._getRail(nextRailId);
    const pt = this._railPoint(rail, nextT);
    const dist = Math.hypot(pt.x - node.x, pt.y - node.y);
    node.railId = nextRailId;
    node.t = nextT;
    node.x = pt.x;
    node.y = pt.y;

    if (dist > 0.2) {
      const len = Math.max(1, this._railLength(rail));
      const wipe = (dist / len) * 2.3;
      const curSat = this.plaster.get(nextRailId) || 0;
      this.plaster.set(nextRailId, Math.max(0, curSat - wipe));
    }
    if (prevRailId !== nextRailId) {
      const prevRail = this._getRail(prevRailId);
      const prevLen = Math.max(1, this._railLength(prevRail));
      const curSat = this.plaster.get(prevRailId) || 0;
      this.plaster.set(prevRailId, Math.max(0, curSat - 0.18 * (40 / prevLen)));
    }
  }

  update(dt) {
    if (dt <= 0) return;
    this.totalElapsed += dt;

    if (this.cautionTimer > 0) {
      this.cautionTimer = Math.max(0, this.cautionTimer - dt);
      if (this.cautionTimer === 0) {
        this.cautionWarn = null;
      }
    }

    // Gently cycle drying plaster in active view (reset safely in interactive mode at 90% so demo never locks up).
    if (!this.paused) {
      for (const r of this.spec.rails) {
        const cur = this.plaster.get(r.id) || 0;
        const rate = (r.plasterRate || 0.025) * (this.mode === 'interactive' ? 0.55 : 0.75);
        this.plaster.set(r.id, Math.min(0.88, cur + rate * dt));
      }
    }

    if (this.mode === 'auto' && !this.paused) {
      const chapter = this.getActiveChapter();
      const dur = chapter.duration || 6;
      this.chapterElapsed += dt;
      if (this.chapterElapsed >= dur) {
        // Auto-advance between Chapter 1 and Chapter 2 smoothly like a looping instructional video!
        this.chapterIndex = (this.chapterIndex + 1) % this.spec.chapters.length;
        this._resetChapterState();
      } else {
        this._evaluateAutoTimeline(this.getActiveChapter(), this.chapterElapsed);
      }
    }

    // Compute simulated sync meter from how closely '+' tiles sit near targetT.
    const posNodes = this.nodes.filter((n) => n.charge === NODE_CHARGE.POSITIVE);
    if (posNodes.length > 0) {
      const avgErr =
        posNodes.reduce((sum, n) => sum + Math.abs(n.t - this.spec.targetT), 0) / posNodes.length;
      const targetSync = clamp(1 - avgErr / 0.28, 0, 1);
      this.syncRatio += (targetSync - this.syncRatio) * clamp(dt * 8, 0, 1);
    }
  }

  _evaluateAutoTimeline(chapter, tSec) {
    const keys = chapter.timeline;
    if (!keys || keys.length === 0) return;

    let segIdx = 0;
    for (let i = 0; i < keys.length - 1; i += 1) {
      if (tSec >= keys[i].at) {
        segIdx = i;
      }
    }

    // Fast-forward prior completed discrete keyframes cleanly when looping or jumping segments.
    for (let i = 0; i <= segIdx; i += 1) {
      const kf = keys[i];
      if (i < segIdx && kf.node) {
        const node = this.nodes.find((n) => n.id === kf.node);
        if (node && (node.railId !== kf.railId || Math.abs(node.t - kf.t) > 0.002)) {
          this._applyMotionSample(node, node.railId, node.t, kf.railId, kf.t);
        }
      }
    }

    const kA = keys[segIdx];
    const kB = keys[Math.min(keys.length - 1, segIdx + 1)];
    const span = Math.max(0.001, kB.at - kA.at);
    const localT = clamp((tSec - kA.at) / span, 0, 1);
    const smooth = easeInOut(localT);

    const pA = this._railPoint(this._getRail(kA.railId), kA.t);
    const pB = this._railPoint(this._getRail(kB.railId), kB.t);
    this.handX = lerp(pA.x, pB.x, smooth);
    this.handY = lerp(pA.y, pB.y, smooth);
    this.handState = kB.hand || kA.hand || 'idle';
    this.activeNote = kB.note || kA.note || '';

    if (kB.node && this.handState === 'drag') {
      const targetNode = this.nodes.find((n) => n.id === kB.node);
      if (targetNode) {
        if (kA.railId === kB.railId && kA.node === kB.node) {
          const interpT = lerp(kA.t, kB.t, smooth);
          this._applyMotionSample(targetNode, targetNode.railId, targetNode.t, kB.railId, interpT);
        } else {
          // Cross-junction snap smoothly along L-corner toward kB.
          const rB = this._getRail(kB.railId);
          const proj = this._projectToRail(rB, this.handX, this.handY);
          this._applyMotionSample(targetNode, targetNode.railId, targetNode.t, kB.railId, proj.t);
        }
      }
    }

    // Highlight caution spark arc when storyboard demonstrates a hazard warning.
    if (kB.warnPair && this.handState === 'drag') {
      const [idA, idB] = kB.warnPair;
      const nA = this.nodes.find((n) => n.id === idA);
      const nB = this.nodes.find((n) => n.id === idB);
      if (nA && nB) {
        this.cautionWarn = { nA, nB, text: 'Caution: Avoid Same-Charge Bridge Contact!' };
        this.cautionTimer = 0.25;
      }
    }
  }

  /**
   * Handles pointerdown inside the interactive tutorial viewport.
   * Grabbing any tile switches seamlessly into live practice sandbox mode.
   */
  handlePointerDown(logicalX, logicalY) {
    const r = this.stageRect;
    if (logicalX < r.x || logicalX > r.x + r.w || logicalY < r.y || logicalY > r.y + r.h) {
      return false;
    }

    const lx = logicalX - r.x;
    const ly = logicalY - r.y;

    for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
      const node = this.nodes[i];
      if (Math.hypot(lx - node.x, ly - node.y) <= MINI_NODE_RADIUS + 8) {
        this.mode = 'interactive';
        this.paused = false;
        this.dragNode = node;
        this.activeNote = `Dragging ${node.charge} tile — slide along tracks & avoid ${node.charge} overlap!`;
        return true;
      }
    }

    // Clicking inside the demo background enters interactive practice mode immediately.
    this.toggleInteractiveMode();
    return true;
  }

  handlePointerMove(logicalX, logicalY) {
    const r = this.stageRect;
    const lx = clamp(logicalX - r.x, 0, r.w);
    const ly = clamp(logicalY - r.y, 0, r.h);

    if (!this.dragNode) {
      let hover = null;
      if (logicalX >= r.x && logicalX <= r.x + r.w && logicalY >= r.y && logicalY <= r.y + r.h) {
        for (let i = this.nodes.length - 1; i >= 0; i -= 1) {
          if (Math.hypot(lx - this.nodes[i].x, ly - this.nodes[i].y) <= MINI_NODE_RADIUS + 8) {
            hover = this.nodes[i];
            break;
          }
        }
      }
      this.hoveredNode = hover;
      return Boolean(hover);
    }

    // Find best reachable connected rail segment near cursor for mini sandbox sliding.
    let best = null;
    for (const rail of this.spec.rails) {
      const proj = this._projectToRail(rail, lx, ly);
      const railScore = proj.distance + (rail.id === this.dragNode.railId ? -6 : 0);
      if (proj.distance <= 34 && (!best || railScore < best.score)) {
        best = { rail, proj, score: railScore };
      }
    }

    if (best) {
      // Prevent placing two same-charge mini tiles on the same rail — show safe spark bounce warning!
      const conflict = this.nodes.find(
        (other) =>
          other.id !== this.dragNode.id &&
          other.charge === this.dragNode.charge &&
          (other.railId === best.rail.id ||
            Math.hypot(other.x - best.proj.x, other.y - best.proj.y) <= MINI_NODE_RADIUS * 2)
      );

      if (conflict) {
        this.cautionWarn = {
          nA: this.dragNode,
          nB: conflict,
          text: `Short-Circuit Rule: Keep ${this.dragNode.charge} tiles on separate rails!`,
        };
        this.cautionTimer = 1.25;
        this.activeNote = this.cautionWarn.text;
        return true;
      }

      this._applyMotionSample(
        this.dragNode,
        this.dragNode.railId,
        this.dragNode.t,
        best.rail.id,
        best.proj.t
      );
    }

    return true;
  }

  handlePointerUp() {
    if (this.dragNode) {
      this.dragNode = null;
      return true;
    }
    return false;
  }

  /**
   * Renders the animated, interactive motion demonstration stage inside the level briefing modal.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    const { x, y, w, h } = this.stageRect;
    const chapter = this.getActiveChapter();
    const activeBpm = chapter?.demoBpm || 80;

    ctx.save();
    ctx.translate(x, y);

    // 1. Dark slate drafting backdrop with subtle blueprint grid lines.
    ctx.fillStyle = '#151b24';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(201, 152, 63, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = 32; gx < w; gx += 32) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
    }
    for (let gy = 32; gy < h; gy += 32) {
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
    }
    ctx.stroke();

    ctx.strokeStyle = this.mode === 'interactive' ? '#6fd18f' : '#c9983f';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(0, 0, w, h);

    // 2. Top status strip: Playback badge + Mini Metronome Pendulum + Live Sync Indicator.
    ctx.fillStyle = 'rgba(12, 16, 22, 0.86)';
    ctx.fillRect(1, 1, w - 2, 42);
    ctx.strokeStyle = 'rgba(201, 152, 63, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, 43);
    ctx.lineTo(w - 1, 43);
    ctx.stroke();

    // Live Mode Pill (VIDEO DEMO vs TRY IT SANDBOX).
    const pillFill = this.mode === 'interactive' ? '#2f6d46' : '#8b5e1a';
    ctx.fillStyle = pillFill;
    ctx.fillRect(10, 10, 114, 22);
    ctx.fillStyle = '#fff5df';
    ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      this.mode === 'interactive'
        ? 'TRY IT (LIVE)'
        : this.paused
          ? 'PAUSED VIDEO'
          : 'MOTION DEMO',
      67,
      21.5
    );

    // Mini animated swinging pendulum aligned to activeBpm.
    const pendX = w * 0.5;
    const pendY = 10;
    const beatFreq = activeBpm / 60;
    const swingAngle = Math.sin(this.totalElapsed * beatFreq * Math.PI) * 0.42;
    const tipX = pendX - Math.sin(swingAngle) * 26;
    const tipY = pendY + Math.cos(swingAngle) * 26;

    if (chapter?.telegraph) {
      const flash = 0.5 + 0.5 * Math.sin(this.totalElapsed * 7);
      ctx.fillStyle = `rgba(240, 182, 74, ${(0.22 + flash * 0.22).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pendX, 22, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#d4a348';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pendX, pendY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#ffe594';
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = chapter?.telegraph ? '#ffd670' : '#f2e6cf';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${activeBpm} BPM`, pendX + 26, 21.5);

    // Sync badge at top-right of mini viewport.
    const isSynced = this.syncRatio >= 0.78;
    ctx.textAlign = 'right';
    ctx.fillStyle = isSynced ? '#7ee69e' : '#e6bd64';
    ctx.font = '700 10.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(
      isSynced ? 'SYNC LOCKED' : `CADENCE ${Math.round(this.syncRatio * 100)}%`,
      w - 12,
      21.5
    );

    // 3. Mini flanking oscillating scaffold platform showing live sync lock reaction.
    const oscY = 148 + Math.sin(this.totalElapsed * beatFreq * Math.PI * 2) * 14 * (0.4 + 0.6 * this.syncRatio);
    ctx.strokeStyle = 'rgba(197, 160, 102, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(24, 52);
    ctx.lineTo(24, oscY - 5);
    ctx.moveTo(46, 52);
    ctx.lineTo(46, oscY - 5);
    ctx.stroke();

    ctx.fillStyle = isSynced ? '#3f8a5b' : '#85532b';
    ctx.strokeStyle = isSynced ? '#8ee9aa' : '#c9983f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(14, oscY - 5, 42, 10);
    ctx.strokeRect(14, oscY - 5, 42, 10);

    // 4. Mini Rails, Plaster Saturation Grooves & Obstacle Blocks.
    for (const rail of this.spec.rails) {
      const isH = Math.abs(rail.y2 - rail.y1) <= 2;
      const len = Math.max(1, this._railLength(rail));
      const sat = this.plaster.get(rail.id) || 0;

      // Rail casing.
      ctx.strokeStyle = '#6f5122';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rail.x1, rail.y1);
      ctx.lineTo(rail.x2, rail.y2);
      ctx.stroke();

      // Inner plaster track colored smoothly from wet parchment -> tacky amber -> hardened gray stone.
      const grooveColor =
        sat >= 0.7
          ? '#8a8275'
          : sat >= 0.45
            ? '#cbb082'
            : '#f3e5c7';
      ctx.strokeStyle = grooveColor;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(rail.x1, rail.y1);
      ctx.lineTo(rail.x2, rail.y2);
      ctx.stroke();

      if (sat >= 0.6) {
        const pulse = 0.45 + 0.45 * Math.sin(this.totalElapsed * 8);
        ctx.strokeStyle = `rgba(218, 92, 56, ${(0.35 + pulse * 0.45).toFixed(2)})`;
        ctx.lineWidth = 16;
        ctx.beginPath();
        ctx.moveTo(rail.x1, rail.y1);
        ctx.lineTo(rail.x2, rail.y2);
        ctx.stroke();
      }

      // Stone obstacle blocks.
      if (Array.isArray(rail.obstacles)) {
        for (const obs of rail.obstacles) {
          const p0 = this._railPoint(rail, obs.minT);
          const p1 = this._railPoint(rail, obs.maxT);
          ctx.strokeStyle = '#38322a';
          ctx.lineWidth = 11;
          ctx.lineCap = 'butt';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Subtle BPM target diamond marker on primary horizontal spans.
      if (isH && len >= 140 && this.spec.targetT > 0) {
        const tp = this._railPoint(rail, this.spec.targetT);
        ctx.fillStyle = isSynced ? '#7ee69e' : 'rgba(232, 196, 116, 0.7)';
        ctx.beginPath();
        ctx.moveTo(tp.x, tp.y - 11);
        ctx.lineTo(tp.x + 4, tp.y - 7);
        ctx.lineTo(tp.x, tp.y - 3);
        ctx.lineTo(tp.x - 4, tp.y - 7);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 5. Same-charge warning spark arc if active.
    if (this.cautionWarn) {
      const { nA, nB } = this.cautionWarn;
      ctx.strokeStyle = '#ff8b66';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(nA.x, nA.y);
      ctx.lineTo((nA.x + nB.x) * 0.5, (nA.y + nB.y) * 0.5 - 8);
      ctx.lineTo(nB.x, nB.y);
      ctx.stroke();
    }

    // 6. Mini Charged Tiles (+ Circular Gold vs - Octagonal Lapis).
    for (const node of this.nodes) {
      this._renderMiniNode(ctx, node);
    }

    // 7. Animated Instructional Cursor / Drag Hand (in Motion Demo mode).
    if (this.mode === 'auto') {
      this._renderDemoCursor(ctx);
    }

    // 8. Bottom video caption + timeline scrubber progress bar.
    ctx.fillStyle = 'rgba(12, 16, 22, 0.9)';
    ctx.fillRect(1, h - 34, w - 2, 33);

    const captionText =
      this.activeNote ||
      (this.mode === 'interactive'
        ? 'Live Sandbox: Grab & slide tiles, then click WATCH DEMO anytime!'
        : chapter?.caption || '');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = this.cautionWarn ? '#ffb092' : '#efe0c2';
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(captionText, w * 0.5, h - 20);

    // Scrubber bar along the bottom edge.
    const progressRatio =
      this.mode === 'auto' && chapter?.duration > 0
        ? clamp(this.chapterElapsed / chapter.duration, 0, 1)
        : 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(1, h - 5, w - 2, 4);
    ctx.fillStyle = this.mode === 'interactive' ? '#6fd18f' : '#e8c474';
    ctx.fillRect(1, h - 5, (w - 2) * progressRatio, 4);

    ctx.restore();
  }

  _renderMiniNode(ctx, node) {
    const isPos = node.charge === NODE_CHARGE.POSITIVE;
    const isActive = this.dragNode?.id === node.id || this.hoveredNode?.id === node.id;
    const r = MINI_NODE_RADIUS;

    ctx.save();
    ctx.translate(node.x, node.y);

    if (isActive) {
      ctx.strokeStyle = isPos ? '#ffe596' : '#9cd0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = isPos ? '#e5b03e' : '#326ba8';
    ctx.strokeStyle = '#181e27';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (isPos) {
      ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else {
      const cut = r * 0.42;
      ctx.moveTo(-r + cut, -r);
      ctx.lineTo(r - cut, -r);
      ctx.lineTo(r, -r + cut);
      ctx.lineTo(r, r - cut);
      ctx.lineTo(r - cut, r);
      ctx.lineTo(-r + cut, r);
      ctx.lineTo(-r, r - cut);
      ctx.lineTo(-r, -r + cut);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = isPos ? '#fff8df' : '#dff0ff';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5.5, 0);
    ctx.lineTo(5.5, 0);
    if (isPos) {
      ctx.moveTo(0, -5.5);
      ctx.lineTo(0, 5.5);
    }
    ctx.stroke();
    ctx.restore();
  }

  _renderDemoCursor(ctx) {
    const isGrab = this.handState === 'drag';
    const r = isGrab ? 18 : 22;

    ctx.save();
    ctx.translate(this.handX, this.handY);

    // Subtle animated ripple ring around the instructional cursor.
    ctx.strokeStyle = isGrab ? 'rgba(111, 209, 143, 0.85)' : 'rgba(232, 196, 116, 0.6)';
    ctx.lineWidth = isGrab ? 2.2 : 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp Renaissance pointer gauntlet arrow offset slightly below-right of contact point.
    ctx.fillStyle = '#fff5dc';
    ctx.strokeStyle = '#1d242e';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(6, 20);
    ctx.lineTo(11, 15);
    ctx.lineTo(17, 21);
    ctx.lineTo(20, 18);
    ctx.lineTo(14, 12);
    ctx.lineTo(19, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
