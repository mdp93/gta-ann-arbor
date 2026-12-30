import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
  createBatchedBoxInstances,
  buildHighRisePodium3D,
  buildHighRiseTowerShaft3D,
  buildHighRiseRooftopCrown3D,
} from './architecture3D.js';
import {
  createTiledPbrMaterial,
  applyPbrTextureSettings,
  buildNormalCanvasFromBumpCanvas,
} from './pbrTextures.js';
import { MCITY_BRICK_ZONE, MCITY_GRAVEL_ZONE } from './worldData.js';

// ============================================================================
// SHARED CACHED PBR MATERIALS FOR NORTH CAMPUS & PLYMOUTH RD EXPANSION
// ============================================================================
const NW_RED_BRICK = getMasonryMaterial('#8c3b2d', '#5c2118', { style: 'brick', repeatX: 3, repeatY: 3 });
const NW_TAN_BRICK = getMasonryMaterial('#bfa382', '#8f7456', { style: 'brick', repeatX: 3, repeatY: 3 });
const NW_CEDAR_SIDING = getMasonryMaterial('#8e5c3a', '#5c3820', { style: 'clapboard', repeatX: 3, repeatY: 3 });
const HOTEL_WARM_SIDING = getMasonryMaterial('#c8b89d', '#96866c', { style: 'clapboard', repeatX: 3, repeatY: 3 });
const UMTRI_MOD_BRICK = getMasonryMaterial('#984d38', '#632c1d', { style: 'brick', repeatX: 4, repeatY: 3 });
const PLAZA_CREAM_STUCCO = getMasonryMaterial('#dfd5c3', '#b8ad99', { style: 'stucco', repeatX: 3, repeatY: 2 });
const PLUM_CHARCOAL_BRICK = getMasonryMaterial('#373d47', '#1e232b', { style: 'brick', repeatX: 4, repeatY: 3 });
const SHINGLE_CHARCOAL = getMasonryMaterial('#333942', '#1f232a', { style: 'shingle', repeatX: 4, repeatY: 3 });
const RED_ROOF_SHINGLE = getMasonryMaterial('#b91c1c', '#7f1d1d', { style: 'shingle', repeatX: 4, repeatY: 3 });
const KROGER_TILTUP = getMasonryMaterial('#dcd6ca', '#b8b0a2', { style: 'concrete', repeatX: 4, repeatY: 2 });
const IE_CREAM_BRICK = getMasonryMaterial('#ece5d5', '#cfc5b1', { style: 'brick', repeatX: 4, repeatY: 3 });

let _sharedExpansionMats = null;
function getSharedExpansionMats() {
  if (_sharedExpansionMats) return _sharedExpansionMats;

  const asphalt = createTiledPbrMaterial('asphalt', {
    width: 48,
    depth: 48,
    tileMeters: 10,
    roughness: 0.84,
    metalness: 0.08,
    normalScale: 0.62,
  });
  const concrete = createTiledPbrMaterial('concrete', {
    width: 24,
    depth: 24,
    tileMeters: 6,
    tintHex: 0xdcdad2,
    roughness: 0.86,
    metalness: 0.03,
    normalScale: 0.52,
  });
  const courtyardGrass = createTiledPbrMaterial('grass', {
    width: 48,
    depth: 48,
    tileMeters: 12,
    tintHex: 0x3b763d,
    variant: 'mowed',
    roughness: 0.95,
    metalness: 0.0,
    normalScale: 0.5,
  });

  const whiteStripe = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const yellowStripe = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const redSafety = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.2 });
  const krogerBlue = new THREE.MeshStandardMaterial({ color: 0x004990, roughness: 0.38, metalness: 0.35 });
  const cvsRed = new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.38, metalness: 0.28 });
  const luckyCrimson = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.52 });
  const noThaiOrange = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48 });
  const evergreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 });
  const paneraOlive = new THREE.MeshStandardMaterial({ color: 0x4d5d3b, roughness: 0.58 });
  const plumCedar = new THREE.MeshStandardMaterial({ color: 0x9a6238, roughness: 0.68, metalness: 0.05 });
  const playBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38, metalness: 0.2 });
  const playMaize = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.2 });
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.94 });
  const coneOrange = new THREE.MeshStandardMaterial({ color: 0xff5a00, roughness: 0.52 });
  const barrelWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });

  // Dynamic evening/twilight emissive materials updated once per frame
  const porchLightMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb74d,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const storefrontGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: 0xffcf78,
    emissiveIntensity: 0.5,
    roughness: 0.22,
  });
  const signalRedMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const signalAmberMat = new THREE.MeshBasicMaterial({ color: 0xffab00 });
  const signalGreenMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
  const sigNsRedMat = new THREE.MeshBasicMaterial({ color: 0x3b0a0a });
  const sigNsAmbMat = new THREE.MeshBasicMaterial({ color: 0x3b2a08 });
  const sigNsGrnMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
  const sigEwRedMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const sigEwAmbMat = new THREE.MeshBasicMaterial({ color: 0x3b2a08 });
  const sigEwGrnMat = new THREE.MeshBasicMaterial({ color: 0x083b22 });
  const rrFlashLeftMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const rrFlashRightMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });

  // Mcity Signature Materials: UM Blue/Maize, Cobblestone Brick, Unpaved Gravel, Chain-Link Fence, Telemetry & Decals
  const umBlueMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.42, metalness: 0.22 });
  const umMaizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.36, metalness: 0.18 });
  const safetyLimeMat = new THREE.MeshStandardMaterial({ color: 0xbef264, roughness: 0.5, metalness: 0.05 });
  const avWhiteBodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.24, metalness: 0.32 });
  const avTireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88, metalness: 0.06 });
  const telemetryCyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
    roughness: 0.25,
  });
  const rooftopBeaconMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const avHeadlightMat = new THREE.MeshBasicMaterial({ color: 0xfffde7 });
  const avTaillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const avHazardMat = new THREE.MeshBasicMaterial({ color: 0x3b2a08 });
  const lidarScanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Brick / Cobblestone Street PBR Material (shared cached 512x512 brick albedo + normal + roughness)
  const mcityCobbleMat = getMasonryMaterial('#8d5643', '#49423c', {
    style: 'brick',
    repeatX: 5,
    repeatY: 3.5,
    roughness: 0.85,
    metalness: 0.04,
  });

  // Procedural Crushed Gravel / Unpaved Strip PBR Material (JSC-safe Canvas 2D albedo + normal)
  const gCanvas = document.createElement('canvas');
  const gBump = document.createElement('canvas');
  gCanvas.width = gBump.width = 256;
  gCanvas.height = gBump.height = 256;
  const gCtx = gCanvas.getContext('2d');
  const gbCtx = gBump.getContext('2d');
  if (gCtx && gbCtx) {
    gCtx.fillStyle = '#9b9182';
    gCtx.fillRect(0, 0, 256, 256);
    gbCtx.fillStyle = '#808080';
    gbCtx.fillRect(0, 0, 256, 256);
    // Subtle compacted tire tracks along the unpaved test strip
    gCtx.fillStyle = 'rgba(72, 65, 56, 0.24)';
    gCtx.fillRect(46, 0, 38, 256);
    gCtx.fillRect(172, 0, 38, 256);
    gbCtx.fillStyle = '#686868';
    gbCtx.fillRect(46, 0, 38, 256);
    gbCtx.fillRect(172, 0, 38, 256);
    const pebblePalette = ['#b8afa0', '#7e766a', '#cdc5b8', '#635c52', '#a89f90', '#8d8374'];
    for (let i = 0; i < 950; i++) {
      const px = (i * 73 + 17) % 256;
      const py = (i * 151 + 43) % 256;
      const pw = 2 + (i % 4);
      const ph = 2 + ((i * 3) % 4);
      gCtx.fillStyle = pebblePalette[i % pebblePalette.length];
      gCtx.fillRect(px, py, pw, ph);
      const bVal = 95 + ((i * 29) % 135);
      gbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      gbCtx.fillRect(px, py, pw, ph);
    }
  }
  const gravelMap = applyPbrTextureSettings(new THREE.CanvasTexture(gCanvas), { repeatX: 2.5, repeatY: 5.5, srgb: true });
  const gravelNorm = applyPbrTextureSettings(new THREE.CanvasTexture(buildNormalCanvasFromBumpCanvas(gBump, 2.2)), {
    repeatX: 2.5,
    repeatY: 5.5,
    srgb: false,
  });
  const mcityGravelMat = new THREE.MeshStandardMaterial({
    map: gravelMap,
    normalMap: gravelNorm,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.96,
    metalness: 0.02,
  });

  // Procedural Chain-Link Perimeter Security Mesh Material (alphaTest = zero sorting glitches)
  const fCanvas = document.createElement('canvas');
  fCanvas.width = 128;
  fCanvas.height = 128;
  const fCtx = fCanvas.getContext('2d');
  if (fCtx) {
    fCtx.clearRect(0, 0, 128, 128);
    fCtx.strokeStyle = 'rgba(182, 194, 208, 0.88)';
    fCtx.lineWidth = 3;
    for (let k = -128; k <= 256; k += 16) {
      fCtx.beginPath();
      fCtx.moveTo(k, 0);
      fCtx.lineTo(k + 128, 128);
      fCtx.stroke();
      fCtx.beginPath();
      fCtx.moveTo(k + 128, 0);
      fCtx.lineTo(k, 128);
      fCtx.stroke();
    }
  }
  const fenceMeshTex = applyPbrTextureSettings(new THREE.CanvasTexture(fCanvas), { repeatX: 16, repeatY: 2, srgb: true });
  const mcityFenceMeshMat = new THREE.MeshStandardMaterial({
    map: fenceMeshTex,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.52,
    metalness: 0.65,
  });

  // Graffiti / Urban Poster Decal Board Materials for Hollywood-Style Fake Facades
  const makeDecalBoardMat = (variant) => {
    const dc = document.createElement('canvas');
    dc.width = 256;
    dc.height = 128;
    const dctx = dc.getContext('2d');
    if (dctx) {
      if (variant === 'graffiti') {
        dctx.fillStyle = '#2a2422';
        dctx.fillRect(0, 0, 256, 128);
        // Spray-painted geometric shapes & Ann Arbor street art flair
        dctx.fillStyle = '#ffcb05';
        dctx.fillRect(10, 16, 108, 44);
        dctx.fillStyle = '#0ea5e9';
        dctx.fillRect(128, 12, 114, 52);
        dctx.fillStyle = '#ec4899';
        dctx.beginPath();
        dctx.arc(62, 92, 26, 0, Math.PI * 2);
        dctx.fill();
        dctx.fillStyle = '#22c55e';
        dctx.fillRect(104, 72, 138, 42);
        dctx.fillStyle = '#00274c';
        dctx.font = 'bold 26px sans-serif';
        dctx.textAlign = 'center';
        dctx.textBaseline = 'middle';
        dctx.fillText('A2 • MCITY', 64, 38);
        dctx.fillStyle = '#ffffff';
        dctx.font = 'bold 20px sans-serif';
        dctx.fillText('CAV TEST ZONE', 185, 38);
        dctx.fillStyle = '#0f172a';
        dctx.font = 'bold 18px sans-serif';
        dctx.fillText('NORTH CAMPUS LIVE', 173, 94);
      } else if (variant === 'posters') {
        dctx.fillStyle = '#d6d3d1';
        dctx.fillRect(0, 0, 256, 128);
        const posters = [
          { x: 10, y: 10, w: 68, h: 106, bg: '#00274c', fg: '#ffcb05', l1: 'GO BLUE', l2: 'A2 ARTS' },
          { x: 92, y: 14, w: 70, h: 100, bg: '#dc2626', fg: '#ffffff', l1: 'FRESH', l2: 'COFFEE' },
          { x: 174, y: 10, w: 72, h: 106, bg: '#0f766e', fg: '#fef08a', l1: 'AUTONOMY', l2: 'EXPO' },
        ];
        for (const p of posters) {
          dctx.fillStyle = p.bg;
          dctx.fillRect(p.x, p.y, p.w, p.h);
          dctx.strokeStyle = '#ffffff';
          dctx.lineWidth = 2;
          dctx.strokeRect(p.x + 3, p.y + 3, p.w - 6, p.h - 6);
          dctx.fillStyle = p.fg;
          dctx.font = 'bold 13px sans-serif';
          dctx.textAlign = 'center';
          dctx.textBaseline = 'middle';
          dctx.fillText(p.l1, p.x + p.w * 0.5, p.y + 38);
          dctx.fillText(p.l2, p.x + p.w * 0.5, p.y + 68);
        }
      } else {
        // High-contrast Black & White LiDAR / Optical Camera Calibration Fiducial Checkerboard
        dctx.fillStyle = '#ffffff';
        dctx.fillRect(0, 0, 256, 128);
        const sq = 32;
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 8; c++) {
            if ((r + c) % 2 === 0) {
              dctx.fillStyle = '#0f172a';
              dctx.fillRect(c * sq, r * sq, sq, sq);
            }
          }
        }
        dctx.strokeStyle = '#ffcb05';
        dctx.lineWidth = 6;
        dctx.strokeRect(3, 3, 250, 122);
      }
    }
    const tex = applyPbrTextureSettings(new THREE.CanvasTexture(dc), { repeatX: 1, repeatY: 1, srgb: true, wrap: false });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.04 });
  };

  const decalGraffitiMat = makeDecalBoardMat('graffiti');
  const decalPosterMat = makeDecalBoardMat('posters');
  const decalLidarTargetMat = makeDecalBoardMat('lidar_target');

  // Yellow & Black Highway Curve Chevron Warning Sign Material
  const chCanvas = document.createElement('canvas');
  chCanvas.width = 64;
  chCanvas.height = 96;
  const chCtx = chCanvas.getContext('2d');
  if (chCtx) {
    chCtx.fillStyle = '#facc15';
    chCtx.fillRect(0, 0, 64, 96);
    chCtx.strokeStyle = '#111827';
    chCtx.lineWidth = 10;
    chCtx.beginPath();
    chCtx.moveTo(18, 16);
    chCtx.lineTo(48, 48);
    chCtx.lineTo(18, 80);
    chCtx.stroke();
    chCtx.lineWidth = 4;
    chCtx.strokeRect(3, 3, 58, 90);
  }
  const chevronSignMat = new THREE.MeshStandardMaterial({
    map: applyPbrTextureSettings(new THREE.CanvasTexture(chCanvas), { repeatX: 1, repeatY: 1, srgb: true, wrap: false }),
    roughness: 0.45,
    metalness: 0.1,
  });

  _sharedExpansionMats = {
    asphalt,
    concrete,
    courtyardGrass,
    whiteStripe,
    yellowStripe,
    redSafety,
    krogerBlue,
    cvsRed,
    luckyCrimson,
    noThaiOrange,
    evergreenMat,
    paneraOlive,
    plumCedar,
    playBlue,
    playMaize,
    ballastMat,
    coneOrange,
    barrelWhite,
    porchLightMat,
    storefrontGlowMat,
    signalRedMat,
    signalAmberMat,
    signalGreenMat,
    sigNsRedMat,
    sigNsAmbMat,
    sigNsGrnMat,
    sigEwRedMat,
    sigEwAmbMat,
    sigEwGrnMat,
    rrFlashLeftMat,
    rrFlashRightMat,
    umBlueMat,
    umMaizeMat,
    safetyLimeMat,
    avWhiteBodyMat,
    avTireMat,
    telemetryCyanMat,
    rooftopBeaconMat,
    avHeadlightMat,
    avTaillightMat,
    avHazardMat,
    lidarScanMat,
    mcityCobbleMat,
    mcityGravelMat,
    mcityFenceMeshMat,
    decalGraffitiMat,
    decalPosterMat,
    decalLidarTargetMat,
    chevronSignMat,
  };
  return _sharedExpansionMats;
}

// Helper for glowing evening storefront & landmark signboards (castShadow disabled)
function addGlowingSignRig(parent, makeSign, text, {
  x = 0,
  y = 5.2,
  z = 0,
  rotY = 0,
  w = 14,
  h = 2.1,
  bg = '#00274c',
  fg = '#ffcb05',
  border = null,
  subText = '',
  fontSize = 42,
} = {}) {
  if (!makeSign) return null;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;

  const back = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.34, h + 0.34, 0.28),
    ARCH_MATS.graniteDark
  );
  back.castShadow = false;
  const tex = makeSign(text, {
    bg,
    fg,
    border: border !== null ? border : fg,
    fontSize,
    subText,
  });
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  front.position.z = 0.16;
  front.castShadow = false;
  rig.add(back, front);
  parent.add(rig);
  return rig;
}

const _OX = new THREE.Vector3(1, 0, 0);
const _OY = new THREE.Vector3(0, 1, 0);
const _OZ = new THREE.Vector3(0, 0, 1);
const _UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

// Helper for batched oriented box instances (supports single-axis X, Y, or Z rotations for steel truss bracing)
function createOrientedBoxInstances(boxes, material, { castShadow = false, receiveShadow = false } = {}) {
  if (!boxes || boxes.length === 0) return null;
  const inst = new THREE.InstancedMesh(_UNIT_BOX_GEO, material, boxes.length);
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    pos.set(b.x, b.y, b.z);
    if (b.rx) {
      quat.setFromAxisAngle(_OX, b.rx);
    } else if (b.rz) {
      quat.setFromAxisAngle(_OZ, b.rz);
    } else {
      quat.setFromAxisAngle(_OY, b.ry || 0);
    }
    scl.set(b.w, b.h, b.d);
    mat4.compose(pos, quat, scl);
    inst.setMatrixAt(i, mat4);
  }
  if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
  if (typeof inst.computeBoundingSphere === 'function') {
    inst.computeBoundingSphere();
  } else {
    inst.frustumCulled = false;
  }
  return inst;
}

// Helper to build an articulated robotic pedestrian test mannequin on a low wheeled/rail sled
function createRoboticMannequinMesh(mats, { vestColor = 'lime' } = {}) {
  const g = new THREE.Group();
  // Low flat robotic AEB test sled base
  const sled = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.72), ARCH_MATS.charcoalMetal);
  sled.position.y = 0.04;
  sled.castShadow = false;
  g.add(sled);

  const vestMat = vestColor === 'orange' ? mats.coneOrange : mats.safetyLimeMat;
  const limbMat = ARCH_MATS.precastWhite;
  const jointMat = ARCH_MATS.darkIron;

  // Articulated legs
  for (const lx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.78, 6), limbMat);
    leg.position.set(lx, 0.47, 0);
    leg.castShadow = false;
    g.add(leg);
  }
  // High-visibility safety-vest torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.56, 0.22), vestMat);
  torso.position.y = 1.14;
  torso.castShadow = false;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.09, 0.24), mats.barrelWhite);
  stripe.position.y = 1.12;
  stripe.castShadow = false;
  g.add(torso, stripe);

  // Articulated arms
  for (const ax of [-0.25, 0.25]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.045, 0.56, 6), limbMat);
    arm.position.set(ax, 1.12, 0);
    arm.rotation.z = ax < 0 ? 0.14 : -0.14;
    arm.castShadow = false;
    g.add(arm);
  }
  // Neck joint + crash-test dummy head with black/yellow target band
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), jointMat);
  neck.position.y = 1.46;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 8), limbMat);
  head.position.y = 1.62;
  head.castShadow = false;
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.16), jointMat);
  visor.position.set(0, 1.64, 0.06);
  g.add(neck, head, visor);

  return g;
}

// Helper to build a sleek white autonomous test vehicle (SUV or Shuttle Pod) with spinning roof LiDAR puck
function createAutonomousTestVehicleMesh(mats, variant = 'suv') {
  const root = new THREE.Group();
  const isShuttle = variant === 'shuttle';
  const bodyLen = isShuttle ? 4.4 : 4.65;
  const bodyW = isShuttle ? 2.02 : 1.94;
  const wheelY = 0.36;

  // Lower chassis & body shell (crisp white autonomous test livery)
  const lower = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW, isShuttle ? 0.92 : 0.72, bodyLen),
    mats.avWhiteBodyMat
  );
  lower.position.y = isShuttle ? 0.74 : 0.68;
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  // UM Blue & Maize lower livery side stripes
  const blueBand = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW + 0.04, 0.18, bodyLen - 0.18),
    mats.umBlueMat
  );
  blueBand.position.y = isShuttle ? 0.56 : 0.54;
  const maizePin = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW + 0.05, 0.07, bodyLen - 0.24),
    mats.umMaizeMat
  );
  maizePin.position.y = isShuttle ? 0.69 : 0.66;
  root.add(blueBand, maizePin);

  // Upper cabin & tinted wraparound glass
  const cabLen = isShuttle ? 3.85 : 2.55;
  const cabH = isShuttle ? 1.05 : 0.64;
  const cabZ = isShuttle ? 0 : -0.22;
  const cabY = isShuttle ? 1.66 : 1.32;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW - 0.14, cabH, cabLen),
    ARCH_MATS.darkGlass
  );
  cabin.position.set(0, cabY, cabZ);
  cabin.castShadow = false;
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW - 0.1, 0.12, cabLen + 0.08),
    mats.avWhiteBodyMat
  );
  roof.position.set(0, cabY + cabH * 0.5 + 0.04, cabZ);
  roof.castShadow = false;
  root.add(cabin, roof);

  // Front & rear bumpers, headlights & taillights
  for (const side of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.08), mats.avHeadlightMat);
    hl.position.set(side, isShuttle ? 0.8 : 0.76, bodyLen * 0.5 + 0.02);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.08), mats.avTaillightMat);
    tl.position.set(side, isShuttle ? 0.8 : 0.76, -bodyLen * 0.5 - 0.02);
    root.add(hl, tl);
  }

  // Roof sensor rack + Spinning Velodyne-style LiDAR puck + subtle cyan laser-scan ring
  const roofTopY = cabY + cabH * 0.5 + 0.12;
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.92), ARCH_MATS.charcoalMetal);
  rack.position.set(0, roofTopY + 0.04, cabZ + 0.12);
  root.add(rack);

  const lidarGroup = new THREE.Group();
  lidarGroup.position.set(0, roofTopY + 0.24, cabZ + 0.12);
  const puckBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.14, 12), ARCH_MATS.steelMullion);
  const puckHead = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 12), ARCH_MATS.darkIron);
  puckHead.position.y = 0.13;
  const puckLens = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.07, 0.08), mats.telemetryCyanMat);
  puckLens.position.y = 0.13;
  const scanRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 20), mats.lidarScanMat);
  scanRing.rotation.x = -Math.PI / 2;
  scanRing.position.y = 0.04;
  lidarGroup.add(puckBase, puckHead, puckLens, scanRing);
  root.add(lidarGroup);

  // Amber yield hazard beacon on roof rack
  const hazardLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.1, 8), mats.avHazardMat);
  hazardLamp.position.set(0.38, roofTopY + 0.14, cabZ - 0.18);
  root.add(hazardLamp);

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  const wz = bodyLen * 0.33;
  for (const [wx, zPos] of [[-bodyW * 0.48, wz], [bodyW * 0.48, wz], [-bodyW * 0.48, -wz], [bodyW * 0.48, -wz]]) {
    const wMesh = new THREE.Mesh(wheelGeo, mats.avTireMat);
    wMesh.position.set(wx, wheelY, zPos);
    wMesh.castShadow = false;
    root.add(wMesh);
    wheels.push(wMesh);
  }

  return { group: root, lidarGroup, wheels, hazardLamp };
}

// ============================================================================
// 1. MCITY (2905 BAXTER RD — EAST OF HURON PKWY, FRAMED BY BAXTER & GREEN RD)
// ============================================================================
// Landmark-grade, 100% drivable autonomous vehicle test facility (X: 431..551, Z: -700..-599):
// - Chain-link security perimeter fence with 3 open 16m UM Maize & Blue entrance portals
// - Glass-walled Observation & Control Building with cantilevered deck & rooftop sensor mast
// - Main 4-way signalized urban intersection, mini roundabout with raised apron, brick/cobblestone
//   urban street, unpaved gravel test strip, simulated flashing railroad crossing & east highway merge
// - 6 Hollywood-lot style fake building facades with exposed dark steel rear truss scaffolding
// - Roadside sensor masts, LiDAR checkerboard target, knockable cones & water barricades,
//   robotic pedestrian test mannequins, and 2 looping white autonomous test vehicles!
function buildMcityFacility3D({
  worldGroup,
  colliders,
  mapBuildings,
  props,
  animated,
  makeSign,
  registerCircleCollider,
}) {
  const mats = getSharedExpansionMats();
  const mcity = new THREE.Group();
  worldGroup.add(mcity);

  const CX = 491.0;
  const CZ = -649.5;
  const MAIN_NS_X = 460.0; // Main 4-way signalized urban intersection at (460.0, -649.5)
  const RR_X = 521.0;      // Flush mock railroad crossing at (521.0, -649.5)

  // --- (A) Non-Overlapping Drivable Road Surfaces: Asphalt, Brick/Cobblestone & Unpaved Gravel ---
  // All surfaces share y_top = 0.065..0.068 with zero coplanar stacking against each other!
  const asphaltRects = [
    // 3 Wide Open 16m Gateway Aprons connecting to Huron Pkwy (415), Baxter Rd (-585) & Green Rd (565)
    { x: 427.5, z: CZ,     w: 9.0,   d: 14.0 }, // West Gate apron to Huron Pkwy
    { x: CX,    z: -595.5, w: 14.0,  d: 9.0 },  // South Main Gate apron to Baxter Rd
    { x: 554.5, z: CZ,     w: 9.0,   d: 14.0 }, // East Gate apron to Green Rd
    // 4-Lane Mini Highway Perimeter Loop (11m wide)
    { x: CX,    z: -692.5, w: 116.0, d: 11.0 }, // North Highway Straight (x = 433..549, z = -698..-687)
    { x: CX,    z: -606.5, w: 116.0, d: 11.0 }, // South Highway Straight (x = 433..549, z = -612..-601)
    { x: 438.5, z: CZ,     w: 11.0,  d: 75.0 }, // West Loop Straight (x = 433..444, z = -687..-612)
    { x: 543.5, z: CZ,     w: 11.0,  d: 75.0 }, // East Highway Straight (x = 538..549, z = -687..-612)
    // East Highway Merge / Acceleration Taper Lane (x = 534.5..538.0, z = -644..-614)
    { x: 536.25, z: -629.0, w: 3.5,  d: 30.0 },
    // Main E-W Urban Avenue (10m wide, z = -654.5..-644.5) split cleanly around Brick Strip & Roundabout
    { x: 454.5, z: CZ,     w: 21.0,  d: 10.0 }, // West approach + Main 4-way Intersection core (x = 444..465)
    { x: 520.8, z: CZ,     w: 34.4,  d: 10.0 }, // East approach across Mock Railroad (x = 503.6..538.0)
    // Main N-S Urban Street (10m wide, x = 455..465) split cleanly around Intersection & Gravel Strip
    { x: MAIN_NS_X, z: -670.75, w: 10.0, d: 32.5 }, // North urban leg (z = -687..-654.5)
    { x: MAIN_NS_X, z: -640.5,  w: 10.0, d: 8.0 },  // South intersection apron (z = -644.5..-636.5)
    // Roundabout N-S Avenue Stems (10m wide, x = 486..496)
    { x: CX,    z: -674.55, w: 10.0, d: 24.9 }, // North stem (z = -687..-662.1)
    { x: CX,    z: -624.45, w: 10.0, d: 24.9 }, // South stem (z = -636.9..-612)
  ];

  const asphaltBoxes = asphaltRects.map((r) => ({
    x: r.x, y: 0.0325, z: r.z, w: r.w, h: 0.065, d: r.d,
  }));
  const asphaltInst = createBatchedBoxInstances(asphaltBoxes, mats.asphalt, {
    castShadow: false,
    receiveShadow: true,
  });
  if (asphaltInst) mcity.add(asphaltInst);

  // Clean highway shoulder rumble-strip curbs along NE & SE outer highway bends (zero coplanar overlap!)
  const bendCurbs = [
    { x: 549.25, y: 0.055, z: -692.5, w: 0.5, h: 0.11, d: 11.0 },
    { x: 549.25, y: 0.055, z: -606.5, w: 0.5, h: 0.11, d: 11.0 },
    { x: 543.5,  y: 0.055, z: -698.25, w: 11.0, h: 0.11, d: 0.5 },
    { x: 543.5,  y: 0.055, z: -600.75, w: 11.0, h: 0.11, d: 0.5 },
  ];
  const bendCurbInst = createBatchedBoxInstances(bendCurbs, ARCH_MATS.limestoneLight, { castShadow: false, receiveShadow: true });
  if (bendCurbInst) mcity.add(bendCurbInst);

  // Signature Brick / Cobblestone Urban Street Section (aligned to MCITY_BRICK_ZONE: x = 465..478.4, z = -654.5..-644.5)
  const brickW = MCITY_BRICK_ZONE.maxX - MCITY_BRICK_ZONE.minX;
  const brickD = MCITY_BRICK_ZONE.maxZ - MCITY_BRICK_ZONE.minZ;
  const brickMidX = (MCITY_BRICK_ZONE.minX + MCITY_BRICK_ZONE.maxX) * 0.5;
  const brickMidZ = (MCITY_BRICK_ZONE.minZ + MCITY_BRICK_ZONE.maxZ) * 0.5;
  const brickStreet = new THREE.Mesh(
    new THREE.BoxGeometry(brickW, 0.068, brickD),
    mats.mcityCobbleMat
  );
  brickStreet.position.set(brickMidX, 0.034, brickMidZ);
  brickStreet.receiveShadow = true;
  mcity.add(brickStreet);

  // Granite cobblestone curbing along the Brick Street edges (low, flush, non-blocking)
  for (const czEdge of [MCITY_BRICK_ZONE.minZ - 0.16, MCITY_BRICK_ZONE.maxZ + 0.16]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(brickW, 0.12, 0.32), ARCH_MATS.limestoneLight);
    curb.position.set(brickMidX, 0.06, czEdge);
    curb.castShadow = false;
    mcity.add(curb);
  }

  // Signature Gravel / Unpaved Test Strip (aligned to MCITY_GRAVEL_ZONE: x = 455..465, z = -636.5..-612)
  const gravW = MCITY_GRAVEL_ZONE.maxX - MCITY_GRAVEL_ZONE.minX;
  const gravD = MCITY_GRAVEL_ZONE.maxZ - MCITY_GRAVEL_ZONE.minZ;
  const gravMidX = (MCITY_GRAVEL_ZONE.minX + MCITY_GRAVEL_ZONE.maxX) * 0.5;
  const gravMidZ = (MCITY_GRAVEL_ZONE.minZ + MCITY_GRAVEL_ZONE.maxZ) * 0.5;
  const gravelStrip = new THREE.Mesh(
    new THREE.BoxGeometry(gravW, 0.067, gravD),
    mats.mcityGravelMat
  );
  gravelStrip.position.set(gravMidX, 0.0335, gravMidZ);
  gravelStrip.receiveShadow = true;
  mcity.add(gravelStrip);

  // Gravel shoulder edging & yellow roadside test surface placard
  for (const gxEdge of [MCITY_GRAVEL_ZONE.minX - 0.35, MCITY_GRAVEL_ZONE.maxX + 0.35]) {
    const berm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.09, gravD), mats.ballastMat);
    berm.position.set(gxEdge, 0.045, gravMidZ);
    berm.receiveShadow = true;
    mcity.add(berm);
  }
  const gravelSignPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.3, 6), ARCH_MATS.steelMullion);
  gravelSignPole.position.set(453.8, 1.15, -635.2);
  mcity.add(gravelSignPole);
  addGlowingSignRig(mcity, makeSign, 'UNPAVED GRAVEL', {
    x: 453.8, y: 2.35, z: -635.2, rotY: Math.PI / 2, w: 2.3, h: 0.72,
    bg: '#facc15', fg: '#111827', border: '#111827', subText: 'TEST STRIP', fontSize: 28,
  });

  // Mini Roundabout at (491, -649.5) — outer asphalt circle (R = 13.5m) with polygonOffset so tangent joints have zero seam gaps or flicker
  const roundaboutAsphaltMat = mats.asphalt.clone();
  roundaboutAsphaltMat.polygonOffset = true;
  roundaboutAsphaltMat.polygonOffsetFactor = -1;
  roundaboutAsphaltMat.polygonOffsetUnits = -1;
  const roundaboutPad = new THREE.Mesh(
    new THREE.CylinderGeometry(13.5, 13.7, 0.065, 36),
    roundaboutAsphaltMat
  );
  roundaboutPad.position.set(CX, 0.0325, CZ);
  roundaboutPad.receiveShadow = true;
  mcity.add(roundaboutPad);

  const brickApron = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 5.4, 0.052, 28),
    mats.mcityCobbleMat
  );
  brickApron.position.set(CX, 0.092, CZ); // y_top = 0.118 (+0.052m above asphalt)
  brickApron.receiveShadow = true;
  const centerCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(3.15, 3.35, 0.16, 24),
    ARCH_MATS.limestoneLight
  );
  centerCurb.position.set(CX, 0.19, CZ); // y_top = 0.27
  const centerTurf = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.75, 0.06, 20),
    mats.courtyardGrass
  );
  centerTurf.position.set(CX, 0.295, CZ);
  const v2xMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.22, 6.4, 10),
    ARCH_MATS.steelMullion
  );
  v2xMast.position.set(CX, 3.45, CZ);
  const v2xCrossbar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.12), ARCH_MATS.darkIron);
  v2xCrossbar.position.set(CX, 5.65, CZ);
  const v2xDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12),
    mats.umMaizeMat
  );
  v2xDome.position.set(CX, 6.72, CZ);
  const v2xLed = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.telemetryCyanMat);
  v2xLed.position.set(CX, 7.0, CZ);
  mcity.add(brickApron, centerCurb, centerTurf, v2xMast, v2xCrossbar, v2xDome, v2xLed);

  if (registerCircleCollider) {
    registerCircleCollider(CX, CZ, 0.48, 'Mcity V2X Sensor Mast', {
      height: 7.2,
      kind: 'pillar',
      skipSafety: true,
    });
  }

  // --- (B) Batched Lane Markings, ADAS Calibration Lines, Crosswalks, Yield Sharks-Teeth & Gore Chevrons ---
  const yellowBoxes = [];
  const whiteBoxes = [];

  // 4-Lane Highway Perimeter Loop Stripes (y_top = 0.108, +0.043m above 0.065 asphalt -> zero z-fighting)
  for (const hz of [-692.5, -606.5]) {
    yellowBoxes.push(
      { x: CX, y: 0.088, z: hz - 0.22, w: 102, h: 0.04, d: 0.14 },
      { x: CX, y: 0.088, z: hz + 0.22, w: 102, h: 0.04, d: 0.14 }
    );
    for (let lx = 445; lx <= 537; lx += 7.2) {
      whiteBoxes.push(
        { x: lx, y: 0.088, z: hz - 2.75, w: 3.3, h: 0.04, d: 0.14 },
        { x: lx, y: 0.088, z: hz + 2.75, w: 3.3, h: 0.04, d: 0.14 }
      );
    }
    // Fog shoulder lines
    whiteBoxes.push(
      { x: CX, y: 0.088, z: hz - 5.15, w: 106, h: 0.04, d: 0.14 },
      { x: CX, y: 0.088, z: hz + 5.15, w: 106, h: 0.04, d: 0.14 }
    );
  }
  // ADAS Lane-Keeping Optical Calibration Tick Marks along North Highway Straight
  for (let tx = 468; tx <= 516; tx += 4.0) {
    whiteBoxes.push({ x: tx, y: 0.089, z: -696.9, w: 0.25, h: 0.04, d: 0.95 });
  }

  for (const hx of [438.5, 543.5]) {
    yellowBoxes.push(
      { x: hx - 0.22, y: 0.088, z: CZ, w: 0.14, h: 0.04, d: 70 },
      { x: hx + 0.22, y: 0.088, z: CZ, w: 0.14, h: 0.04, d: 70 }
    );
    for (let lz = -681; lz <= -618; lz += 7.2) {
      whiteBoxes.push(
        { x: hx - 2.75, y: 0.088, z: lz, w: 0.14, h: 0.04, d: 3.2 },
        { x: hx + 2.75, y: 0.088, z: lz, w: 0.14, h: 0.04, d: 3.2 }
      );
    }
  }

  // East Highway Merge Lane Gore-Area Hatching & Lane Taper Divider (x = 534.5..538, z = -643..-615)
  for (let mz = -641; mz <= -617; mz += 3.0) {
    whiteBoxes.push({ x: 536.2, y: 0.089, z: mz, w: 2.3, h: 0.04, d: 0.34, ry: 0.45 });
  }
  whiteBoxes.push(
    { x: 538.0, y: 0.089, z: -629.0, w: 0.18, h: 0.04, d: 28.0 },
    // Merge directional arrow stem + chevrons pointing into East Highway
    { x: 536.3, y: 0.089, z: -639.0, w: 0.32, h: 0.04, d: 2.8, ry: -0.25 }
  );

  // Internal E-W & N-S urban street yellow centerlines (avoiding Brick & Gravel strips & Roundabout center)
  yellowBoxes.push(
    { x: 448.5,     y: 0.088, z: CZ,      w: 7.5,  h: 0.04, d: 0.16 },
    { x: 511.2,     y: 0.088, z: CZ,      w: 11.5, h: 0.04, d: 0.16 },
    { x: 531.0,     y: 0.088, z: CZ,      w: 11.0, h: 0.04, d: 0.16 },
    { x: MAIN_NS_X, y: 0.088, z: -673.0,  w: 0.16, h: 0.04, d: 24.0 },
    { x: CX,        y: 0.088, z: -675.0,  w: 0.16, h: 0.04, d: 18.0 },
    { x: CX,        y: 0.088, z: -624.0,  w: 0.16, h: 0.04, d: 18.0 }
  );

  // Main 4-Way Urban Intersection (460.0, -649.5): 4 Zebra Crosswalks + 4 Stop Bars!
  for (const czCw of [-656.1, -642.9]) {
    for (let dx = -3.8; dx <= 3.81; dx += 1.25) {
      whiteBoxes.push({ x: MAIN_NS_X + dx, y: 0.089, z: czCw, w: 0.55, h: 0.04, d: 2.2 });
    }
  }
  for (const cxCw of [453.4, 466.6]) {
    for (let dz = -3.8; dz <= 3.81; dz += 1.25) {
      whiteBoxes.push({ x: cxCw, y: 0.089, z: CZ + dz, w: 2.2, h: 0.04, d: 0.55 });
    }
  }
  // 4-Way Intersection Thick White Stop Bars
  whiteBoxes.push(
    { x: MAIN_NS_X - 2.3, y: 0.089, z: -658.2, w: 4.4, h: 0.04, d: 0.52 },
    { x: MAIN_NS_X + 2.3, y: 0.089, z: -640.8, w: 4.4, h: 0.04, d: 0.52 },
    { x: 451.2,           y: 0.089, z: CZ + 2.3, w: 0.52, h: 0.04, d: 4.4 },
    { x: 468.8,           y: 0.089, z: CZ - 2.3, w: 0.52, h: 0.04, d: 4.4 }
  );

  // T-Intersection & Roundabout Entry Zebra Crosswalks
  for (const [cx, cz] of [[CX, -686.0], [CX, -613.0], [MAIN_NS_X, -686.0]]) {
    for (let dx = -3.8; dx <= 3.81; dx += 1.25) {
      whiteBoxes.push({ x: cx + dx, y: 0.089, z: cz, w: 0.55, h: 0.04, d: 2.1 });
    }
  }
  for (const [cx, cz] of [[445.2, CZ], [536.8, CZ]]) {
    for (let dz = -3.8; dz <= 3.81; dz += 1.25) {
      whiteBoxes.push({ x: cx, y: 0.089, z: cz + dz, w: 2.1, h: 0.04, d: 0.55 });
    }
  }

  // Roundabout Yield "Shark's Teeth" & Circular Dashed Ring Divider (R = 8.9m around 491, -649.5)
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    whiteBoxes.push({
      x: CX + Math.cos(a) * 8.9,
      y: 0.089,
      z: CZ + Math.sin(a) * 8.9,
      w: 1.55,
      h: 0.04,
      d: 0.16,
      ry: -a + Math.PI / 2,
    });
  }
  for (const dx of [-3.2, -1.8, -0.4]) {
    whiteBoxes.push(
      { x: CX + dx, y: 0.089, z: -662.3, w: 0.65, h: 0.04, d: 0.9 },
      { x: CX - dx, y: 0.089, z: -636.7, w: 0.65, h: 0.04, d: 0.9 }
    );
  }
  for (const dz of [-3.2, -1.8, -0.4]) {
    whiteBoxes.push(
      { x: 478.2, y: 0.089, z: CZ - dz, w: 0.9, h: 0.04, d: 0.65 },
      { x: 503.8, y: 0.089, z: CZ + dz, w: 0.9, h: 0.04, d: 0.65 }
    );
  }

  // Railroad Crossing Stop Bars & Advance "X" Stencils flanking X = 521
  whiteBoxes.push(
    { x: 517.2, y: 0.089, z: CZ, w: 0.55, h: 0.04, d: 9.2 },
    { x: 524.8, y: 0.089, z: CZ, w: 0.55, h: 0.04, d: 9.2 }
  );
  for (const rxMark of [513.6, 528.4]) {
    whiteBoxes.push(
      { x: rxMark, y: 0.089, z: CZ, w: 2.6, h: 0.04, d: 0.34, ry: 0.68 },
      { x: rxMark, y: 0.089, z: CZ, w: 2.6, h: 0.04, d: 0.34, ry: -0.68 }
    );
  }

  const yellowInst = createOrientedBoxInstances(yellowBoxes, mats.yellowStripe, { castShadow: false, receiveShadow: false });
  const whiteInst = createOrientedBoxInstances(whiteBoxes, mats.whiteStripe, { castShadow: false, receiveShadow: false });
  if (yellowInst) mcity.add(yellowInst);
  if (whiteInst) mcity.add(whiteInst);

  // --- (C) Live Phase-Synced Overhead Traffic Signal Mast Arms (Main 4-Way Urban Intersection + T-Nodes) ---
  const signalSpecs = [
    // Main 4-Way Signalized Urban Intersection at (460.0, -649.5) — 4 Corner Mast Arms!
    { x: MAIN_NS_X - 5.6, z: CZ - 5.6, rotY: 0,            phase: 'ns' },
    { x: MAIN_NS_X + 5.6, z: CZ + 5.6, rotY: Math.PI,      phase: 'ns' },
    { x: MAIN_NS_X - 5.6, z: CZ + 5.6, rotY: Math.PI / 2,  phase: 'ew' },
    { x: MAIN_NS_X + 5.6, z: CZ - 5.6, rotY: -Math.PI / 2, phase: 'ew' },
    // North & South Roundabout Highway T-Intersection Overhead Mast Arms
    { x: CX - 5.8,        z: -685.6,   rotY: 0,            phase: 'ew' },
    { x: CX + 5.8,        z: -613.4,   rotY: Math.PI,      phase: 'ew' },
  ];
  const sigPoleGeo = new THREE.CylinderGeometry(0.11, 0.15, 5.7, 8);
  const sigArmGeo = new THREE.BoxGeometry(5.0, 0.14, 0.14);
  const sigHeadGeo = new THREE.BoxGeometry(0.42, 1.14, 0.28);
  const sigLensGeo = new THREE.SphereGeometry(0.11, 8, 6);

  for (const sg of signalSpecs) {
    const rig = new THREE.Group();
    rig.position.set(sg.x, 0.06, sg.z);
    rig.rotation.y = sg.rotY;

    const pole = new THREE.Mesh(sigPoleGeo, ARCH_MATS.darkIron);
    pole.position.y = 2.85;
    pole.castShadow = false;
    const arm = new THREE.Mesh(sigArmGeo, ARCH_MATS.darkIron);
    arm.position.set(2.4, 5.45, 0);
    arm.castShadow = false;
    rig.add(pole, arm);

    const rMat = sg.phase === 'ns' ? mats.sigNsRedMat : mats.sigEwRedMat;
    const aMat = sg.phase === 'ns' ? mats.sigNsAmbMat : mats.sigEwAmbMat;
    const gMat = sg.phase === 'ns' ? mats.sigNsGrnMat : mats.sigEwGrnMat;

    for (const hx of [2.1, 4.1]) {
      const head = new THREE.Mesh(sigHeadGeo, ARCH_MATS.graniteDark);
      head.position.set(hx, 5.05, 0);
      head.castShadow = false;
      rig.add(head);

      const lRed = new THREE.Mesh(sigLensGeo, rMat);
      lRed.position.set(hx, 5.38, 0.13);
      const lAmb = new THREE.Mesh(sigLensGeo, aMat);
      lAmb.position.set(hx, 5.05, 0.13);
      const lGrn = new THREE.Mesh(sigLensGeo, gMat);
      lGrn.position.set(hx, 4.72, 0.13);
      rig.add(lRed, lAmb, lGrn);
    }
    mcity.add(rig);

    if (registerCircleCollider) {
      registerCircleCollider(sg.x, sg.z, 0.22, 'Mcity Traffic Signal Pole', {
        height: 5.8,
        kind: 'pole',
        skipSafety: true,
      });
    }
  }

  // --- (D) East Highway Overhead Directional Gantry Signage & Curve Warning Chevrons ---
  const gantry = new THREE.Group();
  gantry.position.set(543.5, 0, -666.0);
  for (const gx of [-6.0, 6.0]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.0, 8), ARCH_MATS.steelMullion);
    leg.position.set(gx, 3.0, 0);
    leg.castShadow = false;
    gantry.add(leg);
  }
  const trussTop = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 0.42), ARCH_MATS.steelMullion);
  trussTop.position.y = 5.95;
  const trussBot = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.22, 0.42), ARCH_MATS.steelMullion);
  trussBot.position.y = 5.25;
  gantry.add(trussTop, trussBot);
  // Dual-sided green DOT directional highway gantry panels
  addGlowingSignRig(gantry, makeSign, 'MCITY CAV HWY  ↑  MERGE / LANE KEEP', {
    x: 0, y: 5.65, z: 0.26, rotY: 0, w: 10.2, h: 1.5,
    bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', subText: 'EXIT 1B ↗ ROUNDABOUT • URBAN CORE', fontSize: 32,
  });
  addGlowingSignRig(gantry, makeSign, 'NORTH LOOP ↖  •  HWY TEST STRAIGHT ↑', {
    x: 0, y: 5.65, z: -0.26, rotY: Math.PI, w: 10.2, h: 1.5,
    bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', subText: 'M-CITY ADAS MERGE CORRIDOR', fontSize: 32,
  });
  mcity.add(gantry);

  // Yellow & Black Curve Warning Chevrons along outside of NE & SE Highway Bends
  const chevGeo = new THREE.BoxGeometry(0.08, 1.05, 0.72);
  const chevPostGeo = new THREE.CylinderGeometry(0.045, 0.055, 2.0, 6);
  const chevronSpots = [
    { x: 549.7, z: -694.5, ry: -Math.PI * 0.25 },
    { x: 549.7, z: -689.5, ry: -Math.PI * 0.12 },
    { x: 549.7, z: -609.5, ry: Math.PI * 0.12 },
    { x: 549.7, z: -604.5, ry: Math.PI * 0.25 },
  ];
  for (const ch of chevronSpots) {
    const cg = new THREE.Group();
    cg.position.set(ch.x, 0, ch.z);
    cg.rotation.y = ch.ry;
    const p = new THREE.Mesh(chevPostGeo, ARCH_MATS.darkIron);
    p.position.y = 1.0;
    const b = new THREE.Mesh(chevGeo, mats.chevronSignMat);
    b.position.y = 1.68;
    cg.add(p, b);
    mcity.add(cg);
  }

  // --- (E) Flush Drivable Simulated Railroad Crossing at (x = 521, z = -683..-616) ---
  for (const [z0, z1] of [[-683.0, -654.8], [-644.2, -616.0]]) {
    const len = z1 - z0;
    const midZ = (z0 + z1) * 0.5;
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, len), mats.ballastMat);
    ballast.position.set(RR_X, 0.06, midZ);
    ballast.receiveShadow = true;
    mcity.add(ballast);
  }
  const rrDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.9, 0.042, 10.4),
    ARCH_MATS.charcoalMetal
  );
  rrDeck.position.set(RR_X, 0.088, CZ); // y_top = 0.109
  mcity.add(rrDeck);

  for (const rx of [RR_X - 0.8, RR_X + 0.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 67.0), ARCH_MATS.steelMullion);
    rail.position.set(rx, 0.12, CZ);
    rail.castShadow = false;
    mcity.add(rail);
  }
  const rrTies = [];
  for (let tz = -682.0; tz <= -617.0; tz += 1.45) {
    if (tz > -654.8 && tz < -644.2) continue;
    rrTies.push({ x: RR_X, y: 0.11, z: tz, w: 2.55, h: 0.05, d: 0.28 });
  }
  const rrTieInst = createBatchedBoxInstances(rrTies, ARCH_MATS.mahoganyWood, { castShadow: false, receiveShadow: false });
  if (rrTieInst) mcity.add(rrTieInst);

  // Twin Mock Railroad Crossbucks + Alternating Red Flashing Warning Lights + Raised Striped Gate Arms
  for (const side of [-1, 1]) {
    const xing = new THREE.Group();
    xing.position.set(RR_X + side * 3.0, 0.06, CZ + side * 6.3);
    xing.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.9, 8), ARCH_MATS.steelMullion);
    post.position.y = 1.95;
    post.castShadow = false;
    xing.add(post);

    // Classic X crossbuck blades
    for (const ang of [0.62, -0.62]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.26, 0.07), ARCH_MATS.precastWhite);
      blade.position.set(0, 3.4, 0.08);
      blade.rotation.z = ang;
      blade.castShadow = false;
      xing.add(blade);
    }

    // Twin hooded red flashing warning lights
    const lampBack = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.34, 0.16), ARCH_MATS.darkIron);
    lampBack.position.set(0, 2.58, 0.06);
    const lampL = new THREE.Mesh(sigLensGeo, mats.rrFlashLeftMat);
    lampL.position.set(-0.36, 2.58, 0.15);
    const lampR = new THREE.Mesh(sigLensGeo, mats.rrFlashRightMat);
    lampR.position.set(0.36, 2.58, 0.15);
    xing.add(lampBack, lampL, lampR);

    // Raised red-and-white striped barrier arm (safely angled up so the crossing is 100% drivable!)
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 1.35, 0);
    armPivot.rotation.z = 1.2;
    const armBar = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 0.08), mats.redSafety);
    armBar.position.set(2.2, 0, 0);
    armBar.castShadow = false;
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 0.09), mats.whiteStripe);
    stripe1.position.set(1.4, 0, 0);
    const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.15, 0.09), mats.whiteStripe);
    stripe2.position.set(3.2, 0, 0);
    armPivot.add(armBar, stripe1, stripe2);
    xing.add(armPivot);

    mcity.add(xing);
    if (registerCircleCollider) {
      registerCircleCollider(RR_X + side * 3.0, CZ + side * 6.3, 0.24, 'Mcity Railroad Crossbuck', {
        height: 4.0,
        kind: 'pole',
        skipSafety: true,
      });
    }
  }

  // --- (F) 6 Hollywood-Lot Style Fake Building Facades with Exposed Dark Steel Rear Truss Scaffolding! ---
  const mockFacadeSpecs = [
    {
      x: 473.4, z: -660.2, span: 12.2, depth: 3.0, h: 9.6,
      mat: NW_RED_BRICK, awning: 0x0d9488, face: 'south', decal: 'graffiti',
      title: 'MCITY URBAN CAFE', sub: 'MOVABLE TEST FACADE A-1', color: '#dc2626',
    },
    {
      x: 473.4, z: -638.8, span: 12.2, depth: 3.0, h: 10.4,
      mat: ARCH_MATS.limestone, awning: 0x1d4ed8, face: 'north', decal: 'posters',
      title: 'WOLVERINE V2X BANK', sub: 'MOVABLE TEST FACADE A-2', color: '#cbd5e1',
    },
    {
      x: 475.5, z: -679.2, span: 16.0, depth: 3.0, h: 8.6,
      mat: KROGER_TILTUP, awning: 0x00274c, face: 'north', decal: 'lidar_target',
      title: 'CAV MOBILITY LABS', sub: 'SENSOR TEST MODULE B-1', color: '#64748b',
    },
    {
      x: 475.5, z: -619.8, span: 16.0, depth: 3.0, h: 9.0,
      mat: PLAZA_CREAM_STUCCO, awning: 0x15803d, face: 'south', decal: 'graffiti',
      title: 'STATE ST MOCK MARKET', sub: 'URBAN FRONT MODULE B-2', color: '#16a34a',
    },
    {
      x: 450.8, z: -670.5, span: 18.0, depth: 3.0, h: 9.2,
      mat: NW_TAN_BRICK, awning: 0xd97706, face: 'east', decal: 'posters',
      title: 'HURON HARDWARE & LOFTS', sub: 'MOVABLE TEST FACADE C-1', color: '#d97706',
    },
    {
      x: 450.8, z: -628.5, span: 18.0, depth: 3.0, h: 7.4,
      mat: NW_CEDAR_SIDING, awning: 0xb91c1c, face: 'east', decal: 'posters', suburban: true,
      title: 'SUBURBAN TEST HOUSE', sub: 'RESIDENTIAL FACADE S-6', color: '#a16207',
    },
  ];

  const steelTrussBoxes = [];
  const ballastBlockBoxes = [];

  for (const mf of mockFacadeSpecs) {
    // Rotate local facade group so local +Z ALWAYS points toward the front street & local -Z points toward the exposed steel scaffolding!
    const rotY = mf.face === 'south'
      ? 0
      : mf.face === 'north'
        ? Math.PI
        : mf.face === 'east'
          ? Math.PI / 2
          : -Math.PI / 2;

    const fg = new THREE.Group();
    fg.position.set(mf.x, 0, mf.z);
    fg.rotation.y = rotY;

    // Slim concrete mounting curb pad under facade & rear truss anchors
    const pad = new THREE.Mesh(new THREE.BoxGeometry(mf.span + 1.2, 0.14, mf.depth + 0.8), mats.concrete);
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    fg.add(pad);

    // Thin Hollywood-lot false-front wall slab (0.62m thick, placed at local z = +1.05)
    const wallZ = 1.05;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(mf.span, mf.h, 0.62), mf.mat);
    wall.position.set(0, mf.h * 0.5 + 0.14, wallZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    fg.add(wall);

    // Raw galvanized steel backing sheet on the rear face of the thin facade wall
    const backSheet = new THREE.Mesh(
      new THREE.BoxGeometry(mf.span - 0.15, mf.h - 0.25, 0.08),
      ARCH_MATS.charcoalMetal
    );
    backSheet.position.set(0, mf.h * 0.5 + 0.14, wallZ - 0.34);
    backSheet.castShadow = false;
    fg.add(backSheet);

    // Parapet cornice cap (or faux pitched suburban gable pediment for Facade S-6!)
    if (mf.suburban) {
      const gable = new THREE.Mesh(
        new THREE.ConeGeometry(mf.span * 0.28, 2.3, 4),
        SHINGLE_CHARCOAL
      );
      gable.rotation.y = Math.PI / 4;
      gable.scale.set(1.75, 1.0, 0.16);
      gable.position.set(0, mf.h + 1.15, wallZ);
      gable.castShadow = false;
      const eave = new THREE.Mesh(new THREE.BoxGeometry(mf.span + 0.5, 0.26, 1.1), ARCH_MATS.precastWhite);
      eave.position.set(0, mf.h + 0.2, wallZ + 0.15);
      fg.add(gable, eave);
    } else {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(mf.span + 0.45, 0.38, 0.95), ARCH_MATS.limestoneLight);
      cap.position.set(0, mf.h + 0.32, wallZ + 0.06);
      cap.castShadow = false;
      fg.add(cap);
    }

    // Crisp recessed storefront windows, mock doors, upper windows with limestone sills & frames
    const cols = Math.max(3, Math.floor(mf.span / 3.8));
    const stepX = mf.span / cols;
    for (let c = 0; c < cols; c++) {
      const wx = -mf.span * 0.5 + stepX * (c + 0.5);
      const isDoorBay = c === Math.floor(cols / 2);

      // Ground-floor window or recessed double entry door
      const lowW = isDoorBay ? Math.min(2.1, stepX * 0.58) : stepX * 0.68;
      const lowH = isDoorBay ? 2.55 : 2.35;
      const lowFrame = new THREE.Mesh(new THREE.BoxGeometry(lowW + 0.24, lowH + 0.22, 0.16), ARCH_MATS.darkIron);
      lowFrame.position.set(wx, lowH * 0.5 + 0.24, wallZ + 0.28);
      const lowGlass = new THREE.Mesh(
        new THREE.BoxGeometry(lowW, lowH, 0.18),
        isDoorBay ? ARCH_MATS.blueCurtainGlass : (c % 2 === 0 ? mats.storefrontGlowMat : ARCH_MATS.darkGlass)
      );
      lowGlass.position.set(wx, lowH * 0.5 + 0.24, wallZ + 0.31);
      fg.add(lowFrame, lowGlass);

      // Upper-story crisp framed windows + stone sills
      const upperLevels = mf.h > 9.5 ? [5.3, 8.0] : [5.2];
      for (const uy of upperLevels) {
        const upW = stepX * 0.52;
        const upH = 1.65;
        const upFrame = new THREE.Mesh(new THREE.BoxGeometry(upW + 0.2, upH + 0.2, 0.14), ARCH_MATS.darkIron);
        upFrame.position.set(wx, uy, wallZ + 0.28);
        const upPane = new THREE.Mesh(
          new THREE.BoxGeometry(upW, upH, 0.16),
          (c + Math.round(uy)) % 3 === 0 ? mats.storefrontGlowMat : ARCH_MATS.darkGlass
        );
        upPane.position.set(wx, uy, wallZ + 0.31);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(upW + 0.34, 0.14, 0.26), ARCH_MATS.limestoneLight);
        sill.position.set(wx, uy - upH * 0.5 - 0.1, wallZ + 0.34);
        fg.add(upFrame, upPane, sill);
      }
    }

    // Colorful projecting storefront awning with angled overhang
    const awnMat = new THREE.MeshStandardMaterial({ color: mf.awning, roughness: 0.52 });
    const awn = new THREE.Mesh(new THREE.BoxGeometry(mf.span - 0.6, 0.22, 1.25), awnMat);
    awn.position.set(0, 3.25, wallZ + 0.88);
    awn.rotation.x = 0.22;
    awn.castShadow = false;
    fg.add(awn);

    // Urban Graffiti / Poster / Calibration Decal Board mounted on front lower side wall
    const decalMat = mf.decal === 'graffiti'
      ? mats.decalGraffitiMat
      : mf.decal === 'lidar_target'
        ? mats.decalLidarTargetMat
        : mats.decalPosterMat;
    const decalBoard = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), decalMat);
    decalBoard.position.set(-mf.span * 0.5 + 2.1, 1.65, wallZ + 0.38);
    fg.add(decalBoard);

    // Crisp Front Storefront Signboard
    addGlowingSignRig(fg, makeSign, mf.title, {
      x: 0,
      y: mf.h - 0.9,
      z: wallZ + 0.42,
      rotY: 0,
      w: Math.min(mf.span - 1.2, 12.6),
      h: 1.35,
      bg: '#0f172a',
      fg: '#ffcb05',
      subText: mf.sub,
      fontSize: 34,
    });

    mcity.add(fg);

    // --- EXPOSED DARK STEEL REAR TRUSS SCAFFOLDING & CONCRETE BALLAST BLOCKS (World-Space Batched!) ---
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toWorld = (lx, ly, lz) => ({
      x: mf.x + lx * cosR + lz * sinR,
      y: ly,
      z: mf.z - lx * sinR + lz * cosR,
    });

    const bayStep = 3.4;
    const halfSpan = mf.span * 0.5 - 1.1;
    const trussXs = [];
    for (let bx = -halfSpan; bx <= halfSpan + 0.1; bx += bayStep) {
      trussXs.push(bx);
    }

    const trussHeight = mf.h * 0.88;
    const rearLocalZ = -1.25; // 2.3m behind the facade wall (wallZ = +1.05)
    const wallRearZ = 0.62;

    for (let i = 0; i < trussXs.length; i++) {
      const bx = trussXs[i];
      // Vertical steel H-column against rear of wall
      const pFront = toWorld(bx, trussHeight * 0.5 + 0.14, wallRearZ);
      steelTrussBoxes.push({ x: pFront.x, y: pFront.y, z: pFront.z, w: 0.16, h: trussHeight, d: 0.16, ry: rotY });

      // Rear anchor steel leg rising from concrete ballast block
      const rearLegH = trussHeight * 0.52;
      const pRear = toWorld(bx, rearLegH * 0.5 + 0.55, rearLocalZ);
      steelTrussBoxes.push({ x: pRear.x, y: pRear.y, z: pRear.z, w: 0.14, h: rearLegH, d: 0.14, ry: rotY });

      // Horizontal steel ground tie & mid strut connecting wall column to rear leg
      for (const hy of [0.35, rearLegH + 0.45]) {
        const pTie = toWorld(bx, hy, (wallRearZ + rearLocalZ) * 0.5);
        steelTrussBoxes.push({
          x: pTie.x, y: pTie.y, z: pTie.z,
          w: 0.12, h: 0.12, d: Math.abs(wallRearZ - rearLocalZ), ry: rotY,
        });
      }

      // Iconic Hollywood-Lot Diagonal Steel Raker Strut (angled from top of facade down to rear ballast block!)
      const rakerDz = wallRearZ - rearLocalZ;
      const rakerDy = trussHeight - 0.55;
      const rakerLen = Math.hypot(rakerDz, rakerDy);
      const rakerTilt = Math.atan2(rakerDz, rakerDy);
      const pRaker = toWorld(bx, 0.55 + rakerDy * 0.5, (wallRearZ + rearLocalZ) * 0.5);
      // Apply pitch in local X via oriented box: for east/west facades, tilt aligns cleanly with rotY
      if (mf.face === 'south' || mf.face === 'north') {
        const signPitch = mf.face === 'south' ? 1 : -1;
        steelTrussBoxes.push({
          x: pRaker.x, y: pRaker.y, z: pRaker.z,
          w: 0.13, h: rakerLen, d: 0.13, rx: signPitch * rakerTilt,
        });
      } else {
        const signRoll = mf.face === 'east' ? -1 : 1;
        steelTrussBoxes.push({
          x: pRaker.x, y: pRaker.y, z: pRaker.z,
          w: 0.13, h: rakerLen, d: 0.13, rz: signRoll * rakerTilt,
        });
      }

      // Heavy Precast Concrete Ballast Counterweight Block anchoring the steel A-frame
      const pBallast = toWorld(bx, 0.42, rearLocalZ);
      ballastBlockBoxes.push({ x: pBallast.x, y: pBallast.y, z: pBallast.z, w: 0.85, h: 0.68, d: 0.85, ry: rotY });
    }

    // Horizontal steel purlins / girts spanning across the rear of the facade at 3 heights
    for (const gy of [2.2, mf.h * 0.52, trussHeight - 0.3]) {
      const pGirt = toWorld(0, gy, wallRearZ - 0.08);
      steelTrussBoxes.push({
        x: pGirt.x, y: pGirt.y, z: pGirt.z,
        w: mf.span - 0.8, h: 0.13, d: 0.13, ry: rotY,
      });
    }

    // Tight world-space AABB collider matching ONLY the facade + rear truss footprint
    const isEW = mf.face === 'north' || mf.face === 'south';
    const halfX = (isEW ? mf.span : mf.depth) * 0.5;
    const halfZ = (isEW ? mf.depth : mf.span) * 0.5;
    colliders.push({
      minX: mf.x - halfX,
      maxX: mf.x + halfX,
      minZ: mf.z - halfZ,
      maxZ: mf.z + halfZ,
      height: mf.h + 2,
      label: mf.title,
    });
    mapBuildings.push({
      x: mf.x,
      z: mf.z,
      w: isEW ? mf.span : mf.depth + 0.8,
      d: isEW ? mf.depth + 0.8 : mf.span,
      color: mf.color,
      label: '',
    });
  }

  const trussInst = createOrientedBoxInstances(steelTrussBoxes, ARCH_MATS.darkIron, {
    castShadow: false,
    receiveShadow: false,
  });
  const ballastInst = createOrientedBoxInstances(ballastBlockBoxes, mats.concrete, {
    castShadow: false,
    receiveShadow: true,
  });
  if (trussInst) mcity.add(trussInst);
  if (ballastInst) mcity.add(ballastInst);

  // --- (G) Upgraded Glass-Walled Observation / Control Building + Rooftop Sensor Mast at (530.5, -674.0) ---
  const ctrl = new THREE.Group();
  ctrl.position.set(530.5, 0, -674.0);

  // Base concrete apron pad
  const ctrlPad = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.16, 9.0), mats.concrete);
  ctrlPad.position.y = 0.08;
  ctrlPad.receiveShadow = true;
  ctrl.add(ctrlPad);

  // Ground Floor: Dark charcoal architectural metal & recessed glass operations lobby
  const gfCore = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.6, 7.2), ARCH_MATS.charcoalMetal);
  gfCore.position.y = 1.96;
  gfCore.castShadow = true;
  gfCore.receiveShadow = true;
  const gfGlassS = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.7, 7.32), ARCH_MATS.blueCurtainGlass);
  gfGlassS.position.y = 1.68;
  const gfCanopy = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.24, 1.5), mats.umBlueMat);
  gfCanopy.position.set(0, 3.25, 4.15);
  const gfCanopyTrim = new THREE.Mesh(new THREE.BoxGeometry(6.25, 0.09, 1.55), mats.umMaizeMat);
  gfCanopyTrim.position.set(0, 3.38, 4.15);
  ctrl.add(gfCore, gfGlassS, gfCanopy, gfCanopyTrim);

  // Upper Floor: Cantilevered Panoramic Glass Observation Gallery overlooking Mcity!
  const ufFloor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.34, 8.0), ARCH_MATS.steelMullion);
  ufFloor.position.y = 3.92;
  const ufGlass = new THREE.Mesh(new THREE.BoxGeometry(9.8, 3.55, 7.2), ARCH_MATS.blueCurtainGlass);
  ufGlass.position.y = 5.85;
  ufGlass.castShadow = true;
  // Glowing interior telemetry command monitors & control wall visible inside the glass gallery!
  const innerWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.5, 4.2), ARCH_MATS.graniteDark);
  innerWall.position.y = 5.65;
  const monitorStrip = new THREE.Mesh(new THREE.BoxGeometry(6.52, 1.05, 4.34), mats.telemetryCyanMat);
  monitorStrip.position.y = 5.95;
  const ufRoof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.42, 8.4), ARCH_MATS.charcoalMetal);
  ufRoof.position.y = 7.82;
  const ufMaizeFascia = new THREE.Mesh(new THREE.BoxGeometry(11.08, 0.14, 8.48), mats.umMaizeMat);
  ufMaizeFascia.position.y = 7.98;
  ctrl.add(ufFloor, ufGlass, innerWall, monitorStrip, ufRoof, ufMaizeFascia);

  // Vertical glass curtain-wall steel mullions + wraparound cantilevered balcony railing
  for (let mx = -4.8; mx <= 4.81; mx += 1.92) {
    for (const mz of [-3.65, 3.65]) {
      const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.6, 0.11), ARCH_MATS.darkIron);
      mBar.position.set(mx, 5.85, mz);
      ctrl.add(mBar);
    }
  }
  const railS = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.08, 0.08), ARCH_MATS.steelMullion);
  railS.position.set(0, 4.95, 3.96);
  const railW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 8.0), ARCH_MATS.steelMullion);
  railW.position.set(-5.26, 4.95, 0);
  ctrl.add(railS, railW);

  // Rooftop Sensor & Telemetry Lattice Mast + Rotating Radar Dome + Blinking Beacon
  const mastBase = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.5), ARCH_MATS.steelMullion);
  mastBase.position.set(-2.2, 8.25, 1.2);
  const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 4.6, 8), ARCH_MATS.steelMullion);
  mastPole.position.set(-2.2, 10.6, 1.2);
  const dishBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.1), ARCH_MATS.darkIron);
  dishBar.position.set(-2.2, 11.4, 1.2);
  for (const dx of [-1.0, 1.0]) {
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.14, 10), ARCH_MATS.precastWhite);
    dish.rotation.x = Math.PI / 2;
    dish.position.set(-2.2 + dx, 11.4, 1.32);
    ctrl.add(dish);
  }
  const radarSpinner = new THREE.Group();
  radarSpinner.position.set(-2.2, 12.95, 1.2);
  const radarDome = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.42, 14), mats.avWhiteBodyMat);
  const radarBar = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.14, 0.2), mats.umMaizeMat);
  radarBar.position.y = 0.28;
  const roofStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mats.rooftopBeaconMat);
  roofStrobe.position.y = 0.56;
  radarSpinner.add(radarDome, radarBar, roofStrobe);
  ctrl.add(mastBase, mastPole, dishBar, radarSpinner);

  addGlowingSignRig(ctrl, makeSign, 'Mcity CONTROL', {
    x: 0, y: 7.45, z: 4.3, rotY: 0, w: 8.6, h: 1.25,
    bg: '#00274c', fg: '#ffcb05', subText: 'OBSERVATION & V2X TELEMETRY', fontSize: 34,
  });
  addGlowingSignRig(ctrl, makeSign, 'Mcity LABS', {
    x: -5.45, y: 7.45, z: 0, rotY: -Math.PI / 2, w: 6.4, h: 1.15,
    bg: '#00274c', fg: '#38bdf8', subText: 'AUTONOMOUS OPS', fontSize: 32,
  });

  mcity.add(ctrl);
  colliders.push({
    minX: 525.2, maxX: 535.8, minZ: -678.0, maxZ: -670.0, height: 12.5, label: 'Mcity Observation & Control Building',
  });
  mapBuildings.push({
    x: 530.5, z: -674.0, w: 10.6, d: 8.0, color: '#0284c7', label: '',
  });

  // Primary clickable map landmark label centered on Mcity Roundabout
  mapBuildings.push({
    x: CX, z: CZ, w: 14.0, d: 14.0, color: '#0ea5e9', label: 'Mcity Test Facility',
  });

  // --- (H) Realistic Chain-Link Perimeter Security Fence (1.95m) + 3 Iconic Open 16m "Mcity" Gates ---
  const fenceSegs = [
    // North perimeter (z = -700)
    { x0: 431, z0: -700, x1: 551, z1: -700 },
    // South perimeter (z = -599) with 16m open South Main Gate onto Baxter Rd at x = 483..499
    { x0: 431, z0: -599, x1: 483, z1: -599 },
    { x0: 499, z0: -599, x1: 551, z1: -599 },
    // West perimeter (x = 431) with 16m open West Gate onto Huron Pkwy at z = -657.5..-641.5
    { x0: 431, z0: -700,   x1: 431, z1: -657.5 },
    { x0: 431, z0: -641.5, x1: 431, z1: -599 },
    // East perimeter (x = 551) with 16m open East Gate onto Green Rd at z = -657.5..-641.5
    { x0: 551, z0: -700,   x1: 551, z1: -657.5 },
    { x0: 551, z0: -641.5, x1: 551, z1: -599 },
  ];

  const fenceBoxes = [];
  for (const seg of fenceSegs) {
    const isHoriz = Math.abs(seg.z1 - seg.z0) < 0.1;
    const len = isHoriz ? Math.abs(seg.x1 - seg.x0) : Math.abs(seg.z1 - seg.z0);
    const mx = (seg.x0 + seg.x1) * 0.5;
    const mz = (seg.z0 + seg.z1) * 0.5;

    for (const ry of [0.22, 1.05, 1.92]) {
      fenceBoxes.push({
        x: mx,
        y: ry,
        z: mz,
        w: isHoriz ? len : 0.08,
        h: 0.07,
        d: isHoriz ? 0.08 : len,
      });
    }
    const steps = Math.max(2, Math.round(len / 4.8));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = seg.x0 + (seg.x1 - seg.x0) * t;
      const pz = seg.z0 + (seg.z1 - seg.z0) * t;
      fenceBoxes.push({ x: px, y: 1.0, z: pz, w: 0.13, h: 2.0, d: 0.13 });
    }

    // Crisp diamond chain-link wire mesh panel spanning the segment
    const meshPanel = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.8), mats.mcityFenceMeshMat);
    meshPanel.position.set(mx, 1.04, mz);
    if (!isHoriz) meshPanel.rotation.y = Math.PI / 2;
    meshPanel.castShadow = false;
    mcity.add(meshPanel);

    colliders.push({
      minX: Math.min(seg.x0, seg.x1) - 0.32,
      maxX: Math.max(seg.x0, seg.x1) + 0.32,
      minZ: Math.min(seg.z0, seg.z1) - 0.32,
      maxZ: Math.max(seg.z0, seg.z1) + 0.32,
      height: 2.3,
      label: 'Mcity Perimeter Fence',
    });
  }
  const fenceInst = createBatchedBoxInstances(fenceBoxes, ARCH_MATS.darkIron, {
    castShadow: false,
    receiveShadow: false,
  });
  if (fenceInst) mcity.add(fenceInst);

  // Iconic Drive-Through UM Maize & Blue "Mcity" Entrance Portals (South Main Gate, West Gate, East Gate)
  const gatePortals = [
    { x: CX,  z: -599, rotY: 0,            main: true,  title: 'Mcity', sub: 'UNIVERSITY OF MICHIGAN • 2905 BAXTER RD' },
    { x: 431, z: CZ,   rotY: -Math.PI / 2, main: true,  title: 'Mcity • CAV TEST TRACK', sub: 'UNIVERSITY OF MICHIGAN • AUTONOMOUS MOBILITY' },
    { x: 551, z: CZ,   rotY: Math.PI / 2,  main: false, title: 'Mcity EAST GATE', sub: 'GREEN RD ACCESS • DRIVE IN' },
  ];
  for (const gp of gatePortals) {
    const portal = new THREE.Group();
    portal.position.set(gp.x, 0, gp.z);
    portal.rotation.y = gp.rotY;

    for (const px of [-8.3, 8.3]) {
      // Masonry & UM Blue/Maize architectural gateway pier flanking the 16m open entrance
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), ARCH_MATS.limestoneLight);
      plinth.position.set(px, 0.68, 0);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.9, 0.95), mats.umBlueMat);
      pillar.position.set(px, 3.1, 0);
      const maizeBand = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.35, 1.04), mats.umMaizeMat);
      maizeBand.position.set(px, 5.2, 0);
      portal.add(plinth, pillar, maizeBand);
    }

    // Steel overhead truss gantry header
    const headerBot = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.28, 0.65), ARCH_MATS.steelMullion);
    headerBot.position.y = 5.45;
    const headerTop = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.28, 0.65), ARCH_MATS.steelMullion);
    headerTop.position.y = 6.18;
    portal.add(headerBot, headerTop);

    // Double-sided glowing UM Maize & Blue "Mcity" entrance sign
    const signW = gp.main ? 15.2 : 12.4;
    const signH = gp.main ? 1.65 : 1.3;
    addGlowingSignRig(portal, makeSign, gp.title, {
      x: 0, y: 5.85, z: 0.36, rotY: 0, w: signW, h: signH,
      bg: '#00274c', fg: '#ffcb05', border: '#ffcb05', subText: gp.sub, fontSize: gp.main ? 46 : 36,
    });
    addGlowingSignRig(portal, makeSign, gp.title, {
      x: 0, y: 5.85, z: -0.36, rotY: Math.PI, w: signW, h: signH,
      bg: '#00274c', fg: '#ffcb05', border: '#ffcb05', subText: gp.sub, fontSize: gp.main ? 46 : 36,
    });

    // Raised open yellow-and-black security gate arm tucked beside left pier
    const gateArm = new THREE.Group();
    gateArm.position.set(-7.55, 1.15, 0);
    gateArm.rotation.z = 1.32;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.12, 0.08), mats.umMaizeMat);
    bar.position.x = 1.9;
    const blk1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.13, 0.09), ARCH_MATS.darkIron);
    blk1.position.x = 1.2;
    const blk2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.13, 0.09), ARCH_MATS.darkIron);
    blk2.position.x = 2.6;
    gateArm.add(bar, blk1, blk2);
    portal.add(gateArm);

    mcity.add(portal);
  }

  // --- (I) Roadside Sensor Poles / Camera Masts & SE LiDAR Calibration Fiducial Pad ---
  const sensorPoleSpots = [
    [453.2, -656.2], // NW corner of Main 4-Way Urban Intersection
    [466.8, -642.8], // SE corner of Main 4-Way Urban Intersection
    [480.8, -660.2], // NW approach to Mini Roundabout
    [501.4, -638.8], // SE approach to Mini Roundabout
    [517.8, -660.5], // North of Mock Railroad Crossing
    [533.2, -641.5], // South of East Highway Merge Taper
  ];
  const senMastGeo = new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8);
  const solarGeo = new THREE.BoxGeometry(0.75, 0.06, 0.52);
  const camDomeGeo = new THREE.SphereGeometry(0.18, 8, 6);
  const ledDotGeo = new THREE.SphereGeometry(0.08, 6, 6);

  for (const [sx, sz] of sensorPoleSpots) {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    const mast = new THREE.Mesh(senMastGeo, ARCH_MATS.steelMullion);
    mast.position.y = 2.3;
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.32), ARCH_MATS.precastWhite);
    cabinet.position.set(0, 1.4, 0.16);
    const solar = new THREE.Mesh(solarGeo, ARCH_MATS.blueCurtainGlass);
    solar.position.set(0, 3.65, 0.2);
    solar.rotation.x = 0.55;
    const cam = new THREE.Mesh(camDomeGeo, mats.avWhiteBodyMat);
    cam.position.set(0, 4.65, 0);
    const led = new THREE.Mesh(ledDotGeo, mats.telemetryCyanMat);
    led.position.set(0, 4.86, 0);
    sg.add(mast, cabinet, solar, cam, led);
    mcity.add(sg);

    if (registerCircleCollider) {
      registerCircleCollider(sx, sz, 0.2, 'Mcity Roadside Sensor Mast', {
        height: 4.8,
        kind: 'pole',
        skipSafety: true,
      });
    }
  }

  // SE Autonomous LiDAR Calibration & Staging Pad (east of railroad, x = 524.5..533.5, z = -636..-620)
  const calPad = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.07, 15.0), mats.concrete);
  calPad.position.set(529.0, 0.035, -628.0);
  calPad.receiveShadow = true;
  mcity.add(calPad);

  // Free-standing Black & White Checkerboard LiDAR/Camera Fiducial Calibration Board
  const calStand = new THREE.Group();
  calStand.position.set(529.0, 0.07, -622.5);
  for (const lx of [-1.45, 1.45]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), ARCH_MATS.darkIron);
    leg.position.set(lx, 1.2, 0);
    calStand.add(leg);
  }
  const calBoard = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.1), mats.decalLidarTargetMat);
  calBoard.position.y = 1.65;
  calStand.add(calBoard);
  mcity.add(calStand);

  // --- (J) Knockable Test Cones, Water-Filled Jersey Barricades & Robotic Pedestrian Mannequins ---
  if (props) {
    const coneGeo = new THREE.ConeGeometry(0.42, 1.12, 8);
    const coneCollarGeo = new THREE.CylinderGeometry(0.18, 0.26, 0.22, 8);
    const coneBaseGeo = new THREE.BoxGeometry(0.68, 0.08, 0.68);
    const waterBarrierGeo = new THREE.BoxGeometry(1.55, 0.82, 0.56);
    const waterTopGeo = new THREE.BoxGeometry(1.48, 0.18, 0.34);

    // 14 Bright Reflective-Collared Orange Test Cones (slalom & shoulder calibration lines)
    const coneSpots = [
      [448, -684.5], [454, -684.5], [468, -684.5], [474, -684.5], [480, -684.5],
      [448, -614.5], [454, -614.5], [468, -614.5], [474, -614.5], [480, -614.5],
      [525.8, -634.5], [528.8, -634.5], [531.8, -634.5], [529.0, -627.5],
    ];
    for (const [cx, cz] of coneSpots) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(coneBaseGeo, ARCH_MATS.darkIron);
      base.position.y = 0.04;
      const cMesh = new THREE.Mesh(coneGeo, mats.coneOrange);
      cMesh.position.y = 0.6;
      const collar = new THREE.Mesh(coneCollarGeo, mats.barrelWhite);
      collar.position.y = 0.72;
      g.add(base, cMesh, collar);
      g.position.set(cx, 0.065, cz);
      mcity.add(g);
      props.push({
        mesh: g,
        x: cx, z: cz, baseY: 0.065,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: cx, origZ: cz, origRotY: 0,
        kind: 'cone', sfx: 'plastic', speedMult: 0.97, radius: 0.42, height: 1.25,
      });
    }

    // 10 Knockable Interlocking Orange & White Water-Filled Plastic Jersey Barricades
    const barrierSpots = [
      { x: 502.0, z: -684.8, ry: 0, orange: true },
      { x: 503.8, z: -684.8, ry: 0, orange: false },
      { x: 505.6, z: -684.8, ry: 0, orange: true },
      { x: 507.4, z: -684.8, ry: 0, orange: false },
      { x: 502.0, z: -614.2, ry: 0, orange: false },
      { x: 503.8, z: -614.2, ry: 0, orange: true },
      { x: 505.6, z: -614.2, ry: 0, orange: false },
      { x: 507.4, z: -614.2, ry: 0, orange: true },
      { x: 526.0, z: -616.8, ry: 0, orange: true },
      { x: 528.0, z: -616.8, ry: 0, orange: false },
    ];
    for (const bs of barrierSpots) {
      const g = new THREE.Group();
      const bMat = bs.orange ? mats.coneOrange : mats.barrelWhite;
      const body = new THREE.Mesh(waterBarrierGeo, bMat);
      body.position.y = 0.41;
      const top = new THREE.Mesh(waterTopGeo, bMat);
      top.position.y = 0.86;
      const band = new THREE.Mesh(new THREE.BoxGeometry(1.57, 0.14, 0.58), bs.orange ? mats.barrelWhite : mats.coneOrange);
      band.position.y = 0.55;
      g.add(body, top, band);
      g.position.set(bs.x, 0.065, bs.z);
      g.rotation.y = bs.ry;
      mcity.add(g);
      props.push({
        mesh: g,
        x: bs.x, z: bs.z, baseY: 0.065,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bs.x, origZ: bs.z, origRotY: bs.ry,
        kind: 'barrel', sfx: 'plastic', speedMult: 0.94, radius: 0.65, height: 1.0,
      });
    }

    // 3 Knockable Robotic Pedestrian AEB Test Mannequins on Crosswalk Curb Corners (strictly off-asphalt!)
    const staticMannequins = [
      { x: 454.0, z: -643.2, ry: Math.PI / 2,  vest: 'lime' },
      { x: 466.0, z: -655.8, ry: -Math.PI / 2, vest: 'orange' },
      { x: 479.8, z: -639.6, ry: 0.4,          vest: 'lime' },
    ];
    for (const dm of staticMannequins) {
      const mg = createRoboticMannequinMesh(mats, { vestColor: dm.vest });
      mg.position.set(dm.x, 0.07, dm.z);
      mg.rotation.y = dm.ry;
      mcity.add(mg);
      props.push({
        mesh: mg,
        x: dm.x, z: dm.z, baseY: 0.07,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: dm.x, origZ: dm.z, origRotY: dm.ry,
        kind: 'sign', sfx: 'plastic', speedMult: 0.98, radius: 0.42, height: 1.75,
      });
    }
  }

  // 1 Live Animated Robotic Pedestrian Test Mannequin on a short sidewalk curb rail sled at NW corner (454.2, -656.5)
  const railTrack = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.34), ARCH_MATS.steelMullion);
  railTrack.position.set(453.2, 0.075, -656.4);
  mcity.add(railTrack);
  const liveMannequin = createRoboticMannequinMesh(mats, { vestColor: 'orange' });
  liveMannequin.position.set(453.2, 0.09, -656.4);
  liveMannequin.rotation.y = 0;
  mcity.add(liveMannequin);

  // --- (K) 2 Living Autonomous White Test Vehicles with Spinning Roof LiDAR Pucks! ---
  // AV #1: White Autonomous Test SUV ("Mcity CAV-01") smoothly looping outer 4-lane perimeter highway
  const avSuv = createAutonomousTestVehicleMesh(mats, 'suv');
  mcity.add(avSuv.group);

  // AV #2: White Autonomous Campus Shuttle Pod ("Mcity SHUTTLE-02") smoothly circling the Mini Roundabout
  const avShuttle = createAutonomousTestVehicleMesh(mats, 'shuttle');
  mcity.add(avShuttle.group);

  // Precomputed smooth counter-clockwise rounded-rectangle track for AV #1 (outermost lane of highway loop)
  const avLoopPts = [];
  const loopMinX = 435.8, loopMaxX = 546.2, loopMinZ = -695.2, loopMaxZ = -603.8, cr = 4.6;
  const pushArc = (cx, cz, a0, a1, steps = 6) => {
    for (let i = 0; i <= steps; i++) {
      const a = a0 + (a1 - a0) * (i / steps);
      avLoopPts.push({ x: cx + Math.cos(a) * cr, z: cz + Math.sin(a) * cr });
    }
  };
  // NE -> NW -> SW -> SE counter-clockwise loop
  pushArc(loopMaxX - cr, loopMinZ + cr, 0, -Math.PI / 2);
  pushArc(loopMinX + cr, loopMinZ + cr, -Math.PI / 2, -Math.PI);
  pushArc(loopMinX + cr, loopMaxZ - cr, Math.PI, Math.PI / 2);
  pushArc(loopMaxX - cr, loopMaxZ - cr, Math.PI / 2, 0);

  const avLoopSegLens = [];
  let avLoopTotalLen = 0;
  for (let i = 0; i < avLoopPts.length; i++) {
    const a = avLoopPts[i];
    const b = avLoopPts[(i + 1) % avLoopPts.length];
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    avLoopSegLens.push(d);
    avLoopTotalLen += d;
  }

  let avSuvDist = 18.0;
  let avSuvHeading = -Math.PI / 2;
  let avShuttleAngle = 0.8;

  const sampleLoopPoint = (dist) => {
    let rem = ((dist % avLoopTotalLen) + avLoopTotalLen) % avLoopTotalLen;
    for (let i = 0; i < avLoopPts.length; i++) {
      const segL = avLoopSegLens[i];
      if (rem <= segL || i === avLoopPts.length - 1) {
        const t = segL > 0.001 ? rem / segL : 0;
        const p0 = avLoopPts[i];
        const p1 = avLoopPts[(i + 1) % avLoopPts.length];
        return {
          x: p0.x + (p1.x - p0.x) * t,
          z: p0.z + (p1.z - p0.z) * t,
          heading: Math.atan2(p1.x - p0.x, p1.z - p0.z),
        };
      }
      rem -= segL;
    }
    return { x: avLoopPts[0].x, z: avLoopPts[0].z, heading: 0 };
  };

  // Position both autonomous vehicles immediately at frame 0 so initial renders look alive
  const initSuv = sampleLoopPoint(avSuvDist);
  avSuv.group.position.set(initSuv.x, 0.07, initSuv.z);
  avSuv.group.rotation.y = initSuv.heading;
  avSuvHeading = initSuv.heading;

  const shutR = 8.9;
  avShuttle.group.position.set(CX + Math.cos(avShuttleAngle) * shutR, 0.07, CZ + Math.sin(avShuttleAngle) * shutR);
  avShuttle.group.rotation.y = Math.atan2(-Math.sin(avShuttleAngle), Math.cos(avShuttleAngle));

  // --- (L) Mcity Live Animation Controller (Distance-Culled for High Citywide FPS) ---
  if (animated) {
    animated.push({
      update(t, dt, _nightFactor = 0.25, focusX = 0, focusZ = 0) {
        const safeDt = Math.min(0.08, Math.max(0.001, dt || 0.016));

        // Phase-synced traffic signals at Main 4-Way Urban Intersection & T-Intersections (19.2s cycle)
        const cyc = t % 19.2;
        const nsGreen = cyc < 7.0;
        const nsAmber = cyc >= 7.0 && cyc < 8.8;
        const ewGreen = cyc >= 9.6 && cyc < 16.6;
        const ewAmber = cyc >= 16.6 && cyc < 18.4;

        mats.sigNsGrnMat.color.setHex(nsGreen ? 0x00e676 : 0x083b22);
        mats.sigNsAmbMat.color.setHex(nsAmber ? 0xffab00 : 0x3b2a08);
        mats.sigNsRedMat.color.setHex(!nsGreen && !nsAmber ? 0xff1744 : 0x3b0a0a);

        mats.sigEwGrnMat.color.setHex(ewGreen ? 0x00e676 : 0x083b22);
        mats.sigEwAmbMat.color.setHex(ewAmber ? 0xffab00 : 0x3b2a08);
        mats.sigEwRedMat.color.setHex(!ewGreen && !ewAmber ? 0xff1744 : 0x3b0a0a);

        // Skip fine mechanical updates when camera/player is far from North Campus / Mcity (> 240m)
        const distSq = (focusX - CX) * (focusX - CX) + (focusZ - CZ) * (focusZ - CZ);
        if (distSq > 240 * 240) return;

        // Control Building rooftop radar dome rotation & blinking red beacon
        radarSpinner.rotation.y = t * 1.35;
        mats.rooftopBeaconMat.color.setHex(Math.floor(t * 2.0) % 2 === 0 ? 0xff1744 : 0x450a0a);

        // Live robotic pedestrian mannequin gently gliding along sidewalk test rail (strictly off-road)
        liveMannequin.position.x = 453.2 + Math.sin(t * 1.15) * 0.95;

        // Polite AEB yield check so autonomous vehicles never block or ram the player
        const shouldYield = (vx, vz, heading) => {
          const dx = focusX - vx;
          const dz = focusZ - vz;
          const d = Math.hypot(dx, dz);
          if (d > 8.5) return false;
          const fwdDot = (dx * Math.sin(heading) + dz * Math.cos(heading)) / (d || 1);
          return d < 4.5 || fwdDot > 0.35;
        };

        // AV #1: White Autonomous Test SUV on outer 4-lane highway loop (7.6 m/s ~ 17 mph)
        const suvYield = shouldYield(avSuv.group.position.x, avSuv.group.position.z, avSuvHeading);
        const suvSpeed = suvYield ? 0 : 7.6;
        if (suvSpeed > 0) {
          avSuvDist = (avSuvDist + suvSpeed * safeDt) % avLoopTotalLen;
          const sp = sampleLoopPoint(avSuvDist);
          avSuv.group.position.set(sp.x, 0.07, sp.z);
          avSuvHeading = sp.heading;
          avSuv.group.rotation.y = sp.heading;
          for (const w of avSuv.wheels) w.rotation.x += suvSpeed * safeDt * 2.6;
        }
        avSuv.lidarGroup.rotation.y = t * 9.5;

        // AV #2: White Autonomous Shuttle Pod circling the Mini Roundabout (4.6 m/s ~ 10 mph)
        const shutHeading = Math.atan2(-Math.sin(avShuttleAngle), Math.cos(avShuttleAngle));
        const shutYield = shouldYield(avShuttle.group.position.x, avShuttle.group.position.z, shutHeading);
        const shutSpeed = shutYield ? 0 : 4.6;
        if (shutSpeed > 0) {
          avShuttleAngle = (avShuttleAngle + (shutSpeed / shutR) * safeDt) % (Math.PI * 2);
          avShuttle.group.position.set(
            CX + Math.cos(avShuttleAngle) * shutR,
            0.07,
            CZ + Math.sin(avShuttleAngle) * shutR
          );
          avShuttle.group.rotation.y = Math.atan2(-Math.sin(avShuttleAngle), Math.cos(avShuttleAngle));
          for (const w of avShuttle.wheels) w.rotation.x += shutSpeed * safeDt * 2.6;
        }
        avShuttle.lidarGroup.rotation.y = -t * 11.0;

        // Flash amber roof hazard lamp if either autonomous vehicle is politely yielding for the player
        const hazardBlink = (suvYield || shutYield) && Math.floor(t * 5.0) % 2 === 0;
        mats.avHazardMat.color.setHex(hazardBlink ? 0xffab00 : 0x3b2a08);
      },
    });
  }
}

// ============================================================================
// 2. UMTRI (2901 BAXTER RD — IN THE SAME BLOCK AS NCRC, WEST OF HURON PKWY!)
// ============================================================================
function buildUmtriComplex3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // Main 3-story low-slung modernist brick & horizontal ribbon-glass research wing
  const mainWing = build3DArchitecturalWing({
    w: 36,
    d: 21,
    h: 12.8,
    wallMat: UMTRI_MOD_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 8,
    baysZ: 4,
    stories: 3,
    groundHeight: 4.2,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  mainWing.position.x = -9.0;
  g.add(mainWing);

  // Continuous Precast Horizontal Spandrel Window Bands across North & South elevations
  const bandBoxes = [];
  for (const sy of [4.2, 8.3, 12.2]) {
    for (const sz of [-10.72, 10.72]) {
      bandBoxes.push({ x: -9.0, y: sy, z: sz, w: 36.6, h: 0.52, d: 0.46 });
    }
  }

  // East High-Bay Vehicle Dynamics & Crash Sled Test Wing (facing Huron Pkwy & Baxter Rd)
  const bayWing = new THREE.Mesh(new THREE.BoxGeometry(18, 10.2, 20), UMTRI_MOD_BRICK);
  bayWing.position.set(18.0, 5.1, 0);
  bayWing.castShadow = true;
  bayWing.receiveShadow = true;
  const bayCap = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.48, 20.6), ARCH_MATS.precastWhite);
  bayCap.position.set(18.0, 10.35, 0);
  bayCap.castShadow = false;
  g.add(bayWing, bayCap);

  // 3 Industrial Rolled-Steel Vehicle Test Bay Garage Doors
  for (const gx of [12.2, 18.0, 23.8]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.4, 0.35), ARCH_MATS.charcoalMetal);
    frame.position.set(gx, 2.3, 10.05);
    frame.castShadow = false;
    const door = new THREE.Mesh(new THREE.BoxGeometry(3.85, 4.0, 0.42), ARCH_MATS.steelMullion);
    door.position.set(gx, 2.15, 10.08);
    door.castShadow = false;
    const transom = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.85, 0.46), mats.storefrontGlowMat);
    transom.position.set(gx, 3.65, 10.1);
    transom.castShadow = false;
    g.add(frame, door, transom);

    for (let dy = 0.7; dy <= 2.9; dy += 0.55) {
      bandBoxes.push({ x: gx, y: dy, z: 10.3, w: 3.8, h: 0.06, d: 0.08 });
    }
  }

  const bandInst = createBatchedBoxInstances(bandBoxes, ARCH_MATS.precastWhite, {
    castShadow: false,
    receiveShadow: false,
  });
  if (bandInst) g.add(bandInst);

  // Cantilevered Modernist Entrance Canopy facing Baxter Rd (south)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.38, 3.2), ARCH_MATS.charcoalMetal);
  canopy.position.set(-14.0, 4.15, 11.8);
  canopy.castShadow = false;
  g.add(canopy);

  addGlowingSignRig(g, makeSign, 'UMTRI', {
    x: -10.5, y: 10.6, z: 10.95, rotY: 0, w: 16.5, h: 2.15,
    bg: '#00274c', fg: '#ffcb05',
    subText: 'UM TRANSPORTATION RESEARCH INSTITUTE • 2901 BAXTER',
  });
  addGlowingSignRig(g, makeSign, 'UMTRI • VEHICLE SYSTEMS LAB', {
    x: 27.2, y: 8.6, z: 0, rotY: Math.PI / 2, w: 15.0, h: 1.9,
    bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

// ============================================================================
// 3. NORTHWOOD I–V STUDENT APARTMENTS & WOODED TOWNHOMES
// ============================================================================
// Consolidated in their real-world UM North Campus belt SOUTH of Plymouth Rd (-715),
// EAST of Murfin Ave (-110), and WEST of Huron Pkwy (415):
// - Northwood III (1586 Murfin): Murfin Ave & Hubbard Rd
// - Northwood I & II (Cram Circle & Bishop St): Between Murfin & Beal, north of Hubbard/Quad
// - Northwood IV (1000 McIntyre Dr): Between Beal/Bishop & McIntyre Dr, north of Hubbard
// - Northwood V (2100–2250 Stone Rd): South of Hubbard Rd & West of Huron Pkwy along Stone Rd!
function buildNorthwoodHousing3D({
  worldGroup,
  colliders,
  mapBuildings,
  makeSign,
  addTree,
}) {
  const mats = getSharedExpansionMats();
  const nwGroup = new THREE.Group();
  worldGroup.add(nwGroup);

  const walkwayBoxes = [];
  const asphaltDriveBoxes = [];
  const stripeBoxes = [];
  const windowBoxes = [];
  const litWindowBoxes = [];
  const porchRoofBoxes = [];
  const porchLightBoxes = [];
  const woodTrimBoxes = [];

  // Helper: 2-story classic Northwood I–III brick garden-style apartment bar
  function addGardenApartmentBar({ x, z, w, d, h = 7.4, brickMat, label = '', mapColor = '#9a3412' }) {
    const bar = new THREE.Group();
    bar.position.set(x, 0, z);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), brickMat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    bar.add(body);

    const alongX = w >= d;
    const roof = createPitchedRoofMesh(w + 0.9, d + 0.9, 2.35, SHINGLE_CHARCOAL, !alongX);
    roof.position.y = h;
    bar.add(roof);

    const span = alongX ? w : d;
    const depth = alongX ? d : w;
    const cols = Math.max(3, Math.floor(span / 4.2));
    const step = span / cols;

    for (let i = 0; i < cols; i++) {
      const off = -span * 0.5 + step * (i + 0.5);
      for (const side of [-1, 1]) {
        for (const wy of [2.1, 5.2]) {
          const isLit = ((i + (side > 0 ? 1 : 0) + Math.round(Math.abs(x))) % 3) === 0;
          const targetArr = isLit ? litWindowBoxes : windowBoxes;
          const wx = alongX ? x + off : x + side * (depth * 0.5 + 0.05);
          const wz = alongX ? z + side * (depth * 0.5 + 0.05) : z + off;
          targetArr.push({
            x: wx,
            y: wy,
            z: wz,
            w: alongX ? 1.55 : 0.14,
            h: 1.35,
            d: alongX ? 0.14 : 1.55,
          });
        }
      }
      if (i % 3 === 1) {
        const px = alongX ? x + off : x + (depth * 0.5 + 0.65);
        const pz = alongX ? z + (depth * 0.5 + 0.65) : z + off;
        porchRoofBoxes.push({
          x: px, y: 3.15, z: pz,
          w: alongX ? 2.4 : 1.35, h: 0.22, d: alongX ? 1.35 : 2.4,
        });
        porchLightBoxes.push({
          x: px, y: 2.82, z: pz, w: 0.28, h: 0.28, d: 0.28,
        });
      }
    }

    nwGroup.add(bar);
    colliders.push({
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      height: h + 3,
      label: label || 'Northwood Apartment Wing',
    });
    mapBuildings.push({ x, z, w, d, color: mapColor, label });
  }

  // Helper: 2-story wood-trimmed & brick Northwood IV–V townhome row block
  function addTownhomeClusterBlock({ x, z, w, d, h = 7.8, brickMat = NW_RED_BRICK, label = '', mapColor = '#a16207' }) {
    const blk = new THREE.Group();
    blk.position.set(x, 0, z);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.52, d), brickMat);
    lower.position.y = h * 0.26;
    lower.castShadow = true;
    lower.receiveShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, h * 0.48, d + 0.24), NW_CEDAR_SIDING);
    upper.position.y = h * 0.76;
    upper.castShadow = true;
    blk.add(lower, upper);

    const alongX = w >= d;
    const roof = createPitchedRoofMesh(w + 1.1, d + 1.1, 2.7, SHINGLE_CHARCOAL, !alongX);
    roof.position.y = h;
    blk.add(roof);

    const span = alongX ? w : d;
    const depth = alongX ? d : w;
    const units = Math.max(3, Math.floor(span / 5.0));
    const step = span / units;

    for (let u = 0; u < units; u++) {
      const off = -span * 0.5 + step * (u + 0.5);
      for (const side of [-1, 1]) {
        const wx = alongX ? x + off : x + side * (depth * 0.5 + 0.14);
        const wz = alongX ? z + side * (depth * 0.5 + 0.14) : z + off;
        const target = (u + (side > 0 ? 0 : 1)) % 2 === 0 ? litWindowBoxes : windowBoxes;
        target.push(
          { x: wx, y: 2.1, z: wz, w: alongX ? 1.6 : 0.16, h: 1.35, d: alongX ? 0.16 : 1.6 },
          { x: wx, y: 5.5, z: wz, w: alongX ? 1.5 : 0.16, h: 1.3, d: alongX ? 0.16 : 1.5 }
        );
      }

      const faceDir = (Math.round(x + z) % 2 === 0) ? 1 : -1;
      const sx = alongX ? x + off : x + faceDir * (depth * 0.5 + 0.75);
      const sz = alongX ? z + faceDir * (depth * 0.5 + 0.75) : z + off;
      woodTrimBoxes.push({
        x: sx, y: 3.35, z: sz,
        w: alongX ? 2.5 : 1.4, h: 0.22, d: alongX ? 1.4 : 2.5,
      });
      porchLightBoxes.push({
        x: sx, y: 2.95, z: sz, w: 0.34, h: 0.32, d: 0.34,
      });
    }

    nwGroup.add(blk);
    colliders.push({
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      height: h + 3,
      label: label || 'Northwood Townhomes',
    });
    mapBuildings.push({ x, z, w, d, color: mapColor, label });
  }

  function addNorthwoodMonument(x, z, rotY, title, subText) {
    const mon = new THREE.Group();
    mon.position.set(x, 0, z);
    mon.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.75, 0.72), NW_RED_BRICK);
    base.position.y = 0.38;
    base.castShadow = false;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.16, 0.88), ARCH_MATS.limestoneLight);
    cap.position.y = 0.82;
    cap.castShadow = false;
    mon.add(base, cap);
    addGlowingSignRig(mon, makeSign, title, {
      x: 0, y: 1.55, z: 0, rotY: 0, w: 5.2, h: 1.22,
      bg: '#00274c', fg: '#ffcb05', subText, fontSize: 36,
    });
    nwGroup.add(mon);
  }

  function addPlaygroundAndPicnic(cx, cz) {
    const pg = new THREE.Group();
    pg.position.set(cx, 0, cz);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.1, 8.0), NW_CEDAR_SIDING);
    pad.position.y = 0.05;
    pad.receiveShadow = true;
    pg.add(pad);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 2.4), ARCH_MATS.mahoganyWood);
    deck.position.set(-2.2, 1.55, 0);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.95, 1.15, 4), mats.playMaize);
    roof.position.set(-2.2, 3.25, 0);
    roof.rotation.y = Math.PI / 4;
    const slide = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 0.85), mats.playBlue);
    slide.position.set(-0.2, 0.82, 0);
    slide.rotation.z = -0.52;
    pg.add(deck, roof, slide);

    for (const px of [-3.2, -1.2]) {
      for (const pz of [-1.0, 1.0]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 6), ARCH_MATS.mahoganyWood);
        post.position.set(px, 1.35, pz);
        pg.add(post);
      }
    }

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 6), mats.redSafety);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(2.8, 2.25, -0.6);
    pg.add(bar);
    for (const sx of [1.0, 4.6]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 6), ARCH_MATS.steelMullion);
      leg.position.set(sx, 1.16, -0.6);
      pg.add(leg);
    }

    for (const tx of [-3.0, 3.0]) {
      woodTrimBoxes.push(
        { x: cx + tx, y: 0.78, z: cz + 5.4, w: 2.2, h: 0.09, d: 1.0 },
        { x: cx + tx, y: 0.46, z: cz + 4.6, w: 2.2, h: 0.07, d: 0.34 },
        { x: cx + tx, y: 0.46, z: cz + 6.2, w: 2.2, h: 0.07, d: 0.34 }
      );
    }
    nwGroup.add(pg);
  }

  // --- (A) NORTHWOOD III, I & II (Murfin -110 to Beal 162, South of Plymouth -715, North of Hubbard -585) ---
  const cramLawn = new THREE.Mesh(new THREE.PlaneGeometry(240, 96), mats.courtyardGrass);
  cramLawn.rotation.x = -Math.PI / 2;
  cramLawn.position.set(26, 0.042, -650);
  cramLawn.receiveShadow = true;
  nwGroup.add(cramLawn);

  // 1. Northwood III (1586 Murfin Ave — Corner of Murfin Ave & Hubbard Rd: X = -92..-24)
  addGardenApartmentBar({ x: -58, z: -684, w: 36, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood III' });
  addGardenApartmentBar({ x: -84, z: -650, w: 10.5, d: 34, brickMat: NW_TAN_BRICK });
  addGardenApartmentBar({ x: -58, z: -616, w: 36, d: 10.5, brickMat: NW_RED_BRICK });
  asphaltDriveBoxes.push({ x: -31, y: 0.0325, z: -632, w: 14, h: 0.065, d: 58 });
  for (let sz = -654; sz <= -618; sz += 4.5) {
    stripeBoxes.push({ x: -35, y: 0.088, z: sz, w: 4.5, h: 0.03, d: 0.14 });
  }
  walkwayBoxes.push({ x: -58, y: 0.07, z: -650, w: 32, h: 0.14, d: 2.5 });
  addNorthwoodMonument(-82, -601.5, 0, 'NORTHWOOD III', '1586 MURFIN AVE • UM HOUSING');

  // 2. Northwood I (Cram Circle West/Central: X = -8..+64)
  addGardenApartmentBar({ x: 28, z: -684, w: 40, d: 10.5, brickMat: NW_TAN_BRICK, label: 'Northwood I' });
  addGardenApartmentBar({ x: 2,  z: -650, w: 10.5, d: 34, brickMat: NW_RED_BRICK });
  addGardenApartmentBar({ x: 28, z: -616, w: 40, d: 10.5, brickMat: NW_TAN_BRICK });
  asphaltDriveBoxes.push({ x: 56, y: 0.0325, z: -632, w: 14, h: 0.065, d: 58 });
  for (let sz = -654; sz <= -618; sz += 4.5) {
    stripeBoxes.push({ x: 52, y: 0.088, z: sz, w: 4.5, h: 0.03, d: 0.14 });
  }
  walkwayBoxes.push({ x: 28, y: 0.07, z: -650, w: 34, h: 0.14, d: 2.5 });
  addNorthwoodMonument(28, -601.5, 0, 'NORTHWOOD I', 'CRAM CIRCLE APARTMENTS');

  // 3. Northwood II (Cram Circle East / Bishop St: X = +74..+146)
  addGardenApartmentBar({ x: 110, z: -684, w: 40, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood II', mapColor: '#b45309' });
  addGardenApartmentBar({ x: 136, z: -650, w: 10.5, d: 34, brickMat: NW_TAN_BRICK, mapColor: '#b45309' });
  addGardenApartmentBar({ x: 110, z: -616, w: 40, d: 10.5, brickMat: NW_RED_BRICK, mapColor: '#b45309' });
  asphaltDriveBoxes.push({ x: 82, y: 0.0325, z: -632, w: 14, h: 0.065, d: 58 });
  for (let sz = -654; sz <= -618; sz += 4.5) {
    stripeBoxes.push({ x: 86, y: 0.088, z: sz, w: 4.5, h: 0.03, d: 0.14 });
  }
  walkwayBoxes.push({ x: 110, y: 0.07, z: -650, w: 34, h: 0.14, d: 2.5 });
  addNorthwoodMonument(110, -601.5, 0, 'NORTHWOOD II', 'CRAM PLACE & BISHOP ST');

  // --- (B) NORTHWOOD IV (1000 McIntyre Dr — Bishop/Beal 162 to McIntyre 258, Plymouth -715 to Hubbard -585) ---
  const nw4Lawn = new THREE.Mesh(new THREE.PlaneGeometry(66, 96), mats.courtyardGrass);
  nw4Lawn.rotation.x = -Math.PI / 2;
  nw4Lawn.position.set(210, 0.042, -650);
  nw4Lawn.receiveShadow = true;
  nwGroup.add(nw4Lawn);

  asphaltDriveBoxes.push(
    { x: 210, y: 0.0325, z: -668, w: 46, h: 0.065, d: 7.8 },
    { x: 210, y: 0.0325, z: -630, w: 46, h: 0.065, d: 7.8 },
    { x: 244, y: 0.0325, z: -649, w: 12, h: 0.065, d: 8.0 }
  );
  addTownhomeClusterBlock({ x: 210, z: -686, w: 40, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood IV' });
  addTownhomeClusterBlock({ x: 184, z: -649, w: 10.0, d: 26, brickMat: NW_TAN_BRICK });
  addTownhomeClusterBlock({ x: 210, z: -613, w: 38, d: 10.5, brickMat: NW_RED_BRICK });
  addPlaygroundAndPicnic(212, -650);
  addNorthwoodMonument(210, -601.5, 0, 'NORTHWOOD IV', '1000 MCINTYRE DR TOWNHOMES');

  // --- (C) NORTHWOOD V (2100–2250 Stone Rd — SOUTH of Hubbard Rd -585 & WEST of Huron Pkwy 415!) ---
  const nw5UpperLawn = new THREE.Mesh(new THREE.PlaneGeometry(88, 66), mats.courtyardGrass);
  nw5UpperLawn.rotation.x = -Math.PI / 2;
  nw5UpperLawn.position.set(354, 0.042, -535);
  nw5UpperLawn.receiveShadow = true;
  const nw5LowerLawn = new THREE.Mesh(new THREE.PlaneGeometry(138, 70), mats.courtyardGrass);
  nw5LowerLawn.rotation.x = -Math.PI / 2;
  nw5LowerLawn.position.set(330, 0.042, -433);
  nw5LowerLawn.receiveShadow = true;
  nwGroup.add(nw5UpperLawn, nw5LowerLawn);

  // Drivable Stone Rd residential access loops connecting Hubbard Rd (-585) & Hayward St (-485)
  asphaltDriveBoxes.push(
    { x: 354, y: 0.0325, z: -535, w: 72, h: 0.065, d: 8.2 },
    { x: 318, y: 0.0325, z: -556, w: 8.2, h: 0.065, d: 28 },
    { x: 330, y: 0.0325, z: -433, w: 120, h: 0.065, d: 8.2 },
    { x: 330, y: 0.0325, z: -456, w: 8.2, h: 0.065, d: 30 }
  );
  addTownhomeClusterBlock({ x: 362, z: -557, w: 44, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood V' });
  addTownhomeClusterBlock({ x: 354, z: -513, w: 48, d: 10.5, brickMat: NW_TAN_BRICK });
  addTownhomeClusterBlock({ x: 292, z: -457, w: 38, d: 10.5, brickMat: NW_TAN_BRICK });
  addTownhomeClusterBlock({ x: 368, z: -457, w: 38, d: 10.5, brickMat: NW_RED_BRICK });
  addTownhomeClusterBlock({ x: 292, z: -409, w: 36, d: 10.5, brickMat: NW_RED_BRICK });
  addTownhomeClusterBlock({ x: 368, z: -409, w: 38, d: 10.5, brickMat: NW_TAN_BRICK });
  addPlaygroundAndPicnic(330, -412);
  addNorthwoodMonument(338, -570.0, Math.PI, 'NORTHWOOD V', 'STONE RD WOODED TOWNHOMES');

  // Flush batched Northwood geometry into shared InstancedMeshes
  const addBatched = (arr, mat, receive = false) => {
    const inst = createBatchedBoxInstances(arr, mat, { castShadow: false, receiveShadow: receive });
    if (inst) nwGroup.add(inst);
  };
  addBatched(asphaltDriveBoxes, mats.asphalt, true);
  addBatched(walkwayBoxes, mats.concrete, true);
  addBatched(stripeBoxes, mats.whiteStripe, false);
  addBatched(windowBoxes, ARCH_MATS.darkGlass, false);
  addBatched(litWindowBoxes, ARCH_MATS.warmWindowGlass, false);
  addBatched(porchRoofBoxes, ARCH_MATS.limestoneLight, false);
  addBatched(woodTrimBoxes, ARCH_MATS.mahoganyWood, false);
  addBatched(porchLightBoxes, mats.porchLightMat, false);

  // Mature Michigan Oaks & Autumn Maples framing Northwood I–V courtyards & Stone Rd woods
  if (addTree) {
    const nwTrees = [
      // Northwood I–III Cram Circle courtyards
      [-58, -650, 1.2], [-14, -684, 1.25], [28, -650, 1.2], [69, -684, 1.2],
      [110, -650, 1.2], [-92, -688, 1.2], [144, -688, 1.2],
      // Northwood IV McIntyre woods
      [182, -686, 1.2], [238, -686, 1.2], [238, -612, 1.15],
      // Northwood V Stone Rd forest canopy (west of Huron Pkwy 415!)
      [304, -535, 1.25], [396, -556, 1.25], [396, -514, 1.2],
      [264, -456, 1.25], [396, -456, 1.3], [264, -410, 1.2], [396, -410, 1.25],
    ];
    for (const [tx, tz, sc] of nwTrees) {
      addTree(tx, tz, sc);
    }
  }
}

// ============================================================================
// 4. PLYMOUTH ROAD CORRIDOR — REAL SHOPS, GROCERS, RESTAURANTS & HOTELS
// ============================================================================

function buildKrogerAnchor3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 78;
  const D = 38;
  const H = 11.4;

  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), KROGER_TILTUP);
  body.position.y = H * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  const wainscot = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 2.8, D + 0.3), NW_TAN_BRICK);
  wainscot.position.y = 1.4;
  const blueBand = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 1.15, D + 0.4), mats.krogerBlue);
  blueBand.position.y = H - 0.8;
  blueBand.castShadow = false;
  g.add(body, wainscot, blueBand);

  const centerTower = new THREE.Mesh(new THREE.BoxGeometry(22.0, 14.8, 3.6), ARCH_MATS.precastWhite);
  centerTower.position.set(0, 7.4, D * 0.5 - 0.6);
  centerTower.castShadow = true;
  const shieldFrame = new THREE.Mesh(new THREE.BoxGeometry(18.5, 6.2, 0.6), mats.krogerBlue);
  shieldFrame.position.set(0, 11.2, D * 0.5 + 1.3);
  shieldFrame.castShadow = false;
  g.add(centerTower, shieldFrame);

  addGlowingSignRig(g, makeSign, 'Kroger', {
    x: 0, y: 11.2, z: D * 0.5 + 1.65, rotY: 0, w: 16.4, h: 4.4,
    bg: '#004990', fg: '#ffffff', border: '#ffffff',
    subText: 'TRAVER VILLAGE • 2641 PLYMOUTH RD',
    fontSize: 64,
  });

  for (const [vx, subLabel] of [[-21.0, 'PHARMACY • DELI'], [21.0, 'FRESH PRODUCE • PICKUP']]) {
    const vest = new THREE.Mesh(new THREE.BoxGeometry(13.5, 5.2, 3.4), ARCH_MATS.blueCurtainGlass);
    vest.position.set(vx, 2.6, D * 0.5 + 1.4);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.8, 0.3), mats.storefrontGlowMat);
    glow.position.set(vx, 2.2, D * 0.5 + 1.5);
    glow.castShadow = false;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.48, 4.4), mats.krogerBlue);
    canopy.position.set(vx, 5.35, D * 0.5 + 1.7);
    canopy.castShadow = false;
    g.add(vest, glow, canopy);

    addGlowingSignRig(g, makeSign, subLabel, {
      x: vx, y: 6.45, z: D * 0.5 + 1.45, rotY: 0, w: 12.2, h: 1.3,
      bg: '#f8fafc', fg: '#004990', border: '#004990', fontSize: 34,
    });
  }

  return g;
}

function buildPlymouthGreenCrossings3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // 4-story mixed-use wing on North side of Plymouth Rd (3425 Plymouth), facing South (+Z) onto Plymouth Rd!
  const wing = build3DArchitecturalWing({
    w: 56,
    d: 20,
    h: 18.2,
    wallMat: NW_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 11,
    baysZ: 4,
    stories: 4,
    groundHeight: 4.8,
    hasStorefront: true,
    awningColor: 0x0f766e,
    awningFaces: ['south', 'north'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  const balconyBoxes = [];
  for (let bx = -22; bx <= 22; bx += 11) {
    const shopGlow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.25), mats.storefrontGlowMat);
    shopGlow.position.set(bx, 2.2, 10.05);
    shopGlow.castShadow = false;
    g.add(shopGlow);

    for (const ly of [9.0, 13.4]) {
      balconyBoxes.push(
        { x: bx, y: ly, z: 10.85, w: 6.4, h: 0.24, d: 1.65 },
        { x: bx, y: ly + 0.58, z: 11.6, w: 6.4, h: 0.92, d: 0.1 }
      );
    }
  }
  const balcInst = createBatchedBoxInstances(balconyBoxes, ARCH_MATS.charcoalMetal, {
    castShadow: false,
    receiveShadow: false,
  });
  if (balcInst) g.add(balcInst);

  const cornerGlass = new THREE.Mesh(new THREE.BoxGeometry(10.5, 19.4, 8.5), ARCH_MATS.emeraldCurtainGlass);
  cornerGlass.position.set(-23.2, 9.7, 6.2);
  g.add(cornerGlass);

  addGlowingSignRig(g, makeSign, 'PLYMOUTH GREEN CROSSINGS', {
    x: 2.0, y: 16.4, z: 10.35, rotY: 0, w: 25.0, h: 2.2,
    bg: '#0f172a', fg: '#fde047',
    subText: '3425 PLYMOUTH RD • SHOPS, CAFES & LOFTS',
  });

  return g;
}

function buildPlumMarket3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 48;
  const D = 24;
  const H = 11.2;

  const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), PLUM_CHARCOAL_BRICK);
  base.position.y = H * 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const cedarScreen = new THREE.Mesh(new THREE.BoxGeometry(30.0, 6.8, 0.55), mats.plumCedar);
  cedarScreen.position.set(-7.2, 6.8, D * 0.5 + 0.22);
  cedarScreen.castShadow = false;
  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 2.4, D + 0.4), ARCH_MATS.limestone);
  stonePlinth.position.y = 1.2;
  g.add(cedarScreen, stonePlinth);

  const atrium = new THREE.Mesh(new THREE.BoxGeometry(17.0, 12.2, 8.0), ARCH_MATS.blueCurtainGlass);
  atrium.position.set(14.5, 6.1, D * 0.5 - 2.4);
  const marketGlow = new THREE.Mesh(new THREE.BoxGeometry(15.0, 4.6, 0.35), mats.storefrontGlowMat);
  marketGlow.position.set(14.5, 2.6, D * 0.5 + 1.65);
  marketGlow.castShadow = false;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.42, 4.2), ARCH_MATS.charcoalMetal);
  canopy.position.set(14.0, 4.85, D * 0.5 + 2.6);
  canopy.castShadow = false;
  g.add(atrium, marketGlow, canopy);

  addGlowingSignRig(g, makeSign, 'PLUM MARKET', {
    x: -7.0, y: 7.4, z: D * 0.5 + 0.65, rotY: 0, w: 20.0, h: 2.6,
    bg: '#3b0764', fg: '#fef3c7', border: '#d97706',
    subText: '3601 PLYMOUTH RD • NATURAL & ORGANIC GROCER',
  });

  return g;
}

function buildCvsPharmacy3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 28;
  const D = 20;
  const H = 9.0;

  const body = build3DArchitecturalWing({
    w: W,
    d: D,
    h: H,
    wallMat: NW_RED_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 5,
    baysZ: 4,
    stories: 1,
    groundHeight: 5.2,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(body);

  const cornerTower = new THREE.Mesh(new THREE.BoxGeometry(8.5, 10.6, 8.5), ARCH_MATS.precastWhite);
  cornerTower.position.set(W * 0.5 - 3.6, 5.3, D * 0.5 - 3.6);
  const cornerGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.2, 6.8), mats.storefrontGlowMat);
  cornerGlass.position.set(W * 0.5 - 3.2, 2.6, D * 0.5 - 3.2);
  cornerGlass.castShadow = false;
  const redCanopy = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 10.6), mats.cvsRed);
  redCanopy.position.set(W * 0.5 - 3.0, 5.35, D * 0.5 - 3.0);
  redCanopy.castShadow = false;
  g.add(cornerTower, cornerGlass, redCanopy);

  const driveCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 6.4), mats.cvsRed);
  driveCanopy.position.set(-W * 0.5 - 1.8, 4.2, 0);
  driveCanopy.castShadow = false;
  g.add(driveCanopy);

  addGlowingSignRig(g, makeSign, 'CVS pharmacy', {
    x: 2.0, y: 8.2, z: D * 0.5 + 0.55, rotY: 0, w: 16.5, h: 2.15,
    bg: '#b91c1c', fg: '#ffffff', border: '#ffffff',
    subText: '3535 PLYMOUTH RD • DRIVE-THRU PHARMACY',
  });
  addGlowingSignRig(g, makeSign, 'CVS pharmacy', {
    x: W * 0.5 + 0.55, y: 8.2, z: 1.5, rotY: Math.PI / 2, w: 13.5, h: 1.95,
    bg: '#b91c1c', fg: '#ffffff', border: '#ffffff',
  });

  return g;
}

function buildLuckyKitchenNoThaiPlaza3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 52;
  const D = 18;
  const H = 8.8;

  const shell = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), NW_TAN_BRICK);
  shell.position.y = H * 0.5;
  shell.castShadow = true;
  shell.receiveShadow = true;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.65, D + 0.6), ARCH_MATS.limestoneLight);
  cornice.position.y = H + 0.25;
  cornice.castShadow = false;
  g.add(shell, cornice);

  const bays = [
    {
      cx: -16.5, bw: 17.5, awningMat: mats.noThaiOrange,
      title: 'NO THAI!', sub: '1745 PLYMOUTH • PAD THAI & DRUNKEN NOODLES',
      bg: '#1c1917', fg: '#fb923c', border: '#f97316',
    },
    {
      cx: 1.5, bw: 17.5, awningMat: mats.luckyCrimson,
      title: 'LUCKY KITCHEN', sub: '1753 PLYMOUTH • AUTHENTIC CHINESE',
      bg: '#991b1b', fg: '#fde047', border: '#fde047',
    },
    {
      cx: 18.5, bw: 14.5, awningMat: mats.evergreenMat,
      title: 'COURTYARD SHOPS CAFE', sub: 'BOBA • ESPRESSO • BAGELS',
      bg: '#064e3b', fg: '#fef08a', border: '#34d399',
    },
  ];

  for (const bay of bays) {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(bay.bw - 0.6, 1.5, 1.2), NW_RED_BRICK);
    parapet.position.set(bay.cx, H + 0.75, D * 0.5 - 0.5);
    parapet.castShadow = false;

    const glass = new THREE.Mesh(new THREE.BoxGeometry(bay.bw - 2.2, 3.5, 0.35), mats.storefrontGlowMat);
    glass.position.set(bay.cx, 2.2, D * 0.5 + 0.08);
    glass.castShadow = false;

    const awning = new THREE.Mesh(new THREE.BoxGeometry(bay.bw - 1.2, 0.45, 1.85), bay.awningMat);
    awning.position.set(bay.cx, 4.15, D * 0.5 + 0.92);
    awning.rotation.x = 0.16;
    awning.castShadow = false;

    g.add(parapet, glass, awning);

    addGlowingSignRig(g, makeSign, bay.title, {
      x: bay.cx, y: 6.8, z: D * 0.5 + 0.3, rotY: 0, w: bay.bw - 1.4, h: 1.95,
      bg: bay.bg, fg: bay.fg, border: bay.border, subText: bay.sub,
    });
  }

  return g;
}

function buildPlymouthRestaurant3D(makeSign, {
  w = 26,
  d = 18,
  h = 9.4,
  wallMat = NW_RED_BRICK,
  awningMat = null,
  signFace = 'south',
  title = 'RESTAURANT',
  subText = '',
  signBg = '#0f172a',
  signFg = '#fde047',
  hasGablePortico = false,
} = {}) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  const body = build3DArchitecturalWing({
    w,
    d,
    h,
    wallMat,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: Math.max(3, Math.round(w / 5.5)),
    baysZ: 3,
    stories: 1,
    groundHeight: 5.0,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(body);

  const dirZ = signFace === 'north' ? -1 : 1;
  const rotY = signFace === 'north' ? Math.PI : 0;

  const glow = new THREE.Mesh(new THREE.BoxGeometry(w - 3.6, 3.3, 0.32), mats.storefrontGlowMat);
  glow.position.set(0, 2.2, dirZ * (d * 0.5 + 0.08));
  glow.castShadow = false;
  g.add(glow);

  if (awningMat) {
    const awn = new THREE.Mesh(new THREE.BoxGeometry(w - 2.4, 0.42, 1.8), awningMat);
    awn.position.set(0, 4.15, dirZ * (d * 0.5 + 0.9));
    awn.rotation.x = dirZ * 0.16;
    awn.castShadow = false;
    g.add(awn);
  }

  if (hasGablePortico) {
    const portico = createPitchedRoofMesh(8.6, 3.6, 2.2, SHINGLE_CHARCOAL, true);
    portico.position.set(0, 4.6, dirZ * (d * 0.5 + 1.4));
    g.add(portico);
    for (const px of [-3.4, 3.4]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.6, 0.75), ARCH_MATS.limestone);
      pier.position.set(px, 2.3, dirZ * (d * 0.5 + 2.6));
      pier.castShadow = false;
      g.add(pier);
    }
  }

  addGlowingSignRig(g, makeSign, title, {
    x: 0,
    y: h - 1.35,
    z: dirZ * (d * 0.5 + 0.35),
    rotY,
    w: Math.min(w - 1.8, 21.0),
    h: 2.05,
    bg: signBg,
    fg: signFg,
    subText,
  });

  return g;
}

// DoubleTree by Hilton Ann Arbor North (3600 Plymouth Rd — South Side of Plymouth Rd, Facing North -Z!)
function buildDoubleTreeHotel3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 56;
  const D = 20;
  const H = 23.6;

  const hotel = build3DArchitecturalWing({
    w: W,
    d: D,
    h: H,
    wallMat: NW_TAN_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 11,
    baysZ: 4,
    stories: 6,
    groundHeight: 4.8,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(hotel);

  const glassSpine = new THREE.Mesh(new THREE.BoxGeometry(14.5, H + 1.2, D + 0.4), ARCH_MATS.darkGlass);
  glassSpine.position.set(0, (H + 1.2) * 0.5, 0);
  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.0, 0.45), mats.storefrontGlowMat);
  lobbyGlow.position.set(0, 2.3, -D * 0.5 - 0.15);
  lobbyGlow.castShadow = false;
  g.add(glassSpine, lobbyGlow);

  // Wide Cantilevered Drive-Under Porte-Cochere Portico (-Z north toward Plymouth Rd, 4.6m clearance!)
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.65, 9.6), ARCH_MATS.precastWhite);
  porticoRoof.position.set(0, 4.95, -D * 0.5 - 4.8);
  porticoRoof.castShadow = true;
  const porticoSoffit = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.14, 7.2), mats.storefrontGlowMat);
  porticoSoffit.position.set(0, 4.58, -D * 0.5 - 4.8);
  porticoSoffit.castShadow = false;
  g.add(porticoRoof, porticoSoffit);

  for (const px of [-7.8, 7.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.65, 0.85), NW_RED_BRICK);
    col.position.set(px, 2.32, -D * 0.5 - 8.8);
    col.castShadow = false;
    g.add(col);
  }

  addGlowingSignRig(g, makeSign, 'DoubleTree by Hilton', {
    x: 0, y: H - 1.6, z: -D * 0.5 - 0.42, rotY: Math.PI, w: 24.5, h: 2.4,
    bg: '#0f172a', fg: '#fde68a', border: '#38bdf8',
    subText: '3600 PLYMOUTH RD • ANN ARBOR NORTH',
  });
  addGlowingSignRig(g, makeSign, 'DOUBLETREE GUEST DROP-OFF', {
    x: 0, y: 5.55, z: -D * 0.5 - 9.65, rotY: Math.PI, w: 14.0, h: 1.25,
    bg: '#1e293b', fg: '#ffffff', fontSize: 32,
  });

  return g;
}

function buildRedRoofInnPlus3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 48;
  const D = 17;
  const H = 9.4;

  const wing = build3DArchitecturalWing({
    w: W,
    d: D,
    h: H,
    wallMat: PLAZA_CREAM_STUCCO,
    trimMat: ARCH_MATS.charcoalMetal,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 9,
    baysZ: 3,
    stories: 3,
    groundHeight: 3.2,
    roofType: 'flat_cornice',
  });
  g.add(wing);

  const redRoof = createPitchedRoofMesh(W + 1.4, D + 1.4, 3.1, RED_ROOF_SHINGLE, false);
  redRoof.position.y = H;
  g.add(redRoof);

  const plusTower = new THREE.Mesh(new THREE.BoxGeometry(10.4, H + 3.2, D + 1.6), ARCH_MATS.charcoalMetal);
  plusTower.position.set(0, (H + 3.2) * 0.5, 0.3);
  const plusRedCap = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.85, D + 2.2), mats.cvsRed);
  plusRedCap.position.set(0, H + 3.3, 0.3);
  const porte = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.45, 4.2), mats.cvsRed);
  porte.position.set(0, 3.8, D * 0.5 + 2.2);
  porte.castShadow = false;
  g.add(plusTower, plusRedCap, porte);

  addGlowingSignRig(g, makeSign, 'Red Roof Inn PLUS+', {
    x: 0, y: H + 1.6, z: D * 0.5 + 1.2, rotY: 0, w: 19.5, h: 2.2,
    bg: '#991b1b', fg: '#ffffff', border: '#fca5a5',
    subText: '3621 PLYMOUTH RD • U OF M NORTH',
  });

  return g;
}

function buildResidenceInnNorth3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 66;
  const D = 22;
  const H = 14.8;

  const centerLodge = build3DArchitecturalWing({
    w: 22,
    d: D,
    h: H + 0.8,
    wallMat: NW_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 5,
    baysZ: 4,
    stories: 4,
    groundHeight: 4.2,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  const lodgeRoof = createPitchedRoofMesh(23.2, D + 1.2, 2.9, SHINGLE_CHARCOAL, false);
  lodgeRoof.position.y = H + 0.8;
  g.add(centerLodge, lodgeRoof);

  for (const sx of [-22, 22]) {
    const suiteWing = build3DArchitecturalWing({
      w: 22,
      d: D - 2.4,
      h: H,
      wallMat: HOTEL_WARM_SIDING,
      trimMat: NW_RED_BRICK,
      glassMat: ARCH_MATS.darkGlass,
      baysX: 5,
      baysZ: 3,
      stories: 4,
      groundHeight: 3.6,
      roofType: 'flat_cornice',
    });
    suiteWing.position.x = sx;
    const wingRoof = createPitchedRoofMesh(23.0, D - 1.2, 2.6, SHINGLE_CHARCOAL, false);
    wingRoof.position.set(sx, H, 0);
    g.add(suiteWing, wingRoof);
  }

  const canopy = createPitchedRoofMesh(11.0, 5.2, 2.1, SHINGLE_CHARCOAL, true);
  canopy.position.set(0, 4.2, D * 0.5 + 2.2);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.2, 0.35), mats.storefrontGlowMat);
  glow.position.set(0, 2.1, D * 0.5 + 0.15);
  glow.castShadow = false;
  g.add(canopy, glow);

  addGlowingSignRig(g, makeSign, 'Residence Inn • Marriott', {
    x: 0, y: 12.6, z: D * 0.5 + 0.4, rotY: 0, w: 20.5, h: 2.15,
    bg: '#7f1d1d', fg: '#fef3c7', border: '#fde68a',
    subText: '3535 GREEN CT • EXTENDED-STAY SUITES',
  });

  return g;
}

// ============================================================================
// 5. WEST OF BROADWAY CORRIDOR (LOWER TOWN / WALL ST — WEST OF BURSLEY & MUSIC)
// ============================================================================
// Places three authentic Ann Arbor landmarks along the block west of Broadway St (X = -335..-205):
// - Information Entropy Cannabis Dispensary (1115 Broadway St — converted ~1900 cream-brick
//   Northside Union / Baptist Church with castle-like square bell tower, cross-gabled slate roofs,
//   dark-framed lancet arched windows, minimalist monochrome signage & Broadway customer lot)
// - Beekman on Broadway Luxury High-Rise Apartments (1100 & 1200 Broadway — twin sleek 8- & 9-story
//   warm-brick/dark-metal towers with floor-to-ceiling glass podiums, stacked projecting balconies,
//   rooftop sky-terrace pergolas & fire-lounges, and warm evening window glow)
// - W.K. Kellogg Eye Center & Brehm Tower (1000 Wall St — 8-story blue glass curtain-wall &
//   cut-limestone medical tower, stepped clinical podium, cantilevered patient drop-off canopy,
//   crisp "KELLOGG EYE CENTER" signage, and adjacent 4-tier precast parking deck + visitor lot)

function buildInformationEntropy3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // Historic 1115 Broadway St Church Massing (local +X faces East onto Broadway St!)
  const plinthH = 1.08;
  const naveW = 20.6;
  const naveD = 12.2;
  const naveWallH = 7.7; // top of wall = plinthH + naveWallH = 8.78m

  // 1. Dark Rusticated Granite Foundation Water-Table Plinth
  const navePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(naveW + 0.4, plinthH, naveD + 0.4),
    ARCH_MATS.graniteDark
  );
  navePlinth.position.set(-0.8, plinthH * 0.5, -0.8);
  navePlinth.receiveShadow = true;
  const transPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, plinthH, 16.4),
    ARCH_MATS.graniteDark
  );
  transPlinth.position.set(-1.6, plinthH * 0.5, -0.4);
  transPlinth.receiveShadow = true;
  g.add(navePlinth, transPlinth);

  // 2. Painted Warm-Cream Historic Brick Church Nave & Cross-Gable Transept
  const naveBody = new THREE.Mesh(
    new THREE.BoxGeometry(naveW, naveWallH, naveD),
    IE_CREAM_BRICK
  );
  naveBody.position.set(-0.8, plinthH + naveWallH * 0.5, -0.8);
  naveBody.castShadow = true;
  naveBody.receiveShadow = true;

  const transeptBody = new THREE.Mesh(
    new THREE.BoxGeometry(9.4, naveWallH, 16.0),
    IE_CREAM_BRICK
  );
  transeptBody.position.set(-1.6, plinthH + naveWallH * 0.5, -0.4);
  transeptBody.castShadow = true;
  transeptBody.receiveShadow = true;
  g.add(naveBody, transeptBody);

  // Steep Dark Charcoal-Slate Cross-Gabled Roofs (non-coplanar ridge heights!)
  const wallTopY = plinthH + naveWallH;
  const mainRoof = createPitchedRoofMesh(naveW + 0.6, naveD + 0.4, 4.35, SHINGLE_CHARCOAL, true);
  mainRoof.position.set(-0.8, wallTopY, -0.8);
  const crossRoof = createPitchedRoofMesh(9.8, 16.4, 3.95, SHINGLE_CHARCOAL, false);
  crossRoof.position.set(-1.6, wallTopY, -0.4);
  g.add(mainRoof, crossRoof);

  // Cream-Brick Gable Pediment Triangles filling East, West, North & South Gable Ends
  const gableFillGeoEW = createPitchedRoofMesh(0.45, naveD - 0.1, 4.15, IE_CREAM_BRICK, true);
  gableFillGeoEW.castShadow = false;
  gableFillGeoEW.position.set(9.25, wallTopY - 0.05, -0.8);
  const gableFillWest = gableFillGeoEW.clone();
  gableFillWest.position.set(-10.85, wallTopY - 0.05, -0.8);
  g.add(gableFillGeoEW, gableFillWest);

  // 3. Prominent Castle-Like Square Central/Front Turret Bell Tower (SE Broadway Corner!)
  const twX = 7.4;
  const twZ = 4.6;
  const twSize = 5.6;
  const twH = 14.8;

  const towerPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(twSize + 0.45, plinthH + 0.15, twSize + 0.45),
    ARCH_MATS.graniteDark
  );
  towerPlinth.position.set(twX, (plinthH + 0.15) * 0.5, twZ);
  const towerShaft = new THREE.Mesh(
    new THREE.BoxGeometry(twSize, twH - plinthH, twSize),
    IE_CREAM_BRICK
  );
  towerShaft.position.set(twX, plinthH + (twH - plinthH) * 0.5, twZ);
  towerShaft.castShadow = true;
  towerShaft.receiveShadow = true;
  g.add(towerPlinth, towerShaft);

  // Steep Dark-Slate Pyramidal Turret Spire Cap inside the Crenelated Battlements
  const spireCap = new THREE.Mesh(
    new THREE.ConeGeometry(3.25, 2.95, 4),
    SHINGLE_CHARCOAL
  );
  spireCap.rotation.y = Math.PI / 4;
  spireCap.position.set(twX, twH + 1.48, twZ);
  spireCap.castShadow = true;
  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 1.25, 6),
    ARCH_MATS.darkIron
  );
  finial.position.set(twX, twH + 3.25, twZ);
  g.add(spireCap, finial);

  // Batched Cream-Brick Corner Buttresses & Castle Crenelation Merlons + Dark Trim/Window Frames
  const creamDetailBoxes = [];
  const darkTrimBoxes = [];
  const warmGlassBoxes = [];

  // 4 Corner Buttress Pilasters on the Castle Turret + String Courses
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      creamDetailBoxes.push({
        x: twX + sx * (twSize * 0.5 - 0.18),
        y: (twH + 0.95) * 0.5,
        z: twZ + sz * (twSize * 0.5 - 0.18),
        w: 0.86,
        h: twH + 0.95,
        d: 0.86,
      });
    }
  }
  darkTrimBoxes.push(
    { x: twX, y: 9.2,  z: twZ, w: twSize + 0.42, h: 0.24, d: twSize + 0.42 },
    { x: twX, y: 14.55, z: twZ, w: twSize + 0.52, h: 0.28, d: twSize + 0.52 },
    // Dark charcoal water-table & eave trim bands around nave & transept
    { x: -0.8, y: plinthH + 0.06, z: -0.8, w: naveW + 0.52, h: 0.18, d: naveD + 0.52 },
    { x: -1.6, y: plinthH + 0.06, z: -0.4, w: 9.92, h: 0.18, d: 16.52 },
    { x: -0.8, y: wallTopY - 0.12, z: -0.8, w: naveW + 0.44, h: 0.28, d: naveD + 0.44 },
    { x: -1.6, y: wallTopY - 0.12, z: -0.4, w: 9.72, h: 0.28, d: 16.32 }
  );

  // Castle Battlement Merlons crowning all 4 sides of the Turret Bell Tower (y = 14.7..15.65)
  for (const mOff of [-1.45, 0, 1.45]) {
    for (const side of [-1, 1]) {
      creamDetailBoxes.push(
        { x: twX + mOff, y: twH + 0.45, z: twZ + side * (twSize * 0.5 - 0.2), w: 0.88, h: 0.88, d: 0.46 },
        { x: twX + side * (twSize * 0.5 - 0.2), y: twH + 0.45, z: twZ + mOff, w: 0.46, h: 0.88, d: 0.88 }
      );
      darkTrimBoxes.push(
        { x: twX + mOff, y: twH + 0.93, z: twZ + side * (twSize * 0.5 - 0.2), w: 0.96, h: 0.1, d: 0.54 },
        { x: twX + side * (twSize * 0.5 - 0.2), y: twH + 0.93, z: twZ + mOff, w: 0.54, h: 0.1, d: 0.96 }
      );
    }
  }

  // Dark Louvered Belfry Openings on all 4 faces of the Turret (y = 11.8) + Lower Tower Windows
  for (const side of [-1, 1]) {
    for (const bOff of [-0.9, 0.9]) {
      darkTrimBoxes.push(
        { x: twX + side * (twSize * 0.5 + 0.04), y: 11.85, z: twZ + bOff, w: 0.14, h: 2.35, d: 1.05 },
        { x: twX + bOff, y: 11.85, z: twZ + side * (twSize * 0.5 + 0.04), w: 1.05, h: 2.35, d: 0.14 }
      );
    }
    // Warm-lit boutique lancet window on East & South faces of turret
    darkTrimBoxes.push({ x: twX + twSize * 0.5 + 0.04, y: 5.4, z: twZ, w: 0.16, h: 3.3, d: 1.55 });
    warmGlassBoxes.push({ x: twX + twSize * 0.5 + 0.08, y: 5.4, z: twZ, w: 0.12, h: 2.85, d: 1.18 });
    darkTrimBoxes.push({ x: twX, y: 5.4, z: twZ + twSize * 0.5 + 0.04, w: 1.55, h: 3.3, d: 0.16 });
    warmGlassBoxes.push({ x: twX, y: 5.4, z: twZ + twSize * 0.5 + 0.08, w: 1.18, h: 2.85, d: 0.12 });
  }

  // 4. Historic Dark-Framed Lancet / Gothic Church Windows along Nave & Transept (warm dispensary glow!)
  const addLancetWindow = (wx, wy, wz, alongZ, wSpan = 1.58, hSpan = 3.85) => {
    darkTrimBoxes.push({
      x: wx, y: wy, z: wz,
      w: alongZ ? 0.2 : wSpan + 0.34,
      h: hSpan + 0.34,
      d: alongZ ? wSpan + 0.34 : 0.2,
    });
    // Pointed/stepped lancet arch cap in dark trim
    darkTrimBoxes.push({
      x: wx, y: wy + hSpan * 0.5 + 0.28, z: wz,
      w: alongZ ? 0.22 : wSpan * 0.68,
      h: 0.48,
      d: alongZ ? wSpan * 0.68 : 0.22,
    });
    warmGlassBoxes.push({
      x: wx, y: wy, z: wz,
      w: alongZ ? 0.24 : wSpan,
      h: hSpan,
      d: alongZ ? wSpan : 0.24,
    });
    // Central vertical dark muntin & transom cross-bars
    darkTrimBoxes.push(
      {
        x: wx, y: wy, z: wz,
        w: alongZ ? 0.28 : 0.1,
        h: hSpan,
        d: alongZ ? 0.1 : 0.28,
      },
      {
        x: wx, y: wy + 0.55, z: wz,
        w: alongZ ? 0.28 : wSpan,
        h: 0.1,
        d: alongZ ? wSpan : 0.28,
      }
    );
  };

  // East Broadway Frontage Triple-Lancet Sanctuary Window Trio (above/beside main entrance)
  addLancetWindow(9.52, 5.2, -3.5, true, 1.35, 3.3);
  addLancetWindow(9.52, 5.7, -1.6, true, 1.55, 4.1);
  addLancetWindow(9.52, 5.2,  0.3, true, 1.35, 3.3);

  // West Rear Parking-Facing Triple-Lancet Trio
  addLancetWindow(-11.12, 5.0, -2.7, true, 1.35, 3.3);
  addLancetWindow(-11.12, 5.5, -0.8, true, 1.55, 4.1);
  addLancetWindow(-11.12, 5.0,  1.1, true, 1.35, 3.3);

  // North & South Nave + Transept Windows
  for (const wx of [-8.2, 4.2]) {
    addLancetWindow(wx, 4.95, -6.92, false, 1.48, 3.6);
  }
  addLancetWindow(-8.2, 4.95, 5.32, false, 1.48, 3.6);
  for (const tx of [-3.3, -0.1]) {
    addLancetWindow(tx, 5.2, -8.42, false, 1.5, 4.0);
    addLancetWindow(tx, 5.2,  7.62, false, 1.5, 4.0);
  }

  // Circular Rose / Oculus Gable Window on East Broadway Gable & South Transept Gable
  for (const [rx, ry, rz, rotY] of [[9.55, 10.45, -0.8, Math.PI / 2], [-1.6, 10.35, 7.65, 0]]) {
    const roseRim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.22, 16), ARCH_MATS.darkIron);
    roseRim.rotation.z = rotY !== 0 ? Math.PI / 2 : 0;
    roseRim.rotation.x = rotY === 0 ? Math.PI / 2 : 0;
    roseRim.position.set(rx, ry, rz);
    roseRim.castShadow = false;
    const roseGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.26, 16), mats.storefrontGlowMat);
    roseGlow.rotation.copy(roseRim.rotation);
    roseGlow.position.set(rx, ry, rz);
    roseGlow.castShadow = false;
    g.add(roseRim, roseGlow);
  }

  // 5. Accessible Boutique Dispensary Entry Portico, Masonry Steps & ADA Ramp (East Broadway Face!)
  const porchX = 10.45;
  const porchZ = -4.2;
  const landing = new THREE.Mesh(new THREE.BoxGeometry(2.3, plinthH, 4.2), ARCH_MATS.limestoneLight);
  landing.position.set(porchX, plinthH * 0.5, porchZ);
  landing.receiveShadow = true;
  g.add(landing);

  // 3 stepped masonry stairs facing East (+X) + ADA sloped concrete ramp heading South (+Z)
  for (let s = 0; s < 3; s++) {
    creamDetailBoxes.push({
      x: porchX + 1.15 + (s + 0.5) * 0.42,
      y: ((3 - s) / 3) * plinthH * 0.5,
      z: porchZ,
      w: 0.44,
      h: ((3 - s) / 3) * plinthH,
      d: 3.6,
    });
  }
  const adaRamp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 5.2), ARCH_MATS.limestoneLight);
  adaRamp.position.set(porchX + 0.15, 0.54, porchZ - 4.4);
  adaRamp.rotation.x = 0.2;
  adaRamp.castShadow = false;
  g.add(adaRamp);

  // Sleek Black-Metal Boutique Canopy, Handrails & Double Glass Vestibule Doors
  darkTrimBoxes.push(
    { x: porchX + 0.25, y: 3.95, z: porchZ, w: 2.7, h: 0.24, d: 4.5 },
    { x: 9.56, y: plinthH + 1.35, z: porchZ, w: 0.22, h: 2.7, d: 2.3 },
    // Sleek black iron handrails along stairs & ADA ramp (castShadow disabled via batch!)
    { x: porchX + 1.5, y: 1.35, z: porchZ - 1.75, w: 1.6, h: 0.06, d: 0.06 },
    { x: porchX + 1.5, y: 1.35, z: porchZ + 1.75, w: 1.6, h: 0.06, d: 0.06 },
    { x: porchX + 0.85, y: 1.25, z: porchZ - 4.3, w: 0.06, h: 0.06, d: 4.8 }
  );
  warmGlassBoxes.push(
    { x: 9.6, y: plinthH + 1.32, z: porchZ - 0.52, w: 0.26, h: 2.35, d: 0.92 },
    { x: 9.6, y: plinthH + 1.32, z: porchZ + 0.52, w: 0.26, h: 2.35, d: 0.92 },
    { x: porchX + 0.25, y: 3.8, z: porchZ, w: 2.1, h: 0.08, d: 3.6 }
  );

  // Neat perimeter foundation shrubs around the church base
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x1f5228, roughness: 0.88 });
  const shrubBoxes = [
    { x: 9.9,  y: 0.45, z: 0.2,  w: 0.95, h: 0.85, d: 3.4 },
    { x: 2.2,  y: 0.45, z: 6.1,  w: 5.4,  h: 0.82, d: 0.95 },
    { x: -7.6, y: 0.45, z: 6.1,  w: 5.8,  h: 0.82, d: 0.95 },
    { x: -7.6, y: 0.45, z: -7.7, w: 5.8,  h: 0.82, d: 0.95 },
  ];

  const creamInst = createBatchedBoxInstances(creamDetailBoxes, IE_CREAM_BRICK, { castShadow: false, receiveShadow: true });
  const darkInst = createBatchedBoxInstances(darkTrimBoxes, ARCH_MATS.darkIron, { castShadow: false, receiveShadow: false });
  const glowInst = createBatchedBoxInstances(warmGlassBoxes, mats.storefrontGlowMat, { castShadow: false, receiveShadow: false });
  const shrubInst = createBatchedBoxInstances(shrubBoxes, shrubMat, { castShadow: false, receiveShadow: true });
  if (creamInst) g.add(creamInst);
  if (darkInst) g.add(darkInst);
  if (glowInst) g.add(glowInst);
  if (shrubInst) g.add(shrubInst);

  // 6. Authentic Minimalist Monochrome Black & White "INFORMATION ENTROPY" Signage!
  addGlowingSignRig(g, makeSign, 'INFORMATION ENTROPY', {
    x: 9.72, y: 8.15, z: -0.8, rotY: Math.PI / 2, w: 11.4, h: 1.65,
    bg: '#0a0c10', fg: '#f8fafc', border: '#e2e8f0',
    subText: '1115 BROADWAY ST • ANN ARBOR CRAFT CANNABIS',
    fontSize: 38,
  });
  addGlowingSignRig(g, makeSign, 'INFORMATION ENTROPY', {
    x: -1.6, y: 8.2, z: 7.82, rotY: 0, w: 9.2, h: 1.5,
    bg: '#0a0c10', fg: '#f8fafc', border: '#cbd5e1',
    subText: '1115 BROADWAY •CUSTOMER ENTRANCE',
    fontSize: 36,
  });

  return g;
}

function buildBeekmanApartmentTower3D(makeSign, {
  w = 34,
  d = 22,
  podiumH = 7.6,
  shaftH = 20.8,
  stories = 6,
  brickMat = NW_RED_BRICK,
  panelMat = ARCH_MATS.charcoalMetal,
  accentPanelMat = ARCH_MATS.precastWhite,
  glassMat = ARCH_MATS.blueCurtainGlass,
  title = 'BEEKMAN ON BROADWAY',
  subText = '1200 BROADWAY ST • LUXURY APARTMENTS',
  courtyardFace = 'south',
  seed = 23,
} = {}) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // 1. Floor-to-Ceiling Glass Mixed-Use Retail & Double-Height Residential Lobby Podium
  const podium = buildHighRisePodium3D({
    w,
    d,
    h: podiumH,
    podiumMat: brickMat,
    accentMat: panelMat,
    trimMat: accentPanelMat,
    lobbyGlassMat: mats.storefrontGlowMat,
    retailGlassMat: glassMat,
    canopyFaces: ['east', courtyardFace],
    lobbyFace: 'east',
    soffitGlowMat: mats.porchLightMat,
    baysX: 6,
    baysZ: 4,
  });
  g.add(podium);

  // 2. Contemporary Warm-Brick, Dark-Metal & White-Panel Residential Shaft with Stacked Projecting Balconies
  const shaft = buildHighRiseTowerShaft3D({
    w: w - 1.2,
    d: d - 1.0,
    baseY: podiumH,
    shaftH,
    stories,
    primaryMat: panelMat,
    secondaryMat: brickMat,
    mullionMat: ARCH_MATS.steelMullion,
    glassMat,
    litWindowMat: mats.porchLightMat,
    balconyDeckMat: accentPanelMat,
    balconyGlassMat: ARCH_MATS.balconyGlass,
    baysX: 6,
    baysZ: 4,
    balconyStyle: 'mixed',
    seed,
  });
  g.add(shaft);

  // Crisp White Architectural Vertical Contrast Frame Panels (Beekman on Broadway signature facade articulation!)
  const whiteFrameBoxes = [];
  for (const sz of [-1, 1]) {
    whiteFrameBoxes.push(
      { x: -w * 0.24, y: podiumH + shaftH * 0.5, z: sz * ((d - 1.0) * 0.5 + 0.08), w: 4.8, h: shaftH - 0.4, d: 0.24 },
      { x: -w * 0.24, y: podiumH + shaftH - 0.15, z: sz * ((d - 1.0) * 0.5 + 0.16), w: 5.4, h: 0.45, d: 0.34 }
    );
  }
  for (const sx of [-1, 1]) {
    whiteFrameBoxes.push({
      x: sx * ((w - 1.2) * 0.5 + 0.08),
      y: podiumH + shaftH * 0.5,
      z: 0,
      w: 0.24,
      h: shaftH - 0.4,
      d: 4.6,
    });
  }
  // Additional East- & West-facing stacked projecting balcony decks overlooking Broadway & the Huron River valley!
  const ewBalconySlabs = [];
  const ewBalconyGlass = [];
  const storyH = shaftH / stories;
  for (let s = 1; s < stories; s++) {
    const fy = podiumH + s * storyH;
    for (const bz of [-4.6, 4.6]) {
      ewBalconySlabs.push({
        x: (w - 1.2) * 0.5 + 0.58,
        y: fy + 0.12,
        z: bz,
        w: 1.16,
        h: 0.22,
        d: 3.4,
      });
      ewBalconyGlass.push({
        x: (w - 1.2) * 0.5 + 1.12,
        y: fy + 0.66,
        z: bz,
        w: 0.08,
        h: 0.9,
        d: 3.36,
      });
    }
  }
  const wfInst = createBatchedBoxInstances(whiteFrameBoxes, accentPanelMat, { castShadow: false, receiveShadow: true });
  const ebSlabInst = createBatchedBoxInstances(ewBalconySlabs, accentPanelMat, { castShadow: false, receiveShadow: true });
  const ebGlassInst = createBatchedBoxInstances(ewBalconyGlass, ARCH_MATS.balconyGlass, { castShadow: false, receiveShadow: false });
  if (wfInst) g.add(wfInst);
  if (ebSlabInst) g.add(ebSlabInst);
  if (ebGlassInst) g.add(ebGlassInst);

  // 3. Rooftop Amenity Sky-Terrace Crown (Pergola Trellis, Glowing Lanterns, Fire-Pit Lounge & Penthouse!)
  const crown = buildHighRiseRooftopCrown3D({
    w: w - 1.2,
    d: d - 1.0,
    baseY: podiumH + shaftH,
    penthouseH: 3.8,
    wallMat: panelMat,
    trimMat: accentPanelMat,
    glowMat: mats.storefrontGlowMat,
    hasSkyTerrace: true,
  });
  g.add(crown);

  // Broadway-facing & Courtyard-facing illuminated residential branding signs
  addGlowingSignRig(g, makeSign, title, {
    x: w * 0.5 + 0.35,
    y: podiumH - 1.15,
    z: 0,
    rotY: Math.PI / 2,
    w: 14.5,
    h: 1.85,
    bg: '#18181b',
    fg: '#fef3c7',
    border: '#d97706',
    subText,
  });

  const cDir = courtyardFace === 'north' ? -1 : 1;
  addGlowingSignRig(g, makeSign, title, {
    x: 0,
    y: podiumH + shaftH - 1.35,
    z: cDir * ((d - 1.0) * 0.5 + 0.32),
    rotY: courtyardFace === 'north' ? Math.PI : 0,
    w: 17.5,
    h: 1.95,
    bg: '#18181b',
    fg: '#fde68a',
    border: '#f59e0b',
  });

  return g;
}

function buildKelloggEyeCenter3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // W.K. Kellogg Eye Center & 8-Story Brehm Tower (42m x 26m stepped medical complex, facing East Broadway & South Wall St!)
  const podW = 42.0;
  const podD = 26.0;
  const podH = 11.4; // 3-story cut-limestone & glass clinical podium

  // 1. Stepped 3-Story Cut-Limestone & Glass Clinical Podium
  const podiumWing = build3DArchitecturalWing({
    w: podW,
    d: podD,
    h: podH,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 8,
    baysZ: 5,
    stories: 2,
    pierWidth: 0.92,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(podiumWing);

  // Landscaped 4th-Floor Stepped Healing Garden Terrace on West Podium Setback (x = -14.5, y = podH + 0.72)
  const terraceLawn = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.14, 18.0), mats.courtyardGrass);
  terraceLawn.position.set(-14.6, podH + 0.76, 0);
  const terraceRail = new THREE.Mesh(new THREE.BoxGeometry(11.2, 1.0, 19.6), ARCH_MATS.balconyGlass);
  terraceRail.position.set(-14.6, podH + 1.15, 0);
  terraceRail.castShadow = false;
  g.add(terraceLawn, terraceRail);

  // 2. Soaring 8-Story Brehm Tower Curtain-Wall Glass & Limestone Medical Research Shaft (offset East toward Broadway!)
  const twX = 4.2;
  const twW = 30.6;
  const twD = 19.4;
  const twBaseY = podH;
  const twShaftH = 21.2; // y = 11.4 .. 32.6m (5 upper clinical/research floors above 3-story podium = 8 stories total!)
  const twTopY = twBaseY + twShaftH;

  // Full-Wall Natural-Daylight Reflective Blue Curtain-Wall Core
  const curtainCore = new THREE.Mesh(
    new THREE.BoxGeometry(twW - 0.6, twShaftH, twD - 0.6),
    ARCH_MATS.blueCurtainGlass
  );
  curtainCore.position.set(twX, twBaseY + twShaftH * 0.5, 0);
  curtainCore.castShadow = true;
  curtainCore.receiveShadow = true;
  g.add(curtainCore);

  // Vertical Glazed Atrium "Light Beacon" Spine projecting on South & East Corner
  const atriumBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, twTopY + 1.4, 7.6),
    ARCH_MATS.emeraldCurtainGlass
  );
  atriumBeacon.position.set(twX + 8.6, (twTopY + 1.4) * 0.5, podD * 0.5 - 3.2);
  atriumBeacon.castShadow = true;
  g.add(atriumBeacon);

  const limestoneBoxes = [];
  const steelBoxes = [];
  const warmLitBoxes = [];

  // Cut-Limestone End Shear-Wall Piers & Horizontal Spandrel Ribbons framing the Curtain Wall
  for (const sx of [-1, 1]) {
    limestoneBoxes.push({
      x: twX + sx * (twW * 0.5 - 0.9),
      y: twBaseY + twShaftH * 0.5,
      z: 0,
      w: 1.95,
      h: twShaftH + 0.4,
      d: twD + 0.3,
    });
  }
  limestoneBoxes.push(
    { x: twX - 7.5, y: twBaseY + twShaftH * 0.5, z: -twD * 0.5 + 0.3, w: 2.2, h: twShaftH, d: 0.75 },
    { x: twX, y: twTopY + 0.35, z: 0, w: twW + 0.9, h: 0.72, d: twD + 0.9 }
  );

  // 5 Upper Stories of Brushed-Aluminum Brise-Soleil Sun Louvers, Curtain-Wall Mullions & Lit Vision Research Labs!
  const upperFloors = 5;
  const flH = twShaftH / upperFloors;
  for (let f = 0; f < upperFloors; f++) {
    const fy = twBaseY + (f + 0.5) * flH;
    // Horizontal aluminum sunshade fins across South (+Z) & East (+X) curtain walls
    steelBoxes.push(
      { x: twX, y: fy + flH * 0.36, z: twD * 0.5 + 0.25, w: twW - 2.4, h: 0.16, d: 0.78 },
      { x: twX, y: fy + flH * 0.36, z: -twD * 0.5 - 0.2, w: twW - 2.4, h: 0.14, d: 0.55 },
      { x: twX + twW * 0.5 + 0.22, y: fy + flH * 0.36, z: 0, w: 0.65, h: 0.16, d: twD - 1.6 }
    );
    // Warm-lit interior ophthalmology clinics & Brehm diabetes labs behind the glass!
    for (let b = -2; b <= 2; b++) {
      if ((f * 7 + b + 5) % 2 === 0) {
        warmLitBoxes.push({
          x: twX + b * 4.8,
          y: fy - 0.1,
          z: (f + b) % 2 === 0 ? twD * 0.5 - 0.55 : -twD * 0.5 + 0.55,
          w: 3.9,
          h: flH * 0.68,
          d: 0.65,
        });
      }
    }
  }
  for (let mx = -12; mx <= 12; mx += 3.0) {
    steelBoxes.push(
      { x: twX + mx, y: twBaseY + twShaftH * 0.5, z: twD * 0.5 - 0.2, w: 0.12, h: twShaftH, d: 0.18 },
      { x: twX + mx, y: twBaseY + twShaftH * 0.5, z: -twD * 0.5 + 0.2, w: 0.12, h: twShaftH, d: 0.18 }
    );
  }

  // Sculpted Rooftop Mechanical Penthouse & Illuminated Michigan Medicine Crown
  const pentW = 18.6;
  const pentD = 10.8;
  const pentH = 3.2;
  const pentBody = new THREE.Mesh(
    new THREE.BoxGeometry(pentW, pentH, pentD),
    ARCH_MATS.zincPanel
  );
  pentBody.position.set(twX, twTopY + 0.65 + pentH * 0.5, -0.8);
  pentBody.castShadow = true;
  const crownRibbon = new THREE.Mesh(
    new THREE.BoxGeometry(pentW + 0.3, 0.56, pentD + 0.3),
    mats.storefrontGlowMat
  );
  crownRibbon.position.set(twX, twTopY + pentH + 0.1, -0.8);
  crownRibbon.castShadow = false;
  limestoneBoxes.push({
    x: twX, y: twTopY + pentH + 0.62, z: -0.8, w: pentW + 1.0, h: 0.36, d: pentD + 1.0,
  });
  g.add(pentBody, crownRibbon);

  for (const cx of [-4.5, 4.5]) {
    steelBoxes.push({ x: twX + cx, y: twTopY + pentH + 1.45, z: -0.8, w: 2.6, h: 1.3, d: 2.2 });
  }

  // 3. Wide Cantilevered Patient Drop-Off Canopy (Porte-Cochere on South Wall St Approach, 4.8m drive-under clearance!)
  const canX = 4.5;
  const canZ = podD * 0.5 + 4.4; // projects 8.8m south of podium (+Z)
  const canW = 19.0;
  const canD = 8.8;
  const canopyDeck = new THREE.Mesh(
    new THREE.BoxGeometry(canW, 0.62, canD),
    ARCH_MATS.charcoalMetal
  );
  canopyDeck.position.set(canX, 5.05, canZ);
  canopyDeck.castShadow = true;
  const canopyTrim = new THREE.Mesh(
    new THREE.BoxGeometry(canW + 0.35, 0.24, canD + 0.35),
    ARCH_MATS.precastWhite
  );
  canopyTrim.position.set(canX, 5.42, canZ);
  canopyTrim.castShadow = false;
  g.add(canopyDeck, canopyTrim);

  // Warm recessed soffit light bays + automatic glass vestibule doors + outer support columns (clear of drive-thru lane!)
  for (const lx of [-5.6, 0, 5.6]) {
    warmLitBoxes.push({ x: canX + lx, y: 4.71, z: canZ, w: 3.8, h: 0.08, d: 5.8 });
  }
  warmLitBoxes.push({ x: canX, y: 2.15, z: podD * 0.5 + 0.16, w: 12.6, h: 3.6, d: 0.34 });
  for (const px of [-8.2, 8.2]) {
    limestoneBoxes.push({ x: canX + px, y: 0.55, z: canZ + 3.6, w: 0.88, h: 1.1, d: 0.88 });
    steelBoxes.push({ x: canX + px, y: 2.9, z: canZ + 3.6, w: 0.42, h: 3.7, d: 0.42 });
  }

  // Secondary East Broadway Pedestrian Canopy
  const eastCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.42, 11.6), ARCH_MATS.charcoalMetal);
  eastCanopy.position.set(podW * 0.5 + 1.55, 4.45, 2.0);
  eastCanopy.castShadow = false;
  warmLitBoxes.push({ x: podW * 0.5 + 0.14, y: 2.1, z: 2.0, w: 0.3, h: 3.4, d: 9.2 });
  g.add(eastCanopy);

  const limeInst = createBatchedBoxInstances(limestoneBoxes, ARCH_MATS.limestoneLight, { castShadow: false, receiveShadow: true });
  const steelInst = createBatchedBoxInstances(steelBoxes, ARCH_MATS.steelMullion, { castShadow: false, receiveShadow: false });
  const litInst = createBatchedBoxInstances(warmLitBoxes, mats.storefrontGlowMat, { castShadow: false, receiveShadow: false });
  if (limeInst) g.add(limeInst);
  if (steelInst) g.add(steelInst);
  if (litInst) g.add(litInst);

  // 4. Crisp "KELLOGG EYE CENTER" Michigan Medicine Signage (South Wall St + East Broadway Elevations!)
  addGlowingSignRig(g, makeSign, 'KELLOGG EYE CENTER', {
    x: twX, y: twTopY - 1.5, z: twD * 0.5 + 0.48, rotY: 0, w: 22.5, h: 2.35,
    bg: '#00274c', fg: '#ffcb05', border: '#38bdf8',
    subText: 'W.K. KELLOGG EYE CENTER • BREHM TOWER • MICHIGAN MEDICINE',
  });
  addGlowingSignRig(g, makeSign, 'KELLOGG EYE CENTER', {
    x: twX + twW * 0.5 + 0.45, y: twTopY - 1.5, z: 0, rotY: Math.PI / 2, w: 17.2, h: 2.15,
    bg: '#00274c', fg: '#ffcb05', border: '#38bdf8',
    subText: 'MICHIGAN MEDICINE • OPHTHALMOLOGY',
  });
  addGlowingSignRig(g, makeSign, 'PATIENT DROP-OFF • EYE CLINIC', {
    x: canX, y: 5.95, z: canZ + canD * 0.5 + 0.12, rotY: 0, w: 14.5, h: 1.25,
    bg: '#00274c', fg: '#ffffff', border: '#ffcb05', fontSize: 32,
  });

  return g;
}

function buildKelloggParkingDeck3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 26.0;
  const D = 34.0;
  const H = 14.6; // 4-tier open precast concrete medical parking structure
  const tiers = 4;
  const tierH = H / tiers;

  // Shadowed interior open-deck structural core
  const darkCore = new THREE.Mesh(
    new THREE.BoxGeometry(W - 1.2, H - 0.5, D - 1.2),
    ARCH_MATS.graniteDark
  );
  darkCore.position.y = (H - 0.5) * 0.5;
  darkCore.castShadow = true;
  darkCore.receiveShadow = true;
  g.add(darkCore);

  const precastBoxes = [];
  const steelBoxes = [];
  const lightBoxes = [];

  // 4 Tiers of Precast White Horizontal Spandrel Guardwalls & Perimeter Columns
  for (let t = 1; t <= tiers; t++) {
    const ty = t * tierH - 0.55;
    for (const sz of [-1, 1]) {
      precastBoxes.push({ x: 0, y: ty, z: sz * (D * 0.5 - 0.25), w: W + 0.2, h: 1.18, d: 0.55 });
      steelBoxes.push({ x: 0, y: ty + 0.88, z: sz * (D * 0.5 - 0.22), w: W - 0.6, h: 0.14, d: 0.12 });
    }
    for (const sx of [-1, 1]) {
      precastBoxes.push({ x: sx * (W * 0.5 - 0.25), y: ty, z: 0, w: 0.55, h: 1.18, d: D + 0.2 });
      steelBoxes.push({ x: sx * (W * 0.5 - 0.22), y: ty + 0.88, z: 0, w: 0.12, h: 0.14, d: D - 0.6 });
    }
    // Warm ceiling deck strip lights visible inside the open bays at twilight
    lightBoxes.push({ x: 0, y: ty - 0.62, z: 0, w: W - 1.0, h: 0.12, d: D - 1.0 });
  }

  for (let pz = -D * 0.5 + 1.0; pz <= D * 0.5 - 0.9; pz += 6.4) {
    for (const sx of [-1, 1]) {
      precastBoxes.push({ x: sx * (W * 0.5 - 0.24), y: H * 0.5, z: pz, w: 0.85, h: H, d: 1.05 });
    }
  }
  for (let px = -W * 0.5 + 1.0; px <= W * 0.5 - 0.9; px += 6.0) {
    for (const sz of [-1, 1]) {
      precastBoxes.push({ x: px, y: H * 0.5, z: sz * (D * 0.5 - 0.24), w: 1.05, h: H, d: 0.85 });
    }
  }

  // Glazed Brick & Curtain-Glass Stair/Elevator Tower at SE Corner (facing Kellogg Eye Center!)
  const stairTower = new THREE.Mesh(new THREE.BoxGeometry(5.8, H + 2.4, 5.8), UMTRI_MOD_BRICK);
  stairTower.position.set(W * 0.5 - 2.3, (H + 2.4) * 0.5, D * 0.5 - 2.3);
  stairTower.castShadow = true;
  const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(3.4, H + 1.2, 3.4), ARCH_MATS.blueCurtainGlass);
  stairGlass.position.set(W * 0.5 - 1.8, (H + 1.2) * 0.5, D * 0.5 - 1.8);
  const stairCap = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.38, 6.3), ARCH_MATS.precastWhite);
  stairCap.position.set(W * 0.5 - 2.3, H + 2.55, D * 0.5 - 2.3);
  g.add(stairTower, stairGlass, stairCap);

  // Ground-Level Vehicle Entry Portal on South Face (+Z) + Rooftop Deck Light Poles
  const entryVoid = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.2, 0.8), ARCH_MATS.darkIron);
  entryVoid.position.set(-2.5, 1.6, D * 0.5 - 0.2);
  g.add(entryVoid);

  for (const [lx, lz] of [[-8.5, -10.0], [8.5, -10.0], [-8.5, 10.0]]) {
    steelBoxes.push({ x: lx, y: H + 1.8, z: lz, w: 0.18, h: 3.6, d: 0.18 });
    lightBoxes.push({ x: lx, y: H + 3.55, z: lz, w: 0.85, h: 0.16, d: 0.42 });
  }

  const preInst = createBatchedBoxInstances(precastBoxes, ARCH_MATS.precastWhite, { castShadow: false, receiveShadow: true });
  const stlInst = createBatchedBoxInstances(steelBoxes, ARCH_MATS.steelMullion, { castShadow: false, receiveShadow: false });
  const lgtInst = createBatchedBoxInstances(lightBoxes, mats.porchLightMat, { castShadow: false, receiveShadow: false });
  if (preInst) g.add(preInst);
  if (stlInst) g.add(stlInst);
  if (lgtInst) g.add(lgtInst);

  addGlowingSignRig(g, makeSign, 'KELLOGG EYE PATIENT PARKING', {
    x: -2.5, y: 3.85, z: D * 0.5 + 0.22, rotY: 0, w: 13.8, h: 1.35,
    bg: '#00274c', fg: '#ffcb05', border: '#ffffff',
    subText: 'WALL ST STRUCTURE • CLEARANCE 8 FT 2 IN',
    fontSize: 32,
  });

  return g;
}

function buildWestOfBroadwayDistrict3D({
  worldGroup,
  placeLandmark3D,
  makeSign,
  addTree,
}) {
  const mats = getSharedExpansionMats();
  const westGroup = new THREE.Group();
  worldGroup.add(westGroup);

  // Manicured greenbelt lawn spanning the West-of-Broadway block (X = -321..-219, Z = -701..-394)
  const blockLawn = new THREE.Mesh(new THREE.PlaneGeometry(102.0, 307.0), mats.courtyardGrass);
  blockLawn.rotation.x = -Math.PI / 2;
  blockLawn.position.set(-270.0, 0.041, -547.5);
  blockLawn.receiveShadow = true;
  westGroup.add(blockLawn);

  // 1. INFORMATION ENTROPY CANNABIS DISPENSARY (1115 Broadway St — North Zone of Block)
  placeLandmark3D(buildInformationEntropy3D(makeSign), {
    x: -252.0,
    z: -666.0,
    w: 24.0,
    d: 18.0,
    h: 16.5,
    label: 'Information Entropy',
    minimapColor: '#e2e8f0',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  // 2. LUXURY HIGH-RISE APARTMENTS — BEEKMAN ON BROADWAY (2 Towers, Mid Block West of Bursley!)
  placeLandmark3D(
    buildBeekmanApartmentTower3D(makeSign, {
      w: 34.0,
      d: 22.0,
      podiumH: 7.6,
      shaftH: 20.4,
      stories: 6,
      brickMat: NW_RED_BRICK,
      panelMat: ARCH_MATS.charcoalMetal,
      accentPanelMat: ARCH_MATS.precastWhite,
      glassMat: ARCH_MATS.blueCurtainGlass,
      title: 'BEEKMAN ON BROADWAY',
      subText: '1200 BROADWAY ST • PHASE I RESIDENCES',
      courtyardFace: 'south',
      seed: 23,
    }),
    {
      x: -248.0,
      z: -598.0,
      w: 34.0,
      d: 22.0,
      h: 31.8,
      label: 'Beekman on Broadway',
      minimapColor: '#c2410c',
      plazaPad: 1.6,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildBeekmanApartmentTower3D(makeSign, {
      w: 34.0,
      d: 22.0,
      podiumH: 7.8,
      shaftH: 23.4,
      stories: 7,
      brickMat: UMTRI_MOD_BRICK,
      panelMat: ARCH_MATS.zincPanel,
      accentPanelMat: ARCH_MATS.limestoneLight,
      glassMat: ARCH_MATS.emeraldCurtainGlass,
      title: 'BEEKMAN SOUTH • 1100 BROADWAY',
      subText: '1100 BROADWAY ST • LUXURY HIGH-RISE LOFTS',
      courtyardFace: 'north',
      seed: 41,
    }),
    {
      x: -248.0,
      z: -538.0,
      w: 34.0,
      d: 22.0,
      h: 35.0,
      label: 'Beekman South Tower',
      minimapColor: '#d97706',
      plazaPad: 1.6,
      brickPlaza: true,
    }
  );

  // 3. W.K. KELLOGG EYE CENTER & BREHM TOWER + ADJACENT MEDICAL PARKING STRUCTURE (South Zone West of Music!)
  placeLandmark3D(buildKelloggEyeCenter3D(makeSign), {
    x: -248.0,
    z: -454.0,
    w: 42.0,
    d: 26.0,
    h: 35.5,
    label: 'Kellogg Eye Center',
    minimapColor: '#0284c7',
    plazaPad: 1.8,
  });

  placeLandmark3D(buildKelloggParkingDeck3D(makeSign), {
    x: -297.0,
    z: -454.0,
    w: 26.0,
    d: 34.0,
    h: 15.2,
    label: 'Kellogg Eye Parking Deck',
    minimapColor: '#64748b',
    plazaPad: 1.4,
  });

  // --- Non-Overlapping Paved Driveways, Parking Lots, Motor Courts, Walkways & Site Details ---
  const asphaltRects = [
    // (A) Information Entropy (1115 Broadway) Broadway Driveway & Customer Parking Court
    { x: -223.5, z: -643.0, w: 12.0, d: 8.2 },  // East driveway apron to Broadway St (-205)
    { x: -268.5, z: -643.0, w: 78.0, d: 16.0 }, // South customer parking bay (x = -307.5..-229.5, z = -651..-635)
    { x: -292.0, z: -669.5, w: 31.0, d: 37.0 }, // West customer parking court (x = -307.5..-276.5, z = -688..-651)
    // (B) Beekman on Broadway Central Drop-Off Motor Court + West Resident Lot
    { x: -223.5, z: -568.0, w: 12.0, d: 10.0 }, // Broadway motor-court entrance apron
    { x: -245.5, z: -568.0, w: 32.0, d: 28.0 }, // Central circular motor court between North & South Towers
    { x: -297.0, z: -568.0, w: 32.0, d: 82.0 }, // West resident surface lot (x = -313..-281, z = -609..-527)
    { x: -317.5, z: -568.0, w: 9.0,  d: 8.6 },  // West resident exit apron to Maiden Ln (-335)
    // (C) Kellogg Eye Center Patient Drop-Off Loop (under cantilevered canopy at z=-436.8!) & Visitor Surface Lot
    { x: -222.0, z: -428.0, w: 10.0, d: 9.0 },  // East patient drop-off apron off Broadway St
    { x: -269.0, z: -417.0, w: 84.0, d: 34.0 }, // Unified patient drop-off loop & visitor parking lot (x = -311..-227, z = -434..-400)
    { x: -243.5, z: -437.0, w: 28.0, d: 6.0 },  // Drive-under porte-cochere lane right beneath canopy!
    { x: -276.5, z: -452.5, w: 14.0, d: 37.0 }, // Service & garage link aisle between Eye Center and Parking Deck (meets z=-434 flush!)
    { x: -269.0, z: -396.5, w: 10.0, d: 7.0 },  // South exit driveway apron onto Wall St (-380)
  ];
  const asphaltInst = createBatchedBoxInstances(
    asphaltRects.map((r) => ({ x: r.x, y: 0.034, z: r.z, w: r.w, h: 0.068, d: r.d })),
    mats.asphalt,
    { castShadow: false, receiveShadow: true }
  );
  if (asphaltInst) westGroup.add(asphaltInst);

  // Concrete Pedestrian Walkways, Beekman Motor-Court Island & Monument Plinths
  const concreteBoxes = [
    // Information Entropy Broadway sidewalk link to front church steps
    { x: -229.0, y: 0.05, z: -670.2, w: 21.0, h: 0.1, d: 3.2 },
    // Beekman Central Courtyard Promenade linking Motor Court to West Resident Lot
    { x: -269.5, y: 0.05, z: -568.0, w: 16.0, h: 0.1, d: 18.0 },
    // Kellogg Eye Center Pedestrian Walkway from Parking Deck SE Stair Tower to Eye Center Lobby
    { x: -275.5, y: 0.055, z: -437.5, w: 12.0, h: 0.11, d: 3.4 },
  ];
  const concreteInst = createBatchedBoxInstances(concreteBoxes, mats.concrete, {
    castShadow: false,
    receiveShadow: true,
  });
  if (concreteInst) westGroup.add(concreteInst);

  // Beekman Motor-Court Circular Landscaped Centerpiece Island (at -244, -568)
  const courtCurb = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.6, 0.18, 24), ARCH_MATS.limestoneLight);
  courtCurb.position.set(-244.0, 0.12, -568.0);
  const courtTurf = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.9, 0.2, 24), mats.courtyardGrass);
  courtTurf.position.set(-244.0, 0.14, -568.0);
  westGroup.add(courtCurb, courtTurf);

  // Batched White Parking Stall Stripes & Crosswalks across Information Entropy, Beekman & Kellogg Lots
  const whiteStripes = [];
  const yellowStripes = [];
  const steelProps = [];

  // Information Entropy South & West Customer Stalls
  for (let x = -303.6; x <= -237.6; x += 4.4) {
    whiteStripes.push({ x, y: 0.088, z: -647.5, w: 0.16, h: 0.03, d: 4.8 });
  }
  for (let z = -684.0; z <= -657.6; z += 4.4) {
    whiteStripes.push({ x: -302.5, y: 0.088, z, w: 4.8, h: 0.03, d: 0.16 });
  }

  // Beekman West Resident Parking Stalls
  for (let z = -604.0; z <= -532.0; z += 4.5) {
    if (Math.abs(z - (-568.0)) < 6.0) continue;
    whiteStripes.push(
      { x: -308.2, y: 0.088, z, w: 4.8, h: 0.03, d: 0.16 },
      { x: -285.8, y: 0.088, z, w: 4.8, h: 0.03, d: 0.16 }
    );
  }

  // Kellogg Eye Center Visitor Surface Lot Stalls & Canopy Crosswalk
  for (let x = -305.0; x <= -234.6; x += 4.4) {
    if (Math.abs(x - (-269.0)) < 5.5 || Math.abs(x - (-243.5)) < 4.8) continue;
    whiteStripes.push(
      { x, y: 0.088, z: -421.5, w: 0.16, h: 0.03, d: 4.8 },
      { x, y: 0.088, z: -404.5, w: 0.16, h: 0.03, d: 4.8 }
    );
  }
  // Zebra crosswalk from Kellogg Visitor Lot across drop-off lane to Cantilevered Patient Canopy
  for (let i = -2; i <= 2; i++) {
    whiteStripes.push({ x: -243.5 + i * 0.78, y: 0.089, z: -431.5, w: 0.38, h: 0.03, d: 3.6 });
  }
  yellowStripes.push({ x: -243.5, y: 0.089, z: -439.6, w: 18.0, h: 0.03, d: 0.24 });

  // Galvanized Bike Racks outside Information Entropy, Beekman Courtyard & Kellogg Eye Center
  for (const [bx, bz] of [[-238.5, -655.2], [-265.0, -561.5], [-265.0, -574.5], [-229.5, -439.5]]) {
    for (let k = -1; k <= 1; k++) {
      steelProps.push(
        { x: bx + k * 0.75, y: 0.45, z: bz - 0.32, w: 0.07, h: 0.76, d: 0.07 },
        { x: bx + k * 0.75, y: 0.45, z: bz + 0.32, w: 0.07, h: 0.76, d: 0.07 },
        { x: bx + k * 0.75, y: 0.82, z: bz, w: 0.07, h: 0.07, d: 0.72 }
      );
    }
  }

  const wsInst = createBatchedBoxInstances(whiteStripes, mats.whiteStripe, { castShadow: false, receiveShadow: false });
  const ysInst = createBatchedBoxInstances(yellowStripes, mats.yellowStripe, { castShadow: false, receiveShadow: false });
  const spInst = createBatchedBoxInstances(steelProps, ARCH_MATS.steelMullion, { castShadow: false, receiveShadow: false });
  if (wsInst) westGroup.add(wsInst);
  if (ysInst) westGroup.add(ysInst);
  if (spInst) westGroup.add(spInst);

  // Roadside Boutique & Campus Wayfinding Monument Signs along Broadway St & Wall St
  const addMonumentSign = (mx, mz, rotY, title, subText, bg, fg, baseMat = ARCH_MATS.graniteDark) => {
    const m = new THREE.Group();
    m.position.set(mx, 0, mz);
    m.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.78, 0.76), baseMat);
    base.position.y = 0.39;
    base.castShadow = false;
    m.add(base);
    addGlowingSignRig(m, makeSign, title, {
      x: 0, y: 1.48, z: 0, rotY: 0, w: 5.2, h: 1.18,
      bg, fg, border: fg, subText, fontSize: 34,
    });
    westGroup.add(m);
  };

  addMonumentSign(
    -222.5, -654.0, Math.PI / 2,
    'INFORMATION ENTROPY', '1115 BROADWAY • CUSTOMER PARKING',
    '#0a0c10', '#f8fafc'
  );
  addMonumentSign(
    -222.5, -580.5, Math.PI / 2,
    'BEEKMAN ON BROADWAY', '1100–1200 BROADWAY LUXURY LIVING',
    '#18181b', '#fde68a', NW_RED_BRICK
  );
  addMonumentSign(
    -256.0, -396.5, 0,
    'KELLOGG EYE CENTER', '1000 WALL ST • PATIENT & VISITOR ENTRY',
    '#00274c', '#ffcb05', ARCH_MATS.limestone
  );

  // Mature Landscaping Trees framing Lower Town Broadway & Wall St greenbelts (batched globally!)
  if (addTree) {
    const westTrees = [
      [-224, -688, 1.15], [-274, -692, 1.2], [-314, -692, 1.15],
      [-244, -568, 1.05], [-274, -561, 1.05], [-274, -575, 1.05],
      [-316, -616, 1.2],  [-316, -520, 1.2],  [-223, -518, 1.1],
      [-223, -482, 1.15], [-316, -484, 1.2],  [-316, -404, 1.15],
      [-224, -402, 1.15],
    ];
    for (const [tx, tz, sc] of westTrees) {
      addTree(tx, tz, sc);
    }
  }
}

// ============================================================================
// MASTER ENTRY POINT — ASSEMBLES ALL REALIGNED NORTH CAMPUS EXPANSIONS
// ============================================================================
export function buildNorthCampusExpansion3D({
  worldGroup,
  placeLandmark3D,
  colliders,
  mapBuildings,
  props,
  animated,
  makeLabelTexture,
  addTree,
  registerCircleCollider,
}) {
  const mats = getSharedExpansionMats();
  const grounds = new THREE.Group();
  worldGroup.add(grounds);

  // --------------------------------------------------------------------------
  // 1. MCITY (2905 Baxter Rd — East of Huron Pkwy 415, West of Green Rd 565)
  // --------------------------------------------------------------------------
  buildMcityFacility3D({
    worldGroup,
    colliders,
    mapBuildings,
    props,
    animated,
    makeSign: makeLabelTexture,
    registerCircleCollider,
  });

  // --------------------------------------------------------------------------
  // 2. UMTRI (2901 Baxter Rd — Together in the Same Block as NCRC, West of Huron Pkwy!)
  // --------------------------------------------------------------------------
  placeLandmark3D(buildUmtriComplex3D(makeLabelTexture), {
    x: 356,
    z: -616,
    w: 54,
    d: 21,
    h: 13.5,
    label: 'UMTRI',
    minimapColor: '#b45309',
    plazaPad: 1.8,
  });

  // --------------------------------------------------------------------------
  // 3. NORTHWOOD I–V STUDENT APARTMENTS & WOODED TOWNHOMES
  // --------------------------------------------------------------------------
  buildNorthwoodHousing3D({
    worldGroup,
    colliders,
    mapBuildings,
    makeSign: makeLabelTexture,
    addTree,
  });

  // --------------------------------------------------------------------------
  // 3B. WEST OF BROADWAY — INFORMATION ENTROPY, BEEKMAN TOWERS & KELLOGG EYE CENTER
  // --------------------------------------------------------------------------
  buildWestOfBroadwayDistrict3D({
    worldGroup,
    placeLandmark3D,
    makeSign: makeLabelTexture,
    addTree,
  });

  // --------------------------------------------------------------------------
  // 4. PLYMOUTH ROAD CORRIDOR — REAL ADDRESS ORDER & NORTH/SOUTH SIDES
  // --------------------------------------------------------------------------
  // (A) 1745–1753 Plymouth Rd (North Side at Upland/Murfin): Lucky Kitchen & No Thai!
  placeLandmark3D(buildLuckyKitchenNoThaiPlaza3D(makeLabelTexture), {
    x: -157.5,
    z: -766,
    w: 52,
    d: 18,
    h: 9.2,
    label: 'Lucky Kitchen & No Thai! Plaza',
    minimapColor: '#ea580c',
    plazaPad: 1.4,
    brickPlaza: true,
  });

  // (B) 2000 Commonwealth Blvd (Just North off Plymouth Rd): Carson's American Bistro
  placeLandmark3D(
    buildPlymouthRestaurant3D(makeLabelTexture, {
      w: 32,
      d: 19,
      h: 10.2,
      wallMat: NW_RED_BRICK,
      awningMat: mats.luckyCrimson,
      signFace: 'north',
      title: "CARSON'S AMERICAN BISTRO",
      subText: '2000 COMMONWEALTH BLVD • STEAKS & PATIO',
      signBg: '#450a0a',
      signFg: '#fde68a',
      hasGablePortico: true,
    }),
    {
      x: 42,
      z: -812,
      w: 32,
      d: 19,
      h: 10.2,
      label: "Carson's American Bistro",
      minimapColor: '#991b1b',
      plazaPad: 1.4,
      brickPlaza: true,
    }
  );

  // (C) 2641 Plymouth Rd (North Side West of Nixon Rd): Kroger — Traver Village
  placeLandmark3D(buildKrogerAnchor3D(makeLabelTexture), {
    x: 186,
    z: -804,
    w: 78,
    d: 38,
    h: 12.2,
    label: 'Kroger',
    minimapColor: '#1d4ed8',
    plazaPad: 1.8,
  });

  // (D) 2721 & 2771 Plymouth Rd (North Side East of Nixon Rd, opposite NCRC): Rappourt & Evergreen
  placeLandmark3D(
    buildPlymouthRestaurant3D(makeLabelTexture, {
      w: 24,
      d: 18,
      h: 9.5,
      wallMat: PLUM_CHARCOAL_BRICK,
      awningMat: mats.plumCedar,
      signFace: 'south',
      title: 'RAPPOURT • TAPROOM',
      subText: '2721 PLYMOUTH RD • CRAFT BEER & GASTROPUB',
      signBg: '#1e293b',
      signFg: '#fbbf24',
    }),
    {
      x: 310,
      z: -766,
      w: 24,
      d: 18,
      h: 9.5,
      label: 'Rappourt',
      minimapColor: '#d97706',
      plazaPad: 1.2,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildPlymouthRestaurant3D(makeLabelTexture, {
      w: 26,
      d: 18,
      h: 9.4,
      wallMat: NW_TAN_BRICK,
      awningMat: mats.evergreenMat,
      signFace: 'south',
      title: 'EVERGREEN RESTAURANT',
      subText: '2771 PLYMOUTH RD • SZECHUAN & MANDARIN',
      signBg: '#064e3b',
      signFg: '#fde047',
    }),
    {
      x: 346,
      z: -766,
      w: 26,
      d: 18,
      h: 9.4,
      label: 'Evergreen Restaurant',
      minimapColor: '#15803d',
      plazaPad: 1.2,
      brickPlaza: true,
    }
  );

  // (E) 3425 & 3535 Plymouth Rd + 3535 Green Ct (North Side between Huron Pkwy & Green Rd)
  placeLandmark3D(buildPlymouthGreenCrossings3D(makeLabelTexture), {
    x: 466,
    z: -764,
    w: 56,
    d: 20,
    h: 18.5,
    label: 'Plymouth Green Crossings',
    minimapColor: '#0f766e',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  placeLandmark3D(buildCvsPharmacy3D(makeLabelTexture), {
    x: 530,
    z: -762,
    w: 28,
    d: 20,
    h: 9.4,
    label: 'CVS Pharmacy',
    minimapColor: '#dc2626',
    plazaPad: 1.4,
  });

  placeLandmark3D(buildResidenceInnNorth3D(makeLabelTexture), {
    x: 494,
    z: -816,
    w: 66,
    d: 22,
    h: 16.2,
    label: 'Residence Inn Ann Arbor North',
    minimapColor: '#b45309',
    plazaPad: 1.5,
  });

  // (F) 3601, 3611 & 3621 Plymouth Rd (North Side East of Green Rd)
  placeLandmark3D(buildPlumMarket3D(makeLabelTexture), {
    x: 608,
    z: -766,
    w: 48,
    d: 24,
    h: 11.5,
    label: 'Plum Market',
    minimapColor: '#7e22ce',
    plazaPad: 1.6,
  });

  placeLandmark3D(
    buildPlymouthRestaurant3D(makeLabelTexture, {
      w: 24,
      d: 16,
      h: 8.8,
      wallMat: PLAZA_CREAM_STUCCO,
      awningMat: mats.paneraOlive,
      signFace: 'south',
      title: 'Panera BREAD',
      subText: '3611 PLYMOUTH RD • BAKERY & CAFE',
      signBg: '#3f4d2e',
      signFg: '#fef3c7',
    }),
    {
      x: 662,
      z: -762,
      w: 24,
      d: 16,
      h: 8.8,
      label: 'Panera Bread',
      minimapColor: '#65a30d',
      plazaPad: 1.2,
      brickPlaza: true,
    }
  );

  placeLandmark3D(buildRedRoofInnPlus3D(makeLabelTexture), {
    x: 632,
    z: -822,
    w: 48,
    d: 17,
    h: 10.6,
    label: 'Red Roof Inn PLUS+',
    minimapColor: '#dc2626',
    plazaPad: 1.2,
  });

  // (G) 3600 Plymouth Rd (Even Address = South Side of Plymouth Rd East of Green Rd!): DoubleTree
  placeLandmark3D(buildDoubleTreeHotel3D(makeLabelTexture), {
    x: 630,
    z: -636,
    w: 56,
    d: 20,
    h: 23.8,
    label: 'DoubleTree by Hilton Ann Arbor North',
    minimapColor: '#0284c7',
    plazaPad: 1.5,
  });

  // --------------------------------------------------------------------------
  // 5. BATCHED DRIVABLE PARKING LOTS, STRIPES, KROGER CART CORRALS & TREES
  // --------------------------------------------------------------------------
  const lotPads = [
    // Shared NCRC & UMTRI Research Campus Parking Lot (between NCRC -678 and UMTRI -616)
    { x: 338.0,  z: -647.0, w: 96.0, d: 17.0 },
    // Lucky Kitchen & No Thai! Courtyard Shops Bay
    { x: -157.5, z: -742.0, w: 56.0, d: 23.0 },
    // Carson's American Bistro Commonwealth Bay
    { x: 42.0,   z: -832.0, w: 40.0, d: 15.0 },
    // Kroger Traver Village Large Customer Parking Lot (92m x 51m!)
    { x: 186.0,  z: -756.0, w: 92.0, d: 51.0 },
    // Rappourt & Evergreen Plymouth Rd Mall Shared Bay
    { x: 330.0,  z: -742.0, w: 76.0, d: 23.0 },
    // Plymouth Green Crossings & CVS Front Plaza Lots
    { x: 466.0,  z: -741.0, w: 58.0, d: 20.0 },
    { x: 530.0,  z: -740.0, w: 36.0, d: 19.0 },
    // Residence Inn Green Ct Guest Lot
    { x: 494.0,  z: -793.0, w: 72.0, d: 17.0 },
    // Plum Market & Panera Bread Customer Lots
    { x: 608.0,  z: -741.0, w: 54.0, d: 21.0 },
    { x: 662.0,  z: -741.0, w: 28.0, d: 21.0 },
    // Red Roof Inn PLUS+ Exterior Motel Lot
    { x: 632.0,  z: -799.0, w: 54.0, d: 21.0 },
    // DoubleTree Porte-Cochere Drop-Off Loop & Front Hotel Lot (facing North onto Plymouth Rd!)
    { x: 630.0,  z: -674.0, w: 66.0, d: 50.0 },
  ];

  const lotBoxes = lotPads.map((p) => ({
    x: p.x, y: 0.0325, z: p.z, w: p.w, h: 0.065, d: p.d,
  }));
  const lotInst = createBatchedBoxInstances(lotBoxes, mats.asphalt, {
    castShadow: false,
    receiveShadow: true,
  });
  if (lotInst) grounds.add(lotInst);

  // Batched White Stall Dividing Lines across ALL new parking lots (1 InstancedMesh!)
  const lotStripes = [];
  const addRowStripes = (z, x0, x1, step = 4.4) => {
    for (let x = x0; x <= x1 + 0.05; x += step) {
      lotStripes.push({ x, y: 0.088, z, w: 0.16, h: 0.03, d: 4.8 });
    }
  };
  addRowStripes(-647.0, 293.8, 381.8, 4.4);   // NCRC & UMTRI Shared Research Lot
  addRowStripes(-738.0, -181.0, -134.0, 4.3); // Lucky Kitchen & No Thai! Bay
  addRowStripes(-833.0, 26.0, 58.0, 4.4);     // Carson's Bistro Bay
  // Kroger 3 double-loaded grocery rows (skipping x = 180..192 center walk)
  for (const kz of [-772.0, -756.0, -740.0]) {
    addRowStripes(kz, 144.4, 179.6, 4.4);
    addRowStripes(kz, 192.4, 227.6, 4.4);
  }
  addRowStripes(-738.0, 296.0, 362.0, 4.4);   // Rappourt & Evergreen Bay
  addRowStripes(-739.0, 442.0, 490.0, 4.4);   // Plymouth Green Crossings Bay
  addRowStripes(-738.0, 516.0, 542.0, 4.4);   // CVS Lot
  addRowStripes(-793.0, 464.0, 524.0, 4.4);   // Residence Inn Lot
  addRowStripes(-739.0, 583.8, 632.2, 4.4);   // Plum Market Lot
  addRowStripes(-739.0, 650.0, 672.0, 4.4);   // Panera Bay
  addRowStripes(-799.0, 609.8, 653.8, 4.4);   // Red Roof Inn PLUS+ Lot
  addRowStripes(-686.0, 599.8, 660.2, 4.4);   // DoubleTree Hotel Front Lot

  const lotStripeInst = createBatchedBoxInstances(lotStripes, mats.whiteStripe, {
    castShadow: false,
    receiveShadow: false,
  });
  if (lotStripeInst) grounds.add(lotStripeInst);

  // Kroger Shopping Cart Corrals (4 steel-and-blue corrals on outer lot edges, clear of parked stalls!)
  const corralRailBoxes = [];
  const corralSignPositions = [
    [141.6, -764.0],
    [230.4, -764.0],
    [141.6, -748.0],
    [230.4, -748.0],
  ];
  for (const [cx, cz] of corralSignPositions) {
    corralRailBoxes.push(
      { x: cx - 1.1, y: 0.55, z: cz, w: 0.08, h: 0.95, d: 3.8 },
      { x: cx + 1.1, y: 0.55, z: cz, w: 0.08, h: 0.95, d: 3.8 },
      { x: cx, y: 0.55, z: cz - 1.85, w: 2.2, h: 0.95, d: 0.08 }
    );
    const header = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.48, 0.14), mats.krogerBlue);
    header.position.set(cx, 1.85, cz - 1.85);
    header.castShadow = false;
    grounds.add(header);
  }
  const corralInst = createBatchedBoxInstances(corralRailBoxes, ARCH_MATS.steelMullion, {
    castShadow: false,
    receiveShadow: false,
  });
  if (corralInst) grounds.add(corralInst);

  // Corridor Landscaping Shade Trees along Plymouth Rd greenbelts & Hotel plazas (batched globally!)
  if (addTree) {
    const corridorTrees = [
      [-190, -766, 1.15], [-126, -766, 1.15],
      [14, -812, 1.2], [72, -812, 1.2], [115, -756, 1.25], [115, -804, 1.25],
      [136, -804, 1.15], [236, -804, 1.15],
      [284, -766, 1.15], [374, -766, 1.2], [388, -678, 1.2],
      [444, -816, 1.2], [542, -816, 1.2],
      [584, -822, 1.15], [674, -822, 1.15],
      [588, -636, 1.2], [672, -636, 1.2],
    ];
    for (const [tx, tz, sc] of corridorTrees) {
      addTree(tx, tz, sc);
    }
  }

  // --------------------------------------------------------------------------
  // 6. ANIMATED TWILIGHT / NIGHT PORCH LIGHTS, STOREFRONTS & MCITY FLASHERS
  // --------------------------------------------------------------------------
  if (animated) {
    animated.push({
      update(t, _dt, nightFactor = 0.25) {
        mats.porchLightMat.emissiveIntensity = 0.35 + nightFactor * 2.15;
        mats.storefrontGlowMat.emissiveIntensity = 0.32 + nightFactor * 1.85;
        const flashLeft = Math.floor(t * 2.4) % 2 === 0;
        mats.rrFlashLeftMat.color.setHex(flashLeft ? 0xff1744 : 0x450a0a);
        mats.rrFlashRightMat.color.setHex(flashLeft ? 0x450a0a : 0xff1744);
      },
    });
  }

  return grounds;
}
