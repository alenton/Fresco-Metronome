import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../core/viewport.js';
import { ChargedNode, NODE_CHARGE, normalizeCharge } from '../entities/Node.js';
import { ScaffoldPlatform } from '../entities/Platform.js';
import { RAIL_ORIENTATION, RailNetwork, SWITCH_AXIS } from '../entities/Rail.js';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const VALID_OPEN_AXES = new Set(Object.values(SWITCH_AXIS));
const VALID_RAIL_TYPES = new Set([RAIL_ORIENTATION.HORIZONTAL, RAIL_ORIENTATION.VERTICAL]);
const MIN_BPM = 30;
const MAX_BPM = 220;
const EPS = 2;

export function toRomanNumeral(num) {
  return ROMAN_NUMERALS[num - 1] || String(num);
}

/**
 * Default workshop sandbox layout used prior to level-specific campaign loading.
 */
export const DEFAULT_WORKSHOP_LEVEL = Object.freeze({
  id: 'workshop-preview',
  number: 1,
  roman: 'I',
  name: "Apprentice's Arch",
  subtitle: 'Synchronize the scaffold to 80 BPM before the lime plaster sets.',
  requiredSyncDuration: 3.5,
  baseBpm: 80,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.02,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    { id: 'rail-upper', type: RAIL_ORIENTATION.HORIZONTAL, x1: 320, y1: 300, x2: 960, y2: 300 },
    { id: 'rail-middle', type: RAIL_ORIENTATION.HORIZONTAL, x1: 370, y1: 410, x2: 910, y2: 410 },
    { id: 'rail-lower', type: RAIL_ORIENTATION.HORIZONTAL, x1: 320, y1: 520, x2: 960, y2: 520 },
    { id: 'bridge-left', type: RAIL_ORIENTATION.VERTICAL, x1: 490, y1: 300, x2: 490, y2: 520 },
    { id: 'bridge-right', type: RAIL_ORIENTATION.VERTICAL, x1: 790, y1: 300, x2: 790, y2: 520 },
  ],
  junctions: [],
  nodes: [
    { id: 'node-pos-upper', charge: NODE_CHARGE.POSITIVE, railId: 'rail-upper', t: 0.18, slotNumber: 1 },
    { id: 'node-neg-middle', charge: NODE_CHARGE.NEGATIVE, railId: 'rail-middle', t: 0.5, slotNumber: 2 },
    { id: 'node-pos-lower', charge: NODE_CHARGE.POSITIVE, railId: 'rail-lower', t: 0.82, slotNumber: 3 },
  ],
  platforms: [
    {
      id: 'platform-west',
      label: 'West Wing',
      anchorX: 256,
      anchorY: 388,
      freqRailIds: ['rail-upper', 'bridge-left'],
      phaseRailIds: ['rail-middle', 'bridge-left'],
    },
    {
      id: 'platform-east',
      label: 'East Wing',
      anchorX: 1024,
      anchorY: 388,
      freqRailIds: ['rail-lower', 'bridge-right'],
      phaseRailIds: ['rail-middle', 'bridge-right'],
      initialPhase: 0.35,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 1 — Apprentice's Arch (Guided Tutorial):
 * 2 parallel rails, 2 opposite-charge nodes (+, -), 1 target platform,
 * static 80 BPM tempo, slow lime plaster drying, and guided tutorial cues.
 */
export const LEVEL_1_APPRENTICE_ARCH = Object.freeze({
  id: 'level-1',
  number: 1,
  roman: 'I',
  name: "Apprentice's Arch",
  subtitle: 'Tune + Gold to 80 BPM, align - Cobalt to the beat, and keep lime fresh.',
  requiredSyncDuration: 3.0,
  baseBpm: 80,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.011,
    initialSaturation: 0,
  },
  autoJunctions: false,
  rails: [
    {
      id: 'l1-rail-freq',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 350,
      y1: 345,
      x2: 930,
      y2: 345,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l1-rail-phase',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 350,
      y1: 465,
      x2: 930,
      y2: 465,
      plasterRateMultiplier: 1.0,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l1-pos',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l1-rail-freq',
      t: 0.14,
      slotNumber: 1,
    },
    {
      id: 'l1-neg',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l1-rail-phase',
      t: 0.78,
      slotNumber: 2,
    },
  ],
  platforms: [
    {
      id: 'l1-platform',
      label: 'Arch Lift',
      anchorX: 256,
      anchorY: 396,
      freqRailIds: ['l1-rail-freq'],
      phaseRailIds: ['l1-rail-phase'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 5.5,
      phaseTolerance: 0.16,
      lockHoldDuration: 0.4,
      initialPhase: 0.38,
    },
  ],
  tutorialCues: [
    {
      id: 'slide',
      railId: 'l1-rail-freq',
      targetT: 1 / 3,
      targetLabel: '80 BPM',
    },
    {
      id: 'cadence',
      phaseRailId: 'l1-rail-phase',
    },
    {
      id: 'plaster',
      warnThreshold: 0.22,
    },
  ],
});

/**
 * Level 2 — Nave Scaffolds:
 * 3 horizontal rails connected by 1 central transfer bridge, 3 nodes (2+, 1-),
 * 2 target platforms, and a mid-stage tempo shift (80 -> 100 BPM).
 */
export const LEVEL_2_NAVE_SCAFFOLDS = Object.freeze({
  id: 'level-2',
  number: 2,
  roman: 'II',
  name: 'Nave Scaffolds',
  subtitle: 'Transfer - Cobalt across the center bridge and adapt to the 100 BPM shift.',
  requiredSyncDuration: 3.5,
  baseBpm: 80,
  tempoSchedule: [
    {
      atTime: 10,
      bpm: 100,
      rampDuration: 1.5,
      label: 'Nave Allegro',
    },
  ],
  plaster: {
    baseDryRate: 0.015,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l2-rail-top',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 300,
      x2: 950,
      y2: 300,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l2-rail-mid',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 370,
      y1: 410,
      x2: 910,
      y2: 410,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l2-rail-bot',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 520,
      x2: 950,
      y2: 520,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l2-bridge-center',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 300,
      x2: 640,
      y2: 520,
      plasterRateMultiplier: 1.0,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l2-pos-top',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l2-rail-top',
      t: 0.16,
      slotNumber: 1,
    },
    {
      id: 'l2-neg-mid',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l2-rail-mid',
      t: 0.25,
      slotNumber: 2,
    },
    {
      id: 'l2-pos-bot',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l2-rail-bot',
      t: 0.84,
      slotNumber: 3,
    },
  ],
  platforms: [
    {
      id: 'l2-plat-north',
      label: 'North Nave',
      anchorX: 256,
      anchorY: 388,
      freqRailIds: ['l2-rail-top'],
      phaseRailIds: ['l2-rail-top'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.8,
      phaseTolerance: 0.14,
      lockHoldDuration: 0.45,
      initialPhase: 0.15,
    },
    {
      id: 'l2-plat-south',
      label: 'South Nave',
      anchorX: 1024,
      anchorY: 388,
      freqRailIds: ['l2-rail-bot'],
      phaseRailIds: ['l2-rail-bot'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.8,
      phaseTolerance: 0.14,
      lockHoldDuration: 0.45,
      initialPhase: 0.62,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 3 — Split-Lane Vaults:
 * Dual left and right scaffold wings linked by a tight central span, 4 nodes (2+, 2-),
 * and simultaneous dual-wing cadence balancing at 104 BPM.
 */
export const LEVEL_3_SPLIT_LANE_VAULTS = Object.freeze({
  id: 'level-3',
  number: 3,
  roman: 'III',
  name: 'Split-Lane Vaults',
  subtitle: 'Untangle both scaffold wings and synchronize West and East vaults together.',
  requiredSyncDuration: 4.0,
  baseBpm: 104,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.017,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l3-left-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 315,
      x2: 600,
      y2: 315,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-left-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 505,
      x2: 600,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-left-bridge',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 465,
      y1: 315,
      x2: 465,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-center-span',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 465,
      y1: 410,
      x2: 815,
      y2: 410,
      plasterRateMultiplier: 1.15,
    },
    {
      id: 'l3-right-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 680,
      y1: 315,
      x2: 950,
      y2: 315,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-right-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 680,
      y1: 505,
      x2: 950,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l3-right-bridge',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 815,
      y1: 315,
      x2: 815,
      y2: 505,
      plasterRateMultiplier: 1.0,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l3-pos-left',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l3-left-lower',
      t: 0.16,
      slotNumber: 1,
    },
    {
      id: 'l3-neg-left',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l3-left-upper',
      t: 0.85,
      slotNumber: 2,
    },
    {
      id: 'l3-pos-right',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l3-right-lower',
      t: 0.84,
      slotNumber: 3,
    },
    {
      id: 'l3-neg-right',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l3-right-upper',
      t: 0.15,
      slotNumber: 4,
    },
  ],
  platforms: [
    {
      id: 'l3-plat-west',
      label: 'West Vault',
      anchorX: 256,
      anchorY: 410,
      freqRailIds: ['l3-left-upper'],
      phaseRailIds: ['l3-left-lower'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.2,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.45,
      initialPhase: 0.2,
    },
    {
      id: 'l3-plat-east',
      label: 'East Vault',
      anchorX: 1024,
      anchorY: 410,
      freqRailIds: ['l3-right-upper'],
      phaseRailIds: ['l3-right-lower'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.2,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.45,
      initialPhase: 0.72,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 4 — Shifting Cadence:
 * Rhythmic tempo progression (75 -> 110 -> 90 -> 120 BPM) telegraphed 3s ahead,
 * paired with faster plaster drying along the outer vertical ribs.
 */
export const LEVEL_4_SHIFTING_CADENCE = Object.freeze({
  id: 'level-4',
  number: 4,
  roman: 'IV',
  name: 'Shifting Cadence',
  subtitle: 'Watch the 3s dial telegraph as tempo surges 75 -> 110 -> 90 -> 120 BPM.',
  requiredSyncDuration: 4.0,
  baseBpm: 75,
  tempoSchedule: [
    {
      everySeconds: 10,
      startAt: 10,
      sequence: [110, 90, 120, 75],
      rampDuration: 1.4,
      label: 'Cadence Shift',
    },
  ],
  plaster: {
    baseDryRate: 0.016,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l4-rail-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 370,
      y1: 300,
      x2: 910,
      y2: 300,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l4-rail-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 370,
      y1: 520,
      x2: 910,
      y2: 520,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l4-outer-left',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 370,
      y1: 300,
      x2: 370,
      y2: 520,
      plasterRateMultiplier: 1.65,
    },
    {
      id: 'l4-bridge-mid',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 300,
      x2: 640,
      y2: 520,
      plasterRateMultiplier: 1.1,
    },
    {
      id: 'l4-outer-right',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 910,
      y1: 300,
      x2: 910,
      y2: 520,
      plasterRateMultiplier: 1.65,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l4-pos-upper',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l4-rail-upper',
      t: 0.16,
      slotNumber: 1,
    },
    {
      id: 'l4-neg-left',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l4-outer-left',
      t: 0.5,
      slotNumber: 2,
    },
    {
      id: 'l4-pos-lower',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l4-rail-lower',
      t: 0.84,
      slotNumber: 3,
    },
    {
      id: 'l4-neg-right',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l4-outer-right',
      t: 0.5,
      slotNumber: 4,
    },
  ],
  platforms: [
    {
      id: 'l4-plat-west',
      label: 'Upper Gallery',
      anchorX: 256,
      anchorY: 410,
      freqRailIds: ['l4-rail-upper'],
      phaseRailIds: ['l4-outer-left', 'l4-rail-upper'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.0,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.4,
      initialPhase: 0.18,
    },
    {
      id: 'l4-plat-east',
      label: 'Lower Gallery',
      anchorX: 1024,
      anchorY: 410,
      freqRailIds: ['l4-rail-lower'],
      phaseRailIds: ['l4-outer-right', 'l4-rail-lower'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 4.0,
      phaseTolerance: 0.13,
      lockHoldDuration: 0.4,
      initialPhase: 0.65,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 5 — Cross-Rail Lattice:
 * Intersecting H-lattice network with tactical passing bays and 5 nodes (3+, 2-),
 * requiring sequenced buffer slides to avoid same-charge rail sharing.
 */
export const LEVEL_5_CROSS_RAIL_LATTICE = Object.freeze({
  id: 'level-5',
  number: 5,
  roman: 'V',
  name: 'Cross-Rail Lattice',
  subtitle: 'Sequence slides through the passing bays so identical charges never share a rail.',
  requiredSyncDuration: 4.0,
  baseBpm: 112,
  tempoSchedule: [],
  plaster: {
    baseDryRate: 0.02,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l5-rail-upper',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 295,
      x2: 950,
      y2: 295,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-rail-mid',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 405,
      x2: 950,
      y2: 405,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-rail-lower',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 330,
      y1: 515,
      x2: 950,
      y2: 515,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-col-left',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 485,
      y1: 295,
      x2: 485,
      y2: 515,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-col-right',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 795,
      y1: 295,
      x2: 795,
      y2: 515,
      plasterRateMultiplier: 1.0,
    },
    {
      id: 'l5-bay-center',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 355,
      x2: 640,
      y2: 455,
      plasterRateMultiplier: 1.15,
    },
    {
      id: 'l5-bay-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 395,
      y1: 515,
      x2: 395,
      y2: 585,
      plasterRateMultiplier: 1.1,
    },
    {
      id: 'l5-bay-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 885,
      y1: 515,
      x2: 885,
      y2: 585,
      plasterRateMultiplier: 1.1,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l5-pos-1',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l5-bay-west',
      t: 0.72,
      slotNumber: 1,
    },
    {
      id: 'l5-pos-2',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l5-rail-mid',
      t: 0.2,
      slotNumber: 2,
    },
    {
      id: 'l5-pos-3',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l5-bay-east',
      t: 0.72,
      slotNumber: 3,
    },
    {
      id: 'l5-neg-1',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l5-rail-upper',
      t: 0.28,
      slotNumber: 4,
    },
    {
      id: 'l5-neg-2',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l5-rail-lower',
      t: 0.65,
      slotNumber: 5,
    },
  ],
  platforms: [
    {
      id: 'l5-plat-west',
      label: 'Transept West',
      anchorX: 256,
      anchorY: 405,
      freqRailIds: ['l5-rail-upper'],
      phaseRailIds: ['l5-rail-upper', 'l5-col-left'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 3.8,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.45,
      initialPhase: 0.15,
    },
    {
      id: 'l5-plat-east',
      label: 'Transept East',
      anchorX: 1024,
      anchorY: 405,
      freqRailIds: ['l5-rail-lower'],
      phaseRailIds: ['l5-rail-lower', 'l5-col-right'],
      minBpm: 50,
      maxBpm: 140,
      bpmTolerance: 3.8,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.45,
      initialPhase: 0.6,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 6 — Rapid Fresco:
 * High-speed lime plaster drying, pre-hardened dead-end rail obstacles,
 * 3 split-lane target platforms, and asymmetric 130 BPM bursts.
 */
export const LEVEL_6_RAPID_FRESCO = Object.freeze({
  id: 'level-6',
  number: 6,
  roman: 'VI',
  name: 'Rapid Fresco',
  subtitle: 'Beat fast-drying lime, dodge sealed stone ends, and ride 130 BPM surges.',
  requiredSyncDuration: 3.5,
  baseBpm: 90,
  tempoSchedule: [
    {
      everySeconds: 11,
      startAt: 8,
      sequence: [130, 90],
      rampDuration: 0.9,
      label: 'Rapid Surge',
    },
  ],
  plaster: {
    baseDryRate: 0.028,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l6-rail-west',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 335,
      y1: 300,
      x2: 615,
      y2: 300,
      plasterRateMultiplier: 1.25,
      obstacles: [{ minT: 0.0, maxT: 0.16 }],
    },
    {
      id: 'l6-rail-east',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 665,
      y1: 300,
      x2: 945,
      y2: 300,
      plasterRateMultiplier: 1.25,
      obstacles: [{ minT: 0.84, maxT: 1.0 }],
    },
    {
      id: 'l6-mid-bar',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 495,
      y1: 385,
      x2: 785,
      y2: 385,
      plasterRateMultiplier: 1.25,
    },
    {
      id: 'l6-rail-south',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 360,
      y1: 470,
      x2: 920,
      y2: 470,
      plasterRateMultiplier: 1.15,
    },
    {
      id: 'l6-bridge-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 495,
      y1: 300,
      x2: 495,
      y2: 470,
      plasterRateMultiplier: 1.2,
    },
    {
      id: 'l6-bridge-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 785,
      y1: 300,
      x2: 785,
      y2: 470,
      plasterRateMultiplier: 1.2,
    },
    {
      id: 'l6-spur-center',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 385,
      x2: 640,
      y2: 444,
      plasterRateMultiplier: 0.68,
      obstacles: [{ minT: 0.68, maxT: 1.0 }],
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l6-pos-west',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l6-rail-west',
      t: 0.36,
      slotNumber: 1,
    },
    {
      id: 'l6-pos-east',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l6-rail-east',
      t: 0.64,
      slotNumber: 2,
    },
    {
      id: 'l6-pos-south',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l6-rail-south',
      t: 0.5,
      slotNumber: 3,
    },
    {
      id: 'l6-neg-west',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l6-bridge-west',
      t: 0.5,
      slotNumber: 4,
    },
    {
      id: 'l6-neg-east',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l6-bridge-east',
      t: 0.5,
      slotNumber: 5,
    },
  ],
  platforms: [
    {
      id: 'l6-plat-west',
      label: 'West Nave',
      anchorX: 256,
      anchorY: 385,
      axis: 'vertical',
      amplitude: 30,
      freqRailIds: ['l6-rail-west'],
      phaseRailIds: ['l6-bridge-west', 'l6-rail-west'],
      minBpm: 50,
      maxBpm: 160,
      bpmTolerance: 3.6,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.4,
      initialPhase: 0.12,
    },
    {
      id: 'l6-plat-east',
      label: 'East Nave',
      anchorX: 1024,
      anchorY: 385,
      axis: 'vertical',
      amplitude: 30,
      freqRailIds: ['l6-rail-east'],
      phaseRailIds: ['l6-bridge-east', 'l6-rail-east'],
      minBpm: 50,
      maxBpm: 160,
      bpmTolerance: 3.6,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.4,
      initialPhase: 0.58,
    },
    {
      id: 'l6-plat-south',
      label: 'South Choir',
      anchorX: 640,
      anchorY: 556,
      axis: 'horizontal',
      amplitude: 36,
      freqRailIds: ['l6-rail-south'],
      phaseRailIds: ['l6-rail-south', 'l6-mid-bar'],
      minBpm: 50,
      maxBpm: 160,
      bpmTolerance: 3.6,
      phaseTolerance: 0.12,
      lockHoldDuration: 0.4,
      initialPhase: 0.84,
    },
  ],
  tutorialCues: [],
});

/**
 * Level 7 — The Grand Cupola (Finale):
 * Full tiered dome scaffold network, 4 target platforms, 6 charged nodes (3+, 3-),
 * central meridian keystone obstacle, multi-stage tempo concerto, and rapid lime drying.
 */
export const LEVEL_7_GRAND_CUPOLA = Object.freeze({
  id: 'level-7',
  number: 7,
  roman: 'VII',
  name: 'The Grand Cupola',
  subtitle: 'Unite all 4 cupola vaults under shifting tempos and wet lime.',
  requiredSyncDuration: 4.0,
  baseBpm: 92,
  tempoSchedule: [
    {
      atTime: 9,
      bpm: 126,
      rampDuration: 1.0,
      label: 'Cupola Surge',
    },
    {
      atTime: 19,
      bpm: 82,
      rampDuration: 1.0,
      label: 'Solemn Grave',
    },
    {
      everySeconds: 10,
      startAt: 29,
      sequence: [136, 92, 126],
      rampDuration: 0.9,
      label: 'Finale Cadence',
    },
  ],
  plaster: {
    baseDryRate: 0.03,
    initialSaturation: 0,
  },
  autoJunctions: true,
  rails: [
    {
      id: 'l7-crown',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 490,
      y1: 278,
      x2: 790,
      y2: 278,
      plasterRateMultiplier: 1.18,
    },
    {
      id: 'l7-upper-span',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 375,
      y1: 368,
      x2: 905,
      y2: 368,
      plasterRateMultiplier: 1.18,
    },
    {
      id: 'l7-lower-span',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 375,
      y1: 458,
      x2: 905,
      y2: 458,
      plasterRateMultiplier: 1.18,
    },
    {
      id: 'l7-base',
      type: RAIL_ORIENTATION.HORIZONTAL,
      x1: 490,
      y1: 548,
      x2: 790,
      y2: 548,
      plasterRateMultiplier: 1.12,
    },
    {
      id: 'l7-col-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 375,
      y1: 368,
      x2: 375,
      y2: 458,
      plasterRateMultiplier: 1.2,
    },
    {
      id: 'l7-pier-west',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 490,
      y1: 278,
      x2: 490,
      y2: 548,
      plasterRateMultiplier: 1.25,
    },
    {
      id: 'l7-meridian',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 640,
      y1: 278,
      x2: 640,
      y2: 548,
      plasterRateMultiplier: 0.65,
      obstacles: [{ minT: 0.42, maxT: 0.58 }],
    },
    {
      id: 'l7-pier-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 790,
      y1: 278,
      x2: 790,
      y2: 548,
      plasterRateMultiplier: 1.25,
    },
    {
      id: 'l7-col-east',
      type: RAIL_ORIENTATION.VERTICAL,
      x1: 905,
      y1: 368,
      x2: 905,
      y2: 458,
      plasterRateMultiplier: 1.2,
    },
  ],
  junctions: [],
  nodes: [
    {
      id: 'l7-pos-crown',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l7-crown',
      t: 0.22,
      slotNumber: 1,
    },
    {
      id: 'l7-pos-upper',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l7-upper-span',
      t: 0.65,
      slotNumber: 2,
    },
    {
      id: 'l7-pos-lower',
      charge: NODE_CHARGE.POSITIVE,
      railId: 'l7-lower-span',
      t: 0.35,
      slotNumber: 3,
    },
    {
      id: 'l7-neg-west',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l7-col-west',
      t: 0.5,
      slotNumber: 4,
    },
    {
      id: 'l7-neg-east',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l7-col-east',
      t: 0.5,
      slotNumber: 5,
    },
    {
      id: 'l7-neg-base',
      charge: NODE_CHARGE.NEGATIVE,
      railId: 'l7-base',
      t: 0.22,
      slotNumber: 6,
    },
  ],
  platforms: [
    {
      id: 'l7-plat-nw',
      label: 'West Cupola',
      anchorX: 274,
      anchorY: 318,
      width: 76,
      axis: 'vertical',
      amplitude: 28,
      freqRailIds: ['l7-crown'],
      phaseRailIds: ['l7-col-west'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.12,
    },
    {
      id: 'l7-plat-ne',
      label: 'East Cupola',
      anchorX: 1006,
      anchorY: 318,
      width: 76,
      axis: 'vertical',
      amplitude: 28,
      freqRailIds: ['l7-crown'],
      phaseRailIds: ['l7-col-east'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.62,
    },
    {
      id: 'l7-plat-sw',
      label: 'West Nave',
      anchorX: 156,
      anchorY: 432,
      width: 76,
      axis: 'vertical',
      amplitude: 32,
      freqRailIds: ['l7-upper-span'],
      phaseRailIds: ['l7-base'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.36,
    },
    {
      id: 'l7-plat-se',
      label: 'East Nave',
      anchorX: 1124,
      anchorY: 432,
      width: 76,
      axis: 'vertical',
      amplitude: 32,
      freqRailIds: ['l7-lower-span'],
      phaseRailIds: ['l7-pier-east', 'l7-pier-west'],
      minBpm: 45,
      maxBpm: 170,
      bpmTolerance: 3.2,
      phaseTolerance: 0.1,
      lockHoldDuration: 0.45,
      initialPhase: 0.84,
    },
  ],
  tutorialCues: [],
});

/**
 * Campaign level registry spanning all 7 levels (Phases 15-21).
 */
export const CAMPAIGN_LEVELS = [
  LEVEL_1_APPRENTICE_ARCH,
  LEVEL_2_NAVE_SCAFFOLDS,
  LEVEL_3_SPLIT_LANE_VAULTS,
  LEVEL_4_SHIFTING_CADENCE,
  LEVEL_5_CROSS_RAIL_LATTICE,
  LEVEL_6_RAPID_FRESCO,
  LEVEL_7_GRAND_CUPOLA,
];

function projectPointToRailSpec(px, py, rail) {
  const dx = rail.x2 - rail.x1;
  const dy = rail.y2 - rail.y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 0) return Infinity;
  const t = Math.min(1, Math.max(0, ((px - rail.x1) * dx + (py - rail.y1) * dy) / lenSq));
  return Math.hypot(px - (rail.x1 + dx * t), py - (rail.y1 + dy * t));
}

function isFiniteNumber(val) {
  return typeof val === 'number' && Number.isFinite(val);
}

function validateTempoEntry(entry, idx, errors) {
  if (!entry || typeof entry !== 'object') {
    errors.push(`tempoSchedule[${idx}] must be an object.`);
    return [];
  }
  const bpms = [];
  if (entry.everySeconds !== undefined) {
    if (!isFiniteNumber(entry.everySeconds) || entry.everySeconds <= 0) {
      errors.push(`tempoSchedule[${idx}].everySeconds must be > 0.`);
    }
    if (!Array.isArray(entry.sequence) || entry.sequence.length === 0) {
      errors.push(`tempoSchedule[${idx}].sequence must be a non-empty BPM array.`);
    } else {
      entry.sequence.forEach((b, seqIdx) => {
        if (!isFiniteNumber(b) || b < MIN_BPM || b > MAX_BPM) {
          errors.push(`tempoSchedule[${idx}].sequence[${seqIdx}] must be in [${MIN_BPM}, ${MAX_BPM}].`);
        } else {
          bpms.push(b);
        }
      });
    }
  } else {
    if (!isFiniteNumber(entry.atTime) || entry.atTime < 0) {
      errors.push(`tempoSchedule[${idx}].atTime must be >= 0.`);
    }
    if (!isFiniteNumber(entry.bpm) || entry.bpm < MIN_BPM || entry.bpm > MAX_BPM) {
      errors.push(`tempoSchedule[${idx}].bpm must be in [${MIN_BPM}, ${MAX_BPM}].`);
    } else {
      bpms.push(entry.bpm);
    }
  }
  if (entry.rampDuration !== undefined && (!isFiniteNumber(entry.rampDuration) || entry.rampDuration < 0)) {
    errors.push(`tempoSchedule[${idx}].rampDuration must be >= 0.`);
  }
  return bpms;
}

/**
 * Validates a declarative level configuration object against structural, topological,
 * and gameplay safety invariants (e.g. non-colliding initial same-charge nodes).
 * @param {Object} config
 * @returns {{ valid: boolean, errors: string[], warnings: string[] }}
 */
export function validateLevelConfig(config) {
  const errors = [];
  const warnings = [];

  if (!config || typeof config !== 'object') {
    return { valid: false, errors: ['Level configuration must be an object.'], warnings };
  }

  if (!config.id || typeof config.id !== 'string') {
    errors.push('Level config requires a non-empty string id.');
  }
  if (!Number.isInteger(config.number) || config.number < 1) {
    errors.push('Level config requires an integer number >= 1.');
  }
  if (!config.name || typeof config.name !== 'string') {
    errors.push('Level config requires a non-empty string name.');
  }
  if (
    config.requiredSyncDuration !== undefined &&
    (!isFiniteNumber(config.requiredSyncDuration) || config.requiredSyncDuration <= 0)
  ) {
    errors.push('requiredSyncDuration must be a positive number.');
  }

  // Metronome / Tempo checks.
  const allScheduledBpms = [];
  if (!isFiniteNumber(config.baseBpm) || config.baseBpm < MIN_BPM || config.baseBpm > MAX_BPM) {
    errors.push(`baseBpm must be between ${MIN_BPM} and ${MAX_BPM}.`);
  } else {
    allScheduledBpms.push(config.baseBpm);
  }
  if (config.tempoSchedule !== undefined) {
    if (!Array.isArray(config.tempoSchedule)) {
      errors.push('tempoSchedule must be an array.');
    } else {
      config.tempoSchedule.forEach((entry, idx) => {
        allScheduledBpms.push(...validateTempoEntry(entry, idx, errors));
      });
    }
  }

  // Plaster settings checks.
  if (!config.plaster || typeof config.plaster !== 'object') {
    errors.push('Level config requires a plaster configuration object.');
  } else {
    if (!isFiniteNumber(config.plaster.baseDryRate) || config.plaster.baseDryRate < 0 || config.plaster.baseDryRate > 0.5) {
      errors.push('plaster.baseDryRate must be in [0, 0.5].');
    }
    if (
      config.plaster.initialSaturation !== undefined &&
      (!isFiniteNumber(config.plaster.initialSaturation) ||
        config.plaster.initialSaturation < 0 ||
        config.plaster.initialSaturation >= 1)
    ) {
      errors.push('plaster.initialSaturation must be in [0, 1).');
    }
  }

  // Rails & Junctions checks.
  const seenIds = new Set();
  const railMap = new Map();

  if (!Array.isArray(config.rails) || config.rails.length === 0) {
    errors.push('Level config requires a non-empty rails array.');
  } else {
    config.rails.forEach((rail, idx) => {
      if (!rail || typeof rail !== 'object' || !rail.id) {
        errors.push(`rails[${idx}] requires an id.`);
        return;
      }
      if (seenIds.has(rail.id)) {
        errors.push(`Duplicate rail/junction id "${rail.id}".`);
        return;
      }
      seenIds.add(rail.id);

      if (!VALID_RAIL_TYPES.has(rail.type)) {
        errors.push(`rails[${idx}] ("${rail.id}") has invalid type "${rail.type}".`);
        return;
      }
      if (
        !isFiniteNumber(rail.x1) ||
        !isFiniteNumber(rail.y1) ||
        !isFiniteNumber(rail.x2) ||
        !isFiniteNumber(rail.y2)
      ) {
        errors.push(`rails[${idx}] ("${rail.id}") requires finite coordinates x1, y1, x2, y2.`);
        return;
      }
      if (
        rail.x1 < 0 ||
        rail.x2 > LOGICAL_WIDTH ||
        rail.x1 > LOGICAL_WIDTH ||
        rail.x2 < 0 ||
        rail.y1 < 0 ||
        rail.y2 > LOGICAL_HEIGHT ||
        rail.y1 > LOGICAL_HEIGHT ||
        rail.y2 < 0
      ) {
        errors.push(`rails[${idx}] ("${rail.id}") exceeds 1280x720 bounds.`);
      }

      if (rail.type === RAIL_ORIENTATION.HORIZONTAL) {
        if (Math.abs(rail.y2 - rail.y1) > EPS) {
          errors.push(`Horizontal rail "${rail.id}" must have matching y1 and y2.`);
        }
        if (Math.abs(rail.x2 - rail.x1) < 10) {
          errors.push(`Horizontal rail "${rail.id}" must have non-trivial length.`);
        }
      } else {
        if (Math.abs(rail.x2 - rail.x1) > EPS) {
          errors.push(`Vertical rail "${rail.id}" must have matching x1 and x2.`);
        }
        if (Math.abs(rail.y2 - rail.y1) < 10) {
          errors.push(`Vertical rail "${rail.id}" must have non-trivial length.`);
        }
      }

      if (
        rail.plasterRateMultiplier !== undefined &&
        (!isFiniteNumber(rail.plasterRateMultiplier) || rail.plasterRateMultiplier < 0)
      ) {
        errors.push(`rails[${idx}].plasterRateMultiplier must be >= 0.`);
      }

      if (Array.isArray(rail.obstacles)) {
        rail.obstacles.forEach((obs, oIdx) => {
          if (
            !obs ||
            !isFiniteNumber(obs.minT) ||
            !isFiniteNumber(obs.maxT) ||
            obs.minT < 0 ||
            obs.maxT > 1 ||
            obs.minT >= obs.maxT
          ) {
            errors.push(`rails[${idx}].obstacles[${oIdx}] must have 0 <= minT < maxT <= 1.`);
          }
        });
      }

      railMap.set(rail.id, rail);
    });
  }

  if (config.junctions !== undefined) {
    if (!Array.isArray(config.junctions)) {
      errors.push('junctions must be an array when provided.');
    } else {
      config.junctions.forEach((j, idx) => {
        if (!j || typeof j !== 'object' || !j.id) {
          errors.push(`junctions[${idx}] requires an id.`);
          return;
        }
        if (seenIds.has(j.id)) {
          errors.push(`Duplicate junction id "${j.id}".`);
          return;
        }
        seenIds.add(j.id);
        if (!isFiniteNumber(j.x) || !isFiniteNumber(j.y)) {
          errors.push(`junctions[${idx}] ("${j.id}") requires finite x and y.`);
        }
        if (j.openAxis !== undefined && !VALID_OPEN_AXES.has(j.openAxis)) {
          errors.push(`junctions[${idx}] ("${j.id}") has invalid openAxis "${j.openAxis}".`);
        }
      });
    }
  }

  // Initial Nodes checks.
  const nodeIds = new Set();
  let posNodeCount = 0;
  const validatedNodes = [];

  if (!Array.isArray(config.nodes) || config.nodes.length === 0) {
    errors.push('Level config requires a non-empty nodes array.');
  } else {
    config.nodes.forEach((n, idx) => {
      if (!n || typeof n !== 'object' || !n.id) {
        errors.push(`nodes[${idx}] requires an id.`);
        return;
      }
      if (nodeIds.has(n.id)) {
        errors.push(`Duplicate node id "${n.id}".`);
        return;
      }
      nodeIds.add(n.id);

      let charge;
      try {
        charge = normalizeCharge(n.charge);
      } catch (err) {
        errors.push(`nodes[${idx}] ("${n.id}"): ${err.message}`);
        return;
      }
      if (charge === NODE_CHARGE.POSITIVE) {
        posNodeCount += 1;
      }

      if (!n.railId || !railMap.has(n.railId)) {
        errors.push(`nodes[${idx}] ("${n.id}") references unknown railId "${n.railId}".`);
        return;
      }
      if (!isFiniteNumber(n.t) || n.t < 0 || n.t > 1) {
        errors.push(`nodes[${idx}] ("${n.id}") t must be in [0, 1].`);
        return;
      }

      const rail = railMap.get(n.railId);
      if (Array.isArray(rail.obstacles)) {
        const insideObstacle = rail.obstacles.some((o) => n.t >= o.minT && n.t <= o.maxT);
        if (insideObstacle) {
          errors.push(`nodes[${idx}] ("${n.id}") spawns inside a pre-hardened obstacle.`);
        }
      }

      validatedNodes.push({ ...n, charge, rail });
    });
  }

  // Verify initial node spawns do not immediately short-circuit on same rail or shared touch.
  for (let i = 0; i < validatedNodes.length; i += 1) {
    for (let j = i + 1; j < validatedNodes.length; j += 1) {
      const a = validatedNodes[i];
      const b = validatedNodes[j];
      if (a.charge !== b.charge) {
        continue;
      }
      if (a.railId === b.railId) {
        errors.push(
          `Initial short-circuit: identically charged nodes "${a.id}" and "${b.id}" share rail "${a.railId}".`
        );
        continue;
      }
      const ax = a.rail.x1 + (a.rail.x2 - a.rail.x1) * a.t;
      const ay = a.rail.y1 + (a.rail.y2 - a.rail.y1) * a.t;
      const bx = b.rail.x1 + (b.rail.x2 - b.rail.x1) * b.t;
      const by = b.rail.y1 + (b.rail.y2 - b.rail.y1) * b.t;
      if (
        projectPointToRailSpec(ax, ay, b.rail) <= 2.5 ||
        projectPointToRailSpec(bx, by, a.rail) <= 2.5
      ) {
        errors.push(
          `Initial short-circuit: identically charged nodes "${a.id}" and "${b.id}" touch at a shared junction.`
        );
      }
    }
  }

  if (posNodeCount === 0) {
    errors.push('Level requires at least one Positive (+) node to drive platform cadence.');
  }

  // Target Platforms checks.
  const platIds = new Set();
  if (!Array.isArray(config.platforms) || config.platforms.length === 0) {
    errors.push('Level config requires a non-empty platforms array.');
  } else {
    config.platforms.forEach((p, idx) => {
      if (!p || typeof p !== 'object' || !p.id) {
        errors.push(`platforms[${idx}] requires an id.`);
        return;
      }
      if (platIds.has(p.id)) {
        errors.push(`Duplicate platform id "${p.id}".`);
        return;
      }
      platIds.add(p.id);

      if (!isFiniteNumber(p.anchorX) || !isFiniteNumber(p.anchorY)) {
        errors.push(`platforms[${idx}] ("${p.id}") requires finite anchorX and anchorY.`);
      }

      const minBpm = p.minBpm ?? 50;
      const maxBpm = p.maxBpm ?? 140;
      if (!isFiniteNumber(minBpm) || !isFiniteNumber(maxBpm) || minBpm >= maxBpm) {
        errors.push(`platforms[${idx}] ("${p.id}") requires minBpm < maxBpm.`);
      } else {
        for (const targetBpm of allScheduledBpms) {
          if (targetBpm < minBpm || targetBpm > maxBpm) {
            warnings.push(
              `Platform "${p.id}" range [${minBpm}, ${maxBpm}] does not cover tempo ${targetBpm} BPM.`
            );
          }
        }
      }

      const freqIds = Array.isArray(p.freqRailIds)
        ? p.freqRailIds
        : Array.isArray(p.coupledRailIds)
          ? p.coupledRailIds
          : [];
      const phaseIds = Array.isArray(p.phaseRailIds)
        ? p.phaseRailIds
        : Array.isArray(p.coupledRailIds)
          ? p.coupledRailIds
          : [];

      if (freqIds.length === 0) {
        errors.push(`platforms[${idx}] ("${p.id}") must specify freqRailIds or coupledRailIds.`);
      }

      for (const rId of [...freqIds, ...phaseIds]) {
        if (!railMap.has(rId)) {
          errors.push(`platforms[${idx}] ("${p.id}") references unknown rail "${rId}".`);
        }
      }
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Throws an Error with detailed validation failures if config is invalid.
 * @param {Object} config
 * @returns {Object} The validated config.
 */
export function assertValidLevelConfig(config) {
  const result = validateLevelConfig(config);
  if (!result.valid) {
    throw new Error(
      `Invalid level configuration "${config?.id || 'unknown'}":\n- ${result.errors.join('\n- ')}`
    );
  }
  return config;
}

/**
 * Validates and instantiates live RailNetwork, ChargedNode[], ScaffoldPlatform[],
 * metronome settings, and plaster configuration from a declarative level config.
 * @param {Object} config
 */
export function loadLevel(config) {
  assertValidLevelConfig(config);

  const segments = [
    ...config.rails.map((r) => ({ ...r })),
    ...(Array.isArray(config.junctions)
      ? config.junctions.map((j) => ({ ...j, type: RAIL_ORIENTATION.JUNCTION }))
      : []),
  ];

  const railNetwork = new RailNetwork({
    segments,
    autoJunctions: config.autoJunctions !== false,
  });

  const nodes = config.nodes.map(
    (n, idx) =>
      new ChargedNode({
        id: n.id,
        charge: n.charge,
        railId: n.railId,
        t: n.t,
        slotNumber: typeof n.slotNumber === 'number' ? n.slotNumber : idx + 1,
        railNetwork,
      })
  );

  const platforms = config.platforms.map((p) => new ScaffoldPlatform({ ...p }));
  const roman = config.roman || toRomanNumeral(config.number);

  return {
    config,
    meta: {
      id: config.id,
      number: config.number,
      roman,
      name: config.name,
      title: config.title || `Level ${roman} · ${config.name}`,
      subtitle: config.subtitle || '',
      requiredSyncDuration: config.requiredSyncDuration ?? 3.5,
    },
    railNetwork,
    nodes,
    platforms,
    metronomeConfig: {
      bpm: config.baseBpm,
      tempoSchedule: Array.isArray(config.tempoSchedule) ? [...config.tempoSchedule] : [],
    },
    plasterConfig: {
      baseDryRate: config.plaster.baseDryRate,
      initialSaturation: config.plaster.initialSaturation ?? 0,
    },
    tutorialCues: Array.isArray(config.tutorialCues) ? [...config.tutorialCues] : [],
  };
}

/**
 * Retrieves a campaign level configuration by 0-based index, or falls back to DEFAULT_WORKSHOP_LEVEL.
 * @param {number} levelIndex
 * @returns {Object}
 */
export function getLevelConfig(levelIndex = 0) {
  if (CAMPAIGN_LEVELS.length > 0) {
    const clamped = Math.min(CAMPAIGN_LEVELS.length - 1, Math.max(0, levelIndex));
    return CAMPAIGN_LEVELS[clamped];
  }
  return DEFAULT_WORKSHOP_LEVEL;
}
