import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
  buildHighRisePodium3D,
  buildHighRiseTowerShaft3D,
  buildHighRiseRooftopCrown3D,
} from './architecture3D.js';
import { SIDEWALK_HEIGHT } from './worldData.js';

const AMTRAK_BRICK = getMasonryMaterial('#843528', '#521e15', { style: 'brick', repeatX: 3, repeatY: 3 });
const SHINOLA_RED_BRICK = getMasonryMaterial('#7a2b20', '#4c1811', { style: 'brick', repeatX: 3, repeatY: 3 });
const BARN_BRICK = getMasonryMaterial('#6d3326', '#421d15', { style: 'brick', repeatX: 3, repeatY: 3 });
const ALLEY_PAVER_BRICK = getMasonryMaterial('#783a2d', '#4d2219', { style: 'brick', repeatX: 8, repeatY: 8 });

const CHROME_DINER_MAT = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  roughness: 0.14,
  metalness: 0.92,
});
const AMTRAK_BLUE_MAT = new THREE.MeshStandardMaterial({
  color: 0x004b87,
  roughness: 0.36,
  metalness: 0.45,
});

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.2, z = 0, rotY = 0, w = 13, h = 2.2, bg = '#00274c', fg = '#ffcb05', subText = '',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, h + 0.32, 0.28), ARCH_MATS.graniteDark);
  const tex = makeSign(text, { bg, fg, border: fg, fontSize: 40, subText });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  front.position.z = 0.16;
  rig.add(back, front);
  parent.add(rig);
}

// 1. ANN ARBOR AMTRAK STATION (325 Depot St — Station Terminal, Boarding Platform, Shelters & Parked P42 Genesis Wolverine Train!)
export function buildAmtrakStation3D(makeSign) {
  const g = new THREE.Group();

  // Red-Brick & Bronze-Glass Amtrak Station House with Royal-Blue Standing-Seam Overhanging Roof
  const terminal = build3DArchitecturalWing({
    w: 26, d: 11, h: 7.4,
    wallMat: AMTRAK_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 6, baysZ: 2, stories: 1,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'gable_ew',
    roofMat: AMTRAK_BLUE_MAT,
    roofHeight: 2.8,
  });
  g.add(terminal);

  // Projecting Blue Entry Vestibule & Clock Gable facing Depot St (+Z)
  const vestibule = new THREE.Mesh(new THREE.BoxGeometry(7.2, 5.2, 3.2), AMTRAK_BRICK);
  vestibule.position.set(0, 2.6, 6.2);
  const vestGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.8, 3.4), ARCH_MATS.warmWindowGlass);
  vestGlass.position.set(0, 2.0, 6.2);
  const vestRoof = createPitchedRoofMesh(8.0, 3.8, 1.9, AMTRAK_BLUE_MAT, false);
  vestRoof.position.set(0, 5.2, 6.2);
  g.add(vestibule, vestGlass, vestRoof);

  // Trackside Overhanging Passenger Canopy (-Z)
  const trackCanopy = new THREE.Mesh(new THREE.BoxGeometry(28, 0.34, 3.4), AMTRAK_BLUE_MAT);
  trackCanopy.position.set(0, 4.3, -6.8);
  trackCanopy.castShadow = true;
  g.add(trackCanopy);

  // 42m Raised Concrete Boarding Platform + Bright Yellow ADA Tactile Safety Edge along Tracks (-Z)!
  const platform = new THREE.Mesh(new THREE.BoxGeometry(42, 0.52, 4.2), ARCH_MATS.limestoneLight);
  platform.position.set(-1.0, 0.26, -10.0);
  platform.receiveShadow = true;
  const safetyYellow = new THREE.Mesh(
    new THREE.BoxGeometry(42, 0.54, 0.45),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 })
  );
  safetyYellow.position.set(-1.0, 0.27, -11.9);
  g.add(platform, safetyYellow);

  // Two Trackside Blue-Steel & Glass Passenger Waiting Shelters + LED Departure Board
  for (const sx of [-13.5, 12.5]) {
    const shBack = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.5, 0.14), ARCH_MATS.skylightGlass);
    shBack.position.set(sx, 1.75, -8.6);
    const shRoof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, 2.1), AMTRAK_BLUE_MAT);
    shRoof.position.set(sx, 3.05, -9.4);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.55), ARCH_MATS.mahoganyWood);
    bench.position.set(sx, 0.95, -8.95);
    g.add(shBack, shRoof, bench);
  }

  addSignRig(g, makeSign, 'AMTRAK • ANN ARBOR STATION (ARB)', {
    x: 0, y: 6.4, z: 7.95, rotY: 0, w: 19.5, h: 2.2, bg: '#003865', fg: '#ffffff',
    subText: '325 DEPOT ST • WOLVERINE SERVICE • CHICAGO — DETROIT',
  });

  addSignRig(g, makeSign, 'TRACK 1  •  352 WOLVERINE  ON TIME', {
    x: 0, y: 3.6, z: -8.6, rotY: Math.PI, w: 11.5, h: 1.25, bg: '#090d16', fg: '#fbbf24',
  });

  return g;
}

// Parked 3D Amtrak P42DC "Genesis" Diesel Locomotive + Fluted Amfleet Coach at Ann Arbor Amtrak Platform!
export function buildAmtrakLocomotiveTrain3D(worldGroup, makeSign) {
  const train = new THREE.Group();
  train.position.set(-150, 0.56, -259.5);

  const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.88 });
  const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });

  // 1. P42DC Genesis Aerodynamic Blue-and-Silver Diesel Locomotive (East End, x = +10.5)
  const loco = new THREE.Group();
  loco.position.x = 11.5;

  const locoBody = new THREE.Mesh(new THREE.BoxGeometry(15.5, 3.25, 3.15), silverMat);
  locoBody.position.y = 2.25;
  locoBody.castShadow = true;
  const blueHood = new THREE.Mesh(new THREE.BoxGeometry(15.6, 1.35, 3.2), AMTRAK_BLUE_MAT);
  blueHood.position.y = 3.25;
  const redSill = new THREE.Mesh(new THREE.BoxGeometry(15.65, 0.24, 3.22), redStripeMat);
  redSill.position.y = 1.48;
  loco.add(locoBody, blueHood, redSill);

  // Sloped Aerodynamic Genesis Cab Nose (+X) + Twin Glowing Headlights!
  const nose = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.35, 3.05), AMTRAK_BLUE_MAT);
  nose.position.set(8.6, 1.85, 0);
  nose.rotation.z = -0.22;
  const cabWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.82, 2.65), ARCH_MATS.darkGlass);
  cabWindshield.position.set(7.95, 3.12, 0);
  cabWindshield.rotation.z = -0.35;
  loco.add(nose, cabWindshield);

  for (const hz of [-0.85, 0.85]) {
    const ditchLight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), headlightMat);
    ditchLight.position.set(10.1, 1.35, hz);
    loco.add(ditchLight);
  }
  const topBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), headlightMat);
  topBeacon.position.set(8.4, 3.65, 0);
  loco.add(topBeacon);

  for (const bx of [-4.8, 4.8]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, 2.35), ARCH_MATS.darkIron);
    bogie.position.set(bx, 0.44, 0);
    loco.add(bogie);
  }

  addSignRig(loco, makeSign, 'AMTRAK  142', {
    x: 0, y: 2.35, z: 1.48, rotY: 0, w: 7.5, h: 0.78, bg: '#004b87', fg: '#ffffff',
  });
  train.add(loco);

  // 2. Coupled Fluted Stainless Amfleet Passenger Coach (West End, x = -9.5)
  const coach = new THREE.Group();
  coach.position.x = -9.8;
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(22.5, 3.05, 3.12), silverMat);
  cBody.position.y = 2.25;
  cBody.castShadow = true;
  const cBlue = new THREE.Mesh(new THREE.BoxGeometry(22.55, 0.88, 3.18), AMTRAK_BLUE_MAT);
  cBlue.position.y = 2.52;
  const cRed = new THREE.Mesh(new THREE.BoxGeometry(22.58, 0.18, 3.2), redStripeMat);
  cRed.position.y = 1.98;
  coach.add(cBody, cBlue, cRed);

  for (let wx = -8.5; wx <= 8.5; wx += 2.8) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 3.24), ARCH_MATS.warmWindowGlass);
    win.position.set(wx, 2.52, 0);
    coach.add(win);
  }
  for (const bx of [-7.8, 7.8]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 2.3), ARCH_MATS.darkIron);
    bogie.position.set(bx, 0.44, 0);
    coach.add(bogie);
  }
  train.add(coach);

  worldGroup.add(train);
}

// 2. FIRST NATIONAL BUILDING (201 S Main St — Iconic 1929 10-Story Art-Deco Limestone Skyscraper!)
export function buildFirstNationalBuilding3D(makeSign) {
  const g = new THREE.Group();

  // 8-Story Main Art-Deco Indiana Limestone Shaft with Bronze Spandrels
  const mainTower = build3DArchitecturalWing({
    w: 21, d: 17.5, h: 28.5,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.bronze,
    baysX: 5, baysZ: 4, stories: 6,
    groundHeight: 4.8,
    hasStorefront: true,
    awningColor: 0x0f172a,
    awningFaces: ['west', 'south'],
    archedTopWindows: true,
    roofType: 'flat_cornice',
  });
  g.add(mainTower);

  // 2-Story Stepped Art-Deco Limestone Setback Crown + Verdigris Copper Hip Cap (37m total height!)
  const setback = build3DArchitecturalWing({
    w: 15.5, d: 12.5, h: 6.4,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 4, baysZ: 3, stories: 2,
    groundHeight: 0.4,
    roofType: 'hip',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 3.0,
  });
  setback.position.y = 28.6;
  g.add(setback);

  // Ornate Bronze Art-Deco Main St Entrance Portal (-X)
  const portal = new THREE.Mesh(new THREE.BoxGeometry(0.8, 4.4, 3.8), ARCH_MATS.bronze);
  portal.position.set(-10.6, 2.2, 0);
  g.add(portal);

  addSignRig(g, makeSign, 'FIRST NATIONAL BUILDING • 1929', {
    x: -10.85, y: 5.4, z: 0, rotY: -Math.PI / 2, w: 14.5, h: 1.9, bg: '#1e293b', fg: '#fcd34d',
    subText: '201 S MAIN ST • HISTORIC ART DECO TOWER',
  });

  return g;
}

// 3. SHINOLA FLAGSHIP (With Projecting 3D Street Clock!) & THE ARK LIVE MUSIC ROW (300 S Main St East Side)!
export function buildShinolaAndArkRow3D(makeSign) {
  const g = new THREE.Group();

  const subSpecs = [
    { oz: -14.5, h: 16.2, mat: SHINOLA_RED_BRICK, awn: 0x064e3b, title: 'SHINOLA DETROIT • ANN ARBOR', bg: '#064e3b', fg: '#fde68a' },
    { oz: 0,     h: 18.0, mat: ARCH_MATS.limestone, awn: 0x1e3a8a, title: 'THE ARK • LIVE ACOUSTIC MUSIC', bg: '#1e3a8a', fg: '#ffcb05' },
    { oz: 14.5,  h: 15.0, mat: BARN_BRICK, awn: 0x7f1d1d, title: 'VINOLOGY & PACIFIC RIM', bg: '#450a0a', fg: '#fef08a' },
  ];

  for (let i = 0; i < subSpecs.length; i++) {
    const s = subSpecs[i];
    const b = build3DArchitecturalWing({
      w: 25, d: 13.8, h: s.h,
      wallMat: s.mat,
      trimMat: ARCH_MATS.limestoneLight,
      glassMat: ARCH_MATS.darkGlass,
      baysX: 4, baysZ: 3, stories: 3,
      groundHeight: 4.5,
      hasStorefront: true,
      awningColor: s.awn,
      awningFaces: ['west'],
      archedTopWindows: i === 1,
      roofType: 'flat_cornice',
      rooftopUnits: i === 1,
    });
    b.position.z = s.oz;
    g.add(b);

    addSignRig(g, makeSign, s.title, {
      x: -12.85, y: 5.0, z: s.oz, rotY: -Math.PI / 2, w: 12.2, h: 1.8, bg: s.bg, fg: s.fg,
    });
  }

  // Iconic Projecting 3D Forest-Green & Gold "SHINOLA" Two-Sided Street Clock on the Corner (-X, -Z)!
  const clockArm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.22), ARCH_MATS.darkIron);
  clockArm.position.set(-13.5, 6.4, -19.5);
  const clockDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.42, 16), ARCH_MATS.copperPatina);
  clockDrum.rotation.x = Math.PI / 2;
  clockDrum.position.set(-14.4, 6.4, -19.5);
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.46, 16), ARCH_MATS.precastWhite);
  clockFace.rotation.x = Math.PI / 2;
  clockFace.position.set(-14.4, 6.4, -19.5);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.09, 8, 18), ARCH_MATS.brassGold);
  clockRim.position.set(-14.4, 6.4, -19.72);
  g.add(clockArm, clockDrum, clockFace, clockRim);

  return g;
}

// 4. FLEETWOOD DINER (300 S Ashley St — Legendary 1949 Stainless-Steel Chrome Corner Diner Box!)
export function buildFleetwoodChromeDiner3D(makeSign) {
  const g = new THREE.Group();

  // Gleaming Fluted Chrome Diner Car Body + Royal-Blue Porcelain Enamel Bands
  const dinerBody = new THREE.Mesh(new THREE.BoxGeometry(11.5, 4.3, 10.5), CHROME_DINER_MAT);
  dinerBody.position.y = 2.4;
  dinerBody.castShadow = true;
  g.add(dinerBody);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.55, 10.8), ARCH_MATS.graniteDark);
  plinth.position.y = 0.275;
  const blueTopBand = new THREE.Mesh(new THREE.BoxGeometry(11.68, 0.55, 10.68), AMTRAK_BLUE_MAT);
  blueTopBand.position.y = 4.25;
  const blueMidBand = new THREE.Mesh(new THREE.BoxGeometry(11.68, 0.28, 10.68), AMTRAK_BLUE_MAT);
  blueMidBand.position.y = 1.15;
  g.add(plinth, blueTopBand, blueMidBand);

  // Ribbon Diner Windows glowing warmly on Ashley (-X) and Liberty (-Z) sides
  const winBand = new THREE.Mesh(new THREE.BoxGeometry(11.72, 1.55, 10.72), ARCH_MATS.warmWindowGlass);
  winBand.position.y = 2.55;
  g.add(winBand);

  // Chrome Corner Entry Vestibule
  const vest = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 2.4), CHROME_DINER_MAT);
  vest.position.set(-5.2, 1.8, -4.6);
  g.add(vest);

  addSignRig(g, makeSign, 'FLEETWOOD DINER • OPEN 24 HRS', {
    x: -5.9, y: 5.4, z: 0, rotY: -Math.PI / 2, w: 10.2, h: 1.75, bg: '#0f172a', fg: '#38bdf8',
    subText: 'EST. 1949 • HOME OF THE HIPPIE HASH',
  });

  return g;
}

// 5. BILL'S BEER GARDEN & DOWNTOWN HOME & GARDEN (210 S Ashley St — Brick Feed Barn, Glass Greenhouse & String-Lit Beer Garden!)
export function buildBillsBeerGarden3D(makeSign) {
  const g = new THREE.Group();

  // Historic North Brick Feed & Seed Barn
  const barn = build3DArchitecturalWing({
    w: 12, d: 16, h: 10.2,
    wallMat: BARN_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 2, baysZ: 3, stories: 1,
    groundHeight: 4.5,
    hasStorefront: true,
    awningColor: 0x14532d,
    awningFaces: ['west'],
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 3.2,
  });
  barn.position.z = -9.5;
  g.add(barn);

  // Translucent Glass Greenhouse Conservatory in Middle
  const greenhouse = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 7.5), ARCH_MATS.skylightGlass);
  greenhouse.position.set(0, 2.1, 2.5);
  const ghRoof = createPitchedRoofMesh(10.6, 7.6, 2.1, ARCH_MATS.skylightGlass, false);
  ghRoof.position.set(0, 4.2, 2.5);
  g.add(greenhouse, ghRoof);

  // South Open-Air String-Lit Beer Garden Courtyard (z = +7..+17) with Communal Picnic Tables & Red Umbrellas!
  const umbRed = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
  for (const tz of [9.5, 15.0]) {
    for (const tx of [-2.8, 2.8]) {
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 2.8), ARCH_MATS.mahoganyWood);
      tbl.position.set(tx, 0.85, tz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), ARCH_MATS.darkIron);
      pole.position.set(tx, 1.25, tz);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.85, 8), umbRed);
      umb.position.set(tx, 2.55, tz);
      g.add(tbl, pole, umb);
    }
  }

  for (let bz = 7; bz <= 17; bz += 2.5) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 6), ARCH_MATS.warmWindowGlass);
    bulb.position.set(-4.5, 3.6, bz);
    g.add(bulb);
  }

  addSignRig(g, makeSign, "BILL'S BEER GARDEN • HOME & GARDEN", {
    x: -6.35, y: 5.2, z: -9.5, rotY: -Math.PI / 2, w: 14.5, h: 1.9, bg: '#14532d', fg: '#fde047',
  });

  return g;
}

// 6. ANN ARBOR DISTRICT LIBRARY (AADL DOWNTOWN) & BLAKE TRANSIT CENTER (Fifth & William / Fourth Ave)!
export function buildAadlAndBlakeTransit3D(makeSign) {
  const g = new THREE.Group();

  // Ann Arbor District Library South Wing
  const library = build3DArchitecturalWing({
    w: 22, d: 28, h: 15.8,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 5, baysZ: 6, stories: 3,
    groundHeight: 4.6,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  library.position.z = 8.0;
  g.add(library);

  // Blake Transit Center Terminal & Curved Blue Bus Canopy (North Wing)
  const transitHub = build3DArchitecturalWing({
    w: 18, d: 14, h: 10.4,
    wallMat: AMTRAK_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 4, baysZ: 3, stories: 2,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  transitHub.position.set(-1.5, 0, -14.5);
  g.add(transitHub);

  const busCanopy = new THREE.Mesh(new THREE.BoxGeometry(22, 0.38, 5.2), AMTRAK_BLUE_MAT);
  busCanopy.position.set(0, 4.6, -22.5);
  busCanopy.castShadow = true;
  g.add(busCanopy);
  for (const px of [-8.5, 0, 8.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 4.6, 10), ARCH_MATS.steelMullion);
    col.position.set(px, 2.3, -23.5);
    g.add(col);
  }

  addSignRig(g, makeSign, 'ANN ARBOR DISTRICT LIBRARY', {
    x: 11.35, y: 5.5, z: 8.0, rotY: Math.PI / 2, w: 18, h: 2.0, bg: '#00274c', fg: '#ffcb05',
  });
  addSignRig(g, makeSign, 'BLAKE TRANSIT CENTER • THE RIDE', {
    x: 0, y: 5.3, z: -25.2, rotY: Math.PI, w: 17.5, h: 1.9, bg: '#004b87', fg: '#ffffff',
  });

  return g;
}

// 7. DOWNTOWN PAVED CITY BLOCKS, BRICK ALLEYS & MAIN STREET ACORN LAMPS (Eliminates bare grass between Downtown buildings!)
export function buildDowntownUrbanPaving3D(worldGroup, props = null) {
  const urban = new THREE.Group();
  const concreteBlockMat = new THREE.MeshStandardMaterial({ color: 0x8f949e, roughness: 0.9 });

  // Pave core Downtown blocks between Ashley (-300), Main (-220), and Division (-110) from Kingsley (-220) to Hoover (+240)
  const blockPads = [
    // West of Ashley blocks
    { x: -332, z: -170,   w: 34, d: 70 },
    { x: -332, z: -75,    w: 34, d: 60 },
    { x: -332, z: 15,     w: 34, d: 60 },
    { x: -332, z: 102.5,  w: 34, d: 55 },
    { x: -332, z: 192.5,  w: 34, d: 65 },
    // Ashley <-> Main blocks
    { x: -260, z: -170,   w: 50, d: 70 },
    { x: -260, z: -75,    w: 50, d: 60 },
    { x: -260, z: 15,     w: 50, d: 60 },
    { x: -260, z: 102.5,  w: 50, d: 55 },
    { x: -260, z: 192.5,  w: 50, d: 65 },
    { x: -260, z: 325.0,  w: 50, d: 140 },
    // Main <-> Division blocks
    { x: -165, z: -75,    w: 80, d: 60 },
    { x: -165, z: 15,     w: 80, d: 60 },
    { x: -165, z: 102.5,  w: 80, d: 55 },
    { x: -165, z: 192.5,  w: 80, d: 65 },
  ];

  for (const p of blockPads) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(p.w, 0.05, p.d), concreteBlockMat);
    slab.position.set(p.x, 0.025, p.z);
    slab.receiveShadow = true;
    urban.add(slab);
  }

  // Historic Red-Brick Service Alleys running North-South behind Main Street storefronts
  for (const [az, len] of [[-75, 58], [15, 58], [102.5, 54], [192.5, 62]]) {
    const westAlley = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.064, len), ALLEY_PAVER_BRICK);
    westAlley.position.set(-270, 0.032, az);
    const eastAlley = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.064, len), ALLEY_PAVER_BRICK);
    eastAlley.position.set(-161, 0.032, az);
    urban.add(westAlley, eastAlley);
  }

  // Decorative Main Street Black Cast-Iron Globe Streetlamps & Red-Brick Sidewalk Planters!
  const blackIron = ARCH_MATS.darkIron;
  const mainLampZs = [-188, -154, -96, -72, -48, -10, 15, 40, 78, 104, 126, 168, 196, 220];
  for (const lz of mainLampZs) {
    for (const sideX of [-1, 1]) {
      const lx = -220 + sideX * 12.5;
      const lamp = new THREE.Group();
      lamp.position.set(lx, SIDEWALK_HEIGHT, lz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 4.2, 8), blackIron);
      pole.position.y = 2.1;
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), ARCH_MATS.warmWindowGlass);
      globe.position.y = 4.38;
      lamp.add(pole, globe);
      urban.add(lamp);
      if (props) {
        props.push({
          mesh: lamp,
          x: lx, z: lz, baseY: SIDEWALK_HEIGHT,
          vx: 0, vy: 0, vz: 0,
          knocked: false, timer: 0,
          origX: lx, origZ: lz, origRotY: 0,
          kind: 'lamp', sfx: 'clang', speedMult: 0.90, radius: 0.38, height: 4.6,
        });
      }
    }
  }

  worldGroup.add(urban);
}

// Shared twilight/night glowing interior window & lobby materials for Downtown Mixed-Use High-Rises
const DOWNTOWN_TOWER_LIT_MAT = new THREE.MeshStandardMaterial({
  color: 0xffe4b0,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.32,
  roughness: 0.14,
  metalness: 0.44,
});
const DOWNTOWN_LOBBY_GLOW_MAT = new THREE.MeshStandardMaterial({
  color: 0xfff3c9,
  emissive: 0xfbbf24,
  emissiveIntensity: 0.56,
  roughness: 0.18,
  metalness: 0.28,
});
const DOWNTOWN_AV_BEACON_MAT = new THREE.MeshStandardMaterial({
  color: 0xff4d4d,
  emissive: 0xef4444,
  emissiveIntensity: 0.9,
  roughness: 0.2,
});

// 8. CONTEMPORARY MIXED-USE DOWNTOWN TOWERS FLANKING HISTORIC MAIN STREET
//    (One Fifth Avenue, Ashley Terrace & South Ashley Tower — curtain-wall glass + brick/limestone podiums!)
export function buildDowntownMixedUseTower3D(makeSign, animatedList, {
  w = 22,
  d = 44,
  podiumH = 10.4,
  mainShaftH = 34.0,
  mainStories = 10,
  setbackH = 6.8,
  setbackStories = 2,
  podiumMat = ARCH_MATS.limestone,
  shaftPrimaryMat = ARCH_MATS.charcoalMetal,
  shaftSecondaryMat = ARCH_MATS.limestoneLight,
  mullionMat = ARCH_MATS.steelMullion,
  glassMat = ARCH_MATS.blueCurtainGlass,
  canopyFaces = ['east', 'north'],
  lobbyFace = 'east',
  balconyStyle = 'corner_recessed',
  signTitle = 'ONE FIFTH AVENUE',
  signSub = 'DOWNTOWN RESIDENCES & OFFICES',
  signBg = '#0f172a',
  signFg = '#fde047',
  signFace = 'east',
  seed = 19,
} = {}) {
  const g = new THREE.Group();

  // 1. Brick / Indiana Limestone Street-Wall Podium with Lit Double-Height Lobby Entrance & Metal Canopies
  const podium = buildHighRisePodium3D({
    w,
    d,
    h: podiumH,
    podiumMat,
    accentMat: ARCH_MATS.charcoalMetal,
    trimMat: ARCH_MATS.limestoneLight,
    lobbyGlassMat: DOWNTOWN_TOWER_LIT_MAT,
    retailGlassMat: glassMat,
    canopyFaces,
    lobbyFace,
    soffitGlowMat: DOWNTOWN_LOBBY_GLOW_MAT,
  });
  g.add(podium);

  // 2. Sleek Curtain-Wall Glass Upper Shaft with Recessed Corner Balconies & Twilight/Night Interior Glow
  const shaftW = Math.max(10.5, w - 2.4);
  const shaftD = Math.max(18.0, d - 5.2);
  const mainShaft = buildHighRiseTowerShaft3D({
    w: shaftW,
    d: shaftD,
    baseY: podiumH + 0.3,
    shaftH: mainShaftH,
    stories: mainStories,
    primaryMat: shaftPrimaryMat,
    secondaryMat: shaftSecondaryMat,
    mullionMat,
    glassMat,
    litWindowMat: DOWNTOWN_TOWER_LIT_MAT,
    balconyDeckMat: ARCH_MATS.precastWhite,
    balconyGlassMat: ARCH_MATS.balconyGlass,
    balconyStyle,
    seed,
  });
  g.add(mainShaft);

  // 3. Stepped Upper Executive / Penthouse Setback
  const upperBaseY = podiumH + 0.3 + mainShaftH;
  const collar = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW + 0.6, 0.42, shaftD + 0.6),
    ARCH_MATS.limestoneLight
  );
  collar.position.y = upperBaseY + 0.12;
  collar.castShadow = true;
  g.add(collar);

  const upperW = shaftW * 0.78;
  const upperD = shaftD * 0.76;
  const upperShaft = buildHighRiseTowerShaft3D({
    w: upperW,
    d: upperD,
    baseY: upperBaseY + 0.3,
    shaftH: setbackH,
    stories: setbackStories,
    primaryMat: shaftPrimaryMat,
    secondaryMat: ARCH_MATS.champagneMetal,
    mullionMat: ARCH_MATS.champagneMetal,
    glassMat,
    litWindowMat: DOWNTOWN_TOWER_LIT_MAT,
    balconyDeckMat: ARCH_MATS.precastWhite,
    balconyGlassMat: ARCH_MATS.balconyGlass,
    balconyStyle: 'corner_recessed',
    seed: seed + 23,
  });
  g.add(upperShaft);

  // 4. Rooftop Mechanical Penthouse, Illuminated Crown Band & Aviation Warning Beacon (for ARB Flights!)
  const roofY = upperBaseY + 0.3 + setbackH;
  const crown = buildHighRiseRooftopCrown3D({
    w: upperW,
    d: upperD,
    baseY: roofY,
    penthouseH: 4.3,
    wallMat: shaftPrimaryMat,
    trimMat: ARCH_MATS.limestoneLight,
    glowMat: DOWNTOWN_LOBBY_GLOW_MAT,
    hasSkyTerrace: true,
  });
  g.add(crown);

  const mastH = 3.8;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, mastH, 6), ARCH_MATS.steelMullion);
  mast.position.set(0, roofY + 4.5 + mastH / 2, -upperD * 0.14);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), DOWNTOWN_AV_BEACON_MAT);
  beacon.position.set(0, roofY + 4.5 + mastH + 0.14, -upperD * 0.14);
  g.add(mast, beacon);

  // 5. Lobby Entrance Architectural Signboard
  const isEW = signFace === 'east' || signFace === 'west';
  const fSign = (signFace === 'east' || signFace === 'south') ? 1 : -1;
  const faceSpan = isEW ? d : w;
  addSignRig(g, makeSign, signTitle, {
    x: isEW ? fSign * (w / 2 + 0.36) : 0,
    y: 5.8,
    z: isEW ? 0 : fSign * (d / 2 + 0.36),
    rotY: signFace === 'south' ? 0 : signFace === 'north' ? Math.PI : signFace === 'east' ? Math.PI / 2 : -Math.PI / 2,
    w: Math.min(faceSpan * 0.54, 18.5),
    h: 1.95,
    bg: signBg,
    fg: signFg,
    subText: signSub,
  });

  if (animatedList) {
    animatedList.push({
      update(t, _dt, nightFactor = 0.25) {
        DOWNTOWN_TOWER_LIT_MAT.emissiveIntensity = 0.18 + nightFactor * 0.85;
        DOWNTOWN_LOBBY_GLOW_MAT.emissiveIntensity = 0.38 + nightFactor * 1.1;
        const blink = Math.sin(t * 3.4) > 0.15 ? 1.0 : 0.22;
        DOWNTOWN_AV_BEACON_MAT.emissiveIntensity = (0.45 + nightFactor * 1.35) * blink;
      },
    });
  }

  return g;
}
