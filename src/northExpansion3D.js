import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
  createBatchedBoxInstances,
} from './architecture3D.js';
import { createTiledPbrMaterial } from './pbrTextures.js';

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
  const rrFlashLeftMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const rrFlashRightMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });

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
    rrFlashLeftMat,
    rrFlashRightMat,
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

// ============================================================================
// 1. MCITY (2905 BAXTER RD — EAST OF HURON PKWY, FRAMED BY BAXTER & GREEN RD)
// ============================================================================
// Miniature, 100% drivable mock city block (X: 431..551, Z: -700..-599, 120m x 101m)
// directly east across Huron Pkwy (415) from UMTRI & NCRC, featuring a 4-lane mini
// highway loop, central roundabout, 4 T-intersections, traffic signals, crosswalks,
// flush mock railroad crossing, steel-braced movable facades, and knockable test cones!
function buildMcityFacility3D({
  worldGroup,
  colliders,
  mapBuildings,
  props,
  makeSign,
  registerCircleCollider,
}) {
  const mats = getSharedExpansionMats();
  const mcity = new THREE.Group();
  worldGroup.add(mcity);

  const CX = 491.0;
  const CZ = -649.5;

  // --- (A) Unified Non-Overlapping Drivable Asphalt Roadbed (y_top = 0.065) ---
  const asphaltRects = [
    // 3 Wide Open 16m Gateway Aprons connecting to Huron Pkwy (415), Baxter Rd (-585) & Green Rd (565)
    { x: 427.5, z: CZ,     w: 9.0,   d: 14.0 }, // West Gate apron to Huron Pkwy
    { x: CX,    z: -595.5, w: 14.0,  d: 9.0 },  // South Gate apron to Baxter Rd
    { x: 554.5, z: CZ,     w: 9.0,   d: 14.0 }, // East Gate apron to Green Rd
    // 4-Lane Mini Highway Perimeter Loop (11m wide)
    { x: CX,    z: -692.5, w: 116.0, d: 11.0 }, // North Highway Straight (x = 433..549, z = -698..-687)
    { x: CX,    z: -606.5, w: 116.0, d: 11.0 }, // South Highway Straight (x = 433..549, z = -612..-601)
    { x: 438.5, z: CZ,     w: 11.0,  d: 75.0 }, // West Loop Straight (x = 433..444, z = -687..-612)
    { x: 543.5, z: CZ,     w: 11.0,  d: 75.0 }, // East Highway Straight (x = 538..549, z = -687..-612)
    // Internal Urban Cross Streets (10m wide) forming 4 T-Intersections + Roundabout Approaches
    { x: 461.0, z: CZ,     w: 34.0,  d: 10.0 }, // West E-W Street (x = 444..478)
    { x: 521.0, z: CZ,     w: 34.0,  d: 10.0 }, // East E-W Street across Mock Railroad (x = 504..538)
    { x: CX,    z: -675.0, w: 10.0,  d: 24.0 }, // North N-S T-Stem (z = -687..-663)
    { x: CX,    z: -624.0, w: 10.0,  d: 24.0 }, // South N-S T-Stem (z = -636..-612)
  ];

  const asphaltBoxes = asphaltRects.map((r) => ({
    x: r.x, y: 0.0325, z: r.z, w: r.w, h: 0.065, d: r.d,
  }));
  const asphaltInst = createBatchedBoxInstances(asphaltBoxes, mats.asphalt, {
    castShadow: false,
    receiveShadow: true,
  });
  if (asphaltInst) mcity.add(asphaltInst);

  // Central Drivable Roundabout Apron at (491, -649.5) (y_top = 0.072)
  const roundaboutPad = new THREE.Mesh(
    new THREE.CylinderGeometry(14.2, 14.4, 0.072, 32),
    mats.asphalt
  );
  roundaboutPad.position.set(CX, 0.036, CZ);
  roundaboutPad.receiveShadow = true;
  mcity.add(roundaboutPad);

  // Mountable Brick Truck Apron + Raised Center Island + V2X Autonomous LiDAR Mast
  const brickApron = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.4, 0.05, 24),
    NW_RED_BRICK
  );
  brickApron.position.set(CX, 0.09, CZ);
  const centerIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.1, 0.16, 24),
    ARCH_MATS.limestoneLight
  );
  centerIsland.position.set(CX, 0.16, CZ);
  const v2xMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 6.2, 10),
    ARCH_MATS.steelMullion
  );
  v2xMast.position.set(CX, 3.3, CZ);
  const v2xDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.36, 12),
    mats.playMaize
  );
  v2xDome.position.set(CX, 6.45, CZ);
  mcity.add(brickApron, centerIsland, v2xMast, v2xDome);

  if (registerCircleCollider) {
    registerCircleCollider(CX, CZ, 0.48, 'Mcity V2X Sensor Mast', {
      height: 6.8,
      kind: 'pillar',
      skipSafety: true,
    });
  }

  // --- (B) Batched Lane Markings, 4-Lane Dividers, Zebra Crosswalks & Stop Bars (y_top = 0.108) ---
  const yellowBoxes = [];
  const whiteBoxes = [];

  for (const hz of [-692.5, -606.5]) {
    yellowBoxes.push(
      { x: CX, y: 0.088, z: hz - 0.22, w: 102, h: 0.04, d: 0.14 },
      { x: CX, y: 0.088, z: hz + 0.22, w: 102, h: 0.04, d: 0.14 }
    );
    for (let lx = 445; lx <= 537; lx += 7.5) {
      whiteBoxes.push(
        { x: lx, y: 0.088, z: hz - 2.75, w: 3.4, h: 0.04, d: 0.14 },
        { x: lx, y: 0.088, z: hz + 2.75, w: 3.4, h: 0.04, d: 0.14 }
      );
    }
  }
  for (const hx of [438.5, 543.5]) {
    yellowBoxes.push(
      { x: hx - 0.22, y: 0.088, z: CZ, w: 0.14, h: 0.04, d: 70 },
      { x: hx + 0.22, y: 0.088, z: CZ, w: 0.14, h: 0.04, d: 70 }
    );
    for (let lz = -681; lz <= -618; lz += 7.5) {
      whiteBoxes.push(
        { x: hx - 2.75, y: 0.088, z: lz, w: 0.14, h: 0.04, d: 3.2 },
        { x: hx + 2.75, y: 0.088, z: lz, w: 0.14, h: 0.04, d: 3.2 }
      );
    }
  }

  // Internal E-W & N-S cross-street yellow centerlines
  yellowBoxes.push(
    { x: 461, y: 0.088, z: CZ, w: 28, h: 0.04, d: 0.16 },
    { x: 511, y: 0.088, z: CZ, w: 12, h: 0.04, d: 0.16 },
    { x: 531, y: 0.088, z: CZ, w: 12, h: 0.04, d: 0.16 },
    { x: CX,  y: 0.088, z: -675, w: 0.16, h: 0.04, d: 18 },
    { x: CX,  y: 0.088, z: -624, w: 0.16, h: 0.04, d: 18 }
  );

  // Zebra Crosswalks at 4 T-Intersections & Roundabout Entries
  for (const [cx, cz] of [[CX, -686.2], [CX, -612.8], [CX, -663.2], [CX, -635.8]]) {
    for (let dx = -3.8; dx <= 3.81; dx += 1.25) {
      whiteBoxes.push({ x: cx + dx, y: 0.089, z: cz, w: 0.55, h: 0.04, d: 2.2 });
    }
  }
  for (const [cx, cz] of [[445.0, CZ], [537.0, CZ], [477.5, CZ], [504.5, CZ]]) {
    for (let dz = -3.8; dz <= 3.81; dz += 1.25) {
      whiteBoxes.push({ x: cx, y: 0.089, z: cz + dz, w: 2.2, h: 0.04, d: 0.55 });
    }
  }
  // Railroad Crossing Stop Bars flanking X = 521
  whiteBoxes.push(
    { x: 517.4, y: 0.089, z: CZ, w: 0.55, h: 0.04, d: 9.2 },
    { x: 524.6, y: 0.089, z: CZ, w: 0.55, h: 0.04, d: 9.2 }
  );

  const yellowInst = createBatchedBoxInstances(yellowBoxes, mats.yellowStripe, { castShadow: false, receiveShadow: false });
  const whiteInst = createBatchedBoxInstances(whiteBoxes, mats.whiteStripe, { castShadow: false, receiveShadow: false });
  if (yellowInst) mcity.add(yellowInst);
  if (whiteInst) mcity.add(whiteInst);

  // --- (C) 4 Overhead Cantilever Traffic Signals at Mcity T-Intersections ---
  const signalSpecs = [
    { x: CX - 6.2, z: -685.8, rotY: 0 },
    { x: CX + 6.2, z: -613.2, rotY: Math.PI },
    { x: 445.4,    z: CZ + 6.2, rotY: Math.PI / 2 },
    { x: 536.6,    z: CZ - 6.2, rotY: -Math.PI / 2 },
  ];
  const sigPoleGeo = new THREE.CylinderGeometry(0.12, 0.16, 5.6, 8);
  const sigArmGeo = new THREE.BoxGeometry(4.6, 0.14, 0.14);
  const sigHeadGeo = new THREE.BoxGeometry(0.42, 1.12, 0.28);
  const sigLensGeo = new THREE.SphereGeometry(0.11, 8, 6);

  for (const sg of signalSpecs) {
    const rig = new THREE.Group();
    rig.position.set(sg.x, 0.06, sg.z);
    rig.rotation.y = sg.rotY;

    const pole = new THREE.Mesh(sigPoleGeo, ARCH_MATS.darkIron);
    pole.position.y = 2.8;
    pole.castShadow = false;
    const arm = new THREE.Mesh(sigArmGeo, ARCH_MATS.darkIron);
    arm.position.set(2.2, 5.35, 0);
    arm.castShadow = false;
    rig.add(pole, arm);

    for (const hx of [1.8, 3.8]) {
      const head = new THREE.Mesh(sigHeadGeo, ARCH_MATS.graniteDark);
      head.position.set(hx, 4.95, 0);
      head.castShadow = false;
      rig.add(head);

      const lRed = new THREE.Mesh(sigLensGeo, mats.signalRedMat);
      lRed.position.set(hx, 5.28, 0.13);
      const lAmb = new THREE.Mesh(sigLensGeo, mats.signalAmberMat);
      lAmb.position.set(hx, 4.95, 0.13);
      const lGrn = new THREE.Mesh(sigLensGeo, mats.signalGreenMat);
      lGrn.position.set(hx, 4.62, 0.13);
      rig.add(lRed, lAmb, lGrn);
    }
    mcity.add(rig);
  }

  // Overhead Mini-Highway Sign Gantry on East 4-Lane Test Loop (x = 543.5, z = -670)
  const gantry = new THREE.Group();
  gantry.position.set(543.5, 0, -670);
  for (const gx of [-6.1, 6.1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.8, 8), ARCH_MATS.steelMullion);
    leg.position.set(gx, 2.9, 0);
    leg.castShadow = false;
    gantry.add(leg);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.36, 0.36), ARCH_MATS.steelMullion);
  truss.position.y = 5.65;
  truss.castShadow = false;
  gantry.add(truss);
  addGlowingSignRig(gantry, makeSign, 'MCITY CAV HWY • LANE KEEP & MERGE', {
    x: 0, y: 5.65, z: 0.22, rotY: 0, w: 9.6, h: 1.35,
    bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', fontSize: 34,
  });
  mcity.add(gantry);

  // --- (D) Flush Drivable Mock Railroad Crossing at (x = 521, z = -682..-617) ---
  const RR_X = 521.0;
  for (const [z0, z1] of [[-682.0, -654.8], [-644.2, -617.0]]) {
    const len = z1 - z0;
    const midZ = (z0 + z1) * 0.5;
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, len), mats.ballastMat);
    ballast.position.set(RR_X, 0.06, midZ);
    ballast.receiveShadow = true;
    mcity.add(ballast);
  }
  const rrDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.04, 10.4),
    ARCH_MATS.charcoalMetal
  );
  rrDeck.position.set(RR_X, 0.082, CZ);
  mcity.add(rrDeck);

  for (const rx of [RR_X - 0.8, RR_X + 0.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 65.0), ARCH_MATS.steelMullion);
    rail.position.set(rx, 0.115, CZ);
    rail.castShadow = false;
    mcity.add(rail);
  }
  const rrTies = [];
  for (let tz = -681.0; tz <= -618.0; tz += 1.5) {
    if (tz > -654.8 && tz < -644.2) continue;
    rrTies.push({ x: RR_X, y: 0.11, z: tz, w: 2.5, h: 0.05, d: 0.28 });
  }
  const rrTieInst = createBatchedBoxInstances(rrTies, ARCH_MATS.mahoganyWood, { castShadow: false, receiveShadow: false });
  if (rrTieInst) mcity.add(rrTieInst);

  // Twin Mock Railroad Crossbucks + Raised Striped Gate Arms (safely off road edges)
  for (const side of [-1, 1]) {
    const xing = new THREE.Group();
    xing.position.set(RR_X + side * 3.0, 0.06, CZ + side * 6.4);
    xing.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.8, 8), ARCH_MATS.steelMullion);
    post.position.y = 1.9;
    post.castShadow = false;
    xing.add(post);

    for (const ang of [0.62, -0.62]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.25, 0.07), ARCH_MATS.precastWhite);
      blade.position.set(0, 3.35, 0.08);
      blade.rotation.z = ang;
      blade.castShadow = false;
      xing.add(blade);
    }

    const lampL = new THREE.Mesh(sigLensGeo, mats.rrFlashLeftMat);
    lampL.position.set(-0.36, 2.58, 0.14);
    const lampR = new THREE.Mesh(sigLensGeo, mats.rrFlashRightMat);
    lampR.position.set(0.36, 2.58, 0.14);
    xing.add(lampL, lampR);

    const armPivot = new THREE.Group();
    armPivot.position.set(0, 1.35, 0);
    armPivot.rotation.z = 1.18;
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
  }

  // --- (E) Stylized Movable / Painted Hollywood-Style False-Front Building Facades ---
  const mockFacadeSpecs = [
    {
      x: 463, z: -672.0, w: 20, d: 3.0, h: 8.6,
      mat: NW_RED_BRICK, awning: 0x0d9488, face: 'south',
      title: 'MCITY URBAN CAFE', sub: 'MOVABLE TEST FACADE A-1', color: '#dc2626',
    },
    {
      x: 463, z: -627.0, w: 20, d: 3.0, h: 9.2,
      mat: ARCH_MATS.limestone, awning: 0x1d4ed8, face: 'north',
      title: 'WOLVERINE V2X BANK', sub: 'MOVABLE TEST FACADE A-2', color: '#cbd5e1',
    },
    {
      x: 509, z: -672.0, w: 11, d: 3.0, h: 8.4,
      mat: NW_TAN_BRICK, awning: 0xd97706, face: 'south',
      title: 'CAV HARDWARE', sub: 'MODULE B-1', color: '#d97706',
    },
    {
      x: 509, z: -627.0, w: 11, d: 3.0, h: 8.8,
      mat: PLAZA_CREAM_STUCCO, awning: 0x15803d, face: 'north',
      title: 'MOCK PHARMACY', sub: 'MODULE B-2', color: '#16a34a',
    },
  ];

  const braceBoxes = [];
  for (const mf of mockFacadeSpecs) {
    const fg = new THREE.Group();
    fg.position.set(mf.x, 0, mf.z);

    const pad = new THREE.Mesh(new THREE.BoxGeometry(mf.w + 2.0, 0.16, mf.d + 2.4), mats.concrete);
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    fg.add(pad);

    const frontSignDir = mf.face === 'south' ? 1 : -1;
    const wallZ = frontSignDir * 0.75;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(mf.w, mf.h, 1.1), mf.mat);
    wall.position.set(0, mf.h / 2 + 0.16, wallZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(mf.w + 0.4, 0.35, 1.35), ARCH_MATS.limestoneLight);
    cap.position.set(0, mf.h + 0.32, wallZ);
    cap.castShadow = false;
    fg.add(wall, cap);

    const cols = Math.max(2, Math.floor(mf.w / 4.2));
    const stepX = mf.w / cols;
    for (let c = 0; c < cols; c++) {
      const wx = -mf.w / 2 + stepX * (c + 0.5);
      const winLow = new THREE.Mesh(
        new THREE.BoxGeometry(stepX * 0.66, 2.4, 1.18),
        c % 2 === 0 ? mats.storefrontGlowMat : ARCH_MATS.blueCurtainGlass
      );
      winLow.position.set(wx, 1.85, wallZ);
      winLow.castShadow = false;
      const winHigh = new THREE.Mesh(
        new THREE.BoxGeometry(stepX * 0.58, 1.85, 1.18),
        ARCH_MATS.darkGlass
      );
      winHigh.position.set(wx, 5.7, wallZ);
      winHigh.castShadow = false;
      fg.add(winLow, winHigh);
    }

    const awn = new THREE.Mesh(
      new THREE.BoxGeometry(mf.w - 0.8, 0.28, 1.15),
      new THREE.MeshStandardMaterial({ color: mf.awning, roughness: 0.55 })
    );
    awn.position.set(0, 3.35, wallZ + frontSignDir * 0.95);
    awn.castShadow = false;
    fg.add(awn);

    addGlowingSignRig(fg, makeSign, mf.title, {
      x: 0,
      y: mf.h - 0.95,
      z: wallZ + frontSignDir * 0.62,
      rotY: frontSignDir > 0 ? 0 : Math.PI,
      w: Math.min(mf.w - 1.0, 15.0),
      h: 1.45,
      bg: '#0f172a',
      fg: '#ffcb05',
      subText: mf.sub,
    });

    const rearZ = mf.z - frontSignDir * 0.85;
    for (let bx = -mf.w / 2 + 1.8; bx <= mf.w / 2 - 1.7; bx += 4.2) {
      braceBoxes.push(
        { x: mf.x + bx, y: 0.26, z: rearZ, w: 0.22, h: 0.2, d: 2.1 },
        { x: mf.x + bx, y: mf.h * 0.44, z: rearZ, w: 0.16, h: mf.h * 0.82, d: 0.16 }
      );
    }

    mcity.add(fg);
    colliders.push({
      minX: mf.x - mf.w / 2,
      maxX: mf.x + mf.w / 2,
      minZ: mf.z - mf.d / 2,
      maxZ: mf.z + mf.d / 2,
      height: mf.h + 2,
      label: mf.title,
    });
    mapBuildings.push({
      x: mf.x,
      z: mf.z,
      w: mf.w,
      d: mf.d + 1.2,
      color: mf.color,
      label: '',
    });
  }

  const braceInst = createBatchedBoxInstances(braceBoxes, ARCH_MATS.steelMullion, {
    castShadow: false,
    receiveShadow: false,
  });
  if (braceInst) mcity.add(braceInst);

  // Mcity Telemetry & Observation Control Building at (531, -672, w=10, d=6.5, h=7.6)
  const ctrlWing = build3DArchitecturalWing({
    w: 10,
    d: 6.5,
    h: 7.6,
    wallMat: ARCH_MATS.charcoalMetal,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 3,
    baysZ: 2,
    stories: 2,
    groundHeight: 3.6,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  ctrlWing.position.set(531, 0, -672);
  addGlowingSignRig(ctrlWing, makeSign, 'MCITY CONTROL', {
    x: 0, y: 6.4, z: 3.45, rotY: 0, w: 8.8, h: 1.35,
    bg: '#00274c', fg: '#38bdf8', subText: 'CAV TELEMETRY',
  });
  mcity.add(ctrlWing);
  colliders.push({
    minX: 526, maxX: 536, minZ: -675.25, maxZ: -668.75, height: 10, label: 'Mcity Control Building',
  });
  mapBuildings.push({
    x: 531, z: -672, w: 10, d: 6.5, color: '#0284c7', label: '',
  });

  // Primary clickable map landmark label centered on Mcity Roundabout
  mapBuildings.push({
    x: CX, z: CZ, w: 14.0, d: 14.0, color: '#0ea5e9', label: 'Mcity Test Facility',
  });

  // --- (F) Low Perimeter Security Fence (1.75m high, batched) + 3 Open 16m Gate Portals ---
  const fenceSegs = [
    // North perimeter (z = -700)
    { x0: 431, z0: -700, x1: 551, z1: -700 },
    // South perimeter (z = -599) with 16m open South Gate onto Baxter Rd at x = 483..499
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

    for (const ry of [0.35, 1.05, 1.72]) {
      fenceBoxes.push({
        x: mx,
        y: ry,
        z: mz,
        w: isHoriz ? len : 0.08,
        h: 0.07,
        d: isHoriz ? 0.08 : len,
      });
    }
    const steps = Math.max(2, Math.round(len / 5.0));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = seg.x0 + (seg.x1 - seg.x0) * t;
      const pz = seg.z0 + (seg.z1 - seg.z0) * t;
      fenceBoxes.push({ x: px, y: 0.9, z: pz, w: 0.14, h: 1.8, d: 0.14 });
    }

    colliders.push({
      minX: Math.min(seg.x0, seg.x1) - 0.35,
      maxX: Math.max(seg.x0, seg.x1) + 0.35,
      minZ: Math.min(seg.z0, seg.z1) - 0.35,
      maxZ: Math.max(seg.z0, seg.z1) + 0.35,
      height: 2.2,
      label: 'Mcity Perimeter Fence',
    });
  }
  const fenceInst = createBatchedBoxInstances(fenceBoxes, ARCH_MATS.darkIron, {
    castShadow: false,
    receiveShadow: false,
  });
  if (fenceInst) mcity.add(fenceInst);

  // Overhead Drive-Through Mcity Arch Portals at West Gate (Huron Pkwy) & South Gate (Baxter Rd)
  const gatePortals = [
    { x: 431, z: CZ,   rotY: -Math.PI / 2, text: 'MCITY • AUTONOMOUS VEHICLE TEST FACILITY' },
    { x: CX,  z: -599, rotY: 0,            text: 'MCITY TEST TRACK • 2905 BAXTER RD' },
  ];
  for (const gp of gatePortals) {
    const portal = new THREE.Group();
    portal.position.set(gp.x, 0, gp.z);
    portal.rotation.y = gp.rotY;
    for (const px of [-8.2, 8.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.8, 0.85), ARCH_MATS.charcoalMetal);
      pillar.position.set(px, 2.9, 0);
      pillar.castShadow = false;
      portal.add(pillar);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.55, 0.75), ARCH_MATS.steelMullion);
    header.position.y = 5.65;
    header.castShadow = false;
    portal.add(header);
    addGlowingSignRig(portal, makeSign, gp.text, {
      x: 0, y: 5.65, z: 0.32, rotY: 0, w: 14.8, h: 1.4,
      bg: '#00274c', fg: '#ffcb05', subText: 'UNIVERSITY OF MICHIGAN • DRIVE IN',
    });
    mcity.add(portal);
  }

  // --- (G) Knockable Test Cones & Striped Construction Barrels inside Mcity ---
  if (props) {
    const coneGeo = new THREE.ConeGeometry(0.45, 1.15, 8);
    const barrelGeo = new THREE.CylinderGeometry(0.32, 0.35, 1.02, 10);
    const stripeGeo = new THREE.CylinderGeometry(0.34, 0.35, 0.24, 10);

    const coneSpots = [
      [451, -681], [457, -681], [463, -681], [469, -681],
      [451, -618], [457, -618], [463, -618], [469, -618],
      [528, -634], [532, -634], [535, -634],
    ];
    for (const [cx, cz] of coneSpots) {
      const g = new THREE.Group();
      const cMesh = new THREE.Mesh(coneGeo, mats.coneOrange);
      cMesh.position.y = 0.58;
      cMesh.castShadow = false;
      g.add(cMesh);
      g.position.set(cx, 0.065, cz);
      mcity.add(g);
      props.push({
        mesh: g,
        x: cx, z: cz, baseY: 0.065,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: cx, origZ: cz, origRotY: 0,
        kind: 'cone', sfx: 'plastic', speedMult: 0.97, radius: 0.44, height: 1.3,
      });
    }

    const barrelSpots = [
      [504, -681], [509, -681], [514, -681],
      [504, -618], [509, -618], [514, -618],
    ];
    for (const [bx, bz] of barrelSpots) {
      const g = new THREE.Group();
      const drum = new THREE.Mesh(barrelGeo, mats.coneOrange);
      drum.position.y = 0.51;
      drum.castShadow = false;
      const band = new THREE.Mesh(stripeGeo, mats.barrelWhite);
      band.position.y = 0.6;
      band.castShadow = false;
      g.add(drum, band);
      g.position.set(bx, 0.065, bz);
      mcity.add(g);
      props.push({
        mesh: g,
        x: bx, z: bz, baseY: 0.065,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bx, origZ: bz, origRotY: 0,
        kind: 'barrel', sfx: 'plastic', speedMult: 0.96, radius: 0.42, height: 1.2,
      });
    }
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
