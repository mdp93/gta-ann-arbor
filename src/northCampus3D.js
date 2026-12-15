import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
} from './architecture3D.js';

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

// 1. HURON TOWERS APARTMENTS (2200 Fuller Ct — Iconic 1960 Mid-Century Modern Twin 14-Story Wrap-Around Balcony High-Rises!)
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

  addSignRig(g, makeSign, 'HURON TOWERS • 2200 FULLER CT', {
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
  pondGroup.position.set(16, 0, -352);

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

  return g;
}
