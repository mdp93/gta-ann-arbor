import * as THREE from 'three';
import {
  WORLD_BOUNDS,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  MAIZE_N_SPRAY,
  BIG_HOUSE,
  DIAG_CENTER,
  SIDEWALK_HEIGHT,
} from './worldData.js';
import { buildRealisticStreetsAndSigns } from './streetscape.js';
import {
  getMasonryMaterial,
  ARCH_MATS,
  build3DArchitecturalWing,
  buildDowntownMainStreetRowblock,
} from './architecture3D.js';
import {
  buildBurtonTower3D,
  buildAngellHall3D,
  buildMichiganUnion3D,
  buildLawQuadReadingRoom3D,
  buildLawyersClubTower3D,
  buildHatcherLibrary3D,
  buildHillAuditorium3D,
  buildNickelsArcade3D,
  buildMichiganTheater3D,
  buildTowerPlaza3D,
  buildZingermans3D,
  buildKerrytownMarket3D,
  buildLurieTower3D,
  buildBeysterEecs3D,
  buildDuderstadt3D,
  buildRossBusiness3D,
  buildMichiganMedicine3D,
  buildYostArena3D,
} from './landmarks3D.js';
import {
  buildGandyDancerDepot3D,
  buildDepotRailroadScene3D,
  buildArgoCanoeLivery3D,
  buildHandsOnMuseumFirehouse3D,
  buildDetroitFillingStation3D,
  buildKerrytownConcertHouse3D,
  buildBraunCourtRow3D,
  buildCaseysTavernLofts3D,
  buildKerrytownMarketCourtyardDetails,
} from './kerrytown3D.js';
import {
  buildStateTheatre3D,
  buildStateStreetRetailRow3D,
  buildLiteratiCorner3D,
  buildBivouacCorner3D,
  buildEncoreAndGraffitiAlley3D,
  buildKelseyMuseum3D,
  buildUmmaMuseum3D,
  buildStateStreetCorridorDetails,
} from './stateStreet3D.js';
import {
  buildNorthQuad3D,
  buildEnhancedRackham3D,
  buildIngallsMallFountain3D,
  buildPowerCenter3D,
  buildFrankelCvc3D,
  buildMedicalSkybridgeAndHeli3D,
  buildRogelCancerCenter3D,
  buildMottChildrensHospital3D,
  buildKahnPavilion3D,
  buildNicholsArboretumExpansion3D,
} from './medicalAndArb3D.js';
import {
  buildHuronTowers3D,
  buildEarlVMooreMusic3D,
  buildNorthCampusMusicPond3D,
  buildStampsAndTaubman3D,
  buildBursleyHall3D,
  buildFordRobotics3D,
  buildGgBrownMechE3D,
  buildNcrcComplex3D,
} from './northCampus3D.js';
import {
  buildAmtrakStation3D,
  buildAmtrakLocomotiveTrain3D,
  buildFirstNationalBuilding3D,
  buildShinolaAndArkRow3D,
  buildFleetwoodChromeDiner3D,
  buildBillsBeerGarden3D,
  buildAadlAndBlakeTransit3D,
  buildDowntownUrbanPaving3D,
} from './downtownAndAmtrak3D.js';

export function makeLabelTexture(text, {
  bg = '#00274c',
  fg = '#ffcb05',
  border = '#ffcb05',
  width = 512,
  height = 128,
  fontSize = 46,
  subText = '',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 7;
    ctx.strokeRect(4, 4, width - 8, height - 8);
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
  ctx.fillText(text, width / 2, subText ? height * 0.4 : height * 0.52);

  if (subText) {
    ctx.font = `700 ${Math.round(fontSize * 0.44)}px -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subText, width / 2, height * 0.77);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAnnArborWorld(scene) {
  const colliders = [];
  const mapBuildings = [];
  const props = [];
  const ramps = [];
  const animated = [];

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const collegiateBrickMat = getMasonryMaterial('#7d2f24', '#521c15', { style: 'brick', repeatX: 3, repeatY: 3 });
  const historicBrownBrickMat = getMasonryMaterial('#5c3a2d', '#3a2219', { style: 'brick', repeatX: 3, repeatY: 3 });
  const modernOrangeBrickMat = getMasonryMaterial('#a45136', '#6e321e', { style: 'brick', repeatX: 3, repeatY: 3 });
  const urbanPlazaMat = new THREE.MeshStandardMaterial({ color: 0xb5b8c0, roughness: 0.88 });
  const brickPlazaMat = new THREE.MeshStandardMaterial({ color: 0x823b2c, roughness: 0.88 });

  // Place a bespoke 3D Landmark Model with paved plaza apron, collider(s), and minimap footprint
  function placeLandmark3D(meshGroup, {
    x, z, w, d, h,
    label,
    minimapColor = '#64748b',
    plazaPad = 3.2,
    brickPlaza = false,
    collide = true,
  }) {
    meshGroup.position.set(x, 0, z);
    if (plazaPad > 0) {
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(w + plazaPad * 2, 0.14, d + plazaPad * 2),
        brickPlaza ? brickPlazaMat : urbanPlazaMat
      );
      apron.position.y = 0.07;
      apron.receiveShadow = true;
      meshGroup.add(apron);
    }
    worldGroup.add(meshGroup);

    if (collide) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        height: h + 4,
        label,
      });
    }
    mapBuildings.push({ x, z, w, d, color: minimapColor, label });
    return meshGroup;
  }

  // Place a true 3D Recessed-Glass & Masonry Architectural Building for secondary campus/city structures (zero 2D photo boxes!)
  function add3DBuilding({
    x, z, w, d, h,
    wallMat = collegiateBrickMat,
    glassMat = ARCH_MATS.darkGlass,
    label = '',
    signText = '',
    signBg = '#00274c',
    signFg = '#ffcb05',
    signFace = 'south',
    hasStorefront = false,
    awningColor = null,
    roofType = 'flat_cornice',
    hasDormers = false,
    minimapColor = '#4b5563',
  }) {
    const wing = build3DArchitecturalWing({
      w, d, h,
      wallMat,
      glassMat,
      hasStorefront,
      awningColor,
      awningFaces: awningColor ? [signFace] : [],
      roofType,
      hasDormers,
      rooftopUnits: roofType === 'flat_cornice',
    });

    if (signText) {
      const sTex = makeLabelTexture(signText, { bg: signBg, fg: signFg, border: signFg });
      const faceSpan = (signFace === 'east' || signFace === 'west') ? d : w;
      const sw = Math.min(faceSpan * 0.74, 19);
      const sh = sw * 0.23;
      const rig = new THREE.Group();
      const back = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.35, sh + 0.35, 0.32), ARCH_MATS.graniteDark);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: sTex }));
      front.position.z = 0.18;
      rig.add(back, front);

      const sy = hasStorefront ? 5.2 : Math.min(h - 2.2, Math.max(5.5, h * 0.62));
      if (signFace === 'south') rig.position.set(0, sy, d / 2 + 0.35);
      else if (signFace === 'north') { rig.position.set(0, sy, -d / 2 - 0.35); rig.rotation.y = Math.PI; }
      else if (signFace === 'west')  { rig.position.set(-w / 2 - 0.35, sy, 0); rig.rotation.y = -Math.PI / 2; }
      else if (signFace === 'east')  { rig.position.set(w / 2 + 0.35, sy, 0); rig.rotation.y = Math.PI / 2; }
      wing.add(rig);
    }

    return placeLandmark3D(wing, {
      x, z, w, d, h,
      label,
      minimapColor,
      brickPlaza: hasStorefront,
    });
  }

  // 1. TERRAIN & HURON RIVER VALLEY
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x335d36, roughness: 0.94 });

  const northGround = new THREE.Mesh(new THREE.BoxGeometry(1100, 3, 360), grassMat);
  northGround.position.set(55, -1.5, -514.5);
  northGround.receiveShadow = true;
  worldGroup.add(northGround);

  const southGround = new THREE.Mesh(new THREE.BoxGeometry(1100, 3, 790), grassMat);
  southGround.position.set(55, -1.5, 129.5);
  southGround.receiveShadow = true;
  worldGroup.add(southGround);

  const riverBed = new THREE.Mesh(
    new THREE.BoxGeometry(1100, 1, RIVER_HALF_WIDTH * 2 + 12),
    new THREE.MeshStandardMaterial({ color: 0x152c26, roughness: 0.95 })
  );
  riverBed.position.set(55, -2.6, RIVER_Z);
  worldGroup.add(riverBed);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0f6b99,
    roughness: 0.08,
    metalness: 0.72,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1100, RIVER_HALF_WIDTH * 2 + 4, 34, 4),
    waterMat
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(55, -1.35, RIVER_Z);
  worldGroup.add(waterMesh);

  // Sculpted 3D Cut-Limestone Huron River Quays, Waterfront Promenades & Wrought-Iron Divider Barriers!
  // Eliminates coplanar riverbank Z-fighting and physically blocks vehicles & players from falling into the river!
  const quayPaverMat = getMasonryMaterial('#8c4637', '#59271d', { style: 'brick', repeatX: 12, repeatY: 2 });
  const quaySpans = [
    [-380.0, -121.2], // West of Broadway Bridge (Amtrak, Argo, West North Campus)
    [-98.8,  10.0],   // Broadway Bridge to Huron River Stunt Ramp gap
    [26.0,   228.8],  // Huron River Stunt Ramp gap to Fuller Rd Bridge (Gandy Dancer, Moore Music, Medical Bluff)
    [251.2,  450.0],  // East of Fuller Rd Bridge (Huron Towers & Nichols Arboretum)
  ];

  for (const bankDir of [-1, 1]) {
    // bankDir = -1 -> North Bank (z = -334.2); bankDir = +1 -> South Bank (z = -265.8)
    const zQuay = RIVER_Z + bankDir * (RIVER_HALF_WIDTH + 1.2);
    const zWalk = zQuay + bankDir * 1.85;

    for (const [x0, x1] of quaySpans) {
      const spanW = x1 - x0;
      const cx = (x0 + x1) / 2;

      // 1. Deep Cut-Limestone Seawall Bulkhead plunging cleanly into the river bed (y = -2.35..+0.28)
      const seawall = new THREE.Mesh(new THREE.BoxGeometry(spanW, 2.63, 2.1), ARCH_MATS.limestone);
      seawall.position.set(cx, -1.035, zQuay);
      seawall.receiveShadow = true;
      worldGroup.add(seawall);

      // 2. Raised Brick Waterfront Quay Promenade Walk (y_top = +0.18 — cleanly above y = 0.00 grass, zero Z-fighting!)
      const promenade = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.18, 3.1), quayPaverMat);
      promenade.position.set(cx, 0.09, zWalk);
      promenade.receiveShadow = true;
      worldGroup.add(promenade);

      // 3. Stone Parapet Divider Knee-Wall + White Limestone Coping Ledge (y = 0.28..0.98)
      const kneeWall = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.62, 0.86), ARCH_MATS.limestone);
      kneeWall.position.set(cx, 0.59, zQuay);
      kneeWall.castShadow = true;
      kneeWall.receiveShadow = true;
      const coping = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.2, 0.14, 1.06), ARCH_MATS.limestoneLight);
      coping.position.set(cx, 0.96, zQuay);
      coping.castShadow = true;
      worldGroup.add(kneeWall, coping);

      // 4. Twin Dark Wrought-Iron Ornamental River Guardrails above the Stone Parapet (y = 1.16 & 1.32)
      for (const ry of [1.16, 1.32]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(spanW - 0.6, 0.07, 0.09), ARCH_MATS.darkIron);
        rail.position.set(cx, ry, zQuay);
        worldGroup.add(rail);
      }

      // 5. Rhythmic Sculpted Limestone Bollard Pillars & Warm Waterfront Heritage Globe Lanterns!
      const numPillars = Math.max(2, Math.round(spanW / 14));
      for (let i = 0; i <= numPillars; i++) {
        const px = x0 + 0.6 + (i / numPillars) * (spanW - 1.2);
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.18, 1.18), ARCH_MATS.limestoneLight);
        pillar.position.set(px, 0.87, zQuay);
        pillar.castShadow = true;
        worldGroup.add(pillar);

        if (i % 3 === 0) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.55, 8), ARCH_MATS.darkIron);
          post.position.set(px, 2.22, zQuay);
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), ARCH_MATS.warmWindowGlass);
          globe.position.set(px, 3.08, zQuay);
          worldGroup.add(post, globe);
        }
      }

      // 6. Solid Quay Barrier Collider so vehicles & pedestrians cannot fall into the Huron River!
      colliders.push({
        minX: x0,
        maxX: x1,
        minZ: zQuay - 0.95,
        maxZ: zQuay + 0.95,
        height: 5.5,
        label: 'Huron River Quay',
      });
    }
  }

  animated.push({
    update(t) {
      waterMesh.position.y = -1.35 + Math.sin(t * 1.9) * 0.07;
    },
  });

  // Outer world boundary walls
  const B = WORLD_BOUNDS;
  colliders.push({ minX: B.minX - 20, maxX: B.minX, minZ: B.minZ, maxZ: B.maxZ, height: 30, label: 'West Border' });
  colliders.push({ minX: B.maxX, maxX: B.maxX + 20, minZ: B.minZ, maxZ: B.maxZ, height: 30, label: 'East Border' });
  colliders.push({ minX: B.minX, maxX: B.maxX, minZ: B.minZ - 20, maxZ: B.minZ, height: 30, label: 'North Border' });
  colliders.push({ minX: B.minX, maxX: B.maxX, minZ: B.maxZ, maxZ: B.maxZ + 20, height: 30, label: 'South Border' });

  // 2. LANE-MARKED STREETS, GREEN BIKE LANES, RAISED SIDEWALKS & STREET SIGNS
  buildRealisticStreetsAndSigns(worldGroup, colliders);

  // UM Blue Bus Shelters
  function addBusShelter(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, SIDEWALK_HEIGHT, z);
    g.rotation.y = rotY;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x003f9e, roughness: 0.4, metalness: 0.6 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 0.12), ARCH_MATS.skylightGlass);
    back.position.set(0, 1.25, -0.8);
    g.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 1.9), frameMat);
    roof.position.set(0, 2.5, -0.1);
    g.add(roof);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.55), ARCH_MATS.limestoneLight);
    bench.position.set(0, 0.55, -0.45);
    g.add(bench);
    worldGroup.add(g);
  }
  addBusShelter(11.8, 48, -Math.PI / 2);
  addBusShelter(158, -392, 0);
  addBusShelter(-44, -392, 0);
  addBusShelter(-66, -553, Math.PI);
  addBusShelter(132, -162, -Math.PI / 2);

  // 3. CENTRAL CAMPUS — TRUE 3D MULTI-PART ARCHITECTURAL LANDMARKS!
  const diagLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(94, 148),
    new THREE.MeshStandardMaterial({ color: 0x3b733c, roughness: 0.92 })
  );
  diagLawn.rotation.x = -Math.PI / 2;
  diagLawn.position.set(60, 0.04, 58);
  diagLawn.receiveShadow = true;
  worldGroup.add(diagLawn);

  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc2bdb0, roughness: 0.84 });
  for (const angle of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 114), pathMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = angle;
    p.position.set(DIAG_CENTER.x, 0.08, DIAG_CENTER.z);
    worldGroup.add(p);
  }

  const plazaRing = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.8, 0.2, 32), ARCH_MATS.limestoneLight);
  plazaRing.position.set(DIAG_CENTER.x, 0.09, DIAG_CENTER.z);
  worldGroup.add(plazaRing);

  const blockMTex = makeLabelTexture('M', {
    bg: '#382a12', fg: '#ffcb05', border: '#d4af37', width: 256, height: 256, fontSize: 185,
  });
  const blockM = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 7.8),
    new THREE.MeshStandardMaterial({ map: blockMTex, roughness: 0.32, metalness: 0.65 })
  );
  blockM.rotation.x = -Math.PI / 2;
  blockM.position.set(DIAG_CENTER.x, 0.21, DIAG_CENTER.z);
  worldGroup.add(blockM);

  // Bespoke 3D Landmarks around Central Campus
  placeLandmark3D(buildAngellHall3D(makeLabelTexture), {
    x: 23.5, z: 58, w: 14, d: 56, h: 21,
    label: 'Angell Hall', minimapColor: '#cbd5e1',
  });

  placeLandmark3D(buildHatcherLibrary3D(makeLabelTexture), {
    x: 62, z: 115, w: 38, d: 20, h: 34,
    label: 'Hatcher Library', minimapColor: '#991b1b',
  });

  add3DBuilding({
    x: 64, z: -4, w: 34, d: 16, h: 18.5,
    wallMat: collegiateBrickMat,
    label: 'Chemistry Bldg',
    signText: 'UM CHEMISTRY',
    signFace: 'south',
    minimapColor: '#7f1d1d',
  });

  add3DBuilding({
    x: 98, z: 56, w: 14, d: 44, h: 17.5,
    wallMat: ARCH_MATS.limestone,
    label: 'Randall Lab',
    signText: 'RANDALL PHYSICS',
    signFace: 'west',
    minimapColor: '#94a3b8',
  });

  placeLandmark3D(buildBurtonTower3D(), {
    x: 28, z: -58, w: 14.5, d: 14.5, h: 61,
    label: 'Burton Memorial Tower', minimapColor: '#fde047',
  });

  placeLandmark3D(buildHillAuditorium3D(makeLabelTexture), {
    x: 68, z: -62, w: 33, d: 25, h: 23,
    label: 'Hill Auditorium', minimapColor: '#9a3412',
  });

  // Expanded North-State / Ingalls Mall (North Quad, Enhanced Rackham & Cooley Fountain!)
  placeLandmark3D(buildEnhancedRackham3D(makeLabelTexture), {
    x: 70, z: -93, w: 38, d: 18, h: 23,
    label: 'Rackham Graduate School', minimapColor: '#cbd5e1',
  });
  buildIngallsMallFountain3D(worldGroup, animated);
  colliders.push({
    minX: 39.8, maxX: 47.0, minZ: -76.0, maxZ: -56.0, height: 3, label: 'Ingalls Mall Fountain',
  });

  placeLandmark3D(buildNorthQuad3D(makeLabelTexture), {
    x: 28, z: -92, w: 21, d: 21, h: 36,
    label: 'North Quad', minimapColor: '#c2410c', brickPlaza: true,
  });

  placeLandmark3D(buildKelseyMuseum3D(makeLabelTexture), {
    x: 25.5, z: 4, w: 15, d: 23, h: 19,
    label: 'Kelsey Museum', minimapColor: '#9a3412',
  });

  placeLandmark3D(buildUmmaMuseum3D(makeLabelTexture), {
    x: 26, z: 112, w: 17, d: 24, h: 18,
    label: 'UM Museum of Art (UMMA)', minimapColor: '#e2e8f0',
  });

  placeLandmark3D(buildMichiganUnion3D(makeLabelTexture), {
    x: -33, z: 105, w: 26, d: 34, h: 32,
    label: 'Michigan Union', minimapColor: '#b45309',
  });

  add3DBuilding({
    x: -76, z: 102, w: 28, d: 32, h: 17.5,
    wallMat: collegiateBrickMat,
    label: 'West Quad',
    signText: 'WEST QUAD',
    signFace: 'north',
    roofType: 'gable_ew',
    hasDormers: true,
    minimapColor: '#9a3412',
  });

  placeLandmark3D(buildLawQuadReadingRoom3D(makeLabelTexture), {
    x: 56, z: 196, w: 58, d: 16, h: 26,
    label: 'Law Quad Reading Room', minimapColor: '#cbd5e1',
  });

  placeLandmark3D(buildLawyersClubTower3D(), {
    x: 24, z: 176, w: 13, d: 24, h: 28,
    label: 'Lawyers Club Tower', minimapColor: '#cbd5e1',
  });

  placeLandmark3D(buildRossBusiness3D(makeLabelTexture), {
    x: 98, z: 196, w: 22, d: 32, h: 26,
    label: 'Ross School of Business', minimapColor: '#c2410c',
  });

  // South U & East U Campus Strip
  add3DBuilding({
    x: 155, z: 112, w: 26, d: 22, h: 13.5,
    wallMat: historicBrownBrickMat,
    label: "Rick's American Cafe",
    signText: "RICK'S AMERICAN CAFE",
    signBg: '#0b2919',
    signFg: '#4ade80',
    signFace: 'west',
    hasStorefront: true,
    awningColor: 0x15803d,
    minimapColor: '#16a34a',
  });

  add3DBuilding({
    x: 168, z: 178, w: 32, d: 22, h: 17.5,
    wallMat: collegiateBrickMat,
    label: 'Pizza House South U',
    signText: 'PIZZA HOUSE',
    signBg: '#450a0a',
    signFg: '#fde047',
    signFace: 'north',
    hasStorefront: true,
    awningColor: 0x991b1b,
    minimapColor: '#7c2d12',
  });

  add3DBuilding({
    x: 182, z: 32, w: 42, d: 30, h: 18.5,
    wallMat: ARCH_MATS.limestone,
    label: 'Ruthven Building',
    signText: 'RUTHVEN HALL',
    signFace: 'west',
    roofType: 'hip',
    minimapColor: '#94a3b8',
  });

  placeLandmark3D(buildYostArena3D(makeLabelTexture), {
    x: -55, z: 192, w: 36, d: 33, h: 23,
    label: 'Yost Ice Arena', minimapColor: '#1e3a8a',
  });

  // 4. STATE STREET, WALKABLE NICKELS ARCADE, MICHIGAN THEATER, TOWER PLAZA & 18 MAIN STREET ROWHOUSES!
  // Walkable / Scooter-Rideable Vaulted Glass Nickels Arcade (Split North & South Wing Colliders!)
  placeLandmark3D(buildNickelsArcade3D(makeLabelTexture), {
    x: -35, z: 15, w: 34, d: 28, h: 19,
    label: 'Nickels Arcade', minimapColor: '#78716c', collide: false, brickPlaza: true,
  });
  colliders.push({ minX: -52, maxX: -18, minZ: 1.0,  maxZ: 10.4, height: 18, label: 'Nickels North Wing' });
  colliders.push({ minX: -52, maxX: -18, minZ: 19.6, maxZ: 29.0, height: 18, label: 'Nickels South Wing' });

  placeLandmark3D(buildMichiganTheater3D(makeLabelTexture), {
    x: -56, z: -64, w: 32, d: 28, h: 24,
    label: 'Michigan Theater', minimapColor: '#eab308', brickPlaza: true,
  });

  // Expanded State Street Theater, Bookstore & Campus Retail District!
  placeLandmark3D(buildStateTheatre3D(makeLabelTexture), {
    x: -25, z: -54, w: 18, d: 20, h: 21,
    label: 'State Theatre', minimapColor: '#dc2626', brickPlaza: true,
  });

  placeLandmark3D(buildStateStreetRetailRow3D(makeLabelTexture), {
    x: -25, z: -87, w: 18, d: 34, h: 18,
    label: "M-Den & Ashley's State St", minimapColor: '#1d4ed8', brickPlaza: true,
  });

  placeLandmark3D(buildEncoreAndGraffitiAlley3D(makeLabelTexture), {
    x: -85, z: -88, w: 16, d: 27, h: 15,
    label: 'Encore Records & Graffiti Alley', minimapColor: '#7c2d12', brickPlaza: true,
  });

  placeLandmark3D(buildLiteratiCorner3D(makeLabelTexture), {
    x: -26, z: -8.5, w: 18, d: 13, h: 15.5,
    label: 'Literati Bookstore', minimapColor: '#eab308', brickPlaza: true,
  });

  placeLandmark3D(buildBivouacCorner3D(makeLabelTexture), {
    x: -26, z: 38.5, w: 18, d: 13, h: 15.5,
    label: 'Bivouac & Comet Coffee', minimapColor: '#1e3a8a', brickPlaza: true,
  });

  add3DBuilding({
    x: -74, z: -8.5, w: 22, d: 13, h: 14.5,
    wallMat: collegiateBrickMat,
    label: "Frank's Diner & Maynard Row",
    signText: "FRANK'S RESTAURANT • MAYNARD",
    signBg: '#7f1d1d',
    signFg: '#fef08a',
    signFace: 'north',
    hasStorefront: true,
    awningColor: 0x991b1b,
    minimapColor: '#78716c',
  });

  buildStateStreetCorridorDetails(worldGroup, animated);
  colliders.push({
    minX: -25.6, maxX: -22.4, minZ: 77.9, maxZ: 81.1, height: 5, label: "Regents' Plaza Cube",
  });

  placeLandmark3D(buildTowerPlaza3D(animated), {
    x: -74, z: 20, w: 24, d: 24, h: 58,
    label: 'Tower Plaza', minimapColor: '#38bdf8',
  });

  add3DBuilding({
    x: -138, z: -75, w: 22, d: 34, h: 23,
    wallMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    label: 'A2 Justice Center',
    signText: 'ANN ARBOR CITY HALL',
    signFace: 'north',
    hasStorefront: true,
    minimapColor: '#475569',
  });

  // DENSE DOWNTOWN MAIN STREET, ASHLEY STREET & FOURTH/FIFTH AVE URBAN CORE!
  buildDowntownUrbanPaving3D(worldGroup);

  placeLandmark3D(buildFirstNationalBuilding3D(makeLabelTexture), {
    x: -187, z: -53, w: 22, d: 18, h: 37,
    label: 'First National Bldg', minimapColor: '#eab308', brickPlaza: true,
  });

  placeLandmark3D(buildShinolaAndArkRow3D(makeLabelTexture), {
    x: -185, z: 102, w: 25, d: 44, h: 19,
    label: 'Shinola & The Ark', minimapColor: '#059669', brickPlaza: true,
  });

  placeLandmark3D(buildFleetwoodChromeDiner3D(makeLabelTexture), {
    x: -279, z: -8, w: 12, d: 11, h: 7,
    label: 'Fleetwood Diner', minimapColor: '#38bdf8', brickPlaza: true,
  });

  placeLandmark3D(buildBillsBeerGarden3D(makeLabelTexture), {
    x: -279, z: -75, w: 12, d: 36, h: 12,
    label: "Bill's Beer Garden", minimapColor: '#16a34a', brickPlaza: true,
  });

  add3DBuilding({
    x: -279, z: 22, w: 12, d: 34, h: 14.5,
    wallMat: historicBrownBrickMat,
    label: 'The Ravens Club & Ashley Mews',
    signText: 'THE RAVENS CLUB • ASHLEY',
    signBg: '#1e293b',
    signFg: '#fcd34d',
    signFace: 'west',
    hasStorefront: true,
    awningColor: 0x1e293b,
    minimapColor: '#64748b',
  });

  placeLandmark3D(buildAadlAndBlakeTransit3D(makeLabelTexture), {
    x: -141, z: 15, w: 22, d: 48, h: 17,
    label: 'AADL Library & Blake Transit', minimapColor: '#0284c7', brickPlaza: true,
  });

  add3DBuilding({
    x: -140, z: 102, w: 22, d: 44, h: 16.5,
    wallMat: collegiateBrickMat,
    label: 'Fifth Ave Press Lofts',
    signText: 'FIFTH AVE PRESS LOFTS',
    signFace: 'east',
    hasStorefront: true,
    awningColor: 0x7f1d1d,
    minimapColor: '#78716c',
  });

  add3DBuilding({
    x: -138, z: 192, w: 20, d: 46, h: 15.5,
    wallMat: historicBrownBrickMat,
    label: 'Packard Flatiron Lofts',
    signText: 'PACKARD & FIFTH LOFTS',
    signFace: 'east',
    hasStorefront: true,
    awningColor: 0x14532d,
    minimapColor: '#64748b',
  });

  // 14 Historic Multi-Storefront Rowblocks lining Main Street & Ashley Street (42 distinct 3D downtown townhouses & pubs!)
  const mainRowConfigs = [
    {
      x: -255, z: -170, w: 26, d: 52, h: 16.0, face: 'east', label: 'North Main Row',
      signs: [
        { text: 'ANN ARBOR DISTILLING', bg: '#1e293b', fg: '#fde047' },
        { text: 'SUMMIT FOUNDRY LOFTS', bg: '#450a0a', fg: '#fef08a' },
        { text: 'NORTH MAIN ROASTERY',  bg: '#064e3b', fg: '#ffffff' },
      ],
    },
    {
      x: -255, z: -75, w: 26, d: 52, h: 17.5, face: 'east', label: 'Main St North-West Row',
      signs: [
        { text: 'REAL SEAFOOD CO', bg: '#0f172a', fg: '#fde047' },
        { text: 'THE CHOP HOUSE',  bg: '#3b0764', fg: '#f0abfc' },
        { text: 'GRATZI RISTORANTE', bg: '#450a0a', fg: '#fef08a' },
      ],
    },
    {
      x: -182, z: -85, w: 26, d: 36, h: 17.5, face: 'west', label: 'Main St North-East Row',
      signs: [
        { text: 'PRETZEL BELL',      bg: '#00274c', fg: '#ffcb05' },
        { text: 'SWEETWATERS CAFE',  bg: '#14532d', fg: '#fef08a' },
        { text: "CONOR O'NEILL'S",   bg: '#064e3b', fg: '#fde047' },
      ],
    },
    {
      x: -255, z: 15, w: 26, d: 52, h: 17.5, face: 'east', label: 'Main St Mid-West Row',
      signs: [
        { text: 'THE BLIND PIG',   bg: '#450a0a', fg: '#fca5a5' },
        { text: '8 BALL SALOON',   bg: '#111827', fg: '#facc15' },
        { text: 'GRIZZLY PEAK',    bg: '#14532d', fg: '#fef08a' },
      ],
    },
    {
      x: -182, z: 15, w: 26, d: 52, h: 19.0, face: 'west', label: 'Main St Mid-East Row',
      signs: [
        { text: 'JOLLY PUMPKIN',   bg: '#431407', fg: '#fb923c' },
        { text: 'BLUE TRACTOR BBQ',bg: '#1e3a8a', fg: '#fde047' },
        { text: 'CAFE ZOLA',       bg: '#7c2d12', fg: '#fef3c7' },
      ],
    },
    {
      x: -255, z: 102, w: 26, d: 48, h: 16.5, face: 'east', label: 'Main St South-West Row',
      signs: [
        { text: 'MAIN ST BREWING', bg: '#00274c', fg: '#ffcb05' },
        { text: 'PALIO ROOFTOP',   bg: '#7f1d1d', fg: '#fde68a' },
        { text: 'SHALIMAR',        bg: '#312e81', fg: '#fcd34d' },
      ],
    },
    {
      x: -255, z: 192, w: 26, d: 52, h: 15.5, face: 'east', label: 'South Main Taproom Row',
      signs: [
        { text: 'WOLVERINE TAPROOM', bg: '#00274c', fg: '#ffcb05' },
        { text: 'EL HARISSA MARKET', bg: '#7c2d12', fg: '#fef08a' },
        { text: 'SOUTH MAIN BISTRO', bg: '#14532d', fg: '#ffffff' },
      ],
    },
    {
      x: -255, z: 302, w: 26, d: 60, h: 14.5, face: 'east', label: 'Stadium Main Tailgate Row',
      signs: [
        { text: 'STADIUM TAILGATE GRILL', bg: '#00274c', fg: '#ffcb05' },
        { text: 'VICTORS SPORTS PUB',     bg: '#1e3a8a', fg: '#fde047' },
        { text: 'ALLMENDINGER DELI',      bg: '#7f1d1d', fg: '#ffffff' },
      ],
    },
    {
      x: -255, z: 368, w: 26, d: 42, h: 13.5, face: 'east', label: 'Pioneer Corner Row',
      signs: [
        { text: 'BIG HOUSE OUTFITTERS', bg: '#00274c', fg: '#ffcb05' },
        { text: 'HOOVER & MAIN CAFE',   bg: '#431407', fg: '#fde68a' },
        { text: 'A2 ROASTERS',          bg: '#064e3b', fg: '#fef08a' },
      ],
    },
    // West side of Ashley Street (-332) facing East onto S/N Ashley St!
    {
      x: -332, z: -170, w: 22, d: 52, h: 14.5, face: 'east', label: 'Ashley North Row',
      signs: [
        { text: 'ARGUS FARM STOP',    bg: '#14532d', fg: '#fef08a' },
        { text: 'KINGSLEY BRICK MILL',bg: '#7c2d12', fg: '#ffffff' },
        { text: 'WEST SIDE BICYCLES', bg: '#0f172a', fg: '#38bdf8' },
      ],
    },
    {
      x: -332, z: -75, w: 22, d: 52, h: 16.0, face: 'east', label: 'Ashley Huron-Liberty Row',
      signs: [
        { text: 'THE EARLE WINE BAR',  bg: '#450a0a', fg: '#fde68a' },
        { text: 'FIRST ST WAREHOUSE',  bg: '#1e293b', fg: '#f8fafc' },
        { text: 'WEST HURON LOFTS',    bg: '#312e81', fg: '#fcd34d' },
      ],
    },
    {
      x: -332, z: 15, w: 22, d: 52, h: 15.5, face: 'east', label: 'Ashley Liberty-William Row',
      signs: [
        { text: 'BLANK SLATE CREAMERY',bg: '#0284c7', fg: '#ffffff' },
        { text: 'THE CIRC BAR',        bg: '#111827', fg: '#facc15' },
        { text: 'WEST LIBERTY LOFTS',  bg: '#7f1d1d', fg: '#fef08a' },
      ],
    },
    {
      x: -332, z: 102, w: 22, d: 46, h: 13.5, face: 'east', label: 'Washtenaw Dairy Ashley Row',
      signs: [
        { text: 'WASHTENAW DAIRY',      bg: '#7f1d1d', fg: '#ffffff' },
        { text: '602 ASHLEY DONUTS',    bg: '#1e3a8a', fg: '#fde047' },
        { text: 'OLD WEST SIDE MARKET', bg: '#14532d', fg: '#fef08a' },
      ],
    },
    {
      x: -332, z: 192, w: 22, d: 50, h: 14.0, face: 'east', label: 'Ashley Madison-Hoover Row',
      signs: [
        { text: 'HOMES BREWPUB ANNEX', bg: '#0f172a', fg: '#38bdf8' },
        { text: 'MADISON MILL LOFTS',  bg: '#7c2d12', fg: '#fde68a' },
        { text: 'HOOVER FOUNDRY',      bg: '#374151', fg: '#facc15' },
      ],
    },
  ];

  for (const b of mainRowConfigs) {
    const rowGroup = buildDowntownMainStreetRowblock({
      x: b.x, z: b.z, w: b.w, d: b.d, baseH: b.h,
      faceDir: b.face, signMaker: makeLabelTexture, signs: b.signs,
    });
    // buildDowntownMainStreetRowblock sets position internally; reset before placeLandmark3D
    rowGroup.position.set(0, 0, 0);
    placeLandmark3D(rowGroup, {
      x: b.x, z: b.z, w: b.w, d: b.d, h: b.h + 4,
      label: b.signs[0].text, minimapColor: '#64748b', brickPlaza: true,
    });
  }

  // 5. EXPANDED KERRYTOWN HISTORIC DISTRICT, FARMERS MARKET, GANDY DANCER DEPOT & MICHIGAN MEDICINE
  placeLandmark3D(buildZingermans3D(makeLabelTexture), {
    x: -168, z: -175, w: 20, d: 22, h: 16,
    label: "Zingerman's Deli", minimapColor: '#22c55e', brickPlaza: true,
  });
  colliders.push({
    minX: -158, maxX: -146, minZ: -182.5, maxZ: -165.5, height: 14, label: "Zingerman's Next Door Cafe",
  });

  placeLandmark3D(buildCaseysTavernLofts3D(makeLabelTexture), {
    x: -195, z: -182, w: 15, d: 27, h: 14,
    label: "Casey's Tavern", minimapColor: '#78350f', brickPlaza: true,
  });

  placeLandmark3D(buildHandsOnMuseumFirehouse3D(makeLabelTexture), {
    x: -184, z: -146, w: 28, d: 17, h: 26,
    label: 'Hands-On Museum', minimapColor: '#dc2626', brickPlaza: true,
  });

  placeLandmark3D(buildDetroitFillingStation3D(makeLabelTexture), {
    x: -134, z: -150, w: 15, d: 18, h: 10,
    label: 'Detroit St Filling Station', minimapColor: '#14b8a6', brickPlaza: true,
  });

  placeLandmark3D(buildKerrytownMarket3D(makeLabelTexture), {
    x: -55, z: -175, w: 40, d: 24, h: 24,
    label: 'Kerrytown Market & Shops', minimapColor: '#a16207', brickPlaza: true,
  });

  placeLandmark3D(buildKerrytownConcertHouse3D(makeLabelTexture), {
    x: -84, z: -146, w: 14, d: 16, h: 13,
    label: 'Kerrytown Concert House', minimapColor: '#fde68a',
  });

  placeLandmark3D(buildBraunCourtRow3D(makeLabelTexture), {
    x: -54, z: -145, w: 28, d: 15, h: 12,
    label: 'Braun Court & Miss Kim', minimapColor: '#d97706', brickPlaza: true,
  });

  add3DBuilding({
    x: -24, z: -166, w: 15, d: 42, h: 16.5,
    wallMat: collegiateBrickMat,
    label: 'Community High School',
    signText: 'COMMUNITY HIGH SCHOOL',
    signBg: '#00274c',
    signFg: '#ffcb05',
    signFace: 'east',
    roofType: 'flat_cornice',
    minimapColor: '#991b1b',
  });

  // ANN ARBOR AMTRAK STATION (325 Depot St) + P42 GENESIS TRAIN, GANDY DANCER & ARGO CANOE LIVERY!
  placeLandmark3D(buildAmtrakStation3D(makeLabelTexture), {
    x: -148, z: -245, w: 26, d: 11, h: 11,
    label: 'Ann Arbor Amtrak Station', minimapColor: '#2563eb', brickPlaza: true,
  });
  buildAmtrakLocomotiveTrain3D(worldGroup, makeLabelTexture);
  colliders.push({
    minX: -172, maxX: -128, minZ: -261.3, maxZ: -257.7, height: 6, label: 'Amtrak Wolverine Train',
  });

  placeLandmark3D(buildGandyDancerDepot3D(makeLabelTexture), {
    x: -24, z: -247, w: 32, d: 14, h: 19,
    label: 'The Gandy Dancer Depot', minimapColor: '#b45309', brickPlaza: true,
  });
  buildDepotRailroadScene3D(worldGroup, makeLabelTexture);
  colliders.push({
    minX: -34.5, maxX: -9.5, minZ: -261.3, maxZ: -257.7, height: 6, label: 'Wolverine Passenger Coach',
  });

  placeLandmark3D(buildArgoCanoeLivery3D(makeLabelTexture), {
    x: -196, z: -248, w: 22, d: 11, h: 10,
    label: 'Argo Canoe Livery', minimapColor: '#059669',
  });

  buildKerrytownMarketCourtyardDetails(worldGroup, makeLabelTexture);

  // EXPANDED MICHIGAN MEDICINE MEDICAL CENTER COMPLEX!
  placeLandmark3D(buildMichiganMedicine3D(makeLabelTexture), {
    x: 165, z: -172, w: 56, d: 28, h: 37,
    label: 'Michigan Medicine Hospital', minimapColor: '#0284c7',
  });

  placeLandmark3D(buildMottChildrensHospital3D(makeLabelTexture), {
    x: 210, z: -172, w: 22, d: 32, h: 35,
    label: "Mott Children's Hospital", minimapColor: '#06b6d4',
  });

  placeLandmark3D(buildFrankelCvc3D(makeLabelTexture), {
    x: 86, z: -162, w: 28, d: 22, h: 24,
    label: 'Frankel Cardiovascular Ctr', minimapColor: '#0ea5e9',
  });

  placeLandmark3D(buildRogelCancerCenter3D(makeLabelTexture), {
    x: 64, z: -194, w: 44, d: 15.5, h: 27,
    label: 'Rogel Cancer Center', minimapColor: '#38bdf8',
  });

  placeLandmark3D(buildPowerCenter3D(makeLabelTexture), {
    x: 36, z: -152, w: 28, d: 16, h: 19,
    label: 'Power Center', minimapColor: '#475569',
  });

  placeLandmark3D(buildKahnPavilion3D(makeLabelTexture), {
    x: 146, z: -96, w: 19, d: 16, h: 31,
    label: 'Kahn Health Pavilion', minimapColor: '#d97706',
  });

  buildMedicalSkybridgeAndHeli3D(worldGroup, animated);

  add3DBuilding({
    x: 180, z: -75, w: 40, d: 26, h: 19.5,
    wallMat: collegiateBrickMat,
    label: 'Couzens Hall',
    signText: 'COUZENS HALL',
    signFace: 'south',
    roofType: 'gable_ew',
    hasDormers: true,
    minimapColor: '#9a3412',
  });

  add3DBuilding({
    x: 215, z: -75, w: 16, d: 28, h: 18.5,
    wallMat: collegiateBrickMat,
    label: 'School of Nursing & Alice Lloyd',
    signText: 'ALICE LLOYD • NURSING',
    signFace: 'east',
    roofType: 'flat_cornice',
    minimapColor: '#7f1d1d',
  });

  // 6. MAIZE 'N' SPRAY CUSTOM BODY SHOP
  const sp = MAIZE_N_SPRAY;
  const sprayMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.4, metalness: 0.35 });
  const sprayWallL = new THREE.Mesh(new THREE.BoxGeometry(3, 9.5, 18), collegiateBrickMat);
  sprayWallL.position.set(sp.x - 9, 4.75, sp.z);
  worldGroup.add(sprayWallL);
  const sprayWallR = new THREE.Mesh(new THREE.BoxGeometry(3, 9.5, 18), collegiateBrickMat);
  sprayWallR.position.set(sp.x + 9, 4.75, sp.z);
  worldGroup.add(sprayWallR);
  const sprayRoof = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 19), sprayMat);
  sprayRoof.position.set(sp.x, 10, sp.z);
  worldGroup.add(sprayRoof);

  const spraySignTex = makeLabelTexture("MAIZE 'N' SPRAY AUTO", {
    bg: '#00274c',
    fg: '#ffcb05',
    border: '#38bdf8',
    subText: 'RESPRAY • CLEAR WANTED STARS • REPAIR ($200)',
  });
  for (const face of [1, -1]) {
    const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(20.5, 4.8), new THREE.MeshBasicMaterial({ map: spraySignTex }));
    sMesh.position.set(sp.x, 11.8, sp.z + face * 9.65);
    if (face === -1) sMesh.rotation.y = Math.PI;
    worldGroup.add(sMesh);
  }
  const sprayPad = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.8, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  sprayPad.rotation.x = -Math.PI / 2;
  sprayPad.position.set(sp.x, 0.16, sp.z);
  worldGroup.add(sprayPad);
  colliders.push({ minX: sp.x - 10.5, maxX: sp.x - 7.5, minZ: sp.z - 9, maxZ: sp.z + 9, height: 10, label: 'Spray Wall' });
  colliders.push({ minX: sp.x + 7.5, maxX: sp.x + 10.5, minZ: sp.z - 9, maxZ: sp.z + 9, height: 10, label: 'Spray Wall' });
  mapBuildings.push({ x: sp.x, z: sp.z, w: 20, d: 18, color: '#38bdf8', label: "Maize 'n' Spray" });

  // 7. SOUTH CAMPUS — THE BIG HOUSE (3D ARCHED BRICK COLONNADE & CANTILEVERED GLASS PRESS SUITES) & CRISLER CENTER!
  const bh = BIG_HOUSE;
  const turfCanvas = document.createElement('canvas');
  turfCanvas.width = 512;
  turfCanvas.height = 1024;
  const tctx = turfCanvas.getContext('2d');
  tctx.fillStyle = '#00274c';
  tctx.fillRect(0, 0, 512, 110);
  tctx.fillRect(0, 914, 512, 110);

  for (let i = 0; i < 10; i++) {
    tctx.fillStyle = i % 2 === 0 ? '#247a32' : '#2a8639';
    tctx.fillRect(0, 110 + i * 80.4, 512, 80.5);
  }
  tctx.strokeStyle = 'rgba(255,255,255,0.88)';
  tctx.lineWidth = 4;
  tctx.strokeRect(22, 16, 468, 992);
  for (let i = 0; i <= 10; i++) {
    const y = 110 + (804 * i) / 10;
    tctx.beginPath();
    tctx.moveTo(22, y);
    tctx.lineTo(490, y);
    tctx.stroke();
  }
  tctx.lineWidth = 2;
  for (let y = 122; y < 905; y += 16) {
    tctx.beginPath();
    tctx.moveTo(185, y); tctx.lineTo(198, y);
    tctx.moveTo(314, y); tctx.lineTo(327, y);
    tctx.stroke();
  }
  tctx.fillStyle = '#ffcb05';
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';
  tctx.font = '900 110px Impact, "Arial Black", sans-serif';
  tctx.fillText('M', 256, 512);
  tctx.font = '900 54px Impact, "Arial Black", sans-serif';
  tctx.fillText('MICHIGAN', 256, 58);
  tctx.fillText('WOLVERINES', 256, 968);

  const turfTex = new THREE.CanvasTexture(turfCanvas);
  turfTex.colorSpace = THREE.SRGBColorSpace;
  const fieldMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(68, 98),
    new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.85 })
  );
  fieldMesh.rotation.x = -Math.PI / 2;
  fieldMesh.position.set(bh.x, 0.08, bh.z);
  fieldMesh.receiveShadow = true;
  worldGroup.add(fieldMesh);

  const tunnelRoadMat = new THREE.MeshStandardMaterial({ color: 0x252932, roughness: 0.84 });
  for (const tz of [bh.z - 65, bh.z + 65]) {
    const tunRoad = new THREE.Mesh(new THREE.PlaneGeometry(20, 40), tunnelRoadMat);
    tunRoad.rotation.x = -Math.PI / 2;
    tunRoad.position.set(bh.x, 0.075, tz);
    worldGroup.add(tunRoad);
  }

  const goalMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, roughness: 0.3, metalness: 0.4 });
  for (const dir of [-1, 1]) {
    const gz = bh.z + dir * 45.5;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.6, 10), goalMat);
    stem.position.set(bh.x, 2.8, gz);
    worldGroup.add(stem);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.36, 0.36), goalMat);
    bar.position.set(bh.x, 5.6, gz);
    worldGroup.add(bar);
    for (const side of [-4.15, 4.15]) {
      const up = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 8.2, 10), goalMat);
      up.position.set(bh.x + side, 9.7, gz);
      worldGroup.add(up);
    }
  }

  const blueBleacherMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.68 });
  const maizeBleacherMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.58 });

  const SEGMENTS = 32;
  for (let s = 0; s < SEGMENTS; s++) {
    const a0 = (s / SEGMENTS) * Math.PI * 2;
    const a1 = ((s + 1) / SEGMENTS) * Math.PI * 2;
    const aMid = (a0 + a1) / 2;
    if (Math.abs(Math.cos(aMid)) < 0.25) continue;

    for (let tier = 0; tier < 5; tier++) {
      const rx = 38 + tier * 4.4;
      const rz = 46 + tier * 3.8;
      const th = 3.8 + tier * 3.4;
      const sx = bh.x + Math.cos(aMid) * rx;
      const sz = bh.z + Math.sin(aMid) * rz;
      const segW = (2 * Math.PI * Math.max(rx, rz)) / SEGMENTS + 1.2;
      const tierMat = (tier === 2 || (s % 4 === 0 && tier > 0)) ? maizeBleacherMat : blueBleacherMat;

      const block = new THREE.Mesh(new THREE.BoxGeometry(4.6, th, segW), tierMat);
      block.position.set(sx, th / 2, sz);
      block.rotation.y = -aMid;
      block.castShadow = true;
      worldGroup.add(block);
    }

    // True 3D Recessed-Glass & Brick-Pier Outer Stadium Colonnade!
    const ox = bh.x + Math.cos(aMid) * 58.5;
    const oz = bh.z + Math.sin(aMid) * 63.5;
    const colGroup = new THREE.Group();
    colGroup.position.set(ox, 0, oz);
    colGroup.rotation.y = -aMid;

    const glassWall = new THREE.Mesh(new THREE.BoxGeometry(2.2, 20.0, 13.5), ARCH_MATS.darkGlass);
    glassWall.position.y = 10.5;
    const brickPierL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 21.5, 2.8), collegiateBrickMat);
    brickPierL.position.set(0, 10.75, -5.8);
    brickPierL.castShadow = true;
    const brickPierR = brickPierL.clone();
    brickPierR.position.z = 5.8;
    const brickSpandrelMid = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.4, 14.2), collegiateBrickMat);
    brickSpandrelMid.position.y = 11.0;
    const corniceTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.4, 14.6), ARCH_MATS.limestoneLight);
    corniceTop.position.y = 21.4;
    colGroup.add(glassWall, brickPierL, brickPierR, brickSpandrelMid, corniceTop);
    worldGroup.add(colGroup);
  }

  // Monumental 3D West & East Luxury Brick-and-Glass Press Box & Skybox Towers!
  for (const side of [-1, 1]) {
    const px = bh.x + side * 56.5;
    const suiteTower = build3DArchitecturalWing({
      w: 9.0, d: 64, h: 12.0,
      wallMat: collegiateBrickMat,
      trimMat: ARCH_MATS.limestoneLight,
      glassMat: ARCH_MATS.darkGlass,
      baysX: 2, baysZ: 10, stories: 3,
      groundHeight: 0.6,
      archedTopWindows: true,
      roofType: 'flat_cornice',
    });
    suiteTower.position.set(px, 21.0, bh.z);
    worldGroup.add(suiteTower);

    // Cantilevered Angled Navy-and-Glass Field-Facing Press Deck
    const angledBox = new THREE.Mesh(new THREE.BoxGeometry(3.5, 6.8, 56), ARCH_MATS.darkGlass);
    angledBox.position.set(px - side * 4.8, 27.2, bh.z);
    angledBox.rotation.z = side * 0.14;
    worldGroup.add(angledBox);

    colliders.push({
      minX: bh.x + (side < 0 ? -62 : 36),
      maxX: bh.x + (side < 0 ? -36 : 62),
      minZ: bh.z - 59,
      maxZ: bh.z + 59,
      height: 34,
      label: 'Michigan Stadium Bowl',
    });
  }

  // 4 Stadium Floodlight Towers
  const floodGlowMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = bh.x + sx * 49;
      const lz = bh.z + sz * 52;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 42, 10), ARCH_MATS.steelMullion);
      mast.position.set(lx, 21, lz);
      worldGroup.add(mast);

      const rack = new THREE.Mesh(new THREE.BoxGeometry(9.5, 4.8, 1.4), ARCH_MATS.graniteDark);
      rack.position.set(lx, 42.5, lz);
      rack.lookAt(bh.x, 12, bh.z);
      worldGroup.add(rack);

      const leds = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 4.0), floodGlowMat);
      leds.position.set(lx - sx * 0.8, 42.5, lz - sz * 0.8);
      leds.lookAt(bh.x, 8, bh.z);
      worldGroup.add(leds);
    }
  }

  for (const endDir of [-1, 1]) {
    const ez = bh.z + endDir * 56;
    for (const wingSide of [-1, 1]) {
      const wx = bh.x + wingSide * 29;
      colliders.push({
        minX: wx - 17,
        maxX: wx + 17,
        minZ: ez - 7,
        maxZ: ez + 7,
        height: 22,
        label: 'Big House Tunnel Wall',
      });
    }
    const scoreTex = makeLabelTexture(
      endDir < 0 ? 'MICHIGAN STADIUM' : 'MICH 42   OHIO 27',
      {
        bg: '#00274c',
        fg: '#ffcb05',
        border: '#ffcb05',
        subText: endDir < 0 ? 'THE BIG HOUSE • CAPACITY 107,601' : '4TH QTR  00:00  •  HAIL TO THE VICTORS!',
      }
    );
    const arch = new THREE.Mesh(new THREE.BoxGeometry(28, 8.8, 4.2), collegiateBrickMat);
    arch.position.set(bh.x, 18.5, ez);
    worldGroup.add(arch);

    const board = new THREE.Mesh(new THREE.PlaneGeometry(26.5, 7.4), new THREE.MeshBasicMaterial({ map: scoreTex }));
    board.position.set(bh.x, 18.5, ez + (endDir < 0 ? -2.2 : 2.2));
    if (endDir < 0) board.rotation.y = Math.PI;
    worldGroup.add(board);
  }
  mapBuildings.push({ x: bh.x, z: bh.z, w: 120, d: 124, color: '#1d4ed8', label: 'The Big House' });

  // CRISLER CENTER — 3D Brick Pier Concourse, Precast Clerestory Pillars, Dark-Slate Ribbed Dome & 3D Glass Entry Pavilion!
  const crislerX = -42;
  const crislerZ = 328;
  const crislerGroup = new THREE.Group();
  crislerGroup.position.set(crislerX, 0, crislerZ);
  worldGroup.add(crislerGroup);

  const crislerInnerNavy = new THREE.Mesh(new THREE.CylinderGeometry(24.2, 24.8, 7.6, 32), sprayMat);
  crislerInnerNavy.position.y = 3.8;
  crislerGroup.add(crislerInnerNavy);

  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.0, 2.2), collegiateBrickMat);
    pier.position.set(Math.cos(ang) * 24.4, 4.0, Math.sin(ang) * 24.4);
    pier.rotation.y = -ang;
    pier.castShadow = true;
    crislerGroup.add(pier);

    const upperFin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 1.4), ARCH_MATS.precastWhite);
    upperFin.position.set(Math.cos(ang) * 20.8, 10.2, Math.sin(ang) * 20.8);
    upperFin.rotation.y = -ang;
    crislerGroup.add(upperFin);
  }

  const concourseRoof = new THREE.Mesh(new THREE.CylinderGeometry(25.2, 25.4, 0.7, 32), ARCH_MATS.limestoneLight);
  concourseRoof.position.y = 8.0;
  const crislerCollar = new THREE.Mesh(new THREE.CylinderGeometry(21.6, 21.8, 2.8, 32), ARCH_MATS.precastWhite);
  crislerCollar.position.y = 12.2;
  const crislerDome = new THREE.Mesh(
    new THREE.SphereGeometry(21.7, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.34),
    ARCH_MATS.slateRoof
  );
  crislerDome.position.y = 10.2;
  crislerGroup.add(concourseRoof, crislerCollar, crislerDome);

  const crislerLobby = build3DArchitecturalWing({
    w: 18, d: 7.5, h: 8.2,
    wallMat: collegiateBrickMat,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 5, baysZ: 2, stories: 2,
    groundHeight: 0.4,
    roofType: 'flat_cornice',
  });
  crislerLobby.position.set(0, 0, -23.0);
  crislerGroup.add(crislerLobby);

  colliders.push({
    minX: crislerX - 23, maxX: crislerX + 23,
    minZ: crislerZ - 24, maxZ: crislerZ + 23,
    height: 22, label: 'Crisler Center',
  });
  mapBuildings.push({ x: crislerX, z: crislerZ, w: 46, d: 46, color: '#eab308', label: 'Crisler Center' });

  // 8. NORTH CAMPUS — TRUE 3D LURIE TOWER, BEYSTER / EECS (3D EGGCRATE SUNSHADES) & DUDERSTADT CENTER!
  const grove = new THREE.Mesh(
    new THREE.PlaneGeometry(116, 78),
    new THREE.MeshStandardMaterial({ color: 0x3f7545, roughness: 0.9 })
  );
  grove.rotation.x = -Math.PI / 2;
  grove.position.set(85, 0.04, -430);
  worldGroup.add(grove);

  placeLandmark3D(buildLurieTower3D(), {
    x: 95, z: -430, w: 10.5, d: 12.0, h: 56,
    label: 'Lurie Bell Tower', minimapColor: '#facc15',
  });

  placeLandmark3D(buildBeysterEecs3D(makeLabelTexture), {
    x: 162, z: -432, w: 44, d: 26, h: 24,
    label: 'BBB / EECS Building', minimapColor: '#ea580c',
  });

  placeLandmark3D(buildDuderstadt3D(makeLabelTexture), {
    x: 12, z: -430, w: 38, d: 26, h: 21,
    label: 'Duderstadt Center', minimapColor: '#c2410c',
  });

  add3DBuilding({
    x: -54, z: -430, w: 34, d: 24, h: 15,
    wallMat: modernOrangeBrickMat,
    label: 'Pierpont Commons',
    signText: 'PIERPONT COMMONS',
    signFace: 'south',
    hasStorefront: true,
    awningColor: 0x00274c,
    minimapColor: '#9a3412',
  });

  add3DBuilding({
    x: 150, z: -516, w: 46, d: 22, h: 18.5,
    wallMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    label: 'FXB Aerospace',
    signText: 'FXB AEROSPACE ENGINEERING',
    signFace: 'south',
    minimapColor: '#0369a1',
  });

  // EXPANDED NORTH CAMPUS & ICONIC HURON TOWERS RIVERFRONT HIGH-RISES!
  placeLandmark3D(buildHuronTowers3D(makeLabelTexture), {
    x: 292, z: -351, w: 50, d: 16, h: 46,
    label: 'Huron Towers', minimapColor: '#e2e8f0',
  });

  placeLandmark3D(buildEarlVMooreMusic3D(makeLabelTexture), {
    x: -46, z: -352, w: 34, d: 15, h: 16,
    label: 'Moore School of Music', minimapColor: '#7c2d12',
  });
  buildNorthCampusMusicPond3D(worldGroup);

  placeLandmark3D(buildStampsAndTaubman3D(makeLabelTexture), {
    x: 4, z: -522, w: 42, d: 22, h: 17,
    label: 'Stamps Art & Taubman Arch', minimapColor: '#64748b',
  });

  placeLandmark3D(buildBursleyHall3D(makeLabelTexture), {
    x: -66, z: -522, w: 40, d: 24, h: 19,
    label: 'Bursley Hall', minimapColor: '#b45309',
  });

  placeLandmark3D(buildFordRobotics3D(makeLabelTexture), {
    x: 200, z: -520, w: 32, d: 22, h: 21,
    label: 'Ford Robotics Bldg', minimapColor: '#0284c7',
  });

  placeLandmark3D(buildGgBrownMechE3D(makeLabelTexture), {
    x: 292, z: -432, w: 42, d: 24, h: 20,
    label: 'G.G. Brown MechE', minimapColor: '#c2410c',
  });

  placeLandmark3D(buildNcrcComplex3D(makeLabelTexture), {
    x: 292, z: -522, w: 42, d: 22, h: 18,
    label: 'NCRC Research Complex', minimapColor: '#0369a1',
  });

  // 9. DECIDUOUS TREES (MICHIGAN OAKS & AUTUMN MAPLES)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3623, roughness: 0.94 });
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: 0x2b6830, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: 0x3b7d34, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: 0xc86a19, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.82 }),
  ];

  function addTree(tx, tz, scale = 1, baseY = 0) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.5 * scale, 3.8 * scale, 8), trunkMat);
    trunk.position.y = 1.9 * scale;
    g.add(trunk);

    const mat = canopyMats[Math.abs(Math.round(tx * 3 + tz * 7)) % canopyMats.length];
    const mainCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.55 * scale, 1), mat);
    mainCrown.position.y = 5.1 * scale;
    mainCrown.castShadow = true;
    g.add(mainCrown);

    const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.75 * scale, 1), mat);
    sub1.position.set(1.2 * scale, 4.4 * scale, 0.7 * scale);
    g.add(sub1);

    const sub2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65 * scale, 1), mat);
    sub2.position.set(-1.1 * scale, 4.6 * scale, -0.8 * scale);
    g.add(sub2);

    g.position.set(tx, baseY, tz);
    worldGroup.add(g);
  }

  const diagTrees = [
    [42, 22], [80, 22], [42, 92], [80, 92], [40, 58], [82, 58],
    [104, -46], [-15, 76], [104, 175], [-18, 175],
    [-148, -168], [-93, -161], [-36, -157], [-148, -242],
  ];
  for (const [tx, tz] of diagTrees) addTree(tx, tz, 1.15);

  // EXPANDED NICHOLS ARBORETUM ("THE ARB") — PEONY GARDEN, TRAILS, HILLS, AMPHITHEATER & FOREST!
  buildNicholsArboretumExpansion3D(worldGroup, makeLabelTexture);

  for (let tx = 265; tx <= 418; tx += 22) {
    for (let tz = -225; tz <= 225; tz += 24) {
      if (Math.hypot(tx - 295, tz - 45) < 28) continue;   // Arb Overlook Gazebo
      if (Math.hypot(tx - 282, tz - (-72)) < 30) continue; // Peony Garden
      if (Math.hypot(tx - 348, tz - 122) < 32) continue;   // Dow Prairie & Amphitheater
      addTree(tx + ((tz % 7) - 3), tz + ((tx % 5) - 2), 1.25);
    }
  }

  // Arb Overlook Stone Pavilion at (298, 45)
  const gazebo = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.6, 0.7, 8), ARCH_MATS.limestoneLight);
  gazebo.position.set(298, 0.35, 45);
  worldGroup.add(gazebo);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 8), ARCH_MATS.limestoneLight);
    pCol.position.set(298 + Math.cos(ang) * 7.8, 3.0, 45 + Math.sin(ang) * 7.8);
    worldGroup.add(pCol);
  }
  const gazRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 4.6, 8), ARCH_MATS.copperPatina);
  gazRoof.position.set(298, 7.8, 45);
  worldGroup.add(gazRoof);

  for (let tx = -260; tx <= 400; tx += 36) {
    if (Math.abs(tx - (-110)) < 22 || Math.abs(tx - 240) < 22) continue;
    const skipNorthBank = (tx > -68 && tx < 40) || (tx > 258 && tx < 328);
    if (!skipNorthBank) addTree(tx, RIVER_Z - 44, 1.1);
    const skipSouthBank = (tx > -46 && tx < 10) || (tx > 316 && tx < 340);
    if (!skipSouthBank) addTree(tx, RIVER_Z + 44, 1.1);
  }

  // 10. TEN UNIQUE STUNT JUMP RAMPS ACROSS ANN ARBOR (With GTA Slow-Motion Cinematic Camera!)
  const rampMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.32, metalness: 0.45 });
  const chevronMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  function addStuntRamp(id, x, z, dirX, dirZ, label, boostVy = 18.8) {
    const group = new THREE.Group();
    const wedge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.85, 9.6), rampMat);
    wedge.rotation.x = -0.25;
    wedge.position.y = 0.72;
    group.add(wedge);
    for (const sx of [-3.5, 3.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.25, 9.6), sprayMat);
      rail.rotation.x = -0.25;
      rail.position.set(sx, 0.92, 0);
      group.add(rail);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 0.7), chevronMat);
    strip.position.set(0, 1.88, 4.1);
    group.add(strip);

    group.position.set(x, 0, z);
    group.rotation.y = Math.atan2(dirX, dirZ);
    worldGroup.add(group);

    ramps.push({ id, x, z, radius: 5.5, dirX, dirZ, boostVy, label });
  }

  addStuntRamp('stunt_1',  60,   68,   0, -1, "Diag Bronze Block 'M' Launch");
  addStuntRamp('stunt_2',  -135, 348,  0, -1, 'Big House 50-Yard Goalpost Launch');
  addStuntRamp('stunt_3',  85,   -396, 0, -1, 'Lurie Bell Tower Spire Launch');
  addStuntRamp('stunt_4',  -72,  -242, 0,  1, 'Kerrytown Depot Riverside Jump');
  addStuntRamp('stunt_5',  18,   -256, 0, -1, 'Huron River Jump to North Campus', 29.5);
  addStuntRamp('stunt_6',  -57,  36,   0, -1, 'Maynard & Nickels Courtyard Launch');
  addStuntRamp('stunt_7',  148,  -140, 0,  1, 'Michigan Medicine Loading Dock Launch');
  addStuntRamp('stunt_8',  355,  -356, 1,  0, 'Huron Towers Bluff Megajump');
  addStuntRamp('stunt_9',  296,  18,   0,  1, 'Nichols Arboretum Overlook Jump');
  addStuntRamp('stunt_10', -166, -54,  0, -1, 'Downtown Courthouse Alley Jump');

  // 11. DESTRUCTIBLE STREETLIGHTS, FIRE HYDRANTS & CONES ON RAISED SIDEWALKS
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff5a00, roughness: 0.55 });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.35 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.32 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff5cc });

  function addProp(x, z, kind, baseY = SIDEWALK_HEIGHT) {
    const g = new THREE.Group();
    if (kind === 'lamp') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 6.8, 8), poleMat);
      pole.position.y = 3.4;
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.14), poleMat);
      arm.position.set(-0.75, 6.75, 0);
      g.add(arm);
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.16, 0.34), bulbMat);
      fixture.position.set(-1.45, 6.66, 0);
      g.add(fixture);
    } else if (kind === 'hydrant') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.95, 8), hydrantMat);
      body.position.y = 0.48;
      g.add(body);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), hydrantMat);
      cap.position.y = 0.98;
      g.add(cap);
    } else {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.3, 8), coneMat);
      cone.position.y = 0.65;
      g.add(cone);
    }
    g.position.set(x, baseY, z);
    worldGroup.add(g);
    props.push({
      mesh: g,
      x, z, baseY,
      vx: 0, vy: 0, vz: 0,
      knocked: false,
      timer: 0,
      origX: x, origZ: z,
    });
  }

  for (let z = -190; z <= 220; z += 36) {
    if (Math.abs(z - (-120)) < 14 || Math.abs(z - (-30)) < 14 || Math.abs(z - 60) < 14 || Math.abs(z - 145) < 14) continue;
    addProp(-211.0, z, 'lamp', SIDEWALK_HEIGHT);
    addProp(-9.0, z, 'lamp', SIDEWALK_HEIGHT);
    if (z % 72 === 0) addProp(-211.0, z + 9, 'hydrant', SIDEWALK_HEIGHT);
  }
  for (let i = 0; i < 12; i++) {
    addProp(-118 + (i % 4) * 3.5, 255 + Math.floor(i / 4) * 3.5, 'cone', 0);
  }

  return {
    worldGroup,
    colliders,
    mapBuildings,
    props,
    ramps,
    update(t, dt) {
      for (const a of animated) a.update(t, dt);
      for (const p of props) {
        if (!p.knocked) continue;
        p.timer += dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 26 * dt;
        if (p.mesh.position.y > 0.25) {
          p.mesh.rotation.x += 5 * dt;
          p.mesh.rotation.z += 4 * dt;
        } else {
          p.mesh.position.y = 0.25;
          p.vx *= 0.85;
          p.vz *= 0.85;
          p.vy = 0;
        }
        if (p.timer > 12) {
          p.knocked = false;
          p.timer = 0;
          p.mesh.position.set(p.origX, p.baseY, p.origZ);
          p.mesh.rotation.set(0, 0, 0);
        }
      }
    },
  };
}
