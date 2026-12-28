import * as THREE from 'three';
import { createTiledPbrMaterial } from './pbrTextures.js';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
  createBatchedBoxInstances,
} from './architecture3D.js';

// Shared cached PBR masonry materials across Central Campus infill buildings (low draw-call footprint)
const UM_COLLEGIATE_BRICK = getMasonryMaterial('#7d2f24', '#521c15', { style: 'brick', repeatX: 3, repeatY: 3 });
const UM_TUDOR_DARK_BRICK = getMasonryMaterial('#63241c', '#3d140f', { style: 'brick', repeatX: 3, repeatY: 3 });
const UM_SALMON_BRICK = getMasonryMaterial('#9a4632', '#682b1c', { style: 'brick', repeatX: 3, repeatY: 3 });
const UM_BUFF_BRICK = getMasonryMaterial('#bfa582', '#8e7556', { style: 'brick', repeatX: 3, repeatY: 3 });
const UM_FIELDSTONE_BASE = getMasonryMaterial('#756a60', '#453d36', { style: 'limestone', repeatX: 3, repeatY: 2 });
const BRICK_WALK_MAT = getMasonryMaterial('#8a3f30', '#592319', { style: 'brick', repeatX: 4, repeatY: 10 });

const WALKWAY_CONCRETE_MAT = createTiledPbrMaterial('concrete', {
  width: 12,
  depth: 12,
  tileMeters: 5,
  tintHex: 0xd8d5cc,
  roughness: 0.88,
  metalness: 0.03,
  normalScale: 0.52,
});

const CAMPUS_LAWN_MAT = createTiledPbrMaterial('grass', {
  width: 84,
  depth: 84,
  tileMeters: 14,
  tintHex: 0x3b733c,
  variant: 'mowed',
  roughness: 0.96,
  metalness: 0.0,
  normalScale: 0.5,
});

const HEDGE_FOLIAGE_MAT = new THREE.MeshStandardMaterial({ color: 0x235328, roughness: 0.88 });
const GREEN_ROOF_TURF_MAT = new THREE.MeshStandardMaterial({ color: 0x357a38, roughness: 0.9 });
const BENCH_WOOD_MAT = new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.74 });
const BIKE_MAIZE_MAT = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.36, metalness: 0.35 });
const BIKE_BLUE_MAT = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.36, metalness: 0.35 });
const LAMP_BULB_MAT = new THREE.MeshStandardMaterial({
  color: 0xfff4c8,
  emissive: 0xffcf70,
  emissiveIntensity: 0.45,
  roughness: 0.22,
});

function addSignRig(parent, makeSign, text, {
  x = 0,
  y = 5.2,
  z = 0,
  rotY = 0,
  w = 13.5,
  h = 2.0,
  bg = '#00274c',
  fg = '#ffcb05',
  subText = '',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, h + 0.3, 0.26), ARCH_MATS.graniteDark);
  back.castShadow = false;
  const tex = makeSign(text, { bg, fg, border: fg, fontSize: 40, subText });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  front.position.z = 0.15;
  rig.add(back, front);
  parent.add(rig);
}

// ============================================================================
// 1. DIAG / CENTRAL CAMPUS BUILDINGS
// ============================================================================

// 1A. MASON HALL & HAVEN HALL (Attached rear wings behind Angell Hall + Elevated Fishbowl Glass Connector)
export function buildMasonHall3D(makeSign) {
  const g = new THREE.Group();

  const mainWing = build3DArchitecturalWing({
    w: 8.2,
    d: 13.0,
    h: 16.4,
    wallMat: UM_SALMON_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 2,
    baysZ: 4,
    stories: 4,
    groundHeight: 3.4,
    roofType: 'flat_cornice',
    rooftopUnits: false,
  });
  g.add(mainWing);

  // Limestone Diag-facing study lobby trim (+X)
  const portalCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.34, 4.6), ARCH_MATS.limestoneLight);
  portalCanopy.position.set(4.45, 3.65, 2.2);
  portalCanopy.castShadow = false;
  g.add(portalCanopy);

  addSignRig(g, makeSign, 'MASON HALL', {
    x: 4.35,
    y: 5.0,
    z: 0,
    rotY: Math.PI / 2,
    w: 8.8,
    h: 1.45,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'LSA CLASSROOMS & AUDITORIA',
  });

  return g;
}

export function buildHavenHall3D(makeSign) {
  const g = new THREE.Group();

  const mainWing = build3DArchitecturalWing({
    w: 8.2,
    d: 13.0,
    h: 17.4,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 2,
    baysZ: 4,
    stories: 4,
    groundHeight: 3.6,
    roofType: 'flat_cornice',
    rooftopUnits: false,
  });
  g.add(mainWing);

  // Stepped top limestone faculty seminar penthouse
  const topSetback = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.2, 9.8), ARCH_MATS.limestone);
  topSetback.position.set(0.2, 18.7, 0);
  topSetback.castShadow = false;
  g.add(topSetback);

  addSignRig(g, makeSign, 'HAVEN HALL', {
    x: 4.35,
    y: 5.1,
    z: 0,
    rotY: Math.PI / 2,
    w: 8.8,
    h: 1.45,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'HISTORY & POLITICAL SCIENCE',
  });

  return g;
}

// Elevated glazed "Fishbowl" / Tisch Sky-Atrium bridging Angell, Mason & Haven above the E-W Diag walk (6.4m clear headroom!)
function buildAngellFishbowlSkybridge3D(makeSign) {
  const bridge = new THREE.Group();
  bridge.position.set(33.7, 0, 58.0);

  const soffit = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.46, 13.4), ARCH_MATS.limestoneLight);
  soffit.position.y = 6.65;
  soffit.castShadow = true;
  const glassHall = new THREE.Mesh(new THREE.BoxGeometry(5.8, 6.8, 13.0), ARCH_MATS.blueCurtainGlass);
  glassHall.position.y = 10.25;
  glassHall.castShadow = true;
  const warmStudyCore = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 11.4), ARCH_MATS.warmWindowGlass);
  warmStudyCore.position.y = 10.1;
  const corniceCap = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.55, 13.6), ARCH_MATS.limestoneLight);
  corniceCap.position.y = 13.92;
  const skylightRidge = createPitchedRoofMesh(4.4, 11.4, 1.05, ARCH_MATS.skylightGlass, false);
  skylightRidge.position.y = 14.2;
  skylightRidge.castShadow = false;
  bridge.add(soffit, glassHall, warmStudyCore, corniceCap, skylightRidge);

  const mullionBoxes = [];
  for (let mz = -5.4; mz <= 5.4; mz += 2.7) {
    mullionBoxes.push({ x: 2.94, y: 10.25, z: mz, w: 0.14, h: 6.8, d: 0.18 });
  }
  mullionBoxes.push({ x: 2.94, y: 10.25, z: 0, w: 0.14, h: 0.16, d: 13.0 });
  const mulInst = createBatchedBoxInstances(mullionBoxes, ARCH_MATS.steelMullion);
  if (mulInst) bridge.add(mulInst);

  addSignRig(bridge, makeSign, 'ANGELL • MASON • HAVEN ATRIUM', {
    x: 3.12,
    y: 7.35,
    z: 0,
    rotY: Math.PI / 2,
    w: 9.6,
    h: 1.15,
    bg: '#0f172a',
    fg: '#fde047',
  });

  return bridge;
}

// 1B. CHEMISTRY BUILDING (Exact preserved 34x16 footprint at 64,-4 — 1909 Kahn Brick Wing + 1989 Dow Glass Atrium Wing)
export function buildChemistryBuilding3D(makeSign) {
  const g = new THREE.Group();

  // 1909 Historic West Brick & Limestone Wing
  const westWing = build3DArchitecturalWing({
    w: 18.2,
    d: 15.8,
    h: 18.0,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 5,
    baysZ: 4,
    stories: 4,
    groundHeight: 3.8,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  westWing.position.x = -7.8;
  g.add(westWing);

  // 1989 Dow Chemistry East Wing
  const eastWing = build3DArchitecturalWing({
    w: 12.6,
    d: 15.8,
    h: 19.0,
    wallMat: UM_SALMON_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 3,
    baysZ: 4,
    stories: 4,
    groundHeight: 3.8,
    roofType: 'flat_cornice',
  });
  eastWing.position.x = 10.6;
  g.add(eastWing);

  // 4-Story Recessed Glazed Dow Atrium & Pitched Skylight Spine linking the two wings
  const atriumGlass = new THREE.Mesh(new THREE.BoxGeometry(5.8, 17.6, 15.0), ARCH_MATS.blueCurtainGlass);
  atriumGlass.position.set(1.5, 8.8, 0);
  atriumGlass.castShadow = true;
  const atriumSkylight = createPitchedRoofMesh(5.6, 14.4, 1.5, ARCH_MATS.skylightGlass, false);
  atriumSkylight.position.set(1.5, 17.65, 0);
  atriumSkylight.castShadow = false;
  const diagPortal = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.2, 1.0), ARCH_MATS.limestoneLight);
  diagPortal.position.set(1.5, 2.1, 7.75);
  g.add(atriumGlass, atriumSkylight, diagPortal);

  // Twin Laboratory Fume-Hood Exhaust Stacks on Dow Roof
  for (const sx of [8.6, 12.4]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 3.6, 10), ARCH_MATS.steelMullion);
    stack.position.set(sx, 20.8, -2.2);
    stack.castShadow = false;
    g.add(stack);
  }

  addSignRig(g, makeSign, 'UM CHEMISTRY BUILDING', {
    x: 0,
    y: 5.3,
    z: 8.15,
    rotY: 0,
    w: 16.5,
    h: 1.9,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'WILLARD H. DOW LABORATORY • EST. 1909',
  });

  return g;
}

// 1C. KRAUS NATURAL SCIENCE BUILDING (Albert Kahn 1915 Red Brick & Limestone Science Hall at NE Diag Corner)
export function buildKrausNaturalScience3D(makeSign) {
  const g = new THREE.Group();

  const mainHall = build3DArchitecturalWing({
    w: 18.0,
    d: 25.5,
    h: 17.8,
    wallMat: UM_TUDOR_DARK_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 4,
    baysZ: 6,
    stories: 4,
    groundHeight: 3.9,
    pierWidth: 1.05,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(mainHall);

  // Carved Indiana-Limestone Diag Entrance Pavilion (-X & +Z orientation) + Rooftop Botanical Glasshouse Monitor
  const southPortal = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.6, 1.1), ARCH_MATS.limestoneLight);
  southPortal.position.set(0, 2.3, 12.85);
  const westPortal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.6, 7.6), ARCH_MATS.limestoneLight);
  westPortal.position.set(-9.05, 2.3, 0);
  const greenhouse = createPitchedRoofMesh(5.6, 10.5, 1.75, ARCH_MATS.skylightGlass, false);
  greenhouse.position.set(2.4, 18.4, 1.5);
  greenhouse.castShadow = false;
  g.add(southPortal, westPortal, greenhouse);

  addSignRig(g, makeSign, 'KRAUS NATURAL SCIENCE', {
    x: -9.35,
    y: 5.4,
    z: 0,
    rotY: -Math.PI / 2,
    w: 13.5,
    h: 1.8,
    bg: '#450a0a',
    fg: '#fde68a',
    subText: 'BIOLOGICAL SCIENCES • EST. 1915',
  });

  return g;
}

// 1D. RANDALL LABORATORY OF PHYSICS (Exact preserved 14x44 footprint at 98,56 — Rusticated Limestone Podium & Portico)
export function buildRandallLab3D(makeSign) {
  const g = new THREE.Group();

  const physicsWing = build3DArchitecturalWing({
    w: 14.0,
    d: 44.0,
    h: 18.0,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 3,
    baysZ: 10,
    stories: 4,
    groundHeight: 4.2,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(physicsWing);

  // Rusticated Indiana-Limestone Ground Podium & West Diag Classical Pilaster Entrance Pavilion (-X)
  const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(14.36, 4.15, 44.36), ARCH_MATS.limestone);
  stoneBase.position.y = 2.08;
  stoneBase.receiveShadow = true;
  const portico = new THREE.Mesh(new THREE.BoxGeometry(1.15, 11.8, 11.2), ARCH_MATS.limestoneLight);
  portico.position.set(-7.15, 5.9, 0);
  const physicsDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
    ARCH_MATS.precastWhite
  );
  physicsDome.position.set(0.4, 18.7, -11.5);
  physicsDome.castShadow = false;
  g.add(stoneBase, portico, physicsDome);

  addSignRig(g, makeSign, 'RANDALL PHYSICS LAB', {
    x: -7.65,
    y: 5.5,
    z: 0,
    rotY: -Math.PI / 2,
    w: 14.5,
    h: 1.9,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'HARRISON M. RANDALL LABORATORY',
  });

  return g;
}

// 1E. DANA BUILDING (SEAS — School for Environment & Sustainability, 440 Church / East Diag, Skylit Sustainable Green Roof!)
export function buildDanaBuildingSeas3D(makeSign) {
  const g = new THREE.Group();

  const mainHall = build3DArchitecturalWing({
    w: 19.0,
    d: 21.0,
    h: 17.4,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.emeraldCurtainGlass,
    baysX: 4,
    baysZ: 5,
    stories: 4,
    groundHeight: 3.8,
    archedTopWindows: true,
    roofType: 'flat_cornice',
    rooftopUnits: false,
  });
  g.add(mainHall);

  // Rusticated Fieldstone Ground Base + Famous Skylit Central Courtyard & Planted Sustainable Green Roof
  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(19.35, 2.4, 21.35), UM_FIELDSTONE_BASE);
  stonePlinth.position.y = 1.2;
  const greenRoofBedL = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.35, 16.8), GREEN_ROOF_TURF_MAT);
  greenRoofBedL.position.set(-5.6, 18.1, 0);
  greenRoofBedL.castShadow = false;
  const greenRoofBedR = greenRoofBedL.clone();
  greenRoofBedR.position.x = 5.6;
  const atriumSkylight = createPitchedRoofMesh(6.2, 15.6, 2.1, ARCH_MATS.skylightGlass, false);
  atriumSkylight.position.set(0, 18.0, 0);
  atriumSkylight.castShadow = false;
  g.add(stonePlinth, greenRoofBedL, greenRoofBedR, atriumSkylight);

  addSignRig(g, makeSign, 'DANA BUILDING • SEAS', {
    x: -9.75,
    y: 5.2,
    z: 0,
    rotY: -Math.PI / 2,
    w: 14.2,
    h: 1.85,
    bg: '#14532d',
    fg: '#fef08a',
    subText: 'SCHOOL FOR ENVIRONMENT & SUSTAINABILITY',
  });

  return g;
}

// 1F. WILLIAM L. CLEMENTS LIBRARY (Albert Kahn 1923 Italian Renaissance Limestone Neoclassical Jewel Box!)
export function buildClementsLibrary3D(makeSign) {
  const g = new THREE.Group();

  // Compact symmetrical Indiana-Limestone Renaissance Palazzo Body + Red Clay-Tile Hip Roof
  const palazzo = build3DArchitecturalWing({
    w: 13.6,
    d: 11.6,
    h: 10.2,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.warmWindowGlass,
    mullionMat: ARCH_MATS.bronze,
    baysX: 3,
    baysZ: 3,
    stories: 2,
    groundHeight: 3.6,
    archedTopWindows: true,
    roofType: 'hip',
    roofMat: ARCH_MATS.redTileRoof,
    roofHeight: 2.5,
  });
  palazzo.position.x = 0.4;
  g.add(palazzo);

  // Signature 3-Arch Recessed Italian Renaissance Limestone Front Loggia & 4 Tuscan Columns facing West (-X)
  const terraceSteps = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 9.4), ARCH_MATS.limestoneLight);
  terraceSteps.position.set(-6.9, 0.36, 0);
  terraceSteps.receiveShadow = true;
  const loggiaBack = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.4, 8.4), ARCH_MATS.warmWindowGlass);
  loggiaBack.position.set(-6.25, 3.1, 0);
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.95, 9.2), ARCH_MATS.limestoneLight);
  entablature.position.set(-6.65, 6.2, 0);
  g.add(terraceSteps, loggiaBack, entablature);

  for (const cz of [-3.9, -1.3, 1.3, 3.9]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.9, 12), ARCH_MATS.limestoneLight);
    col.position.set(-6.85, 3.15, cz);
    col.castShadow = true;
    g.add(col);
  }
  for (const az of [-2.6, 0, 2.6]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.16, 8, 16, Math.PI), ARCH_MATS.limestoneLight);
    arch.rotation.y = -Math.PI / 2;
    arch.position.set(-6.88, 4.62, az);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.9, 1.35), ARCH_MATS.bronze);
    door.position.set(-6.38, 2.15, az);
    g.add(arch, door);
  }

  addSignRig(g, makeSign, 'CLEMENTS LIBRARY', {
    x: -7.38,
    y: 7.45,
    z: 0,
    rotY: -Math.PI / 2,
    w: 8.8,
    h: 1.3,
    bg: '#e4ddd0',
    fg: '#1e293b',
    subText: 'AMERICANA • EST. 1923',
  });

  return g;
}

// 1G. SHAPIRO UNDERGRADUATE LIBRARY ("The UGLi" — 4-Story Brick & Precast-Limestone with Projecting Blue-Glass Reading Bay)
export function buildShapiroUndergradLibrary3D(makeSign) {
  const g = new THREE.Group();

  const mainLib = build3DArchitecturalWing({
    w: 19.0,
    d: 24.0,
    h: 17.2,
    wallMat: UM_SALMON_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 4,
    baysZ: 6,
    stories: 4,
    groundHeight: 4.2,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(mainLib);

  // Signature 1995 Renovated Central Projecting Blue-Glass Study Atrium Bay & Limestone Loggia Pillars facing West (-X)
  const glassBay = new THREE.Mesh(new THREE.BoxGeometry(1.6, 12.6, 9.6), ARCH_MATS.blueCurtainGlass);
  glassBay.position.set(-9.5, 10.6, 0);
  glassBay.castShadow = true;
  const bayCap = createPitchedRoofMesh(2.2, 9.8, 1.35, ARCH_MATS.copperPatina, false);
  bayCap.position.set(-9.4, 17.0, 0);
  bayCap.castShadow = false;
  g.add(glassBay, bayCap);

  for (let pz = -8.4; pz <= 8.4; pz += 4.2) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.92, 4.2, 0.92), ARCH_MATS.limestoneLight);
    col.position.set(-9.45, 2.1, pz);
    col.castShadow = false;
    g.add(col);
  }

  addSignRig(g, makeSign, 'SHAPIRO UNDERGRADUATE LIBRARY', {
    x: -10.32,
    y: 5.15,
    z: 0,
    rotY: -Math.PI / 2,
    w: 15.8,
    h: 1.85,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'THE UGLi • 24-HOUR STUDY COMMONS',
  });

  return g;
}

// ============================================================================
// 2. INGALLS MALL / NORTH OF DIAG BUILDINGS
// ============================================================================

// 2A. MICHIGAN LEAGUE (911 N University Ave — Pond & Pond 1929 Collegiate Tudor-Gothic Brick, Limestone & Slate Gables!)
export function buildMichiganLeague3D(makeSign) {
  const g = new THREE.Group();

  const leagueHall = build3DArchitecturalWing({
    w: 11.2,
    d: 22.0,
    h: 15.6,
    wallMat: UM_TUDOR_DARK_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    mullionMat: ARCH_MATS.limestoneLight,
    baysX: 3,
    baysZ: 5,
    stories: 3,
    groundHeight: 3.8,
    archedTopWindows: true,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 4.4,
    hasDormers: true,
  });
  g.add(leagueHall);

  // Rusticated Limestone Plinth + Projecting West Tudor Entrance Tower facing Hill Auditorium / Ingalls Mall (-X)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.55, 2.5, 22.35), ARCH_MATS.limestone);
  plinth.position.y = 1.25;
  const entryTower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 17.6, 5.8), UM_TUDOR_DARK_BRICK);
  entryTower.position.set(-5.7, 8.8, 1.5);
  entryTower.castShadow = true;
  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.55, 6.2), ARCH_MATS.limestoneLight);
  towerCap.position.set(-5.7, 17.8, 1.5);
  const tudorArch = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.8, 2.8), ARCH_MATS.limestoneLight);
  tudorArch.position.set(-6.25, 2.1, 1.5);
  const oakPortal = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.1, 1.9), ARCH_MATS.mahoganyWood);
  oakPortal.position.set(-6.28, 1.75, 1.5);
  g.add(plinth, entryTower, towerCap, tudorArch, oakPortal);

  // Tall Tudor Brick Chimney Stack
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.8, 1.3), UM_TUDOR_DARK_BRICK);
  chimney.position.set(2.4, 18.8, -6.5);
  chimney.castShadow = false;
  g.add(chimney);

  addSignRig(g, makeSign, 'THE MICHIGAN LEAGUE', {
    x: -6.55,
    y: 5.3,
    z: 1.5,
    rotY: -Math.PI / 2,
    w: 11.5,
    h: 1.65,
    bg: '#450a0a',
    fg: '#fde68a',
    subText: '911 N UNIVERSITY • EST. 1929',
  });
  addSignRig(g, makeSign, 'MICHIGAN LEAGUE', {
    x: 0,
    y: 5.1,
    z: 11.25,
    rotY: 0,
    w: 9.4,
    h: 1.5,
    bg: '#00274c',
    fg: '#ffcb05',
  });

  return g;
}

// 2B. MODERN LANGUAGES BUILDING (MLB, 812 E Washington — 1971 Brick & Precast Vertical-Fin Modernist Lecture Hall)
export function buildModernLanguagesBuilding3D(makeSign) {
  const g = new THREE.Group();

  const mlbBody = build3DArchitecturalWing({
    w: 12.4,
    d: 24.0,
    h: 16.8,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.precastWhite,
    baysX: 3,
    baysZ: 6,
    stories: 4,
    pierWidth: 0.75,
    groundHeight: 4.0,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(mlbBody);

  // Rhythmic Precast-Concrete Sun-Breaker Fins & Cantilevered Ingalls Mall Plaza Canopy (-X)
  const finBoxes = [];
  for (let fz = -9.5; fz <= 9.5; fz += 2.375) {
    finBoxes.push({ x: -6.32, y: 10.4, z: fz, w: 0.42, h: 12.2, d: 0.34 });
    finBoxes.push({ x: 6.32, y: 10.4, z: fz, w: 0.42, h: 12.2, d: 0.34 });
  }
  const finInst = createBatchedBoxInstances(finBoxes, ARCH_MATS.precastWhite, { receiveShadow: true });
  if (finInst) g.add(finInst);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 10.5), ARCH_MATS.precastWhite);
  canopy.position.set(-6.9, 4.05, 0);
  canopy.castShadow = false;
  g.add(canopy);

  addSignRig(g, makeSign, 'MODERN LANGUAGES BLDG', {
    x: -6.55,
    y: 5.3,
    z: 0,
    rotY: -Math.PI / 2,
    w: 14.2,
    h: 1.75,
    bg: '#1e293b',
    fg: '#fde047',
    subText: 'MLB AUDITORIA & LANGUAGE LABS',
  });

  return g;
}

// ============================================================================
// 3. SOUTH OF DIAG / LAW QUAD / UNION BUILDINGS (STATE ST, MONROE & CHURCH EDGES)
// ============================================================================

// 3A. MARTHA COOK BUILDING (906 S University Ave — 1915 York & Sawyer Collegiate Gothic Brick & Limestone Residence!)
export function buildMarthaCookBuilding3D(makeSign) {
  const g = new THREE.Group();

  const gothicHall = build3DArchitecturalWing({
    w: 14.8,
    d: 15.2,
    h: 15.2,
    wallMat: UM_TUDOR_DARK_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    mullionMat: ARCH_MATS.limestoneLight,
    baysX: 4,
    baysZ: 4,
    stories: 3,
    groundHeight: 3.6,
    archedTopWindows: true,
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 4.2,
    hasDormers: true,
  });
  g.add(gothicHall);

  // Carved White-Limestone Bay Window Oriel & Gothic Portal facing South University (-Z)
  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(15.15, 2.2, 15.55), ARCH_MATS.limestone);
  stonePlinth.position.y = 1.1;
  const northOriel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11.4, 1.1), ARCH_MATS.limestoneLight);
  northOriel.position.set(0, 6.2, -7.85);
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.6, 1.3), UM_TUDOR_DARK_BRICK);
  chimney.position.set(-4.6, 18.2, 2.2);
  chimney.castShadow = false;
  g.add(stonePlinth, northOriel, chimney);

  addSignRig(g, makeSign, 'MARTHA COOK BUILDING', {
    x: 0,
    y: 4.85,
    z: -8.52,
    rotY: Math.PI,
    w: 11.2,
    h: 1.55,
    bg: '#4c0519',
    fg: '#fde68a',
    subText: '906 S UNIVERSITY • EST. 1915',
  });

  return g;
}

// 3B. LS&A BUILDING (500 S State St — Limestone & Collegiate Brick Administration & Advising Hall on State St!)
export function buildLsaBuilding3D(makeSign) {
  const g = new THREE.Group();

  const lsaHall = build3DArchitecturalWing({
    w: 13.2,
    d: 26.0,
    h: 18.0,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 3,
    baysZ: 6,
    stories: 4,
    groundHeight: 4.2,
    pierWidth: 1.05,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(lsaHall);

  // Warm Brick Spandrel Accent Core & Cantilevered State St Glass/Limestone Canopy (+X)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 9.6), ARCH_MATS.limestoneLight);
  canopy.position.set(7.2, 4.2, 0);
  canopy.castShadow = false;
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 8.8), ARCH_MATS.warmWindowGlass);
  lobbyGlass.position.set(6.5, 2.1, 0);
  g.add(canopy, lobbyGlass);

  addSignRig(g, makeSign, 'LS&A BUILDING • 500 S STATE', {
    x: 6.95,
    y: 5.5,
    z: 0,
    rotY: Math.PI / 2,
    w: 15.6,
    h: 1.85,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'LITERATURE, SCIENCE, AND THE ARTS',
  });

  return g;
}

// 3C. WEILL HALL (Gerald R. Ford School of Public Policy, 735 S State St — Collegiate Brick, Limestone & Corner Rotunda!)
export function buildWeillHallFordSchool3D(makeSign) {
  const g = new THREE.Group();

  const mainHall = build3DArchitecturalWing({
    w: 16.4,
    d: 25.6,
    h: 17.6,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.limestoneLight,
    baysX: 4,
    baysZ: 6,
    stories: 4,
    groundHeight: 4.0,
    archedTopWindows: true,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 3.8,
    hasDormers: true,
  });
  mainHall.position.set(-0.2, 0, -0.2);
  g.add(mainHall);

  // Signature 4-Story Cylindrical Limestone & Blue-Glass Corner Rotunda Pavilion at State & Hill (+X, +Z)
  const rotX = 6.2;
  const rotZ = 10.6;
  const rotStoneBase = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.4, 4.2, 16), ARCH_MATS.limestoneLight);
  rotStoneBase.position.set(rotX, 2.1, rotZ);
  const rotGlassDrum = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 13.8, 16), ARCH_MATS.blueCurtainGlass);
  rotGlassDrum.position.set(rotX, 11.1, rotZ);
  rotGlassDrum.castShadow = true;
  const rotCollar = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.25, 0.85, 16), ARCH_MATS.limestoneLight);
  rotCollar.position.set(rotX, 18.2, rotZ);
  const rotRoof = new THREE.Mesh(new THREE.ConeGeometry(3.55, 3.2, 16), ARCH_MATS.copperPatina);
  rotRoof.position.set(rotX, 20.2, rotZ);
  rotRoof.castShadow = false;
  g.add(rotStoneBase, rotGlassDrum, rotCollar, rotRoof);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 13.8, 0.42), ARCH_MATS.limestoneLight);
    pil.position.set(rotX + Math.cos(ang) * 3.1, 11.1, rotZ + Math.sin(ang) * 3.1);
    pil.rotation.y = -ang;
    pil.castShadow = false;
    g.add(pil);
  }

  addSignRig(g, makeSign, 'WEILL HALL • FORD SCHOOL', {
    x: 8.32,
    y: 5.3,
    z: -1.8,
    rotY: Math.PI / 2,
    w: 14.4,
    h: 1.85,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'GERALD R. FORD SCHOOL OF PUBLIC POLICY',
  });

  return g;
}

// 3D. EAST HALL (530 Church St — Massive L-Shaped Red-Brick Mathematics & Psychology Academic Complex)
export function buildEastHallMainWing3D(makeSign) {
  const g = new THREE.Group();

  const wing = build3DArchitecturalWing({
    w: 15.5,
    d: 56.0,
    h: 17.8,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 3,
    baysZ: 12,
    stories: 4,
    groundHeight: 3.9,
    archedTopWindows: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  const westPortal = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.2, 8.8), ARCH_MATS.limestoneLight);
  westPortal.position.set(-7.85, 2.6, 4.0);
  const eastPortal = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.2, 8.8), ARCH_MATS.limestoneLight);
  eastPortal.position.set(7.85, 2.6, 4.0);
  g.add(westPortal, eastPortal);

  addSignRig(g, makeSign, 'EAST HALL • MATH & PSYCHOLOGY', {
    x: 8.15,
    y: 5.6,
    z: 4.0,
    rotY: Math.PI / 2,
    w: 17.5,
    h: 1.9,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'UNIVERSITY OF MICHIGAN • LSA',
  });

  return g;
}

export function buildEastHallNorthWing3D(makeSign) {
  const g = new THREE.Group();

  const wing = build3DArchitecturalWing({
    w: 36.0,
    d: 17.0,
    h: 17.6,
    wallMat: UM_COLLEGIATE_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 8,
    baysZ: 4,
    stories: 4,
    groundHeight: 3.9,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  addSignRig(g, makeSign, 'EAST HALL NORTH • PSYCHOLOGY', {
    x: 0,
    y: 5.4,
    z: -8.82,
    rotY: Math.PI,
    w: 16.5,
    h: 1.85,
    bg: '#7f1d1d',
    fg: '#fde68a',
  });

  return g;
}

// 3E. SOUTH QUAD RESIDENCE HALL (600 E Madison St — Framing the West Edge opposite West Quad & Yost!)
export function buildSouthQuad3D(makeSign) {
  const g = new THREE.Group();

  const dormSpine = build3DArchitecturalWing({
    w: 16.0,
    d: 48.0,
    h: 20.0,
    wallMat: UM_BUFF_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 4,
    baysZ: 11,
    stories: 5,
    groundHeight: 4.0,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(dormSpine);

  // Red-brick end pavilions & Madison/Division limestone dining commons canopy
  for (const ez of [-19.5, 19.5]) {
    const endPav = new THREE.Mesh(new THREE.BoxGeometry(16.35, 20.2, 8.6), UM_COLLEGIATE_BRICK);
    endPav.position.set(0, 10.1, ez);
    endPav.castShadow = true;
    g.add(endPav);
  }
  const diningCanopy = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.48, 2.2), ARCH_MATS.limestoneLight);
  diningCanopy.position.set(0, 4.05, -24.8);
  diningCanopy.castShadow = false;
  g.add(diningCanopy);

  addSignRig(g, makeSign, 'SOUTH QUAD RESIDENCE HALL', {
    x: -8.32,
    y: 5.5,
    z: 0,
    rotY: -Math.PI / 2,
    w: 16.2,
    h: 1.85,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: '600 E MADISON ST • UM HOUSING & DINING',
  });

  return g;
}

// ============================================================================
// 4. CONNECTING PAVED CAMPUS WALKWAYS, INGALLS MALL PLAZA, HEDGES, TREES & PROPS
// ============================================================================

function buildCentralCampusWalkwaysAndCourtyards3D({
  worldGroup,
  props,
  addTree,
  animated,
}) {
  const grounds = new THREE.Group();

  // (A) Manicured Mowed Campus Quad Lawns at Y = 0.04m (strictly >=0.04m above Y=0.00 terrain, never overlapping diagLawn!)
  const lawnSpecs = [
    // Ingalls Mall manicured quad lawn (North Quad / Rackham / Burton / Hill / MLB / Michigan League)
    { x: 60.5, z: -75.0, w: 91.0, d: 61.0 },
    // East Diag academic quad lawn (Dana / Clements / Shapiro / Ruthven / East Hall)
    { x: 180.0, z: 23.0, w: 91.0, d: 77.0 },
    // Union & West Quad block lawn
    { x: -55.0, z: 102.5, w: 81.0, d: 56.0 },
    // LS&A / Weill Hall / Yost / South Quad block lawn
    { x: -55.0, z: 192.5, w: 81.0, d: 66.0 },
    // Martha Cook & Ross lawn strip east of Law Quad
    { x: 95.5, z: 192.5, w: 21.0, d: 66.0 },
  ];
  for (const ls of lawnSpecs) {
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(ls.w, ls.d), CAMPUS_LAWN_MAT);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(ls.x, 0.04, ls.z);
    lawn.receiveShadow = true;
    grounds.add(lawn);
  }

  // (B) Batched Concrete & Herringbone-Brick Campus Walkways (top Y = 0.09m: +5cm above 0.04m lawn, -5cm below 0.14m aprons!)
  //     All segments are mutually disjoint edge-butted rectangles so zero horizontal faces overlap or Z-fight!
  const concreteWalkBoxes = [
    // 1. Ingalls Mall North-South West & East Flanking Promenades + South/North Aprons around Cooley Fountain (37.65..49.15, -83..-49)
    { x: 36.2,  y: 0.045, z: -63.9, w: 2.8,  h: 0.09, d: 40.6 },
    { x: 50.4,  y: 0.045, z: -63.9, w: 2.4,  h: 0.09, d: 40.6 },
    { x: 43.4,  y: 0.045, z: -46.3, w: 11.5, h: 0.09, d: 5.4 },
    { x: 44.8,  y: 0.045, z: -94.8, w: 11.5, h: 0.09, d: 23.4 },
    // Ingalls Mall East-West Cross-Promenade (North Quad -> Rackham -> MLB / Michigan League, clear of pistol at 28,-74!)
    { x: 24.15, y: 0.045, z: -78.2, w: 21.3, h: 0.09, d: 3.4 },
    { x: 69.1,  y: 0.045, z: -76.2, w: 35.0, h: 0.09, d: 3.4 },

    // 2. Diag Academic Perimeter Connectors (Mason / Haven / Kelsey / Chemistry / Kraus / Randall, clear of 0.08m Diag X-paths!)
    { x: 40.4,  y: 0.045, z: 45.0,  w: 2.6,  h: 0.09, d: 12.6 }, // Mason Hall east walk
    { x: 40.4,  y: 0.045, z: 71.0,  w: 2.6,  h: 0.09, d: 12.6 }, // Haven Hall east walk
    { x: 40.0,  y: 0.045, z: 1.5,   w: 3.4,  h: 0.09, d: 35.0 }, // Kelsey <-> Chemistry/Diag NW walk
    { x: 83.2,  y: 0.045, z: -2.0,  w: 3.4,  h: 0.09, d: 28.0 }, // Chemistry <-> Kraus walk
    { x: 88.2,  y: 0.045, z: 46.2,  w: 2.6,  h: 0.09, d: 18.4 }, // Randall Lab north front walk
    { x: 88.2,  y: 0.045, z: 67.8,  w: 2.6,  h: 0.09, d: 14.4 }, // Randall Lab south front walk (east of pkg #10 at 86,56!)

    // 3. East Diag Quad Walkways (Dana SEAS / Clements Library / Shapiro UGLi / Ruthven / East Hall)
    { x: 158.0, y: 0.045, z: 21.6,  w: 3.6,  h: 0.09, d: 76.0 }, // N-S axial walk between Dana/Clements/Shapiro and Ruthven
    { x: 205.4, y: 0.045, z: 27.8,  w: 3.2,  h: 0.09, d: 63.6 }, // N-S walk between Ruthven & East Hall Main Wing
    { x: 144.9, y: 0.045, z: 12.2,  w: 22.6, h: 0.09, d: 3.4 },  // East U <-> Dana/Clements north walk
    { x: 144.9, y: 0.045, z: 32.2,  w: 22.6, h: 0.09, d: 3.4 },  // East U <-> Clements/Shapiro south walk
    { x: 181.8, y: 0.045, z: 10.8,  w: 44.0, h: 0.09, d: 3.4 },  // Ruthven <-> East Hall North courtyard walk
    { x: 181.8, y: 0.045, z: 55.5,  w: 44.0, h: 0.09, d: 3.4 },  // Ruthven south courtyard walk
    { x: 216.7, y: 0.045, z: 55.5,  w: 19.4, h: 0.09, d: 3.4 },  // East Hall south exit to Observatory sidewalk

    // 4. LS&A / Weill Hall / Yost / South Quad Walkways
    { x: -35.2,  y: 0.045, z: 192.5, w: 2.8,  h: 0.09, d: 67.8 }, // N-S walk behind LS&A & Weill beside Yost
    { x: -75.5,  y: 0.045, z: 192.5, w: 3.2,  h: 0.09, d: 67.8 }, // N-S walk between South Quad & Yost
    { x: -23.7,  y: 0.045, z: 193.0, w: 20.2, h: 0.09, d: 3.6 },  // State St <-> Yost East plaza between LS&A & Weill
    { x: -55.25, y: 0.045, z: 168.0, w: 37.3, h: 0.09, d: 3.4 },  // E-W walk north of Yost linking South Quad <-> LS&A
  ];

  const brickWalkBoxes = [
    // Hill Auditorium <-> Michigan League Courtyard Promenade (frames Hidden Package #12 at 89.5,-62 cleanly!)
    { x: 88.8,   y: 0.045, z: -75.0, w: 4.4,  h: 0.09, d: 62.8 },
    // Clements Library Classical Forecourt Walk to East U sidewalk
    { x: 135.6,  y: 0.045, z: 22.5,  w: 4.0,  h: 0.09, d: 6.8 },
    // Michigan Union <-> West Quad Courtyard Walks (framing Hidden Package #9 at -54,102!)
    { x: -54.0,  y: 0.045, z: 102.5, w: 4.2,  h: 0.09, d: 57.8 },
    { x: -76.25, y: 0.045, z: 81.5,  w: 40.3, h: 0.09, d: 3.2 },
    { x: -43.55, y: 0.045, z: 81.5,  w: 16.7, h: 0.09, d: 3.2 },
    // Law Quad East Gatehouse Archway (z=183) <-> Martha Cook Garden <-> Ross School of Business <-> East U!
    { x: 86.0,   y: 0.045, z: 192.5, w: 2.4,  h: 0.09, d: 67.8 },
    { x: 96.8,   y: 0.045, z: 177.6, w: 19.2, h: 0.09, d: 3.6 },
  ];

  const concreteWalkInst = createBatchedBoxInstances(concreteWalkBoxes, WALKWAY_CONCRETE_MAT, {
    castShadow: false,
    receiveShadow: true,
  });
  const brickWalkInst = createBatchedBoxInstances(brickWalkBoxes, BRICK_WALK_MAT, {
    castShadow: false,
    receiveShadow: true,
  });
  if (concreteWalkInst) grounds.add(concreteWalkInst);
  if (brickWalkInst) grounds.add(brickWalkInst);

  // (C) Batched Trimmed Boxwood Courtyard Hedges (1 InstancedMesh total, castShadow: false!)
  const hedgeBoxes = [
    // Ingalls Mall Fountain flanking low boxwood hedges
    { x: 38.4, y: 0.42, z: -66.0, w: 0.9, h: 0.78, d: 16.0 },
    { x: 48.4, y: 0.42, z: -66.0, w: 0.9, h: 0.78, d: 16.0 },
    // Michigan League & MLB courtyard border hedges
    { x: 93.0, y: 0.42, z: -53.0, w: 0.9, h: 0.78, d: 7.5 },
    { x: 93.0, y: 0.42, z: -84.0, w: 0.9, h: 0.78, d: 9.0 },
    // Clements Library Italianate forecourt parterre hedges
    { x: 136.4, y: 0.42, z: 17.5, w: 3.2, h: 0.76, d: 0.9 },
    { x: 136.4, y: 0.42, z: 27.5, w: 3.2, h: 0.76, d: 0.9 },
    // Dana SEAS & Shapiro UGLi quad border hedges
    { x: 157.8, y: 0.42, z: 3.0,  w: 0.9, h: 0.78, d: 8.5 },
    { x: 157.8, y: 0.42, z: 48.0, w: 0.9, h: 0.78, d: 12.0 },
    // Martha Cook Garden hedges along South U & Tappan walk
    { x: 103.2, y: 0.44, z: 167.5, w: 0.9, h: 0.82, d: 12.0 },
    { x: 94.8,  y: 0.44, z: 175.6, w: 10.5, h: 0.82, d: 0.9 },
    // Michigan Union & West Quad courtyard hedges (clear of pkg #9 at -54,102)
    { x: -58.5, y: 0.42, z: 92.0,  w: 0.9, h: 0.78, d: 10.0 },
    { x: -49.5, y: 0.42, z: 112.0, w: 0.9, h: 0.78, d: 10.0 },
    // LS&A & Weill Hall State St forecourt hedges
    { x: -18.8, y: 0.42, z: 167.0, w: 0.9, h: 0.78, d: 7.5 },
    { x: -18.8, y: 0.42, z: 183.0, w: 0.9, h: 0.78, d: 7.5 },
  ];
  const hedgeInst = createBatchedBoxInstances(hedgeBoxes, HEDGE_FOLIAGE_MAT, {
    castShadow: false,
    receiveShadow: true,
  });
  if (hedgeInst) grounds.add(hedgeInst);

  // (D) Batched UM Campus Steel Bike Racks + Parked Student Bikes (castShadow: false!)
  const bikeRackClusters = [
    { x: 39.2,  z: 42.0,  rotY: Math.PI / 2 }, // Behind Mason Hall
    { x: 39.2,  z: 74.0,  rotY: Math.PI / 2 }, // Behind Haven Hall
    { x: 83.2,  z: 6.5,   rotY: Math.PI / 2 }, // Kraus / Chemistry walk
    { x: 91.6,  z: -74.5, rotY: 0 },           // MLB / Michigan League plaza
    { x: 135.5, z: 42.0,  rotY: Math.PI / 2 }, // Shapiro UGLi entrance
    { x: 135.5, z: -6.0,  rotY: Math.PI / 2 }, // Dana Building SEAS entrance
    { x: 204.2, z: 18.0,  rotY: Math.PI / 2 }, // East Hall courtyard
    { x: 86.2,  z: 170.0, rotY: Math.PI / 2 }, // Martha Cook / Law Quad walk
    { x: -18.2, z: 195.2, rotY: 0 },           // Weill Hall / LS&A plaza
    { x: -76.5, z: 176.0, rotY: Math.PI / 2 }, // South Quad courtyard
  ];
  const rackSteelBoxes = [];
  const bikeMaizeBoxes = [];
  const bikeBlueBoxes = [];
  for (let c = 0; c < bikeRackClusters.length; c++) {
    const cl = bikeRackClusters[c];
    const isNS = Math.abs(cl.rotY) > 0.5;
    for (let r = -1; r <= 1; r++) {
      const ox = isNS ? 0 : r * 0.95;
      const oz = isNS ? r * 0.95 : 0;
      rackSteelBoxes.push({ x: cl.x + ox, y: 0.48, z: cl.z + oz, w: 0.1, h: 0.82, d: 0.72, rotY: cl.rotY });
      if (r !== 0) {
        const target = (c + r) % 2 === 0 ? bikeMaizeBoxes : bikeBlueBoxes;
        target.push({ x: cl.x + ox, y: 0.46, z: cl.z + oz, w: 0.12, h: 0.52, d: 1.32, rotY: cl.rotY });
      }
    }
  }
  const rackInst = createBatchedBoxInstances(rackSteelBoxes, ARCH_MATS.steelMullion);
  const maizeBikeInst = createBatchedBoxInstances(bikeMaizeBoxes, BIKE_MAIZE_MAT);
  const blueBikeInst = createBatchedBoxInstances(bikeBlueBoxes, BIKE_BLUE_MAT);
  if (rackInst) grounds.add(rackInst);
  if (maizeBikeInst) grounds.add(maizeBikeInst);
  if (blueBikeInst) grounds.add(blueBikeInst);

  // (E) Shared-Geometry Knockable Courtyard Benches & Heritage Campus Globe Lamp Posts (castShadow: false!)
  const benchSeatGeo = new THREE.BoxGeometry(2.3, 0.12, 0.58);
  const benchBackGeo = new THREE.BoxGeometry(2.3, 0.42, 0.1);
  const benchLegGeo = new THREE.BoxGeometry(0.14, 0.44, 0.54);

  const benchSpots = [
    // Ingalls Mall Fountain & MLB/League promenades
    [35.2, -62.0, Math.PI / 2],
    [51.4, -68.0, -Math.PI / 2],
    [86.8, -56.0, Math.PI / 2],
    [86.8, -86.0, Math.PI / 2],
    // Diag Mason / Haven / Kraus walkways
    [41.4, 46.5, Math.PI / 2],
    [41.4, 69.5, Math.PI / 2],
    [84.5, 16.5, 0],
    // East Diag Quad (Dana / Clements / Shapiro / Ruthven / East Hall)
    [156.2, 18.0, -Math.PI / 2],
    [156.2, 27.0, -Math.PI / 2],
    [156.2, 46.0, -Math.PI / 2],
    [203.8, 30.0, Math.PI / 2],
    [184.0, 9.2, 0],
    // Union / West Quad courtyard (clear of pkg #9 at -54,102)
    [-51.6, 93.0, -Math.PI / 2],
    [-56.4, 111.0, Math.PI / 2],
    // Martha Cook / Ross & LS&A / Weill Hall / South Quad courtyards
    [92.0, 179.4, Math.PI],
    [-26.0, 191.2, 0],
    [-74.0, 194.0, -Math.PI / 2],
  ];

  for (const [bx, bz, rotY] of benchSpots) {
    const bGroup = new THREE.Group();
    const seat = new THREE.Mesh(benchSeatGeo, BENCH_WOOD_MAT);
    seat.position.y = 0.46;
    const back = new THREE.Mesh(benchBackGeo, BENCH_WOOD_MAT);
    back.position.set(0, 0.72, -0.24);
    const legL = new THREE.Mesh(benchLegGeo, ARCH_MATS.darkIron);
    legL.position.set(-0.92, 0.22, 0);
    const legR = new THREE.Mesh(benchLegGeo, ARCH_MATS.darkIron);
    legR.position.set(0.92, 0.22, 0);
    bGroup.add(seat, back, legL, legR);
    bGroup.position.set(bx, 0.08, bz);
    bGroup.rotation.y = rotY;
    grounds.add(bGroup);

    if (props) {
      props.push({
        mesh: bGroup,
        x: bx,
        z: bz,
        baseY: 0.08,
        vx: 0,
        vy: 0,
        vz: 0,
        knocked: false,
        timer: 0,
        origX: bx,
        origZ: bz,
        origRotY: rotY,
        kind: 'bench',
        sfx: 'wood',
        speedMult: 0.91,
        radius: 0.75,
        height: 1.0,
      });
    }
  }

  const lampBaseGeo = new THREE.CylinderGeometry(0.18, 0.26, 0.65, 8);
  const lampShaftGeo = new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8);
  const lampGlobeGeo = new THREE.SphereGeometry(0.25, 8, 8);

  const lampSpots = [
    // Ingalls Mall & League/MLB courtyard
    [35.2, -52.0], [51.4, -52.0], [35.2, -80.5], [51.4, -80.5],
    [87.0, -72.0], [87.0, -48.0],
    // Diag Mason / Haven / Kraus / Randall
    [41.4, 40.5], [41.4, 75.5], [81.6, -12.0], [89.4, 36.0],
    // East Diag Quad (Dana / Clements / Shapiro / East Hall)
    [156.4, 14.0], [156.4, 30.5], [156.4, 53.5], [204.0, 12.5], [204.0, 44.0],
    // Union / West Quad, Martha Cook & LS&A / Weill / South Quad
    [-51.8, 84.5], [-56.2, 118.0],
    [86.8, 176.0], [103.5, 179.4],
    [-17.6, 191.2], [-35.2, 168.0], [-74.0, 170.0],
  ];

  for (const [lx, lz] of lampSpots) {
    const lGroup = new THREE.Group();
    const base = new THREE.Mesh(lampBaseGeo, ARCH_MATS.darkIron);
    base.position.y = 0.32;
    const shaft = new THREE.Mesh(lampShaftGeo, ARCH_MATS.darkIron);
    shaft.position.y = 2.25;
    const globe = new THREE.Mesh(lampGlobeGeo, LAMP_BULB_MAT);
    globe.position.y = 4.22;
    lGroup.add(base, shaft, globe);
    lGroup.position.set(lx, 0.08, lz);
    grounds.add(lGroup);

    if (props) {
      props.push({
        mesh: lGroup,
        x: lx,
        z: lz,
        baseY: 0.08,
        vx: 0,
        vy: 0,
        vz: 0,
        knocked: false,
        timer: 0,
        origX: lx,
        origZ: lz,
        origRotY: 0,
        kind: 'lamp',
        sfx: 'clang',
        speedMult: 0.91,
        radius: 0.38,
        height: 4.5,
      });
    }
  }

  if (animated) {
    animated.push({
      update(_t, _dt, nightFactor = 0.25) {
        LAMP_BULB_MAT.emissiveIntensity = 0.32 + nightFactor * 1.65;
      },
    });
  }

  // (F) Mature Campus Shade Oaks & Autumn Maples (batched into worldBuilder's 5 global tree InstancedMeshes!)
  if (addTree) {
    const campusShadeTrees = [
      // Ingalls Mall & Rackham / North Quad / MLB / League lawns
      [18.5, -72.0, 1.08], [41.5, -96.0, 1.05], [91.5, -103.0, 1.05], [86.0, -79.5, 1.05],
      // Diag NW & NE academic lawns
      [37.5, -8.5, 1.1], [43.5, 10.5, 1.08], [84.5, 25.0, 1.1], [85.0, 96.0, 1.08],
      // East Diag Quad (around Clements Library, Dana, Shapiro, Ruthven & East Hall)
      [153.5, 18.0, 1.08], [153.5, 27.5, 1.08], [162.5, 52.0, 1.14],
      [201.5, 52.0, 1.12], [164.0, 14.0, 1.08], [222.5, -11.0, 1.05],
      // Union & West Quad courtyard trees (clear of West Quad safehouse doorway & pkg #9)
      [-59.0, 78.5, 1.12], [-46.0, 78.5, 1.1], [-59.0, 124.5, 1.08], [-93.0, 79.0, 1.08],
      // LS&A / Weill Hall / Yost / South Quad campus trees
      [-17.5, 163.5, 1.08], [-39.5, 163.5, 1.1], [-71.5, 163.5, 1.1],
      [-39.5, 218.0, 1.1], [-71.5, 218.0, 1.1], [-86.0, 220.5, 1.08],
      // Law Quad / Ross / Martha Cook perimeter shade trees
      [85.5, 218.5, 1.1], [104.0, 218.5, 1.08],
    ];
    for (const [tx, tz, sc] of campusShadeTrees) {
      addTree(tx, tz, sc);
    }
  }

  worldGroup.add(grounds);
}

// ============================================================================
// 5. MASTER CENTRAL CAMPUS INFILL ORCHESTRATOR
// ============================================================================

export function buildCentralCampusInfill3D({
  worldGroup,
  placeLandmark3D,
  props,
  animated,
  makeLabelTexture,
  addTree,
}) {
  // --- A. DIAG / CENTRAL ---
  placeLandmark3D(buildMasonHall3D(makeLabelTexture), {
    x: 34.6,
    z: 45.0,
    w: 8.2,
    d: 13.0,
    h: 16.8,
    label: 'Mason Hall',
    minimapColor: '#b45309',
    plazaPad: 1.2,
  });

  placeLandmark3D(buildHavenHall3D(makeLabelTexture), {
    x: 34.6,
    z: 71.0,
    w: 8.2,
    d: 13.0,
    h: 17.8,
    label: 'Haven Hall',
    minimapColor: '#9a3412',
    plazaPad: 1.2,
  });

  // Overhead Fishbowl / Tisch Glass Sky-Atrium above the E-W Diag walk (6.4m clear headroom!)
  worldGroup.add(buildAngellFishbowlSkybridge3D(makeLabelTexture));

  placeLandmark3D(buildChemistryBuilding3D(makeLabelTexture), {
    x: 64.0,
    z: -4.0,
    w: 34.0,
    d: 16.0,
    h: 19.5,
    label: 'Chemistry Bldg',
    minimapColor: '#7f1d1d',
    plazaPad: 2.6,
  });

  placeLandmark3D(buildKrausNaturalScience3D(makeLabelTexture), {
    x: 94.5,
    z: 0.75,
    w: 18.0,
    d: 25.5,
    h: 18.2,
    label: 'Kraus Natural Science',
    minimapColor: '#991b1b',
    plazaPad: 1.8,
  });

  placeLandmark3D(buildRandallLab3D(makeLabelTexture), {
    x: 98.0,
    z: 56.0,
    w: 14.0,
    d: 44.0,
    h: 18.5,
    label: 'Randall Lab',
    minimapColor: '#94a3b8',
    plazaPad: 1.8,
  });

  placeLandmark3D(buildDanaBuildingSeas3D(makeLabelTexture), {
    x: 146.0,
    z: -2.5,
    w: 19.0,
    d: 21.0,
    h: 18.0,
    label: 'Dana Building (SEAS)',
    minimapColor: '#15803d',
    plazaPad: 1.8,
  });

  placeLandmark3D(buildClementsLibrary3D(makeLabelTexture), {
    x: 145.0,
    z: 22.5,
    w: 14.5,
    d: 12.0,
    h: 11.4,
    label: 'Clements Library',
    minimapColor: '#e2e8f0',
    plazaPad: 1.8,
  });

  placeLandmark3D(buildShapiroUndergradLibrary3D(makeLabelTexture), {
    x: 146.0,
    z: 48.0,
    w: 19.0,
    d: 24.0,
    h: 17.6,
    label: 'Shapiro Undergrad Library',
    minimapColor: '#b91c1c',
    plazaPad: 1.8,
    brickPlaza: true,
  });

  // --- B. INGALLS MALL / NORTH OF DIAG ---
  placeLandmark3D(buildMichiganLeague3D(makeLabelTexture), {
    x: 99.6,
    z: -60.0,
    w: 11.2,
    d: 22.0,
    h: 18.5,
    label: 'Michigan League',
    minimapColor: '#9a3412',
    plazaPad: 1.2,
    brickPlaza: true,
  });

  placeLandmark3D(buildModernLanguagesBuilding3D(makeLabelTexture), {
    x: 98.8,
    z: -89.5,
    w: 12.4,
    d: 24.0,
    h: 17.2,
    label: 'Modern Languages Bldg (MLB)',
    minimapColor: '#78716c',
    plazaPad: 1.4,
  });

  // --- C. SOUTH OF DIAG / LAW QUAD / UNION ---
  placeLandmark3D(buildMarthaCookBuilding3D(makeLabelTexture), {
    x: 94.8,
    z: 167.5,
    w: 14.8,
    d: 15.2,
    h: 17.8,
    label: 'Martha Cook Building',
    minimapColor: '#9f1239',
    plazaPad: 1.2,
    brickPlaza: true,
  });

  placeLandmark3D(buildLsaBuilding3D(makeLabelTexture), {
    x: -26.8,
    z: 175.0,
    w: 13.2,
    d: 26.0,
    h: 18.4,
    label: 'LS&A Building',
    minimapColor: '#cbd5e1',
    plazaPad: 1.5,
  });

  placeLandmark3D(buildWeillHallFordSchool3D(makeLabelTexture), {
    x: -24.8,
    z: 211.0,
    w: 16.8,
    d: 26.0,
    h: 20.4,
    label: 'Weill Hall (Ford School)',
    minimapColor: '#b45309',
    plazaPad: 1.4,
    brickPlaza: true,
  });

  placeLandmark3D(buildEastHallMainWing3D(makeLabelTexture), {
    x: 215.5,
    z: 24.0,
    w: 15.5,
    d: 56.0,
    h: 18.2,
    label: 'East Hall',
    minimapColor: '#7c2d12',
    plazaPad: 1.4,
  });

  placeLandmark3D(buildEastHallNorthWing3D(makeLabelTexture), {
    x: 186.0,
    z: -4.0,
    w: 36.0,
    d: 17.0,
    h: 18.2,
    label: '',
    minimapColor: '#7c2d12',
    plazaPad: 1.4,
  });

  placeLandmark3D(buildSouthQuad3D(makeLabelTexture), {
    x: -86.0,
    z: 188.0,
    w: 16.0,
    d: 48.0,
    h: 20.5,
    label: 'South Quad',
    minimapColor: '#a16207',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  // --- D. CAMPUS WALKWAYS, INGALLS MALL PROMENADES, HEDGES, BIKE RACKS, LAMPS, BENCHES & TREES ---
  buildCentralCampusWalkwaysAndCourtyards3D({
    worldGroup,
    props,
    addTree,
    animated,
  });
}
