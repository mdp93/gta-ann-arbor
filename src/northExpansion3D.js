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
  // MeshBasicMaterial stays bright & legible through Golden Hour and Twilight Neon (bloom-friendly!)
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
// 1. MCITY (UM AUTONOMOUS VEHICLE TEST FACILITY — BAXTER RD & HUBBARD RD)
// ============================================================================
// Miniature, 100% drivable mock city block (X: 360..500, Z: -470..-394, 140m x 76m)
// featuring a 4-lane mini highway loop, central roundabout, T-intersections,
// working traffic signals, zebra crosswalks, flush mock railroad crossing,
// Hollywood-style steel-braced movable/painted building facades, and knockable test cones!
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

  // --- (A) Unified Non-Overlapping Drivable Asphalt Roadbed (y = 0.065) ---
  const asphaltRects = [
    // 3 Wide Open Gateway Aprons connecting seamlessly to Huron Pkwy (345), Hubbard (-485) & Baxter (-380)
    { x: 357.5, z: -432.0, w: 9.0,  d: 14.0 }, // West Gate apron to Huron Pkwy
    { x: 428.0, z: -473.5, w: 14.0, d: 9.0 },  // North Gate apron to Hubbard Rd
    { x: 428.0, z: -390.5, w: 14.0, d: 9.0 },  // South Gate apron to Baxter Rd
    // 4-Lane Mini Highway Perimeter Loop (11m wide)
    { x: 430.0, z: -462.5, w: 136.0, d: 11.0 }, // North Highway Straight (z = -468..-457)
    { x: 430.0, z: -401.5, w: 136.0, d: 11.0 }, // South Highway Straight (z = -407..-396)
    { x: 367.5, z: -432.0, w: 11.0,  d: 50.0 }, // West Loop Straight (x = 362..373, z = -457..-407)
    { x: 492.5, z: -432.0, w: 11.0,  d: 50.0 }, // East Highway Straight (x = 487..498, z = -457..-407)
    // Internal Urban Cross Streets (10m wide) forming 4 T-Intersections + Roundabout Approaches
    { x: 394.0, z: -432.0, w: 42.0,  d: 10.0 }, // West E-W Street (x = 373..415)
    { x: 464.0, z: -432.0, w: 46.0,  d: 10.0 }, // East E-W Street across Mock Railroad (x = 441..487)
    { x: 428.0, z: -451.0, w: 10.0,  d: 12.0 }, // North N-S T-Stem (z = -457..-445)
    { x: 428.0, z: -413.0, w: 10.0,  d: 12.0 }, // South N-S T-Stem (z = -419..-407)
  ];

  const asphaltBoxes = asphaltRects.map((r) => ({
    x: r.x, y: 0.0325, z: r.z, w: r.w, h: 0.065, d: r.d,
  }));
  const asphaltInst = createBatchedBoxInstances(asphaltBoxes, mats.asphalt, {
    castShadow: false,
    receiveShadow: true,
  });
  if (asphaltInst) mcity.add(asphaltInst);

  // Central Drivable Roundabout Apron at (428, -432) (y_top = 0.072, zero Z-fight!)
  const roundaboutPad = new THREE.Mesh(
    new THREE.CylinderGeometry(14.2, 14.4, 0.072, 32),
    mats.asphalt
  );
  roundaboutPad.position.set(428, 0.036, -432);
  roundaboutPad.receiveShadow = true;
  mcity.add(roundaboutPad);

  // Mountable Brick Truck Apron + Raised Center Island + V2X Autonomous LiDAR Mast
  const brickApron = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.4, 0.05, 24),
    NW_RED_BRICK
  );
  brickApron.position.set(428, 0.09, -432); // top y = 0.115
  const centerIsland = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 3.1, 0.16, 24),
    ARCH_MATS.limestoneLight
  );
  centerIsland.position.set(428, 0.16, -432); // top y = 0.24
  const v2xMast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 6.2, 10),
    ARCH_MATS.steelMullion
  );
  v2xMast.position.set(428, 3.3, -432);
  const v2xDome = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.36, 12),
    mats.playMaize
  );
  v2xDome.position.set(428, 6.45, -432);
  mcity.add(brickApron, centerIsland, v2xMast, v2xDome);

  if (registerCircleCollider) {
    registerCircleCollider(428, -432, 0.48, 'Mcity V2X Sensor Mast', {
      height: 6.8,
      kind: 'pillar',
      skipSafety: true,
    });
  }

  // --- (B) Batched Lane Markings, 4-Lane Dividers, Zebra Crosswalks & Stop Bars (y_top = 0.108) ---
  const yellowBoxes = [];
  const whiteBoxes = [];

  // North & South 4-lane mini highway double-yellow centerlines + dashed white multi-lane dividers
  for (const hz of [-462.5, -401.5]) {
    yellowBoxes.push(
      { x: 430, y: 0.088, z: hz - 0.22, w: 122, h: 0.04, d: 0.14 },
      { x: 430, y: 0.088, z: hz + 0.22, w: 122, h: 0.04, d: 0.14 }
    );
    for (let lx = 374; lx <= 486; lx += 7.5) {
      whiteBoxes.push(
        { x: lx, y: 0.088, z: hz - 2.75, w: 3.4, h: 0.04, d: 0.14 },
        { x: lx, y: 0.088, z: hz + 2.75, w: 3.4, h: 0.04, d: 0.14 }
      );
    }
  }
  // West & East loop double-yellow centerlines + dashed lane dividers
  for (const hx of [367.5, 492.5]) {
    yellowBoxes.push(
      { x: hx - 0.22, y: 0.088, z: -432, w: 0.14, h: 0.04, d: 46 },
      { x: hx + 0.22, y: 0.088, z: -432, w: 0.14, h: 0.04, d: 46 }
    );
    for (let lz = -452; lz <= -412; lz += 7.5) {
      whiteBoxes.push(
        { x: hx - 2.75, y: 0.088, z: lz, w: 0.14, h: 0.04, d: 3.2 },
        { x: hx + 2.75, y: 0.088, z: lz, w: 0.14, h: 0.04, d: 3.2 }
      );
    }
  }

  // Internal E-W & N-S cross-street yellow centerlines
  yellowBoxes.push(
    { x: 393, y: 0.088, z: -432, w: 34, h: 0.04, d: 0.16 },
    { x: 451, y: 0.088, z: -432, w: 16, h: 0.04, d: 0.16 },
    { x: 476, y: 0.088, z: -432, w: 16, h: 0.04, d: 0.16 },
    { x: 428, y: 0.088, z: -451, w: 0.16, h: 0.04, d: 8.5 },
    { x: 428, y: 0.088, z: -413, w: 0.16, h: 0.04, d: 8.5 }
  );

  // Zebra Crosswalks & Stop Bars at the 4 T-Intersections & Roundabout Entries!
  const xwalkHoriz = [
    [428, -456.2], // North T-Intersection
    [428, -407.8], // South T-Intersection
    [428, -445.5], // Roundabout North
    [428, -418.5], // Roundabout South
  ];
  for (const [cx, cz] of xwalkHoriz) {
    for (let dx = -3.8; dx <= 3.81; dx += 1.25) {
      whiteBoxes.push({ x: cx + dx, y: 0.089, z: cz, w: 0.55, h: 0.04, d: 2.2 });
    }
  }
  const xwalkVert = [
    [374.2, -432], // West T-Intersection
    [485.8, -432], // East T-Intersection
    [414.5, -432], // Roundabout West
    [441.5, -432], // Roundabout East
  ];
  for (const [cx, cz] of xwalkVert) {
    for (let dz = -3.8; dz <= 3.81; dz += 1.25) {
      whiteBoxes.push({ x: cx, y: 0.089, z: cz + dz, w: 2.2, h: 0.04, d: 0.55 });
    }
  }
  // Railroad Crossing Stop Bars flanking X = 464
  whiteBoxes.push(
    { x: 460.2, y: 0.089, z: -432, w: 0.55, h: 0.04, d: 9.2 },
    { x: 467.8, y: 0.089, z: -432, w: 0.55, h: 0.04, d: 9.2 }
  );

  const yellowInst = createBatchedBoxInstances(yellowBoxes, mats.yellowStripe, { castShadow: false, receiveShadow: false });
  const whiteInst = createBatchedBoxInstances(whiteBoxes, mats.whiteStripe, { castShadow: false, receiveShadow: false });
  if (yellowInst) mcity.add(yellowInst);
  if (whiteInst) mcity.add(whiteInst);

  // --- (C) 4 Overhead Cantilever Traffic Signals at Mcity T-Intersections ---
  const signalSpecs = [
    { x: 421.8, z: -455.8, rotY: 0 },
    { x: 434.2, z: -408.2, rotY: Math.PI },
    { x: 374.5, z: -425.8, rotY: Math.PI / 2 },
    { x: 485.5, z: -438.2, rotY: -Math.PI / 2 },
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

  // Overhead Mini-Highway Sign Gantry on East 4-Lane Test Loop (x = 492.5, z = -446, 5.4m clearance!)
  const gantry = new THREE.Group();
  gantry.position.set(492.5, 0, -446);
  for (const gx of [-6.2, 6.2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.8, 8), ARCH_MATS.steelMullion);
    leg.position.set(gx, 2.9, 0);
    leg.castShadow = false;
    gantry.add(leg);
  }
  const truss = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.36, 0.36), ARCH_MATS.steelMullion);
  truss.position.y = 5.65;
  truss.castShadow = false;
  gantry.add(truss);
  addGlowingSignRig(gantry, makeSign, 'MCITY CAV HWY • LANE KEEP & MERGE', {
    x: 0, y: 5.65, z: 0.22, rotY: 0, w: 9.6, h: 1.35,
    bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', fontSize: 34,
  });
  mcity.add(gantry);

  // --- (D) Flush Drivable Mock Railroad Crossing at (x = 464, z = -455..-409) ---
  for (const [z0, z1] of [[-455.5, -437.4], [-426.6, -408.5]]) {
    const len = z1 - z0;
    const midZ = (z0 + z1) * 0.5;
    const ballast = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, len), mats.ballastMat);
    ballast.position.set(464, 0.06, midZ);
    ballast.receiveShadow = true;
    mcity.add(ballast);
  }
  const rrDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.04, 10.4),
    ARCH_MATS.charcoalMetal
  );
  rrDeck.position.set(464, 0.082, -432); // flush y_top = 0.102
  mcity.add(rrDeck);

  for (const rx of [463.2, 464.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 47.0), ARCH_MATS.steelMullion);
    rail.position.set(rx, 0.115, -432);
    rail.castShadow = false;
    mcity.add(rail);
  }
  const rrTies = [];
  for (let tz = -454.5; tz <= -409.5; tz += 1.5) {
    if (tz > -437.2 && tz < -426.8) continue;
    rrTies.push({ x: 464, y: 0.11, z: tz, w: 2.5, h: 0.05, d: 0.28 });
  }
  const rrTieInst = createBatchedBoxInstances(rrTies, ARCH_MATS.mahoganyWood, { castShadow: false, receiveShadow: false });
  if (rrTieInst) mcity.add(rrTieInst);

  // Twin Mock Railroad Crossbucks + Raised Striped Gate Arms (safely off road edges at z = -438.4 & -425.6)
  for (const side of [-1, 1]) {
    const xing = new THREE.Group();
    xing.position.set(464 + side * 3.2, 0.06, -432 + side * 6.4);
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

    // Alternating red flasher lamps
    const lampL = new THREE.Mesh(sigLensGeo, mats.rrFlashLeftMat);
    lampL.position.set(-0.36, 2.58, 0.14);
    const lampR = new THREE.Mesh(sigLensGeo, mats.rrFlashRightMat);
    lampR.position.set(0.36, 2.58, 0.14);
    xing.add(lampL, lampR);

    // Raised red-and-white striped crossing gate arm (tilted up so vehicles never snag!)
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 1.35, 0);
    armPivot.rotation.z = 1.18; // raised 68 degrees clear!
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
  // Thin 2.8m-deep painted architectural facades with rear steel A-frame scaffold bracing & caster rails!
  const mockFacadeSpecs = [
    {
      x: 394, z: -448.0, w: 22, d: 3.0, h: 8.6,
      mat: NW_RED_BRICK, awning: 0x0d9488, face: 'south',
      title: 'MCITY URBAN CAFE', sub: 'MOVABLE TEST FACADE A-1', color: '#dc2626',
    },
    {
      x: 394, z: -416.0, w: 22, d: 3.0, h: 9.2,
      mat: ARCH_MATS.limestone, awning: 0x1d4ed8, face: 'north',
      title: 'WOLVERINE V2X BANK', sub: 'MOVABLE TEST FACADE A-2', color: '#cbd5e1',
    },
    {
      x: 451, z: -448.0, w: 14, d: 3.0, h: 8.4,
      mat: NW_TAN_BRICK, awning: 0xd97706, face: 'south',
      title: 'CAV HARDWARE & LOFTS', sub: 'RECONFIGURABLE MODULE B-1', color: '#d97706',
    },
    {
      x: 451, z: -416.0, w: 14, d: 3.0, h: 8.8,
      mat: PLAZA_CREAM_STUCCO, awning: 0x15803d, face: 'north',
      title: 'MOCK STATE PHARMACY', sub: 'RECONFIGURABLE MODULE B-2', color: '#16a34a',
    },
  ];

  const braceBoxes = [];
  for (const mf of mockFacadeSpecs) {
    const fg = new THREE.Group();
    fg.position.set(mf.x, 0, mf.z);

    // Concrete test island pad beneath movable facade (y_top = 0.16)
    const pad = new THREE.Mesh(new THREE.BoxGeometry(mf.w + 2.4, 0.16, mf.d + 2.6), mats.concrete);
    pad.position.y = 0.08;
    pad.receiveShadow = true;
    fg.add(pad);

    // Thin painted 1.1m architectural false-front wall + punched glowing windows + parapet cap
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

    // Painted/recessed upper & ground-floor window panels + storefront awning
    const cols = Math.max(3, Math.floor(mf.w / 4.2));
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
      w: Math.min(mf.w - 1.2, 15.5),
      h: 1.45,
      bg: '#0f172a',
      fg: '#ffcb05',
      subText: mf.sub,
    });

    // Rear steel caster rails & A-frame diagonal struts (batched into 1 InstancedMesh!)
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

  // Mcity Telemetry & Observation Control Building at (476, -448, w=12, d=6.5, h=7.8)
  const ctrlWing = build3DArchitecturalWing({
    w: 12,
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
  ctrlWing.position.set(476, 0, -448);
  addGlowingSignRig(ctrlWing, makeSign, 'MCITY CONTROL', {
    x: 0, y: 6.4, z: 3.45, rotY: 0, w: 9.8, h: 1.35,
    bg: '#00274c', fg: '#38bdf8', subText: 'AUTONOMOUS TELEMETRY',
  });
  mcity.add(ctrlWing);
  colliders.push({
    minX: 470, maxX: 482, minZ: -451.25, maxZ: -444.75, height: 10, label: 'Mcity Control Building',
  });
  mapBuildings.push({
    x: 476, z: -448, w: 12, d: 6.5, color: '#0284c7', label: '',
  });

  // Primary clickable map landmark label centered on Mcity
  mapBuildings.push({
    x: 428, z: -432, w: 13.5, d: 13.5, color: '#0ea5e9', label: 'Mcity Test Facility',
  });

  // --- (F) Low Perimeter Security Fence (1.75m high, batched) + 3 Open Gate Portals ---
  const fenceSegs = [
    // North perimeter (z = -470) with 16m open North Gate at x = 420..436
    { x0: 360, z0: -470, x1: 420, z1: -470 },
    { x0: 436, z0: -470, x1: 500, z1: -470 },
    // South perimeter (z = -394) with 16m open South Gate at x = 420..436
    { x0: 360, z0: -394, x1: 420, z1: -394 },
    { x0: 436, z0: -394, x1: 500, z1: -394 },
    // West perimeter (x = 360) with 16m open West Gate at z = -440..-424
    { x0: 360, z0: -470, x1: 360, z1: -440 },
    { x0: 360, z0: -424, x1: 360, z1: -394 },
    // East perimeter (x = 500)
    { x0: 500, z0: -470, x1: 500, z1: -394 },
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
    { x: 360, z: -432, rotY: -Math.PI / 2, text: 'MCITY • AUTONOMOUS VEHICLE TEST FACILITY' },
    { x: 428, z: -394, rotY: 0,            text: 'MCITY TEST TRACK • BAXTER RD GATE' },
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
      // Chicane slalom along South-West test shoulder & East test island
      [382, -453], [388, -453], [394, -453], [400, -453],
      [382, -411], [388, -411], [394, -411], [400, -411],
      [474, -419], [478, -419], [482, -419],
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
      [444, -453], [450, -453], [456, -453],
      [444, -411], [450, -411], [456, -411],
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
// 2. UMTRI (UM TRANSPORTATION RESEARCH INSTITUTE — HURON PKWY & BAXTER/HUBBARD)
// ============================================================================
function buildUmtriComplex3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // Main 3-story low-slung modernist brick & horizontal ribbon-glass research wing (w = 36, d = 21, h = 12.8)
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

  // Signature Continuous Precast Horizontal Spandrel Window Bands across North & South elevations
  const bandBoxes = [];
  for (const sy of [4.2, 8.3, 12.2]) {
    for (const sz of [-10.72, 10.72]) {
      bandBoxes.push({ x: -9.0, y: sy, z: sz, w: 36.6, h: 0.52, d: 0.46 });
    }
  }

  // East High-Bay Vehicle Dynamics & Crash Sled Test Wing (w = 18, d = 20, h = 10.2)
  const bayWing = new THREE.Mesh(new THREE.BoxGeometry(18, 10.2, 20), UMTRI_MOD_BRICK);
  bayWing.position.set(18.0, 5.1, 0);
  bayWing.castShadow = true;
  bayWing.receiveShadow = true;
  const bayCap = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.48, 20.6), ARCH_MATS.precastWhite);
  bayCap.position.set(18.0, 10.35, 0);
  bayCap.castShadow = false;
  g.add(bayWing, bayCap);

  // 3 Industrial Rolled-Steel Vehicle Test Bay Garage Doors on East/South Test Apron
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

    // Horizontal overhead door slats
    for (let dy = 0.7; dy <= 2.9; dy += 0.55) {
      bandBoxes.push({ x: gx, y: dy, z: 10.3, w: 3.8, h: 0.06, d: 0.08 });
    }
  }

  const bandInst = createBatchedBoxInstances(bandBoxes, ARCH_MATS.precastWhite, {
    castShadow: false,
    receiveShadow: false,
  });
  if (bandInst) g.add(bandInst);

  // Cantilevered Modernist Entrance Canopy facing Huron Pkwy (west) & Hubbard/Mcity (south)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.38, 3.2), ARCH_MATS.charcoalMetal);
  canopy.position.set(-14.0, 4.15, 11.8);
  canopy.castShadow = false;
  g.add(canopy);

  addGlowingSignRig(g, makeSign, 'UMTRI', {
    x: -10.5, y: 10.6, z: 10.95, rotY: 0, w: 16.5, h: 2.15,
    bg: '#00274c', fg: '#ffcb05',
    subText: 'UM TRANSPORTATION RESEARCH INSTITUTE',
  });
  addGlowingSignRig(g, makeSign, 'UMTRI • VEHICLE SYSTEMS LAB', {
    x: -27.2, y: 9.8, z: 0, rotY: -Math.PI / 2, w: 15.0, h: 1.9,
    bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

// ============================================================================
// 3. W.K. KELLOGG EYE CENTER & PARKING STRUCTURE (WALL ST / BROADWAY / RIVER)
// ============================================================================
function buildKelloggEyeCenter3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // Stepped 3-Story Indiana Limestone & Curtain-Glass Clinical Podium (w = 46, d = 16, h = 11.6)
  const podium = build3DArchitecturalWing({
    w: 46,
    d: 16,
    h: 11.6,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 10,
    baysZ: 4,
    stories: 3,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(podium);

  // Soaring 8-Story Curved/Stepped Blue Curtain-Wall & Limestone Medical Tower (w = 32, d = 13.4, h = 34.5)
  const towerCore = new THREE.Mesh(
    new THREE.BoxGeometry(31.2, 22.8, 13.0),
    ARCH_MATS.blueCurtainGlass
  );
  towerCore.position.set(-2.5, 23.0, 0);
  towerCore.castShadow = true;
  towerCore.receiveShadow = true;
  g.add(towerCore);

  // Curved Semi-Cylindrical Glass Atrium Prou facing East/River Valley!
  const curvedProw = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 6.2, 33.4, 20),
    ARCH_MATS.blueCurtainGlass
  );
  curvedProw.position.set(13.2, 16.8, 0);
  curvedProw.castShadow = true;
  const prowCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(6.55, 6.55, 1.1, 20),
    ARCH_MATS.limestoneLight
  );
  prowCrown.position.set(13.2, 33.9, 0);
  prowCrown.castShadow = false;
  g.add(curvedProw, prowCrown);

  // Warm interior glowing clinical bands + batched limestone piers & aluminum mullions
  const trimBoxes = [];
  for (let fl = 0; fl < 6; fl++) {
    const fy = 13.6 + fl * 3.6;
    trimBoxes.push(
      { x: -2.5, y: fy, z: 6.58, w: 31.6, h: 0.42, d: 0.25 },
      { x: -2.5, y: fy, z: -6.58, w: 31.6, h: 0.42, d: 0.25 }
    );
    if (fl % 2 === 0) {
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(12.0, 2.1, 13.18),
        mats.storefrontGlowMat
      );
      glow.position.set(-6.0 + (fl % 3) * 4.5, fy + 1.6, 0);
      glow.castShadow = false;
      g.add(glow);
    }
  }
  // West Bookend Indiana Limestone Shear-Wall Pier + Rooftop Crown Cornice
  const westPier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 34.0, 13.6), ARCH_MATS.limestoneLight);
  westPier.position.set(-18.2, 17.0, 0);
  g.add(westPier);
  const crown = new THREE.Mesh(new THREE.BoxGeometry(32.4, 1.15, 13.8), ARCH_MATS.limestoneLight);
  crown.position.set(-2.5, 34.2, 0);
  const mech = new THREE.Mesh(new THREE.BoxGeometry(16.0, 2.8, 7.6), ARCH_MATS.precastWhite);
  mech.position.set(-3.0, 36.1, 0);
  g.add(crown, mech);

  const trimInst = createBatchedBoxInstances(trimBoxes, ARCH_MATS.limestoneLight, {
    castShadow: false,
    receiveShadow: false,
  });
  if (trimInst) g.add(trimInst);

  // Covered Patient Drop-Off Canopy (Porte-Cochere) extending toward South-East Drop-Off Plaza
  const dropCanopy = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.46, 4.6), ARCH_MATS.precastWhite);
  dropCanopy.position.set(11.0, 4.35, 9.8);
  dropCanopy.castShadow = false;
  const canopyGlow = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.12, 3.4), mats.storefrontGlowMat);
  canopyGlow.position.set(11.0, 4.08, 9.8);
  canopyGlow.castShadow = false;
  g.add(dropCanopy, canopyGlow);

  for (const cx of [4.2, 17.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.2, 10), ARCH_MATS.limestone);
    col.position.set(cx, 2.1, 11.4);
    col.castShadow = false;
    g.add(col);
  }

  // Dual North (Huron River / North Campus) & South (Fuller Rd / Medical Center) Signage
  addGlowingSignRig(g, makeSign, 'KELLOGG EYE CENTER', {
    x: -2.5, y: 32.2, z: 6.82, rotY: 0, w: 22.5, h: 2.35,
    bg: '#00274c', fg: '#ffcb05',
    subText: 'MICHIGAN MEDICINE • WALL ST OPHTHALMOLOGY TOWER',
  });
  addGlowingSignRig(g, makeSign, 'W.K. KELLOGG EYE CENTER', {
    x: -2.5, y: 32.2, z: -6.82, rotY: Math.PI, w: 22.5, h: 2.35,
    bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

function buildKelloggParkingStructure3D(makeSign) {
  const g = new THREE.Group();
  const W = 40;
  const D = 15.5;
  const H = 15.2;

  // Dark recessed interior shadow core
  const core = new THREE.Mesh(new THREE.BoxGeometry(W - 1.4, H - 0.6, D - 1.4), ARCH_MATS.graniteDark);
  core.position.y = (H - 0.6) * 0.5;
  core.castShadow = true;
  g.add(core);

  // 4 Open Precast Concrete Parking Deck Spandrel Bands + Brick Structural Piers
  const spandrels = [];
  for (let lv = 0; lv < 4; lv++) {
    const ly = 1.6 + lv * 3.6;
    spandrels.push(
      { x: 0, y: ly, z: D / 2 - 0.3, w: W, h: 1.25, d: 0.6 },
      { x: 0, y: ly, z: -D / 2 + 0.3, w: W, h: 1.25, d: 0.6 },
      { x: -W / 2 + 0.3, y: ly, z: 0, w: 0.6, h: 1.25, d: D },
      { x: W / 2 - 0.3, y: ly, z: 0, w: 0.6, h: 1.25, d: D }
    );
  }
  const spandrelInst = createBatchedBoxInstances(spandrels, ARCH_MATS.precastWhite, {
    castShadow: false,
    receiveShadow: true,
  });
  if (spandrelInst) g.add(spandrelInst);

  const piers = [];
  for (let px = -18; px <= 18; px += 9) {
    piers.push(
      { x: px, y: H / 2, z: D / 2 - 0.35, w: 1.3, h: H, d: 0.8 },
      { x: px, y: H / 2, z: -D / 2 + 0.35, w: 1.3, h: H, d: 0.8 }
    );
  }
  const pierInst = createBatchedBoxInstances(piers, NW_RED_BRICK, {
    castShadow: false,
    receiveShadow: true,
  });
  if (pierInst) g.add(pierInst);

  // Corner Glazed Stair & Elevator Tower facing Patient Drop-Off Loop
  const stair = new THREE.Mesh(new THREE.BoxGeometry(5.2, H + 2.0, 5.2), ARCH_MATS.blueCurtainGlass);
  stair.position.set(-W / 2 + 2.4, (H + 2.0) * 0.5, D / 2 - 2.2);
  g.add(stair);

  addGlowingSignRig(g, makeSign, 'P • KELLOGG EYE PARKING', {
    x: 2.5, y: 13.4, z: D / 2 + 0.25, rotY: 0, w: 18.0, h: 1.9,
    bg: '#00274c', fg: '#38bdf8',
    subText: 'PATIENT & VISITOR STRUCTURE • WALL ST',
  });

  return g;
}

// ============================================================================
// 4. NORTHWOOD I–V STUDENT APARTMENTS & WOODED TOWNHOMES
// ============================================================================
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

    // Punched 2-story apartment windows + glowing entry stoops (batched!)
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
      // Entry porch canopy & warm porch lantern every 3rd bay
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

    // Lower brick masonry base + upper cedar wood-trimmed clapboard story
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

      // Covered townhome stoop + warm evening porch light!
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

  // Helper: UM Brick & Limestone Northwood Monument Sign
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

  // Helper: Playground & Picnic Area for Northwood IV & V family/graduate townhomes
  function addPlaygroundAndPicnic(cx, cz) {
    const pg = new THREE.Group();
    pg.position.set(cx, 0, cz);

    // Mulch/sand safety border
    const pad = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.1, 8.5), NW_CEDAR_SIDING);
    pad.position.y = 0.05;
    pad.receiveShadow = true;
    pg.add(pad);

    // Climbing play tower + maize canopy + blue slide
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

    // Swing-set A-frame + twin picnic tables
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.8, 6), mats.redSafety);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(2.8, 2.25, -0.6);
    pg.add(bar);
    for (const sx of [1.0, 4.6]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.35, 6), ARCH_MATS.steelMullion);
      leg.position.set(sx, 1.16, -0.6);
      pg.add(leg);
    }

    for (const tx of [-3.2, 3.2]) {
      woodTrimBoxes.push(
        { x: cx + tx, y: 0.78, z: cz + 5.8, w: 2.2, h: 0.09, d: 1.0 },
        { x: cx + tx, y: 0.46, z: cz + 5.0, w: 2.2, h: 0.07, d: 0.34 },
        { x: cx + tx, y: 0.46, z: cz + 6.6, w: 2.2, h: 0.07, d: 0.34 }
      );
    }
    nwGroup.add(pg);
  }

  // --- (1) NORTHWOOD I (West North Campus Woods off Duffield St: X = -294..-222, Z = -466..-396) ---
  const nw1Lawn = new THREE.Mesh(new THREE.PlaneGeometry(58, 56), mats.courtyardGrass);
  nw1Lawn.rotation.x = -Math.PI / 2;
  nw1Lawn.position.set(-264, 0.042, -431);
  nw1Lawn.receiveShadow = true;
  nwGroup.add(nw1Lawn);

  addGardenApartmentBar({ x: -262, z: -456, w: 38, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood I' });
  addGardenApartmentBar({ x: -286, z: -431, w: 10.5, d: 34, brickMat: NW_TAN_BRICK });
  addGardenApartmentBar({ x: -262, z: -406, w: 38, d: 10.5, brickMat: NW_RED_BRICK });

  // Drivable parking bay off Duffield St (-205) + courtyard sidewalks
  asphaltDriveBoxes.push({ x: -229, y: 0.0325, z: -431, w: 20, h: 0.065, d: 24 });
  for (let sz = -440; sz <= -422; sz += 4.2) {
    stripeBoxes.push({ x: -233, y: 0.088, z: sz, w: 4.8, h: 0.03, d: 0.14 });
  }
  walkwayBoxes.push(
    { x: -260, y: 0.07, z: -431, w: 34, h: 0.14, d: 2.6 },
    { x: -262, y: 0.07, z: -431, w: 2.6, h: 0.14, d: 36 }
  );
  addNorthwoodMonument(-223, -446, Math.PI / 2, 'NORTHWOOD I', 'UM STUDENT APARTMENTS');

  // --- (2) NORTHWOOD II (Northwest Woods off Duffield St & Plymouth Rd: X = -294..-222, Z = -566..-500) ---
  const nw2Lawn = new THREE.Mesh(new THREE.PlaneGeometry(58, 54), mats.courtyardGrass);
  nw2Lawn.rotation.x = -Math.PI / 2;
  nw2Lawn.position.set(-264, 0.042, -533);
  nw2Lawn.receiveShadow = true;
  nwGroup.add(nw2Lawn);

  addGardenApartmentBar({ x: -262, z: -557, w: 38, d: 10.5, brickMat: NW_TAN_BRICK, label: 'Northwood II', mapColor: '#b45309' });
  addGardenApartmentBar({ x: -286, z: -533, w: 10.5, d: 32, brickMat: NW_RED_BRICK, mapColor: '#b45309' });
  addGardenApartmentBar({ x: -262, z: -509, w: 38, d: 10.5, brickMat: NW_TAN_BRICK, mapColor: '#b45309' });

  asphaltDriveBoxes.push({ x: -229, y: 0.0325, z: -533, w: 20, h: 0.065, d: 24 });
  for (let sz = -542; sz <= -524; sz += 4.2) {
    stripeBoxes.push({ x: -233, y: 0.088, z: sz, w: 4.8, h: 0.03, d: 0.14 });
  }
  walkwayBoxes.push(
    { x: -260, y: 0.07, z: -533, w: 34, h: 0.14, d: 2.6 },
    { x: -262, y: 0.07, z: -533, w: 2.6, h: 0.14, d: 34 }
  );
  addNorthwoodMonument(-223, -548, Math.PI / 2, 'NORTHWOOD II', 'COURTYARD RESIDENCES');

  // --- (3) NORTHWOOD III (Beal Ave / Bishop St & Plymouth Rd: X = 178..224, Z = -694..-604) ---
  const nw3Lawn = new THREE.Mesh(new THREE.PlaneGeometry(44, 78), mats.courtyardGrass);
  nw3Lawn.rotation.x = -Math.PI / 2;
  nw3Lawn.position.set(201, 0.042, -650);
  nw3Lawn.receiveShadow = true;
  nwGroup.add(nw3Lawn);

  addGardenApartmentBar({ x: 201, z: -684, w: 34, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood III' });
  addGardenApartmentBar({ x: 185.5, z: -652, w: 10.0, d: 34, brickMat: NW_TAN_BRICK });
  addGardenApartmentBar({ x: 216.5, z: -652, w: 10.0, d: 34, brickMat: NW_RED_BRICK });

  // Drivable South Resident Parking Bay off Plymouth Rd (-585)
  asphaltDriveBoxes.push({ x: 201, y: 0.0325, z: -613, w: 34, h: 0.065, d: 18 });
  for (let sx = 188; sx <= 214; sx += 4.3) {
    stripeBoxes.push({ x: sx, y: 0.088, z: -618, w: 0.14, h: 0.03, d: 4.8 });
  }
  walkwayBoxes.push({ x: 201, y: 0.07, z: -652, w: 2.6, h: 0.14, d: 46 });
  addNorthwoodMonument(201, -603.5, 0, 'NORTHWOOD III', 'BEAL & PLYMOUTH APARTMENTS');

  // --- (4) NORTHWOOD IV (Wood-Trimmed/Brick Townhomes along Upland & Traverwood: X = -284..-126, Z = -738..-674) ---
  // Curved / angled drivable asphalt access loops off Traverwood Dr (Z = -755) & Upland Dr (X = -205)
  asphaltDriveBoxes.push(
    { x: -252, y: 0.0325, z: -708, w: 54, h: 0.065, d: 8.2 },
    { x: -252, y: 0.0325, z: -728, w: 8.2, h: 0.065, d: 28 },
    { x: -157.5, y: 0.0325, z: -708, w: 54, h: 0.065, d: 8.2 },
    { x: -157.5, y: 0.0325, z: -728, w: 8.2, h: 0.065, d: 28 }
  );
  addTownhomeClusterBlock({ x: -269, z: -724, w: 22, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood IV' });
  addTownhomeClusterBlock({ x: -235, z: -724, w: 22, d: 10.5, brickMat: NW_TAN_BRICK });
  addTownhomeClusterBlock({ x: -252, z: -691, w: 38, d: 10.5, brickMat: NW_RED_BRICK });

  addTownhomeClusterBlock({ x: -174, z: -724, w: 21, d: 10.5, brickMat: NW_TAN_BRICK });
  addTownhomeClusterBlock({ x: -141, z: -724, w: 21, d: 10.5, brickMat: NW_RED_BRICK });
  addTownhomeClusterBlock({ x: -165, z: -691, w: 28, d: 10.5, brickMat: NW_TAN_BRICK });
  addPlaygroundAndPicnic(-138, -691);
  addNorthwoodMonument(-236, -739.2, Math.PI, 'NORTHWOOD IV', 'WOODED TOWNHOMES');

  // --- (5) NORTHWOOD V (Northeast Wooded Townhomes along Stone Rd / Nixon / Traverwood: X = 178..330, Z = -814..-686) ---
  // Curved / looped drivable access drive entering north from Stone Rd / Nixon intersection (240, -755)
  asphaltDriveBoxes.push(
    { x: 240, y: 0.0325, z: -782, w: 9.0, h: 0.065, d: 26 },
    { x: 254, y: 0.0325, z: -792, w: 136, h: 0.065, d: 8.2 },
    { x: 292, y: 0.0325, z: -726, w: 8.5, h: 0.065, d: 28 },
    { x: 292, y: 0.0325, z: -712, w: 58, h: 0.065, d: 8.2 }
  );
  addTownhomeClusterBlock({ x: 204, z: -806, w: 36, d: 10.5, brickMat: NW_RED_BRICK, label: 'Northwood V' });
  addTownhomeClusterBlock({ x: 204, z: -778, w: 32, d: 10.0, brickMat: NW_TAN_BRICK });
  addTownhomeClusterBlock({ x: 286, z: -806, w: 42, d: 10.5, brickMat: NW_TAN_BRICK });
  addTownhomeClusterBlock({ x: 298, z: -778, w: 30, d: 10.0, brickMat: NW_RED_BRICK });
  addTownhomeClusterBlock({ x: 292, z: -696, w: 42, d: 10.5, brickMat: NW_RED_BRICK });
  addPlaygroundAndPicnic(264, -778);
  addNorthwoodMonument(252, -771.5, 0, 'NORTHWOOD V', 'STONE RD TOWNHOMES');

  // Flush all batched Northwood geometry into shared InstancedMeshes (minimal draw calls!)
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

  // Mature Michigan Oaks & Autumn Maples tucking Northwood I–V into lush wooded enclaves
  if (addTree) {
    const nwTrees = [
      // Northwood I & II western forest buffer
      [-310, -402, 1.25], [-312, -432, 1.3], [-308, -462, 1.2], [-252, -431, 1.1],
      [-310, -505, 1.25], [-314, -535, 1.3], [-308, -562, 1.2], [-252, -533, 1.1],
      [-245, -482, 1.2], [-278, -482, 1.25], [-332, -445, 1.3], [-332, -520, 1.3],
      // Northwood III courtyard & perimeter oaks
      [201, -656, 1.15], [180, -692, 1.2], [222, -692, 1.2],
      // Northwood IV wooded hills
      [-286, -708, 1.25], [-218, -695, 1.2], [-286, -682, 1.2],
      [-190, -708, 1.2], [-124, -710, 1.25], [-222, -736, 1.15],
      // Northwood V northeast forest canopy
      [178, -812, 1.25], [234, -812, 1.2], [326, -812, 1.3],
      [178, -792, 1.2], [326, -792, 1.25], [262, -726, 1.2], [324, -726, 1.2],
    ];
    for (const [tx, tz, sc] of nwTrees) {
      addTree(tx, tz, sc);
    }
  }
}

// ============================================================================
// 5. PLYMOUTH ROAD CORRIDOR — REAL SHOPS, GROCERS, RESTAURANTS & HOTELS
// ============================================================================

// 5A. KROGER GROCERY ANCHOR (2641 Plymouth Rd — Blue/White Shield Parapet, Twin Glass Vestibules & Cart Corrals!)
function buildKrogerAnchor3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 78;
  const D = 40;
  const H = 11.4;

  // Main suburban grocery warehouse box + brick wainscot base + blue cornice band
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

  // Signature Central Kroger Blue-and-White Arch/Gable Sign Parapet Tower on South Frontage (+Z)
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
    subText: 'FRESH FOR EVERYONE • GROCERY & PHARMACY',
    fontSize: 64,
  });

  // Twin Wide Automatic Sliding-Glass Entrance Vestibules (West: Pharmacy & Deli, East: Produce & Pickup)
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

// 5B. PLYMOUTH GREEN CROSSINGS (Mixed-Use Brick/Glass Retail Plaza with Residential Lofts Above!)
function buildPlymouthGreenCrossings3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();

  // 4-story mixed-use wing facing North onto Plymouth Rd (-Z)
  const wing = build3DArchitecturalWing({
    w: 58,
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
    awningFaces: ['north', 'south'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  // Upper-level residential loft balconies + glowing ground-floor boutique/cafe windows facing Plymouth Rd (-Z)
  const balconyBoxes = [];
  for (let bx = -22; bx <= 22; bx += 11) {
    const shopGlow = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 0.25), mats.storefrontGlowMat);
    shopGlow.position.set(bx, 2.2, -10.05);
    shopGlow.castShadow = false;
    g.add(shopGlow);

    for (const ly of [9.0, 13.4]) {
      balconyBoxes.push(
        { x: bx, y: ly, z: -10.85, w: 6.4, h: 0.24, d: 1.65 },
        { x: bx, y: ly + 0.58, z: -11.6, w: 6.4, h: 0.92, d: 0.1 }
      );
    }
  }
  const balcInst = createBatchedBoxInstances(balconyBoxes, ARCH_MATS.charcoalMetal, {
    castShadow: false,
    receiveShadow: false,
  });
  if (balcInst) g.add(balcInst);

  // Corner Glass Loft Atrium Feature
  const cornerGlass = new THREE.Mesh(new THREE.BoxGeometry(10.5, 19.4, 8.5), ARCH_MATS.emeraldCurtainGlass);
  cornerGlass.position.set(-24.2, 9.7, -6.2);
  g.add(cornerGlass);

  addGlowingSignRig(g, makeSign, 'PLYMOUTH GREEN CROSSINGS', {
    x: 2.0, y: 16.4, z: -10.35, rotY: Math.PI, w: 25.0, h: 2.2,
    bg: '#0f172a', fg: '#fde047',
    subText: 'SHOPS • CAFES • UPPER URBAN LOFTS',
  });

  return g;
}

// 5C. PLUM MARKET (3601 Plymouth Rd — Upscale Natural Grocer with Warm Cedar Wood Facade & Glass Atrium!)
function buildPlumMarket3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 50;
  const D = 24;
  const H = 11.2;

  const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), PLUM_CHARCOAL_BRICK);
  base.position.y = H * 0.5;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Warm Architectural Cedar-Wood Horizontal Slat Cladding across South Frontage (+Z)
  const cedarScreen = new THREE.Mesh(new THREE.BoxGeometry(31.5, 6.8, 0.55), mats.plumCedar);
  cedarScreen.position.set(-7.5, 6.8, D * 0.5 + 0.22);
  cedarScreen.castShadow = false;
  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 2.4, D + 0.4), ARCH_MATS.limestone);
  stonePlinth.position.y = 1.2;
  g.add(cedarScreen, stonePlinth);

  // Soaring Warm-Lit Clear-Glass Market Entrance Pavilion on South-East Corner
  const atrium = new THREE.Mesh(new THREE.BoxGeometry(17.5, 12.2, 8.0), ARCH_MATS.blueCurtainGlass);
  atrium.position.set(15.2, 6.1, D * 0.5 - 2.4);
  const marketGlow = new THREE.Mesh(new THREE.BoxGeometry(15.4, 4.6, 0.35), mats.storefrontGlowMat);
  marketGlow.position.set(15.2, 2.6, D * 0.5 + 1.65);
  marketGlow.castShadow = false;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.42, 4.2), ARCH_MATS.charcoalMetal);
  canopy.position.set(14.5, 4.85, D * 0.5 + 2.6);
  canopy.castShadow = false;
  g.add(atrium, marketGlow, canopy);

  addGlowingSignRig(g, makeSign, 'PLUM MARKET', {
    x: -7.0, y: 7.4, z: D * 0.5 + 0.65, rotY: 0, w: 20.5, h: 2.6,
    bg: '#3b0764', fg: '#fef3c7', border: '#d97706',
    subText: 'ALL NATURAL • ORGANIC • ZINGERMANS BAKEHOUSE & WINE',
  });

  return g;
}

// 5D. CVS PHARMACY (Corner Red-Brick Pharmacy with Chamfered Corner Canopy & Drive-Thru!)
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

  // Signature Corner Glass Entry Tower + Red CVS Canopy Overhang on South-East Corner
  const cornerTower = new THREE.Mesh(new THREE.BoxGeometry(8.5, 10.6, 8.5), ARCH_MATS.precastWhite);
  cornerTower.position.set(W * 0.5 - 3.6, 5.3, D * 0.5 - 3.6);
  const cornerGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.2, 6.8), mats.storefrontGlowMat);
  cornerGlass.position.set(W * 0.5 - 3.2, 2.6, D * 0.5 - 3.2);
  cornerGlass.castShadow = false;
  const redCanopy = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.55, 10.6), mats.cvsRed);
  redCanopy.position.set(W * 0.5 - 3.0, 5.35, D * 0.5 - 3.0);
  redCanopy.castShadow = false;
  g.add(cornerTower, cornerGlass, redCanopy);

  // West Drive-Thru Pharmacy Window Canopy
  const driveCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 6.4), mats.cvsRed);
  driveCanopy.position.set(-W * 0.5 - 1.8, 4.2, 0);
  driveCanopy.castShadow = false;
  g.add(driveCanopy);

  addGlowingSignRig(g, makeSign, 'CVS pharmacy', {
    x: 2.0, y: 8.2, z: D * 0.5 + 0.55, rotY: 0, w: 16.5, h: 2.15,
    bg: '#b91c1c', fg: '#ffffff', border: '#ffffff',
    subText: 'OPEN 24 HOURS • DRIVE-THRU PHARMACY',
  });
  addGlowingSignRig(g, makeSign, 'CVS pharmacy', {
    x: W * 0.5 + 0.55, y: 8.2, z: 1.5, rotY: Math.PI / 2, w: 13.5, h: 1.95,
    bg: '#b91c1c', fg: '#ffffff', border: '#ffffff',
  });

  return g;
}

// 5E. LUCKY KITCHEN & NO THAI! PLAZA (Iconic North Campus Courtyard Strip Plaza with Glowing Storefronts!)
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

  // 3 Distinct Glowing Evening Storefronts along South Facade (+Z facing Plymouth Rd):
  // West Anchor: LUCKY KITCHEN | Center-East Anchor: NO THAI! | East Cap: COURTYARD BOBA & BAGELS
  const bays = [
    {
      cx: -16.5, bw: 17.5, awningMat: mats.luckyCrimson,
      title: 'LUCKY KITCHEN', sub: 'AUTHENTIC CHINESE • TAKEOUT & DELIVERY',
      bg: '#991b1b', fg: '#fde047', border: '#fde047',
    },
    {
      cx: 1.5, bw: 17.5, awningMat: mats.noThaiOrange,
      title: 'NO THAI!', sub: 'PAD THAI • DRUNKEN NOODLES • SWEET & SPICY',
      bg: '#1c1917', fg: '#fb923c', border: '#f97316',
    },
    {
      cx: 18.5, bw: 14.5, awningMat: mats.evergreenMat,
      title: 'COURTYARD BOBA & CAFE', sub: 'BUBBLE TEA • ESPRESSO • BAGELS',
      bg: '#064e3b', fg: '#fef08a', border: '#34d399',
    },
  ];

  for (const bay of bays) {
    // Raised storefront parapet accent
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(bay.bw - 0.6, 1.5, 1.2), NW_RED_BRICK);
    parapet.position.set(bay.cx, H + 0.75, D * 0.5 - 0.5);
    parapet.castShadow = false;

    // Warm glowing evening dining room windows
    const glass = new THREE.Mesh(new THREE.BoxGeometry(bay.bw - 2.2, 3.5, 0.35), mats.storefrontGlowMat);
    glass.position.set(bay.cx, 2.2, D * 0.5 + 0.08);
    glass.castShadow = false;

    // Sloped fabric storefront awning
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

// 5F. STANDALONE / BOUTIQUE PLYMOUTH RD RESTAURANTS (Carson's, Rappourt, Evergreen, Panera Bread)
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

  // Warm glowing storefront window band + sloped awning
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

// 5G. DOUBLETREE BY HILTON ANN ARBOR NORTH (3600 Plymouth Rd — Mid-Rise Hotel + Drive-Under Portico!)
function buildDoubleTreeHotel3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 56;
  const D = 20;
  const H = 23.6;

  // 6-story warm brick & reflective curtain-glass hotel tower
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

  // Center Vertical Curtain-Glass Lobby & Atrium Spine + Scattered Warm Guestroom Windows
  const glassSpine = new THREE.Mesh(new THREE.BoxGeometry(14.5, H + 1.2, D + 0.4), ARCH_MATS.darkGlass);
  glassSpine.position.set(0, (H + 1.2) * 0.5, 0);
  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(13.2, 4.0, 0.45), mats.storefrontGlowMat);
  lobbyGlow.position.set(0, 2.3, D * 0.5 + 0.15);
  lobbyGlow.castShadow = false;
  g.add(glassSpine, lobbyGlow);

  // Wide Cantilevered Drive-Under Porte-Cochere Portico (+Z south over circular drop-off lane, 4.6m clearance!)
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.65, 9.6), ARCH_MATS.precastWhite);
  porticoRoof.position.set(0, 4.95, D * 0.5 + 4.8);
  porticoRoof.castShadow = true;
  const porticoSoffit = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.14, 7.2), mats.storefrontGlowMat);
  porticoSoffit.position.set(0, 4.58, D * 0.5 + 4.8);
  porticoSoffit.castShadow = false;
  g.add(porticoRoof, porticoSoffit);

  // Outer portico columns set wide apart (15.4m clear span) outside the drive-through lane
  for (const px of [-7.8, 7.8]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.65, 0.85), NW_RED_BRICK);
    col.position.set(px, 2.32, D * 0.5 + 8.8);
    col.castShadow = false;
    g.add(col);
  }

  addGlowingSignRig(g, makeSign, 'DoubleTree by Hilton', {
    x: 0, y: H - 1.6, z: D * 0.5 + 0.42, rotY: 0, w: 24.5, h: 2.4,
    bg: '#0f172a', fg: '#fde68a', border: '#38bdf8',
    subText: 'ANN ARBOR NORTH • CONFERENCE CENTER & LOUNGE',
  });
  addGlowingSignRig(g, makeSign, 'DOUBLETREE GUEST DROP-OFF', {
    x: 0, y: 5.55, z: D * 0.5 + 9.65, rotY: 0, w: 14.0, h: 1.25,
    bg: '#1e293b', fg: '#ffffff', fontSize: 32,
  });

  return g;
}

// 5H. RED ROOF INN PLUS+ (3621 Plymouth Rd — Classic Low-Rise Motel/Inn with Bright Crimson Roof Accents!)
function buildRedRoofInnPlus3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 44;
  const D = 17;
  const H = 9.4;

  // Upgraded crisp white stucco & charcoal-accented 3-story motel wing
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

  // Signature Bold Crimson-Red Pitched Roof & Upgraded Center "PLUS+" Lobby Tower!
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
    subText: 'ANN ARBOR • U OF M NORTH',
  });

  return g;
}

// 5I. RESIDENCE INN ANN ARBOR NORTH (Extended-Stay Multi-Wing Brick & Clapboard Siding Hotel!)
function buildResidenceInnNorth3D(makeSign) {
  const mats = getSharedExpansionMats();
  const g = new THREE.Group();
  const W = 66;
  const D = 22;
  const H = 14.8;

  // Center 4-story brick hearth & lobby lodge + flanking multi-wing clapboard-siding residential suites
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

  // Timber & brick entry porte-cochere canopy on South Frontage (+Z)
  const canopy = createPitchedRoofMesh(11.0, 5.2, 2.1, SHINGLE_CHARCOAL, true);
  canopy.position.set(0, 4.2, D * 0.5 + 2.2);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.2, 0.35), mats.storefrontGlowMat);
  glow.position.set(0, 2.1, D * 0.5 + 0.15);
  glow.castShadow = false;
  g.add(canopy, glow);

  addGlowingSignRig(g, makeSign, 'Residence Inn • Marriott', {
    x: 0, y: 12.6, z: D * 0.5 + 0.4, rotY: 0, w: 20.5, h: 2.15,
    bg: '#7f1d1d', fg: '#fef3c7', border: '#fde68a',
    subText: 'EXTENDED-STAY SUITES • ANN ARBOR NORTH',
  });

  return g;
}

// ============================================================================
// MASTER ENTRY POINT — ASSEMBLES ALL NORTH CAMPUS & PLYMOUTH RD EXPANSIONS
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
  // 1. MCITY (Autonomous Vehicle Test Facility — Baxter Rd & Hubbard Rd)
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
  // 2. UMTRI (UM Transportation Research Institute — Huron Pkwy & Hubbard/Baxter)
  // --------------------------------------------------------------------------
  placeLandmark3D(buildUmtriComplex3D(makeLabelTexture), {
    x: 394,
    z: -514,
    w: 54,
    d: 21,
    h: 13.5,
    label: 'UMTRI',
    minimapColor: '#b45309',
    plazaPad: 1.8,
  });

  // --------------------------------------------------------------------------
  // 3. KELLOGG EYE CENTER & ADJACENT PARKING STRUCTURE (Wall St / River Bluff)
  // --------------------------------------------------------------------------
  placeLandmark3D(buildKelloggEyeCenter3D(makeLabelTexture), {
    x: 80,
    z: -245.5,
    w: 46,
    d: 16,
    h: 34.5,
    label: 'Kellogg Eye Center',
    minimapColor: '#0284c7',
    plazaPad: 1.4,
  });

  placeLandmark3D(buildKelloggParkingStructure3D(makeLabelTexture), {
    x: 150,
    z: -245.5,
    w: 40,
    d: 15.5,
    h: 15.2,
    label: 'Kellogg Eye Parking Deck',
    minimapColor: '#64748b',
    plazaPad: 1.0,
  });

  // Wall St / Kellogg Eye Center street monument sign beside the patient drop-off loop
  const wallSign = new THREE.Group();
  wallSign.position.set(112, 0, -235.2);
  addGlowingSignRig(wallSign, makeLabelTexture, 'WALL ST • KELLOGG EYE DROP-OFF', {
    x: 0, y: 1.65, z: 0, rotY: 0, w: 6.4, h: 1.25,
    bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', fontSize: 32,
  });
  grounds.add(wallSign);

  // --------------------------------------------------------------------------
  // 4. NORTHWOOD I–V STUDENT APARTMENTS & WOODED TOWNHOMES
  // --------------------------------------------------------------------------
  buildNorthwoodHousing3D({
    worldGroup,
    colliders,
    mapBuildings,
    makeSign: makeLabelTexture,
    addTree,
  });

  // --------------------------------------------------------------------------
  // 5. PLYMOUTH ROAD CORRIDOR — SHOPS, RESTAURANTS, MIXED-USE & HOTELS
  // --------------------------------------------------------------------------
  // (A) Shops & Mixed-Use
  placeLandmark3D(buildKrogerAnchor3D(makeLabelTexture), {
    x: 26,
    z: -678,
    w: 78,
    d: 40,
    h: 12.2,
    label: 'Kroger',
    minimapColor: '#1d4ed8',
    plazaPad: 1.8,
  });

  placeLandmark3D(buildPlymouthGreenCrossings3D(makeLabelTexture), {
    x: 408,
    z: -553,
    w: 58,
    d: 20,
    h: 18.5,
    label: 'Plymouth Green Crossings',
    minimapColor: '#0f766e',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  placeLandmark3D(buildPlumMarket3D(makeLabelTexture), {
    x: 292,
    z: -642,
    w: 50,
    d: 24,
    h: 11.5,
    label: 'Plum Market',
    minimapColor: '#7e22ce',
    plazaPad: 1.6,
  });

  placeLandmark3D(buildCvsPharmacy3D(makeLabelTexture), {
    x: -252,
    z: -632,
    w: 28,
    d: 20,
    h: 9.4,
    label: 'CVS Pharmacy',
    minimapColor: '#dc2626',
    plazaPad: 1.4,
  });

  // (B) Restaurants & Dining Plazas
  placeLandmark3D(buildLuckyKitchenNoThaiPlaza3D(makeLabelTexture), {
    x: -157.5,
    z: -636,
    w: 52,
    d: 18,
    h: 9.2,
    label: 'Lucky Kitchen & No Thai! Plaza',
    minimapColor: '#ea580c',
    plazaPad: 1.4,
    brickPlaza: true,
  });

  placeLandmark3D(
    buildPlymouthRestaurant3D(makeLabelTexture, {
      w: 32,
      d: 19,
      h: 10.2,
      wallMat: NW_RED_BRICK,
      awningMat: mats.luckyCrimson,
      signFace: 'south',
      title: "CARSON'S AMERICAN BISTRO",
      subText: 'STEAKS • CHOPS • PATIO & COCKTAILS',
      signBg: '#450a0a',
      signFg: '#fde68a',
      hasGablePortico: true,
    }),
    {
      x: -64,
      z: -634,
      w: 32,
      d: 19,
      h: 10.2,
      label: "Carson's American Bistro",
      minimapColor: '#991b1b',
      plazaPad: 1.4,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildPlymouthRestaurant3D(makeLabelTexture, {
      w: 22,
      d: 18,
      h: 9.5,
      wallMat: PLUM_CHARCOAL_BRICK,
      awningMat: mats.plumCedar,
      signFace: 'south',
      title: 'RAPPOURT • TAPROOM',
      subText: 'CRAFT BEER • BURGERS • GASTROPUB',
      signBg: '#1e293b',
      signFg: '#fbbf24',
    }),
    {
      x: 99,
      z: -636,
      w: 22,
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
      w: 24,
      d: 18,
      h: 9.4,
      wallMat: NW_TAN_BRICK,
      awningMat: mats.evergreenMat,
      signFace: 'south',
      title: 'EVERGREEN RESTAURANT',
      subText: 'AUTHENTIC SZECHUAN & MANDARIN CUISINE',
      signBg: '#064e3b',
      signFg: '#fde047',
    }),
    {
      x: 129,
      z: -636,
      w: 24,
      d: 18,
      h: 9.4,
      label: 'Evergreen Restaurant',
      minimapColor: '#15803d',
      plazaPad: 1.2,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildPlymouthRestaurant3D(makeLabelTexture, {
      w: 24,
      d: 16,
      h: 8.8,
      wallMat: PLAZA_CREAM_STUCCO,
      awningMat: mats.paneraOlive,
      signFace: 'north',
      title: 'Panera BREAD',
      subText: 'BAKERY • SOUPS • CAFE & DRIVE-UP',
      signBg: '#3f4d2e',
      signFg: '#fef3c7',
    }),
    {
      x: 474,
      z: -554,
      w: 24,
      d: 16,
      h: 8.8,
      label: 'Panera Bread',
      minimapColor: '#65a30d',
      plazaPad: 1.2,
      brickPlaza: true,
    }
  );

  // (C) Hotels (DoubleTree by Hilton, Red Roof Inn PLUS+, Residence Inn)
  placeLandmark3D(buildDoubleTreeHotel3D(makeLabelTexture), {
    x: 398,
    z: -652,
    w: 56,
    d: 20,
    h: 23.8,
    label: 'DoubleTree by Hilton Ann Arbor North',
    minimapColor: '#0284c7',
    plazaPad: 1.5,
  });

  placeLandmark3D(buildRedRoofInnPlus3D(makeLabelTexture), {
    x: 472,
    z: -644,
    w: 44,
    d: 17,
    h: 10.6,
    label: 'Red Roof Inn PLUS+',
    minimapColor: '#dc2626',
    plazaPad: 1.2,
  });

  placeLandmark3D(buildResidenceInnNorth3D(makeLabelTexture), {
    x: 434,
    z: -714,
    w: 66,
    d: 22,
    h: 16.2,
    label: 'Residence Inn Ann Arbor North',
    minimapColor: '#b45309',
    plazaPad: 1.5,
  });

  // --------------------------------------------------------------------------
  // 6. BATCHED DRIVABLE PARKING LOTS, STRIPES, KROGER CART CORRALS & TREES
  // --------------------------------------------------------------------------
  // Non-overlapping paved asphalt parking bays across Plymouth Rd, UMTRI & Kellogg Eye (y_top = 0.065)
  const lotPads = [
    // Kellogg Eye Patient Drop-Off Loop & East Visitor Surface Lot
    { x: 116.5, z: -243.5, w: 23.0, d: 17.5 },
    { x: 193.0, z: -244.5, w: 38.0, d: 17.5 },
    // UMTRI Test Fleet Lot + East Plymouth Green / Panera Internal Drive
    { x: 462.0, z: -514.0, w: 58.0, d: 22.0 },
    { x: 436.0, z: -535.0, w: 118.0, d: 9.0 },
    // CVS Pharmacy Corner Lot
    { x: -250.0, z: -610.5, w: 48.0, d: 18.5 },
    // Lucky Kitchen & No Thai! Shared Plaza Parking Bay
    { x: -157.5, z: -613.0, w: 56.0, d: 23.0 },
    // Carson's American Bistro Compact Bay
    { x: -64.0, z: -611.5, w: 40.0, d: 20.0 },
    // Kroger Large Suburban Customer Parking Lot (96m x 53m!)
    { x: 26.0, z: -628.0, w: 96.0, d: 53.0 },
    // Rappourt & Evergreen Restaurant Shared Dining Bay
    { x: 114.5, z: -613.0, w: 58.0, d: 23.0 },
    // Plum Market Customer Lot
    { x: 292.0, z: -614.0, w: 66.0, d: 25.0 },
    // DoubleTree Porte-Cochere Drop-Off Loop + Front Hotel Lot
    { x: 398.0, z: -620.5, w: 66.0, d: 38.0 },
    // Red Roof Inn PLUS+ Exterior Motel Lot
    { x: 472.0, z: -617.5, w: 48.0, d: 31.0 },
    // Residence Inn North Courtyard Guest Lot
    { x: 434.0, z: -691.5, w: 72.0, d: 18.0 },
  ];

  const lotBoxes = lotPads.map((p) => ({
    x: p.x, y: 0.0325, z: p.z, w: p.w, h: 0.065, d: p.d,
  }));
  const lotInst = createBatchedBoxInstances(lotBoxes, mats.asphalt, {
    castShadow: false,
    receiveShadow: true,
  });
  if (lotInst) grounds.add(lotInst);

  // Batched White Stall Dividing Lines across ALL new parking lots (1 single InstancedMesh!)
  const lotStripes = [];
  const addRowStripes = (z, x0, x1, step = 4.4) => {
    for (let x = x0; x <= x1 + 0.05; x += step) {
      lotStripes.push({ x, y: 0.088, z, w: 0.16, h: 0.03, d: 4.8 });
    }
  };
  addRowStripes(-244.5, 175.8, 210.2, 4.4); // Kellogg Eye Visitor Lot
  addRowStripes(-514.0, 436.8, 487.2, 4.4); // UMTRI Lot
  addRowStripes(-608.0, -270.0, -230.0, 4.4); // CVS Lot
  addRowStripes(-608.0, -181.0, -134.0, 4.3); // Lucky Kitchen & No Thai! Bay
  addRowStripes(-608.0, -80.0, -48.0, 4.4);   // Carson's Bistro Bay
  // Kroger 3 double-loaded grocery rows (skipping x = 20..32 center pedestrian walk & cart corrals)
  for (const kz of [-645.0, -628.0, -611.0]) {
    addRowStripes(kz, -17.8, 17.4, 4.4);
    addRowStripes(kz, 34.6, 69.8, 4.4);
  }
  addRowStripes(-608.0, 89.0, 140.0, 4.3);  // Rappourt & Evergreen Bay
  addRowStripes(-613.5, 261.8, 322.2, 4.4); // Plum Market Lot
  addRowStripes(-612.0, 367.8, 428.2, 4.4); // DoubleTree Hotel Lot
  addRowStripes(-614.0, 452.0, 492.0, 4.4); // Red Roof Inn PLUS+ Lot
  addRowStripes(-691.5, 402.0, 466.0, 4.4); // Residence Inn Lot

  const lotStripeInst = createBatchedBoxInstances(lotStripes, mats.whiteStripe, {
    castShadow: false,
    receiveShadow: false,
  });
  if (lotStripeInst) grounds.add(lotStripeInst);

  // Kroger Shopping Cart Corrals (4 steel-and-blue corrals positioned cleanly in the center/edge islands, clear of parked stalls!)
  const corralRailBoxes = [];
  const corralSignPositions = [
    [-19.8, -636.5],
    [71.8,  -636.5],
    [-19.8, -619.5],
    [71.8,  -619.5],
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
      [-90, -615, 1.15], [-34, -618, 1.2], [-34, -662, 1.2],
      [79, -618, 1.15], [79, -662, 1.2], [146, -618, 1.15],
      [256, -648, 1.15], [328, -648, 1.15],
      [363, -648, 1.2], [438, -648, 1.15], [498, -648, 1.15],
      [386, -714, 1.2], [482, -714, 1.2],
      [362, -552, 1.15], [449, -552, 1.1], [496, -552, 1.15],
    ];
    for (const [tx, tz, sc] of corridorTrees) {
      addTree(tx, tz, sc);
    }
  }

  // --------------------------------------------------------------------------
  // 7. ANIMATED TWILIGHT / NIGHT PORCH LIGHTS, STOREFRONTS & MCITY FLASHERS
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
