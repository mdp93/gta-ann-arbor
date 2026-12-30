import * as THREE from 'three';
import { createContactShadowMesh } from './environment.js';
import { createTiledPbrMaterial } from './pbrTextures.js';
import { createBatchedBoxInstances } from './architecture3D.js';

// ============================================================================
// DYNAMIC PARKING LOT REGISTRY & TIME-OF-DAY PARKED CAR STREAMER
// ============================================================================
// Defines clean stall grids for major Ann Arbor lots (Briarwood Mall, Costco,
// ARB Airport, Revel & Roll, The Kensington Hotel, Boardwalk Office Park,
// UM Golf Course Clubhouse, Big House / Crisler, and North Campus lots).
//
// Performance architecture:
// - All static parked cars reuse ~10 shared BufferGeometries & ~16 shared
//   materials (zero per-car material cloning, zero shadow-map casting).
// - Zero physics or AI ticks run on static parked cars.
// - Whole lots are O(1) distance-culled via their THREE.Group.
// - Smooth anti-pop time-of-day occupancy scaling: distant lots sync instantly;
//   nearby lots only adjust out-of-view/distant stalls gradually.
// - Interactive promotion: walking up & pressing [F] or bumping a parked car
//   seamlessly promotes it into a real drivable VehicleManager vehicle!

// Seeded deterministic PRNG (Mulberry32) so stall priorities & paint mixes are stable
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Realistic Ann Arbor civilian paint & body-style catalog matching vehicles.js
const PARKED_CAR_PALETTE = [
  { color: 0xf1f5f9, variant: 'crossover', label: 'PEARL WHITE CROSSOVER' },
  { color: 0x1e293b, variant: 'sedan',     label: 'OBSIDIAN SEDAN' },
  { color: 0x64748b, variant: 'crossover', label: 'GRAPHITE SUV' },
  { color: 0x94a3b8, variant: 'sedan',     label: 'SILVER METALLIC SEDAN' },
  { color: 0x1d4ed8, variant: 'hatchback', label: 'MICHIGAN BLUE HATCHBACK' },
  { color: 0x00274c, variant: 'sedan',     label: 'WOLVERINE NAVY SEDAN' },
  { color: 0x991b1b, variant: 'crossover', label: 'CRIMSON CROSSOVER' },
  { color: 0x15803d, variant: 'hatchback', label: 'FOREST GREEN HATCHBACK' },
  { color: 0x334155, variant: 'pickup',    label: 'SLATE MICHIGAN TRUCK' },
  { color: 0xd97706, variant: 'hatchback', label: 'AUTUMN AMBER HATCHBACK' },
  { color: 0x0f766e, variant: 'crossover', label: 'TEAL EV CROSSOVER' },
  { color: 0xb91c1c, variant: 'coupe',     label: 'RUBY SPORT COUPE' },
];

// Time-of-day occupancy profiles by lot type.
// Keyframes align with AtmosphereController.CYCLE_KEYFRAMES:
//   phase 0.00 = Clear Midday (12:00 PM)
//   phase 0.36 = Golden Hour / Evening (6:30 PM)
//   phase 0.68 = Twilight Neon / Late Night (10:30 PM - early morning)
export const LOT_OCCUPANCY_PROFILES = {
  retail:        { midday: 0.74, evening: 0.58, lateNight: 0.14 },
  office:        { midday: 0.76, evening: 0.26, lateNight: 0.10 },
  campus:        { midday: 0.72, evening: 0.46, lateNight: 0.18 },
  entertainment: { midday: 0.42, evening: 0.78, lateNight: 0.22 },
  recreation:    { midday: 0.70, evening: 0.52, lateNight: 0.12 },
  airport:       { midday: 0.58, evening: 0.48, lateNight: 0.34 },
  hotel:         { midday: 0.44, evening: 0.74, lateNight: 0.66 },
  residential:   { midday: 0.42, evening: 0.68, lateNight: 0.76 },
};

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

// Compute smooth occupancy ratio (0..1) from AtmosphereController dayPhase (0..1)
export function getLotOccupancy(lotType, dayPhase = 0.36) {
  const prof = LOT_OCCUPANCY_PROFILES[lotType] || LOT_OCCUPANCY_PROFILES.retail;
  const p = ((dayPhase % 1) + 1) % 1;

  // Piecewise smoothstep across the 3 cycle keyframes: 0.00 (midday), 0.36 (evening), 0.68 (lateNight), 1.00 (midday)
  if (p < 0.36) {
    const t = smoothstep01(p / 0.36);
    return prof.midday + (prof.evening - prof.midday) * t;
  }
  if (p < 0.68) {
    const t = smoothstep01((p - 0.36) / 0.32);
    return prof.evening + (prof.lateNight - prof.evening) * t;
  }
  const t = smoothstep01((p - 0.68) / 0.32);
  return prof.lateNight + (prof.midday - prof.lateNight) * t;
}

// ============================================================================
// PARKING LOT REGISTRY — Clean Stall Grids Aligned to Painted Lot Markings
// ============================================================================
// Each row generates stalls along `axis`:
//   axis: 'x' -> x steps from x0 to x1 by `spacing` at fixed `z` (cars face N/S: heading 0 or Math.PI)
//   axis: 'z' -> z steps from z0 to z1 by `spacing` at fixed `x` (cars face E/W: heading ±Math.PI/2)
// Optional `skip`: array of [min, max] intervals along the row axis to keep entrances/crosswalks/driveways clear.
export const PARKING_LOT_DEFS = [
  {
    id: 'briarwood_mall',
    name: 'Briarwood Mall',
    lotType: 'retail',
    centerX: -150,
    centerZ: 710,
    radius: 112,
    rows: [
      // North painted stall row (z = 666.9), clear of NW/NE drift checkpoints & North Atrium crosswalk (-162..-138)
      { axis: 'x', z: 666.9, x0: -224, x1: -166, spacing: 4.1, heading: 0 },
      { axis: 'x', z: 666.9, x0: -134, x1: -76,  spacing: 4.1, heading: 0 },
      // South painted stall row (z = 753.1), clear of SW/SE drift checkpoints & South Atrium crosswalk
      { axis: 'x', z: 753.1, x0: -224, x1: -166, spacing: 4.1, heading: Math.PI },
      { axis: 'x', z: 753.1, x0: -134, x1: -76,  spacing: 4.1, heading: Math.PI },
      // West flanking bay (x = -240.7), clear of West Ring Road entrance (z = 702..718) & corner checkpoints
      { axis: 'z', x: -240.7, z0: 684, z1: 700, spacing: 4.35, heading: Math.PI / 2 },
      { axis: 'z', x: -240.7, z0: 720, z1: 736, spacing: 4.35, heading: Math.PI / 2 },
      // East flanking bay (x = -59.3), clear of East Ring Road entrance (z = 702..718) & corner checkpoints
      { axis: 'z', x: -59.3, z0: 684, z1: 700, spacing: 4.35, heading: -Math.PI / 2 },
      { axis: 'z', x: -59.3, z0: 720, z1: 736, spacing: 4.35, heading: -Math.PI / 2 },
    ],
  },
  {
    id: 'costco_wholesale',
    name: 'Costco Wholesale',
    lotType: 'retail',
    centerX: 194,
    centerZ: 1014,
    radius: 64,
    rows: [
      // 5 west customer rows aligned to the painted double-striped stalls (pitch 7.45m, clear of gas station, fire lane, cart corrals & mission beacon at 184,980)
      { axis: 'x', z: 982.1,  x0: 204.5, x1: 227.0, spacing: 7.45, heading: 0 },
      { axis: 'x', z: 998.3,  x0: 154.6, x1: 229.5, spacing: 7.45, heading: 0, skip: [[180, 193], [210, 222]] },
      { axis: 'x', z: 1015.6, x0: 154.6, x1: 229.5, spacing: 7.45, heading: Math.PI, skip: [[206, 218]] },
      { axis: 'x', z: 1032.8, x0: 154.6, x1: 229.5, spacing: 7.45, heading: 0, skip: [[180, 193], [197, 207]] },
      { axis: 'x', z: 1047.1, x0: 154.6, x1: 222.0, spacing: 7.45, heading: Math.PI, skip: [[193, 203]] },
    ],
  },
  {
    id: 'arb_airport',
    name: 'ARB Municipal Airport',
    lotType: 'airport',
    centerX: -86,
    centerZ: 998,
    radius: 56,
    rows: [
      // ARB Terminal Short-Term / Long-Term Lot north of Airport Dr (paved pad at x=-86, z=994, 78x34)
      { axis: 'x', z: 984.0, x0: -119, x1: -53, spacing: 4.4, heading: 0, skip: [[-92, -80]] },
      { axis: 'x', z: 1004.0, x0: -119, x1: -53, spacing: 4.4, heading: Math.PI, skip: [[-92, -80]] },
    ],
  },
  {
    id: 'revel_and_roll',
    name: 'Revel & Roll (Colonial Lanes)',
    lotType: 'entertainment',
    centerX: 60,
    centerZ: 675,
    radius: 40,
    rows: [
      // South painted stalls facing Revel & Roll (x = 30.1..88.9 at z = 675)
      { axis: 'x', z: 675.0, x0: 30.1, x1: 89.0, spacing: 4.2, heading: Math.PI },
    ],
  },
  {
    id: 'kensington_hotel',
    name: 'The Kensington Hotel',
    lotType: 'hotel',
    centerX: 96,
    centerZ: 706,
    radius: 24,
    rows: [
      // East flanking painted stalls (x = 96, z = 698.1..714.9)
      { axis: 'z', x: 96.0, z0: 698.1, z1: 715.0, spacing: 4.2, heading: -Math.PI / 2 },
    ],
  },
  {
    id: 'boardwalk_office',
    name: 'Boardwalk Office Park',
    lotType: 'office',
    centerX: 180,
    centerZ: 678,
    radius: 54,
    rows: [
      // Boardwalk Tech Plaza north painted bays (z = 644, clear of center entry drive at x=180)
      { axis: 'x', z: 644.0, x0: 150.2, x1: 172.5, spacing: 4.4, heading: 0 },
      { axis: 'x', z: 644.0, x0: 187.5, x1: 209.8, spacing: 4.4, heading: 0 },
      // Boardwalk Tech Plaza south painted bays (z = 712, clear of center exit drive at x=180)
      { axis: 'x', z: 712.0, x0: 150.2, x1: 172.5, spacing: 4.4, heading: Math.PI },
      { axis: 'x', z: 712.0, x0: 187.5, x1: 209.8, spacing: 4.4, heading: Math.PI },
    ],
  },
  {
    id: 'um_golf_clubhouse',
    name: 'UM Golf Course Clubhouse',
    lotType: 'recreation',
    centerX: -260,
    centerZ: 502,
    radius: 30,
    rows: [
      // Painted north & south rows in Clubhouse lot (z = 488 and z = 516)
      { axis: 'x', z: 488.0, x0: -275.75, x1: -244.0, spacing: 4.5, heading: Math.PI },
      { axis: 'x', z: 516.0, x0: -275.75, x1: -244.0, spacing: 4.5, heading: 0 },
    ],
  },
  {
    id: 'big_house_crisler',
    name: 'Big House / Crisler Event Lots',
    lotType: 'campus',
    centerX: -42,
    centerZ: 328,
    radius: 78,
    rows: [
      // Crisler North Tailgate Lot (paved pad at x=-42, z=274, 54x32)
      { axis: 'x', z: 263.5, x0: -62, x1: -22, spacing: 4.4, heading: 0 },
      { axis: 'x', z: 284.5, x0: -62, x1: -22, spacing: 4.4, heading: Math.PI },
      // Crisler South Event Lot (paved pad at x=-42, z=378, 54x32)
      { axis: 'x', z: 367.5, x0: -62, x1: -22, spacing: 4.4, heading: 0 },
      { axis: 'x', z: 388.5, x0: -62, x1: -22, spacing: 4.4, heading: Math.PI },
    ],
  },
  {
    id: 'north_campus_eecs',
    name: 'Huron High Student & Faculty Lot',
    lotType: 'campus',
    centerX: 201,
    centerZ: -402.5,
    radius: 36,
    rows: [
      // Paved student/faculty lot south of Huron High bus drop-off loop (-411.2), north of Bonisteel Blvd (-380)
      { axis: 'x', z: -402.5, x0: 185.6, x1: 216.6, spacing: 4.4, heading: 0 },
    ],
  },
  {
    id: 'north_campus_bursley',
    name: 'Bursley Hall Residence Lot',
    lotType: 'campus',
    centerX: -158,
    centerZ: -509.5,
    radius: 36,
    rows: [
      // Paved dorm lot between Duffield St (-485) and Bursley Hall (-542)
      { axis: 'x', z: -509.5, x0: -180.0, x1: -136.0, spacing: 4.4, heading: 0 },
    ],
  },
  {
    id: 'north_campus_ncrc',
    name: 'FXB & Ford Robotics Lot NC-26',
    lotType: 'office',
    centerX: 234,
    centerZ: -508.0,
    radius: 46,
    rows: [
      // Paved engineering lot south of FXB (201,-536) & Ford Robotics (266,-536), north of Hayward St (-485)
      { axis: 'x', z: -508.0, x0: 196.0, x1: 275.2, spacing: 4.4, heading: 0 },
    ],
  },
  {
    id: 'huron_towers_residential',
    name: 'Huron Towers Resident Lot',
    lotType: 'residential',
    centerX: 78,
    centerZ: -366.5,
    radius: 34,
    rows: [
      // Resident parking strip north of Huron Towers (-351), clear of persistent wolverine_gt at (78, -373)
      { axis: 'x', z: -366.0, x0: 54, x1: 71, spacing: 4.3, heading: 0 },
      { axis: 'x', z: -366.0, x0: 85, x1: 102, spacing: 4.3, heading: 0 },
    ],
  },
  {
    id: 'plymouth_kroger',
    name: 'Kroger Traver Village (2641 Plymouth)',
    lotType: 'retail',
    centerX: 186,
    centerZ: -756,
    radius: 62,
    rows: [
      { axis: 'x', z: -772.0, x0: 146.6, x1: 177.4, spacing: 4.4, heading: 0 },
      { axis: 'x', z: -772.0, x0: 194.6, x1: 225.4, spacing: 4.4, heading: 0 },
      { axis: 'x', z: -756.0, x0: 146.6, x1: 177.4, spacing: 4.4, heading: Math.PI },
      { axis: 'x', z: -756.0, x0: 194.6, x1: 225.4, spacing: 4.4, heading: Math.PI },
      { axis: 'x', z: -740.0, x0: 146.6, x1: 177.4, spacing: 4.4, heading: 0 },
      { axis: 'x', z: -740.0, x0: 194.6, x1: 225.4, spacing: 4.4, heading: 0 },
    ],
  },
  {
    id: 'plymouth_lucky_nothai',
    name: 'Courtyard Shops — Lucky Kitchen & No Thai!',
    lotType: 'entertainment',
    centerX: -157.5,
    centerZ: -738,
    radius: 36,
    rows: [
      { axis: 'x', z: -738.0, x0: -178.85, x1: -135.85, spacing: 4.3, heading: 0 },
    ],
  },
  {
    id: 'plymouth_plum_market',
    name: 'Plum Market (3601 Plymouth Rd)',
    lotType: 'retail',
    centerX: 608,
    centerZ: -739,
    radius: 38,
    rows: [
      { axis: 'x', z: -739.0, x0: 586.0, x1: 630.0, spacing: 4.4, heading: 0 },
    ],
  },
  {
    id: 'plymouth_hotels_north',
    name: 'Plymouth & Green Hotel Cluster Lots',
    lotType: 'hotel',
    centerX: 585,
    centerZ: -748,
    radius: 112,
    rows: [
      { axis: 'x', z: -686.0, x0: 602.0, x1: 658.0, spacing: 4.4, heading: Math.PI },
      { axis: 'x', z: -799.0, x0: 612.0, x1: 651.6, spacing: 4.4, heading: 0 },
      { axis: 'x', z: -793.0, x0: 466.2, x1: 523.4, spacing: 4.4, heading: 0 },
    ],
  },
  {
    id: 'umtri_research',
    name: 'NCRC & UMTRI Shared Research Lot',
    lotType: 'office',
    centerX: 338,
    centerZ: -647,
    radius: 52,
    rows: [
      { axis: 'x', z: -647.0, x0: 296.0, x1: 379.6, spacing: 4.4, heading: 0 },
    ],
  },
  {
    id: 'north_campus_ncrb',
    name: 'NCRB Student Recreation Lot',
    lotType: 'recreation',
    centerX: -157.5,
    centerZ: -615.0,
    radius: 38,
    rows: [
      { axis: 'x', z: -621.0, x0: -181.7, x1: -133.3, spacing: 4.4, heading: Math.PI, skip: [[-162.0, -150.5]] },
      { axis: 'x', z: -609.0, x0: -181.7, x1: -133.3, spacing: 4.4, heading: 0,       skip: [[-162.0, -150.5]] },
    ],
  },
  {
    id: 'broadway_info_entropy',
    name: 'Information Entropy (1115 Broadway)',
    lotType: 'retail',
    centerX: -272.0,
    centerZ: -656.0,
    radius: 42,
    rows: [
      { axis: 'x', z: -647.5, x0: -301.4, x1: -244.2, spacing: 4.4, heading: Math.PI },
      { axis: 'z', x: -302.5, z0: -681.8, z1: -659.8, spacing: 4.4, heading: Math.PI / 2 },
    ],
  },
  {
    id: 'beekman_broadway_residential',
    name: 'Beekman on Broadway Resident Lot',
    lotType: 'residential',
    centerX: -297.0,
    centerZ: -568.0,
    radius: 48,
    rows: [
      { axis: 'z', x: -308.2, z0: -601.8, z1: -534.3, spacing: 4.5, heading: Math.PI / 2,  skip: [[-574.5, -561.5]] },
      { axis: 'z', x: -285.8, z0: -601.8, z1: -534.3, spacing: 4.5, heading: -Math.PI / 2, skip: [[-574.5, -561.5]] },
    ],
  },
  {
    id: 'kellogg_eye_patient',
    name: 'Kellogg Eye Center Visitor Lot',
    lotType: 'office',
    centerX: -269.0,
    centerZ: -413.0,
    radius: 48,
    rows: [
      { axis: 'x', z: -421.5, x0: -302.8, x1: -236.8, spacing: 4.4, heading: Math.PI, skip: [[-275.0, -263.0], [-249.0, -238.0]] },
      { axis: 'x', z: -404.5, x0: -302.8, x1: -236.8, spacing: 4.4, heading: 0,       skip: [[-275.0, -263.0]] },
    ],
  },
];

// ============================================================================
// SHARED LIGHTWEIGHT STATIC PARKED CAR GEOMETRY & MATERIAL CACHE
// ============================================================================
let _sharedCarAssets = null;

function getSharedCarAssets() {
  if (_sharedCarAssets) return _sharedCarAssets;

  const paintMats = new Map();
  for (const entry of PARKED_CAR_PALETTE) {
    if (!paintMats.has(entry.color)) {
      const mat = THREE.MeshPhysicalMaterial
        ? new THREE.MeshPhysicalMaterial({
            color: entry.color,
            roughness: 0.28,
            metalness: 0.42,
            clearcoat: 0.72,
            clearcoatRoughness: 0.16,
          })
        : new THREE.MeshStandardMaterial({
            color: entry.color,
            roughness: 0.3,
            metalness: 0.42,
          });
      paintMats.set(entry.color, mat);
    }
  }

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.14,
    metalness: 0.75,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.25,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.06,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.8,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.15,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x7f1d1d,
    roughness: 0.3,
    metalness: 0.15,
  });

  // Shared unit geometries (scaled per variant — 0 per-car geometry allocations!)
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.255, 8);
  rimGeo.rotateZ(Math.PI / 2);

  _sharedCarAssets = {
    paintMats,
    glassMat,
    trimMat,
    tireMat,
    rimMat,
    headMat,
    tailMat,
    unitBox,
    wheelGeo,
    rimGeo,
  };
  return _sharedCarAssets;
}

// Build a crisp, lightweight parked car mesh using 100% shared geometries & materials
function buildLightweightParkedCarMesh(paintEntry) {
  const assets = getSharedCarAssets();
  const paintMat = assets.paintMats.get(paintEntry.color) || assets.trimMat;
  const variant = paintEntry.variant || 'sedan';

  const group = new THREE.Group();

  // Proportions tailored to each civilian body style
  const isSuv = variant === 'crossover';
  const isPickup = variant === 'pickup';
  const isHatch = variant === 'hatchback';
  const isCoupe = variant === 'coupe';

  const bodyW = isPickup ? 2.18 : isSuv ? 2.12 : 2.04;
  const bodyL = isPickup ? 4.92 : isHatch ? 4.24 : isCoupe ? 4.58 : 4.56;
  const lowerH = isPickup ? 0.68 : isSuv ? 0.64 : 0.56;
  const lowerY = isPickup ? 0.72 : isSuv ? 0.68 : 0.60;

  // Lower chassis body
  const lower = new THREE.Mesh(assets.unitBox, paintMat);
  lower.scale.set(bodyW, lowerH, bodyL);
  lower.position.set(0, lowerY, 0);
  lower.castShadow = false;
  lower.receiveShadow = true;
  group.add(lower);

  // Dark rocker / bumper skirt
  const skirt = new THREE.Mesh(assets.unitBox, assets.trimMat);
  skirt.scale.set(bodyW + 0.04, 0.22, bodyL + 0.06);
  skirt.position.set(0, 0.34, 0);
  group.add(skirt);

  // Upper greenhouse / cabin
  const cabW = bodyW * 0.84;
  const cabH = isSuv ? 0.62 : isPickup ? 0.58 : isCoupe ? 0.44 : 0.50;
  const cabL = isPickup ? 1.85 : isSuv ? 2.68 : isHatch ? 2.38 : isCoupe ? 1.98 : 2.24;
  const cabZ = isPickup ? 0.38 : isSuv ? -0.22 : isHatch ? -0.32 : -0.18;
  const cabY = lowerY + lowerH * 0.5 + cabH * 0.46;

  const cabin = new THREE.Mesh(assets.unitBox, glassMatOrPaint(assets.glassMat));
  cabin.scale.set(cabW, cabH, cabL);
  cabin.position.set(0, cabY, cabZ);
  group.add(cabin);

  // Roof cap in body paint
  const roof = new THREE.Mesh(assets.unitBox, paintMat);
  roof.scale.set(cabW * 0.94, 0.09, cabL * 0.88);
  roof.position.set(0, cabY + cabH * 0.5 + 0.03, cabZ);
  group.add(roof);

  // Pickup truck dark bed liner
  if (isPickup) {
    const bed = new THREE.Mesh(assets.unitBox, assets.trimMat);
    bed.scale.set(bodyW * 0.86, 0.14, 1.75);
    bed.position.set(0, lowerY + lowerH * 0.44, -1.42);
    group.add(bed);
  }

  // Headlight & taillight lenses (unlit on parked unoccupied cars)
  const hl = new THREE.Mesh(assets.unitBox, assets.headMat);
  hl.scale.set(bodyW * 0.82, 0.14, 0.06);
  hl.position.set(0, lowerY + 0.06, bodyL * 0.5 + 0.01);
  group.add(hl);

  const tl = new THREE.Mesh(assets.unitBox, assets.tailMat);
  tl.scale.set(bodyW * 0.84, 0.15, 0.06);
  tl.position.set(0, lowerY + 0.08, -bodyL * 0.5 - 0.01);
  group.add(tl);

  // 4 shared wheels + rims
  const wx = bodyW * 0.48;
  const wz = bodyL * 0.31;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tire = new THREE.Mesh(assets.wheelGeo, assets.tireMat);
      tire.position.set(sx * wx, 0.38, sz * wz);
      const rim = new THREE.Mesh(assets.rimGeo, assets.rimMat);
      rim.position.set(sx * wx, 0.38, sz * wz);
      group.add(tire, rim);
    }
  }

  // Grounding contact shadow (shared unit plane + radial vehicle AO texture)
  const shadow = createContactShadowMesh({
    width: bodyW * 1.24,
    length: bodyL * 1.12,
    baseOpacity: 0.62,
    shape: 'vehicle',
    yOffset: 0.052,
  });
  group.add(shadow);

  return { group, shadow, width: bodyW, length: bodyL };
}

function glassMatOrPaint(mat) {
  return mat;
}

// ============================================================================
// PARKING LOT MANAGER
// ============================================================================
export class ParkingLotManager {
  constructor(scene, world, opts = {}) {
    this.scene = scene;
    this.world = world;
    this.lots = [];
    this.allStalls = [];
    this.cullScale = 1.0;
    this.promotedCount = 0;

    this._syncTimer = 0;
    this._dripTimer = 0;
    this._lastDayPhase = 0.36;

    const avoidPoints = opts.avoidPoints || [];
    const existingVehicles = opts.existingVehicles || [];

    this._buildAllLots(avoidPoints, existingVehicles);
    this.syncImmediate(opts.initialDayPhase ?? 0.36);
  }

  _isStallClear(x, z, halfW, halfL, heading, avoidPoints, existingVehicles) {
    const colliders = this.world?.colliders || [];
    const ramps = this.world?.ramps || [];
    const props = this.world?.props || [];

    // Axis-aligned footprint radius for conservative clearance test
    const cosH = Math.abs(Math.cos(heading));
    const sinH = Math.abs(Math.sin(heading));
    const extX = cosH * halfW + sinH * halfL;
    const extZ = sinH * halfW + cosH * halfL;

    // 1. Check against all building/structure colliders (+1.8m safety margin)
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (
        x + extX + 1.8 > c.minX &&
        x - extX - 1.8 < c.maxX &&
        z + extZ + 1.8 > c.minZ &&
        z - extZ - 1.8 < c.maxZ
      ) {
        return false;
      }
    }

    // 2. Check against stunt ramps (+14m clear run-up/landing)
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      if (Math.hypot(x - r.x, z - r.z) < 14.0) return false;
    }

    // 3. Check against light poles / destructible props (+2.8m clear)
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      if (Math.hypot(x - p.x, z - p.z) < 2.8) return false;
    }

    // 3B. Check against solid tree trunks & heavy prop circle colliders (+2.1m clear)
    if (this.world?.forEachNearbyCircleCollider) {
      let hitCircle = false;
      this.world.forEachNearbyCircleCollider(x, z, 3.2, (c) => {
        if (Math.hypot(x - c.x, z - c.z) < c.r + 2.1) {
          hitCircle = true;
          return true;
        }
      });
      if (hitCircle) return false;
    }

    // 4. Check against pre-existing persistent parked vehicles (+4.2m clear)
    for (let i = 0; i < existingVehicles.length; i++) {
      const v = existingVehicles[i];
      if (!v.isParked) continue;
      if (Math.hypot(x - v.x, z - v.z) < 4.2) return false;
    }

    // 5. Check against mission beacons, venues, drift checkpoints, cart corrals
    for (let i = 0; i < avoidPoints.length; i++) {
      const ap = avoidPoints[i];
      const minR = ap.r ?? 6.5;
      if (Math.hypot(x - ap.x, z - ap.z) < minR) return false;
    }

    return true;
  }

  _buildAllLots(avoidPoints, existingVehicles) {
    const rng = mulberry32(18172026);

    for (const def of PARKING_LOT_DEFS) {
      const lotGroup = new THREE.Group();
      lotGroup.name = `parking_lot_${def.id}`;
      this.scene.add(lotGroup);

      const stalls = [];
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;

      for (const row of def.rows) {
        const isX = row.axis === 'x';
        const start = isX ? row.x0 : row.z0;
        const end = isX ? row.x1 : row.z1;
        const step = Math.max(3.6, row.spacing || 4.2);
        const skips = row.skip || [];

        for (let coord = start; coord <= end + 0.05; coord += step) {
          let skipped = false;
          for (let s = 0; s < skips.length; s++) {
            if (coord >= skips[s][0] && coord <= skips[s][1]) {
              skipped = true;
              break;
            }
          }
          if (skipped) continue;

          // Subtle natural parking jitter (±0.14m lateral, ±0.05 rad angle, occasional nose-in/back-in)
          const jitterLat = (rng() - 0.5) * 0.24;
          const jitterLon = (rng() - 0.5) * 0.28;
          const x = isX ? coord + jitterLat : row.x + jitterLon;
          const z = isX ? row.z + jitterLon : coord + jitterLat;
          const flipped = rng() < 0.22 ? Math.PI : 0;
          const heading = row.heading + flipped + (rng() - 0.5) * 0.07;

          const paintEntry = PARKED_CAR_PALETTE[Math.floor(rng() * PARKED_CAR_PALETTE.length)];
          if (!this._isStallClear(x, z, 1.15, 2.45, heading, avoidPoints, existingVehicles)) {
            continue;
          }

          const built = buildLightweightParkedCarMesh(paintEntry);
          built.group.position.set(x, 0.06, z);
          built.group.rotation.y = heading;
          built.group.visible = false;
          lotGroup.add(built.group);

          // Priority in [0, 1): determines at what occupancy threshold this stall fills
          const priority = rng();

          const stall = {
            id: `${def.id}_${stalls.length}`,
            lotId: def.id,
            lotType: def.lotType,
            x,
            z,
            heading,
            width: built.width,
            length: built.length,
            paintEntry,
            typeId: paintEntry.variant === 'coupe' && rng() < 0.25 ? 'wolverine_gt' : 'student_car',
            priority,
            mesh: built.group,
            shadow: built.shadow,
            occupied: false,
            vacatedUntil: 0,
          };

          stalls.push(stall);
          this.allStalls.push(stall);

          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        }
      }

      if (stalls.length === 0) {
        this.scene.remove(lotGroup);
        continue;
      }

      this.lots.push({
        id: def.id,
        name: def.name,
        lotType: def.lotType,
        centerX: def.centerX,
        centerZ: def.centerZ,
        radius: def.radius,
        minX: minX - 6,
        maxX: maxX + 6,
        minZ: minZ - 6,
        maxZ: maxZ + 6,
        group: lotGroup,
        stalls,
        targetOccupancy: 0.5,
      });
    }
  }

  // Immediate occupancy sync (used on game start & manual [T] time preset skip)
  syncImmediate(dayPhase = 0.36) {
    this._lastDayPhase = dayPhase;
    for (let i = 0; i < this.lots.length; i++) {
      const lot = this.lots[i];
      const occ = getLotOccupancy(lot.lotType, dayPhase);
      lot.targetOccupancy = occ;
      for (let j = 0; j < lot.stalls.length; j++) {
        const s = lot.stalls[j];
        if (s.vacatedUntil > 0) {
          s.occupied = false;
          s.mesh.visible = false;
          continue;
        }
        const want = s.priority < occ;
        s.occupied = want;
        s.mesh.visible = want;
      }
    }
  }

  // Per-frame update: O(1) lot-level distance culling + smooth anti-pop occupancy updates
  update(dt, px, pz, dayPhase, inAircraft = false, cullScale = 1.0) {
    this.cullScale = cullScale;
    this._lastDayPhase = dayPhase;
    this._syncTimer += dt;
    this._dripTimer += dt;

    const lotCullDist = (inAircraft ? 375 : 225) * cullScale;
    const shadowCullDistSq = (125 * cullScale) * (125 * cullScale);
    const shouldCheckOccupancy = this._syncTimer >= 0.45;
    if (shouldCheckOccupancy) this._syncTimer = 0;

    const allowNearDrip = this._dripTimer >= 0.65;
    if (allowNearDrip) this._dripTimer = 0;

    for (let i = 0; i < this.lots.length; i++) {
      const lot = this.lots[i];
      const dLot = Math.hypot(lot.centerX - px, lot.centerZ - pz);
      const visThreshold = lotCullDist + lot.radius;
      const visible = dLot <= visThreshold;
      lot.group.visible = visible;

      // Update vacated stall cooldowns once player leaves the lot
      if (dLot > lot.radius + 110) {
        for (let j = 0; j < lot.stalls.length; j++) {
          if (lot.stalls[j].vacatedUntil > 0) {
            lot.stalls[j].vacatedUntil = 0;
          }
        }
      }

      // Smooth time-of-day occupancy scaling (never pops in right in front of the player!)
      if (shouldCheckOccupancy) {
        const targetOcc = getLotOccupancy(lot.lotType, dayPhase);
        lot.targetOccupancy = targetOcc;

        if (dLot > lot.radius + 115) {
          // Player is far away / lot is out of view -> sync instantaneously
          for (let j = 0; j < lot.stalls.length; j++) {
            const s = lot.stalls[j];
            const want = s.vacatedUntil <= 0 && s.priority < targetOcc;
            if (s.occupied !== want) {
              s.occupied = want;
              s.mesh.visible = want;
            }
          }
        } else if (allowNearDrip) {
          // Player is near/inside the lot -> only adjust at most 1 stall that is >72m away from player
          for (let j = 0; j < lot.stalls.length; j++) {
            const s = lot.stalls[j];
            if (s.vacatedUntil > 0) continue;
            const want = s.priority < targetOcc;
            if (s.occupied !== want) {
              const dStallSq = (s.x - px) * (s.x - px) + (s.z - pz) * (s.z - pz);
              if (dStallSq > 72 * 72) {
                s.occupied = want;
                s.mesh.visible = want;
                break;
              }
            }
          }
        }
      }

      // Cull contact shadows on distant visible stalls
      if (visible) {
        for (let j = 0; j < lot.stalls.length; j++) {
          const s = lot.stalls[j];
          if (!s.occupied || !s.shadow) continue;
          const dx = s.x - px;
          const dz = s.z - pz;
          s.shadow.visible = (dx * dx + dz * dz) < shadowCullDistSq;
        }
      }
    }
  }

  // Find nearest occupied static parked stall within maxDist (for [F] entry prompt & carjacking)
  findNearestStall(px, pz, maxDist = 6.5) {
    let best = null;
    let bestD = maxDist;

    for (let i = 0; i < this.lots.length; i++) {
      const lot = this.lots[i];
      if (px < lot.minX - maxDist || px > lot.maxX + maxDist || pz < lot.minZ - maxDist || pz > lot.maxZ + maxDist) {
        continue;
      }
      for (let j = 0; j < lot.stalls.length; j++) {
        const s = lot.stalls[j];
        if (!s.occupied) continue;
        const d = Math.hypot(s.x - px, s.z - pz) - Math.max(s.width, s.length) * 0.35;
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
    }
    return best;
  }

  // Seamlessly convert a static parked stall into a real drivable VehicleManager vehicle
  promoteStallToVehicle(stall, vehicleMgr) {
    if (!stall || !stall.occupied || !vehicleMgr) return null;

    stall.occupied = false;
    stall.mesh.visible = false;
    stall.vacatedUntil = 1; // Stays vacated until player leaves lot radius
    this.promotedCount += 1;

    const v = vehicleMgr.spawnVehicle(stall.typeId, stall.x, stall.z, stall.heading, {
      isParked: true,
      color: stall.paintEntry.color,
      variant: stall.paintEntry.variant,
      label: stall.paintEntry.label,
      isParkingLotCar: true,
    });
    return v;
  }

  // Check if any nearby moving vehicle bumps a static parked car -> promote it into a real physics vehicle!
  checkVehicleBumps(vehicles, vehicleMgr) {
    if (!vehicles || !vehicles.length || !vehicleMgr) return;

    for (let vi = 0; vi < vehicles.length; vi++) {
      const v = vehicles[vi];
      if (v.destroyed) continue;
      if (!v.isPlayerControlled && Math.abs(v.speed) < 1.2) continue;

      const vx = v.x;
      const vz = v.z;
      const vRad = Math.max(v.spec.width, v.spec.length) * 0.52;

      for (let li = 0; li < this.lots.length; li++) {
        const lot = this.lots[li];
        if (vx < lot.minX - vRad || vx > lot.maxX + vRad || vz < lot.minZ - vRad || vz > lot.maxZ + vRad) {
          continue;
        }
        for (let si = 0; si < lot.stalls.length; si++) {
          const s = lot.stalls[si];
          if (!s.occupied) continue;
          const dx = vx - s.x;
          const dz = vz - s.z;
          const sRad = Math.max(s.width, s.length) * 0.48;
          const sumR = vRad + sRad;
          if (dx * dx + dz * dz < sumR * sumR) {
            this.promoteStallToVehicle(s, vehicleMgr);
          }
        }
      }
    }
  }

  // Lightweight OBB push-out for on-foot player against static parked cars
  resolvePlayerCollision(playerState) {
    if (!playerState || playerState.inVehicle || playerState.inAircraft || playerState.isParachuting) return;
    const px = playerState.x;
    const pz = playerState.z;
    const pRad = 0.55;

    for (let li = 0; li < this.lots.length; li++) {
      const lot = this.lots[li];
      if (px < lot.minX - 3 || px > lot.maxX + 3 || pz < lot.minZ - 3 || pz > lot.maxZ + 3) {
        continue;
      }
      for (let si = 0; si < lot.stalls.length; si++) {
        const s = lot.stalls[si];
        if (!s.occupied) continue;
        const dx = px - s.x;
        const dz = pz - s.z;
        if (dx * dx + dz * dz > 12.25) continue; // 3.5m broadphase

        const fx = Math.sin(s.heading);
        const fz = Math.cos(s.heading);
        const rx = -fz;
        const rz = fx;
        const localZ = dx * fx + dz * fz;
        const localX = dx * rx + dz * rz;
        const halfW = s.width * 0.5 + pRad;
        const halfL = s.length * 0.5 + pRad;

        if (Math.abs(localX) < halfW && Math.abs(localZ) < halfL) {
          const penX = halfW - Math.abs(localX);
          const penZ = halfL - Math.abs(localZ);
          if (penX < penZ) {
            const sign = localX >= 0 ? 1 : -1;
            playerState.x += rx * sign * penX;
            playerState.z += rz * sign * penX;
          } else {
            const sign = localZ >= 0 ? 1 : -1;
            playerState.x += fx * sign * penZ;
            playerState.z += fz * sign * penZ;
          }
        }
      }
    }
  }

  getStats() {
    let occupiedStalls = 0;
    let visibleLots = 0;
    const byLot = {};
    for (const lot of this.lots) {
      let occ = 0;
      for (const s of lot.stalls) {
        if (s.occupied) occ++;
      }
      occupiedStalls += occ;
      if (lot.group.visible) visibleLots++;
      byLot[lot.id] = {
        total: lot.stalls.length,
        occupied: occ,
        targetOccupancy: lot.targetOccupancy,
      };
    }
    return {
      totalLots: this.lots.length,
      totalStalls: this.allStalls.length,
      occupiedStalls,
      visibleLots,
      promotedCount: this.promotedCount,
      byLot,
    };
  }
}

// ============================================================================
// PAVED LOT PADS & BATCHED STALL STRIPING FOR AIRPORT, CRISLER & NORTH CAMPUS
// ============================================================================
// Briarwood Mall, Costco, East Eisenhower / Revel & Roll / Boardwalk, and UM Golf
// Clubhouse already have dedicated paved lots & stripes in southSide3D.js.
// This helper adds lightweight PBR asphalt pads + 1 batched InstancedMesh of white
// stall stripes for ARB Airport Terminal, Crisler North/South, and North Campus lots.
export function buildAdditionalParkingLotPads3D(worldGroup) {
  const group = new THREE.Group();
  const lotMat = createTiledPbrMaterial('asphalt', {
    width: 64,
    depth: 32,
    tileMeters: 12,
    roughness: 0.84,
    metalness: 0.08,
    normalScale: 0.62,
  });

  const pads = [
    // ARB Municipal Airport Terminal Parking Lot + driveway apron to Airport Dr (z = 1025)
    { x: -86, z: 994,   w: 78, d: 34 },
    { x: -86, z: 1014,  w: 14, d: 10 },
    // Crisler North Tailgate Lot & Crisler South Event Lot
    { x: -42, z: 274,   w: 54, d: 32 },
    { x: -42, z: 378,   w: 54, d: 32 },
    // North Campus Commuter & Dorm Lots (Bursley Hall, FXB/Ford Robotics NC-26, Huron Towers; Huron High lot paved in northCampus3D.js)
    { x: -158, z: -509.5, w: 52, d: 14 },
    { x: 234,  z: -508.0, w: 86, d: 13 },
    { x: 78,   z: -366.0, w: 56, d: 10 },
  ];

  for (const pad of pads) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pad.w, pad.d), lotMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pad.x, 0.06, pad.z);
    m.receiveShadow = true;
    group.add(m);
  }

  // Batched white stall dividing stripes (1 InstancedMesh draw call)
  const stripeLotIds = new Set([
    'arb_airport',
    'big_house_crisler',
    'north_campus_eecs',
    'north_campus_bursley',
    'north_campus_ncrc',
    'huron_towers_residential',
  ]);
  const stripeBoxes = [];
  for (const def of PARKING_LOT_DEFS) {
    if (!stripeLotIds.has(def.id)) continue;
    for (const row of def.rows) {
      if (row.axis !== 'x') continue;
      const step = row.spacing || 4.4;
      const skips = row.skip || [];
      for (let x = row.x0 - step * 0.5; x <= row.x1 + step * 0.55; x += step) {
        let skipped = false;
        for (let s = 0; s < skips.length; s++) {
          if (x > skips[s][0] + 0.4 && x < skips[s][1] - 0.4) {
            skipped = true;
            break;
          }
        }
        if (skipped) continue;
        stripeBoxes.push({ x, y: 0.102, z: row.z, w: 0.16, h: 0.014, d: 5.0 });
      }
    }
  }
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const stripeInst = createBatchedBoxInstances(stripeBoxes, stripeMat, {
    castShadow: false,
    receiveShadow: false,
  });
  if (stripeInst) group.add(stripeInst);

  worldGroup.add(group);
  return group;
}
