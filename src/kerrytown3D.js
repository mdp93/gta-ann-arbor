import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
  createBatchedBoxInstances,
} from './architecture3D.js';
import { SIDEWALK_HEIGHT, WORLD_BOUNDS, ROADS, NODES, ROAD_WIDTH } from './worldData.js';

const FIELDSTONE_GRANITE = getMasonryMaterial('#786e65', '#473f39', { style: 'limestone', repeatX: 3, repeatY: 2 });
const RED_SANDSTONE = getMasonryMaterial('#8d3b2d', '#5c2218', { style: 'limestone', repeatX: 2, repeatY: 2 });
const FIREHOUSE_BRICK = getMasonryMaterial('#862c22', '#521812', { style: 'brick', repeatX: 3, repeatY: 3 });
const TAVERN_OLD_BRICK = getMasonryMaterial('#633328', '#3c1d16', { style: 'brick', repeatX: 3, repeatY: 3 });
const CREAM_CLAPBOARD = getMasonryMaterial('#ece5d5', '#c8bfa9', { style: 'clapboard', repeatX: 2, repeatY: 2 });
const SAGE_CLAPBOARD = getMasonryMaterial('#4a6b53', '#2e4534', { style: 'clapboard', repeatX: 2, repeatY: 2 });
const OCHRE_BRICK = getMasonryMaterial('#c2873a', '#8c5e22', { style: 'brick', repeatX: 2, repeatY: 2 });
const ROSE_BRICK = getMasonryMaterial('#a84a42', '#732d27', { style: 'brick', repeatX: 2, repeatY: 2 });
const STUCCO_WHITE = getMasonryMaterial('#f1ede4', '#d8d1c3', { style: 'concrete', repeatX: 2, repeatY: 2 });
const COBBLESTONE_BRICK = getMasonryMaterial('#8b3e2f', '#592319', { style: 'brick', repeatX: 6, repeatY: 6 });

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.2, z = 0, rotY = 0, w = 13, h = 2.4, bg = '#00274c', fg = '#ffcb05', subText = '',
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

// 1. THE GANDY DANCER — 1886 Michigan Central Railroad Richardsonian Romanesque Glacier-Stone Depot (401 Depot St)!
export function buildGandyDancerDepot3D(makeSign) {
  const g = new THREE.Group();

  // Main Granite & Red-Sandstone Romanesque Passenger Hall
  const mainDepot = build3DArchitecturalWing({
    w: 22, d: 13.5, h: 10.2,
    wallMat: FIELDSTONE_GRANITE,
    trimMat: RED_SANDSTONE,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 5, baysZ: 3, stories: 1,
    groundHeight: 4.8,
    hasStorefront: true,
    archedTopWindows: true,
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.redTileRoof,
    roofHeight: 5.0,
    hasDormers: true,
  });
  mainDepot.position.x = -3.5;
  g.add(mainDepot);

  // Adjoining East Stone Baggage & Dining Wing
  const eastBaggage = build3DArchitecturalWing({
    w: 9.5, d: 11.5, h: 8.6,
    wallMat: FIELDSTONE_GRANITE,
    trimMat: RED_SANDSTONE,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 2, baysZ: 2, stories: 1,
    groundHeight: 4.2,
    hasStorefront: true,
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.redTileRoof,
    roofHeight: 3.8,
  });
  eastBaggage.position.set(11.8, 0, 0.4);
  g.add(eastBaggage);

  // Signature 3-Story Romanesque Stone Clock & Chimney Turret Tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(5.6, 16.5, 5.6), FIELDSTONE_GRANITE);
  tower.position.set(-1.5, 8.25, 4.6);
  tower.castShadow = true;
  g.add(tower);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.55, 6.0), RED_SANDSTONE);
  belt.position.set(-1.5, 13.2, 4.6);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.3, 4.6, 4), ARCH_MATS.redTileRoof);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(-1.5, 18.8, 4.6);
  g.add(belt, spire);

  // Brass Station Clock on Depot St South Facade (+Z)
  const clockDial = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.22, 16), ARCH_MATS.limestoneLight);
  clockDial.rotation.x = Math.PI / 2;
  clockDial.position.set(-1.5, 14.6, 7.45);
  const clockRim = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.11, 8, 18), ARCH_MATS.brassGold);
  clockRim.position.set(-1.5, 14.6, 7.56);
  g.add(clockDial, clockRim);

  // Heavy Romanesque Arched Stone Porte-Cochere Entrance + Trackside Passenger Canopy
  for (const sideZ of [-1, 1]) {
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(26, 0.35, 2.8), ARCH_MATS.slateRoof);
    canopy.position.set(-1.0, 4.4, sideZ * 8.1);
    canopy.castShadow = true;
    g.add(canopy);
    for (let px = -12; px <= 10; px += 5.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.3, 8), ARCH_MATS.darkIron);
      post.position.set(px, 2.15, sideZ * 9.1);
      g.add(post);
    }
  }

  // Sculpted Romanesque Red-Sandstone Arch Portal facing Depot St (+Z)
  const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.42, 10, 18, Math.PI), RED_SANDSTONE);
  archRing.position.set(-7.0, 3.8, 7.0);
  g.add(archRing);

  addSignRig(g, makeSign, 'THE GANDY DANCER • 1886 DEPOT', {
    x: -2.0, y: 5.5, z: 7.5, rotY: 0, w: 16.5, h: 2.3, bg: '#291d18', fg: '#fcd34d',
    subText: 'MICHIGAN CENTRAL RAILROAD • SEAFOOD & CHOPHOUSE',
  });

  return g;
}

// Trackside Michigan Central Railroad Embankment, Steel Rails, Crossbucks & Vintage "Wolverine" Passenger Train!
export function buildDepotRailroadScene3D(worldGroup, makeSign) {
  const railGroup = new THREE.Group();
  const RAIL_Z = -259.5;
  const TRACK_MIN_X = WORLD_BOUNDS.minX;
  const TRACK_MAX_X = WORLD_BOUNDS.maxX;
  const CROSSING_HALF_W = ROAD_WIDTH / 2 + 0.4;

  // Dynamically discover all north-south roads in ROADS that intersect the railroad corridor at RAIL_Z
  const crossings = [];
  for (const r of ROADS) {
    const na = NODES[r.a];
    const nb = NODES[r.b];
    if (!na || !nb) continue;
    if (Math.abs(na.x - nb.x) < 1.0) {
      const minZ = Math.min(na.z, nb.z);
      const maxZ = Math.max(na.z, nb.z);
      if (minZ < RAIL_Z && maxZ > RAIL_Z) {
        crossings.push({ x: (na.x + nb.x) * 0.5, isBridge: !!r.isBridge, name: r.name });
      }
    }
  }
  crossings.sort((a, b) => a.x - b.x);

  // Split full-width track into contiguous non-crossing segments from WORLD_BOUNDS.minX to WORLD_BOUNDS.maxX
  const segments = [];
  let cursorX = TRACK_MIN_X;
  for (const c of crossings) {
    const segEnd = c.x - CROSSING_HALF_W;
    if (segEnd > cursorX + 0.5) {
      segments.push([cursorX, segEnd]);
    }
    cursorX = Math.max(cursorX, c.x + CROSSING_HALF_W);
  }
  if (TRACK_MAX_X > cursorX + 0.5) {
    segments.push([cursorX, TRACK_MAX_X]);
  }

  // Continuous crushed granite ballast bed & twin steel rails across all non-crossing segments
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.95 });
  const tieXs = [];
  for (const [segMinX, segMaxX] of segments) {
    const segLen = segMaxX - segMinX;
    const segMidX = (segMinX + segMaxX) * 0.5;

    const ballast = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.30, 5.2), ballastMat);
    ballast.position.set(segMidX, 0.15, RAIL_Z);
    ballast.receiveShadow = true;
    railGroup.add(ballast);

    for (const rz of [RAIL_Z - 0.95, RAIL_Z + 0.95]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.18, 0.14), ARCH_MATS.steelMullion);
      rail.position.set(segMidX, 0.48, rz);
      railGroup.add(rail);
    }

    for (let tx = segMinX + 0.6; tx <= segMaxX - 0.6; tx += 1.8) {
      tieXs.push(tx);
    }
  }

  // Single instanced mesh for all wooden crossties across the entire map width (1 draw call!)
  if (tieXs.length > 0) {
    const tieBoxes = tieXs.map((tx) => ({
      x: tx, y: 0.35, z: RAIL_Z, w: 0.38, h: 0.14, d: 3.4,
    }));
    const tiesInstanced = createBatchedBoxInstances(tieBoxes, ARCH_MATS.mahoganyWood);
    if (tiesInstanced) railGroup.add(tiesInstanced);
  }

  // Helper for reusable Railroad Crossing Crossbuck Signpost (visual only, no blocking collider)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  function makeCrossbuck(x, y, z, rotY = 0) {
    const xing = new THREE.Group();
    xing.position.set(x, y, z);
    xing.rotation.y = rotY;
    const xPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.8, 8), ARCH_MATS.steelMullion);
    xPole.position.y = 1.9;
    xing.add(xPole);
    for (const ang of [0.62, -0.62]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.08), ARCH_MATS.precastWhite);
      blade.position.set(0, 3.45, 0.08);
      blade.rotation.z = ang;
      xing.add(blade);
    }
    for (const lx of [-0.42, 0.42]) {
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lampMat);
      beacon.position.set(lx, 2.65, 0.14);
      xing.add(beacon);
    }
    return xing;
  }

  // Flush, drivable grade-crossing panels, embedded rails, pavement stop bars & crossbuck signs at every road intersection
  const crossingDeckMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const markingMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const c of crossings) {
    const deckY = c.isBridge ? 0.175 : 0.125;
    const deckW = CROSSING_HALF_W * 2;

    const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.03, 4.4), crossingDeckMat);
    deck.position.set(c.x, deckY, RAIL_Z);
    deck.receiveShadow = true;
    railGroup.add(deck);

    for (const rz of [RAIL_Z - 0.95, RAIL_Z + 0.95]) {
      const flushRail = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.04, 0.14), ARCH_MATS.steelMullion);
      flushRail.position.set(c.x, deckY + 0.015, rz);
      railGroup.add(flushRail);
    }

    // White pavement stop bars flanking the crossing on north & south approaches
    for (const dz of [-4.6, 4.6]) {
      const stopBar = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH - 1.2, 0.55), markingMat);
      stopBar.rotation.x = -Math.PI / 2;
      stopBar.position.set(c.x, deckY + 0.008, RAIL_Z + dz);
      railGroup.add(stopBar);
    }

    // Twin crossbuck signposts positioned safely off the roadway shoulders (no traffic obstruction)
    const signOffX = ROAD_WIDTH * 0.5 + 1.8;
    railGroup.add(makeCrossbuck(c.x + signOffX, deckY, RAIL_Z + 4.2, 0));
    railGroup.add(makeCrossbuck(c.x - signOffX, deckY, RAIL_Z - 4.2, Math.PI));
  }

  // Classic Stainless-Steel & UM-Blue "WOLVERINE LINE" Passenger Coach stopped at Gandy Dancer Platform!
  const coach = new THREE.Group();
  coach.position.set(-22, 0.56, -259.5);

  const stainlessMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.85 });
  const trainBlueMat = new THREE.MeshStandardMaterial({ color: 0x003f9e, roughness: 0.35, metalness: 0.45 });
  const stripeMaizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.35 });

  // Wheel bogies
  for (const bx of [-8.8, 8.8]) {
    const bogie = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 2.3), ARCH_MATS.darkIron);
    bogie.position.set(bx, 0.42, 0);
    coach.add(bogie);
    for (const wx of [-1.0, 1.0]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 2.45, 14), ARCH_MATS.steelMullion);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(bx + wx, 0.46, 0);
      coach.add(wheel);
    }
  }

  // Fluted stainless coach body + UM Blue window band + glowing passenger windows
  const body = new THREE.Mesh(new THREE.BoxGeometry(24.5, 3.1, 3.15), stainlessMat);
  body.position.y = 2.35;
  body.castShadow = true;
  const blueBand = new THREE.Mesh(new THREE.BoxGeometry(24.6, 1.05, 3.22), trainBlueMat);
  blueBand.position.y = 2.55;
  const maizeStripe = new THREE.Mesh(new THREE.BoxGeometry(24.62, 0.22, 3.24), stripeMaizeMat);
  maizeStripe.position.y = 1.92;
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.58, 24.5, 14, 1, false, 0, Math.PI), stainlessMat);
  roof.rotation.z = Math.PI / 2;
  roof.position.y = 3.85;
  coach.add(body, blueBand, maizeStripe, roof);

  for (let wx = -9.5; wx <= 9.5; wx += 2.7) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 3.28), ARCH_MATS.warmWindowGlass);
    win.position.set(wx, 2.58, 0);
    coach.add(win);
  }

  addSignRig(coach, makeSign, 'WOLVERINE  •  ANN ARBOR — DETROIT — CHICAGO', {
    x: 0, y: 3.45, z: 1.52, rotY: 0, w: 14, h: 0.72, bg: '#00274c', fg: '#ffcb05',
  });
  railGroup.add(coach);

  // Railroad Crossing Crossbuck Signpost near Depot St sidewalk
  railGroup.add(makeCrossbuck(-43.5, SIDEWALK_HEIGHT, -234.8, 0));

  worldGroup.add(railGroup);
}

// 2. ARGO CANOE LIVERY & HURON RIVER CASCADES PAVILION (West of Broadway Bridge on Riverbank)!
export function buildArgoCanoeLivery3D(makeSign) {
  const g = new THREE.Group();

  // Cedar-timber & river-stone boathouse pavilion
  const lodge = build3DArchitecturalWing({
    w: 16, d: 10, h: 6.8,
    wallMat: ARCH_MATS.mahoganyWood,
    trimMat: FIELDSTONE_GRANITE,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 2, stories: 1,
    groundHeight: 3.4,
    hasStorefront: true,
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 2.8,
  });
  lodge.position.x = -2.5;
  g.add(lodge);

  // Wooden riverside launch boardwalk extending toward the Huron River (-Z)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.28, 7.5), ARCH_MATS.mahoganyWood);
  deck.position.set(0, 0.16, -8.5);
  deck.receiveShadow = true;
  g.add(deck);

  // 3D Wooden Kayak & Canoe Storage Racks stocked with colorful Huron River kayaks!
  const kayakColors = [0xffcb05, 0xef4444, 0x06b6d4, 0x22c55e, 0x3b82f6, 0xf97316];
  for (let r = 0; r < 2; r++) {
    const rx = 8.2 + r * 3.4;
    for (const pz of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.24), ARCH_MATS.mahoganyWood);
      post.position.set(rx, 1.6, pz);
      g.add(post);
    }
    for (let tier = 0; tier < 3; tier++) {
      const ky = 0.85 + tier * 0.95;
      const kMat = new THREE.MeshStandardMaterial({
        color: kayakColors[(r * 3 + tier) % kayakColors.length],
        roughness: 0.32,
        metalness: 0.15,
      });
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 4.8, 10), kMat);
      hull.rotation.x = Math.PI / 2;
      hull.scale.set(1.15, 0.68, 1);
      hull.position.set(rx, ky, 0);
      hull.castShadow = true;
      const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 1.25), ARCH_MATS.darkIron);
      cockpit.position.set(rx, ky + 0.16, 0);
      g.add(hull, cockpit);
    }
  }

  addSignRig(g, makeSign, 'ARGO CANOE LIVERY • CASCADES', {
    x: -2.5, y: 4.8, z: 5.4, rotY: 0, w: 14.5, h: 2.0, bg: '#064e3b', fg: '#fde047',
    subText: 'HURON RIVER KAYAKS • TUBING • PADDLEBOARDS',
  });

  return g;
}

// 3. ANN ARBOR HANDS-ON MUSEUM — Historic 1882 Victorian Red-Brick Firehouse No. 1 + Bell/Hose Tower!
export function buildHandsOnMuseumFirehouse3D(makeSign) {
  const g = new THREE.Group();

  // Historic 1882 West Firehouse Block
  const firehouse = build3DArchitecturalWing({
    w: 16, d: 17, h: 14.2,
    wallMat: FIREHOUSE_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 3, stories: 2,
    groundHeight: 5.2,
    archedTopWindows: true,
    roofType: 'hip',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 3.4,
  });
  firehouse.position.x = -5.5;
  g.add(firehouse);

  // Twin Oversized Arched Crimson Fire-Engine Doors facing E Huron St (+Z)!
  const fireDoorMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42 });
  for (const dx of [-9.2, -2.8]) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.4, 0.55), fireDoorMat);
    door.position.set(dx, 2.3, 8.55);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.32, 8, 16, Math.PI), ARCH_MATS.limestoneLight);
    arch.position.set(dx, 4.4, 8.65);
    const windowStrip = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 0.62), ARCH_MATS.warmWindowGlass);
    windowStrip.position.set(dx, 3.2, 8.56);
    g.add(door, arch, windowStrip);
  }

  // Iconic 5-Story Square Victorian Italianate Hose-Drying & Bell Tower!
  const tower = build3DArchitecturalWing({
    w: 5.8, d: 5.8, h: 22.8,
    wallMat: FIREHOUSE_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 1, baysZ: 1, stories: 4,
    groundHeight: 5.5,
    archedTopWindows: true,
    roofType: 'flat_cornice',
  });
  tower.position.set(0.8, 0, 6.2);
  g.add(tower);

  const mansardCap = new THREE.Mesh(new THREE.ConeGeometry(4.5, 4.2, 4), ARCH_MATS.slateRoof);
  mansardCap.rotation.y = Math.PI / 4;
  mansardCap.position.set(0.8, 25.4, 6.2);
  const spirePole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.5, 6), ARCH_MATS.brassGold);
  spirePole.position.set(0.8, 28.5, 6.2);
  g.add(mansardCap, spirePole);

  // Modern Glass-and-Brick East Science Atrium Wing
  const scienceWing = build3DArchitecturalWing({
    w: 11.5, d: 15.5, h: 13.0,
    wallMat: FIREHOUSE_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 3, baysZ: 3, stories: 2,
    groundHeight: 4.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  scienceWing.position.set(8.0, 0, -0.4);
  g.add(scienceWing);

  // Colorful Museum Science Banners on Facade
  const bannerColors = [0x0284c7, 0xf59e0b, 0x10b981];
  for (let i = 0; i < 3; i++) {
    const bMat = new THREE.MeshStandardMaterial({ color: bannerColors[i], roughness: 0.5 });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(1.15, 4.8, 0.14), bMat);
    banner.position.set(4.6 + i * 3.2, 8.8, 7.55);
    g.add(banner);
  }

  addSignRig(g, makeSign, 'ANN ARBOR HANDS-ON MUSEUM', {
    x: -2.0, y: 6.2, z: 9.2, rotY: 0, w: 17.5, h: 2.2, bg: '#1e3a8a', fg: '#fde047',
    subText: 'HISTORIC 1882 FIREHOUSE NO. 1 • INTERACTIVE SCIENCE',
  });

  return g;
}

// 4. DETROIT STREET FILLING STATION — Iconic 1925 Art-Deco / Mission Corner Gas Station Turned Cafe!
export function buildDetroitFillingStation3D(makeSign) {
  const g = new THREE.Group();

  const stationHouse = build3DArchitecturalWing({
    w: 9.2, d: 15.5, h: 6.6,
    wallMat: STUCCO_WHITE,
    trimMat: ARCH_MATS.copperPatina,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 2, baysZ: 3, stories: 1,
    groundHeight: 3.8,
    hasStorefront: true,
    awningColor: 0x0f766e,
    awningFaces: ['east', 'south'],
    roofType: 'hip',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 2.6,
  });
  stationHouse.position.x = -2.2;
  g.add(stationHouse);

  // Projecting East Service-Bay Canopy over Retro Pump Island & Cafe Patio (+X facing N Division/Detroit St)
  const canopyRoof = createPitchedRoofMesh(6.2, 10.5, 1.6, ARCH_MATS.copperPatina, false);
  canopyRoof.position.set(4.5, 4.4, 0);
  g.add(canopyRoof);

  for (const pz of [-4.2, 4.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.4, 0.75), STUCCO_WHITE);
    col.position.set(6.6, 2.2, pz);
    g.add(col);
  }

  // Two Vintage 1920s Visible-Cylinder Decorative Gas Pumps on Concrete Island!
  const island = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 6.4), ARCH_MATS.limestoneLight);
  island.position.set(6.6, 0.12, 0);
  g.add(island);

  const pumpGreenMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.3 });
  for (const pz of [-1.8, 1.8]) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.75, 10), pumpGreenMat);
    body.position.set(6.6, 1.1, pz);
    const glassCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.65, 10), ARCH_MATS.skylightGlass);
    glassCyl.position.set(6.6, 2.25, pz);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), ARCH_MATS.warmWindowGlass);
    globe.position.set(6.6, 2.75, pz);
    g.add(body, glassCyl, globe);
  }

  // Colorful Outdoor Patio Umbrellas & Cafe Tables
  const umbColors = [0xf97316, 0x14b8a6, 0xeab308];
  for (let i = 0; i < 3; i++) {
    const uz = -6.5 + i * 6.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), ARCH_MATS.darkIron);
    pole.position.set(3.6, 1.2, uz);
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.65, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: umbColors[i], roughness: 0.65 })
    );
    umb.position.set(3.6, 2.45, uz);
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 10), ARCH_MATS.mahoganyWood);
    tbl.position.set(3.6, 0.88, uz);
    g.add(pole, umb, tbl);
  }

  addSignRig(g, makeSign, 'DETROIT ST FILLING STATION', {
    x: 7.7, y: 4.5, z: 0, rotY: Math.PI / 2, w: 9.8, h: 1.55, bg: '#0f766e', fg: '#fef08a',
  });

  return g;
}

// 5. KERRYTOWN CONCERT HOUSE (1845 Greek-Revival Victorian Clapboard House)
export function buildKerrytownConcertHouse3D(makeSign) {
  const g = new THREE.Group();

  const house = build3DArchitecturalWing({
    w: 13.5, d: 15.5, h: 9.8,
    wallMat: CREAM_CLAPBOARD,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.warmWindowGlass,
    mullionMat: SAGE_CLAPBOARD,
    baysX: 3, baysZ: 3, stories: 2,
    groundHeight: 3.6,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 3.8,
  });
  g.add(house);

  // Classic 4-Column White Victorian Front Porch facing West (-X toward N Division)
  const porchFloor = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.45, 11.5), ARCH_MATS.limestoneLight);
  porchFloor.position.set(-7.9, 0.22, 0);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.28, 11.8), ARCH_MATS.slateRoof);
  porchRoof.position.set(-7.9, 3.85, 0);
  g.add(porchFloor, porchRoof);

  for (const pz of [-4.8, -1.6, 1.6, 4.8]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.4, 10), ARCH_MATS.precastWhite);
    col.position.set(-9.0, 2.1, pz);
    g.add(col);
  }

  addSignRig(g, makeSign, 'KERRYTOWN CONCERT HOUSE • 1845', {
    x: -9.2, y: 4.4, z: 0, rotY: -Math.PI / 2, w: 10.5, h: 1.4, bg: '#14532d', fg: '#fef3c7',
  });

  return g;
}

// 6. BRAUN COURT HISTORIC COURTYARD ROW (3 Eclectic Kerrytown Rowhouses + String-Lit Dining Courtyard!)
export function buildBraunCourtRow3D(makeSign) {
  const g = new THREE.Group();

  const specs = [
    { ox: -9.8, mat: OCHRE_BRICK,     h: 9.6,  sign: 'MISS KIM KOREAN', bg: '#7c2d12', fg: '#fef08a' },
    { ox: 0,    mat: SAGE_CLAPBOARD,  h: 10.6, sign: 'BRAUN COURT BISTRO', bg: '#14532d', fg: '#ffffff' },
    { ox: 9.8,  mat: ROSE_BRICK,      h: 9.2,  sign: 'EVERYDAY WINES', bg: '#4c1d95', fg: '#fde68a' },
  ];

  for (const sp of specs) {
    const house = build3DArchitecturalWing({
      w: 9.0, d: 13.5, h: sp.h,
      wallMat: sp.mat,
      trimMat: ARCH_MATS.precastWhite,
      glassMat: ARCH_MATS.warmWindowGlass,
      baysX: 2, baysZ: 3, stories: 2,
      groundHeight: 3.8,
      hasStorefront: true,
      roofType: 'gable_ns',
      roofMat: ARCH_MATS.slateRoof,
      roofHeight: 2.9,
    });
    house.position.set(sp.ox, 0, -1.0);
    g.add(house);

    // Front porch stoop & sign facing South (+Z) & North Courtyard (-Z)
    addSignRig(g, makeSign, sp.sign, {
      x: sp.ox, y: 4.3, z: 6.1, rotY: 0, w: 8.0, h: 1.35, bg: sp.bg, fg: sp.fg,
    });
  }

  // Overhead Warm Festoon String-Light Poles & Courtyard Tables on North Courtyard Apron
  for (const lx of [-12, 0, 12]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.8, 6), ARCH_MATS.darkIron);
    post.position.set(lx, 1.9, -9.2);
    g.add(post);
  }
  for (let bx = -11; bx <= 11; bx += 2.75) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), ARCH_MATS.warmWindowGlass);
    bulb.position.set(bx, 3.55 - Math.sin(((bx + 12) / 24) * Math.PI) * 0.25, -9.2);
    g.add(bulb);
  }

  return g;
}

// 7. CASEY'S TAVERN & KERRYTOWN FOUNDRY LOFTS + COMMUNITY HIGH SCHOOL
export function buildCaseysTavernLofts3D(makeSign) {
  const g = new THREE.Group();

  const lofts = build3DArchitecturalWing({
    w: 14.5, d: 27, h: 12.6,
    wallMat: TAVERN_OLD_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 6, stories: 2,
    groundHeight: 4.4,
    hasStorefront: true,
    awningColor: 0x14532d,
    awningFaces: ['west', 'north'],
    archedTopWindows: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(lofts);

  addSignRig(g, makeSign, "CASEY'S TAVERN • KERRYTOWN LOFTS", {
    x: -7.6, y: 5.0, z: 0, rotY: -Math.PI / 2, w: 16, h: 2.0, bg: '#064e3b', fg: '#fde047',
  });

  return g;
}

// 8. ANN ARBOR FARMERS MARKET VENDOR STALLS, RED-BRICK COBBLESTONE COURTYARDS & ZINGERMAN'S TENT!
export function buildKerrytownMarketCourtyardDetails(worldGroup, makeSign, props = null, registerCircleCollider = null) {
  const group = new THREE.Group();

  // (A) Historic Red-Brick Cobblestone Paving in Farmers Market Lane & Zingerman's Courtyard
  const brickCourtMat = COBBLESTONE_BRICK;
  const marketBrickPad = new THREE.Mesh(new THREE.BoxGeometry(22, 0.12, 34), brickCourtMat);
  marketBrickPad.position.set(-83.5, 0.06, -177);
  marketBrickPad.receiveShadow = true;
  group.add(marketBrickPad);

  const zingBrickPad = new THREE.Mesh(new THREE.BoxGeometry(36, 0.12, 28), brickCourtMat);
  zingBrickPad.position.set(-161, 0.06, -178);
  zingBrickPad.receiveShadow = true;
  group.add(zingBrickPad);

  // (B) "ANN ARBOR FARMERS MARKET • EST. 1919" Wrought-Iron & Brick Entrance Archway at North End (-83.5, -193.5)
  const archGroup = new THREE.Group();
  archGroup.position.set(-83.5, 0, -193.5);
  for (const px of [-5.2, 5.2]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.2, 1.15), FIREHOUSE_BRICK);
    pier.position.set(px, 2.6, 0);
    pier.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.32, 1.35), ARCH_MATS.limestoneLight);
    cap.position.set(px, 5.3, 0);
    archGroup.add(pier, cap);
    if (registerCircleCollider) {
      registerCircleCollider(-83.5 + px, -193.5, 0.62, 'Farmers Market Arch Pier', { height: 5.6, kind: 'pillar' });
    }
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.35, 0.35), ARCH_MATS.darkIron);
  crossBeam.position.y = 5.1;
  archGroup.add(crossBeam);

  addSignRig(archGroup, makeSign, 'ANN ARBOR FARMERS MARKET', {
    x: 0, y: 5.55, z: 0, rotY: Math.PI, w: 9.8, h: 1.45, bg: '#14532d', fg: '#fef08a',
    subText: 'KERRYTOWN • MICHIGAN PRODUCE & FLOWERS • EST. 1919',
  });
  group.add(archGroup);

  // (C) 6 Open-Air Farmers Market Vendor Stalls stocked with 3D Crates of Michigan Apples, Pumpkins, Flowers & Cider!
  const canopyGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
  const canopyCreamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  const crateWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const produceMats = [
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 }), // Honeycrisp Apples
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 }), // Michigan Pumpkins
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 }),  // Sunflowers & Sweet Corn
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }),  // Heirloom Greens
  ];

  const stallCoords = [
    [-89.0, -187.5, 0],
    [-89.0, -179.5, 1],
    [-89.0, -171.5, 2],
    [-78.5, -187.5, 3],
    [-78.5, -179.5, 0],
    [-78.5, -171.5, 1],
  ];

  for (const [sx, sz, pIdx] of stallCoords) {
    const stall = new THREE.Group();
    stall.position.set(sx, 0.12, sz);

    // Trestle table
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 4.4), crateWoodMat);
    tableTop.position.y = 0.92;
    tableTop.castShadow = true;
    stall.add(tableTop);

    for (const lx of [-1.05, 1.05]) {
      for (const lz of [-1.95, 1.95]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.55, 6), ARCH_MATS.darkIron);
        leg.position.set(lx, 1.28, lz);
        stall.add(leg);
      }
    }

    // Pop-up peaked market tent roof
    const tentMat = pIdx % 2 === 0 ? canopyGreenMat : canopyCreamMat;
    const tentRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 0.95, 4), tentMat);
    tentRoof.rotation.y = Math.PI / 4;
    tentRoof.scale.set(0.85, 1, 1.45);
    tentRoof.position.y = 2.95;
    tentRoof.castShadow = true;
    stall.add(tentRoof);

    // 3 Tilted Wooden Produce Crates filled with colorful 3D spherical fruits/pumpkins!
    for (let c = -1; c <= 1; c++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.34, 1.15), crateWoodMat);
      crate.position.set(0, 1.14, c * 1.35);
      crate.rotation.z = sx < -83 ? 0.14 : -0.14;
      stall.add(crate);

      const pMat = produceMats[(pIdx + c + 4) % produceMats.length];
      for (const [ox, oz] of [[-0.32, -0.24], [0.32, -0.24], [-0.32, 0.24], [0.32, 0.24], [0, 0]]) {
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.21, 7, 7), pMat);
        fruit.position.set(ox, 1.34, c * 1.35 + oz);
        stall.add(fruit);
      }
    }
    group.add(stall);
  }

  // (D) Zingerman's White Peaked Courtyard Dining Tent & Chalkboard Menu Easel (-152.5, -187.5)
  const zTent = new THREE.Group();
  zTent.position.set(-152.5, 0.12, -187.5);
  for (const lx of [-3.2, 3.2]) {
    for (const lz of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 6), ARCH_MATS.steelMullion);
      post.position.set(lx, 1.35, lz);
      zTent.add(post);
    }
  }
  const zCanopy = new THREE.Mesh(new THREE.ConeGeometry(4.8, 1.5, 4), ARCH_MATS.precastWhite);
  zCanopy.rotation.y = Math.PI / 4;
  zCanopy.scale.set(1.05, 1, 0.82);
  zCanopy.position.y = 3.45;
  zCanopy.castShadow = true;
  zTent.add(zCanopy);

  for (const tx of [-1.5, 1.5]) {
    const pTable = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 2.4), ARCH_MATS.mahoganyWood);
    pTable.position.set(tx, 0.82, 0);
    const benchL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 2.3), ARCH_MATS.mahoganyWood);
    benchL.position.set(tx - 1.15, 0.48, 0);
    const benchR = benchL.clone();
    benchR.position.x = tx + 1.15;
    zTent.add(pTable, benchL, benchR);
  }

  // Sidewalk A-Frame Chalkboard Specials Sign outside Zingerman's Deli
  const easel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.55), ARCH_MATS.darkIron);
  easel.position.set(-160.5, 0.8, -189.2);
  group.add(zTent, easel);
  if (props) {
    props.push({
      mesh: easel,
      x: -160.5, z: -189.2, baseY: 0.8,
      vx: 0, vy: 0, vz: 0,
      knocked: false, timer: 0,
      origX: -160.5, origZ: -189.2, origRotY: 0,
      kind: 'sign', sfx: 'wood', speedMult: 0.96, radius: 0.48, height: 1.5,
    });
  }

  // (E) Vintage Kerrytown Forest-Green Cast-Iron Acorn-Globe Streetlamps with "KERRYTOWN" Banners!
  const greenLampIron = new THREE.MeshStandardMaterial({ color: 0x113e28, roughness: 0.4, metalness: 0.65 });
  const bannerBurgundy = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.6 });

  const kerryLampCoords = [
    [-190, -209.2], [-164, -209.2], [-136, -209.2],
    [-82, -209.2],  [-54, -209.2],  [-26, -209.2],
    [-120.6, -192], [-120.6, -166], [-120.6, -142],
    [-99.4, -188],  [-99.4, -162],  [-99.4, -140],
  ];
  for (const [lx, lz] of kerryLampCoords) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, SIDEWALK_HEIGHT, lz);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.75, 8), greenLampIron);
    base.position.y = 0.375;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.1, 8), greenLampIron);
    shaft.position.y = 2.4;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 10), ARCH_MATS.warmWindowGlass);
    globe.scale.set(0.88, 1.25, 0.88);
    globe.position.y = 4.68;
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.35, 0.05), bannerBurgundy);
    flag.position.set(0.38, 3.45, 0);
    lamp.add(base, shaft, globe, flag);
    group.add(lamp);
    if (props) {
      props.push({
        mesh: lamp,
        x: lx, z: lz, baseY: SIDEWALK_HEIGHT,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: lx, origZ: lz, origRotY: 0,
        kind: 'lamp', sfx: 'clang', speedMult: 0.90, radius: 0.38, height: 4.8,
      });
    }
  }

  worldGroup.add(group);
}
