import * as THREE from 'three';
import {
  NODES,
  ROADS,
  ADJACENCY,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  SIDEWALK_HEIGHT,
  getSurfaceElevation,
  getOffroadSurfaceAt,
  isInHuronRiver,
  findNearestNode,
} from './worldData.js';
import { makeLabelTexture } from './worldBuilder.js';
import { getIntersectionControl, advanceTrafficSignals } from './streetscape.js';
import { createContactShadowMesh, updateContactShadow } from './environment.js';
import { buildRealisticCharacter, applyMotorcycleRiderPose } from './characterModel.js';

const SCOOTER_RIDER_PRESETS = [
  { archetype: 'um_student', shirtColor: 0x00274c, sleeveColor: 0x00274c, trimColor: 0xffcb05, pantsColor: 0x1e293b, shoeColor: 0x111827, hairStyle: 'winged_helmet', hasBackpack: true, backpackColor: 0x0f172a },
  { archetype: 'townie', shirtColor: 0x1e293b, sleeveColor: 0x0f172a, trimColor: 0xff5a1f, pantsColor: 0x334155, shoeColor: 0x111827, hairStyle: 'cap', hasSunglasses: true, hasBackpack: false },
  { archetype: 'um_student', shirtColor: 0xffcb05, sleeveColor: 0x00274c, trimColor: 0x00274c, pantsColor: 0x0f172a, shoeColor: 0xf8fafc, hairStyle: 'beanie', hasSunglasses: true, hasBackpack: true, backpackColor: 0x00274c },
  { archetype: 'jogger', shirtColor: 0xea580c, sleeveColor: 0x1e293b, trimColor: 0xf8fafc, pantsColor: 0x0f172a, shoeColor: 0x111827, hairStyle: 'short', hasVisor: true, hasBackpack: false },
  { archetype: 'varsity', shirtColor: 0x00274c, sleeveColor: 0xfef08a, trimColor: 0xffcb05, pantsColor: 0x111827, shoeColor: 0xf8fafc, hairStyle: 'winged_helmet', hasBackpack: false },
  { archetype: 'hacker', shirtColor: 0x334155, sleeveColor: 0x1e293b, trimColor: 0x38bdf8, pantsColor: 0x0f172a, shoeColor: 0x111827, hairStyle: 'cap', hasHeadphones: true, hasBackpack: true, backpackColor: 0x1e293b },
];

const CYCLIST_PRESETS = [
  { archetype: 'um_student', shirtColor: 0x00274c, sleeveColor: 0x00274c, trimColor: 0xffcb05, pantsColor: 0x1e293b, shoeColor: 0xf8fafc, hairStyle: 'cap', hasBackpack: true, backpackColor: 0x0f172a },
  { archetype: 'um_student', shirtColor: 0xffcb05, sleeveColor: 0xffcb05, trimColor: 0x00274c, pantsColor: 0x1f2937, shoeColor: 0x111827, hairStyle: 'beanie', hasBackpack: true, backpackColor: 0x00274c },
  { archetype: 'jogger', shirtColor: 0x0ea5e9, sleeveColor: 0x0ea5e9, trimColor: 0xf8fafc, pantsColor: 0x0f172a, shoeColor: 0x22c55e, hairStyle: 'ponytail', hasSunglasses: true, hasBackpack: false },
  { archetype: 'townie', shirtColor: 0x15803d, sleeveColor: 0x15803d, trimColor: 0xfef08a, pantsColor: 0x334155, shoeColor: 0x451a03, hairStyle: 'short', hasBackpack: true, backpackColor: 0x78350f },
  { archetype: 'um_student', shirtColor: 0x9ca3af, sleeveColor: 0x9ca3af, trimColor: 0x00274c, pantsColor: 0x1e3a5f, shoeColor: 0xf8fafc, hairStyle: 'long', hasHeadphones: true, hasBackpack: true, backpackColor: 0x1e293b },
  { archetype: 'varsity', shirtColor: 0x00274c, sleeveColor: 0xfef08a, trimColor: 0xffcb05, pantsColor: 0x111827, shoeColor: 0xf8fafc, hairStyle: 'cap', hasBackpack: false },
];

function applyBicycleRiderPose(rig, pedalPhase = 0, steerSmooth = 0) {
  if (!rig) return;
  const pL = Math.sin(pedalPhase);
  const cL = Math.cos(pedalPhase);
  const pR = -pL;
  const cR = -cL;

  // Seated forward-leaning cyclist posture
  rig.bodyRoot.position.set(0, 0, 0);
  if (rig.pelvisGroup) {
    rig.pelvisGroup.rotation.set(0.12, 0, pL * 0.04);
  }
  rig.spineGroup.rotation.set(0.50, -steerSmooth * 0.08, -steerSmooth * 0.06 - pL * 0.025);
  rig.headGroup.rotation.set(-0.38, steerSmooth * 0.26, 0);

  // Hands gripping the swept handlebars, following steering subtly
  rig.armL.rotation.set(-0.84 + steerSmooth * 0.14, 0, -0.06);
  rig.elbowL.rotation.set(-0.24, 0, 0);
  rig.armR.rotation.set(-0.84 - steerSmooth * 0.14, 0, 0.06);
  rig.elbowR.rotation.set(-0.24, 0, 0);

  // Articulated pedaling leg stroke (180 deg out of phase)
  rig.legL.rotation.x = -0.78 - pL * 0.36;
  rig.kneeL.rotation.x = 0.95 + (0.5 + 0.5 * pL) * 0.48;
  if (rig.ankleL) rig.ankleL.rotation.x = -0.15 - cL * 0.14;

  rig.legR.rotation.x = -0.78 - pR * 0.36;
  rig.kneeR.rotation.x = 0.95 + (0.5 + 0.5 * pR) * 0.48;
  if (rig.ankleR) rig.ankleR.rotation.x = -0.15 - cR * 0.14;
}

export const VEHICLE_TYPES = {
  wolverine_gt: {
    id: 'wolverine_gt',
    name: 'WOLVERINE GT DARK HORSE',
    bodyStyle: 'coupe',
    width: 2.38,
    length: 5.05,
    height: 1.42,
    wheelRadius: 0.41,
    maxSpeed: 80,
    accel: 49,
    brake: 62,
    turnRate: 2.65,
    mass: 1.38,
    maxHp: 185,
    color: 0x00274c,
    stripeColor: 0xffcb05,
    rimColor: 0xd4af37,
    enginePitch: 1.18,
  },
  blue_bus: {
    id: 'blue_bus',
    name: 'UM COMMUTER BLUE BUS',
    bodyStyle: 'bus',
    width: 3.25,
    length: 11.0,
    height: 3.35,
    wheelRadius: 0.54,
    maxSpeed: 50,
    accel: 26,
    brake: 40,
    turnRate: 1.65,
    mass: 4.5,
    maxHp: 400,
    color: 0x003f9e,
    stripeColor: 0xffcb05,
    rimColor: 0xcbd5e1,
    enginePitch: 0.6,
  },
  deli_van: {
    id: 'deli_van',
    name: "ZINGERMAN'S SPRINTER",
    bodyStyle: 'sprinter',
    width: 2.48,
    length: 6.1,
    height: 2.62,
    wheelRadius: 0.44,
    maxSpeed: 57,
    accel: 33,
    brake: 46,
    turnRate: 2.1,
    mass: 2.2,
    maxHp: 240,
    color: 0x14532d,
    stripeColor: 0xfde047,
    rimColor: 0x94a3b8,
    enginePitch: 0.84,
  },
  student_car: {
    id: 'student_car',
    name: 'A2 CROSSOVER / EV',
    bodyStyle: 'civilian',
    width: 2.28,
    length: 4.72,
    height: 1.54,
    wheelRadius: 0.4,
    maxSpeed: 62,
    accel: 37,
    brake: 52,
    turnRate: 2.45,
    mass: 1.25,
    maxHp: 150,
    color: 0x2563eb,
    rimColor: 0xd1d5db,
    enginePitch: 1.02,
  },
  bicycle: {
    id: 'bicycle',
    name: 'A2 BIKE LANE CRUISER',
    bodyStyle: 'scooter',
    width: 0.85,
    length: 1.95,
    height: 1.15,
    wheelRadius: 0.34,
    maxSpeed: 24,
    accel: 18,
    brake: 32,
    turnRate: 3.1,
    mass: 0.28,
    maxHp: 60,
    color: 0x10b981,
    stripeColor: 0xfef08a,
    rimColor: 0xe2e8f0,
    enginePitch: 0.4,
  },
  scooter: {
    id: 'scooter',
    name: 'SPIN E-MOPED',
    bodyStyle: 'scooter',
    width: 1.15,
    length: 2.45,
    height: 1.3,
    wheelRadius: 0.31,
    maxSpeed: 47,
    accel: 46,
    brake: 58,
    turnRate: 3.25,
    mass: 0.45,
    maxHp: 90,
    color: 0xff5a1f,
    rimColor: 0x1e293b,
    enginePitch: 1.65,
  },
  buckeye_car: {
    id: 'buckeye_car',
    name: 'SCARLET RIVAL GT',
    bodyStyle: 'coupe',
    width: 2.42,
    length: 5.05,
    height: 1.44,
    wheelRadius: 0.41,
    maxSpeed: 66,
    accel: 41,
    brake: 54,
    turnRate: 2.4,
    mass: 1.48,
    maxHp: 170,
    color: 0xb91c1c,
    stripeColor: 0xd1d5db,
    rimColor: 0x1f2937,
    enginePitch: 1.12,
  },
  vip_limo: {
    id: 'vip_limo',
    name: 'STADIUM VIP STRETCH',
    bodyStyle: 'limo',
    width: 2.52,
    length: 8.8,
    height: 1.56,
    wheelRadius: 0.42,
    maxSpeed: 66,
    accel: 37,
    brake: 48,
    turnRate: 1.85,
    mass: 2.7,
    maxHp: 320,
    color: 0x090d16,
    stripeColor: 0xffcb05,
    rimColor: 0xe2e8f0,
    enginePitch: 0.9,
  },
  police: {
    id: 'police',
    name: 'AAPD INTERCEPTOR SUV',
    bodyStyle: 'police_suv',
    width: 2.44,
    length: 5.15,
    height: 1.76,
    wheelRadius: 0.44,
    maxSpeed: 75,
    accel: 47,
    brake: 58,
    turnRate: 2.55,
    mass: 1.75,
    maxHp: 210,
    color: 0x0b0f19,
    stripeColor: 0xf8fafc,
    rimColor: 0x1e293b,
    isPolice: true,
    enginePitch: 1.16,
  },
  swat: {
    id: 'swat',
    name: 'WASHTENAW SWAT BEARCAT',
    bodyStyle: 'swat',
    width: 2.85,
    length: 6.5,
    height: 2.68,
    wheelRadius: 0.54,
    maxSpeed: 68,
    accel: 40,
    brake: 52,
    turnRate: 2.08,
    mass: 3.6,
    maxHp: 360,
    color: 0x172554,
    stripeColor: 0x93c5fd,
    rimColor: 0x0f172a,
    isPolice: true,
    enginePitch: 0.74,
  },
  snowplow: {
    id: 'snowplow',
    name: 'A2 MUNICIPAL SNOWPLOW',
    bodyStyle: 'swat',
    width: 2.88,
    length: 6.8,
    height: 2.72,
    wheelRadius: 0.54,
    maxSpeed: 54,
    accel: 31,
    brake: 46,
    turnRate: 1.95,
    mass: 4.2,
    maxHp: 380,
    color: 0xea580c,
    stripeColor: 0xfacc15,
    rimColor: 0x1e293b,
    enginePitch: 0.68,
  },
};

const CIVILIAN_PAINTS = [
  { color: 0xf8fafc, variant: 'sedan',     label: 'A2 TESLA SEDAN' },
  { color: 0x334155, variant: 'sedan',     label: 'A2 SPORT SEDAN' },
  { color: 0x2f5d3a, variant: 'crossover', label: 'SUBARU OUTBACK A2' },
  { color: 0x1d4ed8, variant: 'crossover', label: 'CROSSTREK AWD' },
  { color: 0xd97706, variant: 'crossover', label: 'CROSSTREK SUNBLAZE' },
  { color: 0x1e3a8a, variant: 'pickup',    label: 'WOLVERINE F-150 4X4' },
  { color: 0x7f1d1d, variant: 'pickup',    label: 'HURON CREW-CAB 4X4' },
  { color: 0x991b1b, variant: 'hatch',     label: 'STATE ST HOT-HATCH' },
  { color: 0x0284c7, variant: 'hatch',     label: 'CAMPUS EV HATCH' },
  { color: 0x64748b, variant: 'sedan',     label: 'HURON LUXURY SEDAN' },
];

// Shared automotive PBR materials (tuned for PMREM sky/sun reflection, golden hour & wet rain sheen)
const tireRubberMat = new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.86, metalness: 0.06 });
const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x12151c, roughness: 0.46, metalness: 0.30 });
const matteCladdingMat = new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.76, metalness: 0.12 });
const interiorCabinMat = new THREE.MeshStandardMaterial({ color: 0x0f131a, roughness: 0.82, metalness: 0.08 });
const brushedRotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.84 });
const chromeMat = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  roughness: 0.11,
  metalness: 0.95,
  envMapIntensity: 1.5,
});
const silverAlloyMat = new THREE.MeshStandardMaterial({
  color: 0xcbd5e1,
  roughness: 0.24,
  metalness: 0.82,
  envMapIntensity: 1.25,
});
const tintedGlassMat = THREE.MeshPhysicalMaterial
  ? new THREE.MeshPhysicalMaterial({
      color: 0x091322,
      roughness: 0.04,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.75,
    })
  : new THREE.MeshStandardMaterial({ color: 0x091322, roughness: 0.09, metalness: 0.68 });

const windshieldGlassMat = tintedGlassMat;

const clearLensCoverMat = THREE.MeshPhysicalMaterial
  ? new THREE.MeshPhysicalMaterial({
      color: 0xe2e8f0,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
    })
  : new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, transparent: true, opacity: 0.42 });

const drlHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
const amberLedMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
const busCabinWarmMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

const sharedRimMatCache = new Map();
function getRimMaterial(hex) {
  if (!sharedRimMatCache.has(hex)) {
    sharedRimMatCache.set(
      hex,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: hex === 0x1e293b || hex === 0x0f172a || hex === 0x1f2937 ? 0.32 : 0.19,
        metalness: 0.88,
        envMapIntensity: 1.35,
      })
    );
  }
  return sharedRimMatCache.get(hex);
}

const sharedCaliperMatCache = new Map();
function getCaliperMaterial(hex) {
  if (!sharedCaliperMatCache.has(hex)) {
    sharedCaliperMatCache.set(
      hex,
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0.55 })
    );
  }
  return sharedCaliperMatCache.get(hex);
}

function createCarPaintMaterial(hex, matte = false) {
  if (THREE.MeshPhysicalMaterial && !matte) {
    return new THREE.MeshPhysicalMaterial({
      color: hex,
      metalness: 0.60,
      roughness: 0.20,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.38,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: hex,
    metalness: matte ? 0.24 : 0.54,
    roughness: matte ? 0.58 : 0.25,
    envMapIntensity: matte ? 0.85 : 1.25,
  });
}

// Cached vehicle decals, livery panels & Michigan license plate (allocated ONCE, zero per-spawn canvas churn!)
const vehicleDecalCache = new Map();

export function sanitizeLicensePlateText(text = '') {
  const cleaned = String(text || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, '')
    .trim()
    .slice(0, 8);
  return cleaned || 'A2 • UM';
}

export function getCustomPlateMaterial(plateText) {
  const clean = sanitizeLicensePlateText(plateText);
  const cacheKey = `plate:${clean}`;
  if (vehicleDecalCache.has(cacheKey)) return vehicleDecalCache.get(cacheKey);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Authentic Michigan plate base with Maize top header stripe & crisp navy border
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#ffcb05';
  ctx.fillRect(0, 0, 256, 28);
  ctx.strokeStyle = '#00274c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#00274c';
  ctx.font = '900 14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PURE MICHIGAN', 128, 16);

  const fontSize = clean.length >= 7 ? 38 : clean.length >= 5 ? 44 : 48;
  ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
  ctx.fillStyle = '#00274c';
  ctx.fillText(clean, 128, 70);

  ctx.font = '800 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillStyle = '#1e3a8a';
  ctx.fillText('ANN ARBOR • GO BLUE', 128, 111);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  vehicleDecalCache.set(cacheKey, mat);
  return mat;
}

function getCachedVehicleDecalMat(key) {
  if (vehicleDecalCache.has(key)) return vehicleDecalCache.get(key);
  let mat;
  if (key === 'mich_plate') {
    const tex = makeLabelTexture('A2 • WOLVERINE', {
      bg: '#f8fafc', fg: '#00274c', border: '#00274c', width: 192, height: 96, fontSize: 24,
      subText: 'PURE MICHIGAN',
    });
    mat = new THREE.MeshBasicMaterial({ map: tex });
  } else if (key === 'bus_dest_front') {
    const tex = makeLabelTexture('M  COMMUTER NORTH • DIAG', {
      bg: '#090d16', fg: '#fbbf24', border: '#334155', width: 512, height: 84, fontSize: 33,
    });
    mat = new THREE.MeshBasicMaterial({ map: tex });
  } else if (key === 'bus_dest_rear') {
    const tex = makeLabelTexture('CN', {
      bg: '#090d16', fg: '#fbbf24', border: '#334155', width: 128, height: 84, fontSize: 44,
    });
    mat = new THREE.MeshBasicMaterial({ map: tex });
  } else if (key === 'bus_side_livery') {
    const tex = makeLabelTexture('UNIVERSITY OF MICHIGAN  •  TRANSIT', {
      bg: '#00274c', fg: '#ffcb05', border: '#ffcb05', width: 512, height: 76, fontSize: 26,
    });
    mat = new THREE.MeshBasicMaterial({ map: tex });
  } else if (key === 'zingermans_side') {
    const tex = makeLabelTexture("ZINGERMAN'S DELICATESSEN", {
      bg: '#14532d', fg: '#fde047', border: '#fde047', width: 512, height: 112, fontSize: 35,
      subText: 'ANN ARBOR • KERRYTOWN • EST. 1982',
    });
    mat = new THREE.MeshBasicMaterial({ map: tex });
  } else if (key === 'aapd_door') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 160);
    // Diagonal Ann Arbor Police blue & gold pursuit stripes
    ctx.fillStyle = '#00274c';
    ctx.beginPath();
    ctx.moveTo(0, 126); ctx.lineTo(512, 108); ctx.lineTo(512, 134); ctx.lineTo(0, 150); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(0, 118); ctx.lineTo(512, 100); ctx.lineTo(512, 108); ctx.lineTo(0, 126); ctx.closePath();
    ctx.fill();
    // Gold AAPD shield emblem
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(68, 62, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#00274c';
    ctx.beginPath();
    ctx.arc(68, 62, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 20px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AAPD', 68, 63);
    // Bold crisp lettering
    ctx.fillStyle = '#0b0f19';
    ctx.font = '900 44px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ANN ARBOR POLICE', 118, 56);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = '700 22px "Arial", sans-serif';
    ctx.fillText('EMERGENCY 911  •  INTERCEPTOR', 120, 92);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.24, metalness: 0.35 });
  } else if (key === 'swat_side') {
    const tex = makeLabelTexture('WASHTENAW METRO SWAT', {
      bg: '#172554', fg: '#93c5fd', border: '#3b82f6', width: 512, height: 88, fontSize: 34,
    });
    mat = new THREE.MeshBasicMaterial({ map: tex });
  } else if (key === 'plow_hazard') {
    const tex = makeLabelTexture('CITY OF ANN ARBOR • KEEP BACK 50 FT', {
      bg: '#facc15', fg: '#111827', border: '#111827', width: 512, height: 92, fontSize: 27,
    });
    mat = new THREE.MeshBasicMaterial({ map: tex });
  }
  vehicleDecalCache.set(key, mat);
  return mat;
}

// Extrude a 2D side silhouette [(z, y) or (ctrlZ, ctrlY, endZ, endY), ...] into a smooth 3D car body (+Z forward)!
function extrudeSideProfile(points, width, bevel = 0.08, curveSegments = 10) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const pt = points[i];
    if (pt.length === 4) {
      shape.quadraticCurveTo(pt[0], pt[1], pt[2], pt[3]);
    } else if (pt.length === 6) {
      shape.bezierCurveTo(pt[0], pt[1], pt[2], pt[3], pt[4], pt[5]);
    } else {
      shape.lineTo(pt[0], pt[1]);
    }
  }
  shape.closePath();

  const depth = Math.max(0.06, width - bevel * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 3,
    curveSegments,
  });
  geom.translate(0, 0, -depth / 2);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

// Merge static same-material sub-geometries into a single draw call in real Three.js WebGL (with safe headless JSC fallback)
function mergeStaticWheelParts(parts) {
  if (!parts.length || typeof parts[0].geom.toNonIndexed !== 'function' || typeof THREE.Matrix4 !== 'function') {
    return null;
  }
  const dummy = new THREE.Object3D();
  if (typeof dummy.updateMatrix !== 'function') return null;

  const nonIndexed = [];
  let totalFloats = 0;
  for (const p of parts) {
    const g = p.geom.clone();
    dummy.position.set(p.px || 0, p.py || 0, p.pz || 0);
    dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    dummy.scale.set(p.sx || 1, p.sy || 1, p.sz || 1);
    dummy.updateMatrix();
    g.applyMatrix4(dummy.matrix);
    const ni = g.index ? g.toNonIndexed() : g;
    if (!ni.attributes?.position?.array || !ni.attributes?.normal?.array) return null;
    nonIndexed.push(ni);
    totalFloats += ni.attributes.position.array.length;
  }

  const posOut = new Float32Array(totalFloats);
  const normOut = new Float32Array(totalFloats);
  let offset = 0;
  for (const ni of nonIndexed) {
    posOut.set(ni.attributes.position.array, offset);
    normOut.set(ni.attributes.normal.array, offset);
    offset += ni.attributes.position.array.length;
    ni.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(posOut, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normOut, 3));
  return merged;
}

// Shared wheel & fender arch geometry caches for fast 60fps traffic rendering
const wheelGeomCache = new Map();
function getWheelGeomSet(radius, width, style) {
  const key = `${radius.toFixed(3)}_${width.toFixed(3)}_${style}`;
  if (wheelGeomCache.has(key)) return wheelGeomCache.get(key);

  const shoulderR = Math.min(width * 0.24, radius * 0.18);
  const treadW = Math.max(0.04, width - shoulderR * 1.15);
  const shoulderX = width * 0.5 - shoulderR * 0.95;
  const rimLipX = width * 0.44;

  const tread = new THREE.CylinderGeometry(radius, radius, treadW, 22);
  const shoulder = new THREE.TorusGeometry(radius - shoulderR * 0.92, shoulderR, 8, 22);
  const barrel = new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, width * 0.88, 18);
  const rotor = new THREE.CylinderGeometry(radius * 0.53, radius * 0.53, width * 0.18, 16);
  const caliper = new THREE.BoxGeometry(width * 0.36, radius * 0.34, radius * 0.22);
  const rimLip = new THREE.TorusGeometry(radius * 0.70, radius * 0.045, 8, 20);
  const hub = new THREE.CylinderGeometry(radius * 0.21, radius * 0.22, width * 0.94, 14);
  const centerCap = new THREE.CylinderGeometry(radius * 0.11, radius * 0.11, width * 0.98, 10);
  const spokeSport = new THREE.BoxGeometry(width * 0.88, radius * 0.56, radius * 0.068);
  const spokeModern = new THREE.BoxGeometry(width * 0.88, radius * 0.58, radius * 0.105);
  const spokeWire = new THREE.CylinderGeometry(0.008, 0.008, radius * 1.56, 5);
  const lugBolt = new THREE.CylinderGeometry(radius * 0.036, radius * 0.036, width * 0.95, 6);
  const policeCap = new THREE.SphereGeometry(radius * 0.22, 12, 10);

  // Merge rubber tire tread + twin rounded sidewall shoulders into 1 draw call in WebGL!
  const mergedTire = mergeStaticWheelParts([
    { geom: tread, rz: Math.PI / 2 },
    { geom: shoulder, px: -shoulderX, ry: Math.PI / 2 },
    { geom: shoulder, px: shoulderX, ry: Math.PI / 2 },
  ]);

  // Merge rim hub + rim lips + all alloy spokes into 1 draw call per wheel in WebGL!
  let rimParts = [{ geom: hub, rz: Math.PI / 2 }];
  if (style !== 'police') {
    rimParts.push(
      { geom: rimLip, px: -rimLipX, ry: Math.PI / 2 },
      { geom: rimLip, px: rimLipX, ry: Math.PI / 2 }
    );
  }
  if (style === 'sport') {
    for (let s = 0; s < 5; s++) {
      const baseAng = (s / 5) * Math.PI * 2;
      for (const offset of [-0.13, 0.13]) {
        const ang = baseAng + offset;
        rimParts.push({
          geom: spokeSport,
          py: Math.cos(ang) * radius * 0.39,
          pz: Math.sin(ang) * radius * 0.39,
          rx: ang,
        });
      }
    }
  } else if (style === 'police') {
    for (let s = 0; s < 5; s++) {
      const ang = (s / 5) * Math.PI * 2;
      rimParts.push({
        geom: spokeModern,
        py: Math.cos(ang) * radius * 0.38,
        pz: Math.sin(ang) * radius * 0.38,
        rx: ang,
        sz: 1.25,
      });
    }
  } else if (style === 'heavy') {
    for (let s = 0; s < 4; s++) {
      const ang = (s / 4) * Math.PI;
      rimParts.push({ geom: spokeModern, rx: ang, sy: 1.15, sz: 1.25 });
    }
  } else if (style === 'modern') {
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      rimParts.push({
        geom: spokeModern,
        py: Math.cos(ang) * radius * 0.38,
        pz: Math.sin(ang) * radius * 0.38,
        rx: ang + 0.08,
      });
    }
  }
  const mergedRim = style === 'wire' ? null : mergeStaticWheelParts(rimParts);

  const set = {
    tread, shoulder, shoulderX, barrel, rotor, caliper, rimLip, rimLipX,
    hub, centerCap, spokeSport, spokeModern, spokeWire, lugBolt, policeCap,
    mergedTire, mergedRim,
  };
  wheelGeomCache.set(key, set);
  return set;
}

const archGeomCache = new Map();
function getWheelArchGeom(wr) {
  const key = wr.toFixed(3);
  if (!archGeomCache.has(key)) {
    archGeomCache.set(key, new THREE.TorusGeometry(wr + 0.055, 0.048, 8, 18, Math.PI));
  }
  return archGeomCache.get(key);
}

/**
 * Builds a high-detail wheel with rounded tire sidewalls, rim lip depth, metallic spokes/hubcaps,
 * ventilated brake rotor, and a stationary brake caliper mounted to the steering knuckle (`steerPivot`).
 */
function buildAlloyWheel(radius, width, rimHex = 0xd1d5db, style = 'modern', caliperHex = 0xdc2626) {
  const steerPivot = new THREE.Group();
  const spinGroup = new THREE.Group();
  steerPivot.add(spinGroup);

  const g = getWheelGeomSet(radius, width, style);
  const rimMat = getRimMaterial(rimHex);

  if (style === 'wire') {
    // Slim commuter bicycle tire + alloy rim hoop + crossed stainless wire spokes
    const bikeTire = new THREE.Mesh(g.shoulder, tireRubberMat);
    bikeTire.rotation.y = Math.PI / 2;
    bikeTire.castShadow = false;
    spinGroup.add(bikeTire);

    const hoop = new THREE.Mesh(g.rimLip, silverAlloyMat);
    hoop.rotation.y = Math.PI / 2;
    spinGroup.add(hoop);

    for (let s = 0; s < 6; s++) {
      const sp = new THREE.Mesh(g.spokeWire, chromeMat);
      sp.rotation.x = (s / 6) * Math.PI;
      spinGroup.add(sp);
    }
    const hub = new THREE.Mesh(g.centerCap, chromeMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);
    return { steerPivot, spinGroup };
  }

  // Stationary painted brake caliper attached to steerPivot (steers with wheel, doesn't spin with tire!)
  const caliper = new THREE.Mesh(g.caliper, getCaliperMaterial(caliperHex));
  caliper.position.set(0, radius * 0.16, -radius * 0.36);
  caliper.rotation.x = 0.38;
  steerPivot.add(caliper);

  // Plump rubber tire tread + rounded outer/inner sidewall shoulders (1 merged draw call in WebGL!)
  if (g.mergedTire) {
    const tire = new THREE.Mesh(g.mergedTire, tireRubberMat);
    tire.castShadow = false;
    spinGroup.add(tire);
  } else {
    const tire = new THREE.Mesh(g.tread, tireRubberMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = false;
    spinGroup.add(tire);
    for (const sx of [-g.shoulderX, g.shoulderX]) {
      const sh = new THREE.Mesh(g.shoulder, tireRubberMat);
      sh.rotation.y = Math.PI / 2;
      sh.position.x = sx;
      spinGroup.add(sh);
    }
  }

  // Recessed dark wheel barrel & brushed-steel brake rotor disc
  const barrel = new THREE.Mesh(g.barrel, darkTrimMat);
  barrel.rotation.z = Math.PI / 2;
  const rotor = new THREE.Mesh(g.rotor, brushedRotorMat);
  rotor.rotation.z = Math.PI / 2;
  spinGroup.add(barrel, rotor);

  // Center contrast emblem cap
  const cap = new THREE.Mesh(g.centerCap, style === 'police' ? chromeMat : darkTrimMat);
  cap.rotation.z = Math.PI / 2;
  spinGroup.add(cap);

  if (g.mergedRim) {
    // 1 merged draw call for hub + alloy rim lips + all multi-spokes!
    spinGroup.add(new THREE.Mesh(g.mergedRim, rimMat));
    if (style === 'police') {
      for (const lx of [-g.rimLipX, g.rimLipX]) {
        const lip = new THREE.Mesh(g.rimLip, darkTrimMat);
        lip.rotation.y = Math.PI / 2;
        lip.position.x = lx;
        spinGroup.add(lip);
      }
      for (const faceSign of [-1, 1]) {
        const dome = new THREE.Mesh(g.policeCap, chromeMat);
        dome.scale.set(0.42, 1.0, 1.0);
        dome.position.x = faceSign * (width * 0.44);
        spinGroup.add(dome);
      }
    } else if (style === 'heavy') {
      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI * 2;
        const lug = new THREE.Mesh(g.lugBolt, chromeMat);
        lug.rotation.z = Math.PI / 2;
        lug.position.set(0, Math.cos(ang) * radius * 0.36, Math.sin(ang) * radius * 0.36);
        spinGroup.add(lug);
      }
    }
  } else {
    // Headless JSC fallback
    for (const lx of [-g.rimLipX, g.rimLipX]) {
      const lip = new THREE.Mesh(g.rimLip, style === 'police' ? darkTrimMat : rimMat);
      lip.rotation.y = Math.PI / 2;
      lip.position.x = lx;
      spinGroup.add(lip);
    }
    const hub = new THREE.Mesh(g.hub, rimMat);
    hub.rotation.z = Math.PI / 2;
    spinGroup.add(hub);

    if (style === 'sport') {
      for (let s = 0; s < 5; s++) {
        const baseAng = (s / 5) * Math.PI * 2;
        for (const offset of [-0.13, 0.13]) {
          const ang = baseAng + offset;
          const sp = new THREE.Mesh(g.spokeSport, rimMat);
          sp.rotation.x = ang;
          sp.position.set(0, Math.cos(ang) * radius * 0.39, Math.sin(ang) * radius * 0.39);
          spinGroup.add(sp);
        }
      }
    } else if (style === 'police') {
      for (const faceSign of [-1, 1]) {
        const dome = new THREE.Mesh(g.policeCap, chromeMat);
        dome.scale.set(0.42, 1.0, 1.0);
        dome.position.x = faceSign * (width * 0.44);
        spinGroup.add(dome);
      }
      for (let s = 0; s < 5; s++) {
        const ang = (s / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(g.spokeModern, rimMat);
        sp.rotation.x = ang;
        sp.position.set(0, Math.cos(ang) * radius * 0.38, Math.sin(ang) * radius * 0.38);
        spinGroup.add(sp);
      }
    } else if (style === 'heavy') {
      for (let s = 0; s < 8; s++) {
        const ang = (s / 8) * Math.PI * 2;
        const lug = new THREE.Mesh(g.lugBolt, chromeMat);
        lug.rotation.z = Math.PI / 2;
        lug.position.set(0, Math.cos(ang) * radius * 0.36, Math.sin(ang) * radius * 0.36);
        spinGroup.add(lug);
      }
      for (let s = 0; s < 4; s++) {
        const ang = (s / 4) * Math.PI;
        const web = new THREE.Mesh(g.spokeModern, rimMat);
        web.rotation.x = ang;
        spinGroup.add(web);
      }
    } else {
      for (let s = 0; s < 6; s++) {
        const ang = (s / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(g.spokeModern, rimMat);
        sp.rotation.x = ang + 0.08;
        sp.position.set(0, Math.cos(ang) * radius * 0.38, Math.sin(ang) * radius * 0.38);
        spinGroup.add(sp);
      }
    }
  }

  return { steerPivot, spinGroup };
}

export function buildVehicleMesh(spec, customColor = null, variantOverride = null) {
  const root = new THREE.Group();
  // Suspension body group tilts (roll & pitch) independently above the wheels!
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyColor = customColor ?? spec.color;
  const isMatte = spec.id === 'swat';
  const paintMat = createCarPaintMaterial(bodyColor, isMatte);
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfffbeb,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.1,
  });
  const tailRunMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.1,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.1,
  });
  const reverseMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    roughness: 0.3,
    metalness: 0.1,
  });
  const turnLeftMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0x451a03,
    emissiveIntensity: 0.1,
    roughness: 0.3,
    metalness: 0.1,
  });
  const turnRightMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    emissive: 0x451a03,
    emissiveIntensity: 0.1,
    roughness: 0.3,
    metalness: 0.1,
  });

  // Soft under-chassis contact shadow quad scaled to vehicle footprint (fades smoothly when airborne)
  const isBike = spec.id === 'bicycle';
  const isScooter = spec.bodyStyle === 'scooter';
  const contactShadow = createContactShadowMesh({
    width: isBike ? 0.82 : isScooter ? spec.width * 1.18 : spec.width * 1.24,
    length: isBike ? 2.18 : isScooter ? spec.length * 1.12 : spec.length * 1.14,
    baseOpacity: isBike ? 0.48 : isScooter ? 0.54 : 0.66,
    shape: 'vehicle',
    yOffset: 0.038,
  });
  root.add(contactShadow);

  const wheels = { flSteer: null, frSteer: null, handlebarSteer: null, spinners: [] };

  // 1A. ANN ARBOR COMMUTER BICYCLE (Distinct Diamond Frame + Wire-Spoked 700c Wheels!)
  if (spec.id === 'bicycle') {
    const tubeGeo = (len, r = 0.022) => new THREE.CylinderGeometry(r, r, len, 8);
    // Diamond frame tubes connecting bottom bracket (0, 0.33, -0.08), seat cluster (0, 0.78, -0.26), head tube (0, 0.78, 0.50), rear dropout (0, 0.34, -0.66)
    const seatTube = new THREE.Mesh(tubeGeo(0.50, 0.022), paintMat);
    seatTube.position.set(0, 0.56, -0.17);
    seatTube.rotation.x = -0.36;

    const topTube = new THREE.Mesh(tubeGeo(0.76, 0.020), paintMat);
    topTube.position.set(0, 0.77, 0.12);
    topTube.rotation.x = Math.PI / 2 - 0.03;

    const downTube = new THREE.Mesh(tubeGeo(0.74, 0.024), paintMat);
    downTube.position.set(0, 0.54, 0.21);
    downTube.rotation.x = 0.92;

    const headTube = new THREE.Mesh(tubeGeo(0.18, 0.026), paintMat);
    headTube.position.set(0, 0.76, 0.51);
    headTube.rotation.x = -0.34;
    bodyGroup.add(seatTube, topTube, downTube, headTube);

    for (const sx of [-0.048, 0.048]) {
      const chainStay = new THREE.Mesh(tubeGeo(0.58, 0.014), paintMat);
      chainStay.position.set(sx, 0.34, -0.37);
      chainStay.rotation.x = Math.PI / 2;
      const seatStay = new THREE.Mesh(tubeGeo(0.60, 0.013), paintMat);
      seatStay.position.set(sx, 0.56, -0.46);
      seatStay.rotation.x = -0.74;
      bodyGroup.add(chainStay, seatStay);
    }

    // Cruiser saddle, crankset, rear commuter rack & tail reflector
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.27), darkTrimMat);
    saddle.position.set(0, 0.89, -0.29);
    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 12), chromeMat);
    crank.rotation.z = Math.PI / 2;
    crank.position.set(0, 0.33, -0.08);
    const rearRack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.42), silverAlloyMat);
    rearRack.position.set(0, 0.72, -0.64);
    const tailLed = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.04), brakeMat);
    tailLed.position.set(0, 0.71, -0.86);
    bodyGroup.add(saddle, crank, rearRack, tailLed);

    // Steerable front fork, swept city handlebars & LED bike lamp
    const forkGroup = new THREE.Group();
    forkGroup.position.set(0, 0.76, 0.51);
    for (const sx of [-0.045, 0.045]) {
      const blade = new THREE.Mesh(tubeGeo(0.46, 0.016), paintMat);
      blade.position.set(sx, -0.21, 0.08);
      blade.rotation.x = -0.34;
      forkGroup.add(blade);
    }
    const stem = new THREE.Mesh(tubeGeo(0.18, 0.018), chromeMat);
    stem.position.set(0, 0.14, -0.02);
    const hBar = new THREE.Mesh(tubeGeo(0.62, 0.016), chromeMat);
    hBar.rotation.z = Math.PI / 2;
    hBar.position.set(0, 0.22, -0.04);
    for (const gx of [-0.28, 0.28]) {
      const grip = new THREE.Mesh(tubeGeo(0.12, 0.022), darkTrimMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(gx, 0.22, -0.06);
      forkGroup.add(grip);
    }
    const bikeLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 10), headlightMat);
    bikeLamp.rotation.x = Math.PI / 2;
    bikeLamp.position.set(0, 0.08, 0.07);
    forkGroup.add(stem, hBar, bikeLamp);
    bodyGroup.add(forkGroup);
    wheels.handlebarSteer = forkGroup;

    const fw = buildAlloyWheel(spec.wheelRadius, 0.06, spec.rimColor, 'wire');
    fw.steerPivot.position.set(0, spec.wheelRadius, 0.66);
    root.add(fw.steerPivot);
    const rw = buildAlloyWheel(spec.wheelRadius, 0.06, spec.rimColor, 'wire');
    rw.steerPivot.position.set(0, spec.wheelRadius, -0.66);
    root.add(rw.steerPivot);
    wheels.flSteer = fw.steerPivot;
    wheels.frSteer = fw.steerPivot;
    wheels.spinners.push(fw.spinGroup, rw.spinGroup);

    return {
      group: root, bodyGroup, paintMat, wheels, contactShadow, plateMesh: null,
      headlightMat, tailRunMat, brakeMat, reverseMat, turnLeftMat, turnRightMat,
      lightRed: null, lightBlue: null, policePointLight: null,
    };
  }

  // 1B. SPIN CAMPUS E-MOPED (Curved Fairing, Two-Up Saddle, Bar Mirrors & Halo LED!)
  if (spec.bodyStyle === 'scooter') {
    const deck = new THREE.Mesh(
      extrudeSideProfile([[-0.42, 0.28], [0.54, 0.28], [0.62, 0.42], [-0.36, 0.42]], 0.56, 0.04),
      darkTrimMat
    );
    bodyGroup.add(deck);

    // Smooth curved Vespa/Spin front legshield fairing + front fender
    const shieldProfile = [
      [0.42, 0.32],
      [0.80, 0.36, 0.90, 0.72],
      [0.94, 1.06, 0.74, 1.26],
      [0.58, 1.20],
      [0.46, 0.48],
    ];
    const shield = new THREE.Mesh(extrudeSideProfile(shieldProfile, 0.62, 0.07), paintMat);
    shield.castShadow = true;
    const frontMudguard = new THREE.Mesh(
      extrudeSideProfile([[0.58, 0.38], [1.06, 0.42, 1.08, 0.56], [0.76, 0.64, 0.56, 0.52]], 0.28, 0.04),
      paintMat
    );
    bodyGroup.add(shield, frontMudguard);

    // Sculpted rear tail cowling + contoured 2-up stepped saddle + chrome grab rail
    const rearPod = new THREE.Mesh(
      extrudeSideProfile([[-1.04, 0.48], [-0.08, 0.36], [0.04, 0.78], [-0.55, 0.86, -0.98, 0.80]], 0.64, 0.08),
      paintMat
    );
    rearPod.castShadow = true;
    const saddle = new THREE.Mesh(
      extrudeSideProfile([[-0.92, 0.78], [0.04, 0.75], [-0.02, 0.91], [-0.46, 0.93], [-0.52, 0.97], [-0.90, 0.94]], 0.50, 0.05),
      darkTrimMat
    );
    const grabRail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 12, Math.PI), chromeMat);
    grabRail.rotation.x = Math.PI / 2;
    grabRail.position.set(0, 0.89, -0.88);
    bodyGroup.add(rearPod, saddle, grabRail);

    // Steerable handlebar stem, twin chrome round mirrors & LED halo headlamp
    const stemGroup = new THREE.Group();
    stemGroup.position.set(0, 1.24, 0.68);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 8), chromeMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 0.08;
    const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.22), paintMat);
    cowl.position.set(0, 0.05, 0.06);
    const lampRim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 16), chromeMat);
    lampRim.rotation.x = Math.PI / 2;
    lampRim.position.set(0, 0.02, 0.15);
    const lampCore = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.10, 14), headlightMat);
    lampCore.rotation.x = Math.PI / 2;
    lampCore.position.set(0, 0.02, 0.155);
    stemGroup.add(bar, cowl, lampRim, lampCore);

    for (const sx of [-1, 1]) {
      const mStalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 6), chromeMat);
      mStalk.position.set(sx * 0.34, 0.17, -0.02);
      mStalk.rotation.z = -sx * 0.28;
      const mHead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12), chromeMat);
      mHead.rotation.x = Math.PI / 2;
      mHead.position.set(sx * 0.39, 0.26, -0.03);
      stemGroup.add(mStalk, mHead);
    }
    bodyGroup.add(stemGroup);
    wheels.handlebarSteer = stemGroup;

    const tailLed = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.08), brakeMat);
    tailLed.position.set(0, 0.75, -1.04);
    const turnL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.07), turnLeftMat);
    turnL.position.set(0.24, 0.73, -1.01);
    const turnR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.07), turnRightMat);
    turnR.position.set(-0.24, 0.73, -1.01);
    bodyGroup.add(tailLed, turnL, turnR);

    const fw = buildAlloyWheel(spec.wheelRadius, 0.18, spec.rimColor, 'modern', 0xf59e0b);
    fw.steerPivot.position.set(0, spec.wheelRadius, 0.84);
    root.add(fw.steerPivot);
    const rw = buildAlloyWheel(spec.wheelRadius, 0.20, spec.rimColor, 'modern', 0xf59e0b);
    rw.steerPivot.position.set(0, spec.wheelRadius, -0.82);
    root.add(rw.steerPivot);
    wheels.flSteer = fw.steerPivot;
    wheels.frSteer = fw.steerPivot;
    wheels.spinners.push(fw.spinGroup, rw.spinGroup);

    return {
      group: root, bodyGroup, paintMat, wheels, contactShadow, plateMesh: null,
      headlightMat, tailRunMat, brakeMat, reverseMat, turnLeftMat, turnRightMat,
      lightRed: null, lightBlue: null, policePointLight: null,
    };
  }

  const W = spec.width;
  const L = spec.length;
  const H = spec.height;
  const hL = L / 2;
  const wr = spec.wheelRadius || 0.41;
  const frontZ = L * 0.33;
  const rearZ = -L * 0.32;
  const trackX = W * 0.48;
  let plateMesh = null;

  // 2. UM MODERN LOW-FLOOR TRANSIT BLUE BUS (Rounded Aerodynamic Coach, Panoramic Windows, Destination LED, Bike Rack & Doors)
  if (spec.bodyStyle === 'bus') {
    const busProfile = [
      [-hL + 0.18, 0.42],
      [hL - 0.32, 0.40],
      [hL + 0.04, 0.44, hL + 0.04, 0.92],
      [hL + 0.02, 1.85],
      [hL - 0.06, H - 0.15, hL - 0.48, H + 0.14],
      [-hL + 0.42, H + 0.14],
      [-hL, H + 0.10, -hL, H - 0.25],
      [-hL, 0.62],
      [-hL, 0.44, -hL + 0.18, 0.42],
    ];
    const hull = new THREE.Mesh(extrudeSideProfile(busProfile, W, 0.16, 10), paintMat);
    hull.castShadow = true;
    hull.receiveShadow = true;
    bodyGroup.add(hull);

    // Maize UM wraparound beltline + lower brushed-aluminum rub-rail + side UM Transit branding panels
    const maizeMat = createCarPaintMaterial(0xffcb05);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.035, 0.30, L * 0.95), maizeMat);
    belt.position.set(0, 1.30, 0);
    const rubRail = new THREE.Mesh(new THREE.BoxGeometry(W + 0.045, 0.10, L * 0.93), silverAlloyMat);
    rubRail.position.set(0, 0.62, 0);
    bodyGroup.add(belt, rubRail);

    const busSideMat = getCachedVehicleDecalMat('bus_side_livery');
    for (const sx of [-1, 1]) {
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.38), busSideMat);
      banner.position.set(sx * (W / 2 + 0.022), 2.94, -0.35);
      banner.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyGroup.add(banner);
    }

    // Flush dark-tinted panoramic passenger window band + warm interior ceiling strip + structural mullions
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, 1.18, L * 0.84), tintedGlassMat);
    sideGlass.position.set(0, 2.22, -0.18);
    const interiorGlow = new THREE.Mesh(new THREE.BoxGeometry(W * 0.72, 0.08, L * 0.78), busCabinWarmMat);
    interiorGlow.position.set(0, 2.72, -0.18);
    bodyGroup.add(sideGlass, interiorGlow);

    for (let mz = -hL * 0.78; mz <= hL * 0.72; mz += 1.42) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 1.22, 0.11), darkTrimMat);
      mullion.position.set(0, 2.22, mz);
      bodyGroup.add(mullion);
    }

    // Curved raked panoramic transit windshield + dual windshield wipers + front fold-down bike rack
    const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 1.32, 0.18), windshieldGlassMat);
    frontWindshield.position.set(0, 2.08, hL + 0.10);
    frontWindshield.rotation.x = -0.08;
    bodyGroup.add(frontWindshield);

    for (const wx of [-0.62, 0.62]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.68, 0.04), darkTrimMat);
      wiper.position.set(wx, 1.62, hL + 0.20);
      wiper.rotation.z = -0.24;
      bodyGroup.add(wiper);
    }

    // Signature UM Bus front-bumper commuter bicycle rack
    const bikeRackBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.08, 0.34), darkTrimMat);
    bikeRackBar.position.set(0, 0.72, hL + 0.18);
    const bikeLoop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.24, 0.05), silverAlloyMat);
    bikeLoop.position.set(0, 0.86, hL + 0.32);
    bodyGroup.add(bikeRackBar, bikeLoop);

    // Curb-side (-X) dual folding glass transit doors with yellow safety grab-rail mullions
    for (const dz of [hL - 1.35, -0.58]) {
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2.18, 1.22), darkTrimMat);
      doorFrame.position.set(-W / 2 - 0.01, 1.56, dz);
      const doorPane = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.98, 1.04), windshieldGlassMat);
      doorPane.position.set(-W / 2 - 0.012, 1.58, dz);
      const centerSplit = new THREE.Mesh(new THREE.BoxGeometry(0.095, 2.02, 0.05), darkTrimMat);
      centerSplit.position.set(-W / 2 - 0.014, 1.58, dz);
      bodyGroup.add(doorFrame, doorPane, centerSplit);
    }

    // Twin aerodynamic rooftop hybrid battery & HVAC pods
    const hvacFront = new THREE.Mesh(
      extrudeSideProfile([[0.3, H + 0.10], [2.9, H + 0.10], [2.5, H + 0.42], [0.6, H + 0.42]], W * 0.66, 0.08),
      createCarPaintMaterial(0xf1f5f9)
    );
    const hvacRear = new THREE.Mesh(
      extrudeSideProfile([[-3.8, H + 0.10], [-0.5, H + 0.10], [-0.8, H + 0.46], [-3.4, H + 0.46]], W * 0.70, 0.08),
      createCarPaintMaterial(0xe2e8f0)
    );
    // Rear engine louvers
    const engineGrille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.66, 0.08), darkTrimMat);
    engineGrille.position.set(0, 1.15, -hL - 0.01);
    bodyGroup.add(hvacFront, hvacRear, engineGrille);

    // Front, Curb-Side & Rear Illuminated Amber LED Destination Matrix Boards
    const frontDestMat = getCachedVehicleDecalMat('bus_dest_front');
    const header = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.80, 0.40), frontDestMat);
    header.position.set(0, 2.98, hL + 0.13);
    header.rotation.x = -0.14;
    const sideDest = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.26), frontDestMat);
    sideDest.position.set(-W / 2 - 0.025, 2.74, hL - 2.45);
    sideDest.rotation.y = -Math.PI / 2;
    const rearDest = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), getCachedVehicleDecalMat('bus_dest_rear'));
    rearDest.position.set(0, 2.95, -hL - 0.02);
    rearDest.rotation.y = Math.PI;
    plateMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.22), getCachedVehicleDecalMat('mich_plate'));
    plateMesh.position.set(0, 0.62, -hL - 0.04);
    plateMesh.rotation.y = Math.PI;
    bodyGroup.add(header, sideDest, rearDest, plateMesh);

    // West-Coast tubular transit mirrors
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.46), darkTrimMat);
      arm.position.set(sx * (W / 2 + 0.13), 2.38, hL - 0.02);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 0.20), darkTrimMat);
      mirror.position.set(sx * (W / 2 + 0.27), 2.16, hL + 0.16);
      const glassFace = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.40), chromeMat);
      glassFace.position.set(sx * (W / 2 + 0.27), 2.16, hL + 0.058);
      glassFace.rotation.y = Math.PI;
      bodyGroup.add(arm, mirror, glassFace);
    }
  } else if (spec.id === 'snowplow') {
    // 2B. CITY OF ANN ARBOR MUNICIPAL SNOWPLOW & SALT-SPREADER DUMP TRUCK (Cab + V-Hopper Salt Bed + Hydraulic Plow!)
    const cabProfile = [
      [0.25, 0.48],
      [hL - 0.18, 0.48],
      [hL + 0.04, 0.56, hL + 0.02, 1.32],
      [hL - 0.35, 1.48],
      [hL - 0.85, H, 1.55, H + 0.04],
      [0.32, H + 0.04],
      [0.25, 1.40],
    ];
    const cabHull = new THREE.Mesh(extrudeSideProfile(cabProfile, W * 0.90, 0.12), paintMat);
    cabHull.castShadow = true;
    cabHull.receiveShadow = true;
    bodyGroup.add(cabHull);

    // Cab windshield, side windows & sun visor
    const cabFrontGlass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.76, 0.82, 0.16), windshieldGlassMat);
    cabFrontGlass.position.set(0, 2.06, 2.56);
    cabFrontGlass.rotation.x = -0.72;
    const cabSideGlass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.68, 1.12), tintedGlassMat);
    cabSideGlass.position.set(0, 1.98, 1.08);
    const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.11, 0.30), silverAlloyMat);
    sunVisor.position.set(0, H - 0.04, 2.15);
    const truckGrille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.64, 0.64, 0.12), chromeMat);
    truckGrille.position.set(0, 0.96, hL + 0.01);
    const grilleSlots = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, 0.54, 0.14), darkTrimMat);
    grilleSlots.position.set(0, 0.96, hL + 0.02);
    bodyGroup.add(cabFrontGlass, cabSideGlass, sunVisor, truckGrille, grilleSlots);

    // Heavy frame rails + ribbed steel V-hopper salt-spreader dump bed in rear
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(W * 0.76, 0.32, L * 0.92), darkTrimMat);
    chassis.position.set(0, 0.58, -0.15);
    const saltBedMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.38, metalness: 0.48 });
    const dumpBed = new THREE.Mesh(
      extrudeSideProfile([[-hL + 0.08, 0.74], [0.14, 0.74], [0.14, 2.28], [0.32, 2.48], [-0.15, 2.48], [-0.15, 2.18], [-hL + 0.22, 2.18]], W * 0.96, 0.09),
      saltBedMat
    );
    dumpBed.castShadow = true;
    bodyGroup.add(chassis, dumpBed);

    // Structural dump-bed vertical ribs + Keep Back 50 Ft tailgate sign + salt spinner chute
    for (const rz of [-2.7, -1.9, -1.1, -0.3]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 1.32, 0.10), darkTrimMat);
      rib.position.set(0, 1.48, rz);
      bodyGroup.add(rib);
    }
    const hazardSign = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.82, 0.42), getCachedVehicleDecalMat('plow_hazard'));
    hazardSign.position.set(0, 1.62, -hL + 0.02);
    hazardSign.rotation.y = Math.PI;
    const saltChute = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.34), silverAlloyMat);
    saltChute.position.set(0, 0.68, -hL - 0.12);
    bodyGroup.add(hazardSign, saltChute);

    // Angled curved hydraulic steel snowplow blade + snow deflector flap + edge marker poles + twin roof beacons!
    const plowBladeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.30, metalness: 0.60 });
    const plowGroup = new THREE.Group();
    plowGroup.position.set(0, 0.54, hL + 0.56);
    plowGroup.rotation.y = -0.24;
    const curvedBlade = new THREE.Mesh(
      extrudeSideProfile([[-0.08, -0.38], [0.10, -0.38], [-0.04, 0.02, 0.06, 0.44], [-0.12, 0.52], [-0.16, 0.05]], W + 0.72, 0.04),
      plowBladeMat
    );
    const rubberFlap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.70, 0.14, 0.22), darkTrimMat);
    rubberFlap.position.set(0, 0.54, -0.06);
    plowGroup.add(curvedBlade, rubberFlap);
    for (const mx of [-(W + 0.64) * 0.5, (W + 0.64) * 0.5]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), amberLedMat);
      pole.position.set(mx, 0.72, 0);
      plowGroup.add(pole);
    }
    bodyGroup.add(plowGroup);

    const pushArm = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 0.75), darkTrimMat);
    pushArm.position.set(0, 0.46, hL + 0.22);
    bodyGroup.add(pushArm);
    for (const bx of [-0.62, 0.62]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 10), darkTrimMat);
      base.position.set(bx, H + 0.06, 0.95);
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 12), bx > 0 ? turnLeftMat : turnRightMat);
      beacon.position.set(bx, H + 0.18, 0.95);
      bodyGroup.add(base, beacon);
    }
  } else {
    // 3. SCULPTED COUPES, SEDANS, CROSSOVERS, PICKUP TRUCKS, HATCHES, SPRINTER VANS, LIMOS & AAPD/SWAT CRUISERS
    const variant = variantOverride || spec.bodyStyle;
    const isPickup = variant === 'pickup';
    const isCoupe = variant === 'coupe';
    const isCrossover = variant === 'crossover' || variant === 'police_suv';
    const isSprinter = variant === 'sprinter';
    const isSwat = variant === 'swat';
    const isLimo = variant === 'limo';
    const isHatch = variant === 'hatch';

    let lowerPts;
    let cabinPts;
    let cabinWidthRatio = 0.79;

    if (isCoupe) {
      // Smooth curved fastback sports/muscle coupe silhouette
      lowerPts = [
        [-hL + 0.08, 0.35],
        [-hL - 0.05, 0.48, -hL + 0.04, 0.78],
        [-hL + 0.18, 0.98, -0.55, 0.95],
        [0.85, 0.93],
        [hL - 0.55, 0.90, hL - 0.10, 0.72],
        [hL + 0.06, 0.52, hL + 0.04, 0.34],
      ];
      cabinPts = [
        [-hL + 0.36, 0.92],
        [-1.15, H + 0.02, -0.45, H + 0.05],
        [0.42, H + 0.03],
        [0.92, H - 0.08, 1.36, 0.88],
      ];
      cabinWidthRatio = 0.76;
    } else if (isPickup) {
      // Rugged 4x4 Crew-Cab Pickup Truck with bold hood, 4-door crew cab & open recessed cargo bed!
      lowerPts = [
        [-hL + 0.05, 0.44],
        [-hL + 0.02, 1.08],
        [-0.78, 1.08],
        [-0.78, 0.70],        // recessed cargo bed step
        [-0.72, 1.06],
        [hL - 1.25, 1.05],
        [hL - 0.18, 1.02, hL - 0.04, 0.88],
        [hL + 0.04, 0.44],
      ];
      cabinPts = [
        [-0.76, 1.04],        // vertical crew-cab rear window wall
        [-0.70, H + 0.10],
        [0.58, H + 0.10],
        [0.95, H - 0.02, 1.28, 1.02],
      ];
      cabinWidthRatio = 0.84;
    } else if (isCrossover) {
      // Sculpted Modern AWD Crossover / Ford Explorer Interceptor SUV
      lowerPts = [
        [-hL + 0.06, 0.42],
        [-hL - 0.02, 0.74, -hL + 0.08, 1.06],
        [0.95, 1.03],
        [hL - 0.42, 1.00, hL - 0.10, 0.88],
        [hL + 0.03, 0.42],
      ];
      cabinPts = [
        [-hL + 0.20, 1.04],
        [-hL + 0.42, H + 0.04, -hL + 0.72, H + 0.05],
        [0.64, H + 0.04],
        [1.05, H - 0.06, 1.44, 0.99],
      ];
      cabinWidthRatio = 0.83;
    } else if (isHatch) {
      // Nimble Two-Box Sport Hot-Hatchback
      lowerPts = [
        [-hL + 0.06, 0.37],
        [-hL - 0.02, 0.68, -hL + 0.10, 0.98],
        [0.85, 0.93],
        [hL - 0.45, 0.90, hL - 0.08, 0.74],
        [hL + 0.02, 0.36],
      ];
      cabinPts = [
        [-hL + 0.16, 0.96],
        [-hL + 0.38, H + 0.05, -0.45, H + 0.05],
        [0.48, H + 0.03],
        [0.88, H - 0.06, 1.24, 0.89],
      ];
      cabinWidthRatio = 0.81;
    } else if (isSprinter) {
      // Smooth High-Roof Euro Sprinter Delivery Van
      lowerPts = [
        [-hL + 0.04, 0.42],
        [-hL, 1.18],
        [hL - 1.28, 1.14],
        [hL - 0.35, 1.08, hL - 0.08, 0.86],
        [hL + 0.02, 0.42],
      ];
      cabinPts = [
        [-hL + 0.04, 1.15],
        [-hL + 0.08, H + 0.02, -hL + 0.32, H + 0.04],
        [1.02, H + 0.03],
        [1.48, H - 0.12, 1.94, 1.08],
      ];
      cabinWidthRatio = 0.90;
    } else if (isSwat) {
      // Faceted Ballistic BearCat SWAT Tactical Truck
      lowerPts = [
        [-hL, 0.52],
        [-hL, 1.38],
        [hL - 1.45, 1.32],
        [hL - 0.10, 1.16],
        [hL + 0.08, 0.52],
      ];
      cabinPts = [
        [-hL + 0.10, 1.34],
        [-hL + 0.28, H],
        [0.95, H],
        [1.66, 1.30],
      ];
      cabinWidthRatio = 0.88;
    } else if (isLimo) {
      // Regal Executive Stretch Limousine
      lowerPts = [
        [-hL + 0.08, 0.38],
        [-hL - 0.02, 0.68, -hL + 0.16, 0.96],
        [hL - 1.55, 0.94],
        [hL - 0.35, 0.92, hL - 0.08, 0.80],
        [hL + 0.02, 0.38],
      ];
      cabinPts = [
        [-hL + 0.92, 0.94],
        [-hL + 1.45, H + 0.03, -hL + 1.85, H + 0.03],
        [1.65, H + 0.03],
        [2.15, H - 0.05, 2.66, 0.91],
      ];
      cabinWidthRatio = 0.81;
    } else {
      // Default 'sedan': Curved Modern Aero Sport Sedan
      lowerPts = [
        [-hL + 0.08, 0.37],
        [-hL - 0.04, 0.66, -hL + 0.14, 0.96],
        [0.75, 0.92],
        [hL - 0.48, 0.89, hL - 0.10, 0.72],
        [hL + 0.04, 0.36],
      ];
      cabinPts = [
        [-hL + 0.34, 0.93],
        [-1.05, H + 0.04, -0.45, H + 0.05],
        [0.48, H + 0.03],
        [0.95, H - 0.06, 1.36, 0.88],
      ];
      cabinWidthRatio = 0.79;
    }

    // Lower sculpted fender & body hull (keep open cargo bed cutout on Pickup!)
    if (isPickup) {
      const cabLowerPts = [
        [-0.82, 0.44],
        [-0.82, 1.08],
        [hL - 1.15, 1.05],
        [hL - 0.18, 1.02, hL - 0.04, 0.88],
        [hL + 0.04, 0.44],
      ];
      const cabLower = new THREE.Mesh(extrudeSideProfile(cabLowerPts, W, 0.12), paintMat);
      cabLower.castShadow = true;
      cabLower.receiveShadow = true;
      bodyGroup.add(cabLower);

      // Open 3D Pickup Cargo Bed: dark spray-in bedliner floor, left/right painted bed walls, tailgate & sport chase rack!
      const bedLen = hL - 0.78;
      const bedCenterZ = (-hL - 0.78) * 0.5;
      const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.24, bedLen), matteCladdingMat);
      bedFloor.position.set(0, 0.56, bedCenterZ);
      bodyGroup.add(bedFloor);

      for (const sx of [-1, 1]) {
        const bedWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.64, bedLen + 0.04), paintMat);
        bedWall.position.set(sx * (W * 0.5 - 0.08), 0.76, bedCenterZ);
        bedWall.castShadow = true;
        const railCap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, bedLen + 0.04), matteCladdingMat);
        railCap.position.set(sx * (W * 0.5 - 0.08), 1.09, bedCenterZ);
        const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 8), darkTrimMat);
        rackBar.position.set(sx * (W * 0.36), 1.32, -1.02);
        rackBar.rotation.x = 0.42;
        bodyGroup.add(bedWall, railCap, rackBar);
      }
      const rackCross = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, W * 0.78, 8), darkTrimMat);
      rackCross.rotation.z = Math.PI / 2;
      rackCross.position.set(0, 1.58, -0.84);
      const tailgate = new THREE.Mesh(new THREE.BoxGeometry(W * 0.86, 0.62, 0.12), paintMat);
      tailgate.position.set(0, 0.76, -hL + 0.06);
      const tgHandle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.04), darkTrimMat);
      tgHandle.position.set(0, 0.96, -hL - 0.01);
      bodyGroup.add(rackCross, tailgate, tgHandle);
    } else {
      const lowerHull = new THREE.Mesh(extrudeSideProfile(lowerPts, W, isSwat ? 0.06 : 0.085), paintMat);
      lowerHull.castShadow = true;
      lowerHull.receiveShadow = true;
      bodyGroup.add(lowerHull);
    }

    // Sculpted center hood power-bulge / crease for non-flat automotive hood reflections
    if (!isSprinter) {
      const hoodBulgeMat = isHatch ? paintMat : paintMat;
      const hoodZ = isLimo ? hL - 1.05 : hL - 0.72;
      const hoodY = isPickup || isSwat ? 1.05 : isCrossover ? 1.00 : 0.88;
      const bulge = new THREE.Mesh(new THREE.BoxGeometry(W * 0.48, 0.055, isLimo ? 1.55 : 1.05), hoodBulgeMat);
      bulge.position.set(0, hoodY, hoodZ);
      bulge.rotation.x = isCoupe || variant === 'sedan' ? 0.10 : 0.05;
      bodyGroup.add(bulge);
    }

    // Authentic AAPD Interceptor Black-and-White Pursuit Livery + Door Shield Graphics!
    if (variant === 'police_suv') {
      const whiteDoorMat = createCarPaintMaterial(0xf8fafc);
      const doorWrap = new THREE.Mesh(new THREE.BoxGeometry(W + 0.024, 0.60, L * 0.44), whiteDoorMat);
      doorWrap.position.set(0, 0.75, -0.04);
      bodyGroup.add(doorWrap);

      const aapdMat = getCachedVehicleDecalMat('aapd_door');
      for (const sx of [-1, 1]) {
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.42, 0.56), aapdMat);
        decal.position.set(sx * (W * 0.5 + 0.016), 0.75, -0.04);
        decal.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        bodyGroup.add(decal);
      }
    }

    // Upper cabin greenhouse (body-colored or contrast pillars + PBR clearcoat glass + 3D interior silhouette!)
    const cabW = W * cabinWidthRatio;
    const cabinPaint = variant === 'police_suv'
      ? createCarPaintMaterial(0xf8fafc)
      : isHatch
        ? darkTrimMat
        : paintMat;
    const cabinShell = new THREE.Mesh(extrudeSideProfile(cabinPts, cabW, isSwat ? 0.05 : 0.065), cabinPaint);
    cabinShell.castShadow = true;
    bodyGroup.add(cabinShell);

    // Subtle 3D Interior Cabin Silhouette (dashboard cowl, steering wheel & twin front headrest seats visible behind glass)
    if (!isSprinter && !isSwat) {
      const dashZ = isLimo ? 2.15 : 0.96;
      const dash = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.82, 0.24, 0.42), interiorCabinMat);
      dash.position.set(0, 0.98, dashZ);
      const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 12), darkTrimMat);
      steerWheel.position.set(cabW * 0.22, 1.06, dashZ - 0.22);
      steerWheel.rotation.x = -0.35;
      bodyGroup.add(dash, steerWheel);
      for (const sx of [-cabW * 0.22, cabW * 0.22]) {
        const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.12), interiorCabinMat);
        headrest.position.set(sx, 1.18, dashZ - 0.72);
        bodyGroup.add(headrest);
      }
    }

    // Recessed Side Windows + Blackout B-Pillar Divider + Raked Front/Rear PBR Windshields
    const rawCabinCorners = [
      cabinPts[0],
      cabinPts[1].length === 4 ? [cabinPts[1][2], cabinPts[1][3]] : cabinPts[1],
      cabinPts[2],
      cabinPts[3].length === 4 ? [cabinPts[3][2], cabinPts[3][3]] : cabinPts[3],
    ];
    if (!isSprinter) {
      const sideWinPts = rawCabinCorners.map(([z, y], idx) => [
        z + (idx === 0 ? 0.15 : idx === 3 ? -0.15 : 0),
        idx === 0 || idx === 3 ? y + 0.05 : y - 0.065,
      ]);
      const sideGlass = new THREE.Mesh(extrudeSideProfile(sideWinPts, cabW + 0.032, 0.025), tintedGlassMat);
      bodyGroup.add(sideGlass);

      // Crisp B-pillar vertical divider on side glass (plus multi-pillar mullions on Stretch Limo!)
      const pillarZs = isLimo ? [-1.6, -0.3, 1.0] : [isCoupe ? -0.12 : 0.08];
      for (const pz of pillarZs) {
        const bPillar = new THREE.Mesh(new THREE.BoxGeometry(cabW + 0.042, (H - 0.96) * 0.86, 0.09), darkTrimMat);
        bPillar.position.set(0, (H + 0.96) * 0.5 - 0.02, pz);
        bodyGroup.add(bPillar);
      }
    } else {
      // Sprinter cab front door windows only (solid paneled cargo rear)
      const vanCabWin = new THREE.Mesh(
        extrudeSideProfile([[0.55, 1.14], [0.58, H - 0.16], [1.05, H - 0.14], [1.78, 1.12]], cabW + 0.03, 0.02),
        tintedGlassMat
      );
      bodyGroup.add(vanCabWin);
    }

    // Preserve exact Bezier windshield/backglass curvature from cabinPts, offset proud (+0.076m) across center 84% width so A/C-pillars frame dark reflective PBR glass!
    const shieldPts = cabinPts.map((pt, idx) => {
      const zOff = idx >= 2 ? 0.076 : -0.076;
      const isTop = idx === 1 || idx === 2;
      if (pt.length === 4) {
        return [
          pt[0] + zOff,
          pt[1] + (isTop ? -0.055 : -0.035),
          pt[2] + zOff,
          pt[3] + (isTop ? -0.055 : 0.042),
        ];
      }
      return [pt[0] + zOff, pt[1] + (isTop ? -0.055 : 0.042)];
    });
    const frontRearGlass = new THREE.Mesh(
      extrudeSideProfile(shieldPts, cabW * 0.84, 0.018),
      windshieldGlassMat
    );
    bodyGroup.add(frontRearGlass);

    // Panoramic tinted glass roof panel on Sedans & Limos
    if (variant === 'sedan' || isLimo) {
      const roofGlass = new THREE.Mesh(
        new THREE.BoxGeometry(cabW * 0.78, 0.035, isLimo ? 1.45 : 0.88),
        tintedGlassMat
      );
      roofGlass.position.set(0, H + 0.042, isLimo ? 0.45 : -0.04);
      bodyGroup.add(roofGlass);
    }

    // Door Seams & Sculpted Door Handles along Left & Right Flanks
    const doorHandleMat = isLimo || variant === 'sedan' ? chromeMat : darkTrimMat;
    const handleZs = isCoupe ? [-0.15] : isSprinter ? [0.85, -0.35] : isLimo ? [1.25, -2.15] : [0.32, -0.58];
    const handleY = isSprinter || isSwat ? 1.12 : isPickup || isCrossover ? 0.94 : 0.84;
    for (const sx of [-1, 1]) {
      // Recessed door shutline seam
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.50, 0.022), darkTrimMat);
      seam.position.set(sx * (W * 0.5 + 0.006), handleY - 0.14, isCoupe ? -0.35 : 0.05);
      bodyGroup.add(seam);
      for (const hz of handleZs) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.042, 0.15), doorHandleMat);
        handle.position.set(sx * (W * 0.5 + 0.012), handleY, hz);
        bodyGroup.add(handle);
      }
    }

    // Sprinter Delivery Van: Zingerman's graphics, sliding cargo track, rear split barn doors & aluminum roof rack!
    if (isSprinter) {
      const signMat = getCachedVehicleDecalMat('zingermans_side');
      for (const side of [-1, 1]) {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.84), signMat);
        panel.position.set(side * (cabW / 2 + 0.022), 1.84, -0.52);
        panel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        bodyGroup.add(panel);
      }
      const slideTrack = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 1.85), darkTrimMat);
      slideTrack.position.set(-W * 0.5 - 0.01, 1.24, -0.65);
      const rearDoorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.95, 0.03), darkTrimMat);
      rearDoorSeam.position.set(0, 1.55, -hL - 0.01);
      bodyGroup.add(slideTrack, rearDoorSeam);
      for (const wx of [-0.46, 0.46]) {
        const barnWin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.04), tintedGlassMat);
        barnWin.position.set(wx, 2.02, -hL - 0.01);
        bodyGroup.add(barnWin);
      }
      for (const rz of [-1.85, -0.55, 0.75]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.92, 0.06, 0.09), silverAlloyMat);
        bar.position.set(0, H + 0.09, rz);
        bodyGroup.add(bar);
      }
      for (const sx of [-1, 1]) {
        const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 2.85), silverAlloyMat);
        sideRail.position.set(sx * cabW * 0.44, H + 0.09, -0.55);
        bodyGroup.add(sideRail);
      }
    }

    // Crossover SUV: Raised silver roof rails, crossbars, rear tailgate spoiler & silver skid plates!
    if (variant === 'crossover') {
      for (const sx of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.085, L * 0.52), silverAlloyMat);
        rail.position.set(sx * (cabW * 0.43), H + 0.08, -0.24);
        bodyGroup.add(rail);
      }
      for (const cz of [-0.85, 0.25]) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.86, 0.04, 0.08), darkTrimMat);
        cross.position.set(0, H + 0.11, cz);
        bodyGroup.add(cross);
      }
      const suvSpoiler = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.88, 0.06, 0.26), paintMat);
      suvSpoiler.position.set(0, H + 0.03, -hL + 0.42);
      const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, 0.10, 0.14), silverAlloyMat);
      frontSkid.position.set(0, 0.40, hL + 0.01);
      bodyGroup.add(suvSpoiler, frontSkid);
    }

    // Hot-Hatch: Contrast rear roof rally wing; Sedan: Subtle trunk lip spoiler; Limo: Gold coachline & hood ornament
    if (isHatch) {
      const hatchWing = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.92, 0.065, 0.30), darkTrimMat);
      hatchWing.position.set(0, H + 0.05, -hL + 0.34);
      hatchWing.rotation.x = 0.14;
      bodyGroup.add(hatchWing);
    } else if (variant === 'sedan') {
      const lipSpoiler = new THREE.Mesh(new THREE.BoxGeometry(W * 0.78, 0.045, 0.14), darkTrimMat);
      lipSpoiler.position.set(0, 0.97, -hL + 0.12);
      lipSpoiler.rotation.x = 0.18;
      bodyGroup.add(lipSpoiler);
    } else if (isLimo) {
      const pinstripeMat = createCarPaintMaterial(0xffcb05);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.025, 0.035, L * 0.92), pinstripeMat);
      stripe.position.set(0, 0.88, 0);
      const hoodOrn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.11, 6), chromeMat);
      hoodOrn.position.set(0, 0.92, hL - 0.14);
      bodyGroup.add(stripe, hoodOrn);
    }

    // SWAT BearCat: Rooftop circular tactical turret hatch, armored windshield divider, side steps & SWAT signage
    if (isSwat) {
      const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.14, 16), darkTrimMat);
      turretRing.position.set(0, H + 0.06, -0.25);
      const shieldDiv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.12), paintMat);
      shieldDiv.position.set(0, 1.98, 1.32);
      shieldDiv.rotation.x = -0.52;
      bodyGroup.add(turretRing, shieldDiv);
      const swatMat = getCachedVehicleDecalMat('swat_side');
      for (const sx of [-1, 1]) {
        const stepBoard = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.07, L * 0.62), silverAlloyMat);
        stepBoard.position.set(sx * (W * 0.5 + 0.06), 0.46, -0.15);
        const swatSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), swatMat);
        swatSign.position.set(sx * (cabW * 0.5 + 0.02), 1.96, -0.55);
        swatSign.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        bodyGroup.add(stepBoard, swatSign);
      }
    }

    // Sports / Muscle Coupes (Differentiating Wolverine GT Dark Horse vs Scarlet Rival GT!)
    if (isCoupe) {
      const stripeHex = spec.stripeColor || 0xffcb05;
      const stripeMat = createCarPaintMaterial(stripeHex);
      for (const sx of [-0.23, 0.23]) {
        const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 1.55), stripeMat);
        hoodStripe.position.set(sx, 0.93, hL - 0.95);
        hoodStripe.rotation.x = 0.09;
        const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 1.05), stripeMat);
        roofStripe.position.set(sx, H + 0.05, -0.05);
        bodyGroup.add(hoodStripe, roofStripe);
      }
      // Sculpted hood air-extractor scoop + front carbon splitter + corner dive canards
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.09, 0.82), darkTrimMat);
      scoop.position.set(0, 0.94, hL - 1.12);
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.065, 0.48), darkTrimMat);
      splitter.position.set(0, 0.33, hL - 0.08);
      bodyGroup.add(scoop, splitter);

      if (spec.id === 'buckeye_car') {
        // Rival muscle car: aggressive rear fastback window louvers + wide ducktail spoiler
        for (let lv = 0; lv < 3; lv++) {
          const louver = new THREE.Mesh(new THREE.BoxGeometry(cabW * 0.82, 0.03, 0.16), darkTrimMat);
          louver.position.set(0, 1.28 - lv * 0.11, -0.82 - lv * 0.32);
          louver.rotation.x = 0.32;
          bodyGroup.add(louver);
        }
        const ducktail = new THREE.Mesh(new THREE.BoxGeometry(W * 0.92, 0.14, 0.22), darkTrimMat);
        ducktail.position.set(0, 1.02, -hL + 0.14);
        ducktail.rotation.x = -0.35;
        bodyGroup.add(ducktail);
      } else {
        // Wolverine GT Dark Horse: Gooseneck pedestal GT wing with endplates
        for (const sx of [-0.56, 0.56]) {
          const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.24), darkTrimMat);
          strut.position.set(sx, 1.06, -hL + 0.28);
          bodyGroup.add(strut);
        }
        const airfoil = new THREE.Mesh(new THREE.BoxGeometry(W * 0.95, 0.065, 0.36), stripeMat);
        airfoil.position.set(0, 1.21, -hL + 0.24);
        airfoil.rotation.x = 0.10;
        for (const sx of [-W * 0.48, W * 0.48]) {
          const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.40), darkTrimMat);
          endplate.position.set(sx, 1.20, -hL + 0.24);
          bodyGroup.add(endplate);
        }
        bodyGroup.add(airfoil);
      }
    }

    // Recessed Front Radiator Grille, Slats/Honeycomb, Lower Air Dam & Corner Intakes
    const grilleH = isLimo || isSwat || isPickup ? 0.42 : 0.30;
    const grilleY = isCoupe ? 0.60 : isPickup || isSwat ? 0.78 : 0.68;
    const surroundMat = isLimo || isPickup || isSprinter ? chromeMat : darkTrimMat;
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(W * 0.56, grilleH + 0.06, 0.09), surroundMat);
    grilleFrame.position.set(0, grilleY, hL - 0.01);
    const grilleInsert = new THREE.Mesh(new THREE.BoxGeometry(W * 0.51, grilleH, 0.11), darkTrimMat);
    grilleInsert.position.set(0, grilleY, hL);
    const emblemBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.48, 0.035, 0.12), chromeMat);
    emblemBar.position.set(0, grilleY + 0.02, hL + 0.005);
    const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.12, 0.10), darkTrimMat);
    lowerIntake.position.set(0, 0.42, hL - 0.01);
    bodyGroup.add(grilleFrame, grilleInsert, emblemBar, lowerIntake);

    for (const sx of [-1, 1]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(W * 0.15, 0.14, 0.10), darkTrimMat);
      vent.position.set(sx * W * 0.36, 0.45, hL - 0.015);
      bodyGroup.add(vent);
    }

    // Police Tubular PIT Push Bumper, Headlight Guards, A-Pillar Searchlight & Roof Antennas
    if (spec.isPolice) {
      for (const bx of [-0.34, 0.34]) {
        const upright = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.24), darkTrimMat);
        upright.position.set(bx, 0.66, hL + 0.11);
        bodyGroup.add(upright);
      }
      for (const by of [0.52, 0.82]) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(W * 0.62, 0.075, 0.22), darkTrimMat);
        cross.position.set(0, by, hL + 0.13);
        bodyGroup.add(cross);
      }
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 12), chromeMat);
      spot.rotation.x = Math.PI / 2;
      spot.position.set(cabW * 0.52, 1.24, 1.06);
      const spotLens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 10), headlightMat);
      spotLens.position.set(cabW * 0.52, 1.24, 1.155);
      const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), darkTrimMat);
      sharkFin.position.set(0, H + 0.09, -1.05);
      bodyGroup.add(spot, spotLens, sharkFin);
    }

    // Aerodynamic Side Wing Mirrors (with chrome glass insert & turn-signal repeater) + Lower Rocker Skirts
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.025, 0.10, L * 0.56), matteCladdingMat);
    skirt.position.set(0, 0.40, 0);
    bodyGroup.add(skirt);

    for (const sx of [-1, 1]) {
      const mirrorZ = isLimo ? 2.12 : isSprinter ? 1.45 : 0.90;
      const mirrorY = isSprinter || isSwat ? 1.32 : isPickup || isCrossover ? 1.08 : 0.98;
      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.07), darkTrimMat);
      stalk.position.set(sx * (cabW * 0.5 + 0.05), mirrorY, mirrorZ);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.125, 0.14), isSprinter || isSwat ? darkTrimMat : paintMat);
      cap.position.set(sx * (cabW * 0.5 + 0.14), mirrorY + 0.025, mirrorZ - 0.025);
      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.10), chromeMat);
      mirrorGlass.position.set(sx * (cabW * 0.5 + 0.14), mirrorY + 0.025, mirrorZ - 0.098);
      mirrorGlass.rotation.y = Math.PI;
      const repeater = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.022, 0.03),
        sx > 0 ? turnLeftMat : turnRightMat
      );
      repeater.position.set(sx * (cabW * 0.5 + 0.15), mirrorY + 0.025, mirrorZ + 0.035);
      bodyGroup.add(stalk, cap, mirrorGlass, repeater);
    }

    // Rear Multi-Fin Diffuser / Step Bumper, Twin/Quad Chrome Exhaust Tips & Michigan License Plate!
    const rearBumperMat = isPickup ? chromeMat : matteCladdingMat;
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.16, 0.14), rearBumperMat);
    diffuser.position.set(0, 0.42, -hL + 0.02);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.19), getCachedVehicleDecalMat('mich_plate'));
    plate.position.set(0, isPickup ? 0.43 : 0.64, -hL - 0.055);
    plate.rotation.y = Math.PI;
    plateMesh = plate;
    bodyGroup.add(diffuser, plate);

    const pipeOffsets = isCoupe ? [-W * 0.32, -W * 0.23, W * 0.23, W * 0.32] : isHatch ? [-0.14, 0.14] : [-W * 0.28, W * 0.28];
    for (const px of pipeOffsets) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.22, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(px, 0.39, -hL - 0.03);
      bodyGroup.add(pipe);
    }

    // 3D Flared Fender Wheel Arches on Left & Right Flanks!
    const archMat = isCrossover || isPickup || isSwat || isSprinter ? matteCladdingMat : paintMat;
    const archGeo = getWheelArchGeom(wr);
    for (const wz of [frontZ, rearZ]) {
      for (const sx of [-1, 1]) {
        const arch = new THREE.Mesh(archGeo, archMat);
        arch.scale.set(1.06, 1.02, 1.38);
        arch.rotation.y = Math.PI / 2;
        arch.position.set(sx * (W * 0.485), wr + 0.02, wz);
        bodyGroup.add(arch);
      }
    }
  }

  // 4. RECESSED PROJECTOR HEADLIGHTS, GLOWING LED TAILLIGHTS/BRAKES & BLINKING TURN/HAZARD ACCENTS
  const hlY = spec.bodyStyle === 'bus' ? 0.90 : spec.id === 'snowplow' ? 0.92 : spec.bodyStyle === 'coupe' ? 0.67 : 0.75;
  const hlZ = spec.id === 'snowplow' ? hL - 0.01 : hL - 0.01;
  for (const sx of [-1, 1]) {
    // Dark recessed projector bucket + glowing xenon/LED projector + DRL eyebrow + clear polycarbonate lens cover
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(W * 0.23, 0.18, 0.11), darkTrimMat);
    bezel.position.set(sx * W * 0.34, hlY, hlZ - 0.01);
    bezel.rotation.y = sx * 0.14;

    const hlCore = new THREE.Mesh(new THREE.BoxGeometry(W * 0.19, 0.11, 0.12), headlightMat);
    hlCore.position.set(sx * W * 0.34, hlY - 0.01, hlZ);
    hlCore.rotation.y = sx * 0.14;

    const drlBrow = new THREE.Mesh(new THREE.BoxGeometry(W * 0.21, 0.032, 0.13), drlHeadlightMat);
    drlBrow.position.set(sx * W * 0.34, hlY + 0.062, hlZ + 0.005);
    drlBrow.rotation.y = sx * 0.14;

    const lens = new THREE.Mesh(new THREE.BoxGeometry(W * 0.22, 0.17, 0.03), clearLensCoverMat);
    lens.position.set(sx * W * 0.34, hlY, hlZ + 0.055);
    lens.rotation.y = sx * 0.14;

    const turnFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.055, 0.12),
      sx > 0 ? turnLeftMat : turnRightMat
    );
    turnFront.position.set(sx * W * 0.43, hlY - 0.08, hlZ - 0.01);
    bodyGroup.add(bezel, hlCore, drlBrow, lens, turnFront);
  }

  // Full-width sculpted LED taillight blade (running light) + twin outer high-output brake clusters + turn & reverse lamps
  const tlY = spec.bodyStyle === 'bus' ? 0.98 : spec.id === 'snowplow' ? 0.88 : 0.84;
  const ledBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 0.075, 0.09), tailRunMat);
  ledBar.position.set(0, tlY + 0.03, -hL - 0.01);
  bodyGroup.add(ledBar);

  for (const sx of [-1, 1]) {
    const tlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.21, 0.09), darkTrimMat);
    tlBezel.position.set(sx * W * 0.34, tlY - 0.02, -hL - 0.005);
    const tlCluster = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.11), brakeMat);
    tlCluster.position.set(sx * W * 0.34, tlY, -hL - 0.015);
    const turnRear = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.055, 0.115),
      sx > 0 ? turnLeftMat : turnRightMat
    );
    turnRear.position.set(sx * W * 0.40, tlY - 0.10, -hL - 0.016);
    const revLight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.115), reverseMat);
    revLight.position.set(sx * W * 0.25, tlY - 0.10, -hL - 0.016);
    bodyGroup.add(tlBezel, tlCluster, turnRear, revLight);
  }

  // 5. DETAILED STEERABLE & SPINNING WHEELS WITH STATIONARY BRAKE CALIPERS
  const ww = spec.bodyStyle === 'bus' || spec.bodyStyle === 'swat' ? 0.36 : 0.28;
  const wheelStyle = spec.id === 'police'
    ? 'police'
    : spec.bodyStyle === 'bus' || spec.bodyStyle === 'swat' || spec.bodyStyle === 'sprinter' || variantOverride === 'pickup'
      ? 'heavy'
      : spec.bodyStyle === 'coupe'
        ? 'sport'
        : 'modern';
  const caliperColor = spec.id === 'wolverine_gt' ? 0xffcb05 : spec.bodyStyle === 'coupe' ? 0xdc2626 : 0x3b82f6;

  // Dark recessed wheel well liners on bodyGroup
  for (const wz of [frontZ, rearZ]) {
    const well = new THREE.Mesh(
      new THREE.CylinderGeometry(wr + 0.065, wr + 0.065, W - 0.04, 16),
      darkTrimMat
    );
    well.rotation.z = Math.PI / 2;
    well.position.set(0, wr + 0.02, wz);
    bodyGroup.add(well);
  }

  const fl = buildAlloyWheel(wr, ww, spec.rimColor, wheelStyle, caliperColor);
  fl.steerPivot.position.set(trackX, wr, frontZ);
  root.add(fl.steerPivot);

  const fr = buildAlloyWheel(wr, ww, spec.rimColor, wheelStyle, caliperColor);
  fr.steerPivot.position.set(-trackX, wr, frontZ);
  root.add(fr.steerPivot);

  const rl = buildAlloyWheel(wr, ww, spec.rimColor, wheelStyle, caliperColor);
  rl.steerPivot.position.set(trackX, wr, rearZ);
  root.add(rl.steerPivot);

  const rr = buildAlloyWheel(wr, ww, spec.rimColor, wheelStyle, caliperColor);
  rr.steerPivot.position.set(-trackX, wr, rearZ);
  root.add(rr.steerPivot);

  wheels.flSteer = fl.steerPivot;
  wheels.frSteer = fr.steerPivot;
  wheels.spinners.push(fl.spinGroup, fr.spinGroup, rl.spinGroup, rr.spinGroup);

  // 6. DETAILED V-WING VALOR AAPD LED LIGHTBAR + CLEAR DOME + TAKEDOWNS + GRILLE & REAR STROBES
  let lightRed = null;
  let lightBlue = null;
  let policePointLight = null;
  if (spec.isPolice) {
    const barY = H + 0.11;
    // Roof mounting feet & center chassisspine
    for (const fx of [-W * 0.30, W * 0.30]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 0.22), darkTrimMat);
      foot.position.set(fx, barY - 0.05, 0.15);
      bodyGroup.add(foot);
    }
    const baseMount = new THREE.Mesh(new THREE.BoxGeometry(W * 0.68, 0.045, 0.30), darkTrimMat);
    baseMount.position.set(0, barY - 0.015, 0.15);
    // Clear polycarbonate aerodynamic outer dome + white center takedown LEDs
    const outerDome = new THREE.Mesh(new THREE.BoxGeometry(W * 0.70, 0.115, 0.32), clearLensCoverMat);
    outerDome.position.set(0, barY + 0.035, 0.15);
    const takedown = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.06), headlightMat);
    takedown.position.set(0, barY + 0.035, 0.30);
    bodyGroup.add(baseMount, outerDome, takedown);

    const redMat = new THREE.MeshStandardMaterial({
      color: 0xff1744,
      emissive: 0xff1744,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.4,
      roughness: 0.2,
    });

    lightRed = new THREE.Group();
    const rPod1 = new THREE.Mesh(new THREE.BoxGeometry(W * 0.14, 0.085, 0.24), redMat);
    rPod1.position.set(W * 0.12, barY + 0.035, 0.18);
    rPod1.rotation.y = -0.16;
    const rPod2 = new THREE.Mesh(new THREE.BoxGeometry(W * 0.15, 0.085, 0.24), redMat);
    rPod2.position.set(W * 0.25, barY + 0.035, 0.13);
    rPod2.rotation.y = -0.22;
    const rGrille = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.06), redMat);
    rGrille.position.set(0.22, 0.82, hL + 0.24);
    const rRear = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), redMat);
    rRear.position.set(0.26, H - 0.12, -hL + 0.24);
    lightRed.add(rPod1, rPod2, rGrille, rRear);
    lightRed.userData.mat = redMat;
    bodyGroup.add(lightRed);

    lightBlue = new THREE.Group();
    const bPod1 = new THREE.Mesh(new THREE.BoxGeometry(W * 0.14, 0.085, 0.24), blueMat);
    bPod1.position.set(-W * 0.12, barY + 0.035, 0.18);
    bPod1.rotation.y = 0.16;
    const bPod2 = new THREE.Mesh(new THREE.BoxGeometry(W * 0.15, 0.085, 0.24), blueMat);
    bPod2.position.set(-W * 0.25, barY + 0.035, 0.13);
    bPod2.rotation.y = 0.22;
    const bGrille = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.06), blueMat);
    bGrille.position.set(-0.22, 0.82, hL + 0.24);
    const bRear = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), blueMat);
    bRear.position.set(-0.26, H - 0.12, -hL + 0.24);
    lightBlue.add(bPod1, bPod2, bGrille, bRear);
    lightBlue.userData.mat = blueMat;
    bodyGroup.add(lightBlue);

    if (THREE.PointLight) {
      policePointLight = new THREE.PointLight(0xff1744, 0, 26);
      policePointLight.position.set(0, barY + 0.6, 0.15);
      policePointLight.visible = false;
      bodyGroup.add(policePointLight);
    }
  }

  return {
    group: root,
    bodyGroup,
    paintMat,
    wheels,
    contactShadow,
    plateMesh,
    headlightMat,
    tailRunMat,
    brakeMat,
    reverseMat,
    turnLeftMat,
    turnRightMat,
    lightRed,
    lightBlue,
    policePointLight,
  };
}

export class VehicleManager {
  constructor(scene, world, audio, onToast) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.onToast = onToast;
    this.vehicles = [];
    this.particles = [];
    this.skids = [];
    this.particleGroup = new THREE.Group();
    scene.add(this.particleGroup);

    this.weatherGrip = 1.0;
    this.weatherMode = 'clear';
    this.targetAmbientTraffic = 64;
    this.trafficStreamTimer = 0;
    this.parkingLotMgr = null;
    this.pedMgr = null;
    this.aiClock = 0;
    this.stopQueues = new Map();

    // Real-time projected headlight spotlight & soft translucent beam cones for the player's active vehicle!
    this.playerHeadlight = THREE.SpotLight
      ? new THREE.SpotLight(0xfffbeb, 0, 58, Math.PI / 4.2, 0.45, 1.2)
      : null;
    if (this.playerHeadlight) {
      this.playerHeadlight.visible = false;
      scene.add(this.playerHeadlight);
      scene.add(this.playerHeadlight.target);
    }
    this.playerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.playerBeamGroup = new THREE.Group();
    const beamGeo = new THREE.ConeGeometry(2.15, 13.5, 12, 1, true);
    beamGeo.rotateX(-Math.PI / 2);
    beamGeo.translate(0, 0, 6.75);
    for (const sx of [-0.62, 0.62]) {
      const cone = new THREE.Mesh(beamGeo, this.playerBeamMat);
      cone.position.set(sx, 0, 0);
      cone.rotation.x = 0.09;
      this.playerBeamGroup.add(cone);
    }
    this.playerBeamGroup.visible = false;
    scene.add(this.playerBeamGroup);

    this._headlightsForced = false;
    this.headlightLevel = 0;
    this.targetHeadlightLevel = 0;
    this.potholeClock = 0;
    this._lastPotholeToastAt = -10;
  }

  get headlightsForced() {
    return this._headlightsForced;
  }

  set headlightsForced(val) {
    this._headlightsForced = Boolean(val);
    this.targetHeadlightLevel = this._headlightsForced ? 1.0 : 0.0;
  }

  setHeadlightTarget(level) {
    const clamped = Math.max(0, Math.min(1, Number(level) || 0));
    this.targetHeadlightLevel = clamped;
    this._headlightsForced = clamped >= 0.45;
  }

  spawnVehicle(typeId, x, z, heading = 0, opts = {}) {
    const baseSpec = VEHICLE_TYPES[typeId] || VEHICLE_TYPES.student_car;
    let customColor = opts.color ?? null;
    let variant = opts.variant ?? null;
    let spec = baseSpec;

    if (typeId === 'student_car' && !opts.color) {
      const pick = CIVILIAN_PAINTS[Math.floor(Math.random() * CIVILIAN_PAINTS.length)];
      customColor = pick.color;
      variant = pick.variant;
      spec = { ...baseSpec, name: pick.label };
    } else if (opts.label) {
      spec = { ...baseSpec, name: opts.label };
    }

    const built = buildVehicleMesh(spec, customColor, variant);
    built.group.position.set(x, 0, z);
    built.group.rotation.y = heading;
    this.scene.add(built.group);

    const v = {
      uid: Math.random().toString(36).slice(2, 9),
      spec,
      typeId,
      mesh: built.group,
      bodyGroup: built.bodyGroup,
      paintMat: built.paintMat,
      customColor: customColor ?? baseSpec.color,
      hasWingedLivery: false,
      turboLevel: 0,
      armorLevel: 0,
      activeStuntRamp: null,
      wheels: built.wheels,
      contactShadow: built.contactShadow,
      plateMesh: built.plateMesh || null,
      customPlate: opts.customPlate || null,
      headlightMat: built.headlightMat,
      tailRunMat: built.tailRunMat,
      brakeMat: built.brakeMat,
      reverseMat: built.reverseMat,
      turnLeftMat: built.turnLeftMat,
      turnRightMat: built.turnRightMat,
      blinkerPhase: Math.random() * 6.28,
      lightRed: built.lightRed,
      lightBlue: built.lightBlue,
      policePointLight: built.policePointLight,
      x,
      y: 0,
      z,
      vy: 0,
      speed: opts.speed || 0,
      prevSpeed: opts.speed || 0,
      heading,
      steerSmooth: 0,
      bodyRoll: 0,
      bodyPitch: 0,
      isBraking: false,
      isReversing: false,
      nosActive: false,
      brakePulsePhase: 0,
      hp: opts.maxHp || spec.maxHp,
      maxHp: opts.maxHp || spec.maxHp,
      nos: 100,
      airTime: 0,
      isParked: Boolean(opts.isParked),
      hasDriver: !opts.isParked,
      isPlayerControlled: false,
      isPolice: Boolean(spec.isPolice || opts.isPolice),
      isPursuing: false,
      aiStopNode: null,
      aiStopState: 'none',
      aiStopTimer: 0,
      aiStopDuration: 1.0,
      aiWaitReason: null,
      aiControlWaitTimer: 0,
      isMissionVehicle: Boolean(opts.isMissionVehicle),
      isMissionTarget: Boolean(opts.isMissionTarget),
      persistent: Boolean(opts.persistent || opts.isMissionVehicle || opts.isMissionTarget),
      isAmbientTraffic: Boolean(opts.isAmbientTraffic),
      isParkingLotCar: Boolean(opts.isParkingLotCar),
      aiStuckTimer: 0,
      aiYieldTimer: 0,
      aiTurn: null,
      aiFromNode: opts.aiFromNode || null,
      aiToNode: opts.aiToNode || null,
      sirenPhase: Math.random() * 6.28,
      riderRig: null,
      pedalPhase: Math.random() * Math.PI * 2,
      destroyed: false,
      explodeTimer: 0,
    };

    if (typeId === 'bicycle' && v.hasDriver && !v.isParked && !v.isPlayerControlled) {
      this.attachBicycleRider(v);
    } else if (typeId === 'scooter' && v.hasDriver && !v.isParked && !v.isPlayerControlled) {
      this.attachScooterRider(v);
    }

    if (opts.customPlate && v.plateMesh) {
      this.setLicensePlate(v, opts.customPlate);
    }

    this.vehicles.push(v);
    return v;
  }

  attachBicycleRider(v) {
    if (!v || v.typeId !== 'bicycle' || v.riderRig || !v.bodyGroup) return;
    const preset = CYCLIST_PRESETS[Math.floor(Math.random() * CYCLIST_PRESETS.length)];
    const rig = buildRealisticCharacter({
      ...preset,
      heightScale: 0.96 + Math.random() * 0.06,
      buildScale: 0.95 + Math.random() * 0.08,
      includeContactShadow: false,
    });
    rig.group.scale.set(0.92, 0.92, 0.92);
    rig.group.position.set(0, 0.08, -0.30);
    applyBicycleRiderPose(rig, v.pedalPhase || 0, v.steerSmooth || 0);
    v.bodyGroup.add(rig.group);
    v.riderRig = rig;
  }

  detachBicycleRider(v) {
    if (!v || !v.riderRig) return;
    if (v.riderRig.group.parent) {
      v.riderRig.group.parent.remove(v.riderRig.group);
    }
    v.riderRig = null;
  }

  attachScooterRider(v) {
    if (!v || v.typeId !== 'scooter' || v.riderRig || !v.bodyGroup) return;
    const preset = SCOOTER_RIDER_PRESETS[Math.floor(Math.random() * SCOOTER_RIDER_PRESETS.length)];
    const rig = buildRealisticCharacter({
      ...preset,
      heightScale: 0.97 + Math.random() * 0.06,
      buildScale: 0.96 + Math.random() * 0.08,
      includeContactShadow: false,
    });
    rig.group.scale.set(0.94, 0.94, 0.94);
    rig.group.position.set(0, 0.14, -0.26);
    applyMotorcycleRiderPose(rig, v.steerSmooth || 0, v.bodyRoll || 0);
    v.bodyGroup.add(rig.group);
    v.riderRig = rig;
  }

  detachScooterRider(v) {
    this.detachBicycleRider(v);
  }

  // Maize 'n' Spray Custom Tuning Helpers (Persisted in Safehouse Garages!)
  resprayVehicle(v, colorHex) {
    if (!v || !v.paintMat) return;
    v.customColor = colorHex;
    v.paintMat.color.setHex(colorHex);
  }

  setLicensePlate(v, plateText) {
    if (!v) return null;
    const clean = sanitizeLicensePlateText(plateText);
    v.customPlate = clean;
    if (v.plateMesh) {
      v.plateMesh.material = getCustomPlateMaterial(clean);
    }
    return clean;
  }

  applyWingedLivery(v) {
    if (!v || v.hasWingedLivery || !v.bodyGroup) return;
    v.hasWingedLivery = true;
    const W = v.spec.width;
    const L = v.spec.length;
    const H = v.spec.height;
    const maizeMat = createCarPaintMaterial(0xffcb05);
    const navyMat = createCarPaintMaterial(0x00274c);

    const liv = new THREE.Group();
    // Center Michigan Winged-Helmet Racing Spine + Triple-Tip Flared Hood Wings!
    const roofSpine = new THREE.Mesh(new THREE.BoxGeometry(W * 0.20, 0.032, L * 0.68), maizeMat);
    roofSpine.position.set(0, H + 0.042, -L * 0.04);
    liv.add(roofSpine);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.34, 0.035, L * 0.24), maizeMat);
      wing.position.set(sx * W * 0.24, H * 0.68, L * 0.27);
      wing.rotation.y = sx * 0.32;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(W * 0.10, 0.040, L * 0.22), navyMat);
      trim.position.set(sx * W * 0.16, H * 0.685, L * 0.26);
      trim.rotation.y = sx * 0.32;
      liv.add(wing, trim);
    }
    v.bodyGroup.add(liv);
  }

  applyTurboUpgrade(v) {
    if (!v || v.turboLevel >= 1) return;
    v.turboLevel = 1;
    v.nos = 100;
  }

  applyHeavyArmorUpgrade(v) {
    if (!v) return;
    if (v.armorLevel < 1) {
      v.armorLevel = 1;
      v.maxHp = Math.round(v.spec.maxHp * 2.0);
    }
    v.hp = v.maxHp;
  }

  removeVehicle(v) {
    this.scene.remove(v.mesh);
    const idx = this.vehicles.indexOf(v);
    if (idx !== -1) this.vehicles.splice(idx, 1);
  }

  pickTrafficType(seed = Math.random()) {
    if (seed < 0.16) return 'blue_bus';
    if (seed < 0.26) return 'deli_van';
    if (seed < 0.39) return 'wolverine_gt';
    if (seed < 0.46) return 'scooter';
    if (seed < 0.56) return 'bicycle';
    return 'student_car';
  }

  // Shared single-source-of-truth right-hand lane offset matching src/streetscape.js markings
  // (ROAD_WIDTH = 16m, canvas W = 512px -> 32px/m, center x = 256px):
  // - '2lane'    : double yellow (±0.22m), fog line (±7.28m) -> center 3.50m (arrow 3.28m)
  // - 'bike_ave' : car lane (0.22..5.44m) -> 2.85m; green bike lane (5.44..7.40m) -> 6.60m
  // - '4lane'    : inner (0.22..3.67m) -> 2.15m; outer (3.67..7.28m) -> 5.45m
  getTrafficLaneOffset(laneStyle, typeId, laneChoice) {
    if (laneStyle === 'bike_ave') {
      if (typeId === 'bicycle') return 6.6;
      if (typeId === 'scooter') return 6.45;
      return 2.85;
    }
    if (laneStyle === '4lane') {
      if (typeId === 'bicycle') return 6.65;
      if (typeId === 'blue_bus' || typeId === 'snowplow' || laneChoice === 'outer') return 5.45;
      return 2.15;
    }
    if (typeId === 'bicycle') return 6.2;
    return 3.5;
  }

  // Right-hand lane normal for directed segment (dx, dz) in Three.js (+X East, +Z South, +Y Up):
  // forward × up = (fx, 0, fz) × (0, 1, 0) = (-fz, 0, fx).
  // Verified: N(0,-1)->E(+1,0), S(0,+1)->W(-1,0), E(+1,0)->S(0,+1), W(-1,0)->N(0,-1).
  getSegmentGeometry(fromId, toId) {
    const na = NODES[fromId];
    const nb = NODES[toId];
    if (!na || !nb) return null;
    const dx = nb.x - na.x;
    const dz = nb.z - na.z;
    const len = Math.hypot(dx, dz) || 1;
    const fx = dx / len;
    const fz = dz / len;
    const rx = -fz;
    const rz = fx;
    const edgeInfo = (ADJACENCY[fromId] || []).find((e) => e.to === toId);
    const laneStyle = edgeInfo?.road?.laneStyle || '2lane';
    return { na, nb, dx, dz, len, fx, fz, rx, rz, laneStyle };
  }

  computeRoadLaneSpawn(fromId, toId, t, type, laneChoice) {
    const seg = this.getSegmentGeometry(fromId, toId);
    if (!seg) return null;
    const laneOffset = this.getTrafficLaneOffset(seg.laneStyle, type, laneChoice);
    return {
      x: seg.na.x + seg.dx * t + seg.rx * laneOffset,
      z: seg.na.z + seg.dz * t + seg.rz * laneOffset,
      heading: Math.atan2(seg.dx, seg.dz),
    };
  }

  isSpawnSpotClear(x, z, minVehDist = 15) {
    if (isInHuronRiver(x, z)) return false;
    for (const v of this.vehicles) {
      if (Math.hypot(v.x - x, v.z - z) < minVehDist) return false;
    }
    for (const c of this.world.colliders) {
      if (x + 2.8 > c.minX && x - 2.8 < c.maxX && z + 2.8 > c.minZ && z - 2.8 < c.maxZ) {
        return false;
      }
    }
    if (this.world?.forEachNearbyCircleCollider) {
      let blocked = false;
      this.world.forEachNearbyCircleCollider(x, z, 3.2, (c) => {
        const minR = c.r + 2.2;
        const dx = x - c.x;
        const dz = z - c.z;
        if (dx * dx + dz * dz < minR * minR) {
          blocked = true;
          return true;
        }
      });
      if (blocked) return false;
    }
    return true;
  }

  spawnAmbientTrafficVehicle(fromId, toId, t = 0.5, indexHint = 0) {
    const type = this.pickTrafficType(Math.random());
    const laneChoice = indexHint % 2 === 0 ? 'inner' : 'outer';
    const pos = this.computeRoadLaneSpawn(fromId, toId, t, type, laneChoice);
    if (!pos || !this.isSpawnSpotClear(pos.x, pos.z, 13.5)) return null;

    const v = this.spawnVehicle(type, pos.x, pos.z, pos.heading, {
      aiFromNode: fromId,
      aiToNode: toId,
      speed: 19 + Math.random() * 8,
      isAmbientTraffic: true,
    });
    v.laneChoice = laneChoice;
    return v;
  }

  spawnInitialVehicles() {
    // Curb-parked & landmark vehicles distributed across ALL Ann Arbor districts!
    this.spawnVehicle('wolverine_gt', -7.2, 42, 0, { isParked: true, persistent: true });           // State St by Diag
    this.spawnVehicle('scooter', -55, 15, Math.PI / 2, { isParked: true, persistent: true });       // Nickels Arcade West Portal
    this.spawnVehicle('scooter', 14, 18, Math.PI, { isParked: true, persistent: true });            // Diag North / Kelsey Museum
    this.spawnVehicle('scooter', 15, 88, 0, { isParked: true, persistent: true });                  // Diag South / UMMA
    this.spawnVehicle('scooter', 252, -66, 0, { isParked: true, persistent: true });                // Nichols Arboretum Peony Garden Entrance
    this.spawnVehicle('blue_bus', -18, -386.8, Math.PI / 2, { isParked: true, persistent: true });   // Pierpont & Duderstadt / Bonisteel Blvd
    this.spawnVehicle('blue_bus', -158, -577.5, Math.PI / 2, { isParked: true, persistent: true });  // Bursley Hall / Plymouth Rd
    this.spawnVehicle('wolverine_gt', 78, -373, Math.PI / 2, { isParked: true, persistent: true }); // Huron Towers Bonisteel Blvd
    this.spawnVehicle('deli_van', -148, -196, Math.PI / 2, { isParked: true, persistent: true });   // Zingerman's Deli
    this.spawnVehicle('student_car', -148, -227.2, Math.PI / 2, { isParked: true, persistent: true }); // Ann Arbor Amtrak Station
    this.spawnVehicle('wolverine_gt', -292.8, -18, 0, { isParked: true, persistent: true });        // Ashley St by Fleetwood Diner
    this.spawnVehicle('student_car', -15, -227.2, -Math.PI / 2, { isParked: true, persistent: true }); // Depot St by Gandy Dancer
    this.spawnVehicle('wolverine_gt', -69, 282, 0, { isParked: true, persistent: true });           // Big House Tailgate Lot
    this.spawnVehicle('student_car', -184, 232.8, Math.PI / 2, { isParked: true, persistent: true }); // Near Maize 'n' Spray
    // Additional Downtown Main, Ashley, South U, Medical & Stadium curb-parked cars
    this.spawnVehicle('student_car', -212.6, 15, 0, { isParked: true, persistent: true });          // S Main St Downtown (Liberty-William)
    this.spawnVehicle('wolverine_gt', -227.4, -76, Math.PI, { isParked: true, persistent: true });  // S Main St Downtown (Huron-Liberty)
    this.spawnVehicle('student_car', -212.6, 102, 0, { isParked: true, persistent: true });         // S Main St South (William-Madison)
    this.spawnVehicle('deli_van', -292.8, 102, 0, { isParked: true, persistent: true });            // S Ashley St South
    this.spawnVehicle('student_car', -155, -37.2, Math.PI / 2, { isParked: true, persistent: true }); // E Liberty St Downtown
    this.spawnVehicle('student_car', -55, 67.2, -Math.PI / 2, { isParked: true, persistent: true }); // E William St near Maynard
    this.spawnVehicle('wolverine_gt', 62, 152.2, Math.PI / 2, { isParked: true, persistent: true }); // South University Ave
    this.spawnVehicle('scooter', 148, 152.4, Math.PI / 2, { isParked: true, persistent: true });     // South U by Good Time Charley's
    this.spawnVehicle('student_car', 194, 152.2, Math.PI / 2, { isParked: true, persistent: true }); // South U by Rendezvous / Pizza House
    this.spawnVehicle('student_car', 180, 247.4, Math.PI / 2, { isParked: true, persistent: true }); // Hill St along Burns Park
    this.spawnVehicle('student_car', 298, 332.4, Math.PI / 2, { isParked: true, persistent: true }); // Wells St in Burns Park Neighborhood
    this.spawnVehicle('student_car', 127.4, -172, 0, { isParked: true, persistent: true });         // Michigan Medicine E Medical Ctr Dr
    this.spawnVehicle('student_car', 201, -492.2, Math.PI / 2, { isParked: true, persistent: true }); // North Campus Hayward St
    this.spawnVehicle('student_car', -145, 402.6, Math.PI / 2, { isParked: true, persistent: true }); // W Stadium Blvd
    // South Side landmark & lot-parked vehicles (UM Golf Course, Briarwood Mall, ARB Airport & Costco Wholesale)
    this.spawnVehicle('wolverine_gt', -264, 502, 0, { isParked: true, persistent: true });           // UM Golf Course Clubhouse Lot
    this.spawnVehicle('wolverine_gt', -176, 650, Math.PI / 2, { isParked: true, persistent: true }); // Briarwood Mall Ring Road West
    this.spawnVehicle('student_car', -122, 650, -Math.PI / 2, { isParked: true, persistent: true }); // Briarwood Mall Ring Road East
    this.spawnVehicle('vip_limo', -27, 1032.4, Math.PI / 2, { isParked: true, persistent: true });   // ARB Municipal Airport Terminal
    this.spawnVehicle('deli_van', 216, 1002, Math.PI / 2, { isParked: true, persistent: true });     // Costco Wholesale Loading Canopy
    this.spawnVehicle('student_car', 202, 1024, Math.PI / 2, { isParked: true, persistent: true });  // Costco Wholesale Customer Lot

    // Distribute moving ambient vehicles evenly across ALL road segments in Ann Arbor (including South Side!)
    const totalRoads = ROADS.length;
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
    let stride = 17;
    while (gcd(stride, totalRoads) !== 1) stride += 2;
    let spawned = 0;
    for (let pass = 0; pass < totalRoads * 2 && spawned < this.targetAmbientTraffic; pass++) {
      const roadIdx = (pass * stride) % totalRoads;
      const road = ROADS[roadIdx];
      const reverse = pass >= totalRoads || pass % 2 === 1;
      const fromId = reverse ? road.b : road.a;
      const toId = reverse ? road.a : road.b;
      const t = 0.22 + ((pass * 0.37) % 0.56);
      if (this.spawnAmbientTrafficVehicle(fromId, toId, t, spawned)) {
        spawned++;
      }
    }
  }

  maintainAmbientTraffic(dt, playerState) {
    if (!playerState) return;
    this.trafficStreamTimer += dt;
    if (this.trafficStreamTimer < 0.7) return;
    this.trafficStreamTimer = 0;

    let activeCount = 0;
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.isPlayerControlled) {
        v.isAmbientTraffic = false; // once driven by player, keep nearby instead of auto-recycling
        continue;
      }
      if (v.isParkingLotCar && !v.persistent && !v.destroyed) {
        const dLotCar = Math.hypot(v.x - playerState.x, v.z - playerState.z);
        if (dLotCar > 240) {
          this.removeVehicle(v);
        }
        continue;
      }
      if (!v.isAmbientTraffic || v.persistent || v.isPolice || v.isMissionVehicle || v.isMissionTarget) {
        continue;
      }
      if (v.destroyed) continue;

      const dPlayer = Math.hypot(v.x - playerState.x, v.z - playerState.z);
      if (dPlayer > 315) {
        // Recycle distant off-screen traffic into the active ring around the player!
        this.removeVehicle(v);
        continue;
      }
      activeCount++;
    }

    if (activeCount >= this.targetAmbientTraffic) return;

    // Candidate road segments 80m–260m around the player (outside direct pop-in view, inside active neighborhood!)
    const nearbyRoads = [];
    for (const r of ROADS) {
      const na = NODES[r.a];
      const nb = NODES[r.b];
      const mx = (na.x + nb.x) * 0.5;
      const mz = (na.z + nb.z) * 0.5;
      const d = Math.hypot(mx - playerState.x, mz - playerState.z);
      if (d >= 80 && d <= 260) {
        nearbyRoads.push(r);
      }
    }
    const pool = nearbyRoads.length > 0 ? nearbyRoads : ROADS;

    const toSpawn = Math.min(4, this.targetAmbientTraffic - activeCount);
    for (let k = 0; k < toSpawn; k++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const road = pool[Math.floor(Math.random() * pool.length)];
        const rev = Math.random() < 0.5;
        const fromId = rev ? road.b : road.a;
        const toId = rev ? road.a : road.b;
        const seg = this.getSegmentGeometry(fromId, toId);
        if (!seg || seg.len < 36) continue;
        const minT = Math.min(0.45, Math.max(0.2, 16 / seg.len));
        const t = minT + Math.random() * (1 - 2 * minT);
        const sx = seg.na.x + seg.dx * t;
        const sz = seg.na.z + seg.dz * t;
        if (Math.hypot(sx - playerState.x, sz - playerState.z) < 72) continue;

        if (this.spawnAmbientTrafficVehicle(fromId, toId, t, activeCount + k)) {
          activeCount++;
          break;
        }
      }
    }
  }

  emitSmoke(x, y, z, color = 0xd1d5db, scale = 0.85, life = 0.55, opts = null) {
    if (this.particles.length > 64) return;
    if (!this._smokeGeo) {
      this._smokeGeo = new THREE.SphereGeometry(0.52, 7, 6);
    }
    const startOpacity = opts?.startOpacity ?? 0.72;
    const m = new THREE.Mesh(
      this._smokeGeo,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: startOpacity, depthWrite: false })
    );
    m.scale.set(scale, scale, scale);
    m.position.set(x, y, z);
    this.particleGroup.add(m);
    const spread = opts?.spread ?? 2.8;
    const vyScale = opts?.vyScale ?? 1.0;
    this.particles.push({
      mesh: m,
      vy: (1.6 + Math.random() * 2.2) * vyScale,
      vx: (Math.random() - 0.5) * spread,
      vz: (Math.random() - 0.5) * spread,
      age: 0,
      life,
      baseScale: scale,
      growRate: opts?.growRate ?? 0.5,
      startOpacity,
    });
  }

  emitDriftSmoke(v, intensity = 1.0) {
    if (!v || v.spec.bodyStyle === 'scooter' || v.spec.bodyStyle === 'bicycle') return;
    if (this.particles.length > 52) return;
    const rearZ = -v.spec.length * 0.34;
    const halfW = v.spec.width * 0.42;
    const sinH = Math.sin(v.heading);
    const cosH = Math.cos(v.heading);
    const smokeColor = this.weatherMode === 'snow'
      ? 0xf8fafc
      : this.weatherMode === 'rain'
        ? 0xbae6fd
        : 0xe2e8f0;
    const clamped = Math.max(0.4, Math.min(1.25, intensity));
    for (const side of [-1, 1]) {
      const wx = v.x + sinH * rearZ - cosH * (side * halfW) + (Math.random() - 0.5) * 0.25;
      const wz = v.z + cosH * rearZ + sinH * (side * halfW) + (Math.random() - 0.5) * 0.25;
      this.emitSmoke(wx, Math.max(0.22, v.y + 0.24), wz, smokeColor, 0.55 + clamped * 0.34, 0.48 + clamped * 0.2, {
        growRate: 1.45,
        startOpacity: 0.42 * clamped,
        vyScale: 0.55,
        spread: 1.6,
      });
    }
  }

  emitSkidMarks(v) {
    if (this.skids.length > 110 || v.spec.bodyStyle === 'scooter') return;
    const rearZ = -v.spec.length * 0.3;
    const halfW = v.spec.width * 0.42;
    const sinH = Math.sin(v.heading);
    const cosH = Math.cos(v.heading);
    for (const side of [-1, 1]) {
      const wx = v.x + sinH * rearZ - cosH * (side * halfW);
      const wz = v.z + cosH * rearZ + sinH * (side * halfW);
      const mark = new THREE.Mesh(
        this._skidGeo || (this._skidGeo = new THREE.PlaneGeometry(0.34, 1.35)),
        new THREE.MeshBasicMaterial({ color: 0x111317, transparent: true, opacity: 0.55 })
      );
      mark.rotation.x = -Math.PI / 2;
      mark.rotation.z = -v.heading;
      mark.position.set(wx, 0.13, wz);
      this.particleGroup.add(mark);
      this.skids.push({ mesh: mark, age: 0 });
    }
  }

  damageVehicle(v, amount, sourceIsPlayer = false, onCrime = null) {
    if (v.destroyed) return;
    v.hp -= amount;
    if (v.hp <= 0) {
      v.hp = 0;
      v.destroyed = true;
      v.speed = 0;
      if (v.riderRig) this.detachBicycleRider(v);
      if (v.policePointLight) {
        v.policePointLight.intensity = 0;
        v.policePointLight.visible = false;
      }
      v.mesh.traverse((child) => {
        if (child.isMesh && child.material && child.material.color) {
          child.material = child.material.clone();
          child.material.color.setHex(0x232529);
        }
      });
      for (let k = 0; k < 16; k++) {
        this.emitSmoke(
          v.x + (Math.random() - 0.5) * 3.8,
          1.1 + Math.random() * 2.2,
          v.z + (Math.random() - 0.5) * 3.8,
          k % 2 === 0 ? 0xff5a00 : 0xfacc15,
          1.8,
          1.05
        );
      }
      this.audio.playExplosion();
      if (sourceIsPlayer && onCrime && !v.isMissionTarget) {
        if (v.isPolice) {
          onCrime(1.8, 'WRECKED AAPD INTERCEPTOR!', { isAgainstPolice: true, maxStars: 5 });
        } else {
          onCrime(0.55, 'VEHICLE WRECKED!', { maxStars: 2 });
        }
      }
    }
  }

  update(dt, input, playerState, onCrime) {
    this._frameCounter = (this._frameCounter || 0) + 1;
    this.aiClock += dt;

    // Keep global traffic signal clock stepping once per frame (even in headless traffic sims without world.update)
    if (this.world && this.world._trafficClockStepped) {
      this.world._trafficClockStepped = false;
    } else {
      advanceTrafficSignals(dt);
    }

    // Stream & recycle distant ambient traffic so every Ann Arbor district stays lively!
    this.maintainAmbientTraffic(dt, playerState);

    // Wet-rain PBR sheen on tires, trim, cladding & clearcoat glass
    const isRain = this.weatherMode === 'rain';
    tireRubberMat.roughness = isRain ? 0.34 : 0.86;
    matteCladdingMat.roughness = isRain ? 0.28 : 0.76;
    darkTrimMat.roughness = isRain ? 0.22 : 0.46;

    // Fade particles & gently expand drift tire smoke puffs
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particleGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      const prog = p.age / p.life;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.baseScale && p.growRate) {
        const s = p.baseScale * (1 + prog * p.growRate);
        p.mesh.scale.set(s, s, s);
      }
      p.mesh.material.opacity = (p.startOpacity ?? 0.72) * (1 - prog);
    }

    // Smooth dusk/dawn headlight fade transition
    const hlRate = Math.min(1, 2.2 * dt);
    this.headlightLevel += (this.targetHeadlightLevel - this.headlightLevel) * hlRate;
    if (Math.abs(this.targetHeadlightLevel - this.headlightLevel) < 0.002) {
      this.headlightLevel = this.targetHeadlightLevel;
    }

    // Fade asphalt tire skid marks
    for (let i = this.skids.length - 1; i >= 0; i--) {
      const sk = this.skids[i];
      sk.age += dt;
      if (sk.age > 8) {
        this.particleGroup.remove(sk.mesh);
        this.skids.splice(i, 1);
      } else if (sk.age > 5) {
        sk.mesh.material.opacity = 0.55 * (1 - (sk.age - 5) / 3);
      }
    }

    let activePlayerCar = null;
    const px = playerState?.x || 0;
    const pz = playerState?.z || 0;
    const cScale = this.cullScale || 1.0;
    const visDist = (playerState?.inAircraft ? 360 : 215) * cScale;
    const visDistSq = visDist * visDist;
    const shadowCullSq = (125 * cScale) * (125 * cScale);
    const aiThrottleSq = 145 * 145;
    const detailCullSq = (135 * cScale) * (135 * cScale);

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const dpx = v.x - px;
      const dpz = v.z - pz;
      const distSqP = dpx * dpx + dpz * dpz;
      const isPriority = Boolean(v.isPlayerControlled || v.isMissionTarget || v.aiChase || v.isPursuing || v.persistent);

      // Distance-cull far-away ambient & parked vehicles from GPU rendering
      v.mesh.visible = isPriority || distSqP < visDistSq;

      if (v.destroyed) {
        v.explodeTimer += dt;
        if (distSqP < detailCullSq && Math.random() < 0.25) {
          this.emitSmoke(v.x, 1.3, v.z, 0x374151, 1.1, 0.85);
        }
        if (v.contactShadow) v.contactShadow.visible = false;
        if (!v.isPlayerControlled && !v.persistent && v.explodeTimer > 14) {
          this.removeVehicle(v);
        }
        continue;
      }

      if (distSqP < detailCullSq && v.hp < v.maxHp * 0.38 && Math.random() < 0.3) {
        this.emitSmoke(v.x, 1.15, v.z, v.hp < v.maxHp * 0.18 ? 0xf97316 : 0x9ca3af, 0.85, 0.5);
      }

      // Police Valor LED lightbar + grille strobes + distance-culled environment PointLight!
      if (v.isPolice && v.lightRed && v.lightBlue) {
        const active = v.isPlayerControlled || playerState.wantedLevel > 0 || v.aiChase || v.isPursuing;
        const nearLight = active && distSqP < 115 * 115;
        if (active && distSqP < visDistSq) {
          v.sirenPhase += dt * 16;
          const rOn = Math.sin(v.sirenPhase) > 0;
          const bOn = !rOn;
          const rMat = v.lightRed.userData.mat;
          const bMat = v.lightBlue.userData.mat;
          rMat.color.setHex(rOn ? 0xff1744 : 0x3f0b14);
          if (rMat.emissive) {
            rMat.emissive.setHex(rOn ? 0xff1744 : 0x000000);
            rMat.emissiveIntensity = rOn ? 2.6 : 0;
          }
          bMat.color.setHex(bOn ? 0x38bdf8 : 0x111f42);
          if (bMat.emissive) {
            bMat.emissive.setHex(bOn ? 0x38bdf8 : 0x000000);
            bMat.emissiveIntensity = bOn ? 2.6 : 0;
          }
          if (v.policePointLight) {
            v.policePointLight.visible = nearLight;
            if (nearLight) {
              v.policePointLight.intensity = 2.6;
              v.policePointLight.color.setHex(rOn ? 0xff1744 : 0x2563eb);
            }
          }
        } else {
          if (v.policePointLight) {
            v.policePointLight.visible = false;
            v.policePointLight.intensity = 0;
          }
        }
      }

      // Throttle distant ambient traffic (>145m): accumulate dt & update every 3rd frame while skipping cosmetic work
      const isFarAmbient = !isPriority && v.isAmbientTraffic && v.hasDriver && !v.isParked && distSqP > aiThrottleSq;
      if (isFarAmbient) {
        v._farDt = (v._farDt || 0) + dt;
        if (v.contactShadow) v.contactShadow.visible = false;
        if (((i + this._frameCounter) % 3) !== 0) {
          continue;
        }
        const stepDt = Math.min(0.16, v._farDt);
        v._farDt = 0;
        v.prevSpeed = v.speed;
        v.isBraking = false;
        v.isReversing = false;
        v.nosActive = false;
        this.updateTrafficAi(v, stepDt, playerState);
        continue;
      }

      // Fast-path stationary distant parked cars (>140m)
      if (!isPriority && v.isParked && Math.abs(v.speed) <= 0.05 && distSqP > detailCullSq) {
        if (v.contactShadow) v.contactShadow.visible = false;
        continue;
      }

      v.prevSpeed = v.speed;
      v.isBraking = false;
      v.isReversing = false;
      v.nosActive = false;

      if (v.isPlayerControlled) {
        activePlayerCar = v;
        this.updatePlayerVehicle(v, dt, input, playerState);
      } else if (v.isPolice && (v.aiChase || v.isPursuing)) {
        this.updatePoliceAi(v, dt, playerState);
      } else if (v.isMissionTarget && v.aiFlee) {
        this.updateRivalAi(v, dt);
      } else if (v.hasDriver && !v.isParked) {
        this.updateTrafficAi(v, dt, playerState);
      } else {
        v.speed *= Math.max(0, 1 - 3.2 * dt);
        v.steerSmooth *= Math.max(0, 1 - 8 * dt);
        if (Math.abs(v.speed) > 0.05 || Math.abs(v.bodyRoll) > 0.002 || Math.abs(v.bodyPitch) > 0.002) {
          this.integrateVehicleMotion(v, dt, false, null);
        }
      }

      // Guarantee every active moving ambient bicycle & scooter/motorcycle has an articulated NPC rider
      if (v.typeId === 'bicycle') {
        const shouldHaveNpcRider = Boolean(v.hasDriver && !v.isParked && !v.isPlayerControlled && !v.destroyed);
        if (shouldHaveNpcRider) {
          if (!v.riderRig) this.attachBicycleRider(v);
          if (distSqP < detailCullSq) {
            v.pedalPhase = (v.pedalPhase || 0) + Math.max(0.4, Math.abs(v.speed)) * dt * 2.4;
            applyBicycleRiderPose(v.riderRig, v.pedalPhase, v.steerSmooth || 0);
          }
        } else if (v.riderRig) {
          this.detachBicycleRider(v);
        }
      } else if (v.typeId === 'scooter') {
        const shouldHaveNpcRider = Boolean(v.hasDriver && !v.isParked && !v.isPlayerControlled && !v.destroyed);
        if (shouldHaveNpcRider) {
          if (!v.riderRig) this.attachScooterRider(v);
          if (distSqP < detailCullSq) {
            applyMotorcycleRiderPose(v.riderRig, v.steerSmooth || 0, v.bodyRoll || 0);
          }
        } else if (v.riderRig) {
          this.detachScooterRider(v);
        }
      }

      // Dynamic Headlight Projectors, Taillight Running Bars, Brake Clusters, Reverse Lamps & Turn/Hazard Blinkers!
      if (isPriority || distSqP < detailCullSq) {
        v.blinkerPhase = (v.blinkerPhase || 0) + dt * 13.5;
        v.brakePulsePhase = (v.brakePulsePhase || 0) + dt * 18.0;
        const blinkOn = Math.sin(v.blinkerPhase) > 0;
        const brakePulse = 0.5 + 0.5 * Math.sin(v.brakePulsePhase);
        const hl = this.headlightLevel;
        const beamsOn = hl > 0.05 || Boolean(v.isPlayerControlled);
        const reversing = Boolean(v.isReversing || v.speed < -0.6);
        if (v.headlightMat) {
          const activeDriver = v.hasDriver || v.isPlayerControlled;
          const drlBase = v.isPlayerControlled ? 0.32 : 0;
          const hlStrength = activeDriver ? Math.max(drlBase, hl) : 0;
          v.headlightMat.color.setHex(hlStrength > 0.15 ? 0xffffff : 0xcbd5e1);
          if (v.headlightMat.emissive) {
            v.headlightMat.emissive.setHex(hlStrength > 0.02 ? 0xfffbeb : 0x000000);
            v.headlightMat.emissiveIntensity = hlStrength > 0.02 ? 0.35 + hlStrength * 1.85 : 0;
          }
        }
        if (v.tailRunMat) {
          if (v.isBraking) {
            v.tailRunMat.color.setHex(brakePulse > 0.5 ? 0xff4d6d : 0xff1744);
            if (v.tailRunMat.emissive) {
              v.tailRunMat.emissive.setHex(0xff1744);
              v.tailRunMat.emissiveIntensity = 1.95;
            }
          } else if (reversing) {
            v.tailRunMat.color.setHex(0xef4444);
            if (v.tailRunMat.emissive) {
              v.tailRunMat.emissive.setHex(0xef4444);
              v.tailRunMat.emissiveIntensity = 1.25;
            }
          } else {
            const tailBlend = Math.max(v.isPlayerControlled ? 0.25 : 0, hl);
            v.tailRunMat.color.setHex(tailBlend > 0.35 ? 0xdc2626 : 0x7f1d1d);
            if (v.tailRunMat.emissive) {
              v.tailRunMat.emissive.setHex(tailBlend > 0.2 ? 0xdc2626 : 0x450a0a);
              v.tailRunMat.emissiveIntensity = 0.12 + tailBlend * 1.25;
            }
          }
        }
        if (v.brakeMat) {
          if (v.isBraking) {
            v.brakeMat.color.setHex(brakePulse > 0.45 ? 0xff5a5f : 0xff0a36);
            if (v.brakeMat.emissive) {
              v.brakeMat.emissive.setHex(0xff1744);
              v.brakeMat.emissiveIntensity = 2.1;
            }
          } else if (reversing) {
            v.brakeMat.color.setHex(0xdc2626);
            if (v.brakeMat.emissive) {
              v.brakeMat.emissive.setHex(0xdc2626);
              v.brakeMat.emissiveIntensity = 1.15;
            }
          } else {
            const tailBlend = Math.max(v.isPlayerControlled ? 0.2 : 0, hl);
            v.brakeMat.color.setHex(tailBlend > 0.35 ? 0xb91c1c : 0x7f1d1d);
            if (v.brakeMat.emissive) {
              v.brakeMat.emissive.setHex(tailBlend > 0.2 ? 0xb91c1c : 0x450a0a);
              v.brakeMat.emissiveIntensity = 0.10 + tailBlend * 1.10;
            }
          }
        }
        if (v.reverseMat) {
          v.reverseMat.color.setHex(reversing ? (brakePulse > 0.5 ? 0xffffff : 0xe0f2fe) : 0x27272a);
          if (v.reverseMat.emissive) {
            v.reverseMat.emissive.setHex(reversing ? 0xe0f2fe : 0x000000);
            v.reverseMat.emissiveIntensity = reversing ? 1.55 : 0;
          }
        }
        if (v.turnLeftMat && v.turnRightMat) {
          const hazards = v.hp < v.maxHp * 0.42
            || v.typeId === 'snowplow'
            || (v.typeId === 'deli_van' && v.isParked);
          const leftTurn = hazards || (v.hasDriver && Math.abs(v.speed) > 1.2 && v.steerSmooth > 0.28);
          const rightTurn = hazards || (v.hasDriver && Math.abs(v.speed) > 1.2 && v.steerSmooth < -0.28);
          const idleAmber = beamsOn ? 0x92400e : 0x451a03;
          const lActive = leftTurn && blinkOn;
          const rActive = rightTurn && blinkOn;
          v.turnLeftMat.color.setHex(lActive ? 0xfbbf24 : idleAmber);
          if (v.turnLeftMat.emissive) {
            v.turnLeftMat.emissive.setHex(lActive ? 0xf59e0b : 0x000000);
            v.turnLeftMat.emissiveIntensity = lActive ? 1.7 : 0;
          }
          v.turnRightMat.color.setHex(rActive ? 0xfbbf24 : idleAmber);
          if (v.turnRightMat.emissive) {
            v.turnRightMat.emissive.setHex(rActive ? 0xf59e0b : 0x000000);
            v.turnRightMat.emissiveIntensity = rActive ? 1.7 : 0;
          }
        }
      }

      // Distance-culled ground contact shadow beneath vehicles (stays planted & fades during airborne stunt jumps)
      if (v.contactShadow) {
        if (distSqP > shadowCullSq && !v.isPlayerControlled) {
          v.contactShadow.visible = false;
        } else {
          const agl = Math.max(0, v.y);
          updateContactShadow(v.contactShadow, agl, {
            maxHeight: 11.5,
            spreadRate: 0.05,
            forceHidden: Boolean(v.destroyed),
          });
        }
      }
    }

    // Update smoothly faded vehicle headlight beam & soft volumetric glow cones on the street ahead!
    if (this.playerHeadlight) {
      if (activePlayerCar && !activePlayerCar.destroyed) {
        const hl = this.headlightLevel;
        const fx = Math.sin(activePlayerCar.heading);
        const fz = Math.cos(activePlayerCar.heading);
        const frontOffset = activePlayerCar.spec.length * 0.48;
        const beamIntensity = 4 + hl * 40;
        this.playerHeadlight.visible = beamIntensity > 0.5;
        this.playerHeadlight.position.set(
          activePlayerCar.x + fx * frontOffset,
          activePlayerCar.y + 1.05,
          activePlayerCar.z + fz * frontOffset
        );
        this.playerHeadlight.target.position.set(
          activePlayerCar.x + fx * 34,
          0,
          activePlayerCar.z + fz * 34
        );
        this.playerHeadlight.target.updateMatrixWorld();
        this.playerHeadlight.intensity = beamIntensity;

        if (this.playerBeamGroup && this.playerBeamMat) {
          const is2Wheel = activePlayerCar.spec.bodyStyle === 'bicycle' || activePlayerCar.spec.bodyStyle === 'scooter';
          const coneOpacity = is2Wheel ? hl * 0.09 : hl * 0.15;
          this.playerBeamGroup.visible = coneOpacity > 0.01;
          if (this.playerBeamGroup.visible) {
            this.playerBeamMat.opacity = coneOpacity;
            this.playerBeamGroup.position.set(
              activePlayerCar.x + fx * (frontOffset - 0.1),
              activePlayerCar.y + 0.88,
              activePlayerCar.z + fz * (frontOffset - 0.1)
            );
            this.playerBeamGroup.rotation.y = activePlayerCar.heading;
            const widthScale = Math.max(0.45, activePlayerCar.spec.width / 2.15);
            this.playerBeamGroup.scale.set(widthScale, 1, 1);
          }
        }
      } else {
        this.playerHeadlight.visible = false;
        this.playerHeadlight.intensity = 0;
        if (this.playerBeamGroup) this.playerBeamGroup.visible = false;
      }
    }

    // Promote any static parked parking-lot car bumped by a moving vehicle before OBB collision resolution
    if (this.parkingLotMgr) {
      this.parkingLotMgr.checkVehicleBumps(this.vehicles, this);
    }

    // Vehicle-to-vehicle collisions using 2D Oriented Bounding Box (OBB / SAT)
    // Skip O(N^2) collision pairs when both cars are far beyond 165m from player!
    const vehPairCullSq = 165 * 165;
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      const aFar = !a.isPlayerControlled && !a.aiChase && !a.isMissionTarget
        && ((a.x - px) * (a.x - px) + (a.z - pz) * (a.z - pz) > vehPairCullSq);
      const aFx = Math.sin(a.heading);
      const aFz = Math.cos(a.heading);
      const aRx = -aFz;
      const aRz = aFx;
      const aHalfW = a.spec.width * 0.5 + 0.04;
      const aHalfL = a.spec.length * 0.5 + 0.04;
      const aBroad = Math.hypot(aHalfW, aHalfL);

      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        if (aFar && !b.isPlayerControlled && !b.aiChase && !b.isMissionTarget) continue;
        if (Math.abs(a.y - b.y) > 2.4) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const bHalfW = b.spec.width * 0.5 + 0.04;
        const bHalfL = b.spec.length * 0.5 + 0.04;
        const bBroad = Math.hypot(bHalfW, bHalfL);
        if (dx * dx + dz * dz > (aBroad + bBroad) * (aBroad + bBroad)) continue;

        const bFx = Math.sin(b.heading);
        const bFz = Math.cos(b.heading);
        const bRx = -bFz;
        const bRz = bFx;

        let minOverlap = Infinity;
        let sepNx = 0;
        let sepNz = 0;
        let separated = false;

        // Test 4 SAT axes: A forward, A right, B forward, B right
        const axes = [
          [aFx, aFz],
          [aRx, aRz],
          [bFx, bFz],
          [bRx, bRz],
        ];
        for (let k = 0; k < 4; k++) {
          const ax = axes[k][0];
          const az = axes[k][1];
          const distProj = dx * ax + dz * az;
          const rA = Math.abs(ax * aFx + az * aFz) * aHalfL + Math.abs(ax * aRx + az * aRz) * aHalfW;
          const rB = Math.abs(ax * bFx + az * bFz) * bHalfL + Math.abs(ax * bRx + az * bRz) * bHalfW;
          const overlap = (rA + rB) - Math.abs(distProj);
          if (overlap <= 0) {
            separated = true;
            break;
          }
          if (overlap < minOverlap) {
            minOverlap = overlap;
            const sign = distProj >= 0 ? 1 : -1;
            sepNx = ax * sign;
            sepNz = az * sign;
          }
        }

        if (!separated && minOverlap > 0.001) {
          const totalMass = a.spec.mass + b.spec.mass;
          const pushA = (b.spec.mass / totalMass) * minOverlap;
          const pushB = (a.spec.mass / totalMass) * minOverlap;

          a.x -= sepNx * pushA;
          a.z -= sepNz * pushA;
          b.x += sepNx * pushB;
          b.z += sepNz * pushB;

          // Compute closing velocity along collision normal
          const vAx = aFx * a.speed;
          const vAz = aFz * a.speed;
          const vBx = bFx * b.speed;
          const vBz = bFz * b.speed;
          const closingSpeed = Math.max(0, (vAx - vBx) * sepNx + (vAz - vBz) * sepNz);
          if (closingSpeed > 12) {
            const impact = (closingSpeed - 10) * 0.45;
            this.damageVehicle(a, impact * (b.spec.mass / a.spec.mass) * 0.45, b.isPlayerControlled, onCrime);
            this.damageVehicle(b, impact * (a.spec.mass / b.spec.mass) * 0.45, a.isPlayerControlled, onCrime);
            if (a.isPlayerControlled || b.isPlayerControlled) {
              this.audio.playCrash(Math.min(1, closingSpeed / 55));
              this.emitSmoke((a.x + b.x) / 2, 0.9, (a.z + b.z) / 2, 0xfef08a, 0.7, 0.3);
              if ((a.isPolice || b.isPolice) && closingSpeed > 30 && onCrime) {
                onCrime(1.0, 'RAMMED AAPD PATROL!', { isAgainstPolice: true, isRammingCop: true, maxStars: 2 });
              }
            }
          }
          // Only damp speed meaningfully when the impact is head-on/rear-end, not a light mirror graze
          const damp = closingSpeed > 4 ? 0.84 : 0.96;
          a.speed *= damp;
          b.speed *= damp;
          a.mesh.position.set(a.x, a.y, a.z);
          b.mesh.position.set(b.x, b.y, b.z);
        }
      }
    }

    // Vehicle-vs-on-foot-player collisions (OBB vs circle push-out, knockback, damage, shake & SFX)
    this.resolvePlayerVehicleCollisions(dt, playerState);
  }

  resolvePlayerVehicleCollisions(dt, playerState) {
    if (!playerState || playerState.inVehicle || playerState.inAircraft || playerState.isParachuting) return;
    if (this.parkingLotMgr) {
      this.parkingLotMgr.resolvePlayerCollision(playerState);
    }
    const player = playerState.player;
    if (!player || player.inVehicle || player.inAircraft || player.isParachuting) return;

    const pr = 0.65;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.isPlayerControlled) continue;
      if (Math.abs((player.y || 0) - v.y) > 2.2) continue;

      // Grace period after exiting own vehicle so the player isn't immediately bumped by it
      if (player.vehicleGraceTimer > 0 && player.lastExitedVehicle === v) continue;

      const halfW = v.spec.width * 0.5;
      const halfL = v.spec.length * 0.5;
      const broadR = Math.hypot(halfW, halfL) + pr;
      const dx = player.x - v.x;
      const dz = player.z - v.z;
      if (dx * dx + dz * dz > broadR * broadR) continue;

      const fx = Math.sin(v.heading);
      const fz = Math.cos(v.heading);
      const rx = -fz;
      const rz = fx;

      const localF = dx * fx + dz * fz;
      const localR = dx * rx + dz * rz;
      const clampedF = Math.max(-halfL, Math.min(halfL, localF));
      const clampedR = Math.max(-halfW, Math.min(halfW, localR));
      const diffF = localF - clampedF;
      const diffR = localR - clampedR;
      const distSq = diffF * diffF + diffR * diffR;
      if (distSq >= pr * pr) continue;

      let nF = 0;
      let nR = 0;
      let pen = 0;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        pen = pr - dist;
        nF = diffF / dist;
        nR = diffR / dist;
      } else {
        const penR = halfW - Math.abs(localR) + pr;
        const penF = halfL - Math.abs(localF) + pr;
        if (penR <= penF) {
          nR = localR >= 0 ? 1 : -1;
          pen = penR;
        } else {
          nF = localF >= 0 ? 1 : -1;
          pen = penF;
        }
      }

      const nx = fx * nF + rx * nR;
      const nz = fz * nF + rz * nR;
      const vehSpeed = Math.abs(v.speed);

      // Low-speed contact (or wrecked/parked vehicle): gently push player out to the side
      if (vehSpeed < 6.0 || v.destroyed) {
        const sideSign = localR >= 0 ? 1 : -1;
        // Blend push toward vehicle lateral side when player is directly in front/behind at crawl speed
        const pushNx = Math.abs(nF) > 0.7 && vehSpeed > 0.5 ? (nx * 0.55 + rx * sideSign * 0.45) : nx;
        const pushNz = Math.abs(nF) > 0.7 && vehSpeed > 0.5 ? (nz * 0.55 + rz * sideSign * 0.45) : nz;
        const pLen = Math.hypot(pushNx, pushNz) || 1;
        player.applyVehicleImpact({
          pushX: (pushNx / pLen) * (pen + 0.05),
          pushZ: (pushNz / pLen) * (pen + 0.05),
          damage: 0,
        });
        playerState.x = player.x;
        playerState.z = player.z;
        continue;
      }

      // Higher-speed impact: knockback along impact direction, scaled damage with i-frames, shake & SFX
      const travelSign = v.speed >= 0 ? 1 : -1;
      const sideSign = localR >= 0 ? 1 : -1;
      let kbDirX = nx * 0.65 + fx * travelSign * 0.55 + rx * sideSign * 0.25;
      let kbDirZ = nz * 0.65 + fz * travelSign * 0.55 + rz * sideSign * 0.25;
      const kbLen = Math.hypot(kbDirX, kbDirZ) || 1;
      kbDirX /= kbLen;
      kbDirZ /= kbLen;

      const knockMag = Math.min(25, 7.5 + vehSpeed * 0.52);
      const isRespawnGrace = player.vehicleGraceTimer > 0 && !player.lastExitedVehicle;
      let damage = 0;
      if (!isRespawnGrace && player.hitInvulnTimer <= 0) {
        if (v.spec.mass < 0.4) {
          damage = Math.round(Math.min(22, 5 + (vehSpeed - 6) * 0.65));
        } else {
          const massScale = Math.min(1.45, Math.sqrt(v.spec.mass));
          damage = Math.round(Math.min(56, (10 + (vehSpeed - 6) * 1.1) * massScale));
        }
      }

      const dealtDamage = player.applyVehicleImpact({
        pushX: nx * (pen + 0.14),
        pushZ: nz * (pen + 0.14),
        knockVx: kbDirX * knockMag,
        knockVz: kbDirZ * knockMag,
        damage,
        hitInvuln: 0.8,
      });

      if (dealtDamage) {
        this.audio.playCrash(Math.min(0.95, 0.26 + vehSpeed / 48));
        if (playerState.onCameraShake) {
          playerState.onCameraShake(Math.min(0.65, 0.22 + vehSpeed / 54), 0.28);
        }
        v.speed *= 0.85;
      }

      playerState.x = player.x;
      playerState.z = player.z;
    }
  }

  updatePlayerVehicle(v, dt, input, playerState) {
    const spec = v.spec;
    const grip = this.weatherGrip || 1.0;
    const turboSpeedMult = v.turboLevel ? 1.18 : 1.0;
    const turboAccelMult = v.turboLevel ? 1.25 : 1.0;
    const isPunctured = (v.puncturedTimer || 0) > 0;
    if (isPunctured) {
      v.puncturedTimer = Math.max(0, v.puncturedTimer - dt);
    }
    const punctureMult = isPunctured ? 0.5 : 1.0;
    let maxSpd = spec.maxSpeed * turboSpeedMult * punctureMult;
    let accel = spec.accel * turboAccelMult * (0.85 + 0.15 * grip) * (isPunctured ? 0.6 : 1.0);
    const effectiveBrake = spec.brake * grip * (isPunctured ? 0.72 : 1.0);

    // Off-road surface drag on UM Golf Course open turf, sand bunkers, shallow water & Mcity test strips
    const offroadSurface = v.y <= 0.12 ? getOffroadSurfaceAt(v.x, v.z) : 'normal';
    v.offroadSurface = offroadSurface;
    if (offroadSurface === 'golf_turf') {
      maxSpd *= 0.91;
      v.speed *= Math.max(0.95, 1 - 0.18 * dt);
    } else if (offroadSurface === 'sand') {
      maxSpd *= 0.78;
      v.speed *= Math.max(0.9, 1 - 0.52 * dt);
      if (Math.abs(v.speed) > 10 && Math.random() < 0.45) {
        this.emitSmoke(
          v.x - Math.sin(v.heading) * (spec.length * 0.3),
          0.22,
          v.z - Math.cos(v.heading) * (spec.length * 0.3),
          0xe7cfa1,
          0.72,
          0.35
        );
      }
    } else if (offroadSurface === 'water_hazard') {
      maxSpd *= 0.72;
      v.speed *= Math.max(0.88, 1 - 0.68 * dt);
      if (Math.abs(v.speed) > 8 && Math.random() < 0.55) {
        this.emitSmoke(v.x, 0.28, v.z, 0xbae6fd, 0.8, 0.35);
      }
    } else if (offroadSurface === 'gravel') {
      maxSpd *= 0.88;
      v.speed *= Math.max(0.93, 1 - 0.24 * dt);
      if (Math.abs(v.speed) > 7 && Math.random() < 0.42) {
        this.emitSmoke(
          v.x - Math.sin(v.heading) * (spec.length * 0.34),
          0.22,
          v.z - Math.cos(v.heading) * (spec.length * 0.34),
          0xc8bfb0,
          0.65,
          0.32
        );
      }
    } else if (offroadSurface === 'cobble') {
      maxSpd *= 0.96;
    }

    const boosting = input.sprint && input.forward && v.nos > 4;
    v.nosActive = boosting;
    if (boosting) {
      maxSpd *= 1.32;
      accel *= 1.65;
      v.nos = Math.max(0, v.nos - 34 * dt);
      if (Math.random() < 0.7) {
        const bx = v.x - Math.sin(v.heading) * (spec.length / 2 + 0.3);
        const bz = v.z - Math.cos(v.heading) * (spec.length / 2 + 0.3);
        this.emitSmoke(bx, v.y + 0.45, bz, 0x38bdf8, 0.62, 0.2);
      }
    } else {
      v.nos = Math.min(100, v.nos + (v.turboLevel ? 26 : 14) * dt);
    }

    if (input.forward) {
      if (v.speed < -0.5) {
        v.speed += effectiveBrake * dt;
        v.isBraking = true;
      } else {
        v.speed = Math.min(maxSpd, v.speed + accel * dt);
      }
    } else if (input.backward) {
      if (v.speed > 0.5) {
        v.speed -= effectiveBrake * dt;
        v.isBraking = true;
      } else {
        v.speed = Math.max(-maxSpd * 0.42, v.speed - accel * 0.78 * dt);
        v.isReversing = true;
      }
    } else {
      const drag = 13.5 * grip * dt;
      if (Math.abs(v.speed) <= drag) v.speed = 0;
      else v.speed -= Math.sign(v.speed) * drag;
    }

    // Smooth analog-feel steering interpolation & self-centering
    const rawSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    const steerResponse = rawSteer !== 0 ? 9.5 : 12.5;
    v.steerSmooth += (rawSteer - v.steerSmooth) * Math.min(1, steerResponse * dt);

    // Handbrake drift [Space] & high-slip hard cornering (plus slick snow/rain powerslides!)
    const absSpeed = Math.abs(v.speed);
    const slipSpeedThresh = grip < 0.85 ? 16 : 22;
    const isHighSlipTurn = v.y <= 0.1 && Math.abs(v.steerSmooth) > 0.62 && absSpeed > slipSpeedThresh;
    let turnMult = grip < 0.85 && Math.abs(rawSteer) > 0.5 && absSpeed > 22 ? 1.24 : 1.0;
    if (input.jump && v.y <= 0.1) {
      v.speed *= Math.max(0, 1 - 2.5 * grip * dt);
      v.isBraking = true;
      turnMult = grip < 0.8 ? 1.72 : 1.5;
      if (absSpeed > 12) {
        if (absSpeed > 17) {
          this.audio.playScreech();
          this.emitSkidMarks(v);
        }
        if (Math.random() < 0.72) {
          this.emitDriftSmoke(v, Math.min(1.2, absSpeed / 26));
        }
      }
    } else if (isHighSlipTurn) {
      if (Math.random() < 0.36) {
        this.emitDriftSmoke(v, Math.min(0.95, absSpeed / 36));
      }
      if (grip < 0.88 && Math.random() < 0.28) {
        this.emitSkidMarks(v);
      }
    }

    // High-speed subtle steering damping so cars feel planted at 110 MPH and agile at low speeds!
    if (Math.abs(v.speed) > 0.8) {
      const dir = Math.sign(v.speed);
      const lowSpeedRamp = Math.min(1, Math.abs(v.speed) / 14);
      const highSpeedStability = 1 - Math.min(0.28, (Math.abs(v.speed) / 95) * 0.28);
      v.heading += v.steerSmooth * spec.turnRate * turnMult * lowSpeedRamp * highSpeedStability * dir * dt;
    }

    // Unique Stunt Ramp launch check (triggers GTA slow-motion cinematic camera!)
    if (v.y <= 0.25 && v.speed > 24) {
      for (const ramp of this.world.ramps) {
        if (Math.hypot(v.x - ramp.x, v.z - ramp.z) < ramp.radius) {
          const launchScale = ramp.boostVy > 22
            ? Math.min(1.45, Math.max(0.92, v.speed / 42))
            : Math.min(1.38, v.speed / 46);
          v.vy = ramp.boostVy * launchScale;
          v.y = 0.48;
          v.activeStuntRamp = ramp;
          this.audio.playJump();
          if (playerState?.onStuntLaunch) {
            playerState.onStuntLaunch(v, ramp);
          }
          break;
        }
      }
    }

    this.integrateVehicleMotion(v, dt, true, playerState);
  }

  integrateVehicleMotion(v, dt, isPlayer, playerState) {
    const fx = Math.sin(v.heading);
    const fz = Math.cos(v.heading);

    v.x += fx * v.speed * dt;
    v.z += fz * v.speed * dt;

    // Spin wheels & pivot front wheels!
    const wr = v.spec.wheelRadius || 0.41;
    if (v.wheels) {
      const spinDelta = (v.speed * dt) / wr;
      for (const sp of v.wheels.spinners) {
        sp.rotation.x += spinDelta;
      }
      const steerAngle = v.steerSmooth * 0.48;
      if (v.wheels.flSteer) {
        // Subtle Ackermann steering angle difference between inner & outer front wheels
        const flMult = steerAngle > 0 ? 1.08 : 0.92;
        v.wheels.flSteer.rotation.y = steerAngle * flMult;
      }
      if (v.wheels.frSteer && v.wheels.frSteer !== v.wheels.flSteer) {
        const frMult = steerAngle < 0 ? 1.08 : 0.92;
        v.wheels.frSteer.rotation.y = steerAngle * frMult;
      }
      if (v.wheels.handlebarSteer) {
        v.wheels.handlebarSteer.rotation.y = steerAngle;
      }
    }

    // Realistic active suspension body roll (cornering G) & pitch (acceleration squat / brake dive)!
    if (v.bodyGroup) {
      const accelG = dt > 0.001 ? (v.speed - v.prevSpeed) / dt : 0;
      const targetPitch = v.y > 0.05
        ? -Math.max(-0.32, Math.min(0.32, v.vy * 0.02))
        : Math.max(-0.055, Math.min(0.065, -accelG * 0.0012));
      const lateralG = v.steerSmooth * (v.speed / 55);
      const targetRoll = Math.max(-0.085, Math.min(0.085, lateralG * 0.055));

      v.bodyPitch += (targetPitch - v.bodyPitch) * Math.min(1, 11 * dt);
      v.bodyRoll += (targetRoll - v.bodyRoll) * Math.min(1, 10 * dt);
      // Subtle suspension chatter over Mcity's cobblestone brick & gravel test strips
      const surf = v.offroadSurface || 'normal';
      const surfaceRumble = (surf === 'cobble' || surf === 'gravel') && Math.abs(v.speed) > 3.5
        ? Math.min(1, Math.abs(v.speed) / 18) * (surf === 'gravel' ? 0.016 : 0.012)
        : 0;
      const rumblePitch = surfaceRumble ? Math.sin((v.wheelSpin || 0) * 3.1) * surfaceRumble : 0;
      const rumbleRoll = surfaceRumble ? Math.cos((v.wheelSpin || 0) * 2.4) * surfaceRumble * 0.85 : 0;
      v.bodyGroup.rotation.x = v.bodyPitch + rumblePitch;
      v.bodyGroup.rotation.z = v.bodyRoll + rumbleRoll;
    }

    // Vertical stunt physics
    if (v.y > 0 || v.vy > 0) {
      v.airTime += dt;
      v.y += v.vy * dt;
      v.vy -= 34 * dt;
      if (v.y <= 0) {
        v.y = 0;
        v.vy = 0;
        v.bodyPitch = 0.05; // landing suspension compression bounce!
        if (isPlayer && playerState) {
          const finishedRamp = v.activeStuntRamp;
          v.activeStuntRamp = null;
          if (finishedRamp && v.airTime >= 0.68) {
            // Reward clean stunt landings with a quick NOS boost top-up to help chain Stunt Combos!
            v.nos = Math.min(100, (v.nos || 0) + 28);
            v.lastStuntRampId = finishedRamp.id || null;
          }
          if (playerState.onStuntLand) {
            playerState.onStuntLand(v, finishedRamp, v.airTime);
          } else if (v.airTime > 0.75) {
            const bonus = Math.round(v.airTime * 220);
            playerState.cash += bonus;
            this.audio.playCash();
            this.onToast(`STUNT JUMP LANDED! +$${bonus}`, 'cash');
          }
        }
        v.airTime = 0;
      }
    }

    // Huron River plunge check
    if (v.y <= 0.15 && isInHuronRiver(v.x, v.z)) {
      if (isPlayer && playerState && playerState.onRiverSplash) {
        playerState.onRiverSplash(v);
        return;
      } else {
        v.z = v.z < RIVER_Z ? RIVER_Z - RIVER_HALF_WIDTH - 6 : RIVER_Z + RIVER_HALF_WIDTH + 6;
        v.speed = 0;
      }
    }

    // Building & wall AABB collisions with smooth sliding
    const r = Math.max(v.spec.width, v.spec.length * 0.72) * 0.5;
    for (const c of this.world.colliders) {
      if (v.y > c.height) continue;
      const closestX = Math.max(c.minX, Math.min(v.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(v.z, c.maxZ));
      const dx = v.x - closestX;
      const dz = v.z - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < r * r) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        v.x = closestX + nx * (r + 0.05);
        v.z = closestZ + nz * (r + 0.05);

        if (Math.abs(v.speed) > 22 && isPlayer) {
          this.audio.playCrash(Math.min(0.8, Math.abs(v.speed) / 65));
          this.damageVehicle(v, (Math.abs(v.speed) - 20) * 0.22, false);
        }
        v.speed *= 0.65;
      }
    }

    // Raised sidewalk / curb elevation & suspension bump feedback
    const surfY = getSurfaceElevation(v.x, v.z);
    const onSidewalk = surfY >= SIDEWALK_HEIGHT - 0.02;
    const prevOnSidewalk = v.onSidewalk ?? false;
    v.onSidewalk = onSidewalk;

    if (v.curbLift === undefined) v.curbLift = 0;
    const targetLift = v.y <= 0.05 && onSidewalk ? Math.max(0, SIDEWALK_HEIGHT - 0.1) : 0;
    v.curbLift += (targetLift - v.curbLift) * Math.min(1, 18 * dt);

    if (v.y <= 0.05 && onSidewalk !== prevOnSidewalk) {
      const spd = Math.abs(v.speed);
      if (spd > 5) {
        const bumpIntensity = Math.min(1, spd / 42);
        v.bodyPitch += (onSidewalk ? -0.055 : 0.045) * (0.5 + bumpIntensity * 0.6);
        if (isPlayer) {
          this.audio.playCurbThump(bumpIntensity);
        }
      }
    }
    if (isPlayer && v.y <= 0.05 && onSidewalk && Math.abs(v.speed) > 10) {
      // Subtle extra rolling resistance on concrete sidewalk vs smooth asphalt
      v.speed *= Math.max(0.92, 1 - 0.35 * dt);
    }

    // Ann Arbor Pothole suspension jolt, steering tug, camera shake, heavy-hit wear & thud SFX
    if (v.potholeDip === undefined) v.potholeDip = 0;
    if (v.potholeDipVel === undefined) v.potholeDipVel = 0;
    if (Math.abs(v.potholeDip) > 0.0005 || Math.abs(v.potholeDipVel) > 0.0005) {
      // Underdamped suspension spring: quick dip into crater followed by brief upward rebound hop
      const springK = 115;
      const springDamp = 11.5;
      const acc = -springK * v.potholeDip - springDamp * v.potholeDipVel;
      v.potholeDipVel += acc * dt;
      v.potholeDip += v.potholeDipVel * dt;
      v.potholeDip = Math.max(-0.26, Math.min(0.28, v.potholeDip));
    } else {
      v.potholeDip = 0;
      v.potholeDipVel = 0;
    }

    if (isPlayer) {
      this.potholeClock += dt;
      if (v.y <= 0.1 && Math.abs(v.speed) > 4.5 && this.world?.forEachNearbyPothole) {
        const absSpd = Math.abs(v.speed);
        const halfW = v.spec.width * 0.5;
        const halfL = v.spec.length * 0.5;
        const lastHitAt = v._lastPotholeHitAt ?? -10;
        const lastHitId = v._lastPotholeId ?? -1;

        // Motorcycles / two-wheelers feel noticeably sharper jolts than heavy SUVs / buses
        let joltMult = 1.0;
        if (v.spec.bodyStyle === 'scooter' || v.spec.mass < 0.7) {
          joltMult = 1.55;
        } else if (v.spec.bodyStyle === 'bus' || v.spec.bodyStyle === 'swat' || v.spec.mass >= 3.0) {
          joltMult = 0.45;
        } else if (v.spec.bodyStyle === 'police_suv' || v.spec.bodyStyle === 'sprinter' || v.spec.bodyStyle === 'limo' || v.spec.mass >= 1.7) {
          joltMult = 0.68;
        }

        if (this.potholeClock - lastHitAt >= 0.11) {
          let hitPothole = null;
          let hitLocalLeft = 0;

          this.world.forEachNearbyPothole(v.x, v.z, halfL + 1.8, (p) => {
            if (hitPothole) return;
            if (p.id === lastHitId && this.potholeClock - lastHitAt < 0.65) return;
            const relX = p.x - v.x;
            const relZ = p.z - v.z;
            const localF = relX * fx + relZ * fz;
            const localLeft = relX * fz - relZ * fx;
            // Check wheel track footprint so players can cleanly swerve/slalom around potholes!
            if (Math.abs(localF) <= halfL + p.r * 0.55 && Math.abs(localLeft) <= halfW + p.r * 0.62) {
              hitPothole = p;
              hitLocalLeft = localLeft;
            }
          });

          if (hitPothole) {
            v._lastPotholeHitAt = this.potholeClock;
            v._lastPotholeId = hitPothole.id;

            const speedNorm = Math.min(1.0, (absSpd - 4.0) / 50.0);
            const hitStrength = hitPothole.depth * (0.34 + 0.66 * speedNorm) * joltMult;
            const wheelSide = hitLocalLeft >= 0 ? 1 : -1; // +1 = left wheel, -1 = right wheel
            const travelSign = Math.sign(v.speed) || 1;
            const isHeavyHit = hitPothole.depth >= 0.66 && absSpd >= 34;

            // 1. Suspension jolt: vertical dip/hop + pitch & asymmetric roll kick
            v.potholeDipVel = Math.max(-2.6, Math.min(-0.55, -1.45 * hitStrength));
            if (v.bodyGroup) {
              v.bodyPitch = Math.max(-0.14, Math.min(0.16, (v.bodyPitch || 0) + (0.036 + 0.052 * hitStrength) * travelSign));
              v.bodyRoll = Math.max(-0.16, Math.min(0.16, (v.bodyRoll || 0) - wheelSide * (0.032 + 0.055 * hitStrength)));
            }

            // 2. Speed bump drag
            const speedLoss = Math.min(0.14, (0.025 + 0.068 * hitPothole.depth * speedNorm) * Math.min(1.3, joltMult));
            v.speed *= (1 - speedLoss);

            // 3. Brief subtle steering tug toward the wheel that dropped into the pothole
            const tugRad = Math.min(0.085, (0.015 + 0.034 * hitStrength)) * wheelSide * travelSign;
            v.heading += tugRad;

            // 4. Camera shake
            if (playerState?.onCameraShake) {
              playerState.onCameraShake(
                Math.min(0.38, 0.075 + hitStrength * 0.21),
                Math.min(0.22, 0.09 + hitStrength * 0.09)
              );
            }

            // 5. Punchy suspension thud / clunk SFX
            if (typeof this.audio.playPotholeThud === 'function') {
              this.audio.playPotholeThud(Math.min(1.0, 0.24 + hitStrength * 0.72), isHeavyHit);
            } else {
              this.audio.playCurbThump(Math.min(1.0, 0.3 + hitStrength * 0.65));
            }

            // 6. Rain splash or dusty gravel puff on deeper impacts
            if (hitPothole.depth >= 0.52 && absSpd > 14) {
              const sprayHex = this.weatherMode === 'rain' ? 0xbae6fd : 0x78716c;
              this.emitSmoke(hitPothole.x, 0.26, hitPothole.z, sprayHex, 0.58, 0.26);
            }

            // 7. Heavy high-speed hit: minor vehicle wear/damage + throttled Michigan toast
            if (isHeavyHit) {
              const wearDmg = Math.min(14, (3.2 + hitPothole.depth * 4.8) * (absSpd / 55) * Math.min(1.3, joltMult));
              this.damageVehicle(v, wearDmg, false);
              if (this.onToast && this.potholeClock - this._lastPotholeToastAt >= 6.5) {
                this._lastPotholeToastAt = this.potholeClock;
                this.onToast('OUCH! MICHIGAN POTHOLE', 'warn');
              }
            }
          }
        }
      }
    }

    // Tier-1 Solid Circle Colliders (tree trunks, heavy utility/signal/floodlight poles, statues, bollards) via O(1) spatial grid
    if (this.world?.forEachNearbyCircleCollider) {
      this.world.forEachNearbyCircleCollider(v.x, v.z, r + 1.1, (c) => {
        if (v.y > (c.height ?? 7.5)) return;
        const minDist = r + c.r;
        const dx = v.x - c.x;
        const dz = v.z - c.z;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minDist * minDist) return;

        let nx;
        let nz;
        if (dSq < 1e-6) {
          nx = -fx;
          nz = -fz;
        } else {
          const d = Math.sqrt(dSq);
          nx = dx / d;
          nz = dz / d;
        }
        v.x = c.x + nx * (minDist + 0.06);
        v.z = c.z + nz * (minDist + 0.06);

        const absSpd = Math.abs(v.speed);
        const impactDot = Math.abs(fx * nx + fz * nz);

        if (absSpd > 14 && impactDot > 0.35) {
          const intensity = Math.min(1.0, (absSpd - 10) / 40);
          const retain = Math.max(0.16, 0.58 - impactDot * 0.42);
          v.speed *= retain;
          // Deflect slightly off-center so cars slide past rather than gluing to trunks
          const crossSide = fx * nz - fz * nx;
          if (Math.abs(crossSide) > 0.08 && impactDot < 0.92) {
            v.heading += Math.sign(crossSide) * (1 - impactDot) * 0.08;
          }
          if (v.bodyGroup) {
            v.bodyPitch = Math.min(0.12, (v.bodyPitch || 0) + 0.065 * intensity);
          }
          if (isPlayer) {
            if (typeof this.audio.playTrunkThud === 'function') {
              this.audio.playTrunkThud(intensity);
            } else {
              this.audio.playCrash(Math.min(0.85, 0.25 + intensity * 0.6));
            }
            if (absSpd > 26) {
              this.audio.playCrash(Math.min(0.75, intensity * 0.72));
            }
            if (playerState?.onCameraShake) {
              playerState.onCameraShake(
                Math.min(0.68, 0.20 + intensity * 0.46),
                Math.min(0.32, 0.14 + intensity * 0.16)
              );
            }
            this.damageVehicle(v, (absSpd - 13) * 0.26 * impactDot, false);
            if (absSpd > 18) {
              this.emitSmoke(c.x + nx * (c.r + 0.3), 0.7, c.z + nz * (c.r + 0.3), 0xd6d3d1, 0.75, 0.36);
            }
          }
        } else if (absSpd > 4) {
          // Glancing brush or moderate bump: deflect smoothly without brick-walling
          v.speed *= impactDot < 0.45 ? 0.84 : 0.55;
          if (isPlayer && impactDot > 0.3) {
            if (typeof this.audio.playTrunkThud === 'function') {
              this.audio.playTrunkThud(0.28);
            } else {
              this.audio.playCurbThump(0.38);
            }
          }
        } else {
          v.speed *= 0.68;
        }
      });
    }

    // Tier-2 Knockable Small Props (benches, trash cans, mailboxes, small fences, light posts, signs, cones/barrels) via O(1) spatial grid
    if (Math.abs(v.speed) > 0.5) {
      const resolveKnockableProp = (p) => {
        if (p.knocked) return;
        if (v.y > (p.height ?? 3.5)) return;
        const propR = p.radius || 0.6;
        const dx = v.x - p.x;
        const dz = v.z - p.z;
        const minDist = r + propR;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minDist * minDist) return;

        const absSpd = Math.abs(v.speed);
        if (p.heavy) {
          const d = Math.sqrt(dSq) || 0.001;
          const nx = dx / d;
          const nz = dz / d;
          v.x = p.x + nx * (minDist + 0.05);
          v.z = p.z + nz * (minDist + 0.05);
          if (isPlayer && absSpd > 14) {
            if (typeof this.audio.playTrunkThud === 'function') {
              this.audio.playTrunkThud(Math.min(0.85, absSpd / 55));
            } else {
              this.audio.playCrash(Math.min(0.75, absSpd / 55));
            }
            if (playerState?.onCameraShake) {
              playerState.onCameraShake(Math.min(0.55, 0.18 + absSpd / 70), 0.22);
            }
            this.damageVehicle(v, (absSpd - 12) * 0.25, false);
          }
          v.speed *= 0.48;
          return;
        }

        const knockMinSpeed = p.sfx === 'plastic' ? 2.0 : 4.5;
        if (absSpd > knockMinSpeed) {
          p.knocked = true;
          p.timer = 0;
          const travelDir = Math.sign(v.speed) || 1;
          const launchSpd = Math.max(10, Math.min(34, absSpd * 0.72));
          const sideSign = ((p.x - v.x) * (-fz) + (p.z - v.z) * fx) >= 0 ? 1 : -1;
          p.vx = fx * travelDir * launchSpd + (-fz) * sideSign * (2.5 + Math.random() * 3.5);
          p.vz = fz * travelDir * launchSpd + fx * sideSign * (2.5 + Math.random() * 3.5);
          p.vy = 5.5 + Math.min(8.0, absSpd * 0.22) + Math.random() * 2.5;
          p.rotSpeedX = (4.5 + Math.random() * 4.0) * (Math.random() < 0.5 ? 1 : -1);
          p.rotSpeedZ = (3.5 + Math.random() * 4.0) * (Math.random() < 0.5 ? 1 : -1);
          v.speed *= (p.speedMult || 0.93);
          if (isPlayer) {
            const intensity = Math.min(1, absSpd / 42);
            if (typeof this.audio.playPropKnock === 'function') {
              this.audio.playPropKnock(p.sfx || 'clang', intensity);
            } else if (p.sfx === 'clang') {
              this.audio.playSignClang(intensity);
            } else {
              this.audio.playCrash(0.22);
            }
            if (playerState?.onCameraShake && p.sfx !== 'plastic' && absSpd > 10) {
              playerState.onCameraShake(Math.min(0.18, 0.06 + intensity * 0.1), 0.11);
            }
          }
        } else {
          // Very low creep speed: gentle radial push-out without brick-walling
          const d = Math.sqrt(dSq) || 0.001;
          const nx = dx / d;
          const nz = dz / d;
          v.x = p.x + nx * (minDist + 0.02);
          v.z = p.z + nz * (minDist + 0.02);
          v.speed *= 0.82;
        }
      };

      if (this.world?.forEachNearbyProp) {
        this.world.forEachNearbyProp(v.x, v.z, r + 1.5, resolveKnockableProp);
      } else {
        for (const p of this.world.props) resolveKnockableProp(p);
      }
    }

    v.mesh.position.set(v.x, v.y + (v.curbLift || 0) + (v.potholeDip || 0), v.z);
    v.mesh.rotation.y = v.heading;
  }

  // Choose next outgoing node at an intersection, avoiding U-turns unless dead-ending
  // and balancing load across outgoing blocks to prevent bunching.
  pickNextTrafficNode(v, fromId, prevId) {
    const allEdges = ADJACENCY[fromId] || [];
    if (!allEdges.length) return null;
    const options = allEdges.filter((e) => e.to !== prevId);
    const pool = options.length ? options : allEdges;
    let bestPool = pool;
    if (pool.length > 1) {
      let minLoad = Infinity;
      const loads = pool.map((edge) => {
        let count = 0;
        for (const ov of this.vehicles) {
          if (ov !== v && ov.aiFromNode === fromId && ov.aiToNode === edge.to) count++;
        }
        if (count < minLoad) minLoad = count;
        return count;
      });
      const leastBusy = pool.filter((_, idx) => loads[idx] <= minLoad + 1);
      if (leastBusy.length) bestPool = leastBusy;
    }
    return bestPool[Math.floor(Math.random() * bestPool.length)].to;
  }

  // Build a smooth quadratic Bezier turn arc from the incoming right-hand lane centerline
  // to the outgoing right-hand lane centerline, staying cleanly inside the intersection box.
  buildIntersectionTurnArc(v, prevId, nodeId, nextId) {
    const inSeg = this.getSegmentGeometry(prevId, nodeId);
    const outSeg = this.getSegmentGeometry(nodeId, nextId);
    if (!inSeg || !outSeg) return null;

    const node = NODES[nodeId];
    const inOff = this.getTrafficLaneOffset(inSeg.laneStyle, v.typeId, v.laneChoice);
    const outOff = this.getTrafficLaneOffset(outSeg.laneStyle, v.typeId, v.laneChoice);

    const turnDot = Math.max(-1, Math.min(1, inSeg.fx * outSeg.fx + inSeg.fz * outSeg.fz));
    const turnAngle = Math.acos(turnDot); // 0 = straight, PI/2 = 90 deg, PI = U-turn

    // Stop/entry margin outside the intersection asphalt box (half road width = 8.0m)
    const entryMargin = Math.min(inSeg.len * 0.35, turnAngle > 0.35 ? 10.5 : 8.5);
    const exitMargin = Math.min(outSeg.len * 0.35, turnAngle > 0.35 ? 10.5 : 8.5);

    const p0x = node.x - inSeg.fx * entryMargin + inSeg.rx * inOff;
    const p0z = node.z - inSeg.fz * entryMargin + inSeg.rz * inOff;
    const p2x = node.x + outSeg.fx * exitMargin + outSeg.rx * outOff;
    const p2z = node.z + outSeg.fz * exitMargin + outSeg.rz * outOff;

    let p1x = (p0x + p2x) * 0.5;
    let p1z = (p0z + p2z) * 0.5;

    // For turns (not straight or U-turn), intersect the two lane centerlines for the ideal
    // tangent control point, then softly clamp toward the node so tight corners never clip curbs.
    if (turnAngle > 0.2 && turnAngle < Math.PI - 0.35) {
      const denom = inSeg.fx * outSeg.fz - inSeg.fz * outSeg.fx;
      if (Math.abs(denom) > 0.08) {
        const diffX = p2x - p0x;
        const diffZ = p2z - p0z;
        const s = (diffX * outSeg.fz - diffZ * outSeg.fx) / denom;
        const ix = p0x + inSeg.fx * s;
        const iz = p0z + inSeg.fz * s;
        const dNode = Math.hypot(ix - node.x, iz - node.z);
        if (dNode <= 7.8) {
          p1x = ix;
          p1z = iz;
        } else {
          // Pull control point slightly inside the asphalt box to avoid sidewalk/oncoming clipping
          const scale = 7.8 / dNode;
          p1x = node.x + (ix - node.x) * scale;
          p1z = node.z + (iz - node.z) * scale;
        }
      }
    }

    // Approximate polyline arc length for uniform parameter progression
    let arcLen = 0;
    let prevX = p0x;
    let prevZ = p0z;
    for (let s = 1; s <= 8; s++) {
      const u = s / 8;
      const omt = 1 - u;
      const px = omt * omt * p0x + 2 * omt * u * p1x + u * u * p2x;
      const pz = omt * omt * p0z + 2 * omt * u * p1z + u * u * p2z;
      arcLen += Math.hypot(px - prevX, pz - prevZ);
      prevX = px;
      prevZ = pz;
    }

    return {
      fromNode: nodeId,
      toNode: nextId,
      p0x, p0z,
      p1x, p1z,
      p2x, p2z,
      outFx: outSeg.fx,
      outFz: outSeg.fz,
      arcLen: Math.max(4, arcLen),
      turnAngle,
      u: 0,
    };
  }

  evalQuadBezier(turn, u) {
    const c = Math.max(0, Math.min(1, u));
    const omt = 1 - c;
    return {
      x: omt * omt * turn.p0x + 2 * omt * c * turn.p1x + c * c * turn.p2x,
      z: omt * omt * turn.p0z + 2 * omt * c * turn.p1z + c * c * turn.p2z,
    };
  }

  registerStopQueueArrival(nodeId, uid) {
    let q = this.stopQueues.get(nodeId);
    if (!q) {
      q = [];
      this.stopQueues.set(nodeId, q);
    }
    if (!q.some((e) => e.uid === uid)) {
      q.push({ uid, arrivedAt: this.aiClock });
    }
  }

  leaveStopQueue(nodeId, uid) {
    const q = this.stopQueues.get(nodeId);
    if (!q) return;
    const idx = q.findIndex((e) => e.uid === uid);
    if (idx !== -1) q.splice(idx, 1);
    if (q.length === 0) this.stopQueues.delete(nodeId);
  }

  isFirstInStopQueue(nodeId, v) {
    const q = this.stopQueues.get(nodeId);
    if (!q || q.length <= 1) return true;
    // Prune stale or departed entries so STOP queues never deadlock
    for (let i = q.length - 1; i >= 0; i--) {
      const entry = q[i];
      if (this.aiClock - entry.arrivedAt > 5.5) {
        q.splice(i, 1);
        continue;
      }
      const other = this.vehicles.find((veh) => veh.uid === entry.uid);
      if (!other || other.destroyed || other.isParked || other.aiStopNode !== nodeId || other.aiStopState !== 'stopped') {
        q.splice(i, 1);
      }
    }
    if (q.length <= 1) return true;
    const me = q.find((e) => e.uid === v.uid);
    if (!me) return true;
    for (const e of q) {
      if (e.uid === v.uid) continue;
      if (e.arrivedAt < me.arrivedAt - 0.05) return false;
      if (Math.abs(e.arrivedAt - me.arrivedAt) <= 0.05 && e.uid < v.uid) return false;
    }
    return true;
  }

  hasCrossTrafficInIntersection(nodeId, v) {
    const node = NODES[nodeId];
    if (!node) return false;
    for (let i = 0; i < this.vehicles.length; i++) {
      const other = this.vehicles[i];
      if (other === v || other.destroyed || other.isParked || !other.hasDriver) continue;
      if (Math.abs(other.x - node.x) > 9.4 || Math.abs(other.z - node.z) > 9.4) continue;
      const align = Math.cos(v.heading - other.heading);
      // Yield to perpendicular/crossing traffic currently occupying the intersection box
      if (align < 0.5 && Math.abs(other.speed) > 0.6) {
        return true;
      }
    }
    return false;
  }

  updateTrafficAi(v, dt, playerState) {
    if (!v.aiFromNode || !NODES[v.aiFromNode] || !v.aiToNode || !NODES[v.aiToNode]) {
      const near = findNearestNode(v.x, v.z);
      const edges = ADJACENCY[near] || [];
      if (!edges.length) return;
      // Prefer an outgoing edge roughly aligned with current vehicle heading
      const vfx = Math.sin(v.heading);
      const vfz = Math.cos(v.heading);
      let bestEdge = edges[0];
      let bestDot = -Infinity;
      for (const e of edges) {
        const nb = NODES[e.to];
        const na = NODES[near];
        const ex = nb.x - na.x;
        const ez = nb.z - na.z;
        const el = Math.hypot(ex, ez) || 1;
        const d = (ex * vfx + ez * vfz) / el;
        if (d > bestDot) {
          bestDot = d;
          bestEdge = e;
        }
      }
      v.aiFromNode = near;
      v.aiToNode = bestEdge.to;
      v.aiTurn = null;
      if (v.aiStopNode) {
        this.leaveStopQueue(v.aiStopNode, v.uid);
        v.aiStopNode = null;
        v.aiStopState = 'none';
        v.aiStopTimer = 0;
      }
    }

    const isEmergencyExempt = Boolean(v.isPolice && (v.isPursuing || v.aiChase));
    const cruiseSpd = v.spec.maxSpeed * 0.44;
    let targetSpd = cruiseSpd;
    let aimX = v.x + Math.sin(v.heading) * 10;
    let aimZ = v.z + Math.cos(v.heading) * 10;
    let waitingAtControl = false;
    v.aiWaitReason = null;

    if (v.aiTurn) {
      const turn = v.aiTurn;
      // Advance parameter u proportionally to actual speed along the arc
      turn.u += (Math.max(0, v.speed) * dt) / turn.arcLen;

      // Slow smoothly for sharp corners (90° turns ~ 11–14 m/s, gentle bends faster, straight full speed)
      if (turn.turnAngle > 0.25) {
        const cornerFactor = Math.max(0.42, 1 - (turn.turnAngle / Math.PI) * 0.95);
        const cornerCap = Math.max(9.5, Math.min(cruiseSpd, cruiseSpd * cornerFactor));
        if (turn.u < 0.85) targetSpd = Math.min(targetSpd, cornerCap);
      }

      if (turn.u >= 1.0) {
        // Complete turn cleanly onto the outgoing right-hand lane segment
        if (v.aiStopNode) {
          this.leaveStopQueue(v.aiStopNode, v.uid);
          v.aiStopNode = null;
          v.aiStopState = 'none';
          v.aiStopTimer = 0;
        }
        v.aiFromNode = turn.fromNode;
        v.aiToNode = turn.toNode;
        v.aiTurn = null;
      } else {
        const lookDu = Math.min(0.45, Math.max(0.18, 6.0 / turn.arcLen));
        const uLook = turn.u + lookDu;
        if (uLook <= 1.0) {
          const pt = this.evalQuadBezier(turn, uLook);
          aimX = pt.x;
          aimZ = pt.z;
        } else {
          // Extend smoothly along the outgoing lane tangent past p2
          const extra = (uLook - 1.0) * turn.arcLen;
          aimX = turn.p2x + turn.outFx * extra;
          aimZ = turn.p2z + turn.outFz * extra;
        }
      }
    }

    if (!v.aiTurn) {
      const seg = this.getSegmentGeometry(v.aiFromNode, v.aiToNode);
      if (!seg) return;
      const laneOffset = this.getTrafficLaneOffset(seg.laneStyle, v.typeId, v.laneChoice);

      // Longitudinal progress along current segment (meters from aiFromNode)
      const relX = v.x - seg.na.x;
      const relZ = v.z - seg.na.z;
      const sAlong = relX * seg.fx + relZ * seg.fz;
      const distToEnd = seg.len - sAlong;

      // Intersection traffic light & STOP sign control (exempt for actively pursuing police cruisers!)
      const STOP_LINE_DIST = 11.4; // Right behind painted white stop bar & crosswalk (8.0..10.6m)
      const bumperDistToStopLine = distToEnd - v.spec.length * 0.5 - STOP_LINE_DIST;
      const axis = Math.abs(seg.fx) > Math.abs(seg.fz) ? 'ew' : 'ns';
      const ctrl = isEmergencyExempt
        ? { type: 'none', phase: 'green', timeRemaining: 99 }
        : getIntersectionControl(v.aiToNode, axis);

      const aBrake = Math.max(9.0, v.spec.brake * 0.42);
      const computeStopCap = (dStop) => (dStop <= 0.7 ? 0 : Math.sqrt(2 * aBrake * Math.max(0, dStop - 0.35)));
      let holdBeforeIntersection = false;

      if (ctrl.type === 'signal') {
        if (v.aiStopNode) {
          this.leaveStopQueue(v.aiStopNode, v.uid);
          v.aiStopNode = null;
          v.aiStopState = 'none';
          v.aiStopTimer = 0;
        }
        let mustStopForSignal = false;
        if (ctrl.phase === 'red') {
          // Stop before the stop line; if already past it into the box, finish clearing!
          if (bumperDistToStopLine > -0.8) {
            mustStopForSignal = true;
          }
        } else if (ctrl.phase === 'yellow') {
          const minStopDist = (v.speed * v.speed) / (2 * Math.max(10.5, v.spec.brake * 0.58));
          if (
            (bumperDistToStopLine > 1.8 && bumperDistToStopLine >= minStopDist * 0.74)
            || (ctrl.timeRemaining < 1.05 && bumperDistToStopLine > 0.7)
          ) {
            mustStopForSignal = true;
          }
        }

        if (mustStopForSignal && bumperDistToStopLine < 34) {
          const stopCap = computeStopCap(Math.max(0, bumperDistToStopLine));
          targetSpd = Math.min(targetSpd, stopCap);
          holdBeforeIntersection = true;
          if (bumperDistToStopLine < 5.0) {
            waitingAtControl = true;
            v.aiWaitReason = 'signal';
          }
        }
      } else if (ctrl.type === 'stop') {
        if (v.aiStopNode !== v.aiToNode) {
          if (v.aiStopNode) this.leaveStopQueue(v.aiStopNode, v.uid);
          v.aiStopNode = v.aiToNode;
          v.aiStopState = 'approaching';
          v.aiStopTimer = 0;
          v.aiStopDuration = 0.85 + Math.random() * 0.45; // Visible 0.85–1.30s complete stop
        }

        if (v.aiStopState === 'approaching') {
          if (bumperDistToStopLine < -1.0) {
            v.aiStopState = 'cleared';
          } else if (bumperDistToStopLine < 28) {
            const stopCap = computeStopCap(Math.max(0, bumperDistToStopLine));
            targetSpd = Math.min(targetSpd, stopCap);
            holdBeforeIntersection = true;
            if (bumperDistToStopLine <= 2.4 && Math.abs(v.speed) < 0.85) {
              v.aiStopState = 'stopped';
              v.aiStopTimer = 0;
              this.registerStopQueueArrival(v.aiToNode, v.uid);
              targetSpd = 0;
              waitingAtControl = true;
              v.aiWaitReason = 'stop_sign';
            }
          }
        } else if (v.aiStopState === 'stopped') {
          v.aiStopTimer += dt;
          holdBeforeIntersection = true;
          targetSpd = 0;
          waitingAtControl = true;
          v.aiWaitReason = 'stop_sign';

          if (v.aiStopTimer >= v.aiStopDuration) {
            const boxBusy = this.hasCrossTrafficInIntersection(v.aiToNode, v);
            const myTurn = this.isFirstInStopQueue(v.aiToNode, v);
            if ((!boxBusy && myTurn) || v.aiStopTimer > 3.8) {
              this.leaveStopQueue(v.aiToNode, v.uid);
              v.aiStopState = 'cleared';
              holdBeforeIntersection = false;
              waitingAtControl = false;
              v.aiWaitReason = null;
              targetSpd = Math.min(cruiseSpd, Math.max(10.5, cruiseSpd * 0.78));
            }
          }
        }
      } else if (v.aiStopNode) {
        this.leaveStopQueue(v.aiStopNode, v.uid);
        v.aiStopNode = null;
        v.aiStopState = 'none';
        v.aiStopTimer = 0;
      }

      // Enter smooth Bezier turn arc right at intersection approach margin (only when permitted to proceed!)
      const turnEntryDist = Math.min(seg.len * 0.35, 10.5);
      if (!holdBeforeIntersection && distToEnd <= turnEntryDist) {
        const nextTo = this.pickNextTrafficNode(v, v.aiToNode, v.aiFromNode);
        if (nextTo) {
          const arc = this.buildIntersectionTurnArc(v, v.aiFromNode, v.aiToNode, nextTo);
          if (arc) {
            v.aiTurn = arc;
            // Pre-slow if approaching a sharp turn
            if (arc.turnAngle > 0.25) {
              const cornerFactor = Math.max(0.42, 1 - (arc.turnAngle / Math.PI) * 0.95);
              targetSpd = Math.min(targetSpd, Math.max(9.5, cruiseSpd * cornerFactor));
            }
            const pt = this.evalQuadBezier(arc, 0.25);
            aimX = pt.x;
            aimZ = pt.z;
          } else {
            if (v.aiStopNode) {
              this.leaveStopQueue(v.aiStopNode, v.uid);
              v.aiStopNode = null;
              v.aiStopState = 'none';
              v.aiStopTimer = 0;
            }
            v.aiFromNode = v.aiToNode;
            v.aiToNode = nextTo;
          }
        }
      } else {
        // Pure-pursuit lookahead strictly along the right-hand lane centerline
        const lookahead = Math.max(8.5, Math.min(18.0, 7.0 + Math.abs(v.speed) * 0.35));
        const sTarget = Math.min(seg.len - 2.0, Math.max(0, sAlong + lookahead));
        aimX = seg.na.x + seg.fx * sTarget + seg.rx * laneOffset;
        aimZ = seg.na.z + seg.fz * sTarget + seg.rz * laneOffset;
        // Gently ease speed in the final 16m before an intersection
        if (distToEnd < turnEntryDist + 12) {
          targetSpd = Math.min(targetSpd, Math.max(13.5, cruiseSpd * 0.78));
        }
      }
    }

    // Smooth jitter-free lookahead avoidance around solid trunk/pole colliders (if nudged near curb)
    if (this.world?.forEachNearbyCircleCollider) {
      const curFx = Math.sin(v.heading);
      const curFz = Math.cos(v.heading);
      const curRx = -curFz;
      const curRz = curFx;
      let avoidLat = 0;
      const halfW = v.spec.width * 0.5 + 0.65;
      this.world.forEachNearbyCircleCollider(v.x + curFx * 4.5, v.z + curFz * 4.5, 5.5, (c) => {
        const odx = c.x - v.x;
        const odz = c.z - v.z;
        const fwd = odx * curFx + odz * curFz;
        if (fwd <= 0.4 || fwd >= 8.5) return;
        const lat = odx * curRx + odz * curRz;
        const clearance = halfW + c.r;
        if (Math.abs(lat) < clearance) {
          const weight = (1 - fwd / 8.5) * (clearance - Math.abs(lat));
          avoidLat += (lat >= 0 ? -1 : 1) * weight * 1.4;
          if (fwd < 4.5) targetSpd = Math.min(targetSpd, 8.0);
        }
      });
      if (avoidLat !== 0) {
        const clampedShift = Math.max(-3.0, Math.min(3.0, avoidLat));
        aimX += curRx * clampedShift;
        aimZ += curRz * clampedShift;
      }
    }

    const dx = aimX - v.x;
    const dz = aimZ - v.z;
    const desiredHeading = Math.atan2(dx, dz);
    let diff = desiredHeading - v.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    // Rate-limit steering input so front wheels and chassis never snap or fishtail
    const targetSteer = Math.max(-1, Math.min(1, diff * 1.45));
    const maxSteerStep = 6.5 * dt;
    v.steerSmooth += Math.max(-maxSteerStep, Math.min(maxSteerStep, targetSteer - v.steerSmooth));

    // Speed-coupled angular velocity clamp: stationary cars cannot spin in place,
    // turning cars track corners smoothly without spinning sideways.
    const absSpd = Math.abs(v.speed);
    const lowSpeedRamp = Math.min(1, absSpd / 5.5);
    const maxAngVel = v.spec.turnRate * (0.2 + 0.8 * lowSpeedRamp);
    const rawTurn = diff * 3.2 * (0.25 + 0.75 * lowSpeedRamp);
    const turnDelta = Math.max(-maxAngVel * dt, Math.min(maxAngVel * dt, rawTurn * dt));
    v.heading += turnDelta;

    const fx = Math.sin(v.heading);
    const fz = Math.cos(v.heading);

    // Yield smoothly to pedestrians actively crossing in a crosswalk directly ahead
    if (!isEmergencyExempt && this.pedMgr?.crossingPeds?.length) {
      const crossingList = this.pedMgr.crossingPeds;
      const halfL = v.spec.length * 0.5;
      const halfW = v.spec.width * 0.5 + 1.85;
      for (let pi = 0; pi < crossingList.length; pi++) {
        const cp = crossingList[pi];
        if (cp.dead) continue;
        const cdx = cp.x - v.x;
        const cdz = cp.z - v.z;
        if (cdx * cdx + cdz * cdz > 24 * 24) continue;
        const cFwd = cdx * fx + cdz * fz;
        const cGap = cFwd - halfL;
        if (cGap <= -0.3 || cGap >= 14.0) continue;
        const cLat = Math.abs(-cdx * fz + cdz * fx);
        if (cLat < halfW) {
          if (cGap < 3.0) {
            targetSpd = 0;
            waitingAtControl = true;
            v.aiWaitReason = 'crosswalk_ped';
            break;
          }
          const pedCap = Math.sqrt(2 * 11.5 * Math.max(0, cGap - 2.4));
          targetSpd = Math.min(targetSpd, pedCap);
          if (cGap < 6.5) {
            waitingAtControl = true;
            v.aiWaitReason = 'crosswalk_ped';
          }
        }
      }
    }

    // Check player blocking directly ahead
    const pdx = playerState.x - v.x;
    const pdz = playerState.z - v.z;
    const pDist = Math.hypot(pdx, pdz);
    const pFwd = pdx * fx + pdz * fz;
    const pLat = Math.abs(-pdx * fz + pdz * fx);
    const playerBlockingAhead = pFwd > 0.5 && pFwd < (v.spec.length * 0.5 + 9.0) && pLat < (v.spec.width * 0.5 + 1.4) && pDist < 14.0;
    if (playerBlockingAhead) {
      targetSpd = 0;
    }

    let yieldingToCross = false;
    const yieldCapExceeded = (v.aiYieldTimer || 0) > 2.2;

    for (const other of this.vehicles) {
      if (other === v || other.destroyed) continue;
      const odx = other.x - v.x;
      const odz = other.z - v.z;
      const fwd = odx * fx + odz * fz;
      if (fwd <= 0.5 || fwd >= 22.0) continue;

      const lat = Math.abs(-odx * fz + odz * fx);
      const halfLengths = (v.spec.length + other.spec.length) * 0.5;
      const gap = fwd - halfLengths;
      const latClearance = (v.spec.width + other.spec.width) * 0.5 + 0.35;

      // Parked vehicles: ignore unless truly blocking our lane width
      if (other.isParked || !other.hasDriver) {
        if (other.isPlayerControlled && lat < latClearance && gap < 9.0) {
          targetSpd = 0;
          break;
        }
        if (lat < Math.min(1.65, (v.spec.width + other.spec.width) * 0.42) && gap < 4.5 && !other.isPlayerControlled) {
          targetSpd = Math.min(targetSpd, 5.5);
        }
        continue;
      }

      const headingAlign = Math.cos(v.heading - other.heading);

      // Ignore opposite-lane passing traffic completely when lateral gap is safe
      if (headingAlign < -0.55) continue;

      if (headingAlign > 0.45) {
        // Same-lane car following: tight width check so bike-lane riders never trigger phantom braking
        if (lat > latClearance) continue;
        if (gap < 15.0) {
          if (gap < 2.8) {
            targetSpd = 0;
            if (other.aiWaitReason) {
              waitingAtControl = true;
              v.aiWaitReason = 'queue';
            }
            break;
          }
          // Smooth proportional speed matching + gap buffer
          const followFactor = Math.max(0, Math.min(1, (gap - 2.8) / 12.2));
          const safeSpd = other.speed * 0.92 + cruiseSpd * followFactor * 0.55;
          targetSpd = Math.min(targetSpd, Math.max(0, safeSpd));
          if (gap < 5.0 && other.aiWaitReason) {
            waitingAtControl = true;
            v.aiWaitReason = 'queue';
          }
        }
      } else if (!yieldCapExceeded && (!v.aiTurn || v.aiTurn.u < 0.25)) {
        // Cross-traffic yield at intersection approach (never stop mid-turn!)
        if (gap < 5.5 && lat < (v.spec.width + other.spec.width) * 0.5 + 1.6) {
          // Deterministic UID tie-breaker prevents mutual deadlock
          if (v.uid < other.uid && other.speed > 1.0) {
            targetSpd = 0;
            yieldingToCross = true;
            break;
          }
        }
      }
    }

    if (yieldingToCross) {
      v.aiYieldTimer = (v.aiYieldTimer || 0) + dt;
    } else {
      v.aiYieldTimer = Math.max(0, (v.aiYieldTimer || 0) - dt * 1.5);
    }

    // Stuck-traffic watchdog: suppress while legitimately waiting at red lights/STOP signs/crosswalks (<16s cap)
    if (waitingAtControl) {
      v.aiControlWaitTimer = (v.aiControlWaitTimer || 0) + dt;
    } else {
      v.aiControlWaitTimer = 0;
    }
    const legitControlHold = waitingAtControl && (v.aiControlWaitTimer || 0) < 16.0;

    if (!playerBlockingAhead && !legitControlHold && Math.abs(v.speed) < 1.2) {
      v.aiStuckTimer = (v.aiStuckTimer || 0) + dt;
      if (v.aiStuckTimer > 2.8) {
        v.aiStuckTimer = 0;
        v.aiYieldTimer = 0;
        v.aiTurn = null;
        if (v.aiStopNode) {
          this.leaveStopQueue(v.aiStopNode, v.uid);
          v.aiStopNode = null;
          v.aiStopState = 'none';
          v.aiStopTimer = 0;
        }
        const near = findNearestNode(v.x, v.z);
        const edges = ADJACENCY[near] || [];
        if (edges.length) {
          let bestEdge = edges[0];
          let bestDot = -Infinity;
          for (const e of edges) {
            const nb = NODES[e.to];
            const na = NODES[near];
            const ex = nb.x - na.x;
            const ez = nb.z - na.z;
            const el = Math.hypot(ex, ez) || 1;
            const d = (ex * fx + ez * fz) / el;
            if (d > bestDot) {
              bestDot = d;
              bestEdge = e;
            }
          }
          v.aiFromNode = near;
          v.aiToNode = bestEdge.to;
          // Give gentle forward nudge without snapping heading sideways
          v.speed = Math.max(v.speed, 6);
        }
      }
    } else {
      v.aiStuckTimer = 0;
    }

    // Smooth acceleration & braking (crisp off-the-line launch from green lights & STOP signs)
    if (v.speed < targetSpd) {
      const accelRate = v.speed < 9.0 ? v.spec.accel * 0.78 : v.spec.accel * 0.52;
      v.speed = Math.min(targetSpd, v.speed + accelRate * dt);
    } else {
      const speedErr = v.speed - targetSpd;
      if (speedErr > 1.2 || (waitingAtControl && targetSpd <= 0.1)) v.isBraking = true;
      const brakeRate = targetSpd === 0 && speedErr > 6 ? v.spec.brake * 0.85 : v.spec.brake * 0.55;
      v.speed = Math.max(targetSpd, v.speed - brakeRate * dt);
    }

    this.integrateVehicleMotion(v, dt, false, null);
  }

  updateRivalAi(v, dt) {
    if (!v.aiToNode) {
      const near = findNearestNode(v.x, v.z);
      v.aiFromNode = near;
      v.aiToNode = ADJACENCY[near][0].to;
    }
    const to = NODES[v.aiToNode];
    const dx = to.x - v.x;
    const dz = to.z - v.z;
    if (Math.hypot(dx, dz) < 10) {
      const prev = v.aiFromNode;
      v.aiFromNode = v.aiToNode;
      const opts = ADJACENCY[v.aiFromNode].filter((e) => e.to !== prev);
      const pool = opts.length ? opts : ADJACENCY[v.aiFromNode];
      pool.sort((a, b) => NODES[b.to].z - NODES[a.to].z);
      v.aiToNode = Math.random() < 0.7 ? pool[0].to : pool[Math.floor(Math.random() * pool.length)].to;
    }
    const desired = Math.atan2(dx, dz);
    let diff = desired - v.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    v.heading += Math.max(-2.6 * dt, Math.min(2.6 * dt, diff * 4 * dt));
    v.steerSmooth = Math.max(-1, Math.min(1, diff * 1.6));
    v.speed = Math.min(v.spec.maxSpeed * 0.78, v.speed + v.spec.accel * dt);
    this.integrateVehicleMotion(v, dt, false, null);
  }

  updatePoliceAi(v, dt, playerState) {
    let tx = playerState.x;
    let tz = playerState.z;

    const copNorth = v.z < RIVER_Z;
    const playerNorth = playerState.z < RIVER_Z;
    if (copNorth !== playerNorth) {
      const bridgeX = Math.abs(v.x - (-110)) < Math.abs(v.x - 240) ? -110 : 240;
      if (Math.abs(v.x - bridgeX) > 10) {
        tx = bridgeX;
        tz = copNorth ? -380 : -220;
      } else {
        tx = bridgeX;
        tz = playerNorth ? -385 : -215;
      }
    }

    const dx = tx - v.x;
    const dz = tz - v.z;
    const dist = Math.hypot(dx, dz);

    const desired = Math.atan2(dx, dz);
    let diff = desired - v.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    v.heading += Math.max(-v.spec.turnRate * 1.15 * dt, Math.min(v.spec.turnRate * 1.15 * dt, diff * 4.2 * dt));
    v.steerSmooth = Math.max(-1, Math.min(1, diff * 1.7));

    const maxChaseSpeed = v.spec.maxSpeed * (0.84 + playerState.wantedLevel * 0.05);
    const targetSpeed = dist < 5 && !playerState.inVehicle ? 6 : maxChaseSpeed;
    if (v.speed < targetSpeed) {
      v.speed = Math.min(targetSpeed, v.speed + v.spec.accel * dt);
    } else {
      v.isBraking = true;
      v.speed = Math.max(targetSpeed, v.speed - v.spec.brake * dt);
    }

    v.stuckTimer = (v.stuckTimer || 0) + (Math.abs(v.speed) < 3 ? dt : -dt);
    v.stuckTimer = Math.max(0, v.stuckTimer);
    if (v.stuckTimer > 1.4) {
      v.speed = -20;
      v.heading += 1.1;
      v.stuckTimer = 0;
    }

    this.integrateVehicleMotion(v, dt, false, null);
  }

  findNearestJackableVehicle(px, pz, maxDist = 6.2, { promote = false } = {}) {
    let best = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      const d = Math.hypot(v.x - px, v.z - pz) - Math.max(v.spec.width, v.spec.length) * 0.35;
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }

    // Also check nearby static parked lot cars; promote seamlessly into a real VehicleManager car on entry!
    if (this.parkingLotMgr) {
      const stall = this.parkingLotMgr.findNearestStall(px, pz, bestD);
      if (stall) {
        const sd = Math.hypot(stall.x - px, stall.z - pz) - Math.max(stall.width, stall.length) * 0.35;
        if (sd < bestD) {
          if (promote) {
            return this.parkingLotMgr.promoteStallToVehicle(stall, this);
          }
          return {
            isStaticParkingStall: true,
            hasDriver: false,
            x: stall.x,
            z: stall.z,
            spec: { name: stall.paintEntry.label },
          };
        }
      }
    }
    return best;
  }
}
