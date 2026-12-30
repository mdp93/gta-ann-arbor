import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
  createBatchedBoxInstances,
} from './architecture3D.js';
import { createTiledPbrMaterial, applyPbrTextureSettings } from './pbrTextures.js';

const SALMON_NORTH_BRICK = getMasonryMaterial('#a85d48', '#7a3f2e', { style: 'brick', repeatX: 3, repeatY: 3 });
const SAARINEN_DARK_BRICK = getMasonryMaterial('#683227', '#3f1b14', { style: 'brick', repeatX: 3, repeatY: 3 });
const ZINC_STUDIO_CLAD = getMasonryMaterial('#475569', '#1e293b', { style: 'clapboard', repeatX: 2, repeatY: 3 });

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.2, z = 0, rotY = 0, w = 14, h = 2.1, bg = '#00274c', fg = '#ffcb05', subText = '',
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

// 1. HURON TOWERS APARTMENTS (Bonisteel Riverfront — Iconic 1960 Mid-Century Modern Twin 14-Story Wrap-Around Balcony High-Rises!)
export function buildHuronTowers3D(makeSign) {
  const g = new THREE.Group();

  const balconyRailGlass = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.18,
    metalness: 0.55,
    transparent: true,
    opacity: 0.62,
  });

  // Build each of the Twin 14-Story Mid-Century High-Rise Towers (West & East Towers slightly angled overlooking Huron River!)
  for (const side of [-1, 1]) {
    const tower = new THREE.Group();
    tower.position.set(side * 14.5, 0, 0);
    tower.rotation.y = side * -0.07; // Subtle mid-century chevron angle toward the river valley!

    const W = 20.5;
    const D = 11.4;
    const H = 43.5;

    // Ground-floor recessed mid-century piloti lobby columns & warm lobby glass
    const lobbyCore = new THREE.Mesh(new THREE.BoxGeometry(W - 2.2, 3.6, D - 2.2), ARCH_MATS.warmWindowGlass);
    lobbyCore.position.y = 1.8;
    tower.add(lobbyCore);

    for (let px = -8.5; px <= 8.5; px += 4.25) {
      for (const pz of [-4.6, 4.6]) {
        const piloti = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 3.6, 10), ARCH_MATS.precastWhite);
        piloti.position.set(px, 1.8, pz);
        tower.add(piloti);
      }
    }

    // 14-Story Dark Reflective Sliding-Glass Apartment Core
    const glassShaft = new THREE.Mesh(new THREE.BoxGeometry(W - 1.4, H - 3.6, D - 1.4), ARCH_MATS.darkGlass);
    glassShaft.position.y = 3.6 + (H - 3.6) / 2;
    glassShaft.castShadow = true;
    tower.add(glassShaft);

    // Scattered warmly-lit student/faculty river-view apartments inside the glass shaft!
    for (let k = 0; k < 12; k++) {
      const litRoom = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.1, D - 1.25), ARCH_MATS.warmWindowGlass);
      litRoom.position.set(((k * 7 + (side > 0 ? 3 : 0)) % 14) - 7.0, 5.2 + k * 3.1, 0);
      tower.add(litRoom);
    }

    // Full-Height Solid Precast Concrete End Shear-Wall Fins (Mid-Century signature detail)
    for (const ex of [-W / 2 + 0.45, W / 2 - 0.45]) {
      const shearFin = new THREE.Mesh(new THREE.BoxGeometry(0.9, H, D - 0.6), ARCH_MATS.precastWhite);
      shearFin.position.set(ex, H / 2, 0);
      shearFin.castShadow = true;
      tower.add(shearFin);
    }

    // 14 Projecting 3D Continuous Horizontal Wrap-Around Concrete Balcony Slabs + Translucent Balcony Guardrails!
    const numBalconies = 13;
    for (let f = 0; f <= numBalconies; f++) {
      const fy = 3.6 + (f / numBalconies) * (H - 4.2);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(W + 1.5, 0.38, D + 1.7), ARCH_MATS.precastWhite);
      slab.position.y = fy;
      slab.castShadow = true;
      tower.add(slab);

      if (f < numBalconies) {
        // North & South Continuous Balcony Glass/Aluminum Railings + Vertical Balcony Dividers
        for (const rz of [-(D + 1.4) / 2, (D + 1.4) / 2]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(W + 1.3, 0.92, 0.1), balconyRailGlass);
          rail.position.set(0, fy + 0.62, rz);
          tower.add(rail);
        }
        for (let vx = -6.5; vx <= 6.5; vx += 6.5) {
          const divider = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.75, D + 1.4), ARCH_MATS.precastWhite);
          divider.position.set(vx, fy + 1.4, 0);
          tower.add(divider);
        }
      }
    }

    // Rooftop Mid-Century Concrete Mechanical Penthouse
    const penthouse = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.2, 5.6), ARCH_MATS.precastWhite);
    penthouse.position.y = H + 1.6;
    tower.add(penthouse);

    g.add(tower);
  }

  // Central Connecting Mid-Century Glass Entrance Pavilion, Porte-Cochere Canopy & Riverfront Pool Deck!
  const centerLobby = new THREE.Mesh(new THREE.BoxGeometry(9.5, 4.2, 9.2), ARCH_MATS.blueCurtainGlass);
  centerLobby.position.set(0, 2.1, -0.5);
  const porteCanopy = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.38, 13.5), ARCH_MATS.precastWhite);
  porteCanopy.position.set(0, 4.35, -1.8);
  porteCanopy.castShadow = true;
  g.add(centerLobby, porteCanopy);

  // Shimmering Turquoise Outdoor Swimming Pool on South Riverfront Terrace (+Z)!
  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.22, 5.4), ARCH_MATS.precastWhite);
  poolRim.position.set(0, 0.16, 6.2);
  const poolWater = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 0.25, 4.3),
    new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.08, metalness: 0.55 })
  );
  poolWater.position.set(0, 0.18, 6.2);
  g.add(poolRim, poolWater);

  addSignRig(g, makeSign, 'HURON TOWERS • BONISTEEL BLVD', {
    x: 0, y: 5.3, z: -8.6, rotY: Math.PI, w: 16.5, h: 2.0, bg: '#0f172a', fg: '#38bdf8',
    subText: 'RIVERFRONT HIGH-RISE APARTMENTS • EST. 1960',
  });

  return g;
}

// 2. EARL V. MOORE BUILDING (UM School of Music, Theatre & Dance — Eero Saarinen Brick Conservatory + Brehm Glass Pavilion & Pond!)
export function buildEarlVMooreMusic3D(makeSign) {
  const g = new THREE.Group();

  const saarinenHall = build3DArchitecturalWing({
    w: 24, d: 14.5, h: 14.8,
    wallMat: SAARINEN_DARK_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 6, baysZ: 3, stories: 3,
    groundHeight: 4.0,
    roofType: 'flat_cornice',
  });
  saarinenHall.position.x = -4.2;
  g.add(saarinenHall);

  // Cantilevered Brehm Pavilion Glass & Limestone Rehearsal Hall on East Side!
  const brehm = build3DArchitecturalWing({
    w: 11.5, d: 13.5, h: 13.2,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 3, baysZ: 3, stories: 2,
    pierWidth: 0.32,
    groundHeight: 3.8,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  brehm.position.set(11.0, 0, -0.5);
  g.add(brehm);

  addSignRig(g, makeSign, 'EARL V. MOORE • SCHOOL OF MUSIC', {
    x: 1.5, y: 5.2, z: -7.6, rotY: Math.PI, w: 18.5, h: 2.0, bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

export function buildNorthCampusMusicPond3D(worldGroup) {
  const pondGroup = new THREE.Group();
  pondGroup.position.set(-158, 0, -412);

  const stoneBank = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 17.2, 0.24, 24), ARCH_MATS.limestone);
  stoneBank.scale.set(1.35, 1, 0.65);
  stoneBank.position.y = 0.08;

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(15.2, 15.2, 0.28, 24),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.08, metalness: 0.72 })
  );
  water.scale.set(1.35, 1, 0.65);
  water.position.y = 0.11;

  pondGroup.add(stoneBank, water);
  worldGroup.add(pondGroup);
}

// 3. STAMPS SCHOOL OF ART & DESIGN + TAUBMAN COLLEGE OF ARCHITECTURE (Sawtooth Studio Skylights & Outdoor Sculpture!)
export function buildStampsAndTaubman3D(makeSign) {
  const g = new THREE.Group();

  const studioHall = build3DArchitecturalWing({
    w: 42, d: 22, h: 13.2,
    wallMat: ZINC_STUDIO_CLAD,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 8, baysZ: 4, stories: 2,
    groundHeight: 4.8,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(studioHall);

  // 5 Signature North-Light Sawtooth Industrial Studio Skylight Roofs!
  for (let i = 0; i < 5; i++) {
    const sx = -15.2 + i * 7.6;
    const saw = createPitchedRoofMesh(6.8, 19.5, 3.2, ARCH_MATS.slateRoof, false);
    saw.position.set(sx, 13.8, 0);
    const skylightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.4, 18.8), ARCH_MATS.skylightGlass);
    skylightStrip.position.set(sx + 1.8, 14.9, 0);
    skylightStrip.rotation.z = -0.45;
    g.add(saw, skylightStrip);
  }

  // Bold Maize-and-Orange Abstract Geometric Art Sculpture on South Courtyard (+Z)
  const artMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3, metalness: 0.45 });
  const ringArt = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.34, 10, 20), artMat);
  ringArt.position.set(-14, 2.3, 13.0);
  ringArt.rotation.y = 0.5;
  g.add(ringArt);

  addSignRig(g, makeSign, 'STAMPS ART & DESIGN • TAUBMAN ARCHITECTURE', {
    x: 2, y: 5.4, z: 11.4, rotY: 0, w: 23, h: 2.1, bg: '#0f172a', fg: '#ffcb05',
  });

  return g;
}

// 4. BURSLEY HALL RESIDENCE COMPLEX (Multi-Wing North Campus Brick Dormitory + Central Rotunda Commons!)
export function buildBursleyHall3D(makeSign) {
  const g = new THREE.Group();

  for (const sx of [-12.5, 12.5]) {
    const dormWing = build3DArchitecturalWing({
      w: 15.5, d: 24, h: 18.5,
      wallMat: SALMON_NORTH_BRICK,
      trimMat: ARCH_MATS.limestoneLight,
      glassMat: ARCH_MATS.darkGlass,
      baysX: 4, baysZ: 6, stories: 4,
      groundHeight: 3.8,
      roofType: 'flat_cornice',
    });
    dormWing.position.x = sx;
    g.add(dormWing);
  }

  // Central Dining & Student Lounge Link Pavilion
  const commons = build3DArchitecturalWing({
    w: 11.5, d: 14, h: 10.5,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 3, stories: 2,
    groundHeight: 4.2,
    hasStorefront: true,
    awningColor: 0x00274c,
    awningFaces: ['south', 'north'],
    roofType: 'flat_cornice',
  });
  g.add(commons);

  addSignRig(g, makeSign, 'BURSLEY RESIDENCE HALL', {
    x: 0, y: 6.2, z: 7.4, rotY: 0, w: 14.5, h: 2.0, bg: '#00274c', fg: '#ffcb05',
    subText: 'NORTH CAMPUS HOUSING • BLUE BUS HUB',
  });

  return g;
}

// 5. FORD MOTOR COMPANY ROBOTICS BUILDING (4-Story Silver Louvered Glass High-Bay Flight Atrium + Outdoor Quadruped Robot!)
export function buildFordRobotics3D(makeSign) {
  const g = new THREE.Group();

  const roboCore = build3DArchitecturalWing({
    w: 32, d: 22, h: 20.4,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 7, baysZ: 5, stories: 4,
    pierWidth: 0.38,
    groundHeight: 5.0,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(roboCore);

  // Signature Metallic Horizontal Brise-Soleil Sun Louvers across South Facade (+Z)
  for (let ly = 6.5; ly <= 19.0; ly += 2.1) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(31.2, 0.24, 0.95), ARCH_MATS.steelMullion);
    louver.position.set(0, ly, 11.35);
    g.add(louver);
  }

  // Outdoor Autonomous Testing Pad + Maize-and-Blue Quadruped Walking Robot ("M-Bot")!
  const testPad = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 0.14, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
  );
  testPad.position.set(-10.5, 0.12, 13.2);
  g.add(testPad);

  const bot = new THREE.Group();
  bot.position.set(-10.5, 0.2, 13.2);
  const botBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.36, 0.52),
    new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.3, metalness: 0.45 })
  );
  botBody.position.y = 0.72;
  const lidar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 10), ARCH_MATS.darkIron);
  lidar.position.set(0.35, 0.98, 0);
  bot.add(botBody, lidar);
  for (const lx of [-0.42, 0.42]) {
    for (const lz of [-0.24, 0.24]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), ARCH_MATS.darkIron);
      leg.position.set(lx, 0.36, lz);
      bot.add(leg);
    }
  }
  g.add(bot);

  addSignRig(g, makeSign, 'FORD MOTOR COMPANY ROBOTICS', {
    x: 2, y: 5.5, z: 11.45, rotY: 0, w: 18.5, h: 2.0, bg: '#00274c', fg: '#ffcb05',
    subText: 'MICHIGAN ROBOTICS • AUTONOMOUS VEHICLES & DRONES',
  });

  return g;
}

// 6. G.G. BROWN MECHANICAL ENGINEERING LAB & NORTH CAMPUS RESEARCH COMPLEX (NCRC)
export function buildGgBrownMechE3D(makeSign) {
  const g = new THREE.Group();

  const mainLab = build3DArchitecturalWing({
    w: 42, d: 24, h: 19.2,
    wallMat: SALMON_NORTH_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 8, baysZ: 5, stories: 4,
    groundHeight: 4.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(mainLab);

  addSignRig(g, makeSign, 'G.G. BROWN MECHANICAL ENGINEERING', {
    x: 0, y: 5.5, z: 12.4, rotY: 0, w: 20.5, h: 2.0, bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

export function buildNcrcComplex3D(makeSign) {
  const g = new THREE.Group();

  for (const sx of [-11.5, 11.5]) {
    const wing = build3DArchitecturalWing({
      w: 19.5, d: 22, h: 17.5,
      wallMat: ARCH_MATS.precastWhite,
      trimMat: SALMON_NORTH_BRICK,
      glassMat: ARCH_MATS.blueCurtainGlass,
      mullionMat: ARCH_MATS.steelMullion,
      baysX: 4, baysZ: 5, stories: 3,
      groundHeight: 4.4,
      hasStorefront: true,
      roofType: 'flat_cornice',
    });
    wing.position.x = sx;
    g.add(wing);
  }

  const skyLink = new THREE.Mesh(new THREE.BoxGeometry(6.0, 7.5, 8.5), ARCH_MATS.blueCurtainGlass);
  skyLink.position.set(0, 10.5, 0);
  g.add(skyLink);

  addSignRig(g, makeSign, 'NORTH CAMPUS RESEARCH COMPLEX (NCRC)', {
    x: 0, y: 5.4, z: 11.4, rotY: 0, w: 22, h: 2.0, bg: '#00274c', fg: '#38bdf8',
  });
  addSignRig(g, makeSign, 'NORTH CAMPUS RESEARCH COMPLEX • 2800 PLYMOUTH', {
    x: 0, y: 5.4, z: -11.4, rotY: Math.PI, w: 23, h: 2.0, bg: '#00274c', fg: '#38bdf8',
  });

  return g;
}

// 7. PIERPONT COMMONS (North Campus Student Union — Dual Quad & Bonisteel Brick/Glass Atrium Entrances!)
export function buildPierpontCommons3D(makeSign) {
  const g = new THREE.Group();

  const mainHall = build3DArchitecturalWing({
    w: 32, d: 17.5, h: 13.8,
    wallMat: SALMON_NORTH_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 7, baysZ: 4, stories: 3,
    groundHeight: 4.4,
    hasStorefront: true,
    awningColor: 0x00274c,
    awningFaces: ['north', 'south'],
    roofType: 'flat_cornice',
  });
  g.add(mainHall);

  // Dual North (Quad-facing) & South (Bonisteel-facing) Glass Atrium Entry Pavilions
  for (const dir of [-1, 1]) {
    const atrium = build3DArchitecturalWing({
      w: 13.5, d: 3.6, h: 11.4,
      wallMat: ARCH_MATS.limestoneLight,
      trimMat: ARCH_MATS.steelMullion,
      glassMat: ARCH_MATS.blueCurtainGlass,
      baysX: 4, baysZ: 1, stories: 2,
      pierWidth: 0.3,
      groundHeight: 4.2,
      hasStorefront: true,
      roofType: 'flat_cornice',
    });
    atrium.position.set(dir < 0 ? 3.5 : -2.5, 0, dir * 9.4);
    g.add(atrium);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.34, 2.2), ARCH_MATS.charcoalMetal);
    canopy.position.set(dir < 0 ? 3.5 : -2.5, 4.15, dir * 11.6);
    canopy.castShadow = true;
    g.add(canopy);
  }

  // Rooftop Clerestory Skylight Monitor
  const monitor = createPitchedRoofMesh(16.5, 7.2, 2.4, ARCH_MATS.slateRoof, false);
  monitor.position.set(0, 13.9, 0);
  g.add(monitor);

  // North sign facing directly onto Gerstacker Grove / North Campus Quad (-Z)
  addSignRig(g, makeSign, 'PIERPONT COMMONS', {
    x: 3.5, y: 12.1, z: -11.35, rotY: Math.PI, w: 15.5, h: 1.95, bg: '#00274c', fg: '#ffcb05',
    subText: 'NORTH CAMPUS STUDENT UNION • FIRESIDE CAFE',
  });

  // South sign facing Bonisteel Blvd Blue Bus Hub (+Z)
  addSignRig(g, makeSign, 'PIERPONT COMMONS • BLUE BUS HUB', {
    x: -2.5, y: 12.1, z: 11.35, rotY: 0, w: 17.5, h: 1.95, bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

// Crisp procedural woven volleyball net texture (checkered cord mesh + top/bottom canvas tape)
let _volleyballNetMat = null;
function getVolleyballNetMaterial() {
  if (_volleyballNetMat) return _volleyballNetMat;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);

  // Top & bottom crisp white canvas tape bands
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 7);
  ctx.fillRect(0, 58, 256, 6);
  ctx.fillStyle = '#00274c';
  ctx.fillRect(0, 6, 256, 2);

  // Dark woven square cord mesh
  ctx.fillStyle = '#1e293b';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 7, 2, 51);
  }
  for (let y = 10; y < 58; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  _volleyballNetMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
  });
  return _volleyballNetMat;
}

// Rippled golden sand material for Gerstacker Grove Volleyball Courts
let _sandCourtMat = null;
function getVolleyballSandMaterial() {
  if (_sandCourtMat) return _sandCourtMat;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e7cd96';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255, 248, 225, 0.24)' : 'rgba(180, 140, 78, 0.16)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 1200; i++) {
    const sx = (i * 73) % 256;
    const sy = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(146, 108, 52, 0.18)';
    ctx.fillRect(sx, sy, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  _sandCourtMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.94,
    metalness: 0.0,
  });
  return _sandCourtMat;
}

// 8. CENTERPIECE — NORTH CAMPUS QUAD / GERSTACKER GROVE (Multi-Block Car-Free Green Lawn, Lurie Plaza,
//    Diagonal & Curved Walkways, Twin Sand Volleyball Courts, Pergola Swings, Wave Field & Reflection Pond!)
export function buildGerstackerGroveQuad3D({
  worldGroup,
  colliders,
  animated,
  makeSign,
  addTree,
  props = null,
  registerCircleCollider = null,
}) {
  const quadGroup = new THREE.Group();
  worldGroup.add(quadGroup);

  // (A) Expansive Multi-Block Manicured Mowed PBR Lawn (combining 4 blocks with zero bisecting roads!)
  //     Spans X = -94..+146 (240m), Z = -568..-397 (171m), top at y = 0.04 (>=0.04m above y=0.00 ground!)
  const quadLawnMat = createTiledPbrMaterial('grass', {
    width: 240,
    depth: 171,
    tileMeters: 16,
    tintHex: 0x3b763d,
    variant: 'mowed',
    roughness: 0.95,
    metalness: 0.0,
    normalScale: 0.5,
  });
  const quadLawn = new THREE.Mesh(new THREE.PlaneGeometry(240, 171), quadLawnMat);
  quadLawn.rotation.x = -Math.PI / 2;
  quadLawn.position.set(26, 0.04, -482.5);
  quadLawn.receiveShadow = true;
  quadGroup.add(quadLawn);

  const walkConcreteMat = createTiledPbrMaterial('concrete', {
    width: 12,
    depth: 12,
    tileMeters: 6,
    tintHex: 0xdcdad2,
    roughness: 0.86,
    metalness: 0.03,
    normalScale: 0.52,
  });
  const brickPaverMat = getMasonryMaterial('#8a3f30', '#582218', { style: 'brick', repeatX: 4, repeatY: 4 });
  const cedarWoodMat = new THREE.MeshStandardMaterial({ color: 0x855331, roughness: 0.76 });
  const darkTimberMat = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.8 });
  const umBlueSteelMat = new THREE.MeshStandardMaterial({ color: 0x003876, roughness: 0.38, metalness: 0.62 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x225429, roughness: 0.88 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff5cc,
    emissive: 0xffcf70,
    emissiveIntensity: 0.42,
    roughness: 0.22,
  });

  // (B) Lurie Bell Tower Focal Carillon Plaza at (32, -460) (stepped cleanly below Lurie's y=0.14..0.19 plinth!)
  const lurieX = 32;
  const lurieZ = -460;
  const carillonDisc = new THREE.Mesh(new THREE.CylinderGeometry(16.8, 17.1, 0.04, 36), walkConcreteMat);
  carillonDisc.position.set(lurieX, 0.08, lurieZ); // top y = 0.10
  carillonDisc.receiveShadow = true;
  quadGroup.add(carillonDisc);

  const compassBand = new THREE.Mesh(new THREE.RingGeometry(10.2, 12.2, 36), brickPaverMat);
  compassBand.rotation.x = -Math.PI / 2;
  compassBand.position.set(lurieX, 0.112, lurieZ);
  quadGroup.add(compassBand);

  // Curved Sculpted Limestone Amphitheater Seating Walls flanking Lurie Plaza (leaving all radial paths open!)
  for (const baseAng of [-Math.PI * 0.78, -Math.PI * 0.22, Math.PI * 0.24]) {
    for (let s = -2; s <= 2; s++) {
      const ang = baseAng + s * 0.11;
      const sx = lurieX + Math.cos(ang) * 15.1;
      const sz = lurieZ + Math.sin(ang) * 15.1;
      const benchBlock = new THREE.Group();
      benchBlock.position.set(sx, 0.10, sz);
      benchBlock.rotation.y = -ang + Math.PI / 2;
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.46, 0.68), ARCH_MATS.limestoneLight);
      stone.position.y = 0.23;
      const woodSeat = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 0.74), cedarWoodMat);
      woodSeat.position.y = 0.495;
      benchBlock.add(stone, woodSeat);
      quadGroup.add(benchBlock);
    }
  }

  // (C) Non-Overlapping Diagonal & Curved Paved Pedestrian Walkways Linking Every Quad Building!
  //     Hubs sit at top y = 0.104; straight walkway ribbons sit at top y = 0.084 and trim inside hub radii
  //     so ZERO walkway triangles share coplanar space!
  const hubs = {
    lurie:      { x: lurieX, z: lurieZ, r: 16.6, skipDisc: true },
    dude_n:     { x: 8,      z: -429,   r: 3.4 },
    breeze:     { x: -24,    z: -429,   r: 3.5 },
    bon_sw:     { x: -24,    z: -395,   r: 2.8 },
    pierpont_n: { x: -56,    z: -427,   r: 3.4 },
    stamps_s:   { x: -53,    z: -460,   r: 3.2 },
    stamps_e:   { x: -53,    z: -492,   r: 3.6 },
    murfin_w:   { x: -94,    z: -456,   r: 2.8 },
    volley_s:   { x: -16,    z: -478,   r: 3.5 },
    beyster_s:  { x: 38,     z: -516,   r: 3.8 },
    ggb_sw:     { x: 106,    z: -519,   r: 3.6 },
    wave_w:     { x: 76,     z: -486,   r: 3.3 },
    grove_e:    { x: 106,    z: -460,   r: 3.3 },
    beal_e:     { x: 146,    z: -485,   r: 3.2 },
    pond_w:     { x: 78,     z: -434,   r: 3.4 },
    bon_se:     { x: 72,     z: -396,   r: 3.2 },
  };

  for (const h of Object.values(hubs)) {
    if (h.skipDisc) continue;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(h.r, h.r + 0.15, 0.044, 20), walkConcreteMat);
    disc.position.set(h.x, 0.082, h.z); // top y = 0.104
    disc.receiveShadow = true;
    const innerBrick = new THREE.Mesh(new THREE.CylinderGeometry(h.r * 0.52, h.r * 0.52, 0.048, 16), brickPaverMat);
    innerBrick.position.set(h.x, 0.084, h.z); // top y = 0.108
    quadGroup.add(disc, innerBrick);
  }

  const walkLinks = [
    ['lurie', 'dude_n', 4.6],
    ['lurie', 'breeze', 4.2],
    ['dude_n', 'breeze', 4.4],
    ['breeze', 'pierpont_n', 4.4],
    ['breeze', 'bon_sw', 4.2],
    ['pierpont_n', 'stamps_s', 4.0],
    ['stamps_s', 'stamps_e', 4.2],
    ['stamps_s', 'murfin_w', 3.8],
    ['lurie', 'volley_s', 4.4],
    ['volley_s', 'stamps_e', 4.2],
    ['volley_s', 'beyster_s', 4.0],
    ['lurie', 'beyster_s', 5.0],
    ['beyster_s', 'ggb_sw', 4.4],
    ['lurie', 'wave_w', 4.4],
    ['wave_w', 'ggb_sw', 4.2],
    ['wave_w', 'grove_e', 4.0],
    ['grove_e', 'beal_e', 4.4],
    ['lurie', 'pond_w', 4.4],
    ['pond_w', 'grove_e', 3.8],
    ['pond_w', 'bon_se', 4.4],
  ];

  const pathBoxes = [];
  for (const [idA, idB, width] of walkLinks) {
    const a = hubs[idA];
    const b = hubs[idB];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const dist = Math.hypot(dx, dz);
    const trimA = a.r * 0.88;
    const trimB = b.r * 0.88;
    const segLen = dist - trimA - trimB;
    if (segLen <= 1.0) continue;
    const ux = dx / dist;
    const uz = dz / dist;
    const mx = a.x + ux * (trimA + segLen * 0.5);
    const mz = a.z + uz * (trimA + segLen * 0.5);
    pathBoxes.push({
      x: mx,
      y: 0.064, // h = 0.04 -> top y = 0.084
      z: mz,
      w: width,
      h: 0.04,
      d: segLen,
      rotY: Math.atan2(ux, uz),
    });
  }
  // Short spur walk from volley_s (-16, -478) up to the Twin Sand Volleyball Courts (-16, -489)
  pathBoxes.push({ x: -16, y: 0.064, z: -484.8, w: 3.8, h: 0.04, d: 6.8, rotY: 0 });
  const walkInst = createBatchedBoxInstances(pathBoxes, walkConcreteMat, { castShadow: false, receiveShadow: true });
  if (walkInst) quadGroup.add(walkInst);

  // (D) Twin Sand Volleyball Courts at (x = -16, z = -498) — Sand Pit, Cedar Timber Border, Net Poles & Crisp Woven Nets!
  const vbCenterX = -16;
  const vbCenterZ = -498;
  const vbW = 29.6;
  const vbD = 17.2;

  const sandBed = new THREE.Mesh(new THREE.BoxGeometry(vbW - 0.4, 0.07, vbD - 0.4), getVolleyballSandMaterial());
  sandBed.position.set(vbCenterX, 0.09, vbCenterZ); // top y = 0.125
  sandBed.receiveShadow = true;
  quadGroup.add(sandBed);

  // Mitered Pressure-Treated Wooden Border Timbers + Center Court Divider Beam
  const timberBoxes = [
    { x: vbCenterX, y: 0.15, z: vbCenterZ - vbD / 2, w: vbW + 0.36, h: 0.22, d: 0.36 },
    { x: vbCenterX, y: 0.15, z: vbCenterZ + vbD / 2, w: vbW + 0.36, h: 0.22, d: 0.36 },
    { x: vbCenterX - vbW / 2, y: 0.15, z: vbCenterZ, w: 0.36, h: 0.22, d: vbD - 0.36 },
    { x: vbCenterX + vbW / 2, y: 0.15, z: vbCenterZ, w: 0.36, h: 0.22, d: vbD - 0.36 },
    { x: vbCenterX, y: 0.135, z: vbCenterZ, w: 0.28, h: 0.18, d: vbD - 0.4 },
  ];
  const timberInst = createBatchedBoxInstances(timberBoxes, cedarWoodMat, { castShadow: true, receiveShadow: true });
  if (timberInst) quadGroup.add(timberInst);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0x00274c });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.45 });
  const antennaMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const netMat = getVolleyballNetMaterial();
  const courtLineBoxes = [];

  for (const courtOffset of [-7.3, 7.3]) {
    const cx = vbCenterX + courtOffset;
    const cw = 10.6;
    const cd = 13.8;

    // Court boundary lines (top y = 0.136)
    courtLineBoxes.push(
      { x: cx, y: 0.132, z: vbCenterZ - cd / 2, w: cw, h: 0.012, d: 0.12 },
      { x: cx, y: 0.132, z: vbCenterZ + cd / 2, w: cw, h: 0.012, d: 0.12 },
      { x: cx - cw / 2, y: 0.132, z: vbCenterZ, w: 0.12, h: 0.012, d: cd },
      { x: cx + cw / 2, y: 0.132, z: vbCenterZ, w: 0.12, h: 0.012, d: cd }
    );

    // Steel Net Poles + Maize Protective Post Pads
    for (const px of [cx - 5.9, cx + 5.9]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 2.55, 10), ARCH_MATS.darkIron);
      pole.position.set(px, 1.35, vbCenterZ);
      pole.castShadow = true;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.65, 10), padMat);
      pad.position.set(px, 1.02, vbCenterZ);
      quadGroup.add(pole, pad);
    }

    // Crisp Woven Net Mesh + Fiberglass Sideline Antennas
    const netPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 0.96), netMat);
    netPlane.position.set(cx, 1.98, vbCenterZ);
    quadGroup.add(netPlane);

    for (const ax of [cx - cw / 2, cx + cw / 2]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 6), antennaMat);
      ant.position.set(ax, 2.24, vbCenterZ);
      quadGroup.add(ant);
    }
  }
  const lineInst = createBatchedBoxInstances(courtLineBoxes, lineMat, { castShadow: false, receiveShadow: false });
  if (lineInst) quadGroup.add(lineInst);

  // (E) North Campus Grove Pergola Porch Swings (3 timber arbors with gently swaying two-seat swings!)
  const swingPivots = [];
  const swingSpecs = [
    { x: -23.5, z: -486.2, rotY: Math.PI, phase: 0.0 },
    { x: -8.5,  z: -486.2, rotY: Math.PI, phase: 1.7 },
    { x: 52.5,  z: -458.0, rotY: -Math.PI / 2, phase: 3.1 },
  ];
  for (const sw of swingSpecs) {
    const arbor = new THREE.Group();
    arbor.position.set(sw.x, 0.04, sw.z);
    arbor.rotation.y = sw.rotY;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 2.1), walkConcreteMat);
    pad.position.y = 0.025;
    arbor.add(pad);

    for (const px of [-1.55, 1.55]) {
      for (const pz of [-0.68, 0.68]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 0.18), darkTimberMat);
        post.position.set(px, 1.38, pz);
        post.castShadow = true;
        arbor.add(post);
      }
      const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 1.85), darkTimberMat);
      sideBeam.position.set(px, 2.72, 0);
      arbor.add(sideBeam);
    }
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 0.22), darkTimberMat);
    topBeam.position.set(0, 2.86, 0);
    arbor.add(topBeam);

    for (let rx = -1.6; rx <= 1.61; rx += 0.53) {
      const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 2.05), cedarWoodMat);
      rafter.position.set(rx, 2.98, 0);
      arbor.add(rafter);
    }

    // Suspended swaying wooden swing bench
    const pivot = new THREE.Group();
    pivot.position.set(0, 2.78, 0);
    for (const cx of [-0.95, 0.95]) {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.95, 6), ARCH_MATS.darkIron);
      chain.position.set(cx, -0.98, 0);
      pivot.add(chain);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.54), cedarWoodMat);
    seat.position.set(0, -1.96, 0.04);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.52, 0.07), cedarWoodMat);
    back.position.set(0, -1.72, -0.22);
    back.rotation.x = -0.14;
    pivot.add(seat, back);
    arbor.add(pivot);
    quadGroup.add(arbor);
    swingPivots.push({ pivot, phase: sw.phase });
    if (registerCircleCollider) {
      const cosR = Math.cos(sw.rotY);
      const sinR = Math.sin(sw.rotY);
      for (const px of [-1.55, 1.55]) {
        registerCircleCollider(sw.x + px * cosR, sw.z - px * sinR, 0.38, 'Pergola Swing Post', {
          height: 3.1,
          kind: 'pillar',
        });
      }
    }
  }

  // (F) Maya Lin Inspired "Wave Field" Sculpted Sinusoidal Grassy Earthwork Mounds at (106, -494)
  const waveDomeGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const wavePositions = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const stagger = (row % 2) * 3.5;
      const wx = 89 + col * 7.2 + stagger;
      const wz = -507 + row * 6.4;
      const amp = 0.92 + ((row + col) % 3) * 0.16;
      wavePositions.push({ wx, wz, amp });
    }
  }
  const waveInst = new THREE.InstancedMesh(waveDomeGeo, quadLawnMat, wavePositions.length);
  waveInst.castShadow = true;
  waveInst.receiveShadow = true;
  {
    const m4 = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    for (let i = 0; i < wavePositions.length; i++) {
      const wv = wavePositions[i];
      p.set(wv.wx, 0.03, wv.wz);
      s.set(3.35, wv.amp, 2.25);
      m4.compose(p, q, s);
      waveInst.setMatrixAt(i, m4);
    }
    if (waveInst.instanceMatrix) waveInst.instanceMatrix.needsUpdate = true;
    if (typeof waveInst.computeBoundingSphere === 'function') waveInst.computeBoundingSphere();
    else waveInst.frustumCulled = false;
  }
  quadGroup.add(waveInst);

  // Small granite Wave Field monument marker on west edge of the Wave Field
  addSignRig(quadGroup, makeSign, 'THE WAVE FIELD • NORTH CAMPUS', {
    x: 83.5, y: 1.05, z: -492, rotY: -Math.PI / 2, w: 4.8, h: 0.85, bg: '#00274c', fg: '#ffcb05',
  });

  // (G) Gerstacker Grove Reflection Pond & Cedar Overlook Boardwalk at (106, -430)
  const pondX = 106;
  const pondZ = -430;
  const pondBank = new THREE.Mesh(new THREE.CylinderGeometry(15.6, 16.4, 0.18, 28), ARCH_MATS.limestone);
  pondBank.scale.set(1.25, 1, 0.78);
  pondBank.position.set(pondX, 0.05, pondZ); // top y = 0.14
  pondBank.receiveShadow = true;

  const grovePondWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.08,
    metalness: 0.74,
  });
  const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(14.3, 14.3, 0.22, 28), grovePondWaterMat);
  pondWater.scale.set(1.25, 1, 0.78);
  pondWater.position.set(pondX, 0.075, pondZ); // top y = 0.185 (>= 0.045m above bank!)
  quadGroup.add(pondBank, pondWater);

  // Decorative shoreline boulders around Grove Pond
  for (const [bx, bz, br] of [[-16.5, -5.5, 0.9], [15.8, -6.4, 1.05], [14.2, 7.6, 0.85], [-12.5, 8.8, 0.95]]) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 0), ARCH_MATS.limestone);
    rock.scale.set(1.2, 0.65, 1.0);
    rock.position.set(pondX + bx, 0.26, pondZ + bz);
    quadGroup.add(rock);
    if (registerCircleCollider) {
      registerCircleCollider(pondX + bx, pondZ + bz, Math.min(0.75, br * 0.72), 'Pond Boulder', {
        height: 1.2,
        kind: 'bollard',
      });
    }
  }

  // Cedar Boardwalk Overlook Deck on West Bank of Grove Pond (x = 87.5, z = -430)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 9.2), cedarWoodMat);
  deck.position.set(87.5, 0.17, pondZ); // top y = 0.25
  deck.receiveShadow = true;
  quadGroup.add(deck);
  for (const rz of [-4.3, -1.4, 1.4, 4.3]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.02, 0.16), darkTimberMat);
    post.position.set(89.5, 0.68, pondZ + rz);
    quadGroup.add(post);
  }
  const deckRail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 8.9), cedarWoodMat);
  deckRail.position.set(89.5, 1.16, pondZ);
  quadGroup.add(deckRail);

  if (colliders) {
    colliders.push({
      minX: pondX - 15.5,
      maxX: pondX + 15.5,
      minZ: pondZ - 9.8,
      maxZ: pondZ + 9.8,
      height: 1.8,
      label: 'Gerstacker Grove Pond',
    });
  }

  // (H) Picnic Tables (with UM Maize & Navy Sun Umbrellas), Walkway Benches, UM Bike Racks & Twilight Lamps!
  const umbrellaNavyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.6 });
  const umbrellaMaizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.55 });
  const picnicSpots = [
    { x: -34, z: -435, umbrella: 'navy' },
    { x: -13, z: -435, umbrella: 'maize' },
    { x: -45, z: -480, umbrella: 'navy' },
    { x: -45, z: -503, umbrella: null },
    { x: 20,  z: -512, umbrella: 'maize' },
    { x: 74,  z: -514, umbrella: 'navy' },
  ];
  const furnitureWoodBoxes = [];
  const furnitureIronBoxes = [];

  for (const pt of picnicSpots) {
    // Table top + 2 attached benches + legs
    furnitureWoodBoxes.push(
      { x: pt.x, y: 0.80, z: pt.z, w: 2.3, h: 0.09, d: 1.05 },
      { x: pt.x, y: 0.48, z: pt.z - 0.88, w: 2.3, h: 0.07, d: 0.36 },
      { x: pt.x, y: 0.48, z: pt.z + 0.88, w: 2.3, h: 0.07, d: 0.36 }
    );
    furnitureIronBoxes.push(
      { x: pt.x - 0.78, y: 0.42, z: pt.z, w: 0.1, h: 0.74, d: 1.75 },
      { x: pt.x + 0.78, y: 0.42, z: pt.z, w: 0.1, h: 0.74, d: 1.75 }
    );

    if (pt.umbrella) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.45, 8), ARCH_MATS.steelMullion);
      pole.position.set(pt.x, 1.26, pt.z);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 0.58, 8),
        pt.umbrella === 'maize' ? umbrellaMaizeMat : umbrellaNavyMat
      );
      canopy.position.set(pt.x, 2.52, pt.z);
      canopy.castShadow = true;
      quadGroup.add(pole, canopy);
    }
  }

  // 10 Slatted Campus Walkway Benches along the radial paths & pond boardwalk (shared geometries, knockable props!)
  const benchSeatGeo = new THREE.BoxGeometry(1.95, 0.07, 0.48);
  const benchBackGeo = new THREE.BoxGeometry(1.95, 0.42, 0.07);
  const benchLegGeo = new THREE.BoxGeometry(0.09, 0.46, 0.48);
  const benchSpots = [
    { x: 18,  z: -441, rotY: -0.62 },
    { x: 2,   z: -446, rotY: 0.72 },
    { x: 30,  z: -492, rotY: Math.PI / 2 },
    { x: 40,  z: -492, rotY: -Math.PI / 2 },
    { x: 58,  z: -476, rotY: 0.48 },
    { x: 64,  z: -444, rotY: -0.58 },
    { x: 86.2, z: -432.5, rotY: Math.PI / 2 },
    { x: 86.2, z: -427.5, rotY: Math.PI / 2 },
    { x: -34, z: -482, rotY: 0.35 },
    { x: 74,  z: -522, rotY: 0 },
  ];
  for (const bs of benchSpots) {
    const bg = new THREE.Group();
    bg.position.set(bs.x, 0.04, bs.z);
    bg.rotation.y = bs.rotY;
    const seat = new THREE.Mesh(benchSeatGeo, cedarWoodMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(benchBackGeo, cedarWoodMat);
    back.position.set(0, 0.74, -0.22);
    const legL = new THREE.Mesh(benchLegGeo, ARCH_MATS.darkIron);
    legL.position.set(-0.75, 0.22, 0);
    const legR = new THREE.Mesh(benchLegGeo, ARCH_MATS.darkIron);
    legR.position.set(0.75, 0.22, 0);
    bg.add(seat, back, legL, legR);
    quadGroup.add(bg);
    if (props) {
      props.push({
        mesh: bg,
        x: bs.x, z: bs.z, baseY: 0.04,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bs.x, origZ: bs.z, origRotY: bs.rotY,
        kind: 'bench', sfx: 'wood', speedMult: 0.91, radius: 0.82, height: 1.1,
      });
    }
  }

  const woodFurnInst = createBatchedBoxInstances(furnitureWoodBoxes, cedarWoodMat, { castShadow: true, receiveShadow: true });
  const ironFurnInst = createBatchedBoxInstances(furnitureIronBoxes, ARCH_MATS.darkIron, { castShadow: false, receiveShadow: false });
  if (woodFurnInst) quadGroup.add(woodFurnInst);
  if (ironFurnInst) quadGroup.add(ironFurnInst);

  // 5 UM-Blue Wave Bike Racks + Parked Student Bicycles outside surrounding Quad buildings!
  const bikePaintMats = [
    new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.35, metalness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.45 }),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.45 }),
  ];
  const bikeWheelGeo = new THREE.TorusGeometry(0.32, 0.04, 6, 14);
  const rackSpots = [
    { x: 54,  z: -519, rotY: 0 },
    { x: 92,  z: -521, rotY: 0 },
    { x: 20,  z: -427, rotY: 0 },
    { x: -42, z: -426, rotY: 0 },
    { x: -53, z: -475, rotY: Math.PI / 2 },
  ];
  for (let ri = 0; ri < rackSpots.length; ri++) {
    const rs = rackSpots[ri];
    const rg = new THREE.Group();
    rg.position.set(rs.x, 0.04, rs.z);
    rg.rotation.y = rs.rotY;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.05, 2.2), walkConcreteMat);
    pad.position.y = 0.025;
    rg.add(pad);

    for (let lx = -1.5; lx <= 1.51; lx += 0.75) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 12, Math.PI), umBlueSteelMat);
      arch.position.set(lx, 0.45, 0);
      arch.rotation.y = Math.PI / 2;
      rg.add(arch);
      for (const lz of [-0.42, 0.42]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.45, 6), umBlueSteelMat);
        leg.position.set(lx, 0.225, lz);
        rg.add(leg);
      }
    }

    // 2 Parked student bicycles per rack
    for (let bi = 0; bi < 2; bi++) {
      const bx = -1.12 + bi * 1.5;
      const bMat = bikePaintMats[(ri + bi) % bikePaintMats.length];
      const bike = new THREE.Group();
      bike.position.set(bx, 0.37, 0.08);
      for (const wz of [-0.52, 0.52]) {
        const wheel = new THREE.Mesh(bikeWheelGeo, ARCH_MATS.darkIron);
        wheel.rotation.y = Math.PI / 2;
        wheel.position.z = wz;
        bike.add(wheel);
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.92), bMat);
      frame.position.y = 0.16;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.05), ARCH_MATS.steelMullion);
      bar.position.set(0, 0.48, 0.42);
      bike.add(frame, bar);
      rg.add(bike);
    }
    quadGroup.add(rg);
  }

  // 10 Heritage Pedestrian Globe Lampposts along Gerstacker Grove walkways (knockable light posts!)
  const quadLampPostGeo = new THREE.CylinderGeometry(0.08, 0.13, 3.8, 8);
  const quadLampGlobeGeo = new THREE.SphereGeometry(0.26, 10, 8);
  const lampSpots = [
    [15, -458], [49, -458], [32, -478], [32, -442],
    [-12, -432], [-48, -482], [35, -510], [96, -515],
    [82, -436], [70, -404],
  ];
  for (const [lx, lz] of lampSpots) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.04, lz);
    const post = new THREE.Mesh(quadLampPostGeo, ARCH_MATS.darkIron);
    post.position.y = 1.9;
    const globe = new THREE.Mesh(quadLampGlobeGeo, lampGlowMat);
    globe.position.y = 3.94;
    lg.add(post, globe);
    quadGroup.add(lg);
    if (props) {
      props.push({
        mesh: lg,
        x: lx, z: lz, baseY: 0.04,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: lx, origZ: lz, origRotY: 0,
        kind: 'lamp', sfx: 'clang', speedMult: 0.90, radius: 0.38, height: 4.3,
      });
    }
  }

  // Manicured Ornamental Shrub Clusters flanking plazas & walkways
  const shrubGeo = new THREE.DodecahedronGeometry(0.75, 1);
  const shrubSpots = [
    [-37, -424], [-11, -424], [25, -424], [-55, -470], [-55, -512],
    [14, -522], [56, -522], [90, -523], [128, -523],
    [84, -418], [122, -418], [84, -442],
  ];
  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubSpots.length * 2);
  {
    const m4 = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    let idx = 0;
    for (const [sx, sz] of shrubSpots) {
      for (const dx of [-0.65, 0.65]) {
        p.set(sx + dx, 0.42, sz);
        s.set(1.05, 0.72, 0.95);
        m4.compose(p, q, s);
        shrubInst.setMatrixAt(idx++, m4);
      }
    }
    if (shrubInst.instanceMatrix) shrubInst.instanceMatrix.needsUpdate = true;
    if (typeof shrubInst.computeBoundingSphere === 'function') shrubInst.computeBoundingSphere();
    else shrubInst.frustumCulled = false;
  }
  quadGroup.add(shrubInst);

  // Mature Deciduous Michigan Oaks & Autumn Maples framing Gerstacker Grove (batched into global world trees!)
  if (addTree) {
    const groveTrees = [
      // Perimeter & walkway shade canopy (keeping Lurie Tower sightlines & Stunt 3 flight corridor x=48 clear!)
      [-84, -416, 1.2], [-84, -442, 1.15], [-86, -472, 1.25], [-84, -532, 1.2], [-82, -556, 1.15],
      [-38, -454, 1.15], [-4, -458, 1.1], [-38, -516, 1.2], [-6, -520, 1.15],
      [2, -554, 1.2], [72, -552, 1.2], [138, -552, 1.15],
      [138, -508, 1.2], [138, -464, 1.2], [136, -420, 1.25], [122, -404, 1.15],
      [94, -410, 1.15], [124, -444, 1.2], [66, -468, 1.1], [66, -504, 1.15],
      [14, -486, 1.1], [-30, -402, 1.1], [86, -402, 1.15],
    ];
    for (const [tx, tz, sc] of groveTrees) {
      addTree(tx, tz, sc);
    }
  }

  if (animated) {
    animated.push({
      update(t, _dt, nightFactor = 0.25) {
        lampGlowMat.emissiveIntensity = 0.28 + nightFactor * 1.9;
        pondWater.position.y = 0.075 + Math.sin(t * 1.7) * 0.012;
        for (const sw of swingPivots) {
          sw.pivot.rotation.x = Math.sin(t * 1.35 + sw.phase) * 0.11;
        }
      },
    });
  }

  return quadGroup;
}

// 9. MITCHELL FIELD (UM Intramural & Varsity Athletic Turf Fields — West Riverfront along Bonisteel Blvd!)
export function buildMitchellField3D(makeSign, { props = null, registerCircleCollider = null, originX = -38, originZ = -350.5 } = {}) {
  const g = new THREE.Group();

  const fieldMat = createTiledPbrMaterial('grass', {
    color: 0x2f7d32,
    roughness: 0.92,
    repeatX: 10,
    repeatY: 4,
  });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x3b8f3e, roughness: 0.92 });
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
  const aluminumMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.38, metalness: 0.65 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
  const lightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffe49c,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });

  // Base manicured turf field (84m x 28m)
  const turf = new THREE.Mesh(new THREE.BoxGeometry(84, 0.14, 28), fieldMat);
  turf.position.y = 0.04;
  turf.receiveShadow = true;
  g.add(turf);

  // Subtle mowed alternating turf stripes
  for (let i = -3; i <= 3; i += 2) {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 25.4), stripeMat);
    band.rotation.x = -Math.PI / 2;
    band.position.set(i * 10.5, 0.125, 0.4);
    band.receiveShadow = true;
    g.add(band);
  }

  // White soccer / athletic field boundary & midfield lines
  const lines = [
    { x: 0, z: -11.2, w: 72, d: 0.28 },
    { x: 0, z: 11.8,  w: 72, d: 0.28 },
    { x: -36, z: 0.3, w: 0.28, d: 23.2 },
    { x: 36,  z: 0.3, w: 0.28, d: 23.2 },
    { x: 0,   z: 0.3, w: 0.28, d: 23.2 },
    // Penalty boxes
    { x: -29.5, z: 0.3, w: 13, d: 0.22 },
    { x: -29.5, z: -5.2, w: 13, d: 0.22 },
    { x: -29.5, z: 5.8, w: 13, d: 0.22 },
    { x: -23.0, z: 0.3, w: 0.22, d: 11.0 },
    { x: 29.5,  z: -5.2, w: 13, d: 0.22 },
    { x: 29.5,  z: 5.8, w: 13, d: 0.22 },
    { x: 23.0,  z: 0.3, w: 0.22, d: 11.0 },
  ];
  for (const ln of lines) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ln.w, ln.d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(ln.x, 0.132, ln.z);
    g.add(m);
  }
  const centerCircle = new THREE.Mesh(new THREE.RingGeometry(4.0, 4.28, 32), lineMat);
  centerCircle.rotation.x = -Math.PI / 2;
  centerCircle.position.set(0, 0.132, 0.3);
  g.add(centerCircle);

  // Twin soccer goals at West & East ends
  for (const side of [-1, 1]) {
    const gx = side * 36.2;
    const goal = new THREE.Group();
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), lineMat);
    postL.position.set(0, 1.3, -3.1);
    const postR = postL.clone();
    postR.position.z = 3.1;
    const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.2, 8), lineMat);
    crossbar.rotation.x = Math.PI / 2;
    crossbar.position.set(0, 2.6, 0);
    goal.add(postL, postR, crossbar);
    goal.position.set(gx, 0.1, 0.3);
    g.add(goal);
  }

  // Low perimeter chain-link style fence posts along north/south edges (leaving wide entry gaps)
  for (const fx of [-38, -26, -14, 14, 26, 38]) {
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.4, 6), darkMetalMat);
    fPost.position.set(fx, 0.7, -13.5);
    g.add(fPost);
    if (props) {
      props.push({
        mesh: fPost,
        x: originX + fx, z: originZ - 13.5, baseY: 0.7,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: fx, origZ: -13.5, origRotY: 0,
        kind: 'fence', sfx: 'clang', speedMult: 0.95, radius: 0.35, height: 1.5,
      });
    }
  }

  // 3-tier aluminum spectator bleachers flanking north sideline (facing field)
  for (const bx of [-18, 18]) {
    const stand = new THREE.Group();
    stand.position.set(bx, 0.1, -12.6);
    for (let t = 0; t < 3; t++) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.24, 0.55), aluminumMat);
      bench.position.set(0, 0.55 + t * 0.52, -t * 0.65);
      bench.castShadow = true;
      stand.add(bench);
    }
    for (const sx of [-4.6, 0, 4.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 1.8), darkMetalMat);
      leg.position.set(sx, 0.8, -0.65);
      stand.add(leg);
    }
    g.add(stand);
  }

  // 4 Corner Stadium Floodlight Towers
  for (const lx of [-39.5, 39.5]) {
    for (const lz of [-12.2, 12.2]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 14.5, 8), aluminumMat);
      pole.position.set(lx, 7.25, lz);
      pole.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.55), darkMetalMat);
      head.position.set(lx, 14.5, lz);
      head.lookAt(lx * 0.2, 0, 0);
      const bulb = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.58), lightGlowMat);
      bulb.position.set(0, 0, 0.29);
      head.add(bulb);
      g.add(pole, head);
      if (registerCircleCollider) {
        registerCircleCollider(originX + lx, originZ + lz, 0.46, 'Mitchell Floodlight Tower', {
          height: 15.0,
          kind: 'pole',
        });
      }
    }
  }

  // Bonisteel Blvd Facing Mitchell Field Entry Sign
  addSignRig(g, makeSign, 'MITCHELL FIELD • ATHLETICS', {
    x: 0, y: 3.1, z: -13.6, rotY: Math.PI, w: 14.5, h: 1.85, bg: '#00274c', fg: '#ffcb05',
    subText: 'UM INTRAMURAL & VARSITY TURF FIELDS',
  });

  return g;
}

// 10. GALLUP PARK (Iconic Ann Arbor Riverfront Park — Border-to-Border Trail, Pavilion, Canoe Dock & Playground!)
export function buildGallupPark3D(makeSign, addTree, { props = null, registerCircleCollider = null, originX = 168, originZ = -350.5 } = {}) {
  const g = new THREE.Group();

  const lawnMat = createTiledPbrMaterial('grass', {
    color: 0x3b8a3f,
    roughness: 0.94,
    repeatX: 12,
    repeatY: 4,
  });
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc2b9a7, roughness: 0.88 });
  const cedarMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.82 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x4b2e19, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2f4f3f, roughness: 0.72 });

  // Manicured riverfront park lawn pad (96m x 28m)
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(96, 0.14, 28), lawnMat);
  lawn.position.y = 0.03;
  lawn.receiveShadow = true;
  g.add(lawn);

  // Curved Border-to-Border Trail walking/biking path spanning the park
  const segs = 28;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const x0 = -46 + t0 * 92;
    const z0 = Math.sin(t0 * Math.PI * 3.0) * 3.1;
    const x1 = -46 + t1 * 92;
    const z1 = Math.sin(t1 * Math.PI * 3.0) * 3.1;
    const len = Math.hypot(x1 - x0, z1 - z0) + 0.45;
    const ang = Math.atan2(x1 - x0, z1 - z0);
    const seg = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, len), pathMat);
    seg.position.set((x0 + x1) * 0.5, 0.11, (z0 + z1) * 0.5);
    seg.rotation.y = ang;
    seg.receiveShadow = true;
    g.add(seg);
  }

  // Iconic Wooden Covered Picnic Pavilion (West-Center)
  const pav = new THREE.Group();
  pav.position.set(-16, 0.1, -3.5);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.22, 7.6), ARCH_MATS.limestoneLight);
  slab.position.y = 0.11;
  slab.receiveShadow = true;
  pav.add(slab);
  for (const px of [-5.6, 0, 5.6]) {
    for (const pz of [-3.1, 3.1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.8, 0.32), darkWoodMat);
      post.position.set(px, 2.0, pz);
      post.castShadow = true;
      pav.add(post);
      if (registerCircleCollider) {
        registerCircleCollider(originX - 16 + px, originZ - 3.5 + pz, 0.36, 'Gallup Pavilion Post', {
          height: 4.5,
          kind: 'pillar',
        });
      }
    }
  }
  const pavRoof = createPitchedRoofMesh(14.2, 8.8, 2.5, roofMat, false);
  pavRoof.position.y = 3.9;
  pavRoof.castShadow = true;
  pav.add(pavRoof);
  // 2 Picnic tables inside the pavilion
  for (const tx of [-2.8, 2.8]) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.0), cedarMat);
    top.position.set(tx, 0.92, 0);
    const benchL = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.32), cedarMat);
    benchL.position.set(tx, 0.56, -0.78);
    const benchR = benchL.clone();
    benchR.position.z = 0.78;
    pav.add(top, benchL, benchR);
  }
  g.add(pav);

  // Wooden Canoe & Kayak Livery Dock on the Riverfront Edge (+Z)
  const dock = new THREE.Group();
  dock.position.set(8, 0.12, 11.8);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.26, 4.4), cedarMat);
  deck.position.y = 0.13;
  deck.receiveShadow = true;
  dock.add(deck);
  for (const px of [-5.2, 0, 5.2]) {
    const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.4, 8), darkWoodMat);
    piling.position.set(px, 0.55, 2.0);
    dock.add(piling);
  }
  // 2 Brightly colored parked canoes/kayaks resting on the dock rack
  const kayakColors = [0xf59e0b, 0x0ea5e9];
  kayakColors.forEach((col, i) => {
    const kayak = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 2.8, 6, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15 })
    );
    kayak.rotation.z = Math.PI / 2;
    kayak.position.set(-2.6 + i * 5.2, 0.48, -0.9);
    dock.add(kayak);
  });
  g.add(dock);

  // Small Playground Swing Frame (East Lawn)
  const pg = new THREE.Group();
  pg.position.set(28, 0.1, -4.5);
  const mulch = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.08, 6.2), new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.95 }));
  mulch.position.y = 0.04;
  pg.add(mulch);
  const swingBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 5.4, 8), new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.4 }));
  swingBeam.rotation.z = Math.PI / 2;
  swingBeam.position.y = 2.8;
  pg.add(swingBeam);
  for (const sx of [-2.4, 2.4]) {
    for (const ang of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.0, 6), new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.4 }));
      leg.position.set(sx, 1.4, Math.sin(ang) * 0.95);
      leg.rotation.x = ang;
      pg.add(leg);
    }
  }
  g.add(pg);

  // Park benches along the trail
  for (const [bx, bz, rotY] of [[-34, 4.5, 0], [4, -4.5, Math.PI], [22, 6.0, 0]]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.52, 0.65), cedarMat);
    bench.position.set(bx, 0.34, bz);
    bench.rotation.y = rotY;
    bench.castShadow = true;
    g.add(bench);
    if (props) {
      props.push({
        mesh: bench,
        x: originX + bx, z: originZ + bz, baseY: 0.34,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bx, origZ: bz, origRotY: rotY,
        kind: 'bench', sfx: 'wood', speedMult: 0.91, radius: 0.82, height: 1.0,
      });
    }
  }

  // Park perimeter shade trees (passed world coords relative to center 168, -350.5)
  if (addTree) {
    const parkTrees = [
      [126, -358, 1.05], [134, -343, 0.95], [156, -360, 1.1],
      [188, -359, 1.0],  [208, -356, 1.15], [210, -342, 0.95],
    ];
    for (const [tx, tz, sc] of parkTrees) addTree(tx, tz, sc);
  }

  // Gallup Park Entry Monument Sign facing Bonisteel Blvd (-Z)
  addSignRig(g, makeSign, 'GALLUP PARK', {
    x: 0, y: 3.1, z: -13.2, rotY: Math.PI, w: 12.5, h: 1.85, bg: '#14532d', fg: '#fde047',
    subText: 'HURON RIVER TRAILS • CANOE LIVERY',
  });

  return g;
}

// 11. ANN ARBOR HURON HIGH SCHOOL (2727 Fuller Rd — Authentic Ann Arbor Brick Campus, Home of the River Rats!)
let _huronTrackTexCache = null;
let _huronTennisTexCache = null;
let _huronChainLinkTexCache = null;

function getHuronTrackAndFieldTexture() {
  if (_huronTrackTexCache) return _huronTrackTexCache;
  const W = 1024;
  const H = 640;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Outer campus grass apron blending seamlessly with the grounds
  ctx.fillStyle = '#367b3b';
  ctx.fillRect(0, 0, W, H);

  // Subtle mowed grass texture variation in corners
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let gx = 0; gx < W; gx += 64) {
    ctx.fillRect(gx, 0, 32, H);
  }

  // Stadium capsule helper (centered in W x H)
  const cx = W * 0.5;
  const cy = H * 0.5;
  const halfStr = 200; // straightaway half-length in px (~12.9m total straightaway)
  const outerR = 304;  // outer turn radius in px (~9.8m)
  const trackW = 78;   // 4-lane track width (~2.5m)
  const innerR = outerR - trackW; // inner turf turn radius (226px)

  function traceOval(r) {
    ctx.beginPath();
    ctx.moveTo(cx - halfStr, cy - r);
    ctx.lineTo(cx + halfStr, cy - r);
    ctx.arc(cx + halfStr, cy, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(cx - halfStr, cy + r);
    ctx.arc(cx - halfStr, cy, r, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
  }

  // Concrete outer track rim
  traceOval(outerR + 8);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();

  // Terracotta / brick-red all-weather running track surface
  traceOval(outerR);
  ctx.fillStyle = '#a43e30';
  ctx.fill();

  // Subtle rubberized track micro-grain
  ctx.fillStyle = 'rgba(255, 224, 210, 0.045)';
  for (let i = 0; i < 420; i++) {
    const px = (i * 197) % W;
    const py = (i * 131) % H;
    ctx.fillRect(px, py, 3, 3);
  }

  // Crisp white track lane dividers (4 distinct lanes + outer & inner edges)
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  const numLanes = 4;
  for (let l = 0; l <= numLanes; l++) {
    const r = innerR + (l / numLanes) * trackW;
    ctx.lineWidth = (l === 0 || l === numLanes) ? 4 : 2.5;
    traceOval(r);
    ctx.stroke();
  }

  // Start / finish line & staggered start ticks on the south (+Y) straightaway
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(cx + 92, cy + innerR + 2, 6, trackW - 4);
  for (let l = 0; l < numLanes; l++) {
    const ly = cy + innerR + ((l + 0.5) / numLanes) * trackW;
    ctx.fillRect(cx - 110 + l * 14, ly - 5, 4, 10);
  }

  // Inner oval manicured athletic turf field
  traceOval(innerR - 3);
  ctx.fillStyle = '#2d7a36';
  ctx.fill();

  ctx.save();
  traceOval(innerR - 3);
  ctx.clip();

  // Alternating mowed light/dark vertical turf stripes
  const stripeW = 48;
  ctx.fillStyle = '#378b3f';
  for (let sx = cx - halfStr - innerR; sx < cx + halfStr + innerR; sx += stripeW * 2) {
    ctx.fillRect(sx, cy - innerR, stripeW, innerR * 2);
  }

  // Regulation-look Football / Multi-Sport Field inside the oval
  const fieldL = cx - 348;
  const fieldR = cx + 348;
  const fieldT = cy - 178;
  const fieldB = cy + 178;
  const fieldW = fieldR - fieldL;
  const fieldH = fieldB - fieldT;
  const endZoneW = 64;

  // River Rats Forest Green & Gold End Zones
  ctx.fillStyle = '#14532d';
  ctx.fillRect(fieldL, fieldT, endZoneW, fieldH);
  ctx.fillRect(fieldR - endZoneW, fieldT, endZoneW, fieldH);

  // Subtle gold end zone inner border frames
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.strokeRect(fieldL + 5, fieldT + 5, endZoneW - 10, fieldH - 10);
  ctx.strokeRect(fieldR - endZoneW + 5, fieldT + 5, endZoneW - 10, fieldH - 10);

  // Bold gold end-zone lettering ("HURON" / "RIVER RATS")
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(fieldL + endZoneW * 0.5, cy);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('HURON', 0, 0);
  ctx.restore();
  ctx.save();
  ctx.translate(fieldR - endZoneW * 0.5, cy);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('RIVER RATS', 0, 0);
  ctx.restore();

  // Crisp white sidelines, end lines & goal lines
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;
  ctx.strokeRect(fieldL, fieldT, fieldW, fieldH);

  const playL = fieldL + endZoneW;
  const playR = fieldR - endZoneW;
  const playW = playR - playL;

  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const x = playL + (i / 10) * playW;
    ctx.moveTo(x, fieldT);
    ctx.lineTo(x, fieldB);
  }
  ctx.lineWidth = 3;
  ctx.stroke();

  // Yardage hash marks along upper and lower thirds
  ctx.beginPath();
  for (let i = 1; i < 40; i++) {
    const hx = playL + (i / 40) * playW;
    ctx.moveTo(hx, cy - 58);
    ctx.lineTo(hx, cy - 48);
    ctx.moveTo(hx, cy + 48);
    ctx.lineTo(hx, cy + 58);
  }
  ctx.lineWidth = 2;
  ctx.stroke();

  // Midfield Forest Green & Gold River Rats "H" Emblem
  ctx.beginPath();
  ctx.arc(cx, cy, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#14532d';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#fde047';
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('H', cx, cy + 2);

  ctx.restore();

  _huronTrackTexCache = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return _huronTrackTexCache;
}

function getHuronTennisCourtsTexture() {
  if (_huronTennisTexCache) return _huronTennisTexCache;
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Emerald-green acrylic outer surround
  ctx.fillStyle = '#1d5e3a';
  ctx.fillRect(0, 0, W, H);

  // Subtle acrylic court texture variation
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect((i * 83) % W, (i * 157) % H, 3, 3);
  }

  // Two side-by-side North-South US-Open blue tennis courts
  const courtCenters = [W * 0.27, W * 0.73];
  const cw = 182; // doubles width
  const ch = 412; // baseline-to-baseline length
  const topY = (H - ch) * 0.5;
  const botY = topY + ch;

  for (const cx of courtCenters) {
    const x0 = cx - cw * 0.5;
    const x1 = cx + cw * 0.5;
    ctx.fillStyle = '#23608f';
    ctx.fillRect(x0, topY, cw, ch);

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(x0, topY, cw, ch);

    const alley = 22;
    const svcY0 = topY + 94;
    const svcY1 = botY - 94;

    ctx.beginPath();
    // Singles sidelines
    ctx.moveTo(x0 + alley, topY);
    ctx.lineTo(x0 + alley, botY);
    ctx.moveTo(x1 - alley, topY);
    ctx.lineTo(x1 - alley, botY);
    // Service lines
    ctx.moveTo(x0 + alley, svcY0);
    ctx.lineTo(x1 - alley, svcY0);
    ctx.moveTo(x0 + alley, svcY1);
    ctx.lineTo(x1 - alley, svcY1);
    // Center service line & net line
    ctx.moveTo(cx, svcY0);
    ctx.lineTo(cx, svcY1);
    ctx.moveTo(x0 - 8, H * 0.5);
    ctx.lineTo(x1 + 8, H * 0.5);
    // Baseline center hash marks
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, topY + 12);
    ctx.moveTo(cx, botY);
    ctx.lineTo(cx, botY - 12);
    ctx.stroke();
  }

  _huronTennisTexCache = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return _huronTennisTexCache;
}

function getHuronChainLinkTexture() {
  if (_huronChainLinkTexCache) return _huronChainLinkTexCache;
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.58)';
  ctx.lineWidth = 2;
  const step = 16;
  ctx.beginPath();
  for (let i = -S; i <= S * 2; i += step) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i + S, S);
    ctx.moveTo(i + S, 0);
    ctx.lineTo(i, S);
  }
  ctx.stroke();

  _huronChainLinkTexCache = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 4,
    repeatY: 1,
    srgb: true,
    wrap: true,
  });
  return _huronChainLinkTexCache;
}

export function buildHuronHighSchool3D(makeSign, { addTree = null, animated = null, registerCircleCollider = null } = {}) {
  const g = new THREE.Group();

  // Reuse shared PBR brick, glass, concrete, grass & asphalt materials so draw calls stay low
  const huronBrick = getMasonryMaterial('#8c4534', '#58291e', { style: 'brick', repeatX: 4, repeatY: 2 });
  const huronGymBrick = getMasonryMaterial('#7e3d2e', '#4d231a', { style: 'brick', repeatX: 5, repeatY: 3 });
  const campusLawnMat = createTiledPbrMaterial('grass', {
    width: 52,
    depth: 78,
    tileMeters: 12,
    tintHex: 0x367b3b,
    variant: 'mowed',
    roughness: 0.94,
    metalness: 0.0,
    normalScale: 0.48,
  });
  const plazaConcreteMat = createTiledPbrMaterial('concrete', {
    width: 24,
    depth: 24,
    tileMeters: 6,
    tintHex: 0xe5e7eb,
    roughness: 0.88,
    metalness: 0.04,
    normalScale: 0.55,
  });
  const lotAsphaltMat = createTiledPbrMaterial('asphalt', {
    width: 48,
    depth: 26,
    tileMeters: 12,
    roughness: 0.84,
    metalness: 0.08,
    normalScale: 0.62,
  });

  const riverRatGreenMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.58, metalness: 0.14 });
  const goldAccentMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.34, metalness: 0.42 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x1f5f2e, roughness: 0.92 });
  const whitePaintMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const yellowPaintMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const accessibleBlueMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
  const stadiumLightGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xffe49c,
    emissiveIntensity: 0.55,
    roughness: 0.22,
  });
  const canopyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  // Batched BoxGeometry collectors for low draw-call count across the entire campus
  const limestoneBoxes = [];
  const brickBoxes = [];
  const steelBoxes = [];
  const darkMetalBoxes = [];
  const greenTrimBoxes = [];
  const goldTrimBoxes = [];
  const hedgeBoxes = [];
  const whiteStripeBoxes = [];
  const yellowStripeBoxes = [];

  // ============================================================================
  // A. CAMPUS GROUNDS BASE LAWN & PEDESTRIAN WALKWAYS (Centered at 201, -432.5)
  // ============================================================================
  const campusLawn = new THREE.Mesh(new THREE.PlaneGeometry(50.6, 77.4), campusLawnMat);
  campusLawn.rotation.x = -Math.PI / 2;
  campusLawn.position.set(0, 0.04, 0);
  campusLawn.receiveShadow = true;
  g.add(campusLawn);

  // Entry Courtyard Plaza & Perimeter Sidewalks connecting School, Athletics, and Bus Loop
  const plazaSlab = new THREE.Mesh(new THREE.BoxGeometry(20.4, 0.1, 8.6), plazaConcreteMat);
  plazaSlab.position.set(-1.0, 0.05, 8.9);
  plazaSlab.receiveShadow = true;
  g.add(plazaSlab);

  const northWalk = new THREE.Mesh(new THREE.BoxGeometry(49.2, 0.08, 2.2), plazaConcreteMat);
  northWalk.position.set(0, 0.045, -11.3);
  northWalk.receiveShadow = true;
  g.add(northWalk);

  for (const wx of [-24.2, 24.2]) {
    const sideWalk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 26.2), plazaConcreteMat);
    sideWalk.position.set(wx, 0.045, 0.7);
    sideWalk.receiveShadow = true;
    g.add(sideWalk);
  }

  // Decorative River Rats Forest Green & Gold Plaza Medallion in front of Main Doors
  const medallionRim = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.15, 0.04, 24), goldAccentMat);
  medallionRim.position.set(-1.2, 0.105, 10.1);
  const medallionCore = new THREE.Mesh(new THREE.CylinderGeometry(1.82, 1.82, 0.05, 24), riverRatGreenMat);
  medallionCore.position.set(-1.2, 0.11, 10.1);
  g.add(medallionRim, medallionCore);

  // ============================================================================
  // B. MULTI-WING WARM BRICK HIGH SCHOOL, CURTAIN-WALL ATRIUM & GYMNASIUM WING
  // ============================================================================
  // 1. West Two-Story Academic Wing (Science & Humanities, rhythmic recessed 2-story windows)
  const westWing = build3DArchitecturalWing({
    w: 13.0,
    d: 21.4,
    h: 9.4,
    wallMat: huronBrick,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 3,
    baysZ: 5,
    stories: 2,
    pierWidth: 0.88,
    pierDepth: 0.42,
    spandrelHeight: 0.96,
    groundHeight: 1.15,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  westWing.position.set(-16.8, 0, 0.6);
  g.add(westWing);

  // Crisp precast coping crown & subtle River Rats green spandrel band on West Wing
  limestoneBoxes.push(
    { x: -16.8, y: 5.25, z: 0.6, w: 13.38, h: 0.28, d: 21.78 },
    { x: -16.8, y: 9.52, z: 0.6, w: 13.52, h: 0.36, d: 21.92 }
  );
  greenTrimBoxes.push(
    { x: -16.8, y: 9.22, z: 11.42, w: 12.6, h: 0.22, d: 0.14 },
    { x: -16.8, y: 9.22, z: -10.22, w: 12.6, h: 0.22, d: 0.14 }
  );

  // 2. North Two-Story Connecting Academic Spine (Enclosing U-Shaped Courtyard)
  const northSpine = build3DArchitecturalWing({
    w: 19.6,
    d: 9.8,
    h: 9.4,
    wallMat: huronBrick,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 5,
    baysZ: 2,
    stories: 2,
    pierWidth: 0.86,
    pierDepth: 0.42,
    spandrelHeight: 0.96,
    groundHeight: 1.15,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  northSpine.position.set(-1.2, 0, -5.2);
  g.add(northSpine);

  limestoneBoxes.push(
    { x: -1.2, y: 5.25, z: -5.2, w: 19.92, h: 0.28, d: 10.16 },
    { x: -1.2, y: 9.52, z: -5.2, w: 20.06, h: 0.36, d: 10.30 }
  );

  // 3. Central Main Entrance Atrium / Double-Height Glass Curtain-Wall Lobby
  const atriumX = -1.2;
  const atriumZ = 2.3;
  const atriumW = 13.4;
  const atriumD = 5.6;
  const atriumH = 8.6;

  // Reflective blue-tinted glass curtain wall envelope
  const curtainWall = new THREE.Mesh(
    new THREE.BoxGeometry(atriumW - 0.5, atriumH - 0.4, atriumD - 0.35),
    ARCH_MATS.blueCurtainGlass
  );
  curtainWall.position.set(atriumX, (atriumH - 0.4) * 0.5, atriumZ);
  curtainWall.castShadow = true;
  curtainWall.receiveShadow = true;
  g.add(curtainWall);

  // Warm-lit glass entrance vestibule & upper lobby gallery panes inset on the south curtain wall
  const lobbyDoorGlow = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.7, 0.14),
    ARCH_MATS.warmWindowGlass
  );
  lobbyDoorGlow.position.set(atriumX, 1.45, atriumZ + atriumD * 0.5 - 0.16);
  const lobbyUpperGlow = new THREE.Mesh(
    new THREE.BoxGeometry(atriumW - 2.6, 1.85, 0.14),
    ARCH_MATS.warmWindowGlass
  );
  lobbyUpperGlow.position.set(atriumX, 5.4, atriumZ + atriumD * 0.5 - 0.16);
  g.add(lobbyDoorGlow, lobbyUpperGlow);

  // Limestone corner piers, base plinth & cornice crown framing the glass atrium
  limestoneBoxes.push(
    { x: atriumX - atriumW * 0.5 + 0.55, y: atriumH * 0.5, z: atriumZ + atriumD * 0.5 - 0.4, w: 1.15, h: atriumH, d: 0.95 },
    { x: atriumX + atriumW * 0.5 - 0.55, y: atriumH * 0.5, z: atriumZ + atriumD * 0.5 - 0.4, w: 1.15, h: atriumH, d: 0.95 },
    { x: atriumX, y: atriumH - 0.22, z: atriumZ, w: atriumW + 0.4, h: 0.56, d: atriumD + 0.4 },
    { x: atriumX, y: 0.32, z: atriumZ, w: atriumW + 0.25, h: 0.64, d: atriumD + 0.25 }
  );
  // Atrium rooftop skylight clerestory monitor
  const skylightFrame = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.95, 3.0), ARCH_MATS.skylightGlass);
  skylightFrame.position.set(atriumX, atriumH + 0.48, atriumZ - 0.2);
  g.add(skylightFrame);
  darkMetalBoxes.push(
    { x: atriumX, y: atriumH + 0.98, z: atriumZ - 0.2, w: 8.5, h: 0.14, d: 3.3 }
  );

  // Crisp steel curtain-wall mullions (vertical & horizontal transoms across south & side faces)
  const frontGlassZ = atriumZ + atriumD * 0.5 - 0.14;
  for (let i = -2; i <= 2; i++) {
    steelBoxes.push({ x: atriumX + i * 2.2, y: atriumH * 0.5, z: frontGlassZ, w: 0.14, h: atriumH - 0.6, d: 0.16 });
  }
  for (const my of [2.8, 4.35, 6.45]) {
    steelBoxes.push({ x: atriumX, y: my, z: frontGlassZ, w: atriumW - 1.2, h: 0.14, d: 0.16 });
  }
  // Wide double entrance vestibule doors framed in steel & glass
  darkMetalBoxes.push(
    { x: atriumX - 2.15, y: 1.45, z: frontGlassZ + 0.08, w: 0.18, h: 2.75, d: 0.22 },
    { x: atriumX,        y: 1.45, z: frontGlassZ + 0.08, w: 0.18, h: 2.75, d: 0.22 },
    { x: atriumX + 2.15, y: 1.45, z: frontGlassZ + 0.08, w: 0.18, h: 2.75, d: 0.22 },
    { x: atriumX,        y: 2.86, z: frontGlassZ + 0.08, w: 4.5,  h: 0.18, d: 0.22 }
  );

  // Deep Overhanging Entrance Canopy projecting into Entry Courtyard (+Z)
  const canopyZ = 7.0;
  const canopyD = 4.2;
  const canopyW = 14.4;
  const canopySlab = new THREE.Mesh(new THREE.BoxGeometry(canopyW, 0.52, canopyD), ARCH_MATS.charcoalMetal);
  canopySlab.position.set(atriumX, 4.32, canopyZ);
  canopySlab.castShadow = true;
  canopySlab.receiveShadow = true;
  g.add(canopySlab);

  // Forest Green & Gold architectural fascia trim wrapping the canopy
  greenTrimBoxes.push({ x: atriumX, y: 4.18, z: canopyZ + canopyD * 0.5 + 0.04, w: canopyW + 0.12, h: 0.26, d: 0.1 });
  goldTrimBoxes.push({ x: atriumX, y: 4.02, z: canopyZ + canopyD * 0.5 + 0.06, w: canopyW + 0.14, h: 0.08, d: 0.1 });

  // 4 Sleek Canopy Support Columns (steel shaft on limestone plinth)
  for (const cxOff of [-5.8, -2.5, 2.5, 5.8]) {
    limestoneBoxes.push({ x: atriumX + cxOff, y: 0.45, z: canopyZ + 1.55, w: 0.52, h: 0.9, d: 0.52 });
    steelBoxes.push({ x: atriumX + cxOff, y: 2.5, z: canopyZ + 1.55, w: 0.24, h: 3.3, d: 0.24 });
  }
  // Recessed warm soffit downlights underneath canopy
  for (const lxOff of [-4.1, 0, 4.1]) {
    const downlight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.45), canopyGlowMat);
    downlight.position.set(atriumX + lxOff, 4.04, canopyZ + 0.4);
    g.add(downlight);
  }

  // Prominent Clean "HURON HIGH SCHOOL" Architectural Fascia Sign atop the Canopy
  addSignRig(g, makeSign, 'HURON HIGH SCHOOL', {
    x: atriumX,
    y: 5.55,
    z: canopyZ + canopyD * 0.5 - 0.1,
    rotY: 0,
    w: 12.6,
    h: 1.55,
    bg: '#14532d',
    fg: '#fde047',
    subText: '2727 FULLER RD • HOME OF THE RIVER RATS',
  });

  // 4. Attached East Gymnasium / Auditorium Wing (Taller Windowless Brick Massing + Clerestory + Metal Roof Fascia)
  const gymX = 15.8;
  const gymZ = 0.6;
  const gymW = 15.2;
  const gymD = 21.4;
  const gymBrickH = 10.6;

  // Solid windowless brick massing for gym/auditorium hall
  const gymCore = new THREE.Mesh(new THREE.BoxGeometry(gymW, gymBrickH, gymD), huronGymBrick);
  gymCore.position.set(gymX, gymBrickH * 0.5, gymZ);
  gymCore.castShadow = true;
  gymCore.receiveShadow = true;
  g.add(gymCore);

  // Limestone base water-table plinth & upper belt course below clerestory
  limestoneBoxes.push(
    { x: gymX, y: 0.58, z: gymZ, w: gymW + 0.32, h: 1.16, d: gymD + 0.32 },
    { x: gymX, y: gymBrickH + 0.18, z: gymZ, w: gymW + 0.44, h: 0.36, d: gymD + 0.44 }
  );

  // Rhythmic vertical brick pilasters articulating the tall windowless gym/auditorium walls
  for (let pz = -8.5; pz <= 8.51; pz += 4.25) {
    brickBoxes.push(
      { x: gymX + gymW * 0.5 + 0.14, y: gymBrickH * 0.5, z: gymZ + pz, w: 0.36, h: gymBrickH - 0.2, d: 0.72 },
      { x: gymX - gymW * 0.5 - 0.14, y: gymBrickH * 0.5, z: gymZ + pz, w: 0.36, h: gymBrickH - 0.2, d: 0.72 }
    );
  }
  for (let px = -5.4; px <= 5.41; px += 3.6) {
    brickBoxes.push(
      { x: gymX + px, y: gymBrickH * 0.5, z: gymZ + gymD * 0.5 + 0.14, w: 0.72, h: gymBrickH - 0.2, d: 0.36 },
      { x: gymX + px, y: gymBrickH * 0.5, z: gymZ - gymD * 0.5 - 0.14, w: 0.72, h: gymBrickH - 0.2, d: 0.36 }
    );
  }

  // Subtle High Clerestory Ribbon Windows (y = 10.95 .. 12.25) wrapping the Gym/Auditorium Crown
  const clerestoryGlass = new THREE.Mesh(
    new THREE.BoxGeometry(gymW - 0.55, 1.35, gymD - 0.55),
    ARCH_MATS.blueCurtainGlass
  );
  clerestoryGlass.position.set(gymX, 11.6, gymZ);
  g.add(clerestoryGlass);

  // Clerestory vertical steel mullions
  for (let pz = -9.0; pz <= 9.01; pz += 3.0) {
    steelBoxes.push(
      { x: gymX + gymW * 0.5 - 0.22, y: 11.6, z: gymZ + pz, w: 0.14, h: 1.38, d: 0.14 },
      { x: gymX - gymW * 0.5 + 0.22, y: 11.6, z: gymZ + pz, w: 0.14, h: 1.38, d: 0.14 }
    );
  }
  for (let px = -6.0; px <= 6.01; px += 3.0) {
    steelBoxes.push(
      { x: gymX + px, y: 11.6, z: gymZ + gymD * 0.5 - 0.22, w: 0.14, h: 1.38, d: 0.14 },
      { x: gymX + px, y: 11.6, z: gymZ - gymD * 0.5 + 0.22, w: 0.14, h: 1.38, d: 0.14 }
    );
  }

  // Standing-Seam Metal Roof Fascia Crown (y = 12.28 .. 13.8) + Rooftop Air-Handling Units
  const gymRoofCrown = new THREE.Mesh(
    new THREE.BoxGeometry(gymW + 0.5, 1.52, gymD + 0.5),
    ARCH_MATS.charcoalMetal
  );
  gymRoofCrown.position.set(gymX, 13.04, gymZ);
  gymRoofCrown.castShadow = true;
  g.add(gymRoofCrown);

  const gymRoofMembrane = new THREE.Mesh(
    new THREE.PlaneGeometry(gymW - 0.6, gymD - 0.6),
    ARCH_MATS.roofMembrane
  );
  gymRoofMembrane.rotation.x = -Math.PI / 2;
  gymRoofMembrane.position.set(gymX, 13.82, gymZ);
  g.add(gymRoofMembrane);

  greenTrimBoxes.push(
    { x: gymX, y: 12.42, z: gymZ + gymD * 0.5 + 0.28, w: gymW + 0.52, h: 0.22, d: 0.08 },
    { x: gymX, y: 12.42, z: gymZ - gymD * 0.5 - 0.28, w: gymW + 0.52, h: 0.22, d: 0.08 }
  );
  steelBoxes.push(
    { x: gymX - 2.6, y: 14.35, z: gymZ - 3.5, w: 3.4, h: 1.1, d: 2.6 },
    { x: gymX + 2.8, y: 14.25, z: gymZ + 4.2, w: 2.8, h: 0.9, d: 2.2 }
  );

  // Gym / Auditorium Courtyard Side Entry Canopy & Doors (facing West into Entry Plaza)
  darkMetalBoxes.push(
    { x: gymX - gymW * 0.5 - 0.85, y: 3.65, z: 7.4, w: 1.8, h: 0.24, d: 4.4 },
    { x: gymX - gymW * 0.5 - 0.08, y: 1.5,  z: 7.4, w: 0.2, h: 2.6,  d: 2.8 }
  );

  // ============================================================================
  // C. ENTRY PLAZA DETAILS: TWIN FLAGPOLES, BIKE RACKS, BENCHES & HEDGES
  // ============================================================================
  // Raised limestone planter bed with Twin Flagpoles (US Flag + Huron River Rats Flag)
  limestoneBoxes.push({ x: -7.1, y: 0.34, z: 11.4, w: 4.0, h: 0.52, d: 1.9 });
  hedgeBoxes.push({ x: -7.1, y: 0.72, z: 11.4, w: 3.5, h: 0.36, d: 1.4 });

  const poleSpecs = [
    { x: -7.9, h: 12.2, flagColor: 0x1d4ed8, stripeColor: 0xdc2626 }, // US Flag silhouette
    { x: -6.2, h: 10.8, flagColor: 0x14532d, stripeColor: 0xeab308 }, // Huron River Rats Green & Gold
  ];
  for (const ps of poleSpecs) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, ps.h, 8), ARCH_MATS.steelMullion);
    pole.position.set(ps.x, 0.55 + ps.h * 0.5, 11.4);
    pole.castShadow = true;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), ARCH_MATS.brassGold);
    finial.position.set(ps.x, 0.62 + ps.h, 11.4);
    const flagBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.15, 0.05),
      new THREE.MeshStandardMaterial({ color: ps.flagColor, roughness: 0.72 })
    );
    flagBody.position.set(ps.x + 1.12, ps.h - 0.25, 11.4);
    const flagBand = new THREE.Mesh(
      new THREE.BoxGeometry(2.12, 0.32, 0.06),
      new THREE.MeshStandardMaterial({ color: ps.stripeColor, roughness: 0.72 })
    );
    flagBand.position.set(ps.x + 1.12, ps.h - 0.58, 11.4);
    g.add(pole, finial, flagBody, flagBand);
    if (registerCircleCollider) {
      registerCircleCollider(201.0 + ps.x, -432.5 + 11.4, 0.36, 'Huron High Flagpole', {
        height: ps.h + 1.0,
        kind: 'pole',
      });
    }
  }

  // Student Galvanized U-Loop Bike Racks (East & West flanks of Courtyard Plaza)
  const bikeRackClusters = [
    { x: 5.5, z: 10.6, count: 5, stepX: 0.75, stepZ: 0 },
    { x: -9.1, z: 7.4, count: 4, stepX: 0, stepZ: 0.75 },
  ];
  for (const cl of bikeRackClusters) {
    for (let i = 0; i < cl.count; i++) {
      const rx = cl.x + (i - (cl.count - 1) * 0.5) * cl.stepX;
      const rz = cl.z + (i - (cl.count - 1) * 0.5) * cl.stepZ;
      const alongX = cl.stepZ > 0;
      // U-loop legs + top bar
      steelBoxes.push(
        { x: rx - (alongX ? 0.32 : 0), y: 0.44, z: rz - (alongX ? 0 : 0.32), w: 0.07, h: 0.76, d: 0.07 },
        { x: rx + (alongX ? 0.32 : 0), y: 0.44, z: rz + (alongX ? 0 : 0.32), w: 0.07, h: 0.76, d: 0.07 },
        { x: rx, y: 0.82, z: rz, w: alongX ? 0.72 : 0.07, h: 0.07, d: alongX ? 0.07 : 0.72 }
      );
    }
  }

  // Courtyard Benches & Foundation Hedges along Academic & Gym Facades
  for (const [bx, bz] of [[-5.6, 8.6], [3.2, 8.6]]) {
    darkMetalBoxes.push({ x: bx, y: 0.38, z: bz, w: 2.1, h: 0.14, d: 0.58 });
    darkMetalBoxes.push(
      { x: bx - 0.82, y: 0.22, z: bz, w: 0.12, h: 0.34, d: 0.5 },
      { x: bx + 0.82, y: 0.22, z: bz, w: 0.12, h: 0.34, d: 0.5 }
    );
  }
  hedgeBoxes.push(
    { x: -16.8, y: 0.45, z: 12.0, w: 11.4, h: 0.82, d: 1.0 },
    { x: 15.8,  y: 0.45, z: 12.0, w: 13.4, h: 0.82, d: 1.0 },
    { x: -23.7, y: 0.45, z: 0.6,  w: 0.85, h: 0.78, d: 18.0 },
    { x: 23.7,  y: 0.45, z: 0.6,  w: 0.85, h: 0.78, d: 18.0 }
  );

  // ============================================================================
  // D. HIGH SCHOOL ATHLETIC CAMPUS (NORTH ZONE: TRACK, TURF, BLEACHERS & TENNIS)
  // ============================================================================
  // 1. Oval Running Track & Athletic Turf Field (Walkable & Drivable!)
  const trackCenterX = -8.2;
  const trackCenterZ = -22.8;
  const trackMat = new THREE.MeshStandardMaterial({
    map: getHuronTrackAndFieldTexture(),
    roughness: 0.9,
    metalness: 0.02,
  });
  const trackPlane = new THREE.Mesh(new THREE.PlaneGeometry(33.0, 20.6), trackMat);
  trackPlane.rotation.x = -Math.PI / 2;
  trackPlane.position.set(trackCenterX, 0.085, trackCenterZ);
  trackPlane.receiveShadow = true;
  g.add(trackPlane);

  // Twin 3D Gold Football Goalposts at West & East End Lines
  for (const side of [-1, 1]) {
    const gx = trackCenterX + side * 11.15;
    // Gooseneck post, horizontal crossbar, and twin gold uprights
    goldTrimBoxes.push(
      { x: gx + side * 0.45, y: 1.05, z: trackCenterZ, w: 0.14, h: 2.0, d: 0.14 },
      { x: gx + side * 0.22, y: 2.02, z: trackCenterZ, w: 0.56, h: 0.13, d: 0.14 },
      { x: gx,               y: 2.05, z: trackCenterZ, w: 0.13, h: 0.13, d: 3.1 },
      { x: gx,               y: 3.75, z: trackCenterZ - 1.5, w: 0.11, h: 3.3, d: 0.11 },
      { x: gx,               y: 3.75, z: trackCenterZ + 1.5, w: 0.11, h: 3.3, d: 0.11 }
    );
  }

  // 2. Compact Aluminum Bleachers & Elevated River Rats Press Box (North Sideline, Facing South)
  const blX = -8.2;
  const blZ = -35.8;
  const blW = 14.6;

  // Concrete pad under bleachers
  limestoneBoxes.push({ x: blX, y: 0.09, z: blZ, w: blW + 0.6, h: 0.18, d: 3.6 });

  // 4-Tier Rising Aluminum Bleacher Seating + Footboards
  for (let tier = 0; tier < 4; tier++) {
    const ty = 0.55 + tier * 0.52;
    const tz = blZ + 1.25 - tier * 0.72;
    steelBoxes.push(
      { x: blX, y: ty, z: tz, w: blW - 0.4, h: 0.14, d: 0.42 },
      { x: blX, y: ty - 0.26, z: tz + 0.24, w: blW - 0.4, h: 0.08, d: 0.28 }
    );
  }
  // Structural A-frame support uprights & rear safety guardrail
  for (let sx = -6.6; sx <= 6.61; sx += 3.3) {
    darkMetalBoxes.push(
      { x: blX + sx, y: 1.25, z: blZ - 0.4, w: 0.16, h: 2.3, d: 2.4 },
      { x: blX + sx, y: 2.75, z: blZ - 1.55, w: 0.12, h: 1.0, d: 0.12 }
    );
  }
  steelBoxes.push(
    { x: blX, y: 3.22, z: blZ - 1.55, w: blW - 0.2, h: 0.09, d: 0.09 },
    { x: blX, y: 2.78, z: blZ - 1.55, w: blW - 0.2, h: 0.07, d: 0.07 }
  );

  // Elevated River Rats Press Box centered above the top bleacher row
  const pressBox = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.25, 2.0), riverRatGreenMat);
  pressBox.position.set(blX, 3.85, blZ - 0.85);
  pressBox.castShadow = true;
  g.add(pressBox);

  const pressWin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.95, 0.14), ARCH_MATS.darkGlass);
  pressWin.position.set(blX, 4.05, blZ + 0.16);
  g.add(pressWin);

  darkMetalBoxes.push(
    { x: blX, y: 5.06, z: blZ - 0.78, w: 5.6, h: 0.22, d: 2.45 }, // Press box overhanging roof
    { x: blX - 2.1, y: 1.45, z: blZ - 1.35, w: 0.26, h: 2.8, d: 0.26 },
    { x: blX + 2.1, y: 1.45, z: blZ - 1.35, w: 0.26, h: 2.8, d: 0.26 }
  );
  goldTrimBoxes.push(
    { x: blX, y: 3.12, z: blZ + 0.18, w: 5.24, h: 0.16, d: 0.08 },
    { x: blX, y: 4.86, z: blZ + 0.18, w: 5.24, h: 0.12, d: 0.08 }
  );
  addSignRig(g, makeSign, 'RIVER RATS FIELD', {
    x: blX,
    y: 2.85,
    z: blZ + 0.28,
    rotY: 0,
    w: 4.8,
    h: 0.65,
    bg: '#14532d',
    fg: '#fde047',
  });

  // 3. Four Tall Stadium Floodlight Poles framing the Track & Field
  const lightPoleCoords = [
    [-23.8, -33.6],
    [7.4,   -33.6],
    [-23.8, -12.0],
    [7.4,   -12.0],
  ];
  for (const [lx, lz] of lightPoleCoords) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.26, 13.6, 8), ARCH_MATS.steelMullion);
    pole.position.set(lx, 6.8, lz);
    pole.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.45), ARCH_MATS.darkIron);
    head.position.set(lx, 13.5, lz);
    head.lookAt(trackCenterX, 1.5, trackCenterZ);
    const bank = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.62), stadiumLightGlowMat);
    bank.position.set(0, 0, 0.24);
    head.add(bank);
    g.add(pole, head);
    if (registerCircleCollider) {
      registerCircleCollider(201.0 + lx, -432.5 + lz, 0.45, 'Huron Stadium Floodlight', {
        height: 14.2,
        kind: 'pole',
      });
    }
  }

  // 4. Twin Outdoor Tennis Courts (Northeast Quadrant, Green/Blue Acrylic + Nets + Chain-Link Fence)
  const tcX = 17.2;
  const tcZ = -24.8;
  const tcW = 15.0;
  const tcD = 24.4;

  const tennisMat = new THREE.MeshStandardMaterial({
    map: getHuronTennisCourtsTexture(),
    roughness: 0.86,
    metalness: 0.02,
  });
  const tennisPlane = new THREE.Mesh(new THREE.PlaneGeometry(tcW, tcD), tennisMat);
  tennisPlane.rotation.x = -Math.PI / 2;
  tennisPlane.position.set(tcX, 0.085, tcZ);
  tennisPlane.receiveShadow = true;
  g.add(tennisPlane);

  // Twin 3D Tennis Nets with White Top Tape & Forest-Green Steel Posts
  const tennisNetMat = new THREE.MeshBasicMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
  });
  for (const cOff of [-3.45, 3.45]) {
    const nx = tcX + cOff;
    const netMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.92), tennisNetMat);
    netMesh.position.set(nx, 0.56, tcZ);
    g.add(netMesh);
    whiteStripeBoxes.push({ x: nx, y: 1.03, z: tcZ, w: 5.84, h: 0.07, d: 0.06 });
    greenTrimBoxes.push(
      { x: nx - 2.95, y: 0.58, z: tcZ, w: 0.09, h: 1.12, d: 0.09 },
      { x: nx + 2.95, y: 0.58, z: tcZ, w: 0.09, h: 1.12, d: 0.09 }
    );
  }

  // Chain-Link Perimeter Fencing (h = 2.7m) with Open South & West Entry Gates
  const fenceH = 2.7;
  const fMinX = tcX - tcW * 0.5;
  const fMaxX = tcX + tcW * 0.5;
  const fMinZ = tcZ - tcD * 0.5;
  const fMaxZ = tcZ + tcD * 0.5;

  const chainLinkMat = new THREE.MeshBasicMaterial({
    map: getHuronChainLinkTexture(),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Fence mesh segments (leaving 3.6m South gate & 3.4m West gate open for players!)
  const fenceSegments = [
    // North fence (full width)
    { x: tcX, z: fMinZ, len: tcW, rotY: 0 },
    // East fence (full depth)
    { x: fMaxX, z: tcZ, len: tcD, rotY: Math.PI / 2 },
    // South fence split around central 3.6m gate
    { x: fMinX + 2.85, z: fMaxZ, len: 5.7, rotY: 0 },
    { x: fMaxX - 2.85, z: fMaxZ, len: 5.7, rotY: 0 },
    // West fence split around 3.4m gate facing track
    { x: fMinX, z: fMinZ + 5.25, len: 10.5, rotY: Math.PI / 2 },
    { x: fMinX, z: fMaxZ - 5.25, len: 10.5, rotY: Math.PI / 2 },
  ];
  for (const seg of fenceSegments) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(seg.len, fenceH), chainLinkMat);
    panel.position.set(seg.x, fenceH * 0.5 + 0.08, seg.z);
    panel.rotation.y = seg.rotY;
    g.add(panel);

    // Top & bottom horizontal steel fence rails + interval posts
    const isZ = Math.abs(seg.rotY) > 0.5;
    steelBoxes.push(
      { x: seg.x, y: fenceH + 0.06, z: seg.z, w: isZ ? 0.07 : seg.len, h: 0.07, d: isZ ? seg.len : 0.07 },
      { x: seg.x, y: 0.14,          z: seg.z, w: isZ ? 0.06 : seg.len, h: 0.06, d: isZ ? seg.len : 0.06 }
    );
    const numSpans = Math.max(1, Math.round(seg.len / 3.8));
    for (let i = 0; i <= numSpans; i++) {
      const offset = -seg.len * 0.5 + (i / numSpans) * seg.len;
      steelBoxes.push({
        x: seg.x + (isZ ? 0 : offset),
        y: fenceH * 0.5 + 0.08,
        z: seg.z + (isZ ? offset : 0),
        w: 0.09,
        h: fenceH + 0.08,
        d: 0.09,
      });
    }
  }

  // ============================================================================
  // E. FRONT BUS DROP-OFF LOOP, STUDENT PARKING LOT MARKINGS & LANDSCAPING
  // ============================================================================
  // Unified PBR Asphalt Pad covering Bus Drop-Off Lane + Student Parking Lot
  const mainAsphalt = new THREE.Mesh(new THREE.PlaneGeometry(46.8, 24.4), lotAsphaltMat);
  mainAsphalt.rotation.x = -Math.PI / 2;
  mainAsphalt.position.set(0, 0.062, 25.4);
  mainAsphalt.receiveShadow = true;
  g.add(mainAsphalt);

  // Twin Paved Driveway Aprons connecting West Entrance & East Exit to Bonisteel Blvd
  for (const ax of [-19.2, 19.2]) {
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.8), lotAsphaltMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(ax, 0.062, 38.4);
    apron.receiveShadow = true;
    g.add(apron);
  }

  // Bus Drop-Off Zone Yellow Curb Marking & One-Way Flow Bars along North Curb (lz = 13.4)
  yellowStripeBoxes.push(
    { x: 0, y: 0.09, z: 13.35, w: 32.0, h: 0.03, d: 0.24 },
    // One-way drop-off lane directional dashes
    { x: -11.5, y: 0.08, z: 15.8, w: 2.6, h: 0.015, d: 0.22 },
    { x: 10.5,  y: 0.08, z: 15.8, w: 2.6, h: 0.015, d: 0.22 },
    // End-cap no-parking diagonal hatch strips at East/West ends of Student Parking Lot
    { x: -20.8, y: 0.08, z: 30.0, w: 2.2, h: 0.015, d: 0.24 },
    { x: -20.8, y: 0.08, z: 28.6, w: 2.2, h: 0.015, d: 0.24 },
    { x: -20.8, y: 0.08, z: 31.4, w: 2.2, h: 0.015, d: 0.24 },
    { x: 20.8,  y: 0.08, z: 30.0, w: 2.2, h: 0.015, d: 0.24 },
    { x: 20.8,  y: 0.08, z: 28.6, w: 2.2, h: 0.015, d: 0.24 },
    { x: 20.8,  y: 0.08, z: 31.4, w: 2.2, h: 0.015, d: 0.24 }
  );

  // White Zebra Crosswalks (Atrium Entrance -> Bus Island -> Student Parking Lot)
  for (let i = -2; i <= 2; i++) {
    whiteStripeBoxes.push(
      { x: -1.2 + i * 0.72, y: 0.08, z: 15.7, w: 0.36, h: 0.016, d: 3.8 },
      { x: -1.2 + i * 0.72, y: 0.08, z: 25.8, w: 0.36, h: 0.016, d: 2.8 }
    );
  }
  // White stop bars at West & East Bonisteel exit driveways
  whiteStripeBoxes.push(
    { x: -19.2, y: 0.08, z: 37.1, w: 5.8, h: 0.016, d: 0.36 },
    { x: 19.2,  y: 0.08, z: 37.1, w: 5.8, h: 0.016, d: 0.36 }
  );

  // Landscaped Stadium-Shaped Median Island forming the Curved Front Bus Drop-Off Loop
  const islZ = 21.3;
  const islBodyW = 20.8;
  const islR = 2.6;

  // Rounded-end raised concrete curb island (smoothly drivable low curb)
  const islCurbMid = new THREE.Mesh(new THREE.BoxGeometry(islBodyW, 0.16, islR * 2), plazaConcreteMat);
  islCurbMid.position.set(0, 0.11, islZ);
  islCurbMid.receiveShadow = true;
  g.add(islCurbMid);

  const islLawnMid = new THREE.Mesh(new THREE.BoxGeometry(islBodyW - 0.5, 0.18, islR * 2 - 0.6), campusLawnMat);
  islLawnMid.position.set(0, 0.125, islZ);
  islLawnMid.receiveShadow = true;
  g.add(islLawnMid);

  for (const side of [-1, 1]) {
    const capCurb = new THREE.Mesh(new THREE.CylinderGeometry(islR, islR, 0.16, 18), plazaConcreteMat);
    capCurb.position.set(side * islBodyW * 0.5, 0.11, islZ);
    capCurb.receiveShadow = true;
    const capLawn = new THREE.Mesh(new THREE.CylinderGeometry(islR - 0.3, islR - 0.3, 0.18, 18), campusLawnMat);
    capLawn.position.set(side * islBodyW * 0.5, 0.125, islZ);
    capLawn.receiveShadow = true;
    g.add(capCurb, capLawn);
  }

  // Central Pedestrian Walk Cut-Through across the Bus Loop Island
  const islWalk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, islR * 2 + 0.1), plazaConcreteMat);
  islWalk.position.set(-1.2, 0.12, islZ);
  islWalk.receiveShadow = true;
  g.add(islWalk);

  // Trimmed Island Hedges & Brick-and-Limestone Monument Sign Facing Bonisteel Blvd
  hedgeBoxes.push(
    { x: -7.8, y: 0.46, z: islZ, w: 6.4, h: 0.58, d: 1.35 },
    { x: 6.8,  y: 0.46, z: islZ + 0.9, w: 7.4, h: 0.56, d: 1.15 }
  );

  // Low Huron High School Brick Monument Sign on the East Half of the Bus Loop Island
  brickBoxes.push({ x: 6.8, y: 0.72, z: islZ - 0.35, w: 6.2, h: 1.05, d: 0.78 });
  limestoneBoxes.push({ x: 6.8, y: 1.32, z: islZ - 0.35, w: 6.5, h: 0.18, d: 0.92 });
  addSignRig(g, makeSign, 'HURON HIGH SCHOOL', {
    x: 6.8,
    y: 2.05,
    z: islZ - 0.35,
    rotY: 0,
    w: 5.8,
    h: 1.15,
    bg: '#14532d',
    fg: '#fde047',
    subText: 'HOME OF THE RIVER RATS',
  });

  // Student Parking Lot Wheel Stops & Accessible Blue Stall Accent (aligned with parkingLots.js z = -402.5 => lz = +30.0)
  for (let px = -15.4; px <= 15.5; px += 4.4) {
    limestoneBoxes.push({ x: px, y: 0.12, z: 27.55, w: 2.1, h: 0.14, d: 0.24 });
  }
  const adaBadge = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), accessibleBlueMat);
  adaBadge.rotation.x = -Math.PI / 2;
  adaBadge.position.set(-2.2, 0.082, 30.0);
  g.add(adaBadge);

  // Landscaped Frontage Hedges along Bonisteel Blvd (clear of West & East driveway aprons at ±19.2)
  hedgeBoxes.push(
    { x: 0, y: 0.44, z: 38.1, w: 27.2, h: 0.72, d: 1.0 }
  );

  // ============================================================================
  // F. FLUSH ALL BATCHED BOX INSTANCES (9 InstancedMesh Draw Calls Total!)
  // ============================================================================
  const batchSpecs = [
    [limestoneBoxes,    ARCH_MATS.limestoneLight, true],
    [brickBoxes,        huronGymBrick,            true],
    [steelBoxes,        ARCH_MATS.steelMullion,   true],
    [darkMetalBoxes,    ARCH_MATS.darkIron,       true],
    [greenTrimBoxes,    riverRatGreenMat,         false],
    [goldTrimBoxes,     goldAccentMat,            false],
    [hedgeBoxes,        hedgeMat,                 true],
    [whiteStripeBoxes,  whitePaintMat,            false],
    [yellowStripeBoxes, yellowPaintMat,           false],
  ];
  for (const [list, mat, cast] of batchSpecs) {
    const inst = createBatchedBoxInstances(list, mat, { castShadow: cast, receiveShadow: true });
    if (inst) g.add(inst);
  }

  // ============================================================================
  // G. MATURE CAMPUS TREES (Instanced via worldBuilder.addTree — 0 Extra Draw Calls!)
  // ============================================================================
  if (addTree) {
    const CX = 201.0;
    const CZ = -432.5;
    const campusTrees = [
      // Bonisteel Blvd landscaped frontage (flanking driveways & central lawn)
      [CX - 13.0, CZ + 38.0, 1.05],
      [CX - 4.0,  CZ + 38.1, 0.95],
      [CX + 5.5,  CZ + 38.0, 1.10],
      [CX + 13.2, CZ + 38.1, 1.00],
      // Bus Drop-Off Loop Median Island focal shade trees
      [CX - 9.8,  CZ + 21.3, 0.92],
      [CX + 11.4, CZ + 21.3, 0.92],
      // West & East campus perimeter corners (clear of walkways, buildings, track & courts)
      [CX - 23.8, CZ + 14.8, 1.05],
      [CX + 23.8, CZ + 14.8, 1.05],
      [CX - 23.5, CZ - 36.8, 1.00],
      [CX + 5.5,  CZ - 36.5, 0.95],
    ];
    for (const [tx, tz, sc] of campusTrees) {
      addTree(tx, tz, sc);
    }
  }

  // Dynamic twilight/night illumination for Stadium Floodlights & Entrance Canopy Downlights
  if (animated) {
    animated.push({
      update(_t, _dt, nightFactor = 0.25) {
        stadiumLightGlowMat.emissiveIntensity = 0.35 + nightFactor * 2.1;
        canopyGlowMat.emissiveIntensity = 0.30 + nightFactor * 1.6;
      },
    });
  }

  return g;
}

// ============================================================================
// 10. NCRB — NORTH CAMPUS RECREATION BUILDING (BLOCK ABOVE / NORTH OF BURSLEY)
// ============================================================================
// Placed on the block directly north of Bursley Hall (X = -205..-110, Z = -715..-585,
// centered at CX = -157.5, CZ = -650.0):
// - Multi-volume modernist red-brick & glass UM recreation center:
//   * West Volume: Tall Gym / Fieldhouse wing with brick pilasters, high clerestory windows & dark metal fascia
//   * Center Volume: 2018-renovated 2-story transparent glass "beacon" entry lobby & cardio mezzanine facing the lot
//   * East Volume: Natatorium / aquatics pool bay with 4 angled sawtooth clerestory skylights & dark metal fascia
// - Crisp "NCRB • NORTH CAMPUS RECREATION" entrance signage, U-loop bike racks & warm twilight/night interior glow
// - Realistic outdoor recreation grounds: full-court outdoor basketball + regulation tennis court,
//   intramural turf/grass stretch, non-overlapping paved walkways, and a striped student parking lot!

let _ncrbCourtsTexCache = null;
function getNcrbOutdoorCourtsTexture() {
  if (_ncrbCourtsTexCache) return _ncrbCourtsTexCache;
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base recreational acrylic apron (slate-green border)
    ctx.fillStyle = '#26533b';
    ctx.fillRect(0, 0, W, H);

    // --- LEFT COURT (x = 0..256): UM Maize & Navy Outdoor Basketball Court ---
    ctx.fillStyle = '#1e3a5f'; // Exterior court surround
    ctx.fillRect(10, 18, 232, 476);
    ctx.fillStyle = '#234b7a'; // Main playing hardwood/acrylic blue
    ctx.fillRect(28, 46, 196, 420);

    // UM Navy painted free-throw keys & center Block-M circle
    ctx.fillStyle = '#00274c';
    ctx.fillRect(94, 46, 64, 92);
    ctx.fillRect(94, 374, 64, 92);
    ctx.beginPath();
    ctx.arc(126, 256, 30, 0, Math.PI * 2);
    ctx.fill();

    // Crisp white & maize basketball court lines
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 46, 196, 420);
    // Midcourt line & center circle
    ctx.beginPath();
    ctx.moveTo(28, 256);
    ctx.lineTo(224, 256);
    ctx.stroke();
    ctx.strokeStyle = '#ffcb05';
    ctx.beginPath();
    ctx.arc(126, 256, 30, 0, Math.PI * 2);
    ctx.stroke();

    // North & South keys, free-throw circles, and 3-point arcs
    ctx.strokeStyle = '#f8fafc';
    ctx.strokeRect(94, 46, 64, 92);
    ctx.strokeRect(94, 374, 64, 92);
    ctx.beginPath();
    ctx.arc(126, 138, 28, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(126, 374, 28, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(126, 74, 78, 0.12, Math.PI - 0.12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(126, 438, 78, Math.PI + 0.12, Math.PI * 2 - 0.12);
    ctx.stroke();

    // Crisp Maize Block 'M' at center court
    ctx.fillStyle = '#ffcb05';
    ctx.font = '900 28px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', 126, 257);

    // --- RIGHT COURT (x = 256..512): Regulation Outdoor Tennis Court ---
    ctx.fillStyle = '#245d3c';
    ctx.fillRect(268, 18, 234, 476);
    ctx.fillStyle = '#1d5b8c'; // US-Open royal blue inner court
    ctx.fillRect(292, 54, 186, 404);

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 4;
    ctx.strokeRect(292, 54, 186, 404); // Doubles boundary
    ctx.beginPath();
    // Singles sidelines
    ctx.moveTo(314, 54);
    ctx.lineTo(314, 458);
    ctx.moveTo(456, 54);
    ctx.lineTo(456, 458);
    // Service lines & center service line
    ctx.moveTo(314, 148);
    ctx.lineTo(456, 148);
    ctx.moveTo(314, 364);
    ctx.lineTo(456, 364);
    ctx.moveTo(385, 148);
    ctx.lineTo(385, 364);
    // Net line & baseline center marks
    ctx.moveTo(284, 256);
    ctx.lineTo(486, 256);
    ctx.moveTo(385, 54);
    ctx.lineTo(385, 66);
    ctx.moveTo(385, 458);
    ctx.lineTo(385, 446);
    ctx.stroke();
  }

  _ncrbCourtsTexCache = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return _ncrbCourtsTexCache;
}

export function buildNcrbComplex3D(makeSign, { addTree = null, animated = null } = {}) {
  const g = new THREE.Group();

  // Shared cached PBR materials so draw calls remain minimal
  const ncrbModBrick = getMasonryMaterial('#943f30', '#5b2218', { style: 'brick', repeatX: 4, repeatY: 3 });
  const ncrbFieldBrick = getMasonryMaterial('#833628', '#4f1d14', { style: 'brick', repeatX: 5, repeatY: 3 });
  const lawnMat = createTiledPbrMaterial('grass', {
    width: 66,
    depth: 100,
    tileMeters: 12,
    tintHex: 0x377a3c,
    variant: 'mowed',
    roughness: 0.94,
    metalness: 0.0,
    normalScale: 0.48,
  });
  const turfFieldMat = createTiledPbrMaterial('grass', {
    width: 26,
    depth: 25,
    tileMeters: 8,
    tintHex: 0x2d8a43,
    variant: 'mowed',
    roughness: 0.9,
    metalness: 0.0,
    normalScale: 0.42,
  });
  const walkConcreteMat = createTiledPbrMaterial('concrete', {
    width: 24,
    depth: 24,
    tileMeters: 6,
    tintHex: 0xe2e5ea,
    roughness: 0.87,
    metalness: 0.04,
    normalScale: 0.54,
  });
  const lotAsphaltMat = createTiledPbrMaterial('asphalt', {
    width: 58,
    depth: 24,
    tileMeters: 12,
    roughness: 0.84,
    metalness: 0.08,
    normalScale: 0.62,
  });

  const umBlueTrimMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.4, metalness: 0.28 });
  const umMaizeTrimMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.34, metalness: 0.24 });
  const hoopOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.45 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x1e5b2c, roughness: 0.9 });
  const whiteStripeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const yellowStripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const adaBlueMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });

  // Dynamic twilight/night warm interior & aquatics skylight glow materials
  const ncrbLobbyGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c8,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.48,
    roughness: 0.2,
  });
  const ncrbPoolGlowMat = new THREE.MeshStandardMaterial({
    color: 0xbaf2ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.36,
    roughness: 0.18,
  });

  // Batched BoxGeometry collectors across the NCRB complex (castShadow disabled on small props!)
  const brickBoxes = [];
  const limestoneBoxes = [];
  const steelBoxes = [];
  const darkMetalBoxes = [];
  const maizeBoxes = [];
  const hedgeBoxes = [];
  const whiteStripeBoxes = [];
  const yellowStripeBoxes = [];
  const concreteWalkBoxes = [];

  // ============================================================================
  // A. NCRB BLOCK GROUNDS LAWN & NON-OVERLAPPING PAVED WALKWAYS (66m x 100m)
  // ============================================================================
  const baseLawn = new THREE.Mesh(new THREE.PlaneGeometry(66.0, 100.0), lawnMat);
  baseLawn.rotation.x = -Math.PI / 2;
  baseLawn.position.set(0, 0.042, 0);
  baseLawn.receiveShadow = true;
  g.add(baseLawn);

  // Non-overlapping Concrete Walkways (top y = 0.094, cleanly above 0.042 lawn & 0.066 asphalt!)
  concreteWalkBoxes.push(
    // Main East-West NCRB South Entry Promenade linking Broadway (-32) to Murfin (+32)
    { x: 0,    y: 0.047, z: -8.6,  w: 63.0, h: 0.094, d: 4.4 },
    // Central North-South Spine Walk between Outdoor Courts (west) & Intramural Turf (east) down to Student Lot
    { x: 1.4,  y: 0.047, z: 7.5,   w: 4.2,  h: 0.094, d: 27.8 },
    // West Perimeter Walk along Courts
    { x: -31.8, y: 0.047, z: 7.5,  w: 2.2,  h: 0.094, d: 27.8 },
    // East Perimeter Walk along Turf
    { x: 31.2, y: 0.047, z: 7.5,   w: 2.2,  h: 0.094, d: 27.8 },
    // South Lot Curbside Sidewalk linking West & East Drives across Student Lot Frontage
    { x: 0,    y: 0.047, z: 22.6,  w: 58.0, h: 0.094, d: 2.4 }
  );

  // ============================================================================
  // B. MULTI-VOLUME MODERNIST RED-BRICK & GLASS NCRB RECREATION BUILDING
  //    (Footprint centered at z = -25.0, spanning x = -28..+28 [56m], z = -38.5..-11.0 [27.5m])
  // ============================================================================

  // --- 1. West Volume: Tall Gym / Fieldhouse Wing (x = -17.2, z = -25.0, w = 21.6, d = 26.0, h = 15.0m) ---
  const gymX = -17.2;
  const gymZ = -25.0;
  const gymW = 21.6;
  const gymD = 26.0;
  const gymBrickH = 11.2;

  const gymBody = new THREE.Mesh(new THREE.BoxGeometry(gymW, gymBrickH, gymD), ncrbFieldBrick);
  gymBody.position.set(gymX, gymBrickH * 0.5, gymZ);
  gymBody.castShadow = true;
  gymBody.receiveShadow = true;
  g.add(gymBody);

  // Limestone water-table plinth & upper clerestory sill ledge
  limestoneBoxes.push(
    { x: gymX, y: 0.58, z: gymZ, w: gymW + 0.34, h: 1.16, d: gymD + 0.34 },
    { x: gymX, y: gymBrickH + 0.16, z: gymZ, w: gymW + 0.44, h: 0.32, d: gymD + 0.44 }
  );

  // Rhythmic modernist vertical brick pilasters articulating the fieldhouse masonry
  for (let pz = -10.0; pz <= 10.01; pz += 5.0) {
    brickBoxes.push(
      { x: gymX - gymW * 0.5 - 0.16, y: gymBrickH * 0.5, z: gymZ + pz, w: 0.38, h: gymBrickH - 0.2, d: 0.86 }
    );
  }
  for (let px = -8.0; px <= 8.01; px += 4.0) {
    brickBoxes.push(
      { x: gymX + px, y: gymBrickH * 0.5, z: gymZ + gymD * 0.5 + 0.16, w: 0.86, h: gymBrickH - 0.2, d: 0.38 },
      { x: gymX + px, y: gymBrickH * 0.5, z: gymZ - gymD * 0.5 - 0.16, w: 0.86, h: gymBrickH - 0.2, d: 0.38 }
    );
  }

  // Glowing Upper Gym Clerestory Ribbon Windows (y = 11.35 .. 13.05) + Steel Mullions
  const gymClerestory = new THREE.Mesh(
    new THREE.BoxGeometry(gymW - 0.5, 1.7, gymD - 0.5),
    ncrbLobbyGlowMat
  );
  gymClerestory.position.set(gymX, 12.2, gymZ);
  g.add(gymClerestory);

  for (let px = -8.0; px <= 8.01; px += 2.66) {
    steelBoxes.push(
      { x: gymX + px, y: 12.2, z: gymZ + gymD * 0.5 - 0.2, w: 0.14, h: 1.72, d: 0.16 },
      { x: gymX + px, y: 12.2, z: gymZ - gymD * 0.5 + 0.2, w: 0.14, h: 1.72, d: 0.16 }
    );
  }

  // Bold Dark Standing-Seam Metal Fascia Crown (y = 13.08 .. 14.95) + Rooftop Air-Handling Units
  const gymFascia = new THREE.Mesh(
    new THREE.BoxGeometry(gymW + 0.56, 1.88, gymD + 0.56),
    ARCH_MATS.charcoalMetal
  );
  gymFascia.position.set(gymX, 14.02, gymZ);
  gymFascia.castShadow = true;
  g.add(gymFascia);

  maizeBoxes.push(
    { x: gymX, y: 13.18, z: gymZ + gymD * 0.5 + 0.3, w: gymW + 0.58, h: 0.14, d: 0.08 },
    { x: gymX, y: 13.18, z: gymZ - gymD * 0.5 - 0.3, w: gymW + 0.58, h: 0.14, d: 0.08 }
  );
  steelBoxes.push(
    { x: gymX - 4.2, y: 15.65, z: gymZ - 3.6, w: 4.2, h: 1.4, d: 3.0 },
    { x: gymX + 3.8, y: 15.5,  z: gymZ + 4.2, w: 3.4, h: 1.1, d: 2.6 }
  );

  // --- 2. Central Volume: 2018-Renovated Transparent Glass "Beacon" Entry Lobby & Cardio Atrium ---
  //     (x = 1.0, z = -23.8, w = 15.2, d = 25.6, h = 12.8m — projects forward toward South Entry Plaza & Lot!)
  const lobX = 1.0;
  const lobZ = -23.8;
  const lobW = 15.2;
  const lobD = 25.6;
  const lobH = 12.8;

  // Outer transparent/reflective blue curtain-wall envelope
  const lobGlassShell = new THREE.Mesh(
    new THREE.BoxGeometry(lobW - 0.4, lobH - 1.2, lobD - 0.3),
    ARCH_MATS.blueCurtainGlass
  );
  lobGlassShell.position.set(lobX, (lobH - 1.2) * 0.5, lobZ);
  lobGlassShell.castShadow = true;
  lobGlassShell.receiveShadow = true;
  g.add(lobGlassShell);

  // Warm-glowing 2-story interior fitness/cardio mezzanine & main lobby core (shines brightly at twilight/night!)
  const lobWarmCore = new THREE.Mesh(
    new THREE.BoxGeometry(lobW - 1.8, lobH - 2.2, lobD - 1.6),
    ncrbLobbyGlowMat
  );
  lobWarmCore.position.set(lobX, (lobH - 2.2) * 0.5 + 0.2, lobZ);
  lobWarmCore.castShadow = false;
  const cardioGlowPane = new THREE.Mesh(
    new THREE.BoxGeometry(lobW - 2.0, 3.4, 0.18),
    ncrbLobbyGlowMat
  );
  cardioGlowPane.position.set(lobX, 7.6, lobZ + lobD * 0.5 - 0.12);
  cardioGlowPane.castShadow = false;
  const vestibuleGlowPane = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 3.2, 0.2),
    ncrbLobbyGlowMat
  );
  vestibuleGlowPane.position.set(lobX, 1.75, lobZ + lobD * 0.5 - 0.1);
  vestibuleGlowPane.castShadow = false;
  g.add(lobWarmCore, cardioGlowPane, vestibuleGlowPane);

  // Framing red-brick corner piers, 2nd-floor mezzanine spandrel & dark-metal roof fascia cap
  brickBoxes.push(
    { x: lobX - lobW * 0.5 + 0.65, y: (lobH - 1.1) * 0.5, z: lobZ + lobD * 0.5 - 0.45, w: 1.3, h: lobH - 1.1, d: 1.0 },
    { x: lobX + lobW * 0.5 - 0.65, y: (lobH - 1.1) * 0.5, z: lobZ + lobD * 0.5 - 0.45, w: 1.3, h: lobH - 1.1, d: 1.0 }
  );
  darkMetalBoxes.push(
    { x: lobX, y: lobH - 0.6, z: lobZ, w: lobW + 0.5, h: 1.3, d: lobD + 0.5 },
    { x: lobX, y: 5.2, z: lobZ + lobD * 0.5 - 0.1, w: lobW - 1.2, h: 0.42, d: 0.28 }
  );
  for (let mx = -5.0; mx <= 5.01; mx += 2.5) {
    steelBoxes.push(
      { x: lobX + mx, y: (lobH - 1.2) * 0.5, z: lobZ + lobD * 0.5 - 0.08, w: 0.13, h: lobH - 1.3, d: 0.16 },
      { x: lobX + mx, y: (lobH - 1.2) * 0.5, z: lobZ - lobD * 0.5 + 0.08, w: 0.13, h: lobH - 1.3, d: 0.16 }
    );
  }

  // Modern Cantilevered Dark-Metal Entrance Canopy projecting over the South Entry Plaza (+Z)
  const canZ = lobZ + lobD * 0.5 + 2.15;
  const canopyMesh = new THREE.Mesh(
    new THREE.BoxGeometry(lobW + 1.4, 0.5, 4.3),
    ARCH_MATS.charcoalMetal
  );
  canopyMesh.position.set(lobX, 4.35, canZ);
  canopyMesh.castShadow = true;
  g.add(canopyMesh);

  maizeBoxes.push({ x: lobX, y: 4.16, z: canZ + 2.16, w: lobW + 1.44, h: 0.1, d: 0.08 });
  for (const cxOff of [-6.4, 6.4]) {
    limestoneBoxes.push({ x: lobX + cxOff, y: 0.48, z: canZ + 1.5, w: 0.56, h: 0.96, d: 0.56 });
    steelBoxes.push({ x: lobX + cxOff, y: 2.55, z: canZ + 1.5, w: 0.24, h: 3.3, d: 0.24 });
  }
  for (const lxOff of [-4.2, 0, 4.2]) {
    const soffitLamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.07, 0.55), ncrbLobbyGlowMat);
    soffitLamp.position.set(lobX + lxOff, 4.07, canZ + 0.2);
    soffitLamp.castShadow = false;
    g.add(soffitLamp);
  }

  // Crisp "NCRB • NORTH CAMPUS RECREATION" Entrance Signage (South Main Entrance + North Plymouth Elevation!)
  addSignRig(g, makeSign, 'NCRB • NORTH CAMPUS RECREATION', {
    x: lobX,
    y: 10.75,
    z: lobZ + lobD * 0.5 + 0.22,
    rotY: 0,
    w: 15.0,
    h: 1.9,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'UM RECREATIONAL SPORTS • GYMNASIUM & NATATORIUM',
  });
  addSignRig(g, makeSign, 'NCRB • NORTH CAMPUS RECREATION', {
    x: lobX,
    y: 10.75,
    z: lobZ - lobD * 0.5 - 0.22,
    rotY: Math.PI,
    w: 15.0,
    h: 1.9,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: '2375 HUBBARD • WOLVERINE FITNESS & AQUATICS',
  });

  // --- 3. East Volume: Natatorium / Aquatics Pool Bay with Angled Clerestory Skylights ---
  //     (x = 18.6, z = -25.0, w = 20.0, d = 24.4, h = 11.6m)
  const poolX = 18.6;
  const poolZ = -25.0;
  const poolW = 20.0;
  const poolD = 24.4;
  const poolWallH = 10.2;

  const poolBody = new THREE.Mesh(new THREE.BoxGeometry(poolW, poolWallH, poolD), ncrbModBrick);
  poolBody.position.set(poolX, poolWallH * 0.5, poolZ);
  poolBody.castShadow = true;
  poolBody.receiveShadow = true;
  g.add(poolBody);

  limestoneBoxes.push(
    { x: poolX, y: 0.55, z: poolZ, w: poolW + 0.32, h: 1.1, d: poolD + 0.32 },
    { x: poolX, y: 6.4,  z: poolZ, w: poolW + 0.36, h: 0.34, d: poolD + 0.36 }
  );

  // Frosted Aqua-Glowing Natatorium Clerestory Ribbon Windows + Dark Metal Roof Fascia
  const poolWindowBand = new THREE.Mesh(
    new THREE.BoxGeometry(poolW + 0.14, 1.55, poolD - 2.6),
    ncrbPoolGlowMat
  );
  poolWindowBand.position.set(poolX, 7.45, poolZ);
  poolWindowBand.castShadow = false;
  const poolSouthGlass = new THREE.Mesh(
    new THREE.BoxGeometry(poolW - 3.2, 1.55, 0.24),
    ncrbPoolGlowMat
  );
  poolSouthGlass.position.set(poolX, 7.45, poolZ + poolD * 0.5 + 0.04);
  poolSouthGlass.castShadow = false;
  const poolFascia = new THREE.Mesh(
    new THREE.BoxGeometry(poolW + 0.52, 1.45, poolD + 0.52),
    ARCH_MATS.charcoalMetal
  );
  poolFascia.position.set(poolX, poolWallH + 0.72, poolZ);
  poolFascia.castShadow = true;
  g.add(poolWindowBand, poolSouthGlass, poolFascia);

  // 4 Signature Angled Sawtooth Clerestory Natatorium Skylights atop the Pool Bay Roof!
  for (let i = 0; i < 4; i++) {
    const sx = poolX - 6.6 + i * 4.4;
    const sawRoof = createPitchedRoofMesh(3.8, poolD - 3.2, 2.35, ARCH_MATS.charcoalMetal, false);
    sawRoof.position.set(sx, poolWallH + 1.44, poolZ);
    const skyGlaze = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.95, poolD - 3.8),
      ARCH_MATS.skylightGlass
    );
    skyGlaze.position.set(sx + 1.02, poolWallH + 2.25, poolZ);
    skyGlaze.rotation.z = -0.44;
    skyGlaze.castShadow = false;
    const poolBounce = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.22, poolD - 4.4),
      ncrbPoolGlowMat
    );
    poolBounce.position.set(sx + 0.4, poolWallH + 1.52, poolZ);
    poolBounce.castShadow = false;
    g.add(sawRoof, skyGlaze, poolBounce);
  }

  // ============================================================================
  // C. ENTRY PLAZA PROPS: UM U-LOOP BIKE RACKS, CAMPUS BENCHES & HEDGES
  // ============================================================================
  for (const bankX of [-6.8, 9.2]) {
    for (let i = 0; i < 5; i++) {
      const rx = bankX + (i - 2) * 0.82;
      const rz = -9.6;
      steelBoxes.push(
        { x: rx, y: 0.46, z: rz - 0.34, w: 0.07, h: 0.78, d: 0.07 },
        { x: rx, y: 0.46, z: rz + 0.34, w: 0.07, h: 0.78, d: 0.07 },
        { x: rx, y: 0.84, z: rz,        w: 0.07, h: 0.07, d: 0.75 }
      );
    }
  }
  for (const [bx, bz] of [[-14.5, -10.2], [17.5, -10.2], [1.4, 2.5], [1.4, 12.5]]) {
    darkMetalBoxes.push(
      { x: bx, y: 0.4, z: bz, w: 2.1, h: 0.12, d: 0.56 },
      { x: bx - 0.8, y: 0.22, z: bz, w: 0.12, h: 0.34, d: 0.48 },
      { x: bx + 0.8, y: 0.22, z: bz, w: 0.12, h: 0.34, d: 0.48 }
    );
  }
  hedgeBoxes.push(
    { x: gymX,  y: 0.45, z: -11.3, w: 18.4, h: 0.82, d: 0.95 },
    { x: poolX, y: 0.45, z: -12.1, w: 17.2, h: 0.82, d: 0.95 }
  );

  // ============================================================================
  // D. OUTDOOR RECREATION GROUNDS: BASKETBALL + TENNIS COURTS & TURF STRETCH
  // ============================================================================
  // 1. West Outdoor Courts Pad (x = -15.2, z = 7.5, w = 29.0, d = 25.4)
  const ctX = -15.2;
  const ctZ = 7.5;
  const ctW = 29.0;
  const ctD = 25.4;

  const courtsMat = new THREE.MeshStandardMaterial({
    map: getNcrbOutdoorCourtsTexture(),
    roughness: 0.85,
    metalness: 0.02,
  });
  const courtsPlane = new THREE.Mesh(new THREE.PlaneGeometry(ctW, ctD), courtsMat);
  courtsPlane.rotation.x = -Math.PI / 2;
  courtsPlane.position.set(ctX, 0.088, ctZ);
  courtsPlane.receiveShadow = true;
  g.add(courtsPlane);

  // Twin 3D Gooseneck Outdoor Basketball Hoops on the West Half Court (local x = ctX - 7.35 = -22.55)
  const bballX = ctX - 7.35;
  for (const dir of [-1, 1]) {
    const postZ = ctZ + dir * (ctD * 0.5 - 1.15);
    const boardZ = ctZ + dir * (ctD * 0.5 - 2.35);
    const rimZ = ctZ + dir * (ctD * 0.5 - 2.82);

    // Gooseneck pole + horizontal extension arm
    darkMetalBoxes.push(
      { x: bballX, y: 1.85, z: postZ, w: 0.16, h: 3.6, d: 0.16 },
      { x: bballX, y: 3.42, z: (postZ + boardZ) * 0.5, w: 0.14, h: 0.14, d: 1.3 }
    );
    // Tempered glass backboard + white perimeter frame
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.12, 0.07), ARCH_MATS.balconyGlass);
    board.position.set(bballX, 3.25, boardZ);
    board.castShadow = false;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 8, 16), hoopOrangeMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(bballX, 3.05, rimZ);
    rim.castShadow = false;
    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.16, 0.36, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    net.position.set(bballX, 2.86, rimZ);
    net.castShadow = false;
    g.add(board, rim, net);
    whiteStripeBoxes.push({ x: bballX, y: 3.16, z: boardZ - dir * 0.045, w: 0.58, h: 0.44, d: 0.02 });
  }

  // 3D Regulation Tennis Net on the East Half Court (local x = ctX + 7.35 = -7.85)
  const tenX = ctX + 7.35;
  const tenNet = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 0.94),
    new THREE.MeshBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.58, side: THREE.DoubleSide })
  );
  tenNet.position.set(tenX, 0.56, ctZ);
  tenNet.castShadow = false;
  g.add(tenNet);
  whiteStripeBoxes.push({ x: tenX, y: 1.04, z: ctZ, w: 11.65, h: 0.07, d: 0.06 });
  darkMetalBoxes.push(
    { x: tenX - 5.85, y: 0.58, z: ctZ, w: 0.1, h: 1.12, d: 0.1 },
    { x: tenX + 5.85, y: 0.58, z: ctZ, w: 0.1, h: 1.12, d: 0.1 }
  );

  // Chain-Link Perimeter Fencing around the Outdoor Courts (with Open North & East Walk-In Gates!)
  const fenceH = 2.75;
  const fMinX = ctX - ctW * 0.5;
  const fMaxX = ctX + ctW * 0.5;
  const fMinZ = ctZ - ctD * 0.5;
  const fMaxZ = ctZ + ctD * 0.5;
  const courtFenceMat = new THREE.MeshBasicMaterial({
    map: getHuronChainLinkTexture(),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const fenceSegs = [
    { x: fMinX, z: ctZ, len: ctD, rotY: Math.PI / 2 },              // West fence
    { x: ctX,   z: fMaxZ, len: ctW, rotY: 0 },                      // South fence
    { x: fMinX + 6.0, z: fMinZ, len: 12.0, rotY: 0 },               // North fence left of 5m gate
    { x: fMaxX - 6.0, z: fMinZ, len: 12.0, rotY: 0 },               // North fence right of 5m gate
    { x: fMaxX, z: fMinZ + 5.1, len: 10.2, rotY: Math.PI / 2 },     // East fence north of 5.2m gate
    { x: fMaxX, z: fMaxZ - 5.1, len: 10.2, rotY: Math.PI / 2 },     // East fence south of 5.2m gate
  ];
  for (const seg of fenceSegs) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(seg.len, fenceH), courtFenceMat);
    p.position.set(seg.x, fenceH * 0.5 + 0.09, seg.z);
    p.rotation.y = seg.rotY;
    p.castShadow = false;
    g.add(p);

    const isZ = Math.abs(seg.rotY) > 0.5;
    steelBoxes.push(
      { x: seg.x, y: fenceH + 0.07, z: seg.z, w: isZ ? 0.07 : seg.len, h: 0.07, d: isZ ? seg.len : 0.07 },
      { x: seg.x, y: 0.15,          z: seg.z, w: isZ ? 0.06 : seg.len, h: 0.06, d: isZ ? seg.len : 0.06 }
    );
    const nPosts = Math.max(1, Math.round(seg.len / 4.8));
    for (let k = 0; k <= nPosts; k++) {
      const off = -seg.len * 0.5 + (k / nPosts) * seg.len;
      steelBoxes.push({
        x: seg.x + (isZ ? 0 : off),
        y: fenceH * 0.5 + 0.09,
        z: seg.z + (isZ ? off : 0),
        w: 0.09,
        h: fenceH + 0.08,
        d: 0.09,
      });
    }
  }

  // 2. East Recreational Intramural Turf / Grass Stretch (x = 16.8, z = 7.5, w = 25.4, d = 25.4)
  const tfX = 16.8;
  const tfZ = 7.5;
  const tfW = 25.4;
  const tfD = 25.4;
  const turfPad = new THREE.Mesh(new THREE.PlaneGeometry(tfW, tfD), turfFieldMat);
  turfPad.rotation.x = -Math.PI / 2;
  turfPad.position.set(tfX, 0.072, tfZ);
  turfPad.receiveShadow = true;
  g.add(turfPad);

  // Crisp White Intramural Field Boundary Lines + Center Circle Lines + Twin Mini Practice Goals
  whiteStripeBoxes.push(
    { x: tfX, y: 0.086, z: tfZ - tfD * 0.45, w: tfW * 0.88, h: 0.016, d: 0.14 },
    { x: tfX, y: 0.086, z: tfZ + tfD * 0.45, w: tfW * 0.88, h: 0.016, d: 0.14 },
    { x: tfX - tfW * 0.44, y: 0.086, z: tfZ, w: 0.14, h: 0.016, d: tfD * 0.9 },
    { x: tfX + tfW * 0.44, y: 0.086, z: tfZ, w: 0.14, h: 0.016, d: tfD * 0.9 },
    { x: tfX, y: 0.086, z: tfZ, w: tfW * 0.88, h: 0.016, d: 0.12 }
  );
  for (const gzDir of [-1, 1]) {
    const gz = tfZ + gzDir * (tfD * 0.45);
    whiteStripeBoxes.push(
      { x: tfX - 1.8, y: 0.72, z: gz, w: 0.09, h: 1.35, d: 0.09 },
      { x: tfX + 1.8, y: 0.72, z: gz, w: 0.09, h: 1.35, d: 0.09 },
      { x: tfX,       y: 1.38, z: gz, w: 3.68, h: 0.09, d: 0.09 },
      { x: tfX - 1.8, y: 0.12, z: gz + gzDir * 0.45, w: 0.08, h: 0.08, d: 0.9 },
      { x: tfX + 1.8, y: 0.12, z: gz + gzDir * 0.45, w: 0.08, h: 0.08, d: 0.9 },
      { x: tfX,       y: 0.12, z: gz + gzDir * 0.9,  w: 3.68, h: 0.08, d: 0.08 }
    );
  }

  // ============================================================================
  // E. SOUTH NCRB STUDENT PARKING LOT & DRIVEWAY APRONS (z = 35.0, world z = -615.0)
  // ============================================================================
  const lotZ = 35.0;
  const lotW = 58.0;
  const lotD = 22.0;

  const lotMain = new THREE.Mesh(new THREE.PlaneGeometry(lotW, lotD), lotAsphaltMat);
  lotMain.rotation.x = -Math.PI / 2;
  lotMain.position.set(0, 0.064, lotZ);
  lotMain.receiveShadow = true;
  g.add(lotMain);

  // Twin Driveway Aprons connecting cleanly south to Duffield / Cram Dr (Z = -585, north sidewalk -598.4)
  for (const ax of [-20.5, 20.5]) {
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 5.6), lotAsphaltMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(ax, 0.064, 48.8); // z = 46.0..51.6 -> world z = -604.0..-598.4 (meets sidewalk flush!)
    apron.receiveShadow = true;
    g.add(apron);
    whiteStripeBoxes.push({ x: ax, y: 0.086, z: 46.8, w: 6.8, h: 0.018, d: 0.34 });
  }

  // Batched Parking Stall Stripes & Wheel Stops (aligned to PARKING_LOT_DEFS rows at world z = -621.0 & -609.0 -> local z = 29.0 & 41.0!)
  for (const rowLocalZ of [29.0, 41.0]) {
    const stopZ = rowLocalZ < lotZ ? rowLocalZ - 2.3 : rowLocalZ + 2.3;
    for (let sx = -24.2; sx <= 24.3; sx += 4.4) {
      if (sx > -3.6 && sx < 6.4) continue; // Keep central pedestrian crosswalk aisle clear!
      whiteStripeBoxes.push({ x: sx - 2.2, y: 0.086, z: rowLocalZ, w: 0.16, h: 0.018, d: 4.8 });
      limestoneBoxes.push({ x: sx, y: 0.12, z: stopZ, w: 2.0, h: 0.13, d: 0.24 });
    }
    whiteStripeBoxes.push(
      { x: -3.2, y: 0.086, z: rowLocalZ, w: 0.16, h: 0.018, d: 4.8 },
      { x: 26.4, y: 0.086, z: rowLocalZ, w: 0.16, h: 0.018, d: 4.8 }
    );
  }
  // Zebra Crosswalk through Student Parking Lot to Central Recreation Spine Walk (x = 1.4)
  for (let i = -2; i <= 2; i++) {
    whiteStripeBoxes.push({ x: 1.4 + i * 0.72, y: 0.087, z: lotZ, w: 0.34, h: 0.018, d: 4.6 });
  }
  yellowStripeBoxes.push({ x: 1.4, y: 0.087, z: 24.0, w: 8.6, h: 0.018, d: 0.22 });

  const adaTile = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), adaBlueMat);
  adaTile.rotation.x = -Math.PI / 2;
  adaTile.position.set(7.8, 0.085, 29.0);
  adaTile.castShadow = false;
  g.add(adaTile);

  // UM Brick & Limestone NCRB Monument Sign along South Frontage facing Bursley Hall (+Z)
  brickBoxes.push({ x: 0, y: 0.68, z: 48.0, w: 7.4, h: 1.0, d: 0.78 });
  limestoneBoxes.push({ x: 0, y: 1.26, z: 48.0, w: 7.8, h: 0.18, d: 0.92 });
  addSignRig(g, makeSign, 'NCRB • NORTH CAMPUS RECREATION', {
    x: 0,
    y: 1.98,
    z: 48.0,
    rotY: 0,
    w: 7.0,
    h: 1.15,
    bg: '#00274c',
    fg: '#ffcb05',
    subText: 'UM REC SPORTS • COURTS & STUDENT LOT',
  });
  hedgeBoxes.push({ x: 0, y: 0.42, z: 49.3, w: 26.0, h: 0.68, d: 0.95 });

  // ============================================================================
  // F. FLUSH ALL BATCHED PROPS & DETAILS (9 InstancedMeshes, castShadow=false on small props!)
  // ============================================================================
  const batches = [
    [concreteWalkBoxes, walkConcreteMat, false, true],
    [brickBoxes,        ncrbFieldBrick,  false, true],
    [limestoneBoxes,    ARCH_MATS.limestoneLight, false, true],
    [steelBoxes,        ARCH_MATS.steelMullion,   false, false],
    [darkMetalBoxes,    ARCH_MATS.darkIron,       false, false],
    [maizeBoxes,        umMaizeTrimMat,           false, false],
    [hedgeBoxes,        hedgeMat,                 false, true],
    [whiteStripeBoxes,  whiteStripeMat,           false, false],
    [yellowStripeBoxes, yellowStripeMat,          false, false],
  ];
  for (const [arr, mat, cast, receive] of batches) {
    const inst = createBatchedBoxInstances(arr, mat, { castShadow: cast, receiveShadow: receive });
    if (inst) g.add(inst);
  }

  // Mature Shade Trees along NCRB Perimeter Greenbelt (batched into global 5-mesh tree system!)
  if (addTree) {
    const CX = -157.5;
    const CZ = -650.0;
    const ncrbTrees = [
      [CX - 30.5, CZ - 44.5, 1.1],
      [CX + 30.5, CZ - 44.5, 1.1],
      [CX - 31.0, CZ - 14.0, 1.05],
      [CX + 31.0, CZ - 14.0, 1.05],
      [CX + 31.0, CZ + 20.5, 1.05],
      [CX - 31.0, CZ + 20.5, 1.05],
      [CX - 11.5, CZ + 48.2, 1.0],
      [CX + 11.5, CZ + 48.2, 1.0],
    ];
    for (const [tx, tz, sc] of ncrbTrees) {
      addTree(tx, tz, sc);
    }
  }

  // Dynamic Twilight/Night Interior Beacon & Aquatics Clerestory Glow
  if (animated) {
    animated.push({
      update(_t, _dt, nightFactor = 0.25) {
        ncrbLobbyGlowMat.emissiveIntensity = 0.34 + nightFactor * 1.95;
        ncrbPoolGlowMat.emissiveIntensity = 0.28 + nightFactor * 1.55;
      },
    });
  }

  // Keep umBlueTrimMat referenced cleanly if needed for future extensions
  void umBlueTrimMat;

  return g;
}
