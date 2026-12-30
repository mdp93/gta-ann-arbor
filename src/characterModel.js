import * as THREE from 'three';
import { createContactShadowMesh } from './environment.js';

// Diverse realistic skin tones
export const SKIN_TONES = [
  '#f6d2b8',
  '#ecc09c',
  '#dfa67b',
  '#c6885c',
  '#9f643d',
  '#6e4228',
];

export const HAIR_COLORS = [
  0x181512, // Jet black
  0x3b2618, // Dark espresso brown
  0x6b4428, // Chestnut brown
  0xb5894a, // Golden blonde
  0x8c3b24, // Auburn
  0x9ca3af, // Silver / professor gray
];

// Extrude a 2D side silhouette [(zPos, yPos), ...] into a 3D mesh centered on X and aligned with +Z forward
function makeSideExtrude(points, width, bevel = 0.016, curveSegments = 6) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    const pt = points[i];
    if (pt.length === 4) {
      shape.quadraticCurveTo(pt[0], pt[1], pt[2], pt[3]);
    } else {
      shape.lineTo(pt[0], pt[1]);
    }
  }
  shape.closePath();

  const depth = Math.max(0.02, width - bevel * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments,
  });
  geom.translate(0, 0, -depth / 2);
  geom.rotateY(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

// Shared unit geometries (allocated ONCE for 60fps performance across 110+ characters!)
const GEOM = {
  // Anatomical core: pelvis, waist, sculpted chest, trapezius/clavicle bridge & neck
  pelvis:         new THREE.CylinderGeometry(0.188, 0.168, 0.21, 14),
  hipCap:         new THREE.SphereGeometry(0.102, 10, 8),
  torsoLower:     new THREE.CylinderGeometry(0.204, 0.182, 0.34, 16),
  torsoChest:     new THREE.CylinderGeometry(0.236, 0.200, 0.40, 16),
  chestUpperCap:  new THREE.SphereGeometry(0.228, 14, 10),
  shoulderBridge: new THREE.CapsuleGeometry(0.074, 0.34, 6, 12),
  shoulderCap:    new THREE.SphereGeometry(0.080, 12, 10),
  shoulderPad:    new THREE.SphereGeometry(0.112, 12, 10),
  neck:           new THREE.CylinderGeometry(0.066, 0.078, 0.15, 12),

  // Sculpted cranial head, jaw contour, brow ridge, nose & ears
  head:           new THREE.SphereGeometry(0.182, 18, 16),
  jawChin:        new THREE.SphereGeometry(0.132, 14, 10),
  browRidge:      new THREE.CapsuleGeometry(0.017, 0.145, 4, 8),
  ear:            new THREE.SphereGeometry(0.036, 8, 8),
  noseBridge:     new THREE.CapsuleGeometry(0.016, 0.036, 4, 8),
  noseTip:        new THREE.SphereGeometry(0.021, 8, 8),

  // Tapered 2-segment legs + ankle cuffs
  thigh:          new THREE.CylinderGeometry(0.104, 0.080, 0.42, 12),
  kneeJoint:      new THREE.SphereGeometry(0.078, 10, 8),
  shin:           new THREE.CylinderGeometry(0.077, 0.056, 0.39, 12),
  ankleCuff:      new THREE.CylinderGeometry(0.064, 0.060, 0.055, 10),

  // Sculpted Footwear (contoured sneaker & duty/leather boot with sole contrast)
  sneakerUpper: makeSideExtrude([
    [-0.105, -0.032],
    [0.175, -0.032],
    [0.192, -0.008, 0.162, 0.016],
    [0.065, 0.042],
    [0.015, 0.072],
    [-0.082, 0.066],
    [-0.112, 0.020],
  ], 0.138, 0.016),
  sneakerMidsole: makeSideExtrude([
    [-0.112, -0.058],
    [0.186, -0.058],
    [0.198, -0.036, 0.182, -0.026],
    [-0.108, -0.024],
  ], 0.148, 0.010),
  sneakerOutsole: new THREE.BoxGeometry(0.146, 0.014, 0.296),
  sneakerTongue:  new THREE.BoxGeometry(0.082, 0.042, 0.055),
  sneakerStripe:  new THREE.BoxGeometry(0.152, 0.024, 0.125),

  bootUpper: makeSideExtrude([
    [-0.105, -0.030],
    [0.172, -0.030],
    [0.185, 0.005, 0.145, 0.024],
    [0.052, 0.052],
    [0.026, 0.108],
    [-0.088, 0.105],
    [-0.108, 0.030],
  ], 0.140, 0.015),
  bootSole: makeSideExtrude([
    [-0.112, -0.062],
    [-0.030, -0.062],
    [-0.024, -0.048],
    [0.182, -0.058],
    [0.186, -0.026],
    [-0.110, -0.024],
  ], 0.150, 0.008),

  // Tapered 2-segment arms + sculpted hands (palm + thumb + fingers)
  upperArm:       new THREE.CylinderGeometry(0.078, 0.064, 0.31, 12),
  sleeveStripe:   new THREE.CylinderGeometry(0.074, 0.071, 0.036, 12),
  elbowJoint:     new THREE.SphereGeometry(0.061, 10, 8),
  forearm:        new THREE.CylinderGeometry(0.062, 0.048, 0.28, 12),
  wristCuff:      new THREE.CylinderGeometry(0.054, 0.051, 0.042, 10),
  handPalm:       new THREE.BoxGeometry(0.042, 0.066, 0.064),
  handFingers:    new THREE.CapsuleGeometry(0.020, 0.032, 4, 8),
  handThumb:      new THREE.CapsuleGeometry(0.013, 0.026, 4, 6),

  // Layered Clothing Details
  waistRib:       new THREE.CylinderGeometry(0.194, 0.190, 0.065, 16),
  hoodCollar:     new THREE.TorusGeometry(0.125, 0.038, 8, 16),
  hoodDraped:     new THREE.SphereGeometry(0.135, 10, 8),
  hoodiePocket: makeSideExtrude([
    [-0.02, -0.08],
    [0.028, -0.08],
    [0.022, 0.07],
    [-0.02, 0.08],
  ], 0.26, 0.012),
  drawstring:     new THREE.CylinderGeometry(0.007, 0.007, 0.16, 6),
  placketStrip:   new THREE.BoxGeometry(0.036, 0.54, 0.025),
  badgePatch:     new THREE.PlaneGeometry(0.14, 0.14),
  fullPatch:      new THREE.PlaneGeometry(0.24, 0.21),
  backNumberPatch:new THREE.PlaneGeometry(0.24, 0.26),
  jacketLapel:    new THREE.BoxGeometry(0.054, 0.42, 0.028),
  tieStrip:       new THREE.BoxGeometry(0.044, 0.36, 0.022),

  // Police Tactical Vest, Badge, Radio & Duty Belt
  policeVest:     new THREE.CylinderGeometry(0.252, 0.224, 0.42, 16),
  vestStrap:      new THREE.BoxGeometry(0.065, 0.14, 0.18),
  vestPlate:      new THREE.BoxGeometry(0.24, 0.26, 0.035),
  copBadge:       new THREE.CylinderGeometry(0.034, 0.028, 0.018, 6),
  copCapBadge:    new THREE.CylinderGeometry(0.022, 0.018, 0.014, 6),
  dutyBelt:       new THREE.CylinderGeometry(0.208, 0.208, 0.068, 16),
  beltBuckle:     new THREE.BoxGeometry(0.06, 0.055, 0.03),
  beltHolster:    new THREE.BoxGeometry(0.058, 0.14, 0.095),
  beltPouch:      new THREE.BoxGeometry(0.055, 0.085, 0.055),
  shoulderMic:    new THREE.BoxGeometry(0.038, 0.062, 0.032),

  // Hair & Headwear (Short, Long, Ponytail, Bun, Caps, Beanie, Patrol Cap, Shako, Winged Helmet)
  hairShortCrown: new THREE.SphereGeometry(0.191, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
  hairFringe:     new THREE.SphereGeometry(0.138, 12, 8),
  hairSideburn:   new THREE.CapsuleGeometry(0.022, 0.065, 4, 6),
  hairNape:       new THREE.CylinderGeometry(0.135, 0.105, 0.11, 12, 1, false, Math.PI * 0.65, Math.PI * 1.7),
  hairLongSide:   new THREE.CapsuleGeometry(0.038, 0.18, 5, 8),
  hairLongCascade:new THREE.CapsuleGeometry(0.132, 0.18, 6, 12),
  hairTie:        new THREE.TorusGeometry(0.036, 0.012, 6, 12),
  ponytailUpper:  new THREE.CapsuleGeometry(0.046, 0.13, 5, 10),
  ponytailTip:    new THREE.ConeGeometry(0.042, 0.14, 10),
  hairBun:        new THREE.SphereGeometry(0.082, 12, 10),

  capDome:        new THREE.SphereGeometry(0.193, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
  capButton:      new THREE.SphereGeometry(0.018, 6, 6),
  capBrim: makeSideExtrude([
    [-0.02, -0.006],
    [0.155, -0.022],
    [0.162, -0.004],
    [-0.02, 0.014],
  ], 0.225, 0.006),
  copCapCrown:    new THREE.CylinderGeometry(0.208, 0.184, 0.085, 8),
  copCapBand:     new THREE.CylinderGeometry(0.187, 0.187, 0.042, 14),

  beanieDome:     new THREE.SphereGeometry(0.195, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
  beanieCuff:     new THREE.TorusGeometry(0.168, 0.034, 8, 18),
  beaniePom:      new THREE.SphereGeometry(0.052, 10, 8),

  shakoHat:       new THREE.CylinderGeometry(0.192, 0.182, 0.24, 16),
  shakoPlume:     new THREE.CapsuleGeometry(0.038, 0.16, 5, 8),

  helmetShell:    new THREE.SphereGeometry(0.206, 18, 14),
  helmetSpine:    new THREE.CapsuleGeometry(0.028, 0.28, 5, 10),
  helmetWingSide: makeSideExtrude([
    [-0.06, -0.035],
    [0.11, 0.010],
    [0.13, 0.055],
    [-0.04, 0.048],
  ], 0.032, 0.006),
  helmetVisor:    new THREE.CylinderGeometry(0.196, 0.196, 0.078, 14, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
  facemaskArc:    new THREE.TorusGeometry(0.155, 0.011, 6, 12, Math.PI * 0.78),
  facemaskStrut:  new THREE.CylinderGeometry(0.009, 0.009, 0.11, 6),

  // Eyewear & Audio Accessories
  glassesRim:     new THREE.BoxGeometry(0.076, 0.046, 0.015),
  glassesLens:    new THREE.PlaneGeometry(0.064, 0.034),
  glassesArm:     new THREE.BoxGeometry(0.009, 0.009, 0.15),
  aviatorLens:    new THREE.CylinderGeometry(0.038, 0.034, 0.016, 12),
  sportVisorLens: new THREE.CylinderGeometry(0.190, 0.190, 0.058, 14, 1, true, -Math.PI * 0.32, Math.PI * 0.64),
  headphoneBand:  new THREE.TorusGeometry(0.192, 0.014, 6, 16, Math.PI * 1.05),
  headphoneCup:   new THREE.CylinderGeometry(0.052, 0.052, 0.038, 12),

  // Ergonomic Student Backpack & Campus Props
  backpackShell: makeSideExtrude([
    [-0.08, -0.19],
    [0.08, -0.19],
    [0.09, 0.12, 0.04, 0.19],
    [-0.07, 0.19],
  ], 0.30, 0.028),
  backpackPocket: makeSideExtrude([
    [-0.03, -0.10],
    [0.035, -0.10],
    [0.030, 0.07],
    [-0.03, 0.08],
  ], 0.24, 0.016),
  backpackStrap:  new THREE.BoxGeometry(0.050, 0.38, 0.25),
  waterBottle:    new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10),
  coffeeCup:      new THREE.CylinderGeometry(0.045, 0.034, 0.13, 10),
  coffeeSleeve:   new THREE.CylinderGeometry(0.043, 0.039, 0.06, 10),
  coffeeLid:      new THREE.CylinderGeometry(0.048, 0.048, 0.022, 10),
  phone:          new THREE.BoxGeometry(0.065, 0.012, 0.12),
  bookBag:        new THREE.BoxGeometry(0.08, 0.28, 0.36),
  toteBag:        new THREE.BoxGeometry(0.11, 0.30, 0.26),
  skateboard:     new THREE.BoxGeometry(0.24, 0.028, 0.78),
  skateWheel:     new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8),
  brassHorn:      new THREE.ConeGeometry(0.16, 0.42, 12),
};

// Cached procedural face, emblem & badge textures
const faceTexCache = new Map();
function getFaceTexture(skinHex, expression = 'neutral') {
  const key = `${skinHex}_${expression}`;
  if (faceTexCache.has(key)) return faceTexCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  // Soft facial contour warmth (cheeks, nose bridge, forehead highlight)
  ctx.fillStyle = 'rgba(180, 92, 72, 0.15)';
  ctx.fillRect(92, 130, 24, 15);
  ctx.fillRect(140, 130, 24, 15);
  ctx.fillStyle = 'rgba(255, 245, 235, 0.12)';
  ctx.fillRect(122, 102, 12, 34);
  ctx.fillStyle = 'rgba(70, 38, 26, 0.10)';
  ctx.fillRect(96, 166, 64, 14);

  // Expressive eyebrows
  ctx.fillStyle = '#221710';
  if (expression === 'stern') {
    ctx.beginPath();
    ctx.moveTo(98, 104); ctx.lineTo(118, 109); ctx.lineTo(118, 113); ctx.lineTo(98, 108); ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(158, 104); ctx.lineTo(138, 109); ctx.lineTo(138, 113); ctx.lineTo(158, 108); ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(100, 105, 18, 4);
    ctx.fillRect(138, 105, 18, 4);
  }

  // Upper eyelid lash line + sclera + rich iris + pupil + catchlight sparkle
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(102, 115, 15, 9);
  ctx.fillRect(139, 115, 15, 9);

  ctx.fillStyle = '#1f1612';
  ctx.fillRect(101, 113, 17, 2.5);
  ctx.fillRect(138, 113, 17, 2.5);

  ctx.fillStyle = '#33485e';
  ctx.fillRect(106, 116, 8, 7.5);
  ctx.fillRect(143, 116, 8, 7.5);

  ctx.fillStyle = '#090b10';
  ctx.fillRect(108, 118, 4.5, 4.5);
  ctx.fillRect(145, 118, 4.5, 4.5);

  // Specular eye catchlight
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(111, 117, 2, 2);
  ctx.fillRect(148, 117, 2, 2);

  // Subtle under-nose shadow & sculpted lips
  ctx.fillStyle = 'rgba(85, 44, 34, 0.22)';
  ctx.fillRect(122, 140, 12, 4);

  ctx.fillStyle = 'rgba(122, 54, 48, 0.82)';
  if (expression === 'smile') {
    ctx.fillRect(116, 152, 24, 4);
    ctx.fillRect(113, 150, 4, 3);
    ctx.fillRect(139, 150, 4, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(119, 152, 18, 2);
  } else if (expression === 'stern') {
    ctx.fillRect(118, 153, 20, 3.5);
    ctx.fillRect(115, 155, 4, 2.5);
    ctx.fillRect(137, 155, 4, 2.5);
  } else {
    ctx.fillRect(118, 152, 20, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTexCache.set(key, tex);
  return tex;
}

const emblemCache = new Map();
function getEmblemMat(kind) {
  if (emblemCache.has(kind)) return emblemCache.get(kind);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);

  if (kind === 'block_m') {
    ctx.fillStyle = '#ffcb05';
    ctx.font = '900 96px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#00274c';
    ctx.lineWidth = 8;
    ctx.strokeText('M', 64, 68);
    ctx.fillText('M', 64, 68);
  } else if (kind === 'jersey_1') {
    ctx.fillStyle = '#ffcb05';
    ctx.font = '900 92px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeText('1', 64, 68);
    ctx.fillText('1', 64, 68);
  } else if (kind === 'rival_o') {
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 92px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 8;
    ctx.strokeText('O', 64, 68);
    ctx.fillText('O', 64, 68);
  } else if (kind === 'aapd_patch') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, 36, 108, 52);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 38, 104, 48);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 32px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AAPD', 64, 63);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  emblemCache.set(kind, mat);
  return mat;
}

const matCache = new Map();
function getStdMat(hex, roughness = 0.66, metalness = 0.06) {
  const key = `${hex}_${roughness}_${metalness}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness, metalness }));
  }
  return matCache.get(key);
}

let visorGlassMat = null;
function getVisorGlassMat() {
  if (!visorGlassMat) {
    visorGlassMat = THREE.MeshPhysicalMaterial
      ? new THREE.MeshPhysicalMaterial({
          color: 0x0c1929,
          roughness: 0.08,
          metalness: 0.35,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x0c1929,
          roughness: 0.14,
          metalness: 0.55,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
        });
  }
  return visorGlassMat;
}

/**
 * Builds a high-fidelity, multi-jointed 3D human character with rounded/tapered limbs,
 * ankle/knee/hip & wrist/elbow/shoulder articulation, sculpted head & hair styles
 * (short, long, ponytail, bun, caps, beanies, shako, AAPD patrol cap, winged football helmet),
 * facial accents (brows, glasses, sunglasses, visors), hands, contrast-sole sneakers/boots,
 * and layered UM / Ann Arbor outfits.
 */
export function buildRealisticCharacter({
  archetype = 'um_student', // 'player' | 'um_student' | 'varsity' | 'professor' | 'medic' | 'marching_band' | 'jogger' | 'skater' | 'townie' | 'rival' | 'cop' | 'hacker'
  isPlayer = false,
  shirtColor = 0x00274c,
  sleeveColor = null,
  trimColor = 0xffcb05,
  pantsColor = 0x1e293b,
  shoeColor = 0xf8fafc,
  soleColor = null,
  footwearStyle = 'auto', // 'auto' | 'sneaker' | 'boot'
  skinHex = null,
  hairStyle = 'auto', // 'short' | 'long' | 'ponytail' | 'bun' | 'cap' | 'beanie' | 'shako' | 'cop_cap' | 'winged_helmet'
  hairColor = null,
  hasBackpack = false,
  backpackColor = 0x1f2937,
  hasGlasses = false,
  hasSunglasses = false,
  hasVisor = false,
  hasHeadphones = false,
  propType = 'none', // 'none' | 'coffee' | 'phone' | 'briefcase' | 'tote' | 'skateboard' | 'horn'
  heightScale = 1.0,
  buildScale = 1.0,
  includeContactShadow = true,
} = {}) {
  const castShadows = Boolean(isPlayer || archetype === 'player');
  const group = new THREE.Group();
  group.scale.set(heightScale * buildScale, heightScale, heightScale * buildScale);

  const contactShadow = includeContactShadow
    ? createContactShadowMesh({
        width: 1.06,
        length: 0.94,
        baseOpacity: 0.56,
        shape: 'character',
        yOffset: 0.032,
      })
    : null;
  if (contactShadow) {
    group.add(contactShadow);
  }

  const chosenSkin = skinHex || SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
  const chosenHairColor = hairColor ?? HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];

  const skinMat = getStdMat(chosenSkin, 0.54, 0.03);
  const bodyShirtMat = getStdMat(shirtColor, 0.64, 0.06);
  const armSleeveMat = getStdMat(sleeveColor ?? shirtColor, 0.60, 0.08);
  const accentMat = getStdMat(trimColor, 0.48, 0.14);
  const pantsMat = getStdMat(pantsColor, 0.76, 0.04);

  const useBoots = footwearStyle === 'boot' || (
    footwearStyle === 'auto' && (archetype === 'cop' || archetype === 'professor' || shoeColor === 0x111827 || shoeColor === 0x451a03)
  );
  const resolvedSoleHex = soleColor ?? (useBoots ? 0x1f2937 : 0xf8fafc);
  const shoeUpperMat = getStdMat(shoeColor, useBoots ? 0.38 : 0.50, useBoots ? 0.16 : 0.08);
  const shoeMidsoleMat = getStdMat(resolvedSoleHex, 0.68, 0.03);
  const shoeOutsoleMat = getStdMat(0x111827, 0.85, 0.04);

  const hairMat = getStdMat(chosenHairColor, 0.74, 0.06);
  const darkMetalMat = getStdMat(0x1e293b, 0.30, 0.78);
  const tacticalBlackMat = getStdMat(0x111827, 0.52, 0.24);
  const goldBrassMat = getStdMat(0xfbbf24, 0.20, 0.90);
  const chromeMat = getStdMat(0xe2e8f0, 0.18, 0.88);
  const whiteMat = getStdMat(0xf8fafc, 0.55, 0.04);

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // 1. SCULPTED PELVIS & THREE-JOINT LEGS (Hip -> Tapered Thigh -> Knee -> Tapered Calf -> Ankle -> Sneaker/Boot)
  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = 0.92;
  bodyRoot.add(pelvisGroup);

  const pelvis = new THREE.Mesh(GEOM.pelvis, pantsMat);
  pelvis.scale.set(1.05, 1.0, 0.76);
  pelvisGroup.add(pelvis);

  const makeArticulatedLeg = (xOff) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(xOff, 0.91, 0);

    const hipBall = new THREE.Mesh(GEOM.hipCap, pantsMat);
    hipBall.scale.set(0.96, 0.92, 0.94);
    hipPivot.add(hipBall);

    const isShorts = archetype === 'jogger';
    const thigh = new THREE.Mesh(GEOM.thigh, isShorts ? skinMat : pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = castShadows;
    hipPivot.add(thigh);

    if (isShorts) {
      const shortsLeg = new THREE.Mesh(GEOM.thigh, pantsMat);
      shortsLeg.scale.set(1.08, 0.52, 1.08);
      shortsLeg.position.y = -0.105;
      hipPivot.add(shortsLeg);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.43, 0);
    hipPivot.add(kneePivot);

    const kneeBall = new THREE.Mesh(GEOM.kneeJoint, isShorts ? skinMat : pantsMat);
    kneePivot.add(kneeBall);

    const shin = new THREE.Mesh(GEOM.shin, isShorts ? skinMat : pantsMat);
    shin.position.y = -0.20;
    shin.castShadow = castShadows;
    kneePivot.add(shin);

    // Pant hem cuff or athletic crew sock above ankle
    const cuff = new THREE.Mesh(GEOM.ankleCuff, isShorts ? whiteMat : pantsMat);
    cuff.position.y = -0.375;
    kneePivot.add(cuff);

    // Articulated ankle & contoured footwear with sole contrast
    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.415, 0);
    kneePivot.add(anklePivot);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.005, 0.02);
    anklePivot.add(shoeGroup);

    if (useBoots) {
      const bUpper = new THREE.Mesh(GEOM.bootUpper, shoeUpperMat);
      bUpper.castShadow = false;
      const bSole = new THREE.Mesh(GEOM.bootSole, shoeMidsoleMat);
      shoeGroup.add(bUpper, bSole);
    } else {
      const sUpper = new THREE.Mesh(GEOM.sneakerUpper, shoeUpperMat);
      sUpper.castShadow = false;
      const sMid = new THREE.Mesh(GEOM.sneakerMidsole, shoeMidsoleMat);
      const sOut = new THREE.Mesh(GEOM.sneakerOutsole, shoeOutsoleMat);
      sOut.position.set(0, -0.056, 0.036);
      const tongue = new THREE.Mesh(GEOM.sneakerTongue, whiteMat);
      tongue.position.set(0, 0.055, 0.032);
      tongue.rotation.x = -0.35;
      const stripe = new THREE.Mesh(GEOM.sneakerStripe, accentMat);
      stripe.position.set(0, 0.006, 0.025);
      stripe.rotation.x = 0.14;
      shoeGroup.add(sUpper, sMid, sOut, tongue, stripe);
    }

    return { hipPivot, kneePivot, anklePivot };
  };

  const leftLeg = makeArticulatedLeg(-0.122);
  const rightLeg = makeArticulatedLeg(0.122);
  bodyRoot.add(leftLeg.hipPivot, rightLeg.hipPivot);

  // 2. SCULPTED TORSO, SHOULDERS & LAYERED OUTFIT DETAILS
  const spineGroup = new THREE.Group();
  spineGroup.position.y = 0.97;
  bodyRoot.add(spineGroup);

  const lowerTorso = new THREE.Mesh(GEOM.torsoLower, bodyShirtMat);
  lowerTorso.scale.set(1.04, 1.0, 0.72);
  lowerTorso.position.y = 0.17;
  lowerTorso.castShadow = castShadows;
  spineGroup.add(lowerTorso);

  const chest = new THREE.Mesh(GEOM.torsoChest, bodyShirtMat);
  chest.scale.set(1.10, 1.0, 0.74);
  chest.position.y = 0.45;
  chest.castShadow = castShadows;
  spineGroup.add(chest);

  // Rounded upper pectoral / trapezius dome & clavicle shoulder bridge so torso never looks like a flat-top can
  const chestTop = new THREE.Mesh(GEOM.chestUpperCap, bodyShirtMat);
  chestTop.scale.set(1.12, 0.42, 0.72);
  chestTop.position.y = 0.63;
  spineGroup.add(chestTop);

  const shoulderYoke = new THREE.Mesh(GEOM.shoulderBridge, bodyShirtMat);
  shoulderYoke.rotation.z = Math.PI / 2;
  shoulderYoke.scale.set(0.88, 1.0, 0.85);
  shoulderYoke.position.set(0, 0.61, -0.01);
  spineGroup.add(shoulderYoke);

  const isFootball = hairStyle === 'winged_helmet';
  const isVarsity = (archetype === 'varsity' || archetype === 'player') && !isFootball;
  const isHoodie = archetype === 'um_student' || archetype === 'skater' || archetype === 'hacker';

  // Ribbed waist hem on hoodies, varsity jackets & rival jackets
  if (isVarsity || isHoodie || archetype === 'rival') {
    const hemMat = isVarsity ? accentMat : bodyShirtMat;
    const waistRib = new THREE.Mesh(GEOM.waistRib, hemMat);
    waistRib.scale.set(1.06, 1.0, 0.75);
    waistRib.position.y = 0.03;
    spineGroup.add(waistRib);
  }

  if (isFootball) {
    // Broad sculpted football shoulder pads + #1 Block M Wolverine Jersey front & back!
    for (const sx of [-0.26, 0.26]) {
      const pad = new THREE.Mesh(GEOM.shoulderPad, bodyShirtMat);
      pad.scale.set(1.18, 0.78, 1.02);
      pad.position.set(sx, 0.63, 0);
      spineGroup.add(pad);
    }
    const frontNum = new THREE.Mesh(GEOM.fullPatch, getEmblemMat('jersey_1'));
    frontNum.position.set(0, 0.47, 0.184);
    const backNum = new THREE.Mesh(GEOM.backNumberPatch, getEmblemMat('jersey_1'));
    backNum.position.set(0, 0.48, -0.184);
    backNum.rotation.y = Math.PI;
    const vCollar = new THREE.Mesh(GEOM.hoodCollar, accentMat);
    vCollar.rotation.x = Math.PI / 2;
    vCollar.scale.set(0.75, 0.65, 0.55);
    vCollar.position.set(0, 0.68, 0.01);
    spineGroup.add(frontNum, backNum, vCollar);
  } else if (isVarsity) {
    // Varsity letterman snap-button front placket, rib-knit collar & left-chest chenille Block 'M'
    const collar = new THREE.Mesh(GEOM.hoodCollar, accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(0.82, 0.76, 0.65);
    collar.position.set(0, 0.68, -0.01);
    const placket = new THREE.Mesh(GEOM.placketStrip, accentMat);
    placket.position.set(0, 0.36, 0.178);
    const patch = new THREE.Mesh(GEOM.badgePatch, getEmblemMat('block_m'));
    patch.position.set(-0.095, 0.51, 0.186);
    spineGroup.add(collar, placket, patch);
  } else if (isHoodie) {
    // Sculpted hoodie draped hood + front kangaroo pocket + drawstrings + Block 'M' chest graphic
    const hoodRing = new THREE.Mesh(GEOM.hoodCollar, bodyShirtMat);
    hoodRing.rotation.x = Math.PI / 2 + 0.18;
    hoodRing.scale.set(1.05, 0.95, 0.95);
    hoodRing.position.set(0, 0.69, -0.03);
    const hoodBack = new THREE.Mesh(GEOM.hoodDraped, bodyShirtMat);
    hoodBack.scale.set(1.05, 0.78, 0.72);
    hoodBack.position.set(0, 0.62, -0.17);
    const pocket = new THREE.Mesh(GEOM.hoodiePocket, bodyShirtMat);
    pocket.position.set(0, 0.19, 0.165);
    for (const dx of [-0.045, 0.045]) {
      const cord = new THREE.Mesh(GEOM.drawstring, whiteMat);
      cord.position.set(dx, 0.56, 0.182);
      spineGroup.add(cord);
    }
    const patch = new THREE.Mesh(GEOM.fullPatch, getEmblemMat('block_m'));
    patch.position.set(0, 0.49, 0.185);
    spineGroup.add(hoodRing, hoodBack, pocket, patch);
  } else if (archetype === 'rival') {
    // Rival Buckeye scarlet-and-gray athletic jacket/hoodie + chest emblem
    const hoodRing = new THREE.Mesh(GEOM.hoodCollar, accentMat);
    hoodRing.rotation.x = Math.PI / 2 + 0.15;
    hoodRing.position.set(0, 0.69, -0.03);
    const rivalPatch = new THREE.Mesh(GEOM.badgePatch, getEmblemMat('rival_o'));
    rivalPatch.position.set(0, 0.50, 0.186);
    spineGroup.add(hoodRing, rivalPatch);
  } else if (archetype === 'professor' || archetype === 'medic' || archetype === 'townie') {
    // Open blazer / lab coat / layered townie jacket over contrast inner shirt
    const innerColor = archetype === 'medic' ? 0x0284c7 : archetype === 'townie' ? 0xf1f5f9 : 0xe2e8f0;
    const innerFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.036), getStdMat(innerColor, 0.6));
    innerFront.position.set(0, 0.40, 0.168);
    spineGroup.add(innerFront);
    for (const sx of [-0.095, 0.095]) {
      const lapel = new THREE.Mesh(GEOM.jacketLapel, bodyShirtMat);
      lapel.position.set(sx, 0.46, 0.180);
      lapel.rotation.z = sx * 0.15;
      spineGroup.add(lapel);
    }
    if (archetype === 'professor') {
      const tie = new THREE.Mesh(GEOM.tieStrip, accentMat);
      tie.position.set(0, 0.42, 0.184);
      spineGroup.add(tie);
    } else if (archetype === 'medic') {
      // Stethoscope loop around neck
      const steth = new THREE.Mesh(GEOM.hoodCollar, darkMetalMat);
      steth.rotation.x = Math.PI / 2 + 0.35;
      steth.scale.set(0.82, 1.05, 0.35);
      steth.position.set(0, 0.63, 0.04);
      spineGroup.add(steth);
    }
  } else if (archetype === 'marching_band') {
    // Maize cross-sash & gold shoulder epaulets
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.37), accentMat);
    sash.position.set(0, 0.42, 0);
    sash.rotation.z = 0.48;
    spineGroup.add(sash);
    for (const sx of [-0.27, 0.27]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.13), goldBrassMat);
      ep.position.set(sx, 0.66, 0);
      spineGroup.add(ep);
    }
  } else if (archetype === 'cop') {
    // Sculpted AAPD ballistic tactical vest, gold shield badge, shoulder mic, back patch & full duty belt!
    const vest = new THREE.Mesh(GEOM.policeVest, tacticalBlackMat);
    vest.scale.set(1.09, 1.0, 0.77);
    vest.position.y = 0.43;
    vest.castShadow = false;
    spineGroup.add(vest);

    const frontPlate = new THREE.Mesh(GEOM.vestPlate, darkMetalMat);
    frontPlate.position.set(0, 0.44, 0.182);
    spineGroup.add(frontPlate);

    for (const sx of [-0.14, 0.14]) {
      const vStrap = new THREE.Mesh(GEOM.vestStrap, tacticalBlackMat);
      vStrap.position.set(sx, 0.63, 0);
      spineGroup.add(vStrap);
    }

    const copBadge = new THREE.Mesh(GEOM.copBadge, goldBrassMat);
    copBadge.rotation.x = Math.PI / 2;
    copBadge.position.set(-0.085, 0.53, 0.20);
    spineGroup.add(copBadge);

    const backPatch = new THREE.Mesh(GEOM.badgePatch, getEmblemMat('aapd_patch'));
    backPatch.scale.set(1.35, 0.85, 1);
    backPatch.position.set(0, 0.49, -0.195);
    backPatch.rotation.y = Math.PI;
    spineGroup.add(backPatch);

    const mic = new THREE.Mesh(GEOM.shoulderMic, tacticalBlackMat);
    mic.position.set(-0.15, 0.61, 0.13);
    spineGroup.add(mic);

    const belt = new THREE.Mesh(GEOM.dutyBelt, tacticalBlackMat);
    belt.scale.set(1.07, 1.0, 0.77);
    belt.position.y = 0.04;
    const buckle = new THREE.Mesh(GEOM.beltBuckle, chromeMat);
    buckle.position.set(0, 0.04, 0.165);
    const holster = new THREE.Mesh(GEOM.beltHolster, tacticalBlackMat);
    holster.position.set(0.22, -0.02, 0.02);
    const pouchL = new THREE.Mesh(GEOM.beltPouch, tacticalBlackMat);
    pouchL.position.set(-0.21, 0.04, 0.05);
    const pouchBack = new THREE.Mesh(GEOM.beltPouch, tacticalBlackMat);
    pouchBack.position.set(-0.12, 0.04, -0.15);
    spineGroup.add(belt, buckle, holster, pouchL, pouchBack);
  }

  // Ergonomic Student Backpack with contoured shell, pocket, shoulder straps & side water bottle!
  let backpackGroup = null;
  if (hasBackpack) {
    backpackGroup = new THREE.Group();
    const bpMat = getStdMat(backpackColor, 0.72, 0.06);
    const pack = new THREE.Mesh(GEOM.backpackShell, bpMat);
    pack.position.set(0, 0.44, -0.23);
    pack.castShadow = false;
    backpackGroup.add(pack);

    const pkt = new THREE.Mesh(GEOM.backpackPocket, accentMat);
    pkt.position.set(0, 0.36, -0.32);
    backpackGroup.add(pkt);

    const bottle = new THREE.Mesh(GEOM.waterBottle, chromeMat);
    bottle.position.set(0.165, 0.35, -0.22);
    backpackGroup.add(bottle);

    for (const sx of [-0.125, 0.125]) {
      const strap = new THREE.Mesh(GEOM.backpackStrap, tacticalBlackMat);
      strap.position.set(sx, 0.47, -0.02);
      backpackGroup.add(strap);
    }
    spineGroup.add(backpackGroup);
  }

  // 3. NECK, SCULPTED HEAD, FACIAL ACCENTS & DIVERSE HAIR / HEADWEAR
  const neck = new THREE.Mesh(GEOM.neck, skinMat);
  neck.position.set(0, 0.73, -0.01);
  spineGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.91;
  spineGroup.add(headGroup);

  const expression = (archetype === 'rival' || archetype === 'cop')
    ? 'stern'
    : (Math.random() < 0.55 ? 'smile' : 'neutral');
  const faceMat = new THREE.MeshStandardMaterial({
    map: getFaceTexture(chosenSkin, expression),
    roughness: 0.54,
    metalness: 0.03,
  });

  const headMesh = new THREE.Mesh(GEOM.head, faceMat);
  headMesh.scale.set(0.90, 1.04, 0.96);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = castShadows;
  headGroup.add(headMesh);

  // Subtle lower jaw/chin contour & sculpted brow ridge for non-spherical human facial structure
  const jaw = new THREE.Mesh(GEOM.jawChin, skinMat);
  jaw.scale.set(0.86, 0.78, 0.92);
  jaw.position.set(0, -0.068, 0.028);
  headGroup.add(jaw);

  const brow = new THREE.Mesh(GEOM.browRidge, skinMat);
  brow.rotation.z = Math.PI / 2;
  brow.position.set(0, 0.048, 0.162);
  headGroup.add(brow);

  // Rounded 3D nose bridge + soft tip + contoured ears
  const noseBridge = new THREE.Mesh(GEOM.noseBridge, skinMat);
  noseBridge.rotation.x = -0.32;
  noseBridge.position.set(0, 0.008, 0.172);
  const noseTip = new THREE.Mesh(GEOM.noseTip, skinMat);
  noseTip.position.set(0, -0.016, 0.188);
  headGroup.add(noseBridge, noseTip);

  for (const sx of [-0.166, 0.166]) {
    const ear = new THREE.Mesh(GEOM.ear, skinMat);
    ear.scale.set(0.55, 1.08, 0.78);
    ear.position.set(sx, -0.005, -0.012);
    headGroup.add(ear);
  }

  // Facial Accents: Eyeglasses, Aviator/Wayfarer Sunglasses, or Sport Visor
  if (hasSunglasses) {
    for (const gx of [-0.062, 0.062]) {
      const lens = new THREE.Mesh(GEOM.aviatorLens, getVisorGlassMat());
      lens.rotation.x = Math.PI / 2;
      lens.scale.set(1.12, 1.0, 0.82);
      lens.position.set(gx, 0.026, 0.174);
      headGroup.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.010, 0.016), goldBrassMat);
    bridge.position.set(0, 0.042, 0.178);
    headGroup.add(bridge);
    for (const sx of [-0.105, 0.105]) {
      const arm = new THREE.Mesh(GEOM.glassesArm, goldBrassMat);
      arm.position.set(sx, 0.030, 0.095);
      headGroup.add(arm);
    }
  } else if (hasGlasses) {
    for (const gx of [-0.058, 0.058]) {
      const rim = new THREE.Mesh(GEOM.glassesRim, darkMetalMat);
      rim.position.set(gx, 0.024, 0.174);
      const lens = new THREE.Mesh(GEOM.glassesLens, getVisorGlassMat());
      lens.position.set(gx, 0.024, 0.183);
      headGroup.add(rim, lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.012, 0.016), darkMetalMat);
    bridge.position.set(0, 0.030, 0.178);
    headGroup.add(bridge);
    for (const sx of [-0.102, 0.102]) {
      const arm = new THREE.Mesh(GEOM.glassesArm, darkMetalMat);
      arm.position.set(sx, 0.026, 0.095);
      headGroup.add(arm);
    }
  }

  if (hasVisor && hairStyle !== 'winged_helmet') {
    const sVisor = new THREE.Mesh(GEOM.sportVisorLens, getVisorGlassMat());
    sVisor.position.set(0, 0.022, 0.005);
    headGroup.add(sVisor);
  }

  // Over-ear Studio Headphones with headband arc
  if (hasHeadphones) {
    const band = new THREE.Mesh(GEOM.headphoneBand, darkMetalMat);
    band.position.set(0, 0.025, -0.01);
    headGroup.add(band);
    for (const hx of [-0.182, 0.182]) {
      const cup = new THREE.Mesh(GEOM.headphoneCup, darkMetalMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.005, -0.005);
      const ring = new THREE.Mesh(GEOM.hairTie, accentMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(hx + Math.sign(hx) * 0.016, 0.005, -0.005);
      headGroup.add(cup, ring);
    }
  }

  // Hair Variations & Headwear
  let resolvedHair = hairStyle;
  if (resolvedHair === 'auto') {
    const styles = ['short', 'long', 'ponytail', 'bun', 'cap', 'beanie'];
    resolvedHair = styles[Math.floor(Math.random() * styles.length)];
  }

  if (resolvedHair === 'cop_cap') {
    // Authentic 8-point AAPD Patrol Cap with gloss visor & gold cap badge
    const capNavy = getStdMat(0x0b132b, 0.45, 0.12);
    const band = new THREE.Mesh(GEOM.copCapBand, tacticalBlackMat);
    band.position.y = 0.085;
    const crown = new THREE.Mesh(GEOM.copCapCrown, capNavy);
    crown.scale.set(0.95, 1.0, 1.04);
    crown.position.set(0, 0.145, 0.01);
    crown.rotation.x = -0.08;
    const visor = new THREE.Mesh(GEOM.capBrim, tacticalBlackMat);
    visor.position.set(0, 0.068, 0.155);
    visor.rotation.x = 0.14;
    const capShield = new THREE.Mesh(GEOM.copCapBadge, goldBrassMat);
    capShield.rotation.x = Math.PI / 2;
    capShield.position.set(0, 0.14, 0.195);
    const napeHair = new THREE.Mesh(GEOM.hairNape, hairMat);
    napeHair.position.set(0, 0.005, -0.02);
    headGroup.add(band, crown, visor, capShield, napeHair);
  } else if (resolvedHair === 'cap') {
    // Fitted 6-panel baseball cap with curved bill, button & rear hair nape
    const capColor = archetype === 'rival' ? 0xb91c1c : 0x00274c;
    const billColor = archetype === 'rival' ? 0x1f2937 : trimColor;
    const dome = new THREE.Mesh(GEOM.capDome, getStdMat(capColor, 0.55));
    dome.scale.set(0.93, 1.02, 0.99);
    dome.position.y = 0.032;
    const button = new THREE.Mesh(GEOM.capButton, getStdMat(billColor, 0.5));
    button.position.set(0, 0.225, 0);
    const brim = new THREE.Mesh(GEOM.capBrim, getStdMat(billColor, 0.5));
    brim.position.set(0, 0.052, 0.155);
    brim.rotation.x = 0.08;
    const napeHair = new THREE.Mesh(GEOM.hairNape, hairMat);
    napeHair.position.set(0, 0.0, -0.02);
    headGroup.add(dome, button, brim, napeHair);
  } else if (resolvedHair === 'beanie') {
    const beanieHex = archetype === 'rival' ? 0x991b1b : (Math.random() < 0.72 ? 0x00274c : 0x7f1d1d);
    const bDome = new THREE.Mesh(GEOM.beanieDome, getStdMat(beanieHex, 0.85));
    bDome.scale.set(0.94, 1.06, 0.99);
    bDome.position.y = 0.04;
    const cuff = new THREE.Mesh(GEOM.beanieCuff, accentMat);
    cuff.rotation.x = Math.PI / 2 - 0.08;
    cuff.scale.set(0.96, 1.02, 1.05);
    cuff.position.set(0, 0.068, -0.005);
    const pom = new THREE.Mesh(GEOM.beaniePom, accentMat);
    pom.position.set(0, 0.245, -0.02);
    headGroup.add(bDome, cuff, pom);
  } else if (resolvedHair === 'shako') {
    // Michigan Marching Band Tall Shako Hat + Gold Trim + Maize Plume
    const shako = new THREE.Mesh(GEOM.shakoHat, getStdMat(0x00274c, 0.48));
    shako.position.y = 0.18;
    const goldBand = new THREE.Mesh(GEOM.copCapBand, goldBrassMat);
    goldBand.scale.set(1.03, 0.7, 1.03);
    goldBand.position.y = 0.085;
    const visor = new THREE.Mesh(GEOM.capBrim, tacticalBlackMat);
    visor.position.set(0, 0.072, 0.155);
    const plume = new THREE.Mesh(GEOM.shakoPlume, getStdMat(0xffcb05, 0.55));
    plume.position.set(0, 0.39, 0.13);
    headGroup.add(shako, goldBand, visor, plume);
  } else if (resolvedHair === 'winged_helmet') {
    // Iconic Michigan Wolverines Glossy Maize-and-Blue Winged Football Helmet + Tinted Visor + Steel Facemask!
    const helmetNavy = getStdMat(0x00274c, 0.18, 0.52);
    const helmetMaize = getStdMat(0xffcb05, 0.22, 0.42);
    const shell = new THREE.Mesh(GEOM.helmetShell, helmetNavy);
    shell.scale.set(0.97, 1.08, 1.06);
    shell.position.set(0, 0.032, -0.012);
    headGroup.add(shell);

    // Maize center spine tapering from forehead crown to rear bumper
    const spine = new THREE.Mesh(GEOM.helmetSpine, helmetMaize);
    spine.rotation.x = Math.PI / 2;
    spine.scale.set(1.0, 1.0, 0.45);
    spine.position.set(0, 0.215, -0.01);
    headGroup.add(spine);

    // Swept 3-tip Maize brow wings flaring across left & right temples
    for (const sx of [-1, 1]) {
      const browWing = new THREE.Mesh(GEOM.helmetWingSide, helmetMaize);
      browWing.position.set(sx * 0.135, 0.125, 0.105);
      browWing.rotation.y = -sx * 0.58;
      browWing.rotation.z = -sx * 0.28;
      headGroup.add(browWing);

      const midWing = new THREE.Mesh(GEOM.helmetWingSide, helmetMaize);
      midWing.scale.set(0.85, 0.75, 0.9);
      midWing.position.set(sx * 0.168, 0.082, 0.068);
      midWing.rotation.y = -sx * 0.72;
      headGroup.add(midWing);
    }

    // Clear-tinted polycarbonate pro eye-shield visor
    const eyeShield = new THREE.Mesh(GEOM.helmetVisor, getVisorGlassMat());
    eyeShield.position.set(0, 0.018, 0.015);
    headGroup.add(eyeShield);

    // Multi-bar steel quarterback facemask cage + chinstrap
    for (const fy of [-0.025, -0.068, -0.108]) {
      const bar = new THREE.Mesh(GEOM.facemaskArc, darkMetalMat);
      bar.rotation.x = Math.PI / 2;
      bar.rotation.z = -Math.PI * 0.89;
      bar.position.set(0, fy, 0.052);
      headGroup.add(bar);
    }
    for (const fx of [-0.09, 0, 0.09]) {
      const strut = new THREE.Mesh(GEOM.facemaskStrut, darkMetalMat);
      strut.position.set(fx, -0.065, 0.195 - Math.abs(fx) * 0.22);
      headGroup.add(strut);
    }
  } else {
    // Sculpted Natural Hairstyles ('short', 'long', 'ponytail', 'bun')
    const crown = new THREE.Mesh(GEOM.hairShortCrown, hairMat);
    crown.scale.set(0.95, 1.05, 1.01);
    crown.position.set(0, 0.032, -0.014);
    crown.rotation.x = -0.12;
    headGroup.add(crown);

    // Swept front hairline & temple sideburns tucked smoothly into forehead contour
    const fringe = new THREE.Mesh(GEOM.hairFringe, hairMat);
    fringe.scale.set(1.06, 0.36, 0.72);
    fringe.position.set(0, 0.138, 0.072);
    fringe.rotation.x = 0.22;
    headGroup.add(fringe);

    for (const sx of [-0.158, 0.158]) {
      const burn = new THREE.Mesh(GEOM.hairSideburn, hairMat);
      burn.position.set(sx, 0.032, 0.038);
      headGroup.add(burn);
    }

    if (resolvedHair === 'short') {
      const nape = new THREE.Mesh(GEOM.hairNape, hairMat);
      nape.position.set(0, 0.005, -0.02);
      headGroup.add(nape);
    } else if (resolvedHair === 'long') {
      // Smooth rounded shoulder-length hair drape + face-framing side locks
      const cascade = new THREE.Mesh(GEOM.hairLongCascade, hairMat);
      cascade.scale.set(1.12, 0.96, 0.56);
      cascade.position.set(0, -0.075, -0.105);
      cascade.rotation.x = 0.14;
      headGroup.add(cascade);
      for (const sx of [-0.152, 0.152]) {
        const lock = new THREE.Mesh(GEOM.hairLongSide, hairMat);
        lock.position.set(sx, -0.065, 0.022);
        lock.rotation.z = sx * 0.12;
        headGroup.add(lock);
      }
    } else if (resolvedHair === 'ponytail') {
      // Pulled-back crown + contrast hair-tie band + curved dynamic ponytail!
      const tie = new THREE.Mesh(GEOM.hairTie, accentMat);
      tie.position.set(0, 0.085, -0.175);
      tie.rotation.x = 0.35;
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.082, -0.185);
      const tailUpper = new THREE.Mesh(GEOM.ponytailUpper, hairMat);
      tailUpper.position.set(0, -0.075, -0.045);
      tailUpper.rotation.x = 0.48;
      const tailTip = new THREE.Mesh(GEOM.ponytailTip, hairMat);
      tailTip.position.set(0, -0.185, -0.085);
      tailTip.rotation.x = Math.PI - 0.25;
      tailPivot.add(tailUpper, tailTip);
      headGroup.add(tie, tailPivot);
    } else if (resolvedHair === 'bun') {
      const tie = new THREE.Mesh(GEOM.hairTie, accentMat);
      tie.position.set(0, 0.13, -0.155);
      tie.rotation.x = 0.65;
      const bun = new THREE.Mesh(GEOM.hairBun, hairMat);
      bun.position.set(0, 0.155, -0.185);
      const nape = new THREE.Mesh(GEOM.hairNape, hairMat);
      nape.position.set(0, 0.01, -0.02);
      headGroup.add(tie, bun, nape);
    }
  }

  // 4. TWO-JOINT TAPERED ARMS + SCULPTED HANDS (Palm + Thumb + Fingers + Wrist Cuffs!)
  const hasSleeveStripes = isVarsity || isFootball || archetype === 'rival' || (archetype === 'um_student' && shirtColor === 0xffcb05);
  const isShortSleeve = archetype === 'jogger' || (archetype === 'medic' && shirtColor !== 0xf8fafc);

  const makeArticulatedArm = (xOff) => {
    const sideSign = Math.sign(xOff); // -1 for armL, +1 for armR
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(xOff, 0.61, 0);

    const deltoid = new THREE.Mesh(GEOM.shoulderCap, armSleeveMat);
    shoulderPivot.add(deltoid);

    const upper = new THREE.Mesh(GEOM.upperArm, armSleeveMat);
    upper.position.y = -0.155;
    upper.castShadow = castShadows;
    shoulderPivot.add(upper);

    if (hasSleeveStripes) {
      const s1 = new THREE.Mesh(GEOM.sleeveStripe, accentMat);
      s1.position.y = -0.16;
      shoulderPivot.add(s1);
    }

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.31, 0);
    shoulderPivot.add(elbowPivot);

    const elbowBall = new THREE.Mesh(GEOM.elbowJoint, isShortSleeve ? skinMat : armSleeveMat);
    elbowPivot.add(elbowBall);

    const fore = new THREE.Mesh(GEOM.forearm, isShortSleeve ? skinMat : armSleeveMat);
    fore.position.y = -0.14;
    elbowPivot.add(fore);

    if (!isShortSleeve) {
      const cuffMat = isVarsity ? accentMat : armSleeveMat;
      const wCuff = new THREE.Mesh(GEOM.wristCuff, cuffMat);
      wCuff.position.y = -0.268;
      elbowPivot.add(wCuff);
    }

    // Sculpted human hand (palm + angled thumb facing forward/inward + curled fingers)
    const handGroup = new THREE.Group();
    handGroup.position.set(0, -0.315, 0.005);
    const palm = new THREE.Mesh(GEOM.handPalm, skinMat);
    const fingers = new THREE.Mesh(GEOM.handFingers, skinMat);
    fingers.position.set(0, -0.036, 0.008);
    fingers.rotation.x = -0.18;
    const thumb = new THREE.Mesh(GEOM.handThumb, skinMat);
    thumb.position.set(-sideSign * 0.018, -0.010, 0.034);
    thumb.rotation.x = 0.55;
    thumb.rotation.z = sideSign * 0.32;
    handGroup.add(palm, fingers, thumb);
    elbowPivot.add(handGroup);

    return { shoulderPivot, elbowPivot, hand: handGroup };
  };

  const leftArm = makeArticulatedArm(-0.278);
  const rightArm = makeArticulatedArm(0.278);
  spineGroup.add(leftArm.shoulderPivot, rightArm.shoulderPivot);

  // Handheld Campus Props
  let carriedPropMode = 'none';
  if (propType === 'coffee') {
    const cup = new THREE.Group();
    const body = new THREE.Mesh(GEOM.coffeeCup, whiteMat);
    const sleeve = new THREE.Mesh(GEOM.coffeeSleeve, getStdMat(0xb45309, 0.8));
    const lid = new THREE.Mesh(GEOM.coffeeLid, getStdMat(0x166534, 0.4));
    lid.position.y = 0.07;
    cup.add(body, sleeve, lid);
    cup.position.set(0, -0.32, 0.08);
    cup.rotation.x = Math.PI / 2;
    rightArm.elbowPivot.add(cup);
    carriedPropMode = 'carry_front';
  } else if (propType === 'phone') {
    const ph = new THREE.Mesh(GEOM.phone, darkMetalMat);
    ph.position.set(0, -0.32, 0.08);
    rightArm.elbowPivot.add(ph);
    carriedPropMode = 'phone';
  } else if (propType === 'briefcase') {
    const bag = new THREE.Mesh(GEOM.bookBag, getStdMat(0x5c3a21, 0.62));
    bag.position.set(0.05, -0.44, 0);
    rightArm.elbowPivot.add(bag);
  } else if (propType === 'tote') {
    const tote = new THREE.Mesh(GEOM.toteBag, getStdMat(0xd97706, 0.78));
    tote.position.set(-0.05, -0.44, 0);
    leftArm.elbowPivot.add(tote);
  } else if (propType === 'horn') {
    const horn = new THREE.Mesh(GEOM.brassHorn, goldBrassMat);
    horn.position.set(-0.08, -0.30, 0.18);
    horn.rotation.x = -Math.PI / 2;
    rightArm.elbowPivot.add(horn);
    carriedPropMode = 'horn';
  } else if (propType === 'skateboard') {
    const boardGroup = new THREE.Group();
    const deck = new THREE.Mesh(GEOM.skateboard, getStdMat(0x00274c, 0.58));
    deck.position.y = 0.06;
    boardGroup.add(deck);
    for (const wz of [-0.24, 0.24]) {
      const axle = new THREE.Mesh(GEOM.skateWheel, getStdMat(0xffcb05, 0.5));
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.035, wz);
      boardGroup.add(axle);
    }
    group.add(boardGroup);
    carriedPropMode = 'skateboard';
  }

  // 5. DETAILED 3D WEAPON ATTACHMENT NODE ON RIGHT HAND
  // Rotate +PI/2 around X so when arm+forearm raise -PI/2 forward (+Z), the gun barrel aims level horizontally!
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.0, -0.32, 0.035);
  weaponGroup.rotation.x = Math.PI / 2;
  weaponGroup.visible = false;
  rightArm.elbowPivot.add(weaponGroup);

  const buildFullArsenal = Boolean(isPlayer || archetype === 'player');
  const isCop = archetype === 'cop';
  const needsNpcWeapon = buildFullArsenal || isCop || archetype === 'rival';

  let smgBody = null;
  let smgMag = null;
  let pistolGroup = null;
  let shotgunGroup = null;
  let rifleGroup = null;
  let hockeyGroup = null;
  let launcherTube = null;

  if (needsNpcWeapon) {
    const gunMagMat = getStdMat(0x334155, 0.42, 0.55);
    smgBody = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.115, 0.44), darkMetalMat);
    smgBody.position.set(0, 0.03, 0.12);
    smgMag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.18, 0.068), gunMagMat);
    smgMag.position.set(0, -0.09, 0.12);
    smgMag.rotation.x = 0.14;
    smgBody.visible = !isCop;
    smgMag.visible = !isCop;
    weaponGroup.add(smgBody, smgMag);
  }

  if (buildFullArsenal || isCop) {
    // 9mm Service Pistol sub-mesh (equipped on AAPD officers and player pistol slot)
    pistolGroup = new THREE.Group();
    const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.074, 0.25), isCop ? darkMetalMat : chromeMat);
    pSlide.position.set(0, 0.045, 0.09);
    const pBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.06, 8), darkMetalMat);
    pBarrel.rotation.x = Math.PI / 2;
    pBarrel.position.set(0, 0.048, 0.22);
    const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.135, 0.068), tacticalBlackMat);
    pGrip.position.set(0, -0.035, 0.0);
    pGrip.rotation.x = -0.20;
    pistolGroup.add(pSlide, pBarrel, pGrip);
    pistolGroup.visible = isCop && !buildFullArsenal;
    weaponGroup.add(pistolGroup);
  }

  if (buildFullArsenal) {

    // Sawed-Off / Pump Shotgun sub-mesh
    shotgunGroup = new THREE.Group();
    const sgStock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.115, 0.32), getStdMat(0x7c2d12, 0.62));
    sgStock.position.set(0, -0.02, -0.08);
    sgStock.rotation.x = -0.14;
    const sgBarrels = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.060, 0.60), darkMetalMat);
    sgBarrels.position.set(0, 0.032, 0.33);
    const sgPump = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.072, 0.22), getStdMat(0x92400e, 0.62));
    sgPump.position.set(0, -0.012, 0.29);
    shotgunGroup.add(sgStock, sgBarrels, sgPump);
    shotgunGroup.visible = false;
    weaponGroup.add(shotgunGroup);

    // Assault Carbine (M4) sub-mesh
    rifleGroup = new THREE.Group();
    const rfReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.125, 0.54), darkMetalMat);
    rfReceiver.position.set(0, 0.022, 0.12);
    const rfBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.42, 8), darkMetalMat);
    rfBarrel.rotation.x = Math.PI / 2;
    rfBarrel.position.set(0, 0.04, 0.54);
    const rfMag = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.21, 0.082), getStdMat(0x334155, 0.45, 0.5));
    rfMag.position.set(0, -0.115, 0.16);
    rfMag.rotation.x = 0.22;
    const rfOptic = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.062, 0.12), accentMat);
    rfOptic.position.set(0, 0.105, 0.12);
    rifleGroup.add(rfReceiver, rfBarrel, rfMag, rfOptic);
    rifleGroup.visible = false;
    weaponGroup.add(rifleGroup);

    // Yost Hockey Stick sub-mesh
    hockeyGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 1.32, 8), getStdMat(0xd97706, 0.48));
    shaft.rotation.x = Math.PI / 2.4;
    shaft.position.set(0, -0.10, 0.44);
    const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.22, 8), whiteMat);
    tape.rotation.x = Math.PI / 2.4;
    tape.position.set(0, 0.02, -0.02);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.34), tacticalBlackMat);
    blade.position.set(0, -0.34, 1.03);
    hockeyGroup.add(shaft, tape, blade);
    hockeyGroup.visible = false;
    weaponGroup.add(hockeyGroup);

    // Rocket Launcher sub-mesh
    launcherTube = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.102, 0.96, 12), getStdMat(0x00274c, 0.38, 0.52));
    launcherTube.rotation.x = Math.PI / 2;
    launcherTube.position.set(0.02, 0.06, 0.22);
    launcherTube.visible = false;
    weaponGroup.add(launcherTube);
  }

  return {
    group,
    bodyRoot,
    pelvisGroup,
    spineGroup,
    headGroup,
    legL: leftLeg.hipPivot,
    legR: rightLeg.hipPivot,
    kneeL: leftLeg.kneePivot,
    kneeR: rightLeg.kneePivot,
    ankleL: leftLeg.anklePivot,
    ankleR: rightLeg.anklePivot,
    armL: leftArm.shoulderPivot,
    armR: rightArm.shoulderPivot,
    elbowL: leftArm.elbowPivot,
    elbowR: rightArm.elbowPivot,
    weaponProp: weaponGroup,
    weaponVisuals: { smgBody, smgMag, pistolGroup, shotgunGroup, rifleGroup, hockeyGroup, launcherTube },
    carriedPropMode,
    backpackGroup,
    contactShadow,
    _anim: { moveBlend: 0, sprintBlend: 0, aimBlend: 0 },
  };
}

function dampAngle(cur, target, alpha) {
  return cur + (target - cur) * alpha;
}

/**
 * Applies smooth, natural biomechanical walk / run / sprint / idle / weapon-aiming animation to a character rig.
 * Coordinate notes (+Z forward, +Y up):
 * - leg.rotation.x < 0 swings leg FORWARD (+Z); leg.rotation.x > 0 swings leg BACKWARD (-Z)
 * - knee.rotation.x >= 0 bends shin BACKWARD (-Z)
 * - ankle.rotation.x tilts toe up (< 0) on heel-strike and pushes off (> 0) at toe-off
 * - elbow.rotation.x <= 0 bends forearm FORWARD/UP (+Z)
 * - armR (x > 0): rotation.z > 0 abducts outward, rotation.z < 0 adducts inward across chest
 * - armL (x < 0): rotation.z < 0 abducts outward, rotation.z > 0 adducts inward across chest
 */
export function animateCharacterRig(rig, {
  walkCycle = 0,
  speed = 0,
  isSprinting = false,
  isArmed = false,
  weaponId = null,
  attackOverride = false,
  idleTime = 0,
  isTalking = false,
  isWaving = false,
}) {
  // Smooth state blending prevents snappy pose pops between sprint, walk, and idle
  const st = rig._anim || (rig._anim = { moveBlend: 0, sprintBlend: 0, aimBlend: 0 });
  const targetMove = speed > 0.22 ? Math.min(1, speed / 3.0) : 0;
  const targetSprint = isSprinting && speed > 0.5 ? 1 : 0;
  const resolvedWeapon = weaponId || (isArmed ? 'smg' : 'fists');
  const wantsAim = isArmed || (resolvedWeapon !== 'fists' && resolvedWeapon !== 'stick');
  st.moveBlend += (targetMove - st.moveBlend) * 0.28;
  st.sprintBlend += (targetSprint - st.sprintBlend) * 0.22;
  st.aimBlend += ((wantsAim ? 1 : 0) - st.aimBlend) * 0.32;

  const α = 0.38;

  // Skateboarder gliding & kick-push stance
  if (rig.carriedPropMode === 'skateboard' && speed > 0.3) {
    rig.spineGroup.rotation.y = dampAngle(rig.spineGroup.rotation.y, 0.54, α);
    rig.spineGroup.rotation.x = dampAngle(rig.spineGroup.rotation.x, 0.08, α);
    rig.spineGroup.rotation.z = dampAngle(rig.spineGroup.rotation.z, 0, α);
    rig.headGroup.rotation.y = dampAngle(rig.headGroup.rotation.y, -0.46, α);
    rig.headGroup.rotation.x = dampAngle(rig.headGroup.rotation.x, 0.04, α);
    rig.legL.rotation.x = -0.16;
    rig.kneeL.rotation.x = 0.30;
    const push = Math.sin(walkCycle * 0.62);
    rig.legR.rotation.x = push > 0.25 ? push * 0.48 : 0.12;
    rig.kneeR.rotation.x = push > 0.25 ? 0.42 : 0.24;
    if (rig.ankleL) rig.ankleL.rotation.x = -0.08;
    if (rig.ankleR) rig.ankleR.rotation.x = 0.06;
    rig.armL.rotation.set(-0.26, 0, -0.18);
    rig.armR.rotation.set(0.22, 0, 0.18);
    rig.elbowL.rotation.set(-0.46, 0, 0);
    rig.elbowR.rotation.set(-0.44, 0, 0);
    rig.bodyRoot.position.y = 0.05 + Math.max(0, push) * 0.018;
    rig.bodyRoot.position.x = 0;
    return;
  }

  const mb = st.moveBlend;
  const sb = st.sprintBlend;
  const s = Math.sin(walkCycle);
  const c = Math.cos(walkCycle);
  const stepDouble = Math.cos(walkCycle * 2);

  if (rig.bodyRoot) {
    rig.bodyRoot.rotation.x = dampAngle(rig.bodyRoot.rotation.x, 0, α);
    rig.bodyRoot.rotation.y = dampAngle(rig.bodyRoot.rotation.y, 0, α);
    rig.bodyRoot.rotation.z = dampAngle(rig.bodyRoot.rotation.z, 0, α);
    rig.bodyRoot.position.z += (0 - rig.bodyRoot.position.z) * α;
  }
  if (rig.legL) rig.legL.rotation.z = dampAngle(rig.legL.rotation.z, 0, α);
  if (rig.legR) rig.legR.rotation.z = dampAngle(rig.legR.rotation.z, 0, α);

  // 1. LOWER BODY GAIT (Smooth walk -> run -> sprint + weight-shifted idle)
  const baseStride = Math.min(0.60, 0.22 + speed * 0.054);
  const strideAmp = (baseStride * (1 - sb) + 0.80 * sb) * mb;
  const kneeScale = (0.64 * (1 - sb) + 1.02 * sb) * mb;

  // Slight forward bias in hip flexion vs backward extension feels genuinely human
  const legLPitch = (s * strideAmp - 0.04 * mb * sb);
  const legRPitch = (-s * strideAmp - 0.04 * mb * sb);
  rig.legL.rotation.x = dampAngle(rig.legL.rotation.x, legLPitch, α);
  rig.legR.rotation.x = dampAngle(rig.legR.rotation.x, legRPitch, α);

  // Swing-phase knee lift + soft stance-phase cushion bend
  const swingKneeL = Math.max(0, c * 0.68 + 0.30) * kneeScale;
  const swingKneeR = Math.max(0, -c * 0.68 + 0.30) * kneeScale;
  const idleKnee = 0.045 * (1 - mb);
  rig.kneeL.rotation.x = dampAngle(rig.kneeL.rotation.x, swingKneeL + idleKnee, α);
  rig.kneeR.rotation.x = dampAngle(rig.kneeR.rotation.x, swingKneeR + idleKnee, α);

  // Heel-strike to toe-off ankle roll
  if (rig.ankleL && rig.ankleR) {
    const ankAmp = (0.22 + 0.14 * sb) * mb;
    rig.ankleL.rotation.x = dampAngle(rig.ankleL.rotation.x, -c * ankAmp, α);
    rig.ankleR.rotation.x = dampAngle(rig.ankleR.rotation.x, c * ankAmp, α);
  }

  // Smooth sinusoidal double-step vertical bob (zero sharp cusps!) + subtle lateral hip sway
  const bobAmp = (0.028 * (1 - sb) + 0.058 * sb) * mb;
  const idleBreathY = Math.sin(idleTime * 1.9) * 0.008 * (1 - mb);
  rig.bodyRoot.position.y = (0.5 * (1 - stepDouble)) * bobAmp + idleBreathY;
  rig.bodyRoot.position.x = s * 0.016 * mb + Math.sin(idleTime * 0.9) * 0.010 * (1 - mb);

  if (rig.pelvisGroup) {
    rig.pelvisGroup.rotation.z = s * 0.045 * mb;
    rig.pelvisGroup.rotation.y = -s * 0.06 * mb;
  }

  // 2. SPINE & HEAD POSTURE (Counter-twist, forward sprint lean, subtle head turn & aiming alignment)
  const isTwoHandGun = wantsAim && (resolvedWeapon === 'rifle' || resolvedWeapon === 'shotgun' || resolvedWeapon === 'smg');
  const aimTorsoTwist = isTwoHandGun ? -0.20 * st.aimBlend : wantsAim ? -0.08 * st.aimBlend : 0;

  const walkTorsoTwist = s * (0.095 + 0.035 * sb) * mb * (1 - st.aimBlend * 0.55);
  const idleTorsoYaw = Math.sin(idleTime * 1.25) * 0.045 * (1 - mb);
  const forwardLean = (0.038 * (1 - sb) + 0.155 * sb) * mb + Math.sin(idleTime * 1.9) * 0.014 * (1 - mb);
  const torsoRoll = -s * 0.032 * mb;

  rig.spineGroup.rotation.y = dampAngle(rig.spineGroup.rotation.y, walkTorsoTwist + idleTorsoYaw + aimTorsoTwist, α);
  rig.spineGroup.rotation.x = dampAngle(rig.spineGroup.rotation.x, forwardLean, α);
  rig.spineGroup.rotation.z = dampAngle(rig.spineGroup.rotation.z, torsoRoll, α);

  // Head counter-stabilizes spine twist + natural subtle look-around scan
  let targetHeadYaw = -walkTorsoTwist * 0.65 - aimTorsoTwist * 0.92;
  let targetHeadPitch = -forwardLean * 0.45;
  if (wantsAim) {
    targetHeadPitch += 0.04;
  } else if (isTalking) {
    targetHeadYaw += Math.sin(idleTime * 2.2) * 0.22;
    targetHeadPitch += Math.sin(idleTime * 3.4) * 0.06;
  } else {
    // Subtle natural street-awareness head turn both while strolling and idling
    targetHeadYaw += Math.sin(idleTime * 0.72) * (0.12 * (1 - mb) + 0.055 * mb);
    targetHeadPitch += Math.cos(idleTime * 0.55) * 0.03 * (1 - mb);
  }
  if (rig.carriedPropMode === 'phone' && !wantsAim) {
    targetHeadPitch = 0.26;
  }
  rig.headGroup.rotation.y = dampAngle(rig.headGroup.rotation.y, targetHeadYaw, 0.25);
  rig.headGroup.rotation.x = dampAngle(rig.headGroup.rotation.x, targetHeadPitch, 0.25);

  // 3. UPPER BODY ARMS, PROPS & WEAPON HOLDING / AIMING POSTURES
  let armLX = -s * strideAmp * 0.84;
  let armLY = 0;
  let armLZ = -0.075 - 0.03 * sb; // slight natural outward clearance from hips
  let elbLX = -0.16 * (1 - mb) - (0.22 + Math.max(0, s) * (0.30 + 0.42 * sb)) * mb;
  let elbLZ = 0;

  let armRX = s * strideAmp * 0.84;
  let armRY = 0;
  let armRZ = 0.075 + 0.03 * sb;
  let elbRX = -0.16 * (1 - mb) - (0.22 + Math.max(0, -s) * (0.30 + 0.42 * sb)) * mb;
  let elbRZ = 0;

  if (mb < 0.15 && isTalking && !wantsAim) {
    armLX = -0.28 + Math.sin(idleTime * 3.1) * 0.18;
    elbLX = -0.68;
    armRX = -0.32 + Math.cos(idleTime * 2.7) * 0.20;
    elbRX = -0.76;
  }

  if (isWaving && !wantsAim && !attackOverride) {
    armRX = -2.45;
    armRZ = 0.25 + Math.sin(idleTime * 7.0) * 0.28;
    elbRX = -0.35;
  } else if (wantsAim) {
    const recoil = attackOverride ? 0.16 : 0;
    const walkSway = s * 0.04 * mb;
    if (resolvedWeapon === 'launcher') {
      // Over-the-shoulder rocket launcher stance with left stabilizer hand
      armRX = -1.12 - recoil * 1.1;
      armRZ = 0.05;
      elbRX = -0.45;
      armLX = -1.18 + walkSway;
      armLZ = 0.48;
      elbLX = -0.52;
      elbLZ = 0.25;
    } else if (isTwoHandGun) {
      // Crisp two-handed shouldered rifle / shotgun / SMG aiming posture (armRX + elbRX ≈ -1.57 -> dead level barrel!)
      armRX = -1.16 - recoil + walkSway * 0.5;
      armRZ = -0.10;
      elbRX = -0.41 - recoil * 0.4;

      armLX = -1.18 - recoil * 0.8 + walkSway * 0.5;
      armLZ = 0.52;
      elbLX = -0.48;
      elbLZ = 0.32;
    } else {
      // Tactical two-hand / supported 9mm Pistol stance (armRX + elbRX ≈ -1.57 -> dead level barrel!)
      armRX = -1.36 - recoil * 1.1 + walkSway * 0.4;
      armRZ = -0.14 * (1 - sb * 0.5);
      elbRX = -0.21 - recoil * 0.5;
      if (sb < 0.65) {
        armLX = -1.24 - recoil * 0.7;
        armLZ = 0.44;
        elbLX = -0.34;
        elbLZ = 0.26;
      }
    }
  } else if (resolvedWeapon === 'stick') {
    if (attackOverride) {
      // Dynamic Yost Hockey Stick cross-body slash!
      armRX = -1.48;
      armRZ = -0.36;
      elbRX = -0.42;
      armLX = -1.15;
      armLZ = 0.38;
      elbLX = -0.55;
    } else {
      // Athletic low-ready hockey stick carry so blade stays clear of pavement
      armRX = -0.52 + s * 0.16 * mb;
      armRZ = 0.12;
      elbRX = -0.58;
    }
  } else if (attackOverride) {
    // Unarmed jab-cross punch with boxer guard on off-hand!
    armRX = -1.55;
    armRZ = -0.12;
    elbRX = -0.18;
    armLX = -0.95;
    armLZ = 0.22;
    elbLX = -1.15;
  } else if (rig.carriedPropMode === 'carry_front' || rig.carriedPropMode === 'phone') {
    armRX = -0.44 + s * 0.06 * mb;
    armRZ = -0.08;
    elbRX = -1.18;
  } else if (rig.carriedPropMode === 'horn') {
    armRX = -0.86;
    elbRX = -1.05;
    armLX = -0.76;
    armLZ = 0.26;
    elbLX = -0.95;
  }

  const armAlpha = attackOverride ? 0.65 : α;
  rig.armL.rotation.x = dampAngle(rig.armL.rotation.x, armLX, armAlpha);
  rig.armL.rotation.y = dampAngle(rig.armL.rotation.y, armLY, armAlpha);
  rig.armL.rotation.z = dampAngle(rig.armL.rotation.z, armLZ, armAlpha);
  rig.elbowL.rotation.x = dampAngle(rig.elbowL.rotation.x, elbLX, armAlpha);
  rig.elbowL.rotation.z = dampAngle(rig.elbowL.rotation.z, elbLZ, armAlpha);

  rig.armR.rotation.x = dampAngle(rig.armR.rotation.x, armRX, armAlpha);
  rig.armR.rotation.y = dampAngle(rig.armR.rotation.y, armRY, armAlpha);
  rig.armR.rotation.z = dampAngle(rig.armR.rotation.z, armRZ, armAlpha);
  rig.elbowR.rotation.x = dampAngle(rig.elbowR.rotation.x, elbRX, armAlpha);
  rig.elbowR.rotation.z = dampAngle(rig.elbowR.rotation.z, elbRZ, armAlpha);
}

/**
 * Poses an articulated character rig seated straddling a scooter/motorcycle,
 * leaning slightly forward with both hands gripping the handlebars.
 */
export function applyMotorcycleRiderPose(rig, steerSmooth = 0, leanAngle = 0) {
  if (!rig) return;
  if (rig.bodyRoot) rig.bodyRoot.position.set(0, 0, 0);
  if (rig.pelvisGroup) {
    rig.pelvisGroup.rotation.set(0.08, 0, leanAngle * 0.25);
  }
  if (rig.spineGroup) {
    rig.spineGroup.rotation.set(0.32, -steerSmooth * 0.08, -steerSmooth * 0.06 + leanAngle * 0.35);
  }
  if (rig.headGroup) {
    rig.headGroup.rotation.set(-0.24, steerSmooth * 0.22, -leanAngle * 0.2);
  }

  // Arms reaching forward onto the scooter/motorcycle handlebars
  if (rig.armL) rig.armL.rotation.set(-0.98 + steerSmooth * 0.14, 0, -0.14);
  if (rig.elbowL) rig.elbowL.rotation.set(-0.32, 0, 0);
  if (rig.armR) rig.armR.rotation.set(-0.98 - steerSmooth * 0.14, 0, 0.14);
  if (rig.elbowR) rig.elbowR.rotation.set(-0.32, 0, 0);

  // Legs seated straddling the saddle with knees bent and feet on the deck/pegs
  if (rig.legL) {
    rig.legL.rotation.set(-1.12, 0, -0.20);
  }
  if (rig.kneeL) rig.kneeL.rotation.set(1.22, 0, 0);
  if (rig.ankleL) rig.ankleL.rotation.set(-0.14, 0, 0);

  if (rig.legR) {
    rig.legR.rotation.set(-1.12, 0, 0.20);
  }
  if (rig.kneeR) rig.kneeR.rotation.set(1.22, 0, 0);
  if (rig.ankleR) rig.ankleR.rotation.set(-0.14, 0, 0);
}

/**
 * Poses & animates an articulated character rig swimming or treading water at the Huron River waterline.
 * Keeps player.y at the water surface while smoothly pitching & offsetting bodyRoot so shoulders/head float naturally.
 */
export function applySwimmingPose(rig, {
  swimCycle = 0,
  speed = 0,
  isFast = false,
  idleTime = 0,
} = {}) {
  if (!rig) return;
  const α = 0.28;
  const moveBlend = Math.max(0, Math.min(1, speed / 2.4));
  const fastBlend = isFast && speed > 0.5 ? 1 : 0;

  // Interpolate from upright treading water (rotX ~0.18, rootY ~-1.46) to horizontal prone swim (rotX ~1.16..1.24, rootY ~-0.58)
  const targetPitch = 0.18 + moveBlend * (0.98 + fastBlend * 0.08);
  const bob = Math.sin(idleTime * 2.3 + swimCycle * 0.5) * 0.038;
  const targetRootY = -1.46 * (1 - moveBlend) + (-0.58) * moveBlend + bob;
  const targetRootZ = -0.18 * (1 - moveBlend) + (-0.84) * moveBlend;

  if (rig.bodyRoot) {
    rig.bodyRoot.position.x = Math.sin(swimCycle) * 0.02 * moveBlend;
    rig.bodyRoot.position.y += (targetRootY - rig.bodyRoot.position.y) * α;
    rig.bodyRoot.position.z += (targetRootZ - rig.bodyRoot.position.z) * α;
    rig.bodyRoot.rotation.x = dampAngle(rig.bodyRoot.rotation.x, targetPitch, α);
    rig.bodyRoot.rotation.y = dampAngle(rig.bodyRoot.rotation.y, 0, α);
    rig.bodyRoot.rotation.z = dampAngle(rig.bodyRoot.rotation.z, 0, α);
  }

  const s = Math.sin(swimCycle);
  const c = Math.cos(swimCycle);

  if (rig.pelvisGroup) {
    rig.pelvisGroup.rotation.set(0, -s * 0.08 * moveBlend, s * 0.05 * moveBlend);
  }
  if (rig.spineGroup) {
    const roll = fastBlend ? s * 0.22 * moveBlend : s * 0.06 * moveBlend;
    rig.spineGroup.rotation.set(0.06, roll, -roll * 0.5);
  }
  if (rig.headGroup) {
    // Tilt chin cleanly up above the waterline so face looks ahead across the river
    const headPitch = -0.20 * (1 - moveBlend) + (-0.94) * moveBlend;
    const breathYaw = fastBlend ? Math.sin(swimCycle * 0.5) * 0.24 : Math.sin(idleTime * 0.8) * 0.08;
    rig.headGroup.rotation.set(
      dampAngle(rig.headGroup.rotation.x, headPitch, α),
      dampAngle(rig.headGroup.rotation.y, breathYaw, α),
      0
    );
  }

  if (moveBlend < 0.18) {
    // Gentle treading-water sculling arms & alternating scissor legs
    const treadS = Math.sin(idleTime * 3.1);
    const treadC = Math.cos(idleTime * 3.1);
    rig.armL.rotation.set(-1.12 + treadS * 0.22, 0, -0.52 - treadC * 0.22);
    rig.elbowL.rotation.set(-0.48, 0, 0);
    rig.armR.rotation.set(-1.12 - treadS * 0.22, 0, 0.52 + treadC * 0.22);
    rig.elbowR.rotation.set(-0.48, 0, 0);

    rig.legL.rotation.set(treadS * 0.34, 0, -0.08);
    rig.kneeL.rotation.set(0.46 + treadC * 0.18, 0, 0);
    rig.legR.rotation.set(-treadS * 0.34, 0, 0.08);
    rig.kneeR.rotation.set(0.46 - treadC * 0.18, 0, 0);
  } else if (fastBlend > 0.5) {
    // Sprint-swim [Shift]: energetic alternating freestyle crawl strokes + rapid flutter kick!
    rig.armL.rotation.set(-1.65 + s * 1.15, 0, -0.24 - Math.max(0, c) * 0.25);
    rig.elbowL.rotation.set(-0.35 - Math.max(0, -s) * 0.45, 0, 0);
    rig.armR.rotation.set(-1.65 - s * 1.15, 0, 0.24 + Math.max(0, -c) * 0.25);
    rig.elbowR.rotation.set(-0.35 - Math.max(0, s) * 0.45, 0, 0);

    const kick = Math.sin(swimCycle * 2.0);
    rig.legL.rotation.set(kick * 0.38, 0, -0.06);
    rig.kneeL.rotation.set(0.24 + Math.max(0, -kick) * 0.30, 0, 0);
    rig.legR.rotation.set(-kick * 0.38, 0, 0.06);
    rig.kneeR.rotation.set(0.24 + Math.max(0, kick) * 0.30, 0, 0);
  } else {
    // Normal swim: smooth symmetrical breaststroke arm sweep + frog/flutter leg kick!
    const reach = -1.72 - c * 0.62;
    const sweepOut = 0.22 + Math.max(0, s) * 0.72;
    const elbowBend = -0.32 - Math.max(0, -s) * 0.68;
    rig.armL.rotation.set(reach, 0, -sweepOut);
    rig.elbowL.rotation.set(elbowBend, 0, 0);
    rig.armR.rotation.set(reach, 0, sweepOut);
    rig.elbowR.rotation.set(elbowBend, 0, 0);

    const frog = Math.max(0, -c);
    rig.legL.rotation.set(-frog * 0.35 + s * 0.16, 0, -0.10 - frog * 0.18);
    rig.kneeL.rotation.set(0.22 + frog * 0.62, 0, 0);
    rig.legR.rotation.set(-frog * 0.35 - s * 0.16, 0, 0.10 + frog * 0.18);
    rig.kneeR.rotation.set(0.22 + frog * 0.62, 0, 0);
  }

  if (rig.ankleL) rig.ankleL.rotation.set(0.38, 0, 0);
  if (rig.ankleR) rig.ankleR.rotation.set(0.38, 0, 0);
}

/**
 * Poses an articulated character rig reclined comfortably inside a floating Huron River inner tube,
 * with hands paddling gently when steering left or right.
 */
export function applyTubingPose(rig, { steerSmooth = 0, bobTime = 0 } = {}) {
  if (!rig) return;
  if (rig.bodyRoot) {
    rig.bodyRoot.position.set(0, -0.84, -0.06);
    rig.bodyRoot.rotation.set(0, 0, 0);
  }
  if (rig.pelvisGroup) {
    rig.pelvisGroup.rotation.set(-0.18, 0, -steerSmooth * 0.08);
  }
  if (rig.spineGroup) {
    rig.spineGroup.rotation.set(-0.42, -steerSmooth * 0.10, -steerSmooth * 0.12);
  }
  if (rig.headGroup) {
    rig.headGroup.rotation.set(0.36, -steerSmooth * 0.22 + Math.sin(bobTime * 0.7) * 0.08, 0);
  }

  // Arms draped over tube sides; active paddling motion on the steering side
  const padStroke = Math.sin(bobTime * 7.2) * 0.34;
  const padL = steerSmooth < -0.08 ? padStroke * Math.abs(steerSmooth) : 0;
  const padR = steerSmooth > 0.08 ? padStroke * Math.abs(steerSmooth) : 0;

  if (rig.armL) rig.armL.rotation.set(-0.36 + padL, 0, -0.68);
  if (rig.elbowL) rig.elbowL.rotation.set(-0.46, 0, 0);
  if (rig.armR) rig.armR.rotation.set(-0.36 + padR, 0, 0.68);
  if (rig.elbowR) rig.elbowR.rotation.set(-0.46, 0, 0);

  // Knees bent up over the front cushion of the inner tube with sneakers dangling above the ripples
  if (rig.legL) rig.legL.rotation.set(-1.28, 0, -0.22);
  if (rig.kneeL) rig.kneeL.rotation.set(1.14, 0, 0);
  if (rig.ankleL) rig.ankleL.rotation.set(0.12, 0, 0);

  if (rig.legR) rig.legR.rotation.set(-1.28, 0, 0.22);
  if (rig.kneeR) rig.kneeR.rotation.set(1.14, 0, 0);
  if (rig.ankleR) rig.ankleR.rotation.set(0.12, 0, 0);
}

/**
 * Resets an articulated character rig back to a clean neutral standing posture.
 */
export function resetCharacterPose(rig) {
  if (!rig) return;
  if (rig.bodyRoot) {
    rig.bodyRoot.position.set(0, 0, 0);
    rig.bodyRoot.rotation.set(0, 0, 0);
  }
  if (rig.pelvisGroup) rig.pelvisGroup.rotation.set(0, 0, 0);
  if (rig.spineGroup) rig.spineGroup.rotation.set(0, 0, 0);
  if (rig.headGroup) rig.headGroup.rotation.set(0, 0, 0);
  if (rig.armL) rig.armL.rotation.set(0, 0, 0);
  if (rig.elbowL) rig.elbowL.rotation.set(0, 0, 0);
  if (rig.armR) rig.armR.rotation.set(0, 0, 0);
  if (rig.elbowR) rig.elbowR.rotation.set(0, 0, 0);
  if (rig.legL) rig.legL.rotation.set(0, 0, 0);
  if (rig.kneeL) rig.kneeL.rotation.set(0, 0, 0);
  if (rig.ankleL) rig.ankleL.rotation.set(0, 0, 0);
  if (rig.legR) rig.legR.rotation.set(0, 0, 0);
  if (rig.kneeR) rig.kneeR.rotation.set(0, 0, 0);
  if (rig.ankleR) rig.ankleR.rotation.set(0, 0, 0);
}
