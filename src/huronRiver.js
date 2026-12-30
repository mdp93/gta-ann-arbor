import * as THREE from 'three';
import {
  WORLD_BOUNDS,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  RIVER_WATER_Y,
  RIVER_BED_DEEP_Y,
  ARGO_LIVERY_POS,
  ARB_BEACH_TAKEOUT,
  isOverBridgeDeck,
  getSurfaceElevation,
} from './worldData.js';
import {
  ARCH_MATS,
  getMasonryMaterial,
  build3DArchitecturalWing,
  createBatchedBoxInstances,
} from './architecture3D.js';
import {
  createTiledPbrMaterial,
  applyPbrTextureSettings,
  buildNormalCanvasFromBumpCanvas,
} from './pbrTextures.js';

// Vibrant summer inner-tube colorways stocked at Argo Canoe Livery
export const INNER_TUBE_PALETTE = [
  { main: 0xffcb05, accent: 0x00274c, name: 'Maize & Blue Cruiser' },
  { main: 0x06b6d4, accent: 0xf8fafc, name: 'Huron Aqua Wave' },
  { main: 0xf43f5e, accent: 0xfef08a, name: 'Argo Sunset Coral' },
  { main: 0x84cc16, accent: 0x0f172a, name: 'Gallup Lime Splash' },
  { main: 0x3b82f6, accent: 0xffcb05, name: 'Wolverine River Blue' },
];

// Mid-river glacial boulders creating gentle whitewater eddies & fun slalom obstacles while tubing
// (Carefully keeps stunt_5 corridor X = 4..32 and bridge center spans clear!)
export const HURON_RIVER_BOULDERS = [
  { x: -196.0, z: -306.5, rx: 1.55, rz: 1.25, h: 1.25 },
  { x: -158.0, z: -291.5, rx: 1.85, rz: 1.45, h: 1.38 },
  { x: -74.0,  z: -308.0, rx: 1.70, rz: 1.35, h: 1.32 },
  { x: -28.0,  z: -293.5, rx: 1.60, rz: 1.30, h: 1.26 },
  { x: 64.0,   z: -307.5, rx: 1.90, rz: 1.50, h: 1.42 },
  { x: 126.0,  z: -292.0, rx: 1.75, rz: 1.40, h: 1.34 },
  { x: 188.0,  z: -305.0, rx: 1.65, rz: 1.30, h: 1.28 },
  { x: 282.0,  z: -295.5, rx: 1.60, rz: 1.25, h: 1.24 },
];

// Bridge pier footprints under Broadway Bridge (X = -110) & Fuller Rd Bridge (X = 240)
export const HURON_BRIDGE_PIERS = [
  { x: -115.2, z: RIVER_Z - 17.5, r: 2.55, bridge: 'Broadway Bridge' },
  { x: -104.8, z: RIVER_Z - 17.5, r: 2.55, bridge: 'Broadway Bridge' },
  { x: -115.2, z: RIVER_Z + 17.5, r: 2.55, bridge: 'Broadway Bridge' },
  { x: -104.8, z: RIVER_Z + 17.5, r: 2.55, bridge: 'Broadway Bridge' },
  { x: 234.8,  z: RIVER_Z - 17.5, r: 2.55, bridge: 'Fuller Rd Bridge' },
  { x: 245.2,  z: RIVER_Z - 17.5, r: 2.55, bridge: 'Fuller Rd Bridge' },
  { x: 234.8,  z: RIVER_Z + 17.5, r: 2.55, bridge: 'Fuller Rd Bridge' },
  { x: 245.2,  z: RIVER_Z + 17.5, r: 2.55, bridge: 'Fuller Rd Bridge' },
];

// Steep road / railroad drop-off guardrail spans ONLY — leaving Argo, Kellogg/Broadway,
// Mitchell Field / Stunt 5, Huron Towers, Gallup Park, Hospital East & Nichols Arboretum Beach wide open!
export const RIVER_GUARDRAIL_SPANS = [
  // North Bank (z = -334.6): only far-west edge & bridge abutment wing-rails + far-east highway bluff
  { bankDir: -1, x0: WORLD_BOUNDS.minX - 15, x1: -318.0, label: 'Huron River West Guardrail' },
  { bankDir: -1, x0: -126.5, x1: -121.4, label: 'Broadway Bridge North Wingwall' },
  { bankDir: -1, x0: -98.6,  x1: -93.5,  label: 'Broadway Bridge North Wingwall' },
  { bankDir: -1, x0: 223.0,  x1: 228.6,  label: 'Fuller Bridge North Wingwall' },
  { bankDir: -1, x0: 251.4,  x1: 257.0,  label: 'Fuller Bridge North Wingwall' },
  { bankDir: -1, x0: 468.0,  x1: WORLD_BOUNDS.maxX + 15, label: 'Huron River East Bluff Rail' },

  // South Bank (z = -265.4): only far-west edge, Amtrak train embankment, bridge wing-rails,
  // Gandy Dancer train embankment (stops at X = +5.0 so stunt_5 at X = 18 is 100% clear!),
  // steep central Medical Bluff overlook, and far-east rural edge (leaving Arb Beach X = 257..468 open!)
  { bankDir: 1, x0: WORLD_BOUNDS.minX - 15, x1: -318.0, label: 'Huron River SW Guardrail' },
  { bankDir: 1, x0: -175.0, x1: -121.4, label: 'Amtrak River Embankment Rail' },
  { bankDir: 1, x0: -98.6,  x1: -93.5,  label: 'Broadway Bridge South Wingwall' },
  { bankDir: 1, x0: -41.0,  x1: 5.0,    label: 'Depot Embankment Guardrail' },
  { bankDir: 1, x0: 102.0,  x1: 194.0,  label: 'Medical Bluff Overlook Rail' },
  { bankDir: 1, x0: 223.0,  x1: 228.6,  label: 'Fuller Bridge South Wingwall' },
  { bankDir: 1, x0: 251.4,  x1: 257.0,  label: 'Fuller Bridge South Wingwall' },
  { bankDir: 1, x0: 468.0,  x1: WORLD_BOUNDS.maxX + 15, label: 'Huron River SE Bluff Rail' },
];

export function getHuronRiverWaterLevel() {
  // Steady waterline so sloped shoreline & mid-river boulders never appear to pulse or shift;
  // wave motion is driven purely by scrolling water albedo/normal/shimmer UV maps.
  return RIVER_WATER_Y;
}

/**
 * Downstream (+X, West -> East) Huron River current velocity in m/s.
 * Strongest in the main channel (especially through Argo Cascades), tapering smoothly
 * near shallow shoreline shelves so wading/climbing out at docks & beaches stays effortless.
 */
export function getHuronRiverCurrentVx(x, z) {
  const distZ = Math.abs(z - RIVER_Z);
  if (distZ >= 31.5) return 0;

  let channelVx = 3.15;
  if (x > -245 && x < -135) {
    // Brisker flow through Argo Cascades (-245..-135)
    const mid = -190;
    const norm = Math.max(0, 1 - Math.abs(x - mid) / 55);
    channelVx += 0.60 * norm;
  }

  if (distZ <= 21.5) return channelVx;
  // Smooth taper from main channel (21.5m) toward shallow wading shoreline (30.5m)
  const shoreT = Math.max(0, Math.min(1, (distZ - 21.5) / (30.5 - 21.5)));
  return channelVx * (1 - 0.72 * shoreT);
}

// Procedural seamless 512x512 scrolling water ripple textures (albedo, tangent-space normal, roughness, shimmer)
let _cachedWaterTextures = null;
function getFlowingWaterTextures(spanW, spanD) {
  if (_cachedWaterTextures) return _cachedWaterTextures;

  const S = 256;
  const albedoCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const shimmerCanvas = document.createElement('canvas');
  albedoCanvas.width = bumpCanvas.width = roughCanvas.width = shimmerCanvas.width = S;
  albedoCanvas.height = bumpCanvas.height = roughCanvas.height = shimmerCanvas.height = S;

  const aCtx = albedoCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const sCtx = shimmerCanvas.getContext('2d');

  // 1. Deep Michigan Huron River teal-blue base
  aCtx.fillStyle = '#0e5b7a';
  aCtx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#1d1d1d';
  rCtx.fillRect(0, 0, S, S);
  sCtx.clearRect(0, 0, S, S);

  // 2. Seamless overlapping sinusoidal wave crests & downstream current streaks
  for (let row = 0; row < 32; row++) {
    const yBase = (row / 32) * S;
    for (let col = 0; col < 32; col++) {
      const xBase = (col / 32) * S;
      const u = (col / 32) * Math.PI * 2;
      const v = (row / 32) * Math.PI * 2;
      const wave =
        Math.sin(u * 3 + v * 1.0) * 0.42 +
        Math.cos(u * 2 - v * 2.0) * 0.33 +
        Math.sin(u * 5 + v * 3.0) * 0.25;

      const bumpVal = Math.max(20, Math.min(240, Math.round(128 + wave * 96)));
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.fillRect(xBase, yBase, 9, 9);

      if (wave > 0.22) {
        const alpha = Math.min(0.32, (wave - 0.22) * 0.42);
        aCtx.fillStyle = `rgba(118, 212, 244, ${alpha.toFixed(3)})`;
        aCtx.fillRect(xBase, yBase, 10, 5);
        rCtx.fillStyle = '#121212';
        rCtx.fillRect(xBase, yBase, 9, 6);
      } else if (wave < -0.25) {
        aCtx.fillStyle = 'rgba(7, 48, 68, 0.24)';
        aCtx.fillRect(xBase, yBase, 10, 7);
        rCtx.fillStyle = '#2d2d2d';
        rCtx.fillRect(xBase, yBase, 9, 7);
      }
    }
  }

  // 3. Subtle downstream current ribbons & sparkling caustic highlights (wrap-safe)
  for (let i = 0; i < 110; i++) {
    const sx = (i * 67 + 19) % S;
    const sy = (i * 43 + 11) % S;
    const len = 18 + (i % 26);
    const thick = 1.5 + (i % 3);
    sCtx.fillStyle = i % 4 === 0 ? 'rgba(240, 253, 255, 0.36)' : 'rgba(125, 211, 252, 0.20)';
    sCtx.fillRect(sx, sy, len, thick);
    if (sx + len > S) {
      sCtx.fillRect(sx - S, sy, len, thick);
    }
  }

  const repX = Math.max(24, Math.round(spanW / 18));
  const repY = Math.max(3, Math.round(spanD / 16));

  const albedoMap = applyPbrTextureSettings(new THREE.CanvasTexture(albedoCanvas), {
    repeatX: repX,
    repeatY: repY,
    srgb: true,
    wrap: true,
  });
  const normalCanvas = buildNormalCanvasFromBumpCanvas(bumpCanvas, 2.35);
  const normalMap = applyPbrTextureSettings(new THREE.CanvasTexture(normalCanvas), {
    repeatX: repX,
    repeatY: repY,
    srgb: false,
    wrap: true,
  });
  const roughnessMap = applyPbrTextureSettings(new THREE.CanvasTexture(roughCanvas), {
    repeatX: repX,
    repeatY: repY,
    srgb: false,
    wrap: true,
  });
  const shimmerMap = applyPbrTextureSettings(new THREE.CanvasTexture(shimmerCanvas), {
    repeatX: Math.round(repX * 1.35),
    repeatY: Math.round(repY * 1.25),
    srgb: true,
    wrap: true,
  });

  _cachedWaterTextures = { albedoMap, normalMap, roughnessMap, shimmerMap };
  return _cachedWaterTextures;
}

// Procedural wet river-pebble & sandy shoreline material
let _cachedPebbleShoreMat = null;
function getRiverPebbleShoreMaterial(spanW) {
  if (_cachedPebbleShoreMat) return _cachedPebbleShoreMat;
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d');
  const bCtx = b.getContext('2d');

  ctx.fillStyle = '#8b7e6a';
  ctx.fillRect(0, 0, 256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);

  const colors = ['#a69882', '#6e6456', '#bfb199', '#5a5348', '#968975', '#cbbd9f'];
  for (let i = 0; i < 820; i++) {
    const px = (i * 79 + 13) % 256;
    const py = (i * 149 + 29) % 256;
    const rx = 2 + (i % 4);
    const ry = 2 + ((i * 3) % 3);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(px, py, rx, ry);
    const bv = 92 + ((i * 37) % 130);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(px, py, rx, ry);
  }

  const repX = Math.max(30, Math.round(spanW / 12));
  const map = applyPbrTextureSettings(new THREE.CanvasTexture(c), { repeatX: repX, repeatY: 2, srgb: true });
  const normalMap = applyPbrTextureSettings(
    new THREE.CanvasTexture(buildNormalCanvasFromBumpCanvas(b, 2.0)),
    { repeatX: repX, repeatY: 2, srgb: false }
  );
  _cachedPebbleShoreMat = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.86,
    metalness: 0.04,
  });
  return _cachedPebbleShoreMat;
}

function addSignBoard(parent, makeSign, text, {
  x = 0, y = 4.5, z = 0, rotY = 0, w = 12, h = 1.9, bg = '#064e3b', fg = '#fde047', subText = '',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.24), ARCH_MATS.graniteDark);
  const tex = makeSign(text, { bg, fg, border: fg, fontSize: 40, subText });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  front.position.z = 0.14;
  rig.add(back, front);
  parent.add(rig);
}

/**
 * Builds a colorful floating 3D Inner Tube mesh (glossy striped torus, recessed seat, grab handles & wake ring).
 */
export function buildInnerTubeMesh(paletteEntry = INNER_TUBE_PALETTE[0]) {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: paletteEntry.main,
    roughness: 0.24,
    metalness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: paletteEntry.accent,
    roughness: 0.32,
    metalness: 0.14,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.55,
    metalness: 0.2,
  });

  // Main buoyant inflatable torus ring
  const torus = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.25, 14, 28), mainMat);
  torus.rotation.x = Math.PI / 2;
  torus.position.y = 0.12;
  torus.castShadow = true;
  g.add(torus);

  // 4 sporty summer accent bands wrapping the tube
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.22, 12), accentMat);
    band.position.set(Math.cos(ang) * 0.64, 0.12, Math.sin(ang) * 0.64);
    band.rotation.y = -ang;
    band.rotation.x = Math.PI / 2;
    g.add(band);
  }

  // Recessed black mesh seat sling inside the donut
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.40, 0.10, 18), gripMat);
  seat.position.y = 0.01;
  g.add(seat);

  // Left & right molded grab handles
  for (const sx of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.026, 8, 14, Math.PI), gripMat);
    handle.position.set(sx * 0.63, 0.35, -0.02);
    handle.rotation.y = Math.PI / 2;
    g.add(handle);
  }

  return { group: g, mainMat, accentMat };
}

/**
 * Builds concentric expanding water ripple rings around a swimmer, wader, or inner tube.
 */
export function buildWaterRippleRingsMesh() {
  const root = new THREE.Group();
  const rings = [];
  for (let i = 0; i < 2; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i === 0 ? 0xe0f2fe : 0x7dd3fc,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.60, 24), mat);
    mesh.rotation.x = -Math.PI / 2;
    root.add(mesh);
    rings.push({ mesh, mat, phase: i * 0.5 });
  }
  root.visible = false;
  return { root, rings };
}

/**
 * Builds the Argo Canoe Livery Boathouse Pavilion (16m x 9.5m) placed on the North Bank
 * right below Wall / Bonisteel Blvd, west of Broadway!
 */
export function buildArgoBoathousePavilion3D(makeSign) {
  const g = new THREE.Group();
  const fieldstoneMat = getMasonryMaterial('#786e65', '#473f39', { style: 'limestone', repeatX: 3, repeatY: 2 });

  const lodge = build3DArchitecturalWing({
    w: 16,
    d: 9.5,
    h: 6.8,
    wallMat: ARCH_MATS.mahoganyWood,
    trimMat: fieldstoneMat,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3,
    baysZ: 2,
    stories: 1,
    groundHeight: 3.4,
    hasStorefront: true,
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 2.7,
  });
  g.add(lodge);

  // Overhanging timber porch eaves facing the riverfront (+Z) and Bonisteel/Wall approach (-Z)
  for (const sz of [-1, 1]) {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.24, 2.2), ARCH_MATS.copperPatina);
    canopy.position.set(0, 3.45, sz * 5.55);
    canopy.castShadow = true;
    g.add(canopy);
    for (const px of [-6.8, 0, 6.8]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.45, 0.24), ARCH_MATS.mahoganyWood);
      post.position.set(px, 1.72, sz * 6.35);
      g.add(post);
    }
  }

  // Orange life-jacket (PFD) rental rack under riverside porch
  const pfdMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
  const rackBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), ARCH_MATS.darkIron);
  rackBar.position.set(-4.2, 1.85, 5.45);
  g.add(rackBar);
  for (let i = 0; i < 5; i++) {
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.22), pfdMat);
    vest.position.set(-5.3 + i * 0.55, 1.52, 5.45);
    g.add(vest);
  }

  // Road-facing (-Z toward Bonisteel / Wall St) & River-facing (+Z) Argo signage
  addSignBoard(g, makeSign, 'ARGO CANOE LIVERY • HURON RIVER', {
    x: 0, y: 4.9, z: -5.05, rotY: Math.PI, w: 14.8, h: 1.95, bg: '#064e3b', fg: '#fde047',
    subText: 'INNER TUBING • KAYAKS • CASCADES LAUNCH',
  });
  addSignBoard(g, makeSign, 'ARGO RIVER LAUNCH & TUBE RENTAL', {
    x: 0, y: 4.9, z: 5.05, rotY: 0, w: 14.8, h: 1.95, bg: '#064e3b', fg: '#fde047',
    subText: 'GRAB A TUBE [E / G] • FLOAT TO THE ARB!',
  });

  return g;
}

/**
 * Builds the entire upgraded Huron River environment:
 * - Animated scrolling normal-mapped flowing water with midday glints, golden hour warmth & twilight glow
 * - Gentle whitewater foam collars & wakes around mid-river boulders, Argo Cascades, and bridge piers
 * - Natural sloped grassy & wet pebble riverbanks + sandy beaches
 * - Selective timber/W-beam guardrails ONLY on steep road/train drop-offs & bridge wingwalls
 * - Reinforced stone/concrete cutwater bridge piers under Broadway & Fuller Rd bridges
 * - Batched shoreline boulders, mid-river boulders, reeds/cattails & overhanging riverside trees
 * - Real-world river access points: Argo Canoe Livery (below Bonisteel, west of Broadway),
 *   Broadway/Kellogg landing, Huron Towers/Gallup pull-offs, and Nichols Arboretum Beach takeout!
 */
export function buildHuronRiverEnvironment3D({
  worldGroup,
  placeLandmark3D,
  colliders,
  animated,
  makeLabelTexture,
  addTree,
  registerCircleCollider,
}) {
  const riverGroup = new THREE.Group();
  worldGroup.add(riverGroup);

  const terrainCenterX = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) * 0.5;
  const terrainSpanW = (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) + 260;
  const waterSpanD = 62.0; // Z = -331.. -269 (tucked smoothly under the sloped pebble banks!)

  // 1. DEEP SCULPTED RIVERBED
  const riverBedMat = new THREE.MeshStandardMaterial({
    color: 0x16302b,
    roughness: 0.96,
    metalness: 0.02,
  });
  const riverBed = new THREE.Mesh(
    new THREE.BoxGeometry(terrainSpanW, 0.9, RIVER_HALF_WIDTH * 2 + 16),
    riverBedMat
  );
  riverBed.position.set(terrainCenterX, RIVER_BED_DEEP_Y - 0.45, RIVER_Z);
  riverGroup.add(riverBed);

  // 2. NATURAL SLOPED GRASSY & WET PEBBLE RIVERBANKS (North & South Banks!)
  const bankGrassMat = createTiledPbrMaterial('grass', {
    width: terrainSpanW,
    depth: 9,
    tileMeters: 16,
    tintHex: 0x356837,
    variant: 'natural',
    roughness: 0.95,
    metalness: 0.0,
    normalScale: 0.52,
  });
  const pebbleShoreMat = getRiverPebbleShoreMaterial(terrainSpanW);
  const beachSandMat = new THREE.MeshStandardMaterial({
    color: 0xd2be96,
    roughness: 0.9,
    metalness: 0.02,
  });

  // Split bank meshes cleanly around Broadway Bridge (-121.5..-98.5) and Fuller Rd Bridge (228.5..251.5)
  const bankSegments = [
    [WORLD_BOUNDS.minX - 120, -121.5],
    [-98.5, 228.5],
    [251.5, WORLD_BOUNDS.maxX + 120],
  ];

  for (const bankDir of [-1, 1]) {
    // bankDir = -1: North Bank (land at -334.5 -> water at -328.4, tilt +X slopes down toward +Z)
    // bankDir = +1: South Bank (land at -265.5 -> water at -271.6, tilt -X slopes down toward -Z)
    const slopeTilt = -bankDir * 0.24;
    const upperCenterZ = RIVER_Z + bankDir * 31.6;
    const lowerCenterZ = RIVER_Z + bankDir * 27.0;

    for (const [x0, x1] of bankSegments) {
      const segW = x1 - x0;
      const cx = (x0 + x1) * 0.5;

      // Upper grassy bank slope (y: +0.05 down to -0.82)
      const upperGrass = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.45, 6.4), bankGrassMat);
      upperGrass.position.set(cx, -0.56, upperCenterZ);
      upperGrass.rotation.x = slopeTilt;
      upperGrass.receiveShadow = true;
      riverGroup.add(upperGrass);

      // Lower wet river-pebble & cobble wading shelf dipping beneath the waterline (y: -0.82 down to -2.05)
      const lowerPebble = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.48, 6.8), pebbleShoreMat);
      lowerPebble.position.set(cx, -1.62, lowerCenterZ);
      lowerPebble.rotation.x = slopeTilt * 0.92;
      lowerPebble.receiveShadow = true;
      riverGroup.add(lowerPebble);
    }
  }

  // Sunny Sandy / Pebble Beach Coves at Real-World Access Points
  const beachCoves = [
    // Argo Cascades Launch Shore (North Bank, west of Broadway)
    { x: -236.0, z: -330.6, w: 34.0, d: 6.2, tilt: 0.22 },
    // Broadway / Kellogg North Bank Wading Cove
    { x: -180.0, z: -330.6, w: 26.0, d: 5.8, tilt: 0.22 },
    // Huron Towers & Gallup Park North Bank Beaches
    { x: 86.0,   z: -330.6, w: 34.0, d: 5.8, tilt: 0.22 },
    { x: 176.0,  z: -330.6, w: 28.0, d: 5.8, tilt: 0.22 },
    // Hospital East South Bank Pull-Off (upstream of Fuller Bridge)
    { x: 210.0,  z: -269.4, w: 22.0, d: 5.6, tilt: -0.22 },
    // Famous Nichols Arboretum River Beach (South Bank, east of Fuller Rd Bridge!)
    { x: 316.0,  z: -269.2, w: 62.0, d: 6.8, tilt: -0.21 },
  ];
  for (const bc of beachCoves) {
    const sand = new THREE.Mesh(new THREE.BoxGeometry(bc.w, 0.22, bc.d), beachSandMat);
    sand.position.set(bc.x, -1.04, bc.z);
    sand.rotation.x = bc.tilt;
    sand.receiveShadow = true;
    riverGroup.add(sand);
  }

  // 3. SELECTIVE GUARDRAILS ONLY AT STEEP DROP-OFFS & BRIDGE ABUTMENTS
  const guardBeamBoxes = [];
  const guardPostBoxes = [];
  for (const sp of RIVER_GUARDRAIL_SPANS) {
    const spanW = sp.x1 - sp.x0;
    if (spanW <= 1.0) continue;
    const cx = (sp.x0 + sp.x1) * 0.5;
    const gz = RIVER_Z + sp.bankDir * 34.6;

    guardBeamBoxes.push({ x: cx, y: 0.68, z: gz, w: spanW, h: 0.22, d: 0.14 });
    const postStep = 4.2;
    const count = Math.max(2, Math.round(spanW / postStep));
    for (let i = 0; i <= count; i++) {
      const px = sp.x0 + 0.35 + (i / count) * Math.max(0.2, spanW - 0.7);
      guardPostBoxes.push({ x: px, y: 0.44, z: gz, w: 0.22, h: 0.88, d: 0.22 });
    }

    colliders.push({
      minX: sp.x0,
      maxX: sp.x1,
      minZ: gz - 0.55,
      maxZ: gz + 0.55,
      height: 2.2,
      label: sp.label,
    });
  }
  const guardPostsInst = createBatchedBoxInstances(guardPostBoxes, ARCH_MATS.mahoganyWood, {
    castShadow: false,
    receiveShadow: true,
  });
  const guardBeamsInst = createBatchedBoxInstances(guardBeamBoxes, ARCH_MATS.steelMullion, {
    castShadow: false,
    receiveShadow: true,
  });
  if (guardPostsInst) riverGroup.add(guardPostsInst);
  if (guardBeamsInst) riverGroup.add(guardBeamsInst);

  // 4. ANIMATED FLOWING HURON RIVER SURFACE + SHIMMER + WHITEWATER FOAM
  const waterTex = getFlowingWaterTextures(terrainSpanW, waterSpanD);
  const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
  const waterMatOpts = {
    color: 0x116b8f,
    map: waterTex.albedoMap,
    normalMap: waterTex.normalMap,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: waterTex.roughnessMap,
    roughness: 0.13,
    metalness: 0.52,
    emissive: 0x062638,
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.89,
  };
  if (THREE.MeshPhysicalMaterial) {
    waterMatOpts.clearcoat = 0.88;
    waterMatOpts.clearcoatRoughness = 0.14;
  }
  const waterMat = new MatClass(waterMatOpts);

  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(terrainSpanW, waterSpanD, 48, 6),
    waterMat
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(terrainCenterX, RIVER_WATER_Y, RIVER_Z);
  waterMesh.receiveShadow = true;
  riverGroup.add(waterMesh);

  // Counter-scrolling downstream caustic & sun-glint shimmer ribbon overlay
  const shimmerMat = new THREE.MeshBasicMaterial({
    map: waterTex.shimmerMap,
    color: 0xdff6ff,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const shimmerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(terrainSpanW, waterSpanD - 3.0),
    shimmerMat
  );
  shimmerMesh.rotation.x = -Math.PI / 2;
  shimmerMesh.position.set(terrainCenterX, RIVER_WATER_Y + 0.012, RIVER_Z);
  riverGroup.add(shimmerMesh);

  // 5. STURDY BRIDGE CUTWATER PIERS, SHORELINE & MID-RIVER BOULDERS, AND WHITEWATER FOAM
  const foamMats = [];
  const makeFoamMat = (baseOpacity = 0.52) => {
    const m = new THREE.MeshBasicMaterial({
      color: 0xf0f9ff,
      transparent: true,
      opacity: baseOpacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    foamMats.push({ mat: m, baseOpacity, phase: foamMats.length * 0.9 });
    return m;
  };

  // Reinforced Limestone & Concrete Cutwater Bridge Piers under Broadway (-110) & Fuller (240)
  const pierStoneMat = getMasonryMaterial('#8d8980', '#5b5750', { style: 'limestone', repeatX: 2, repeatY: 2 });
  for (const bp of HURON_BRIDGE_PIERS) {
    const pg = new THREE.Group();
    pg.position.set(bp.x, 0, bp.z);

    // Submerged footing plinth + pointed upstream/downstream cutwater prow shaft
    const footing = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 1.2, 10), ARCH_MATS.graniteDark);
    footing.position.y = -2.05;
    const prow = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 2.4, 8), pierStoneMat);
    prow.scale.set(1.28, 1, 0.85);
    prow.position.y = -0.95;
    pg.add(footing, prow);

    // Whitewater pier-collar & downstream V-wake foam splitting east (+X)
    const collar = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.95, 18), makeFoamMat(0.54));
    collar.rotation.x = -Math.PI / 2;
    collar.scale.set(1.35, 0.92, 1);
    collar.position.set(0.35, RIVER_WATER_Y + 0.02, 0);
    const wake = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.4), makeFoamMat(0.34));
    wake.rotation.x = -Math.PI / 2;
    wake.position.set(3.4, RIVER_WATER_Y + 0.018, 0);
    pg.add(collar, wake);

    riverGroup.add(pg);
  }

  // Argo Cascades stationary whitewater riffle patches (scrolling shimmer UVs only — zero mesh movement!)
  const cascadeStrips = [
    { x: -214, z: -310, w: 11.0, d: 2.6, rot: 0.08 },
    { x: -198, z: -298, w: 13.5, d: 3.0, rot: -0.06 },
    { x: -180, z: -313, w: 10.5, d: 2.4, rot: 0.05 },
    { x: -162, z: -294, w: 12.0, d: 2.8, rot: -0.07 },
  ];
  const cascadeRiffleMat = new THREE.MeshBasicMaterial({
    map: waterTex.shimmerMap,
    color: 0xf0f9ff,
    transparent: true,
    opacity: 0.30,
    depthWrite: false,
  });
  const cascadeMeshes = [];
  for (let i = 0; i < cascadeStrips.length; i++) {
    const cs = cascadeStrips[i];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(cs.w, cs.d), cascadeRiffleMat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = cs.rot;
    m.position.set(cs.x, RIVER_WATER_Y + 0.016, cs.z);
    riverGroup.add(m);
    cascadeMeshes.push(m);
  }

  // Batched Shoreline & Mid-River Boulders (1 stationary InstancedMesh!)
  let rockInst = null;
  const rockInstances = [];
  // Add mid-river boulders + whitewater foam collars
  for (const rb of HURON_RIVER_BOULDERS) {
    rockInstances.push({ x: rb.x, y: RIVER_WATER_Y - 0.18, z: rb.z, sx: rb.rx, sy: rb.h * 0.65, sz: rb.rz });

    const foamRing = new THREE.Mesh(
      new THREE.RingGeometry(Math.max(rb.rx, rb.rz) * 0.82, Math.max(rb.rx, rb.rz) * 1.38, 16),
      makeFoamMat(0.50)
    );
    foamRing.rotation.x = -Math.PI / 2;
    foamRing.scale.set(1.25, 0.88, 1);
    foamRing.position.set(rb.x + 0.35, RIVER_WATER_Y + 0.022, rb.z);
    riverGroup.add(foamRing);
  }

  // Add scattered shoreline boulders along North & South banks (skipping bridges, docks & stunt_5 X = 4..32!)
  for (let x = -310; x <= 440; x += 23) {
    if (Math.abs(x - (-110)) < 18 || Math.abs(x - 240) < 18) continue;
    if (x > 2 && x < 34) continue; // Keep Huron River stunt jump ramp corridor 100% clear!
    if (x > -256 && x < -222) continue; // Keep Argo dock & launch ramp clear!
    if (x > 292 && x < 340) continue; // Keep Arb sandy beach clear!

    const nOff = ((Math.abs(x * 7) % 9) - 4) * 0.25;
    rockInstances.push({
      x: x + nOff,
      y: -1.18,
      z: RIVER_Z - 29.2 + ((x % 3) * 0.35),
      sx: 0.95 + (Math.abs(x) % 4) * 0.18,
      sy: 0.55 + (Math.abs(x) % 3) * 0.12,
      sz: 0.82 + (Math.abs(x) % 3) * 0.16,
    });
    if (x % 46 === 0) {
      rockInstances.push({
        x: x + 8,
        y: -1.20,
        z: RIVER_Z + 29.1 - ((x % 3) * 0.35),
        sx: 1.05,
        sy: 0.58,
        sz: 0.88,
      });
    }
  }

  if (rockInstances.length > 0) {
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x6c6860, roughness: 0.88, metalness: 0.05 });
    rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockInstances.length);
    const m4 = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    for (let i = 0; i < rockInstances.length; i++) {
      const r = rockInstances[i];
      pos.set(r.x, r.y, r.z);
      scl.set(r.sx, r.sy, r.sz);
      m4.compose(pos, quat, scl);
      rockInst.setMatrixAt(i, m4);
    }
    if (rockInst.instanceMatrix) rockInst.instanceMatrix.needsUpdate = true;
    rockInst.frustumCulled = false;
    riverGroup.add(rockInst);
  }

  // 6. BATCHED SHORELINE REEDS & CATTAILS CLUSTERS (2 InstancedMeshes total!)
  const reedCoords = [];
  const reedClusterAnchors = [
    [-286, -329.0], [-266, -329.2], [-212, -329.0], [-164, -329.1], [-142, -329.2],
    [-82, -329.0],  [-56, -329.2],  [44, -329.1],   [114, -329.0],  [152, -329.1],
    [206, -329.0],  [268, -329.1],  [356, -329.0],  [398, -329.1],
    [-278, -271.0], [-214, -271.1], [-86, -271.0],  [46, -271.1],   [86, -271.0],
    [202, -271.1],  [272, -271.0],  [354, -271.0],  [392, -271.1],
  ];
  for (const [cx, cz] of reedClusterAnchors) {
    for (let k = 0; k < 7; k++) {
      const ang = (k / 7) * Math.PI * 2 + cx * 0.1;
      const rad = 0.35 + (k % 3) * 0.42;
      reedCoords.push({
        x: cx + Math.cos(ang) * rad,
        z: cz + Math.sin(ang) * rad * 0.65,
        h: 1.15 + (k % 3) * 0.22,
      });
    }
  }
  if (reedCoords.length > 0) {
    const stalkGeo = new THREE.CylinderGeometry(0.028, 0.042, 1.0, 5);
    const headGeo = new THREE.CylinderGeometry(0.058, 0.058, 0.26, 6);
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0x3d6b2c, roughness: 0.88 });
    const cattailMat = new THREE.MeshStandardMaterial({ color: 0x5c3419, roughness: 0.92 });
    const stalkInst = new THREE.InstancedMesh(stalkGeo, stalkMat, reedCoords.length);
    const headInst = new THREE.InstancedMesh(headGeo, cattailMat, reedCoords.length);
    const m4 = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    for (let i = 0; i < reedCoords.length; i++) {
      const rc = reedCoords[i];
      pos.set(rc.x, RIVER_WATER_Y + rc.h * 0.35, rc.z);
      scl.set(1, rc.h, 1);
      m4.compose(pos, quat, scl);
      stalkInst.setMatrixAt(i, m4);

      pos.set(rc.x, RIVER_WATER_Y + rc.h * 0.76, rc.z);
      scl.set(1, 1, 1);
      m4.compose(pos, quat, scl);
      headInst.setMatrixAt(i, m4);
    }
    if (stalkInst.instanceMatrix) stalkInst.instanceMatrix.needsUpdate = true;
    if (headInst.instanceMatrix) headInst.instanceMatrix.needsUpdate = true;
    stalkInst.frustumCulled = false;
    headInst.frustumCulled = false;
    riverGroup.add(stalkInst, headInst);
  }

  // Overhanging Riverbank Shade Trees along North & South river corridors (skipping stunt_5, bridges, roads & docks)
  if (addTree) {
    const riverTrees = [
      [-298, -337.5, 1.2], [-272, -337.0, 1.15], [-216, -337.2, 1.15], [-156, -337.0, 1.2],
      [-76, -336.8, 1.15], [44, -337.0, 1.15],   [112, -337.2, 1.2],   [208, -337.0, 1.15],
      [274, -337.2, 1.2],  [342, -337.0, 1.25],  [392, -337.2, 1.2],
      [-292, -263.2, 1.15],[-204, -263.4, 1.15], [56, -263.2, 1.2],    [276, -263.0, 1.25],
      [352, -263.0, 1.25], [388, -263.2, 1.2],
    ];
    for (const [tx, tz, sc] of riverTrees) {
      addTree(tx, tz, sc);
    }
  }

  // 7. REAL-WORLD ACCESS POINTS: ARGO CANOE LIVERY, BROADWAY/KELLOGG, HURON TOWERS & ARB BEACH!
  const cedarPlankMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.8 });
  const darkPilingMat = new THREE.MeshStandardMaterial({ color: 0x432818, roughness: 0.88 });
  const gravelTrailMat = new THREE.MeshStandardMaterial({ color: 0xbcae96, roughness: 0.94 });

  // (A) ARGO CANOE LIVERY — Positioned right below Wall / Bonisteel Blvd (-380), west of Broadway (-205)!
  placeLandmark3D(buildArgoBoathousePavilion3D(makeLabelTexture), {
    x: ARGO_LIVERY_POS.x,
    z: ARGO_LIVERY_POS.z,
    w: 16,
    d: 9.5,
    h: 9.5,
    label: 'Argo Canoe Livery',
    minimapColor: '#059669',
    plazaPad: 1.4,
  });

  const argoSite = new THREE.Group();
  riverGroup.add(argoSite);

  // Crushed-limestone trailhead drive connecting Wall / Bonisteel sidewalk (Z = -366.6) to Argo Livery
  const argoApproach = new THREE.Mesh(new THREE.BoxGeometry(14.0, 0.08, 12.0), gravelTrailMat);
  argoApproach.position.set(-236.5, 0.04, -361.5);
  argoApproach.receiveShadow = true;
  argoSite.add(argoApproach);

  // Upper timber boardwalk in front of Boathouse & Tube Rack (y_top = 0.09)
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(27.0, 0.14, 7.6), cedarPlankMat);
  upperDeck.position.set(-241.5, 0.02, -343.2);
  upperDeck.receiveShadow = true;
  argoSite.add(upperDeck);

  // Wide wooden riverside stairs stepping down from Z = -340.5 (y = 0.08) to Z = -335.2 (y = -1.14)
  const stairSteps = 6;
  for (let s = 0; s < stairSteps; s++) {
    const t = (s + 0.5) / stairSteps;
    const sz = -340.4 + t * 5.2;
    const sy = 0.04 - t * 1.18;
    const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.20, 0.96), cedarPlankMat);
    stepMesh.position.set(-244.0, sy, sz);
    stepMesh.receiveShadow = true;
    argoSite.add(stepMesh);
  }

  // Low waterside wooden launch dock extending over the Huron River (y_top = -1.14, 0.31m above water!)
  const argoWaterDock = new THREE.Mesh(new THREE.BoxGeometry(17.0, 0.24, 8.4), cedarPlankMat);
  argoWaterDock.position.set(-244.0, -1.26, -331.0);
  argoWaterDock.receiveShadow = true;
  argoSite.add(argoWaterDock);

  for (const px of [-251.5, -244.0, -236.5]) {
    for (const pz of [-333.5, -327.2]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 1.85, 8), darkPilingMat);
      piling.position.set(px, -1.55, pz);
      argoSite.add(piling);
    }
  }

  // Sloped timber & pebble boat/tube launch ramp right into the Huron River (X = -235.5..-224.5)
  const launchRamp = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.22, 14.8), cedarPlankMat);
  launchRamp.position.set(-230.0, -0.89, -330.75);
  launchRamp.rotation.x = 0.132;
  launchRamp.receiveShadow = true;
  argoSite.add(launchRamp);

  // 3D Kayak & Canoe Rack + Colorful Inner-Tube Rack at (-234.5, -340.5)
  const kayakColors = [0xffcb05, 0xef4444, 0x06b6d4, 0x22c55e, 0x3b82f6, 0xf97316];
  for (let r = 0; r < 2; r++) {
    const rx = -255.2 - r * 2.6;
    for (const pz of [-345.0, -340.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.9, 0.22), darkPilingMat);
      post.position.set(rx, 1.45, pz);
      argoSite.add(post);
    }
    for (let tier = 0; tier < 3; tier++) {
      const ky = 0.72 + tier * 0.86;
      const kMat = new THREE.MeshStandardMaterial({
        color: kayakColors[(r * 3 + tier) % kayakColors.length],
        roughness: 0.32,
        metalness: 0.14,
      });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 4.4, 10), kMat);
      hull.rotation.x = Math.PI / 2;
      hull.scale.set(1.15, 0.68, 1);
      hull.position.set(rx, ky, -342.7);
      argoSite.add(hull);
    }
  }

  // Stocked Inner-Tube Rental Rack right at ARGO_LIVERY_POS.rackX, rackZ (-234.5, -340.5)
  const tubeRackGroup = new THREE.Group();
  tubeRackGroup.position.set(ARGO_LIVERY_POS.rackX, 0.09, ARGO_LIVERY_POS.rackZ);
  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 2.2), darkPilingMat);
  rackBase.position.y = 0.08;
  tubeRackGroup.add(rackBase);

  for (let s = 0; s < 3; s++) {
    const poleX = -1.45 + s * 1.45;
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 2.35, 8), darkPilingMat);
    peg.position.set(poleX, 1.2, 0);
    tubeRackGroup.add(peg);
    for (let t = 0; t < 3; t++) {
      const pal = INNER_TUBE_PALETTE[(s * 2 + t) % INNER_TUBE_PALETTE.length];
      const miniTube = new THREE.Mesh(
        new THREE.TorusGeometry(0.50, 0.19, 10, 20),
        new THREE.MeshStandardMaterial({ color: pal.main, roughness: 0.28 })
      );
      miniTube.rotation.x = Math.PI / 2 + (t % 2 === 0 ? 0.06 : -0.06);
      miniTube.position.set(poleX, 0.36 + t * 0.40, 0);
      tubeRackGroup.add(miniTube);
    }
  }
  addSignBoard(tubeRackGroup, makeLabelTexture, 'HURON RIVER TUBING', {
    x: 0, y: 2.75, z: 0, rotY: Math.PI, w: 4.4, h: 0.95, bg: '#00274c', fg: '#ffcb05',
    subText: 'PRESS [E] OR [G] • FREE FLOAT',
  });
  argoSite.add(tubeRackGroup);

  // Helper for compact timber wading docks at Broadway/Kellogg, Huron Towers & Nichols Arboretum Beach
  const buildWatersideDock = (cx, cz, w, d, signTitle = '', signSub = '', faceNorth = false) => {
    const dg = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, d), cedarPlankMat);
    deck.position.set(cx, -1.25, cz);
    deck.receiveShadow = true;
    dg.add(deck);
    for (const dx of [-w * 0.42, w * 0.42]) {
      for (const dz of [-d * 0.4, d * 0.4]) {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 1.65, 8), darkPilingMat);
        pil.position.set(cx + dx, -1.58, cz + dz);
        dg.add(pil);
      }
    }
    if (signTitle) {
      const signZ = faceNorth ? cz + d * 0.5 + 3.2 : cz - d * 0.5 - 3.2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.4, 6), darkPilingMat);
      post.position.set(cx + w * 0.5 + 1.2, 1.1, signZ);
      dg.add(post);
      addSignBoard(dg, makeLabelTexture, signTitle, {
        x: cx + w * 0.5 + 1.2,
        y: 2.25,
        z: signZ,
        rotY: faceNorth ? Math.PI : 0,
        w: 4.8,
        h: 0.95,
        bg: '#14532d',
        fg: '#fef08a',
        subText: signSub,
      });
    }
    riverGroup.add(dg);
  };

  // (B) Broadway / Kellogg North Bank Access Landing
  buildWatersideDock(
    -184.0, -331.1, 8.8, 6.8,
    'BROADWAY RIVER LANDING', 'KELLOGG & LOWER TOWN TRAIL ACCESS', false
  );
  const kelloggTrail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.07, 31.0), gravelTrailMat);
  kelloggTrail.position.set(-184.0, 0.035, -351.0);
  riverGroup.add(kelloggTrail);

  // (C) Huron Towers North Bank Pull-Off Landing
  buildWatersideDock(
    96.0, -331.0, 8.8, 6.8,
    'HURON TOWERS LANDING', 'NORTH BANK SWIM & PADDLE ACCESS', false
  );

  // (D) Gallup Park Waterside Dock Extension (connecting upper Gallup dock at 176, -338.7 to river water!)
  buildWatersideDock(176.0, -331.2, 10.6, 7.2);

  // (E) Nichols Arboretum River Beach & Tubing Takeout Dock (South Bank east of Fuller Rd Bridge!)
  buildWatersideDock(
    328.0, -268.5, 10.5, 7.6,
    'ARB RIVER BEACH • TAKEOUT', 'NICHOLS ARBORETUM SWIM & TUBE LANDING', true
  );
  // Couple of colorful beached tubes resting on Arb Beach sand
  for (let i = 0; i < 2; i++) {
    const bt = buildInnerTubeMesh(INNER_TUBE_PALETTE[i + 1]);
    bt.group.position.set(308.0 + i * 4.2, -0.52 - i * 0.08, -267.2 + i * 0.8);
    bt.group.rotation.x = -0.2;
    riverGroup.add(bt.group);
  }

  // 8. LIGHTWEIGHT ANIMATED FLOWING WATER & TIME-OF-DAY REFLECTION UPDATE
  const dayColor = new THREE.Color(0x116b8f);
  const goldenColor = new THREE.Color(0x1d6b7d);
  const nightColor = new THREE.Color(0x072438);
  const dayEmissive = new THREE.Color(0x052030);
  const goldenEmissive = new THREE.Color(0x3a2614);
  const nightEmissive = new THREE.Color(0x0c3d59);

  if (animated) {
    animated.push({
      update(t, dt = 0.016, nightFactor = 0.25) {
        const stepDt = Math.min(0.06, Math.max(0.001, dt || 0.016));

        // Scroll ripples downstream (+X -> negative U offset so texture moves toward +X!)
        waterTex.albedoMap.offset.x = (waterTex.albedoMap.offset.x - stepDt * 0.12) % 1;
        waterTex.albedoMap.offset.y = Math.sin(t * 0.42) * 0.03;
        waterTex.normalMap.offset.x = (waterTex.normalMap.offset.x - stepDt * 0.16) % 1;
        waterTex.normalMap.offset.y = Math.cos(t * 0.55) * 0.04;
        waterTex.shimmerMap.offset.x = (waterTex.shimmerMap.offset.x - stepDt * 0.23) % 1;
        waterTex.shimmerMap.offset.y = Math.sin(t * 0.68) * 0.05;

        // Adapt water reflections & glow across Midday (0.0), Golden Hour (~0.25) & Twilight Neon (>=0.75)
        if (nightFactor < 0.45) {
          const gBlend = Math.max(0, Math.min(1, nightFactor / 0.30));
          const cHex = gBlend > 0.5 ? goldenColor.getHex() : dayColor.getHex();
          waterMat.color.setHex(cHex);
          waterMat.emissive.setHex(gBlend > 0.45 ? goldenEmissive.getHex() : dayEmissive.getHex());
          waterMat.emissiveIntensity = 0.16 + gBlend * 0.26;
          shimmerMat.color.setHex(gBlend > 0.45 ? 0xffe4b5 : 0xdff6ff);
          shimmerMat.opacity = 0.24 + gBlend * 0.10;
        } else {
          waterMat.color.setHex(nightColor.getHex());
          waterMat.emissive.setHex(nightEmissive.getHex());
          waterMat.emissiveIntensity = 0.38 + nightFactor * 0.42;
          shimmerMat.color.setHex(0x7dd3fc);
          shimmerMat.opacity = 0.20 + nightFactor * 0.14;
        }

        // Gentle stationary whitewater foam shimmer around boulders & bridge piers (no position movement!)
        for (let i = 0; i < foamMats.length; i++) {
          const fm = foamMats[i];
          fm.mat.opacity = fm.baseOpacity * (0.88 + 0.12 * Math.sin(t * 2.8 + fm.phase));
        }
      },
    });
  }

  return {
    riverGroup,
    waterMesh,
    waterMat,
    shimmerMesh,
    rockInst,
    cascadeMeshes,
  };
}

/**
 * Manages the interactive Huron River Inner-Tube rental at Argo Canoe Livery,
 * downstream current float physics, left/right rock-dodging steering, bank hop-out,
 * and the Argo -> Nichols Arboretum / Hospital relaxation bonus!
 */
export class HuronRiverManager {
  constructor(scene, world, audio, callbacks = {}) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.cb = callbacks; // { onToast, onBanner }

    this.group = new THREE.Group();
    scene.add(this.group);

    this.clock = 0;
    this.paletteIdx = 0;
    this.walkUpCooldown = 0;

    // Active tubing state
    this.active = false;
    this.startX = 0;
    this.vx = 0;
    this.vz = 0;
    this.steerSmooth = 0;
    this.passedBroadway = false;
    this.passedMedical = false;
    this.awardedArbBonus = false;
    this.strokeSfxTimer = 0;

    // Glowing walk-up / [E]/[G] tube launch beacon at Argo Canoe Livery launch ramp top
    this.beacon = this._buildLaunchBeacon();
    this.group.add(this.beacon.root);
  }

  _buildLaunchBeacon() {
    const root = new THREE.Group();
    const baseY = getSurfaceElevation(ARGO_LIVERY_POS.launchPadX, ARGO_LIVERY_POS.launchPadZ);
    root.position.set(ARGO_LIVERY_POS.launchPadX, baseY, ARGO_LIVERY_POS.launchPadZ);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.48, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    const spin = new THREE.Group();
    spin.position.y = 0.95;
    const sampleTube = buildInnerTubeMesh(INNER_TUBE_PALETTE[0]);
    sampleTube.group.scale.set(0.88, 0.88, 0.88);
    sampleTube.group.rotation.z = 0.28;
    spin.add(sampleTube.group);
    root.add(spin);

    return { root, spin, ringMat, baseY };
  }

  isNearTubeRack(x, z, maxDist = 6.8) {
    const dRack = Math.hypot(x - ARGO_LIVERY_POS.rackX, z - ARGO_LIVERY_POS.rackZ);
    const dPad = Math.hypot(x - ARGO_LIVERY_POS.launchPadX, z - ARGO_LIVERY_POS.launchPadZ);
    return Math.min(dRack, dPad) <= maxDist;
  }

  startTubing(player, opts = {}) {
    if (!player || player.inVehicle || player.inAircraft || this.active) return false;
    if (player.isParachuting) {
      player.stopParachute();
    }
    if (player.hasJetpack && player.jetpackMgr) {
      player.jetpackMgr.dropJetpack(player, { dropPickup: true, silent: true, reason: 'tubing' });
    }

    const palette = INNER_TUBE_PALETTE[this.paletteIdx % INNER_TUBE_PALETTE.length];
    this.paletteIdx++;

    this.active = true;
    this.vx = 7.4;
    this.vz = 0;
    this.steerSmooth = 0;

    // Place smoothly in the Huron River right off Argo launch ramp (or current river pos if already swimming nearby)
    const inRiverAlready = Math.abs(player.z - RIVER_Z) < 27.5 && !isOverBridgeDeck(player.x, player.z);
    player.x = opts.x ?? (inRiverAlready ? player.x : ARGO_LIVERY_POS.waterLaunchX);
    player.z = opts.z ?? (inRiverAlready ? player.z : ARGO_LIVERY_POS.waterLaunchZ);
    player.y = getHuronRiverWaterLevel(this.clock);
    player.vy = 0;
    player.heading = Math.PI / 2; // Facing East (+X) downstream!
    player.isSwimming = false;
    player.isWading = false;
    player.isTubing = true;
    player.equipInnerTubeVisual?.(palette);

    this.startX = player.x;
    this.passedBroadway = player.x > -108;
    this.passedMedical = player.x > 125;
    this.awardedArbBonus = false;

    this.audio?.playWaterSplash?.(0.65);
    if (!opts.silent) {
      this.cb.onToast?.(
        `Hopped into ${palette.name}! Float downstream • [A/D] Steer • [W/Shift] Paddle • [E/F] Hop Out`,
        'cash'
      );
    }
    return true;
  }

  stopTubing(player, { toShore = false, silent = false } = {}) {
    if (!this.active && !player?.isTubing) return false;

    this.active = false;
    this.vx = 0;
    this.vz = 0;
    this.steerSmooth = 0;
    this.walkUpCooldown = 3.2;

    if (player) {
      player.isTubing = false;
      player.clearInnerTubeVisual?.();

      const distFromCenter = Math.abs(player.z - RIVER_Z);
      if ((toShore || distFromCenter >= 25.2) && !isOverBridgeDeck(player.x, player.z)) {
        // Step cleanly onto the accessible sloped bank, beach, or dock
        const bankSign = player.z < RIVER_Z ? -1 : 1;
        if (distFromCenter < 29.2) {
          player.z = RIVER_Z + bankSign * 29.8;
        }
        player.isSwimming = false;
        player.y = getSurfaceElevation(player.x, player.z);
        player.vy = 0;
        if (!silent) {
          this.cb.onToast?.('Hopped out of inner tube onto the Huron riverbank!');
        }
      } else {
        // Mid-river cancel -> transition seamlessly into free swimming!
        player.isSwimming = true;
        player.y = getHuronRiverWaterLevel(this.clock);
        player.vy = 0;
        if (!silent) {
          this.cb.onToast?.('Slipped out of inner tube — swimming in the Huron River!');
        }
      }
      player.mesh?.position.set(player.x, player.y, player.z);
    }

    this.audio?.playWaterSplash?.(0.42);
    return true;
  }

  _isBankBlockedByGuardrail(x, bankDir) {
    for (let i = 0; i < RIVER_GUARDRAIL_SPANS.length; i++) {
      const sp = RIVER_GUARDRAIL_SPANS[i];
      if (sp.bankDir === bankDir && x >= sp.x0 - 1.0 && x <= sp.x1 + 1.0) {
        return true;
      }
    }
    if (Math.abs(x - (-110)) < 12.5 || Math.abs(x - 240) < 12.5) return true;
    return false;
  }

  update(dt, player, input) {
    this.clock += dt;
    if (this.walkUpCooldown > 0) {
      this.walkUpCooldown = Math.max(0, this.walkUpCooldown - dt);
    }
    if (this.strokeSfxTimer > 0) {
      this.strokeSfxTimer = Math.max(0, this.strokeSfxTimer - dt);
    }

    // Animate Argo launch ring & sample floating inner tube
    if (this.beacon) {
      const pulse = 0.5 + 0.5 * Math.sin(this.clock * 3.2);
      this.beacon.spin.rotation.y = this.clock * 1.35;
      this.beacon.spin.position.y = 0.92 + Math.sin(this.clock * 2.5) * 0.10;
      this.beacon.ringMat.opacity = 0.48 + pulse * 0.36;
    }

    if (!player || player.health <= 0) return;

    // Walk-up trigger right on the glowing Argo launch ring
    if (
      !this.active &&
      !player.isTubing &&
      !player.inVehicle &&
      !player.inAircraft &&
      !player.isParachuting &&
      !player.hasJetpack &&
      this.walkUpCooldown <= 0
    ) {
      const dPad = Math.hypot(player.x - ARGO_LIVERY_POS.launchPadX, player.z - ARGO_LIVERY_POS.launchPadZ);
      if (dPad < 1.75) {
        this.startTubing(player);
        return;
      }
    }

    if (!this.active || !player.isTubing) return;

    // Downstream Huron River current (+X East): brisk through Argo Cascades, steady cruise through campus/Arb
    const inCascades = player.x > -235 && player.x < -145;
    const baseCurrent = inCascades ? 9.4 : 7.8;
    const paddleForward = (input?.forward ? 1 : 0) - (input?.backward ? 1 : 0);
    const paddleBoost = input?.sprint ? 3.2 : 0;
    const targetVx = Math.max(3.4, baseCurrent + paddleForward * 3.0 + paddleBoost);

    // Left (A -> North Bank -Z) / Right (D -> South Bank +Z) cross-stream steering
    const steerInput = (input?.right ? 1 : 0) - (input?.left ? 1 : 0);
    this.steerSmooth += (steerInput - this.steerSmooth) * Math.min(1, 8.5 * dt);
    const meanderVz = Math.sin(player.x * 0.035 + this.clock * 0.9) * 0.55;
    const targetVz = steerInput * 7.4 + meanderVz;

    this.vx += (targetVx - this.vx) * Math.min(1, 4.2 * dt);
    this.vz += (targetVz - this.vz) * Math.min(1, 6.5 * dt);

    if ((Math.abs(steerInput) > 0.1 || paddleForward !== 0) && this.strokeSfxTimer <= 0) {
      this.audio?.playSwimStroke?.(Boolean(input?.sprint));
      this.strokeSfxTimer = input?.sprint ? 0.32 : 0.48;
    }

    player.x += this.vx * dt;
    player.z += this.vz * dt;

    // Gentle rubbery deflection off mid-river boulders & bridge piers
    const tubeRadius = 0.92;
    for (let i = 0; i < HURON_RIVER_BOULDERS.length; i++) {
      const rb = HURON_RIVER_BOULDERS[i];
      const obsR = Math.max(rb.rx, rb.rz) * 0.85 + tubeRadius;
      const dx = player.x - rb.x;
      const dz = player.z - rb.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < obsR * obsR) {
        const d = Math.sqrt(dSq) || 0.01;
        const nx = dx / d;
        const nz = dz / d;
        player.x = rb.x + nx * (obsR + 0.04);
        player.z = rb.z + nz * (obsR + 0.04);
        this.vx = Math.max(3.5, this.vx * 0.72 + nx * 2.8);
        this.vz = nz * 5.2;
        this.audio?.playWaterSplash?.(0.48);
      }
    }

    for (let i = 0; i < HURON_BRIDGE_PIERS.length; i++) {
      const bp = HURON_BRIDGE_PIERS[i];
      const obsR = bp.r + tubeRadius;
      const dx = player.x - bp.x;
      const dz = player.z - bp.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < obsR * obsR) {
        const d = Math.sqrt(dSq) || 0.01;
        const nx = dx / d;
        const nz = dz / d;
        player.x = bp.x + nx * (obsR + 0.05);
        player.z = bp.z + nz * (obsR + 0.05);
        this.vx = Math.max(3.5, this.vx * 0.75 + nx * 2.4);
        this.vz = nz * 5.0;
        this.audio?.playWaterSplash?.(0.45);
      }
    }

    // Shoreline handling: hop out automatically if steered onto an open accessible beach/bank/dock!
    const offsetZ = player.z - RIVER_Z;
    const absOffZ = Math.abs(offsetZ);
    if (absOffZ >= 27.8) {
      const bankDir = offsetZ < 0 ? -1 : 1;
      const intentionalShoreSteer = (bankDir < 0 && steerInput < -0.1) || (bankDir > 0 && steerInput > 0.1);
      const blocked = this._isBankBlockedByGuardrail(player.x, bankDir);
      if (!blocked && (intentionalShoreSteer || absOffZ >= 29.0)) {
        this.stopTubing(player, { toShore: true });
        return;
      }
      // Steep embankment / guardrail wall -> cushion gently back into current
      player.z = RIVER_Z + bankDir * 27.6;
      this.vz = -bankDir * 2.2;
    }

    // East map edge safety takeout so you never float into the world boundary forever
    if (player.x >= WORLD_BOUNDS.maxX - 18) {
      player.x = WORLD_BOUNDS.maxX - 20;
      player.z = RIVER_Z + 29.8;
      this.stopTubing(player, { toShore: true });
      return;
    }

    // Buoyant waterline height & downstream heading
    const waterY = getHuronRiverWaterLevel(this.clock);
    player.y = waterY + Math.sin(this.clock * 2.7) * 0.035;
    player.heading = Math.atan2(this.vx, this.vz);

    // Scenic river milestones & Argo -> Arb / Hospital Relaxation Bonus!
    if (!this.passedBroadway && player.x >= -108) {
      this.passedBroadway = true;
      this.cb.onToast?.('Floating under Broadway Bridge — steer [A/D] around river boulders!');
    }
    if (!this.passedMedical && player.x >= 125) {
      this.passedMedical = true;
      this.cb.onToast?.('Cruising past Huron Towers & Michigan Medicine — Fuller Bridge & Arb Beach ahead!');
    }
    if (!this.awardedArbBonus && this.startX <= -165 && player.x >= ARB_BEACH_TAKEOUT.triggerX) {
      this.awardedArbBonus = true;
      player.cash += ARB_BEACH_TAKEOUT.bonusCash;
      player.health = player.maxHealth || 100;
      if (player.wantedLevel === 1) {
        player.wantedLevel = 0;
      }
      this.audio?.playCash?.();
      this.cb.onToast?.(
        `Argo -> Arb / Hospital Float Complete! +$${ARB_BEACH_TAKEOUT.bonusCash} Relaxation Bonus & Full Health!`,
        'cash'
      );
      this.cb.onBanner?.(
        'HURON RIVER FLOAT COMPLETE!',
        `ARGO TO THE ARB RELAXATION BONUS • +$${ARB_BEACH_TAKEOUT.bonusCash} & FULL HP`,
        'gold',
        3.4
      );
    }
  }

  getAudioState(player) {
    if (!player) return null;
    const distZ = Math.max(0, Math.abs(player.z - RIVER_Z) - 28.0);
    const proximity = Math.max(0, Math.min(1, 1 - distZ / 58.0));
    const inWater = Boolean(player.isSwimming || player.isWading);
    const isTubing = Boolean(this.active && player.isTubing);
    if (proximity <= 0.01 && !inWater && !isTubing) return null;

    const nearCascades = player.x > -245 && player.x < -140 ? 1.0 : 0.0;
    const nearBridge = (Math.abs(player.x - (-110)) < 24 || Math.abs(player.x - 240) < 24) ? 0.65 : 0.0;
    const rapidsFactor = Math.min(1, Math.max(nearCascades, nearBridge));
    const swimSpeedRatio = isTubing
      ? Math.min(1, Math.hypot(this.vx, this.vz) / 12.0)
      : Math.min(1, (player.currentSwimSpeed || 0) / 10.5);

    return {
      proximity,
      inWater,
      isTubing,
      swimSpeedRatio,
      rapidsFactor,
    };
  }
}
