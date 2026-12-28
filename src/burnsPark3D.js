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
import { SIDEWALK_HEIGHT } from './worldData.js';
import { createTiledPbrMaterial } from './pbrTextures.js';

// Shared architectural & residential materials for South University & Burns Park
const SOUTH_U_RED_BRICK = getMasonryMaterial('#7e2f24', '#4e1a13', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_DARK_BRICK = getMasonryMaterial('#532e25', '#321a14', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_BUFF_BRICK = getMasonryMaterial('#c5aa88', '#957b5b', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_TERRA_BRICK = getMasonryMaterial('#9a4731', '#652a1b', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_PLUM_BRICK = getMasonryMaterial('#4c2638', '#2c1320', { style: 'brick', repeatX: 3, repeatY: 3 });
const PAVILION_FIELDSTONE = getMasonryMaterial('#7d7265', '#4c443b', { style: 'limestone', repeatX: 3, repeatY: 2 });

// Curated Burns Park residential siding & masonry palettes (reused across all homes for crisp FPS)
// Indices 0..7 are painted clapboard palettes; 8..9 are heritage dark/red brick masonry palettes
const HOUSE_WALL_PALETTE = [
  getMasonryMaterial('#638264', '#466147', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 0: Ann Arbor Sage Green
  getMasonryMaterial('#52718f', '#38516b', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 1: Historic Dusty Slate Blue
  getMasonryMaterial('#d4a63e', '#9e7820', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 2: Heritage Mustard Yellow
  getMasonryMaterial('#b45339', '#803622', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 3: Warm Terracotta Clapboard
  getMasonryMaterial('#722938', '#4b1723', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 4: Victorian Burgundy / Plum
  getMasonryMaterial('#66717e', '#47505b', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 5: Pewter Slate Gray
  getMasonryMaterial('#e6ddc4', '#bfb498', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 6: Warm Cream / Buttercream
  getMasonryMaterial('#38666d', '#23444a', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // 7: Queen Anne Peacock Teal
  getMasonryMaterial('#542921', '#331611', { style: 'brick',     repeatX: 2, repeatY: 2 }), // 8: Dark Heritage Brick
  getMasonryMaterial('#883728', '#571f15', { style: 'brick',     repeatX: 2, repeatY: 2 }), // 9: Classic Burns Park Red Brick
];

const HOUSE_ROOF_PALETTE = [
  getMasonryMaterial('#262e3a', '#161b23', { style: 'shingle', repeatX: 3, repeatY: 3 }), // Charcoal Slate Shingle
  getMasonryMaterial('#4e3a2e', '#30221a', { style: 'shingle', repeatX: 3, repeatY: 3 }), // Weathered Cedar Shingle
  getMasonryMaterial('#273e34', '#16261f', { style: 'shingle', repeatX: 3, repeatY: 3 }), // Historic Forest Green Shingle
  getMasonryMaterial('#58302a', '#361b17', { style: 'shingle', repeatX: 3, repeatY: 3 }), // Russet Burgundy Shingle
  getMasonryMaterial('#464c54', '#2a2e34', { style: 'shingle', repeatX: 3, repeatY: 3 }), // Driftwood Gray Shingle
];

const HOUSE_TRIM_PALETTE = [
  new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.58 }), // Crisp Heritage White Trim
  new THREE.MeshStandardMaterial({ color: 0xede2c8, roughness: 0.62 }), // Warm Cream Trim
  new THREE.MeshStandardMaterial({ color: 0xd9cdb4, roughness: 0.64 }), // Soft Sand / Limestone Trim
];

const SHUTTER_PALETTE = [
  new THREE.MeshStandardMaterial({ color: 0x163a2d, roughness: 0.62 }), // Forest Green
  new THREE.MeshStandardMaterial({ color: 0x162542, roughness: 0.62 }), // Michigan Navy
  new THREE.MeshStandardMaterial({ color: 0x5c1d22, roughness: 0.62 }), // Deep Burgundy
  new THREE.MeshStandardMaterial({ color: 0x1c2128, roughness: 0.62 }), // Matte Wrought Black
  new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.64 }), // Espresso Walnut
];

const TUDOR_STUCCO_MAT = ARCH_MATS.stuccoWarm;
const TUDOR_TIMBER_MAT = new THREE.MeshStandardMaterial({ color: 0x362014, roughness: 0.78 });
const TRIM_WHITE_MAT = HOUSE_TRIM_PALETTE[0];
const PORCH_WOOD_MAT = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.76 });
const FOUNDATION_MAT = new THREE.MeshStandardMaterial({ color: 0x686b73, roughness: 0.92 });
const DRIVEWAY_MAT = createTiledPbrMaterial('concrete', {
  width: 4,
  depth: 16,
  tileMeters: 5,
  tintHex: 0xd9dce2,
  roughness: 0.9,
  metalness: 0.03,
  normalScale: 0.55,
});
const BRICK_WALK_MAT = getMasonryMaterial('#8d4131', '#5a2419', { style: 'brick', repeatX: 2, repeatY: 6 });
const HEDGE_MAT = new THREE.MeshStandardMaterial({ color: 0x245629, roughness: 0.88 });
const SHRUB_FLOWER_MAT = new THREE.MeshStandardMaterial({ color: 0x356938, roughness: 0.86 });
const FENCE_CEDAR_MAT = new THREE.MeshStandardMaterial({ color: 0x8b6743, roughness: 0.82 });
const PICKET_WHITE_MAT = new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.72 });
const GARAGE_DOOR_MAT = new THREE.MeshStandardMaterial({ color: 0xebe8df, roughness: 0.62 });

// Shared twilight/night dynamic glowing materials across Burns Park homes (updated in 1 callback!)
const HOUSE_PORCH_LIGHT_MAT = new THREE.MeshStandardMaterial({
  color: 0xfff3be,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.55,
  roughness: 0.18,
});
const HOUSE_WARM_WIN_MAT = new THREE.MeshStandardMaterial({
  color: 0xffe2a8,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.32,
  roughness: 0.15,
  metalness: 0.38,
});
const HOUSE_DIM_WIN_MAT = new THREE.MeshStandardMaterial({
  color: 0x1d344b,
  emissive: 0xd97706,
  emissiveIntensity: 0.08,
  roughness: 0.12,
  metalness: 0.62,
});

const TRUNK_MAT = new THREE.MeshStandardMaterial({ color: 0x4e3523, roughness: 0.94 });
const CANOPY_MATS = [
  new THREE.MeshStandardMaterial({ color: 0x2c6b31, roughness: 0.84 }),
  new THREE.MeshStandardMaterial({ color: 0x3b8036, roughness: 0.84 }),
  new THREE.MeshStandardMaterial({ color: 0xc96b1a, roughness: 0.82 }),
  new THREE.MeshStandardMaterial({ color: 0xa63326, roughness: 0.82 }),
  new THREE.MeshStandardMaterial({ color: 0x4b8739, roughness: 0.85 }),
];

// Create a glowing neon sign canvas texture (used for Charley's, Rendezvous, Brown Jug, Rick's, Boba/Ramen)
function makeNeonSignMaterial(title, {
  subText = '',
  bg = '#0b1020',
  neonHex = '#ffcb05',
  accentHex = '#38bdf8',
  borderHex = null,
  vertical = false,
  width = 512,
  height = 160,
} = {}) {
  const W = vertical ? 192 : width;
  const H = vertical ? 640 : height;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = borderHex || neonHex;
  ctx.lineWidth = vertical ? 8 : 7;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (vertical) {
    const chars = title.replace(/\s+/g, '').split('');
    const step = (H - 72) / Math.max(1, chars.length);
    const fontSize = Math.min(72, Math.max(36, Math.round(step * 0.84)));
    ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
    for (let i = 0; i < chars.length; i++) {
      const cy = 44 + step * (i + 0.5);
      ctx.lineWidth = 8;
      ctx.strokeStyle = accentHex;
      ctx.strokeText(chars[i], W / 2, cy);
      ctx.fillStyle = neonHex;
      ctx.fillText(chars[i], W / 2, cy);
    }
  } else {
    const fontSize = title.length > 22 ? 34 : title.length > 15 ? 42 : 52;
    ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = accentHex;
    ctx.strokeText(title, W / 2, subText ? H * 0.4 : H * 0.52);
    ctx.fillStyle = neonHex;
    ctx.fillText(title, W / 2, subText ? H * 0.4 : H * 0.52);

    if (subText) {
      ctx.font = '800 22px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(subText, W / 2, H * 0.77);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.15,
  });
}

function addSignBox(parent, mat, { x = 0, y = 4.6, z = 0, rotY = 0, w = 10, h = 2.0, depth = 0.32 } = {}) {
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, h + 0.28, depth), ARCH_MATS.graniteDark);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  front.position.z = depth * 0.5 + 0.02;
  rig.add(back, front);
  parent.add(rig);
  return rig;
}

function addBladeSign(parent, mat, { x = 0, y = 7.2, z = 0, rotY = 0, w = 1.45, h = 4.8, thick = 0.28 } = {}) {
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(thick, h, w),
    [mat, mat, ARCH_MATS.darkIron, ARCH_MATS.darkIron, ARCH_MATS.darkIron, ARCH_MATS.darkIron]
  );
  // Mounting brackets back to wall
  for (const by of [-h * 0.34, h * 0.34]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, w + 0.9), ARCH_MATS.darkIron);
    strut.position.set(0, by, -0.45);
    rig.add(strut);
  }
  rig.add(body);
  parent.add(rig);
  return rig;
}

function addPatioTableSet(parent, x, y, z, umbrellaHex = 0x15803d) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.85, 6), ARCH_MATS.darkIron);
  pole.position.y = 0.42;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12), PORCH_WOOD_MAT);
  top.position.y = 0.86;
  g.add(pole, top);

  for (const ang of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.42), ARCH_MATS.darkIron);
    chair.position.set(Math.cos(ang) * 0.92, 0.28, Math.sin(ang) * 0.92);
    g.add(chair);
  }

  if (umbrellaHex !== null) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 2.35, 6), ARCH_MATS.steelMullion);
    shaft.position.y = 1.25;
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.38, 0.56, 8),
      new THREE.MeshStandardMaterial({ color: umbrellaHex, roughness: 0.72 })
    );
    canopy.position.y = 2.48;
    canopy.castShadow = false;
    g.add(shaft, canopy);
  }

  parent.add(g);
}

function addBistroStringLights(parent, points, y, bulbMat) {
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, z1] = points[i];
    const [x2, z2] = points[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const wire = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, len), ARCH_MATS.darkIron);
    wire.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
    wire.rotation.y = Math.atan2(dx, dz);
    parent.add(wire);

    const bulbs = Math.max(3, Math.round(len / 1.45));
    for (let b = 1; b < bulbs; b++) {
      const t = b / bulbs;
      const sag = Math.sin(t * Math.PI) * 0.22;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bulbMat);
      bulb.position.set(x1 + dx * t, y - 0.1 - sag, z1 + dz * t);
      parent.add(bulb);
    }
  }
}

function addShadeTree(parent, tx, tz, scale = 1.0, baseY = 0, registerCircleCollider = null) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.46 * scale, 3.6 * scale, 7),
    TRUNK_MAT
  );
  trunk.position.y = 1.8 * scale;
  trunk.castShadow = false;
  g.add(trunk);

  const idx = Math.abs(Math.round(tx * 5 + tz * 11)) % CANOPY_MATS.length;
  const mat = CANOPY_MATS[idx];
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.45 * scale, 1), mat);
  crown.position.y = 4.8 * scale;
  crown.castShadow = false;
  g.add(crown);

  const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65 * scale, 1), mat);
  sub1.position.set(1.15 * scale, 4.2 * scale, 0.65 * scale);
  const sub2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 1), mat);
  sub2.position.set(-1.05 * scale, 4.35 * scale, -0.75 * scale);
  g.add(sub1, sub2);

  g.position.set(tx, baseY, tz);
  parent.add(g);
  if (registerCircleCollider) {
    const trunkR = Math.max(0.36, Math.min(0.62, 0.44 * scale));
    registerCircleCollider(tx, tz, trunkR, 'Shade Tree', { height: baseY + 6.8 * scale, kind: 'tree' });
  }
  return g;
}

function addBikeRackWithBikes(parent, x, z, rotY = 0, baseY = SIDEWALK_HEIGHT) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.rotation.y = rotY;

  const railMat = ARCH_MATS.steelMullion;
  const baseBar = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.55), railMat);
  baseBar.position.y = 0.03;
  g.add(baseBar);

  // 4 classic Ann Arbor inverted-U steel bike hoops
  for (let i = -1.2; i <= 1.25; i += 0.8) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 12, Math.PI), railMat);
    hoop.position.set(i, 0.52, 0);
    hoop.rotation.y = Math.PI / 2;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 6), railMat);
    legL.position.set(i, 0.26, -0.32);
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.52, 6), railMat);
    legR.position.set(i, 0.26, 0.32);
    g.add(hoop, legL, legR);
  }

  // 2 parked 3D student bicycles locked to the rack
  const bikeColors = [0xffcb05, 0x0ea5e9, 0xef4444, 0x22c55e];
  for (let b = 0; b < 2; b++) {
    const bx = -0.75 + b * 1.5;
    const frameMat = new THREE.MeshStandardMaterial({
      color: bikeColors[Math.abs(Math.round(x + z + b)) % bikeColors.length],
      roughness: 0.35,
      metalness: 0.55,
    });
    const bike = new THREE.Group();
    bike.position.set(bx, 0, 0.1);
    bike.rotation.z = b === 0 ? 0.08 : -0.07;

    for (const wz of [-0.46, 0.46]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 12), ARCH_MATS.darkIron);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(0, 0.32, wz);
      bike.add(wheel);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.9), frameMat);
    bar.position.set(0, 0.62, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), frameMat);
    stem.position.set(0, 0.66, 0.42);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), ARCH_MATS.darkIron);
    handle.position.set(0, 0.9, 0.42);
    bike.add(bar, stem, handle);
    g.add(bike);
  }

  parent.add(g);
}

// Register a world-space AABB collider & minimap rectangle for a rotated cardinal box
function registerCardinalBox(colliders, mapBuildings, cx, cz, w, d, h, rotY, label, color) {
  const swap = Math.abs(Math.sin(rotY)) > 0.7;
  const bw = swap ? d : w;
  const bd = swap ? w : d;
  colliders.push({
    minX: cx - bw / 2,
    maxX: cx + bw / 2,
    minZ: cz - bd / 2,
    maxZ: cz + bd / 2,
    height: h + 3,
    label,
  });
  mapBuildings.push({ x: cx, z: cz, w: bw, d: bd, color, label });
}

// ============================================================================
// 1. SOUTH UNIVERSITY (SOUTH U) CORRIDOR LANDMARKS
// ============================================================================

// A. GOOD TIME CHARLEY'S (1140 South University Ave — Corner Tavern, Patio Deck, Iron Railing & String Lights!)
export function buildGoodTimeCharleys3D(makeSign, animatedList) {
  const g = new THREE.Group();
  const w = 14;
  const d = 24;
  const h = 11.5;

  const warmTavernGlass = new THREE.MeshStandardMaterial({
    color: 0xffdfa2,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.35,
  });

  const mainBody = build3DArchitecturalWing({
    w,
    d,
    h,
    wallMat: SOUTH_U_DARK_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: warmTavernGlass,
    baysX: 3,
    baysZ: 5,
    stories: 2,
    groundHeight: 4.1,
    hasStorefront: true,
    awningColor: 0x14532d,
    awningFaces: ['north', 'west'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(mainBody);

  // Iconic North (South U) & West (East U) illuminated marquees + vertical neon corner blade sign
  const mainSignMat = makeNeonSignMaterial("GOOD TIME CHARLEY'S", {
    subText: 'EST. 1979 • COUNTLESS FISHBOWLS • PATIO',
    bg: '#082517',
    neonHex: '#fde047',
    accentHex: '#22c55e',
    borderHex: '#ffcb05',
  });
  addSignBox(g, mainSignMat, { x: 0, y: 4.95, z: -d / 2 - 0.34, rotY: Math.PI, w: 12.2, h: 2.0 });

  const sideSignMat = makeNeonSignMaterial("CHARLEY'S SOUTH U", {
    subText: 'CORNER BAR & OUTDOOR DECK',
    bg: '#082517',
    neonHex: '#4ade80',
    accentHex: '#f59e0b',
    borderHex: '#4ade80',
  });
  addSignBox(g, sideSignMat, { x: -w / 2 - 0.34, y: 4.95, z: -2.0, rotY: -Math.PI / 2, w: 13.5, h: 1.9 });

  const bladeMat = makeNeonSignMaterial('CHARLEYS', {
    bg: '#062014',
    neonHex: '#ffcb05',
    accentHex: '#22c55e',
    borderHex: '#4ade80',
    vertical: true,
  });
  addBladeSign(g, bladeMat, { x: -w / 2 - 0.85, y: 7.9, z: -d / 2 + 0.5, rotY: Math.PI / 4, w: 1.35, h: 4.9 });

  // Elevated Outdoor Wooden Corner Patio Deck (North along South U: z = -12..-14.6, clean of sidewalk Z=158.4!)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.34, 2.8), PORCH_WOOD_MAT);
  deck.position.set(0.2, 0.22, -d / 2 - 1.45);
  deck.receiveShadow = true;
  g.add(deck);

  // Wrought-iron patio railing + brick corner piers along North patio edge
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.08, 0.08), ARCH_MATS.darkIron);
  railTop.position.set(0.2, 1.25, -d / 2 - 2.75);
  const railMid = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.06, 0.06), ARCH_MATS.darkIron);
  railMid.position.set(0.2, 0.78, -d / 2 - 2.75);
  g.add(railTop, railMid);

  for (const px of [-6.3, -2.1, 2.1, 6.7]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.15, 0.45), SOUTH_U_DARK_BRICK);
    pier.position.set(px, 0.78, -d / 2 - 2.75);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.1, 6), ARCH_MATS.darkIron);
    post.position.set(px, 2.3, -d / 2 - 2.75);
    g.add(pier, post);
  }
  for (const sx of [-6.3, 6.7]) {
    const endRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.7), ARCH_MATS.darkIron);
    endRail.position.set(sx, 1.25, -d / 2 - 1.4);
    g.add(endRail);
  }

  // Patio Tables & Umbrellas on Charley's famous deck
  addPatioTableSet(g, -4.1, 0.39, -d / 2 - 1.45, 0x15803d);
  addPatioTableSet(g, 0.2, 0.39, -d / 2 - 1.45, 0xd97706);
  addPatioTableSet(g, 4.4, 0.39, -d / 2 - 1.45, 0x00274c);

  // Festive Warm Bistro String Lights overhead across Charley's Patio
  const stringBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  addBistroStringLights(
    g,
    [[-6.3, -d / 2 - 2.75], [-2.1, -d / 2 - 2.75], [2.1, -d / 2 - 2.75], [6.7, -d / 2 - 2.75]],
    3.75,
    stringBulbMat
  );
  addBistroStringLights(
    g,
    [[-6.3, -d / 2 - 2.75], [-4.0, -d / 2 - 0.1], [0.2, -d / 2 - 2.75], [4.2, -d / 2 - 0.1], [6.7, -d / 2 - 2.75]],
    3.65,
    stringBulbMat
  );

  if (animatedList) {
    animatedList.push({
      update(t, _dt, nightFactor = 0.25) {
        const pulse = 0.92 + Math.sin(t * 2.8) * 0.08;
        mainSignMat.emissiveIntensity = (0.58 + nightFactor * 0.72) * pulse;
        sideSignMat.emissiveIntensity = (0.55 + nightFactor * 0.7) * pulse;
        bladeMat.emissiveIntensity = (0.64 + nightFactor * 0.78) * pulse;
        stringBulbMat.emissiveIntensity = 0.55 + nightFactor * 1.15;
        warmTavernGlass.emissiveIntensity = 0.28 + nightFactor * 0.65;
      },
    });
  }

  return g;
}

// B. RENDEZVOUS HOOKAH LOUNGE + SOUTH U BOBA / RAMEN & ESPRESSO BLOCK (East of Pizza House, facing South U!)
export function buildRendezvousAndSouthUStrip3D(makeSign, animatedList) {
  const g = new THREE.Group();
  const totalW = 32;
  const d = 20;

  const hookahGlassMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: 0xd946ef,
    emissiveIntensity: 0.36,
    roughness: 0.16,
    metalness: 0.38,
  });
  const cafeGlassMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.38,
    roughness: 0.15,
    metalness: 0.38,
  });

  // WEST HALF (x = -8, w = 16): RENDEZVOUS HOOKAH LOUNGE — Nostalgic Throwback Ann Arbor Lounge + Apartments Above!
  const rendezvousWing = build3DArchitecturalWing({
    w: 16,
    d,
    h: 13.5,
    wallMat: SOUTH_U_PLUM_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 4,
    baysZ: 4,
    stories: 2,
    groundHeight: 4.3,
    hasStorefront: true,
    awningColor: 0x6b1235,
    awningFaces: ['north'],
    archedTopWindows: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  rendezvousWing.position.set(-8, 0, 0);
  g.add(rendezvousWing);

  // Arched backlit lounge facade accent windows & cozy brass lanterns on Rendezvous north facade
  for (const wx of [-12.2, -8.0, -3.8]) {
    const glowPane = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 0.24), hookahGlassMat);
    glowPane.position.set(wx, 2.1, -d / 2 - 0.05);
    g.add(glowPane);

    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.12, 0.45, 6),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf97316, emissiveIntensity: 0.9 })
    );
    lantern.position.set(wx, 3.55, -d / 2 - 1.1);
    g.add(lantern);
  }

  // Nostalgic Neon Marquee & Vertical Blade Sign for Rendezvous Hookah Lounge
  const rendezSignMat = makeNeonSignMaterial('RENDEZVOUS', {
    subText: 'HOOKAH LOUNGE • MINT TEA • SOUTH U THROWBACK',
    bg: '#1c0924',
    neonHex: '#f472b6',
    accentHex: '#f59e0b',
    borderHex: '#38bdf8',
  });
  addSignBox(g, rendezSignMat, { x: -8, y: 5.05, z: -d / 2 - 0.34, rotY: Math.PI, w: 14.2, h: 2.1 });

  const rendezBladeMat = makeNeonSignMaterial('HOOKAH', {
    bg: '#1c0924',
    neonHex: '#38bdf8',
    accentHex: '#ec4899',
    borderHex: '#f472b6',
    vertical: true,
  });
  addBladeSign(g, rendezBladeMat, { x: -15.4, y: 8.6, z: -d / 2 - 0.9, rotY: Math.PI, w: 1.25, h: 4.5 });

  // Cozy cushioned outdoor lounge bench & low Moroccan tea table in front of Rendezvous
  const benchBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.52, 0.95), ARCH_MATS.mahoganyWood);
  benchBase.position.set(-11.2, 0.36, -d / 2 - 1.35);
  const cushion = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.18, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x9d174d, roughness: 0.85 })
  );
  cushion.position.set(-11.2, 0.68, -d / 2 - 1.35);
  const teaTable = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.55, 0.55, 10), ARCH_MATS.brassGold);
  teaTable.position.set(-11.2, 0.36, -d / 2 - 2.65);
  g.add(benchBase, cushion, teaTable);

  // EAST HALF (x = +8, w = 16): SOUTH U RAMEN, BOBA TEA & ESPRESSO + STUDENT APARTMENTS ABOVE!
  const bobaWing = build3DArchitecturalWing({
    w: 16,
    d,
    h: 12.6,
    wallMat: SOUTH_U_BUFF_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: cafeGlassMat,
    baysX: 4,
    baysZ: 4,
    stories: 2,
    groundHeight: 4.2,
    hasStorefront: true,
    awningColor: 0x0f766e,
    awningFaces: ['north', 'east'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  bobaWing.position.set(8, 0, 0);
  g.add(bobaWing);

  // Juliet balconies on 2nd & 3rd floor student apartments above retail
  for (const bx of [3.5, 8.0, 12.5]) {
    for (const by of [6.4, 9.6]) {
      const balc = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.88, 0.45), ARCH_MATS.darkIron);
      balc.position.set(bx, by, -d / 2 - 0.25);
      g.add(balc);
    }
  }

  const bobaSignMat = makeNeonSignMaterial('SOUTH U RAMEN & BOBA', {
    subText: 'ESPRESSO BAR • BUBBLE TEA • LATE NIGHT NOODLES',
    bg: '#082c30',
    neonHex: '#5eead4',
    accentHex: '#f59e0b',
    borderHex: '#2dd4bf',
  });
  addSignBox(g, bobaSignMat, { x: 8, y: 5.0, z: -d / 2 - 0.34, rotY: Math.PI, w: 14.2, h: 2.0 });

  const ramenBladeMat = makeNeonSignMaterial('RAMEN', {
    bg: '#082c30',
    neonHex: '#fde047',
    accentHex: '#14b8a6',
    borderHex: '#5eead4',
    vertical: true,
  });
  addBladeSign(g, ramenBladeMat, { x: totalW / 2 + 0.65, y: 8.2, z: -d / 2 + 1.5, rotY: Math.PI / 2, w: 1.25, h: 4.3 });

  // Sidewalk café bistro tables outside Boba & Espresso
  addPatioTableSet(g, 5.2, 0.14, -d / 2 - 2.1, 0x0f766e);
  addPatioTableSet(g, 10.8, 0.14, -d / 2 - 2.1, 0xf59e0b);

  if (animatedList) {
    animatedList.push({
      update(t, _dt, nightFactor = 0.25) {
        const wave = 0.9 + Math.sin(t * 2.1 + 1.1) * 0.1;
        rendezSignMat.emissiveIntensity = (0.64 + nightFactor * 0.82) * wave;
        rendezBladeMat.emissiveIntensity = (0.68 + nightFactor * 0.85) * wave;
        bobaSignMat.emissiveIntensity = 0.56 + nightFactor * 0.72;
        ramenBladeMat.emissiveIntensity = 0.6 + nightFactor * 0.75;
        hookahGlassMat.emissiveIntensity = (0.28 + nightFactor * 0.62) * wave;
        cafeGlassMat.emissiveIntensity = 0.24 + nightFactor * 0.55;
      },
    });
  }

  return g;
}

// C. THE BROWN JUG (1204 South University Ave — Historic Ann Arbor Corner Pub & Apartments!)
export function buildBrownJug3D(makeSign, animatedList) {
  const g = new THREE.Group();
  const w = 22;
  const d = 20;
  const h = 12.5;

  const wing = build3DArchitecturalWing({
    w,
    d,
    h,
    wallMat: SOUTH_U_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 5,
    baysZ: 4,
    stories: 2,
    groundHeight: 4.2,
    hasStorefront: true,
    awningColor: 0x00274c,
    awningFaces: ['south'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  // Iconic Brown Jug Maize-and-Blue Marquee & Vertical "THE JUG" Neon Blade Sign
  const jugSignMat = makeNeonSignMaterial('THE BROWN JUG', {
    subText: 'ANN ARBOR TRADITION SINCE 1936 • PIZZA & PUB',
    bg: '#002244',
    neonHex: '#ffcb05',
    accentHex: '#b45309',
    borderHex: '#ffcb05',
  });
  addSignBox(g, jugSignMat, { x: 0, y: 5.05, z: d / 2 + 0.34, rotY: 0, w: 16.8, h: 2.2 });

  const jugBladeMat = makeNeonSignMaterial('THEJUG', {
    bg: '#002244',
    neonHex: '#ffcb05',
    accentHex: '#f59e0b',
    borderHex: '#ffcb05',
    vertical: true,
  });
  addBladeSign(g, jugBladeMat, { x: -w / 2 + 0.8, y: 8.6, z: d / 2 + 0.85, rotY: 0, w: 1.35, h: 4.8 });

  // Front Pub Patio facing South U (z = +10..+13.4, world Z = 124..127.4 — clear of sidewalk Z = 131.6!)
  const patioSlab = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.22, 3.2), ARCH_MATS.limestone);
  patioSlab.position.set(0, 0.14, d / 2 + 1.65);
  patioSlab.receiveShadow = true;
  g.add(patioSlab);

  const frontRail = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.08, 0.08), ARCH_MATS.darkIron);
  frontRail.position.set(0, 1.15, d / 2 + 3.15);
  g.add(frontRail);
  for (let rx = -9.5; rx <= 9.6; rx += 3.8) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.15, 6), ARCH_MATS.darkIron);
    post.position.set(rx, 0.62, d / 2 + 3.15);
    g.add(post);
  }

  addPatioTableSet(g, -6.2, 0.25, d / 2 + 1.65, 0x00274c);
  addPatioTableSet(g, 0.0, 0.25, d / 2 + 1.65, 0xd97706);
  addPatioTableSet(g, 6.2, 0.25, d / 2 + 1.65, 0x00274c);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.85,
  });
  addBistroStringLights(
    g,
    [[-9.5, d / 2 + 3.1], [0, d / 2 + 0.4], [9.5, d / 2 + 3.1]],
    3.6,
    bulbMat
  );

  if (animatedList) {
    animatedList.push({
      update(t, _dt, nightFactor = 0.25) {
        const p = 0.94 + Math.sin(t * 2.4 + 0.6) * 0.06;
        jugSignMat.emissiveIntensity = (0.58 + nightFactor * 0.72) * p;
        jugBladeMat.emissiveIntensity = (0.64 + nightFactor * 0.8) * p;
        bulbMat.emissiveIntensity = 0.5 + nightFactor * 1.1;
      },
    });
  }

  return g;
}

// D. RICK'S AMERICAN CAFE (Upgraded bespoke facade at EXACT existing footprint 155, 112, 26x22x13.5 — keeps SMG at 155,127.5 clear!)
export function buildRicksAmericanCafe3D(makeSign, animatedList) {
  const g = new THREE.Group();
  const w = 26;
  const d = 22;
  const h = 13.5;

  const wing = build3DArchitecturalWing({
    w,
    d,
    h,
    wallMat: SOUTH_U_DARK_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 6,
    baysZ: 5,
    stories: 2,
    groundHeight: 4.1,
    hasStorefront: true,
    awningColor: 0x15803d,
    awningFaces: ['west', 'south'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  const ricksMainMat = makeNeonSignMaterial("RICK'S AMERICAN CAFE", {
    subText: '611 CHURCH ST • LIVE MUSIC & LATE NIGHT',
    bg: '#062014',
    neonHex: '#4ade80',
    accentHex: '#ffcb05',
    borderHex: '#4ade80',
  });
  addSignBox(g, ricksMainMat, { x: -w / 2 - 0.34, y: 5.1, z: 0, rotY: -Math.PI / 2, w: 16.5, h: 2.15 });
  addSignBox(g, ricksMainMat, { x: 0, y: 5.1, z: d / 2 + 0.34, rotY: 0, w: 17.5, h: 2.15 });

  const ricksBladeMat = makeNeonSignMaterial('RICKS', {
    bg: '#062014',
    neonHex: '#4ade80',
    accentHex: '#22c55e',
    borderHex: '#fde047',
    vertical: true,
  });
  addBladeSign(g, ricksBladeMat, { x: -w / 2 - 0.85, y: 8.8, z: d / 2 - 1.5, rotY: -Math.PI / 2, w: 1.3, h: 4.6 });

  if (animatedList) {
    animatedList.push({
      update(t, _dt, nightFactor = 0.25) {
        const p = 0.92 + Math.sin(t * 3.1) * 0.08;
        ricksMainMat.emissiveIntensity = (0.62 + nightFactor * 0.78) * p;
        ricksBladeMat.emissiveIntensity = (0.68 + nightFactor * 0.85) * p;
      },
    });
  }

  return g;
}

// E. SOUTH U GALLERIA — BUBBLE ISLAND, SADAKO SUSHI & STUDENT LOFTS (NW Corner of South U & Observatory)
export function buildSouthUGalleria3D(makeSign, animatedList) {
  const g = new THREE.Group();
  const w = 17;
  const d = 20;
  const h = 15.5;

  const wing = build3DArchitecturalWing({
    w,
    d,
    h,
    wallMat: SOUTH_U_TERRA_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 4,
    baysZ: 4,
    stories: 3,
    groundHeight: 4.2,
    hasStorefront: true,
    awningColor: 0xdb2777,
    awningFaces: ['south', 'east'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  const bobaMat = makeNeonSignMaterial('BUBBLE ISLAND & SUSHI', {
    subText: 'SOUTH U GALLERIA • BOBA TEA • CAMPUS LOFTS',
    bg: '#1e1036',
    neonHex: '#f9a8d4',
    accentHex: '#38bdf8',
    borderHex: '#ec4899',
  });
  addSignBox(g, bobaMat, { x: 0, y: 5.05, z: d / 2 + 0.34, rotY: 0, w: 14.5, h: 2.0 });

  const sideMat = makeNeonSignMaterial('SOUTH U GALLERIA', {
    subText: 'COFFEE • RAMEN • APARTMENTS',
    bg: '#0f172a',
    neonHex: '#38bdf8',
    accentHex: '#ffcb05',
    borderHex: '#38bdf8',
  });
  addSignBox(g, sideMat, { x: w / 2 + 0.34, y: 5.05, z: 0, rotY: Math.PI / 2, w: 15.0, h: 1.95 });

  // Student loft balconies on 3rd/4th floor facing South U
  for (const bx of [-4.2, 4.2]) {
    for (const by of [8.2, 11.8]) {
      const balc = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.9, 0.65), ARCH_MATS.darkIron);
      balc.position.set(bx, by, d / 2 + 0.32);
      g.add(balc);
    }
  }

  if (animatedList) {
    animatedList.push({
      update(_t, _dt, nightFactor = 0.25) {
        bobaMat.emissiveIntensity = 0.56 + nightFactor * 0.75;
        sideMat.emissiveIntensity = 0.52 + nightFactor * 0.72;
      },
    });
  }

  return g;
}

// F. SOUTH U STUDENT APARTMENT BLOCKS OVER GROUND-FLOOR RETAIL (Bagels/Coffee & Late-Night Pizzeria)
export function buildSouthUStudentBlock3D(makeSign, animatedList, {
  w = 36,
  d = 22,
  h = 19,
  wallMat = SOUTH_U_BUFF_BRICK,
  awningColor = 0x991b1b,
  signTitle = 'SOUTH U COFFEE & BAGELS',
  signSub = 'STUDENT APARTMENTS ABOVE RETAIL',
  signBg = '#1e1b4b',
  signNeon = '#fde047',
  signAccent = '#f97316',
  signFace = 'south',
} = {}) {
  const g = new THREE.Group();
  const wing = build3DArchitecturalWing({
    w,
    d,
    h,
    wallMat,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: Math.max(5, Math.round(w / 4.4)),
    baysZ: 4,
    stories: Math.max(3, Math.round((h - 4.2) / 3.6)),
    groundHeight: 4.2,
    hasStorefront: true,
    awningColor,
    awningFaces: [signFace],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(wing);

  // Projecting recessed student apartment balcony ledges along the street face
  const faceSign = signFace === 'north' ? -1 : 1;
  const numBalc = Math.max(3, Math.floor(w / 9));
  for (let i = 0; i < numBalc; i++) {
    const bx = -w * 0.36 + (i / Math.max(1, numBalc - 1)) * w * 0.72;
    for (let fy = 7.4; fy < h - 2.2; fy += 3.6) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 0.9), ARCH_MATS.limestoneLight);
      slab.position.set(bx, fy - 0.35, faceSign * (d / 2 + 0.42));
      const rail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 0.08), ARCH_MATS.darkIron);
      rail.position.set(bx, fy + 0.12, faceSign * (d / 2 + 0.84));
      g.add(slab, rail);
    }
  }

  const signMat = makeNeonSignMaterial(signTitle, {
    subText: signSub,
    bg: signBg,
    neonHex: signNeon,
    accentHex: signAccent,
    borderHex: signNeon,
  });
  addSignBox(g, signMat, {
    x: 0,
    y: 4.95,
    z: faceSign * (d / 2 + 0.34),
    rotY: signFace === 'north' ? Math.PI : 0,
    w: Math.min(w * 0.72, 20),
    h: 2.0,
  });

  if (animatedList) {
    animatedList.push({
      update(_t, _dt, nightFactor = 0.25) {
        signMat.emissiveIntensity = 0.52 + nightFactor * 0.72;
      },
    });
  }

  return g;
}

// Shared twilight/night glowing materials for South U contemporary student residential high-rises
const SOUTH_U_TOWER_LIT_MAT = new THREE.MeshStandardMaterial({
  color: 0xffe4ad,
  emissive: 0xf59e0b,
  emissiveIntensity: 0.34,
  roughness: 0.14,
  metalness: 0.42,
});
const SOUTH_U_SKYDECK_GLOW_MAT = new THREE.MeshStandardMaterial({
  color: 0xfff0c2,
  emissive: 0xfbbf24,
  emissiveIntensity: 0.58,
  roughness: 0.18,
  metalness: 0.25,
});

// F2. CONTEMPORARY SOUTH U STUDENT RESIDENTIAL HIGH-RISES (Landmark / Hub / The Nine / Zaragon / Six11-style!)
export function buildSouthUStudentHighRise3D(animatedList, {
  w = 36,
  d = 22,
  podiumH = 8.2,
  mainShaftH = 28.0,
  mainStories = 8,
  setbackH = 8.4,
  setbackStories = 2,
  setbackOffsetX = 0,
  brickMat = SOUTH_U_RED_BRICK,
  metalMat = ARCH_MATS.charcoalMetal,
  glassMat = ARCH_MATS.blueCurtainGlass,
  canopyFaces = ['south', 'north'],
  lobbyFace = 'south',
  balconyStyle = 'projecting',
  signTitle = 'THE LANDMARK • SOUTH U',
  signSub = 'RETAIL GALLERIA • STUDENT RESIDENCES • SKY LOUNGE',
  signBg = '#0f172a',
  signNeon = '#ffcb05',
  signAccent = '#38bdf8',
  signFaces = ['south'],
  bladeTitle = 'LANDMARK',
  bladeCorner = [-1, 1], // [sideX, sideZ]
  seed = 13,
} = {}) {
  const g = new THREE.Group();

  // 1. Ground-Floor + Mezzanine Glass Retail & Student Cafe Podium with Dark-Metal Canopies
  const podium = buildHighRisePodium3D({
    w,
    d,
    h: podiumH,
    podiumMat: brickMat,
    accentMat: metalMat,
    trimMat: ARCH_MATS.limestoneLight,
    lobbyGlassMat: SOUTH_U_TOWER_LIT_MAT,
    retailGlassMat: glassMat,
    canopyFaces,
    lobbyFace,
    soffitGlowMat: SOUTH_U_SKYDECK_GLOW_MAT,
  });
  g.add(podium);

  // 2. Main Student Tower Shaft mixing Warm Brick, Charcoal/Zinc Metal Panels, Recessed Glass & Stacked Balconies
  const shaftW = w - 2.8;
  const shaftD = d - 2.6;
  const mainShaft = buildHighRiseTowerShaft3D({
    w: shaftW,
    d: shaftD,
    baseY: podiumH + 0.3,
    shaftH: mainShaftH,
    stories: mainStories,
    primaryMat: metalMat,
    secondaryMat: brickMat,
    mullionMat: ARCH_MATS.steelMullion,
    glassMat,
    litWindowMat: SOUTH_U_TOWER_LIT_MAT,
    balconyDeckMat: ARCH_MATS.precastWhite,
    balconyGlassMat: ARCH_MATS.balconyGlass,
    balconyStyle,
    seed,
  });
  g.add(mainShaft);

  // 3. Stepped Upper Penthouse Setback + Terrace Guardrail
  const upperBaseY = podiumH + 0.3 + mainShaftH;
  const setbackTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(shaftW + 0.65, 0.42, shaftD + 0.65),
    ARCH_MATS.limestoneLight
  );
  setbackTerrace.position.y = upperBaseY + 0.1;
  setbackTerrace.castShadow = true;
  g.add(setbackTerrace);

  const upperW = shaftW * 0.72;
  const upperD = shaftD * 0.76;
  const upperShaft = buildHighRiseTowerShaft3D({
    w: upperW,
    d: upperD,
    baseY: upperBaseY + 0.3,
    shaftH: setbackH,
    stories: setbackStories,
    primaryMat: metalMat,
    secondaryMat: ARCH_MATS.champagneMetal,
    mullionMat: ARCH_MATS.champagneMetal,
    glassMat,
    litWindowMat: SOUTH_U_TOWER_LIT_MAT,
    balconyDeckMat: ARCH_MATS.precastWhite,
    balconyGlassMat: ARCH_MATS.balconyGlass,
    balconyStyle: 'corner_recessed',
    seed: seed + 19,
  });
  upperShaft.position.x = setbackOffsetX;
  g.add(upperShaft);

  // 4. Rooftop Amenity Sky-Terrace, Glowing Pergola, Fire-Lounge & Mechanical Penthouse
  const crownBaseY = upperBaseY + 0.3 + setbackH;
  const crown = buildHighRiseRooftopCrown3D({
    w: upperW,
    d: upperD,
    baseY: crownBaseY,
    penthouseH: 3.9,
    wallMat: metalMat,
    trimMat: ARCH_MATS.limestoneLight,
    glowMat: SOUTH_U_SKYDECK_GLOW_MAT,
    hasSkyTerrace: true,
  });
  crown.position.x = setbackOffsetX;
  g.add(crown);

  // 5. Illuminated Retail Podium Marquee Signage & Vertical Neon Corner Blade Sign
  const signMat = makeNeonSignMaterial(signTitle, {
    subText: signSub,
    bg: signBg,
    neonHex: signNeon,
    accentHex: signAccent,
    borderHex: signNeon,
  });
  for (const face of signFaces) {
    const isEW = face === 'east' || face === 'west';
    const fSign = (face === 'east' || face === 'south') ? 1 : -1;
    const span = isEW ? d : w;
    addSignBox(g, signMat, {
      x: isEW ? fSign * (w / 2 + 0.34) : 0,
      y: 5.55,
      z: isEW ? 0 : fSign * (d / 2 + 0.34),
      rotY: face === 'south' ? 0 : face === 'north' ? Math.PI : face === 'east' ? Math.PI / 2 : -Math.PI / 2,
      w: Math.min(span * 0.74, 19.5),
      h: 2.0,
    });
  }

  let bladeMat = null;
  if (bladeTitle) {
    bladeMat = makeNeonSignMaterial(bladeTitle, {
      bg: signBg,
      neonHex: signNeon,
      accentHex: signAccent,
      borderHex: signAccent,
      vertical: true,
    });
    const [bxSign, bzSign] = bladeCorner;
    addBladeSign(g, bladeMat, {
      x: bxSign * (w / 2 + 0.78),
      y: 11.2,
      z: bzSign * (d / 2 - 1.2),
      rotY: bxSign > 0 ? Math.PI / 2 : -Math.PI / 2,
      w: 1.4,
      h: 6.2,
    });
  }

  if (animatedList) {
    animatedList.push({
      update(t, _dt, nightFactor = 0.25) {
        const pulse = 0.94 + Math.sin(t * 2.2 + seed) * 0.06;
        signMat.emissiveIntensity = (0.56 + nightFactor * 0.78) * pulse;
        if (bladeMat) bladeMat.emissiveIntensity = (0.62 + nightFactor * 0.85) * pulse;
        SOUTH_U_TOWER_LIT_MAT.emissiveIntensity = 0.22 + nightFactor * 0.82;
        SOUTH_U_SKYDECK_GLOW_MAT.emissiveIntensity = 0.42 + nightFactor * 1.15;
      },
    });
  }

  return g;
}

// G. SOUTH U PEDESTRIAN BRICK STRIP, BIKE RACKS & VINTAGE GLOBE STREETLAMPS
export function buildSouthUStreetscapeDetails3D(worldGroup, animatedList, props) {
  const g = new THREE.Group();

  // Brick plaza setback aprons cleanly at y = 0.06 (zero Z-fighting with grass y=0 or sidewalk y=0.24)
  const brickStripMat = getMasonryMaterial('#8c4334', '#58251b', { style: 'brick', repeatX: 16, repeatY: 2 });
  const northApron = new THREE.Mesh(new THREE.BoxGeometry(92, 0.08, 8.0), brickStripMat);
  northApron.position.set(180, 0.04, 127.6);
  northApron.receiveShadow = true;
  const southApron = new THREE.Mesh(new THREE.BoxGeometry(92, 0.08, 7.6), brickStripMat);
  southApron.position.set(180, 0.04, 162.2);
  southApron.receiveShadow = true;
  g.add(northApron, southApron);

  // Student Bike Racks along South U (cleanly clear of Pizza House marker 168,163.5 and Rick's SMG 155,127.5!)
  addBikeRackWithBikes(g, 146.5, 156.8, 0, SIDEWALK_HEIGHT);
  addBikeRackWithBikes(g, 194.5, 156.8, 0, SIDEWALK_HEIGHT);
  addBikeRackWithBikes(g, 214.0, 156.8, 0, SIDEWALK_HEIGHT);
  addBikeRackWithBikes(g, 184.5, 133.2, 0, SIDEWALK_HEIGHT);
  addBikeRackWithBikes(g, 211.5, 133.2, 0, SIDEWALK_HEIGHT);
  addBikeRackWithBikes(g, 132.4, 174.0, Math.PI / 2, SIDEWALK_HEIGHT);

  // Vintage Cast-Iron South U Globe Lamps (destructible props along sidewalks!)
  const globeMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xfde047,
    emissiveIntensity: 0.75,
    roughness: 0.18,
  });
  const lampSpots = [
    [142, 135.2], [174, 135.2], [206, 135.2],
    [142, 154.8], [186, 154.8], [216, 154.8],
  ];
  for (const [lx, lz] of lampSpots) {
    const lamp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.65, 8), ARCH_MATS.darkIron);
    base.position.y = 0.32;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 4.1, 8), ARCH_MATS.darkIron);
    pole.position.y = 2.6;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), globeMat);
    globe.position.y = 4.82;
    lamp.add(base, pole, globe);
    lamp.position.set(lx, SIDEWALK_HEIGHT, lz);
    worldGroup.add(lamp);
    if (props) {
      props.push({
        mesh: lamp,
        x: lx,
        z: lz,
        baseY: SIDEWALK_HEIGHT,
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
        speedMult: 0.90,
        radius: 0.38,
        height: 5.0,
      });
    }
  }

  if (animatedList) {
    animatedList.push({
      update(_t, _dt, nightFactor = 0.25) {
        globeMat.emissiveIntensity = 0.45 + nightFactor * 1.15;
      },
    });
  }

  worldGroup.add(g);
}

// ============================================================================
// 2. BURNS PARK CENTERPIECE (X: 134..226, Z: 254..396)
// ============================================================================

export function buildBurnsParkPavilion3D(makeSign, animatedList) {
  const g = new THREE.Group();
  const w = 18;
  const d = 13;
  const h = 4.8;

  const warmGlass = new THREE.MeshStandardMaterial({
    color: 0xffdfa8,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.18,
  });

  // Arts-and-Crafts Fieldstone Lower Base & Timber Upper Walls
  const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), PAVILION_FIELDSTONE);
  stoneBase.position.y = 1.1;
  stoneBase.castShadow = true;
  stoneBase.receiveShadow = true;
  const upperWall = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 2.6, d - 0.3), TUDOR_STUCCO_MAT);
  upperWall.position.y = 3.5;
  upperWall.castShadow = true;
  g.add(stoneBase, upperWall);

  // Dark Timber Banding & Glowing Multi-Pane Park Windows
  const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.24, d + 0.2), TUDOR_TIMBER_MAT);
  belt.position.y = 2.25;
  g.add(belt);

  for (const wx of [-5.8, -2.0, 2.0, 5.8]) {
    for (const sz of [-1, 1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.55, 0.16), warmGlass);
      win.position.set(wx, 3.3, sz * (d / 2 - 0.08));
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.16, 0.22), TUDOR_TIMBER_MAT);
      frame.position.set(wx, 4.1, sz * (d / 2 - 0.06));
      g.add(win, frame);
    }
  }

  // Deep Overhanging Craftsman Gable Roof (ridge along X) + Tall Fieldstone Fireplace Chimney!
  const roof = createPitchedRoofMesh(w + 2.2, d + 2.4, 3.4, ARCH_MATS.slateRoof, true);
  roof.position.y = h - 0.05;
  g.add(roof);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(2.1, 8.8, 1.9), PAVILION_FIELDSTONE);
  chimney.position.set(-w / 2 + 0.2, 4.4, 0);
  chimney.castShadow = true;
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.32, 2.25), ARCH_MATS.limestoneLight);
  chimCap.position.set(-w / 2 + 0.2, 8.92, 0);
  g.add(chimney, chimCap);

  // North Covered Porch facing Central Burns Park Plaza
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.34, 2.6), ARCH_MATS.limestone);
  porchDeck.position.set(0, 0.17, -d / 2 - 1.25);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.22, 2.9), ARCH_MATS.slateRoof);
  porchRoof.position.set(0, 3.85, -d / 2 - 1.35);
  porchRoof.rotation.x = -0.14;
  g.add(porchDeck, porchRoof);

  for (const px of [-4.6, -1.6, 1.6, 4.6]) {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.4, 0.55), PAVILION_FIELDSTONE);
    colBase.position.set(px, 0.85, -d / 2 - 2.3);
    const colPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.45, 0.28), TUDOR_TIMBER_MAT);
    colPost.position.set(px, 2.65, -d / 2 - 2.3);
    g.add(colBase, colPost);
  }

  if (makeSign) {
    const tex = makeSign('BURNS PARK PAVILION', {
      bg: '#14532d',
      fg: '#fef08a',
      border: '#fef08a',
      fontSize: 38,
      subText: 'SENIOR CENTER & WARMING HOUSE • EST. 1910',
    });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.35), new THREE.MeshBasicMaterial({ map: tex }));
    board.position.set(0, 4.45, -d / 2 - 2.65);
    board.rotation.y = Math.PI;
    g.add(board);
  }

  if (animatedList) {
    animatedList.push({
      update(_t, _dt, nightFactor = 0.25) {
        warmGlass.emissiveIntensity = 0.22 + nightFactor * 0.65;
      },
    });
  }

  return g;
}

export function buildBurnsParkCenterpiece3D({
  worldGroup,
  placeLandmark3D,
  colliders,
  mapBuildings,
  animated,
  makeLabelTexture,
  props = null,
  registerCircleCollider = null,
}) {
  const park = new THREE.Group();

  // 1. Lush Manicured Burns Park Turf Apron (X: 134..226, Z: 254..396 -> 92m x 142m, y = 0.04)
  const lawnMat = createTiledPbrMaterial('grass', {
    width: 92,
    depth: 142,
    tileMeters: 14,
    tintHex: 0x3b7a3d,
    variant: 'mowed',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.5,
  });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(92, 142), lawnMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(180, 0.04, 325);
  lawn.receiveShadow = true;
  park.add(lawn);

  // 2. Paved Walking Paths & Central Plaza (y = 0.08 — completely flat, drivable & walkable!)
  const ewPathMat = createTiledPbrMaterial('concrete', {
    width: 94,
    depth: 4.6,
    tileMeters: 6,
    tintHex: 0xece8de,
    roughness: 0.88,
    metalness: 0.03,
    normalScale: 0.58,
  });
  const nsPathMat = createTiledPbrMaterial('concrete', {
    width: 4.2,
    depth: 144,
    tileMeters: 6,
    tintHex: 0xece8de,
    roughness: 0.88,
    metalness: 0.03,
    normalScale: 0.58,
  });
  const plazaPathMat = createTiledPbrMaterial('concrete', {
    width: 14.4,
    depth: 14.4,
    tileMeters: 6,
    tintHex: 0xece8de,
    roughness: 0.88,
    metalness: 0.03,
    normalScale: 0.58,
  });
  // E-W Wells St Park Promenade (connects Wells St West Gate X=133.4 to East Gate X=226.6!)
  const ewPath = new THREE.Mesh(new THREE.PlaneGeometry(93.6, 4.6), ewPathMat);
  ewPath.rotation.x = -Math.PI / 2;
  ewPath.position.set(180, 0.08, 325);
  ewPath.receiveShadow = true;
  // N-S Central Park Path (Hill St Z=253.4 to Stadium Blvd Z=396.6)
  const nsPath = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 143.6), nsPathMat);
  nsPath.rotation.x = -Math.PI / 2;
  nsPath.position.set(180, 0.08, 325);
  nsPath.receiveShadow = true;
  // Perimeter Walking Loop (X = 141..219, Z = 261..389)
  const perimN = new THREE.Mesh(new THREE.PlaneGeometry(80.8, 2.8), ewPathMat);
  perimN.rotation.x = -Math.PI / 2;
  perimN.position.set(180, 0.075, 261);
  const perimS = perimN.clone();
  perimS.position.set(180, 0.075, 389);
  const perimW = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 128), nsPathMat);
  perimW.rotation.x = -Math.PI / 2;
  perimW.position.set(141, 0.075, 325);
  const perimE = perimW.clone();
  perimE.position.set(219, 0.075, 325);
  park.add(ewPath, nsPath, perimN, perimS, perimW, perimE);

  // Central Circular Park Plaza at (180, 325) with Brick Rim
  const plazaOuter = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.0, 0.12, 28), ARCH_MATS.limestoneLight);
  plazaOuter.position.set(180, 0.06, 325);
  plazaOuter.receiveShadow = true;
  const plazaInner = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.14, 24), plazaPathMat);
  plazaInner.position.set(180, 0.065, 325);
  plazaInner.receiveShadow = true;
  park.add(plazaOuter, plazaInner);

  // 3. BURNS PARK BASEBALL / SOFTBALL DIAMOND (North Half: X = 148..214, Z = 263..318 — wide open & drivable!)
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0xb99162, roughness: 0.95 });
  const infieldGrassMat = createTiledPbrMaterial('grass', {
    width: 17.5,
    depth: 17.5,
    tileMeters: 9,
    tintHex: 0x458b44,
    variant: 'mowed',
    roughness: 0.95,
    metalness: 0.0,
    normalScale: 0.45,
  });
  const chalkMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

  // Clay Infield Diamond centered at (169, 283) spanning 26m x 26m (home plate at NW corner 156,270 facing SE outfield!)
  const infieldClay = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), dirtMat);
  infieldClay.rotation.x = -Math.PI / 2;
  infieldClay.position.set(169, 0.095, 283);
  infieldClay.receiveShadow = true;
  park.add(infieldClay);

  // Curved Outer Skinned Infield Arc sweeping SE behind 2nd base
  const infieldArc = new THREE.Mesh(new THREE.CircleGeometry(21, 24, -Math.PI / 2, Math.PI / 2), dirtMat);
  infieldArc.rotation.x = -Math.PI / 2;
  infieldArc.position.set(165, 0.092, 279);
  infieldArc.receiveShadow = true;
  park.add(infieldArc);

  // Inner Grass Square inside the basepaths
  const innerGrass = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 17.5), infieldGrassMat);
  innerGrass.rotation.x = -Math.PI / 2;
  innerGrass.position.set(169, 0.105, 283);
  park.add(innerGrass);

  // Sculpted Pitcher's Mound & Rubber at (169, 283)
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.6, 0.24, 14), dirtMat);
  mound.position.set(169, 0.14, 283);
  const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.28), chalkMat);
  rubber.position.set(169, 0.27, 283);
  rubber.rotation.y = Math.PI / 4;
  park.add(mound, rubber);

  // Crisp White Chalk Foul Lines extending into Left Field (+X) and Right Field (+Z)
  const foulEast = new THREE.Mesh(new THREE.PlaneGeometry(54, 0.24), chalkMat);
  foulEast.rotation.x = -Math.PI / 2;
  foulEast.position.set(184, 0.115, 271.2);
  const foulSouth = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 46), chalkMat);
  foulSouth.rotation.x = -Math.PI / 2;
  foulSouth.position.set(157.2, 0.115, 294);
  park.add(foulEast, foulSouth);

  // White Base Bags (Home, 1st, 2nd, 3rd)
  for (const [bx, bz] of [[157.6, 271.6], [157.6, 294.2], [180.2, 294.2], [180.2, 271.6]]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 0.85), chalkMat);
    base.position.set(bx, 0.13, bz);
    park.add(base);
  }

  // Galvanized Chain-Link Backstop behind Home Plate at (153.5, 267.5)
  const meshScreenMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.5,
    metalness: 0.65,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
  });
  const backstop = new THREE.Group();
  backstop.position.set(153.5, 0, 267.5);
  backstop.rotation.y = Math.PI / 4;
  for (const sx of [-4.2, -2.1, 0, 2.1, 4.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 4.8, 6), ARCH_MATS.steelMullion);
    post.position.set(sx, 2.4, 0);
    backstop.add(post);
  }
  const backTop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.12, 0.12), ARCH_MATS.steelMullion);
  backTop.position.set(0, 4.8, 0);
  const backCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.1, 1.8), meshScreenMat);
  backCanopy.position.set(0, 4.95, 0.85);
  backCanopy.rotation.x = 0.2;
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.6), meshScreenMat);
  backMesh.position.set(0, 2.4, 0);
  backstop.add(backTop, backCanopy, backMesh);
  park.add(backstop);
  colliders.push({
    minX: 150.2,
    maxX: 156.8,
    minZ: 264.2,
    maxZ: 270.8,
    height: 5.5,
    label: 'Burns Park Backstop',
  });

  // Twin Covered Wooden Team Dugout Benches along 1st & 3rd base lines
  const addDugout = (dx, dz, rotY) => {
    const dg = new THREE.Group();
    dg.position.set(dx, 0, dz);
    dg.rotation.y = rotY;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 0.7), PORCH_WOOD_MAT);
    bench.position.set(0, 0.45, 0);
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.3, 0.18), ARCH_MATS.slateRoof);
    backWall.position.set(0, 1.15, -0.55);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.16, 1.9), ARCH_MATS.slateRoof);
    roof.position.set(0, 2.38, 0.15);
    roof.castShadow = true;
    dg.add(bench, backWall, roof);
    park.add(dg);
    registerCardinalBox(colliders, mapBuildings, dx, dz, 7.6, 1.9, 2.6, rotY, '', '#334155');
  };
  addDugout(149.5, 285.5, Math.PI / 2);
  addDugout(169.5, 265.2, 0);

  // Classic Green Burns Park Outfield Scoreboard at (214.5, 307)
  const sbGroup = new THREE.Group();
  sbGroup.position.set(214.5, 0, 307);
  sbGroup.rotation.y = -Math.PI * 0.72;
  for (const sx of [-2.4, 2.4]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.8, 6), ARCH_MATS.darkIron);
    post.position.set(sx, 2.4, 0);
    sbGroup.add(post);
  }
  const sbTex = makeLabelTexture('BURNS PARK FIELD', {
    bg: '#0c4a2a',
    fg: '#fef08a',
    border: '#ffffff',
    fontSize: 38,
    subText: 'HOME  04   •   INN  7   •   GUEST  02',
  });
  const sbBoard = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 2.5, 0.28),
    [
      ARCH_MATS.darkIron, ARCH_MATS.darkIron, ARCH_MATS.darkIron, ARCH_MATS.darkIron,
      new THREE.MeshBasicMaterial({ map: sbTex }), ARCH_MATS.darkIron,
    ]
  );
  sbBoard.position.y = 3.9;
  sbGroup.add(sbBoard);
  park.add(sbGroup);
  colliders.push({
    minX: 211.5,
    maxX: 217.5,
    minZ: 304.2,
    maxZ: 309.8,
    height: 5.5,
    label: 'Burns Park Scoreboard',
  });

  // 4. BURNS PARK HISTORIC WARMING HOUSE & PAVILION (SW Quadrant: 156, 364, 18x13)
  placeLandmark3D(buildBurnsParkPavilion3D(makeLabelTexture, animated), {
    x: 156,
    z: 364,
    w: 18,
    d: 13,
    h: 8.5,
    label: 'Burns Park Pavilion',
    minimapColor: '#15803d',
    plazaPad: 1.8,
  });

  // 5. NEIGHBORHOOD PLAYGROUND & PICNIC GROVE (SE Quadrant: X = 192..215, Z = 348..380)
  const mulchMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.96 });
  const mulchPad = new THREE.Mesh(new THREE.BoxGeometry(21, 0.1, 24), mulchMat);
  mulchPad.position.set(203, 0.05, 363);
  mulchPad.receiveShadow = true;
  park.add(mulchPad);

  // Wooden Play Tower + Yellow Slide at (200, 358)
  const playTower = new THREE.Group();
  playTower.position.set(200, 0.1, 358);
  for (const px of [-1.4, 1.4]) {
    for (const pz of [-1.4, 1.4]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), PORCH_WOOD_MAT);
      post.position.set(px, 1.8, pz);
      playTower.add(post);
    }
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.22, 3.1), PORCH_WOOD_MAT);
  deck.position.y = 1.85;
  const playRoof = createPitchedRoofMesh(3.4, 3.4, 1.2, new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 }), false);
  playRoof.position.y = 3.55;
  const slide = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.16, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 })
  );
  slide.position.set(0, 1.0, 2.8);
  slide.rotation.x = 0.52;
  playTower.add(deck, playRoof, slide);
  park.add(playTower);
  colliders.push({
    minX: 197.8,
    maxX: 202.2,
    minZ: 356.0,
    maxZ: 362.2,
    height: 4.8,
    label: 'Burns Park Playground',
  });

  // Classic Steel A-Frame Swing Set at (206, 370)
  const swingSet = new THREE.Group();
  swingSet.position.set(206, 0.1, 370);
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.2, 8), ARCH_MATS.steelMullion);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 2.85;
  swingSet.add(topBar);
  for (const sx of [-2.4, 2.4]) {
    for (const sz of [-0.75, 0.75]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.1, 6), ARCH_MATS.steelMullion);
      leg.position.set(sx, 1.45, sz);
      leg.rotation.x = sz > 0 ? -0.25 : 0.25;
      swingSet.add(leg);
    }
  }
  for (const seatX of [-1.2, 0, 1.2]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.28), ARCH_MATS.darkIron);
    seat.position.set(seatX, 0.72, 0);
    swingSet.add(seat);
  }
  park.add(swingSet);
  if (registerCircleCollider) {
    registerCircleCollider(206 - 2.4, 370, 0.44, 'Swing Set Support', { height: 3.1, kind: 'pole' });
    registerCircleCollider(206 + 2.4, 370, 0.44, 'Swing Set Support', { height: 3.1, kind: 'pole' });
  }

  // Wooden Picnic Tables under the SE Shade Trees
  for (const [px, pz] of [[190, 340], [202, 340], [190, 381], [206, 381]]) {
    const pt = new THREE.Group();
    pt.position.set(px, 0.08, pz);
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.05), PORCH_WOOD_MAT);
    tbl.position.y = 0.78;
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.36), PORCH_WOOD_MAT);
    b1.position.set(0, 0.45, 0.85);
    const b2 = b1.clone();
    b2.position.z = -0.85;
    pt.add(tbl, b1, b2);
    park.add(pt);
    if (props) {
      props.push({
        mesh: pt,
        x: px, z: pz, baseY: 0.08,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: px, origZ: pz, origRotY: 0,
        kind: 'bench', sfx: 'wood', speedMult: 0.90, radius: 0.95, height: 1.1,
      });
    }
  }

  // 6. PARK BENCHES, VINTAGE ACORN LAMP POSTS, ENTRANCE MONUMENTS & MATURE SHADE TREES!
  const benchCoords = [
    [172.5, 319.5, Math.PI * 0.25], [187.5, 319.5, -Math.PI * 0.25],
    [172.5, 330.5, Math.PI * 0.75], [187.5, 330.5, -Math.PI * 0.75],
    [154, 321.2, 0], [206, 321.2, 0],
    [154, 328.8, Math.PI], [206, 328.8, Math.PI],
    [144.2, 342, Math.PI / 2], [215.8, 342, -Math.PI / 2],
    [175.5, 376, Math.PI / 2], [184.5, 376, -Math.PI / 2],
  ];
  for (const [bx, bz, rot] of benchCoords) {
    const b = new THREE.Group();
    b.position.set(bx, 0.08, bz);
    b.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 0.56), PORCH_WOOD_MAT);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 0.1), PORCH_WOOD_MAT);
    back.position.set(0, 0.82, -0.24);
    for (const lx of [-0.85, 0.85]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.5), ARCH_MATS.darkIron);
      leg.position.set(lx, 0.25, 0);
      b.add(leg);
    }
    b.add(seat, back);
    park.add(b);
    if (props) {
      props.push({
        mesh: b,
        x: bx, z: bz, baseY: 0.08,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bx, origZ: bz, origRotY: rot,
        kind: 'bench', sfx: 'wood', speedMult: 0.91, radius: 0.82, height: 1.2,
      });
    }
  }

  // Vintage Park Acorn Lamp Posts
  const parkBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc,
    emissive: 0xfde047,
    emissiveIntensity: 0.72,
    roughness: 0.2,
  });
  const parkLampSpots = [
    [146, 321.5], [166, 321.5], [194, 321.5], [214, 321.5],
    [176.5, 266], [183.5, 305], [176.5, 348], [183.5, 382],
    [144, 355], [216, 355], [144, 384], [216, 384],
  ];
  for (const [lx, lz] of parkLampSpots) {
    const p = new THREE.Group();
    p.position.set(lx, 0.08, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 3.8, 7), ARCH_MATS.darkIron);
    pole.position.y = 1.9;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), parkBulbMat);
    globe.position.y = 3.98;
    p.add(pole, globe);
    park.add(p);
    if (props) {
      props.push({
        mesh: p,
        x: lx, z: lz, baseY: 0.08,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: lx, origZ: lz, origRotY: 0,
        kind: 'lamp', sfx: 'clang', speedMult: 0.90, radius: 0.38, height: 4.3,
      });
    }
  }

  // Carved Limestone & Forest-Green "BURNS PARK" Entrance Monument Signs (North & West Gates)
  const parkSignTex = makeLabelTexture('BURNS PARK', {
    bg: '#14532d',
    fg: '#fef08a',
    border: '#fef08a',
    fontSize: 48,
    subText: 'ANN ARBOR PARKS & REC • BALLFIELD & PAVILION',
  });
  const parkSignMat = new THREE.MeshBasicMaterial({ map: parkSignTex });
  for (const [mx, mz, rotY] of [[186.5, 256.8, Math.PI], [137.2, 319.0, -Math.PI / 2]]) {
    const mon = new THREE.Group();
    mon.position.set(mx, 0.04, mz);
    mon.rotation.y = rotY;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.65, 0.9), PAVILION_FIELDSTONE);
    plinth.position.y = 0.32;
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.55, 0.45), ARCH_MATS.limestone);
    body.position.y = 1.42;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.45, 1.25), parkSignMat);
    face.position.set(0, 1.45, 0.24);
    const faceBack = face.clone();
    faceBack.position.z = -0.24;
    faceBack.rotation.y = Math.PI;
    mon.add(plinth, body, face, faceBack);
    park.add(mon);
    if (registerCircleCollider) {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      for (const lx of [-1.25, 1.25]) {
        registerCircleCollider(mx + lx * cosR, mz - lx * sinR, 0.58, 'Burns Park Monument', {
          height: 2.6,
          kind: 'monument',
        });
      }
    }
  }

  // Mature Burns Park Shade Trees (perimeter & picnic grove — leaving baseball field & all paths wide open!)
  const parkTrees = [
    [138, 258, 1.25], [148, 256, 1.15], [198, 258, 1.2], [212, 258, 1.3], [222, 266, 1.25],
    [222, 286, 1.2], [222, 308, 1.15], [138, 298, 1.2], [138, 314, 1.15],
    [138, 336, 1.25], [146, 344, 1.15], [138, 366, 1.2], [138, 386, 1.3],
    [152, 392, 1.2], [168, 392, 1.15], [192, 392, 1.25], [210, 392, 1.2], [222, 386, 1.3],
    [222, 366, 1.2], [222, 344, 1.18], [188, 335, 1.15], [212, 335, 1.22],
    [168, 345, 1.18], [172, 378, 1.12],
  ];
  for (const [tx, tz, sc] of parkTrees) {
    addShadeTree(park, tx, tz, sc, 0.04, registerCircleCollider);
  }

  if (animated) {
    animated.push({
      update(_t, _dt, nightFactor = 0.25) {
        parkBulbMat.emissiveIntensity = 0.45 + nightFactor * 1.15;
      },
    });
  }

  worldGroup.add(park);
}

// ============================================================================
// 3. AUTHENTIC COLORFUL ANN ARBOR RESIDENTIAL HOMES (BURNS PARK NEIGHBORHOOD)
//    5 Distinct Archetypes:
//    - 'victorian'  : Painted Victorian / Queen Anne (turret, wrap-around porch, bay window, ornate trim)
//    - 'craftsman'  : Craftsman Bungalow (low overhanging eaves, tapered stone piers, wide dormer, cozy steps)
//    - 'tudor'      : Tudor Revival (steep cross-gables, cream stucco + half-timbering, arched door, stone chimney)
//    - 'foursquare' : Classic Ann Arbor Foursquare (hipped roof, central dormer, symmetrical shutters & porch)
//    - 'colonial'   : Classic Ann Arbor Colonial (symmetrical 5-bay shutters, pedimented columned stoop, brick/clapboard)
// ============================================================================

const LANTERN_BRACKET_GEO = new THREE.BoxGeometry(0.1, 0.26, 0.22);
const LANTERN_CAP_GEO = new THREE.ConeGeometry(0.18, 0.14, 6);
const LANTERN_GLOBE_GEO = new THREE.CylinderGeometry(0.12, 0.1, 0.24, 6);

function pushBatchedBox(batches, mat, x, y, z, w, h, d, rotY = 0) {
  let list = batches.get(mat);
  if (!list) {
    list = [];
    batches.set(mat, list);
  }
  list.push({ x, y, z, w, h, d, rotY });
}

function addFramedResidentialWindow(parent, {
  x, y, z, rotY = 0, w = 1.24, h = 1.52,
  glassMat = HOUSE_WARM_WIN_MAT,
  trimMat = TRIM_WHITE_MAT,
  shutterMat = null,
  tallCrown = false,
}) {
  if (parent && parent._winBatches) {
    const batches = parent._winBatches;
    const c = rotY ? Math.cos(rotY) : 1;
    const s = rotY ? Math.sin(rotY) : 0;
    const addLocal = (mat, lx, ly, lz, bw, bh, bd) => {
      pushBatchedBox(batches, mat, x + c * lx + s * lz, y + ly, z - s * lx + c * lz, bw, bh, bd, rotY);
    };

    addLocal(trimMat, 0, 0, 0, w + 0.2, h + 0.18, 0.12);
    addLocal(glassMat, 0, 0, 0, w, h, 0.16);
    addLocal(trimMat, 0, 0.08, 0, w + 0.04, 0.07, 0.19);
    addLocal(trimMat, 0, -h / 2 - 0.06, 0.05, w + 0.34, 0.13, 0.24);
    if (tallCrown) {
      addLocal(trimMat, 0, h / 2 + 0.11, 0.05, w + 0.4, 0.2, 0.24);
    }
    if (shutterMat) {
      const sw = Math.min(0.38, w * 0.3);
      for (const sx of [-1, 1]) {
        addLocal(shutterMat, sx * (w / 2 + sw / 2 + 0.05), 0, 0.04, sw, h + 0.04, 0.1);
      }
    }
    return;
  }

  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  if (rotY) wg.rotation.y = rotY;

  const casing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.18, 0.12), trimMat);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.16), glassMat);
  const sashBar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.07, 0.19), trimMat);
  sashBar.position.y = 0.08;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.13, 0.24), trimMat);
  sill.position.set(0, -h / 2 - 0.06, 0.05);
  wg.add(casing, pane, sashBar, sill);

  if (tallCrown) {
    const header = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.2, 0.24), trimMat);
    header.position.set(0, h / 2 + 0.11, 0.05);
    wg.add(header);
  }

  if (shutterMat) {
    const sw = Math.min(0.38, w * 0.3);
    for (const sx of [-1, 1]) {
      const shut = new THREE.Mesh(new THREE.BoxGeometry(sw, h + 0.04, 0.1), shutterMat);
      shut.position.set(sx * (w / 2 + sw / 2 + 0.05), 0, 0.04);
      wg.add(shut);
    }
  }

  parent.add(wg);
}

function addPorchLanternFixture(parent, x, y, z) {
  const bracket = new THREE.Mesh(LANTERN_BRACKET_GEO, ARCH_MATS.darkIron);
  bracket.position.set(x, y + 0.05, z - 0.08);
  const cap = new THREE.Mesh(LANTERN_CAP_GEO, ARCH_MATS.darkIron);
  cap.position.set(x, y + 0.16, z);
  const globe = new THREE.Mesh(LANTERN_GLOBE_GEO, HOUSE_PORCH_LIGHT_MAT);
  globe.position.set(x, y, z);
  parent.add(bracket, cap, globe);
}

export function buildAnnArborHouse3D({
  style = 'craftsman', // 'victorian' | 'craftsman' | 'tudor' | 'foursquare' | 'colonial'
  w = 11.4,
  d = 9.4,
  wallIdx = 0,
  roofIdx = 0,
  trimIdx = 0,
  shutterIdx = 0,
  garageSide = 1,      // +1 or -1 local X side for driveway & detached garage
  hasGarage = true,
  fenceType = 'hedge', // 'hedge' | 'picket' | 'cedar'
  drivewayLen = 18.0,
} = {}) {
  const g = new THREE.Group();
  g._winBatches = new Map();

  // Painted Victorians & Craftsman Bungalows favor rich painted clapboard palettes; Colonials & Tudors mix dark/red brick & clapboard!
  const clapboardCount = 8;
  const resolvedWallIdx = (style === 'victorian' || style === 'craftsman')
    ? (Math.abs(wallIdx) % clapboardCount)
    : (Math.abs(wallIdx) % HOUSE_WALL_PALETTE.length);
  const wallMat = HOUSE_WALL_PALETTE[resolvedWallIdx];
  const secondaryWallMat = HOUSE_WALL_PALETTE[(resolvedWallIdx + 3) % clapboardCount];
  const brickBaseMat = HOUSE_WALL_PALETTE[8 + (Math.abs(wallIdx) % 2)]; // Dark or Red Heritage Brick
  const roofMat = HOUSE_ROOF_PALETTE[Math.abs(roofIdx) % HOUSE_ROOF_PALETTE.length];
  const trimMat = HOUSE_TRIM_PALETTE[Math.abs(trimIdx) % HOUSE_TRIM_PALETTE.length];
  const shutterMat = SHUTTER_PALETTE[Math.abs(shutterIdx) % SHUTTER_PALETTE.length];

  const plinthH = 0.74;
  const bodyH = style === 'craftsman'
    ? 4.25
    : style === 'victorian'
      ? 6.55
      : style === 'foursquare'
        ? 6.35
        : 6.15;
  const eaveY = plinthH + bodyH;
  const turretSide = -garageSide; // Place turrets, bays & cross-gables opposite driveway for balanced curb presence!

  // 1. Stone / Masonry Foundation Plinth
  const foundationMat = (style === 'craftsman' || style === 'tudor') ? PAVILION_FIELDSTONE : FOUNDATION_MAT;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, plinthH, d + 0.2), foundationMat);
  plinth.position.y = plinthH / 2;
  plinth.receiveShadow = true;
  g.add(plinth);

  // ==========================================================================
  // ARCHETYPE 1: PAINTED VICTORIAN / QUEEN ANNE ("Painted Lady")
  // ==========================================================================
  if (style === 'victorian') {
    // Main 2-story clapboard mass + upper shingle/accent belt course
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, bodyH * 0.52, d * 0.94), wallMat);
    lowerBody.position.set(0, plinthH + bodyH * 0.26, -0.15);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    const upperBody = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, bodyH * 0.48, d * 0.96), wallMat);
    upperBody.position.set(0, plinthH + bodyH * 0.76, -0.15);
    upperBody.castShadow = true;
    const beltTrim = new THREE.Mesh(new THREE.BoxGeometry(w * 0.97, 0.24, d * 0.99), trimMat);
    beltTrim.position.set(0, plinthH + bodyH * 0.52, -0.15);
    const friezeBand = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.34, d * 1.0), secondaryWallMat);
    friezeBand.position.set(0, eaveY - 0.18, -0.15);
    g.add(lowerBody, upperBody, beltTrim, friezeBand);

    // Asymmetrical Projecting Front Cross-Gable Wing on -turretSide (= garageSide)
    const wingW = w * 0.46;
    const wingX = garageSide * (w * 0.23);
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(wingW, bodyH + 0.2, d * 0.48), wallMat);
    frontWing.position.set(wingX, plinthH + (bodyH + 0.2) / 2, d * 0.28);
    frontWing.castShadow = true;
    g.add(frontWing);

    // Canted / Projecting Victorian Parlor Bay Window on the Front Cross-Gable Wing!
    const bayW = wingW * 0.68;
    const bayBox = new THREE.Mesh(new THREE.BoxGeometry(bayW, 2.75, 1.05), wallMat);
    bayBox.position.set(wingX, plinthH + 1.65, d / 2 + 0.38);
    bayBox.castShadow = false;
    const bayCap = new THREE.Mesh(new THREE.ConeGeometry(bayW * 0.68, 0.72, 4), ARCH_MATS.copperPatina);
    bayCap.rotation.y = Math.PI / 4;
    bayCap.scale.set(1, 1, 0.55);
    bayCap.position.set(wingX, plinthH + 3.38, d / 2 + 0.42);
    const baySkirt = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.24, 0.22, 1.18), trimMat);
    baySkirt.position.set(wingX, plinthH + 0.28, d / 2 + 0.4);
    g.add(bayBox, bayCap, baySkirt);

    addFramedResidentialWindow(g, {
      x: wingX, y: plinthH + 1.72, z: d / 2 + 0.92, w: 1.05, h: 1.75,
      glassMat: HOUSE_WARM_WIN_MAT, trimMat, tallCrown: true,
    });
    addFramedResidentialWindow(g, {
      x: wingX, y: plinthH + 4.7, z: d / 2 + 0.54, w: 1.15, h: 1.8,
      glassMat: HOUSE_DIM_WIN_MAT, trimMat, shutterMat, tallCrown: true,
    });

    // Signature Octagonal Queen Anne Corner Turret + Witch's-Hat Spire Roof & Iron Finial!
    const turR = 1.72;
    const turH = bodyH + 1.35;
    const turX = turretSide * (w * 0.36);
    const turZ = d * 0.33;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(turR, turR, turH, 8), wallMat);
    turret.position.set(turX, plinthH + turH / 2, turZ);
    turret.castShadow = true;
    const turBelt = new THREE.Mesh(new THREE.CylinderGeometry(turR + 0.08, turR + 0.08, 0.24, 8), trimMat);
    turBelt.position.set(turX, plinthH + bodyH * 0.52, turZ);
    const turCornice = new THREE.Mesh(new THREE.CylinderGeometry(turR + 0.2, turR + 0.12, 0.36, 8), trimMat);
    turCornice.position.set(turX, plinthH + turH + 0.12, turZ);
    const turSpire = new THREE.Mesh(new THREE.ConeGeometry(turR + 0.42, 3.05, 8), roofMat);
    turSpire.position.set(turX, plinthH + turH + 1.8, turZ);
    turSpire.castShadow = false;
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.95, 6), ARCH_MATS.darkIron);
    finial.position.set(turX, plinthH + turH + 3.65, turZ);
    const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), ARCH_MATS.brassGold);
    finialOrb.position.set(turX, plinthH + turH + 3.55, turZ);
    g.add(turret, turBelt, turCornice, turSpire, finial, finialOrb);

    // Tall narrow windows wrapping the front 3 facets of the octagonal turret (1st & 2nd stories)
    for (const ang of [-Math.PI / 4, 0, Math.PI / 4]) {
      for (const [wy, gMat] of [[plinthH + 1.78, HOUSE_WARM_WIN_MAT], [plinthH + 4.75, HOUSE_WARM_WIN_MAT]]) {
        addFramedResidentialWindow(g, {
          x: turX + Math.sin(ang) * (turR - 0.04),
          y: wy,
          z: turZ + Math.cos(ang) * (turR - 0.04),
          rotY: ang,
          w: 0.78,
          h: 1.72,
          glassMat: gMat,
          trimMat,
          tallCrown: true,
        });
      }
    }

    // Side Tall Narrow Windows with Shutters
    for (const sideX of [-1, 1]) {
      for (const [wy, gMat] of [[plinthH + 1.78, HOUSE_DIM_WIN_MAT], [plinthH + 4.65, HOUSE_WARM_WIN_MAT]]) {
        addFramedResidentialWindow(g, {
          x: sideX * (w * 0.46 + 0.02),
          y: wy,
          z: -1.4,
          rotY: sideX * (Math.PI / 2),
          w: 1.0,
          h: 1.68,
          glassMat: gMat,
          trimMat,
          shutterMat,
        });
      }
    }

    // Steep Asymmetrical Intersecting Cross-Gable Roofs + Ornate Victorian Bargeboard Fascia Trim!
    const mainGable = createPitchedRoofMesh(w * 0.96, d * 0.86, 3.45, roofMat, true);
    mainGable.position.set(0, eaveY, -0.3);
    const crossGable = createPitchedRoofMesh(wingW + 0.5, d * 0.62, 3.65, roofMat, false);
    crossGable.position.set(wingX, eaveY + 0.15, d * 0.22);
    // Ornamental white gable fascia & decorative kingpost spindle in the front gable apex
    const gableBargeL = new THREE.Mesh(new THREE.BoxGeometry(wingW * 0.64, 0.18, 0.18), trimMat);
    gableBargeL.position.set(wingX - wingW * 0.24, eaveY + 1.95, d / 2 + 0.62);
    gableBargeL.rotation.z = 0.88;
    const gableBargeR = new THREE.Mesh(new THREE.BoxGeometry(wingW * 0.64, 0.18, 0.18), trimMat);
    gableBargeR.position.set(wingX + wingW * 0.24, eaveY + 1.95, d / 2 + 0.62);
    gableBargeR.rotation.z = -0.88;
    const kingpost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.35, 0.22), trimMat);
    kingpost.position.set(wingX, eaveY + 3.15, d / 2 + 0.64);
    g.add(mainGable, crossGable, gableBargeL, gableBargeR, kingpost);

    // Wrap-Around Queen Anne Front & Side Porch with Turned Spindle Posts, Balustrade & Frieze Valance!
    const pFrontW = w * 0.64;
    const pFrontX = turretSide * (w * 0.16);
    const pDepth = 2.35;
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(pFrontW, plinthH, pDepth), PORCH_WOOD_MAT);
    porchDeck.position.set(pFrontX, plinthH / 2, d / 2 + pDepth * 0.42);
    const sideWrapDeck = new THREE.Mesh(new THREE.BoxGeometry(1.75, plinthH, d * 0.56), PORCH_WOOD_MAT);
    sideWrapDeck.position.set(turretSide * (w * 0.48 + 0.55), plinthH / 2, d * 0.16);
    g.add(porchDeck, sideWrapDeck);

    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(pFrontW + 0.55, 0.22, pDepth + 0.55), roofMat);
    porchRoof.position.set(pFrontX, plinthH + 2.88, d / 2 + pDepth * 0.45);
    porchRoof.rotation.x = 0.14;
    const sideWrapRoof = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.2, d * 0.58), roofMat);
    sideWrapRoof.position.set(turretSide * (w * 0.48 + 0.6), plinthH + 2.84, d * 0.16);
    sideWrapRoof.rotation.z = -turretSide * 0.14;
    // Ornate Victorian lacework spindle frieze under porch eave + lower railing
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(pFrontW + 0.2, 0.28, 0.12), trimMat);
    frieze.position.set(pFrontX, plinthH + 2.58, d / 2 + pDepth * 0.88);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(pFrontW * 0.68, 0.68, 0.1), trimMat);
    rail.position.set(pFrontX + turretSide * (pFrontW * 0.14), plinthH + 0.42, d / 2 + pDepth * 0.88);
    g.add(porchRoof, sideWrapRoof, frieze, rail);

    for (let c = 0; c < 4; c++) {
      const cx = pFrontX - pFrontW * 0.44 + (c / 3) * (pFrontW * 0.88);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8), trimMat);
      post.position.set(cx, plinthH + 1.38, d / 2 + pDepth * 0.88);
      const capRing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.32), trimMat);
      capRing.position.set(cx, plinthH + 2.56, d / 2 + pDepth * 0.88);
      g.add(post, capRing);
    }

    // Ornate Front Door + Transom + Warm Glowing Porch Lantern
    const doorX = -garageSide * 0.45;
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.52, 2.65, 0.14), trimMat);
    doorFrame.position.set(doorX, plinthH + 1.34, d / 2 - 0.12);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.22, 2.32, 0.18), shutterMat);
    door.position.set(doorX, plinthH + 1.18, d / 2 - 0.1);
    g.add(doorFrame, door);
    addPorchLanternFixture(g, doorX + 0.96, plinthH + 2.08, d / 2 + 0.14);

    // Tall Corbeled Heritage Brick Chimney
    const chimH = eaveY + 3.9;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(1.12, chimH, 1.05), brickBaseMat);
    chim.position.set(garageSide * (w * 0.38), chimH / 2, -1.2);
    chim.castShadow = false;
    const chimCorbel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.36, 1.28), brickBaseMat);
    chimCorbel.position.set(garageSide * (w * 0.38), chimH - 0.18, -1.2);
    g.add(chim, chimCorbel);

  // ==========================================================================
  // ARCHETYPE 2: ANN ARBOR CRAFTSMAN BUNGALOW
  // ==========================================================================
  } else if (style === 'craftsman') {
    const mainBox = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), wallMat);
    mainBox.position.y = plinthH + bodyH / 2;
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    // Upper gable apron band & crisp Craftsman trim belt
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.2, d + 0.22), trimMat);
    belt.position.y = plinthH + bodyH - 0.45;
    g.add(mainBox, belt);

    for (const cx of [-w / 2, w / 2]) {
      for (const cz of [-d / 2, d / 2]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.24, bodyH, 0.24), trimMat);
        corner.position.set(cx, plinthH + bodyH / 2, cz);
        g.add(corner);
      }
    }

    // Grouped Craftsman Picture & Casement Windows
    for (const wx of [-3.15, 3.15]) {
      addFramedResidentialWindow(g, {
        x: wx, y: plinthH + 1.92, z: d / 2 + 0.04, w: 1.85, h: 1.48,
        glassMat: HOUSE_WARM_WIN_MAT, trimMat,
      });
    }
    for (const sideX of [-1, 1]) {
      for (const [wz, gMat] of [[-2.1, HOUSE_DIM_WIN_MAT], [2.0, HOUSE_WARM_WIN_MAT]]) {
        addFramedResidentialWindow(g, {
          x: sideX * (w / 2 + 0.04), y: plinthH + 1.92, z: wz, rotY: sideX * (Math.PI / 2),
          w: 1.32, h: 1.38, glassMat: gMat, trimMat,
        });
      }
    }

    // Wide Low-Pitched Overhanging Craftsman Roof + Exposed 3D Wooden Rafter Tails / Eave Brackets!
    const mainRoof = createPitchedRoofMesh(w + 1.45, d + 1.35, 2.65, roofMat, true);
    mainRoof.position.y = eaveY - 0.08;
    g.add(mainRoof);

    for (let rx = -w * 0.44; rx <= w * 0.45; rx += 2.2) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.72), TUDOR_TIMBER_MAT);
      brace.position.set(rx, eaveY - 0.2, d / 2 + 0.34);
      g.add(brace);
    }

    // Wide Front Shed/Gable Bungalow Dormer with Triple Casement Window Bank!
    const dormW = 4.8;
    const dormBox = new THREE.Mesh(new THREE.BoxGeometry(dormW, 1.48, 2.55), secondaryWallMat);
    dormBox.position.set(0, eaveY + 0.98, d / 2 - 1.25);
    dormBox.castShadow = false;
    const dormRoof = createPitchedRoofMesh(dormW + 0.85, 2.85, 0.96, roofMat, false);
    dormRoof.position.set(0, eaveY + 1.68, d / 2 - 1.2);
    g.add(dormBox, dormRoof);
    addFramedResidentialWindow(g, {
      x: 0, y: eaveY + 0.98, z: d / 2 + 0.05, w: 2.85, h: 0.92,
      glassMat: HOUSE_WARM_WIN_MAT, trimMat,
    });

    // Deep Cozy Full-Width Craftsman Front Porch with Tapered Battered Fieldstone Piers & Paired Wood Columns!
    const porchW = w * 0.9;
    const porchD = 2.55;
    const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(porchW, plinthH, porchD), PORCH_WOOD_MAT);
    porchDeck.position.set(0, plinthH / 2, d / 2 + porchD / 2);
    porchDeck.receiveShadow = true;
    const porchKneeWallL = new THREE.Mesh(new THREE.BoxGeometry(porchW * 0.34, 0.82, 0.36), PAVILION_FIELDSTONE);
    porchKneeWallL.position.set(-porchW * 0.31, plinthH + 0.41, d / 2 + porchD - 0.22);
    const porchKneeWallR = porchKneeWallL.clone();
    porchKneeWallR.position.x = porchW * 0.31;
    const porchRoof = createPitchedRoofMesh(porchW + 1.0, porchD + 0.8, 1.25, roofMat, false);
    porchRoof.position.set(0, plinthH + 2.78, d / 2 + porchD * 0.48);
    const porchGableFace = new THREE.Mesh(new THREE.BoxGeometry(porchW * 0.62, 0.55, 0.16), trimMat);
    porchGableFace.position.set(0, plinthH + 3.05, d / 2 + porchD + 0.12);
    g.add(porchDeck, porchKneeWallL, porchKneeWallR, porchRoof, porchGableFace);

    for (const cx of [-porchW * 0.45, -1.45, 1.45, porchW * 0.45]) {
      // Battered / Tapered Square Stone Pier (4-sided cone frustum rotated 45 deg)
      const stonePier = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.28, 4), PAVILION_FIELDSTONE);
      stonePier.rotation.y = Math.PI / 4;
      stonePier.position.set(cx, plinthH + 0.64, d / 2 + porchD - 0.24);
      stonePier.castShadow = false;
      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), ARCH_MATS.limestoneLight);
      pierCap.position.set(cx, plinthH + 1.32, d / 2 + porchD - 0.24);
      // Tapered Wooden Craftsman Column
      const woodCol = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 1.48, 4), trimMat);
      woodCol.rotation.y = Math.PI / 4;
      woodCol.position.set(cx, plinthH + 2.08, d / 2 + porchD - 0.24);
      g.add(stonePier, pierCap, woodCol);
    }

    // Craftsman Oak Door with Upper Dentil Shelf & Twin Warm Arts-and-Crafts Lanterns
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.28, 2.32, 0.16), PORCH_WOOD_MAT);
    door.position.set(0, plinthH + 1.18, d / 2 + 0.05);
    const doorLite = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.2), HOUSE_WARM_WIN_MAT);
    doorLite.position.set(0, plinthH + 1.84, d / 2 + 0.05);
    g.add(door, doorLite);
    addPorchLanternFixture(g, -1.05, plinthH + 2.02, d / 2 + 0.26);
    addPorchLanternFixture(g, 1.05, plinthH + 2.02, d / 2 + 0.26);

    // Tapered Craftsman Fieldstone & Brick Chimney
    const chimH = eaveY + 3.0;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(1.24, chimH, 1.12), PAVILION_FIELDSTONE);
    chim.position.set(turretSide * (w / 2 - 0.25), chimH / 2, -0.6);
    chim.castShadow = false;
    g.add(chim);

  // ==========================================================================
  // ARCHETYPE 3: BURNS PARK TUDOR REVIVAL
  // ==========================================================================
  } else if (style === 'tudor') {
    // Heritage Brick Lower Story + Cream Stucco Upper Story
    const lowerBrick = new THREE.Mesh(new THREE.BoxGeometry(w, 3.05, d), brickBaseMat);
    lowerBrick.position.y = plinthH + 1.525;
    lowerBrick.castShadow = true;
    lowerBrick.receiveShadow = true;
    const upperStucco = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, bodyH - 3.05, d + 0.26), TUDOR_STUCCO_MAT);
    upperStucco.position.y = plinthH + 3.05 + (bodyH - 3.05) / 2;
    upperStucco.castShadow = true;
    g.add(lowerBrick, upperStucco);

    // Projecting Front Cross-Gable Tudor Wing with Half-Timbered Stucco Peak
    const gableW = w * 0.48;
    const gableX = turretSide * (w * 0.21);
    const wingLower = new THREE.Mesh(new THREE.BoxGeometry(gableW, 3.05, 1.35), brickBaseMat);
    wingLower.position.set(gableX, plinthH + 1.525, d / 2 + 0.55);
    const wingUpper = new THREE.Mesh(new THREE.BoxGeometry(gableW + 0.22, bodyH - 2.95, 1.5), TUDOR_STUCCO_MAT);
    wingUpper.position.set(gableX, plinthH + 3.05 + (bodyH - 2.95) / 2, d / 2 + 0.62);
    wingUpper.castShadow = true;
    g.add(wingLower, wingUpper);

    // Dark Half-Timbering Beams (Vertical Studs, Belt Rail, & Angled Diagonal Braces!)
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.24, d + 0.36), TUDOR_TIMBER_MAT);
    crossBeam.position.y = plinthH + 3.05;
    g.add(crossBeam);

    for (let tx = -w * 0.44; tx <= w * 0.45; tx += w * 0.22) {
      const stud = new THREE.Mesh(new THREE.BoxGeometry(0.18, bodyH - 3.05, 0.14), TUDOR_TIMBER_MAT);
      stud.position.set(tx, plinthH + 3.05 + (bodyH - 3.05) / 2, d / 2 + 0.16);
      g.add(stud);
    }
    for (const sx of [-1, 1]) {
      const wingStud = new THREE.Mesh(new THREE.BoxGeometry(0.18, bodyH - 2.95, 0.14), TUDOR_TIMBER_MAT);
      wingStud.position.set(gableX + sx * (gableW * 0.42), plinthH + 3.05 + (bodyH - 2.95) / 2, d / 2 + 1.4);
      const diagBrace = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.14), TUDOR_TIMBER_MAT);
      diagBrace.position.set(gableX + sx * (gableW * 0.23), plinthH + 4.55, d / 2 + 1.41);
      diagBrace.rotation.z = sx * 0.52;
      g.add(wingStud, diagBrace);
    }

    // Steep Cross-Gabled Tudor Roofs
    const mainRoof = createPitchedRoofMesh(w + 0.5, d + 0.5, 3.85, roofMat, true);
    mainRoof.position.y = eaveY;
    const frontCrossGable = createPitchedRoofMesh(gableW + 0.55, d * 0.62, 4.15, roofMat, false);
    frontCrossGable.position.set(gableX, eaveY - 0.05, d * 0.34);
    // Cream stucco gable peak infill + apex vertical timber
    const peakStucco = createPitchedRoofMesh(gableW + 0.1, 1.35, 3.85, TUDOR_STUCCO_MAT, false);
    peakStucco.position.set(gableX, eaveY - 0.08, d / 2 + 0.6);
    const apexTimber = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 0.16), TUDOR_TIMBER_MAT);
    apexTimber.position.set(gableX, eaveY + 1.7, d / 2 + 1.36);
    g.add(mainRoof, frontCrossGable, peakStucco, apexTimber);

    // Casement Windows on Cross-Gable & Main Facade
    addFramedResidentialWindow(g, {
      x: gableX, y: plinthH + 1.75, z: d / 2 + 1.24, w: 2.05, h: 1.55,
      glassMat: HOUSE_WARM_WIN_MAT, trimMat: TUDOR_TIMBER_MAT,
    });
    addFramedResidentialWindow(g, {
      x: gableX, y: plinthH + 4.65, z: d / 2 + 1.38, w: 1.65, h: 1.52,
      glassMat: HOUSE_WARM_WIN_MAT, trimMat: TUDOR_TIMBER_MAT,
    });
    addFramedResidentialWindow(g, {
      x: -gableX * 1.15, y: plinthH + 4.62, z: d / 2 + 0.16, w: 1.55, h: 1.45,
      glassMat: HOUSE_DIM_WIN_MAT, trimMat: TUDOR_TIMBER_MAT,
    });
    for (const sideX of [-1, 1]) {
      for (const wy of [plinthH + 1.75, plinthH + 4.6]) {
        addFramedResidentialWindow(g, {
          x: sideX * (w / 2 + 0.12), y: wy, z: 0, rotY: sideX * (Math.PI / 2),
          w: 1.45, h: 1.45, glassMat: HOUSE_DIM_WIN_MAT, trimMat: TUDOR_TIMBER_MAT,
        });
      }
    }

    // Arched Tudor Front Entry Vestibule + Limestone Archway + Heavy Plank Door & Iron Coach Lantern!
    const entryX = -gableX * 0.88;
    const vestW = 2.65;
    const vestD = 1.55;
    const vestBox = new THREE.Mesh(new THREE.BoxGeometry(vestW, 3.15, vestD), brickBaseMat);
    vestBox.position.set(entryX, plinthH + 1.575, d / 2 + vestD / 2 - 0.1);
    vestBox.castShadow = false;
    const vestRoof = createPitchedRoofMesh(vestW + 0.35, vestD + 0.35, 1.55, roofMat, false);
    vestRoof.position.set(entryX, plinthH + 3.1, d / 2 + vestD / 2 - 0.05);
    // Limestone Gothic/Tudor Arch Surround + Arched Oak Door
    const stoneSurround = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.35, 0.22), ARCH_MATS.limestone);
    stoneSurround.position.set(entryX, plinthH + 1.18, d / 2 + vestD - 0.1);
    const archCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.89, 0.89, 0.24, 12, 1, false, 0, Math.PI),
      ARCH_MATS.limestone
    );
    archCrown.rotation.x = Math.PI / 2;
    archCrown.rotation.z = Math.PI / 2;
    archCrown.position.set(entryX, plinthH + 2.15, d / 2 + vestD - 0.1);
    const oakDoor = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.15, 0.26), ARCH_MATS.mahoganyWood);
    oakDoor.position.set(entryX, plinthH + 1.08, d / 2 + vestD - 0.08);
    const oakDoorArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.63, 0.63, 0.26, 12),
      ARCH_MATS.mahoganyWood
    );
    oakDoorArch.rotation.x = Math.PI / 2;
    oakDoorArch.position.set(entryX, plinthH + 2.12, d / 2 + vestD - 0.08);
    const stoopDeck = new THREE.Mesh(new THREE.BoxGeometry(3.1, plinthH, 1.45), PAVILION_FIELDSTONE);
    stoopDeck.position.set(entryX, plinthH / 2, d / 2 + vestD + 0.55);
    g.add(vestBox, vestRoof, stoneSurround, archCrown, oakDoor, oakDoorArch, stoopDeck);
    addPorchLanternFixture(g, entryX + 0.98, plinthH + 2.12, d / 2 + vestD + 0.1);

    // Prominent Stepped Stone Chimney with Twin Terracotta Chimney Pots!
    const chimX = turretSide * (w / 2 + 0.15);
    const chimH = eaveY + 4.05;
    const stoneChimBase = new THREE.Mesh(new THREE.BoxGeometry(1.45, plinthH + 3.6, 1.55), PAVILION_FIELDSTONE);
    stoneChimBase.position.set(chimX, (plinthH + 3.6) / 2, 0.6);
    stoneChimBase.castShadow = false;
    const stoneChimStack = new THREE.Mesh(new THREE.BoxGeometry(1.1, chimH, 1.18), PAVILION_FIELDSTONE);
    stoneChimStack.position.set(chimX, chimH / 2, 0.6);
    stoneChimStack.castShadow = false;
    for (const pz of [0.32, 0.88]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 8), SOUTH_U_TERRA_BRICK);
      pot.position.set(chimX, chimH + 0.26, pz);
      g.add(pot);
    }
    g.add(stoneChimBase, stoneChimStack);

  // ==========================================================================
  // ARCHETYPE 4 & 5: CLASSIC ANN ARBOR FOURSQUARE & GEORGIAN / COLONIAL REVIVAL
  // ==========================================================================
  } else {
    const isFoursquare = style === 'foursquare';
    // Foursquares often feature a two-tone belt course; Colonials feature crisp unified brick or clapboard
    if (isFoursquare && resolvedWallIdx < 7) {
      const lower = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH * 0.5, d), wallMat);
      lower.position.y = plinthH + bodyH * 0.25;
      lower.castShadow = true;
      lower.receiveShadow = true;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, bodyH * 0.5, d + 0.12), wallMat);
      upper.position.y = plinthH + bodyH * 0.75;
      upper.castShadow = true;
      const midBelt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.22, d + 0.28), trimMat);
      midBelt.position.y = plinthH + bodyH * 0.5;
      g.add(lower, upper, midBelt);
    } else {
      const mainBox = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), wallMat);
      mainBox.position.y = plinthH + bodyH / 2;
      mainBox.castShadow = true;
      mainBox.receiveShadow = true;
      g.add(mainBox);
    }

    // Crisp Corner Pilasters & Eave Fascia Cornice Board
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 0.38, 0.28, d + 0.38), trimMat);
    fascia.position.y = eaveY - 0.12;
    g.add(fascia);
    for (const cx of [-w / 2, w / 2]) {
      for (const cz of [-d / 2, d / 2]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.26, bodyH, 0.26), trimMat);
        corner.position.set(cx, plinthH + bodyH / 2, cz);
        g.add(corner);
      }
    }

    // Balanced Symmetrical Windows with Dark Shutters!
    const upperXs = isFoursquare ? [-3.15, 0, 3.15] : [-3.55, -1.75, 0, 1.75, 3.55];
    for (const wx of [-3.25, 3.25]) {
      addFramedResidentialWindow(g, {
        x: wx, y: plinthH + 1.75, z: d / 2 + 0.05,
        w: isFoursquare ? 1.48 : 1.24, h: 1.56,
        glassMat: HOUSE_WARM_WIN_MAT, trimMat, shutterMat, tallCrown: true,
      });
    }
    for (let u = 0; u < upperXs.length; u++) {
      const wx = upperXs[u];
      addFramedResidentialWindow(g, {
        x: wx, y: plinthH + 4.52, z: d / 2 + 0.08,
        w: isFoursquare ? 1.32 : 1.02, h: 1.48,
        glassMat: u % 2 === 0 ? HOUSE_WARM_WIN_MAT : HOUSE_DIM_WIN_MAT,
        trimMat,
        shutterMat: isFoursquare || u !== 2 ? shutterMat : null,
        tallCrown: true,
      });
    }
    for (const sideX of [-1, 1]) {
      for (const wy of [plinthH + 1.75, plinthH + 4.52]) {
        for (const wz of [-2.15, 2.15]) {
          addFramedResidentialWindow(g, {
            x: sideX * (w / 2 + 0.05), y: wy, z: wz, rotY: sideX * (Math.PI / 2),
            w: 1.18, h: 1.42,
            glassMat: wy < plinthH + 3 ? HOUSE_WARM_WIN_MAT : HOUSE_DIM_WIN_MAT,
            trimMat,
            shutterMat,
          });
        }
      }
    }

    // Roof: Pyramidal Hipped Roof + Central Dormer (Foursquare) OR Side-Gable + Twin/Central Dormer (Colonial)
    if (isFoursquare) {
      const eaveDeck = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.22, d + 1.1), trimMat);
      eaveDeck.position.y = eaveY + 0.05;
      const hip = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.81, 3.35, 4), roofMat);
      hip.rotation.y = Math.PI / 4;
      hip.scale.set((w + 0.9) / Math.max(w, d), 1, (d + 0.9) / Math.max(w, d));
      hip.position.y = eaveY + 1.78;
      hip.castShadow = true;
      g.add(eaveDeck, hip);

      // Central Hipped/Gabled Foursquare Attic Dormer
      const dormBox = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.48, 2.3), wallMat);
      dormBox.position.set(0, eaveY + 1.08, d / 2 - 1.15);
      const dormRoof = createPitchedRoofMesh(3.65, 2.6, 0.95, roofMat, false);
      dormRoof.position.set(0, eaveY + 1.8, d / 2 - 1.15);
      g.add(dormBox, dormRoof);
      addFramedResidentialWindow(g, {
        x: 0, y: eaveY + 1.08, z: d / 2 + 0.02, w: 1.68, h: 0.92,
        glassMat: HOUSE_WARM_WIN_MAT, trimMat,
      });
    } else {
      const mainRoof = createPitchedRoofMesh(w + 0.65, d + 0.65, 3.25, roofMat, true);
      mainRoof.position.y = eaveY;
      g.add(mainRoof);

      // Symmetrical Twin Colonial Roof Dormers
      for (const dx of [-2.6, 2.6]) {
        const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.32, 2.1), trimMat);
        dBox.position.set(dx, eaveY + 1.05, d / 2 - 1.15);
        const dRoof = createPitchedRoofMesh(2.15, 2.35, 0.82, roofMat, false);
        dRoof.position.set(dx, eaveY + 1.68, d / 2 - 1.15);
        g.add(dBox, dRoof);
        addFramedResidentialWindow(g, {
          x: dx, y: eaveY + 1.05, z: d / 2 - 0.08, w: 0.96, h: 0.85,
          glassMat: HOUSE_DIM_WIN_MAT, trimMat,
        });
      }
    }

    // Columned Porch (Foursquare Wide Veranda) OR Classical Pedimented Colonial Stoop!
    const porchW = isFoursquare ? w * 0.84 : 4.25;
    const porchD = isFoursquare ? 2.4 : 2.05;
    const porchDeck = new THREE.Mesh(
      new THREE.BoxGeometry(porchW, plinthH, porchD),
      isFoursquare ? PORCH_WOOD_MAT : brickBaseMat
    );
    porchDeck.position.set(0, plinthH / 2, d / 2 + porchD / 2);
    porchDeck.receiveShadow = true;
    g.add(porchDeck);

    if (isFoursquare) {
      const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.65, 0.24, porchD + 0.65), roofMat);
      porchRoof.position.set(0, plinthH + 2.86, d / 2 + porchD / 2 + 0.1);
      porchRoof.rotation.x = 0.14;
      porchRoof.castShadow = false;
      const railL = new THREE.Mesh(new THREE.BoxGeometry(porchW * 0.34, 0.72, 0.12), trimMat);
      railL.position.set(-porchW * 0.31, plinthH + 0.44, d / 2 + porchD - 0.22);
      const railR = railL.clone();
      railR.position.x = porchW * 0.31;
      g.add(porchRoof, railL, railR);
    } else {
      // Crisp Classical Triangular Gabled Pediment Portico over Colonial Entry!
      const porticoCrown = createPitchedRoofMesh(porchW + 0.4, porchD + 0.35, 1.15, roofMat, false);
      porticoCrown.position.set(0, plinthH + 2.82, d / 2 + porchD / 2 + 0.06);
      const tympanum = createPitchedRoofMesh(porchW + 0.08, 0.24, 0.98, trimMat, false);
      tympanum.position.set(0, plinthH + 2.82, d / 2 + porchD - 0.05);
      const entablature = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.38, 0.26, porchD + 0.32), trimMat);
      entablature.position.set(0, plinthH + 2.74, d / 2 + porchD / 2 + 0.05);
      g.add(porticoCrown, tympanum, entablature);
    }

    const numCols = isFoursquare ? 4 : 2;
    for (let c = 0; c < numCols; c++) {
      const cx = -porchW * 0.43 + (c / Math.max(1, numCols - 1)) * porchW * 0.86;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 2.72, 10), trimMat);
      col.position.set(cx, plinthH + 1.36, d / 2 + porchD - 0.25);
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.42), trimMat);
      base.position.set(cx, plinthH + 0.09, d / 2 + porchD - 0.25);
      g.add(col, base);
    }

    // Paneled Colonial / Foursquare Front Door + Fanlight Transom + Glowing Porch Lanterns
    const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(1.68, 2.65, 0.14), trimMat);
    doorSurround.position.set(0, plinthH + 1.34, d / 2 + 0.04);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.24, 2.28, 0.18), shutterMat);
    door.position.set(0, plinthH + 1.16, d / 2 + 0.06);
    const fanlight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.62, 0.2, 12, 1, false, 0, Math.PI),
      HOUSE_WARM_WIN_MAT
    );
    fanlight.rotation.x = Math.PI / 2;
    fanlight.rotation.z = Math.PI / 2;
    fanlight.position.set(0, plinthH + 2.34, d / 2 + 0.06);
    g.add(doorSurround, door, fanlight);
    addPorchLanternFixture(g, 1.05, plinthH + 2.04, d / 2 + 0.24);
    if (!isFoursquare) addPorchLanternFixture(g, -1.05, plinthH + 2.04, d / 2 + 0.24);

    // End Heritage Brick Chimney
    const chimH = eaveY + 3.45;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(1.12, chimH, 1.05), brickBaseMat);
    chim.position.set(turretSide * (w / 2 - 0.22), chimH / 2, -0.7);
    chim.castShadow = false;
    g.add(chim);
  }

  // ==========================================================================
  // SHARED LOT DETAILS: COZY BRICK FRONT STEPS, BRICK WALKWAY, DRIVEWAY,
  // MATCHING DETACHED REAR GARAGE & FRONT-YARD HEDGES / FENCES!
  // ==========================================================================
  const stepX = style === 'tudor'
    ? -turretSide * (w * 0.21) * 0.88
    : style === 'victorian'
      ? -garageSide * 0.45
      : 0;
  const frontReachZ = style === 'tudor' ? d / 2 + 2.85 : d / 2 + 2.4;

  // Cozy Brick-Edged Front Steps + Herringbone Red-Brick Walkway to Street!
  const stepUpper = new THREE.Mesh(new THREE.BoxGeometry(2.05, plinthH * 0.64, 0.55), BRICK_WALK_MAT);
  stepUpper.position.set(stepX, plinthH * 0.32, frontReachZ + 0.26);
  const stepLower = new THREE.Mesh(new THREE.BoxGeometry(2.25, plinthH * 0.34, 0.6), BRICK_WALK_MAT);
  stepLower.position.set(stepX, plinthH * 0.17, frontReachZ + 0.72);
  const brickWalk = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.085, 6.5), BRICK_WALK_MAT);
  brickWalk.position.set(stepX, 0.043, frontReachZ + 4.15);
  brickWalk.receiveShadow = true;
  g.add(stepUpper, stepLower, brickWalk);

  // Side Driveway + Matching Detached Rear Garage!
  const driveX = garageSide * (w / 2 + 2.65);
  const drive = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, drivewayLen), DRIVEWAY_MAT);
  drive.position.set(driveX, 0.035, 3.2);
  drive.receiveShadow = true;
  g.add(drive);

  let garageLocal = null;
  if (hasGarage) {
    const gx = garageSide * (w / 2 + 2.65);
    const gz = -(d / 2 + 3.4);
    const gw = 4.4;
    const gd = 5.4;
    const gh = 3.15;
    const gar = new THREE.Group();
    gar.position.set(gx, 0, gz);

    const gWallMat = style === 'tudor' ? brickBaseMat : wallMat;
    const gBody = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), gWallMat);
    gBody.position.y = gh / 2;
    gBody.castShadow = false;
    gBody.receiveShadow = true;
    const gRoof = createPitchedRoofMesh(gw + 0.45, gd + 0.45, 1.55, roofMat, false);
    gRoof.castShadow = false;
    gRoof.position.y = gh;
    const gDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.32, 2.44, 0.1), trimMat);
    gDoorFrame.position.set(0, 1.24, gd / 2 + 0.03);
    const gDoor = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.3, 0.13), GARAGE_DOOR_MAT);
    gDoor.position.set(0, 1.18, gd / 2 + 0.05);
    const gTransom = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.34, 0.16), HOUSE_DIM_WIN_MAT);
    gTransom.position.set(0, 1.98, gd / 2 + 0.05);
    gar.add(gBody, gRoof, gDoorFrame, gDoor, gTransom);
    addPorchLanternFixture(gar, 0, 2.68, gd / 2 + 0.22);

    g.add(gar);
    garageLocal = { lx: gx, lz: gz, w: gw, d: gd, h: gh + 1.5 };
  }

  // Front Foundation Shrubs & Sculpted Yard Hedges / Picket & Cedar Fences
  for (const sx of [-1, 1]) {
    if (Math.abs(sx * (w * 0.33) - stepX) > 1.25) {
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), SHRUB_FLOWER_MAT);
      shrub.scale.set(1.5, 0.85, 0.95);
      shrub.position.set(sx * (w * 0.33), 0.52, d / 2 + 2.75);
      g.add(shrub);
    }
  }

  let picketFenceLocal = null;
  if (fenceType === 'hedge') {
    for (const sx of [-1, 1]) {
      const hxPos = sx * (w * 0.35);
      if (Math.abs(hxPos - stepX) > 1.45) {
        const hedge = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.96, 0.92), HEDGE_MAT);
        hedge.position.set(hxPos, 0.48, d / 2 + 4.35);
        hedge.castShadow = false;
        g.add(hedge);
      }
    }
  } else if (fenceType === 'picket') {
    picketFenceLocal = {
      lx: -garageSide * (w * 0.22),
      lz: d / 2 + 5.75,
      w: w * 0.62,
    };
  } else {
    // Side cedar privacy fence + front corner boxwood hedge
    const fence = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 8.6), FENCE_CEDAR_MAT);
    fence.position.set(-garageSide * (w / 2 + 1.8), 0.78, -2.2);
    const cornerHedge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.88, 0.88), HEDGE_MAT);
    cornerHedge.position.set(-garageSide * (w * 0.34), 0.44, d / 2 + 4.25);
    g.add(fence, cornerHedge);
  }

  // Flush batched residential windows into 1 InstancedMesh per shared material
  for (const [mat, boxes] of g._winBatches.entries()) {
    const inst = createBatchedBoxInstances(boxes, mat, { castShadow: false, receiveShadow: false });
    if (inst) g.add(inst);
  }
  delete g._winBatches;

  return { group: g, garageLocal, picketFenceLocal, totalH: eaveY + 4.2 };
}

// Assemble all 68 Burns Park & Lower Burns Park Residential Houses, Driveways, Garages & Tree-Lined Streets!
export function buildBurnsParkNeighborhood3D({
  worldGroup,
  colliders,
  mapBuildings,
  animated,
  props = null,
  registerCircleCollider = null,
}) {
  const hood = new THREE.Group();
  const origColliderStyles = ['craftsman', 'tudor', 'colonial', 'foursquare'];
  const archetypes = ['victorian', 'craftsman', 'tudor', 'foursquare', 'colonial'];
  const fences = ['hedge', 'picket', 'cedar'];
  const houseMinimapColors = ['#6b8369', '#5a738c', '#b89241', '#9c523e', '#763843', '#6e7682', '#874234'];
  const mbPostGeo = new THREE.BoxGeometry(0.11, 1.02, 0.11);
  const mbBoxGeo = new THREE.BoxGeometry(0.24, 0.24, 0.5);
  const mbBoxMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });

  let idx = 0;

  function placeHouse(hx, hz, rotY, opts = {}) {
    const i = idx++;
    // Preserve exact legacy collider footprint dimensions bit-for-bit on every lot!
    const origStyle = origColliderStyles[i % origColliderStyles.length];
    const colW = opts.w || (origStyle === 'craftsman' ? 11.2 : origStyle === 'tudor' ? 12.2 : 11.6);
    const colD = opts.d || (origStyle === 'craftsman' ? 9.6 : 9.2);

    // Organic deterministic mix of all 5 Ann Arbor architectural archetypes & colorful paint palettes
    const blockSalt = Math.abs(Math.round(hx * 0.13 + hz * 0.07));
    const style = opts.style || archetypes[(i * 3 + blockSalt) % archetypes.length];
    const wallIdx = (i * 7 + blockSalt * 3 + 1) % HOUSE_WALL_PALETTE.length;
    const roofIdx = (i * 3 + blockSalt) % HOUSE_ROOF_PALETTE.length;
    const trimIdx = (i * 2 + blockSalt) % HOUSE_TRIM_PALETTE.length;
    const shutterIdx = (i * 5 + blockSalt * 2) % SHUTTER_PALETTE.length;

    const garageSide = opts.garageSide !== undefined ? opts.garageSide : (i % 2 === 0 ? 1 : -1);
    const hasGarage = opts.hasGarage !== undefined ? opts.hasGarage : (i % 3 !== 2);

    const { group, garageLocal, picketFenceLocal, totalH } = buildAnnArborHouse3D({
      style,
      w: colW,
      d: colD,
      wallIdx,
      roofIdx,
      trimIdx,
      shutterIdx,
      garageSide,
      hasGarage,
      fenceType: fences[(i * 2 + blockSalt) % fences.length],
      drivewayLen: opts.drivewayLen || 21.5,
    });

    group.position.set(hx, 0, hz);
    group.rotation.y = rotY;
    hood.add(group);

    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);

    // Mount knockable front white picket fence directly in world space so cars smash through it!
    if (picketFenceLocal) {
      const fwx = hx + picketFenceLocal.lx * cosR + picketFenceLocal.lz * sinR;
      const fwz = hz - picketFenceLocal.lx * sinR + picketFenceLocal.lz * cosR;
      const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(picketFenceLocal.w, 0.84, 0.14), PICKET_WHITE_MAT);
      fenceRail.position.set(fwx, 0.44, fwz);
      fenceRail.rotation.y = rotY;
      hood.add(fenceRail);
      if (props) {
        props.push({
          mesh: fenceRail,
          x: fwx, z: fwz, baseY: 0.44,
          vx: 0, vy: 0, vz: 0,
          knocked: false, timer: 0,
          origX: fwx, origZ: fwz, origRotY: rotY,
          kind: 'fence', sfx: 'wood', speedMult: 0.93, radius: 0.78, height: 1.0,
        });
      }
    }

    // Curbside residential post mailbox on alternate Burns Park homes (knockable small prop!)
    if (i % 2 === 1) {
      const mlx = garageSide * (colW * 0.32);
      const mlz = colD / 2 + 6.4;
      const mwx = hx + mlx * cosR + mlz * sinR;
      const mwz = hz - mlx * sinR + mlz * cosR;
      const mbGroup = new THREE.Group();
      const post = new THREE.Mesh(mbPostGeo, PORCH_WOOD_MAT);
      post.position.y = 0.51;
      const box = new THREE.Mesh(mbBoxGeo, mbBoxMat);
      box.position.y = 1.08;
      mbGroup.add(post, box);
      mbGroup.position.set(mwx, 0.04, mwz);
      mbGroup.rotation.y = rotY;
      hood.add(mbGroup);
      if (props) {
        props.push({
          mesh: mbGroup,
          x: mwx, z: mwz, baseY: 0.04,
          vx: 0, vy: 0, vz: 0,
          knocked: false, timer: 0,
          origX: mwx, origZ: mwz, origRotY: rotY,
          kind: 'mailbox', sfx: 'clang', speedMult: 0.95, radius: 0.35, height: 1.3,
        });
      }
    }

    // Exact world-space house collider & minimap footprint
    const mColor = houseMinimapColors[(wallIdx + i) % houseMinimapColors.length];
    registerCardinalBox(colliders, mapBuildings, hx, hz, colW, colD + 2.0, totalH, rotY, '', mColor);

    // Exact world-space detached garage collider & minimap footprint
    if (garageLocal) {
      const gwx = hx + garageLocal.lx * cosR + garageLocal.lz * sinR;
      const gwz = hz - garageLocal.lx * sinR + garageLocal.lz * cosR;
      registerCardinalBox(
        colliders,
        mapBuildings,
        gwx,
        gwz,
        garageLocal.w,
        garageLocal.d,
        garageLocal.h,
        rotY,
        '',
        '#52525b'
      );
    }

    // Add a mature front-yard / street-side shade tree on alternate lots (cleanly clear of driveways & sidewalks)
    if (i % 2 === 0) {
      const tlx = -garageSide * (colW * 0.44);
      const tlz = colD / 2 + 5.2;
      const twx = hx + tlx * cosR + tlz * sinR;
      const twz = hz - tlx * sinR + tlz * cosR;
      addShadeTree(hood, twx, twz, 0.95 + (i % 3) * 0.12, 0.04, registerCircleCollider);
    }
  }

  // Helper to populate a standard east-west Burns Park residential block (North row facing -Z, South row facing +Z)
  function populateBlock(xs, zNorth, zSouth) {
    for (let k = 0; k < xs.length; k++) {
      const x = xs[k];
      // Keep garages safely away from block ends (leftmost house puts garage inward, rightmost puts garage inward)
      const gSideNorth = k === 0 ? -1 : k === xs.length - 1 ? 1 : (k % 2 === 0 ? 1 : -1);
      const gSideSouth = k === 0 ? 1 : k === xs.length - 1 ? -1 : (k % 2 === 0 ? -1 : 1);
      placeHouse(x, zNorth, Math.PI, { garageSide: gSideNorth });
      placeHouse(x, zSouth, 0, { garageSide: gSideSouth });
    }
  }

  // BLOCK NW-1 (Directly south of Law Quad & Ross: Hill St Z=240 to Wells St Z=325, State X=0 to Lincoln X=120)
  populateBlock([30, 60, 90], 266, 299);
  // BLOCK NW-2 (West of Burns Park: Wells St Z=325 to E Stadium Z=410, State X=0 to Lincoln X=120)
  populateBlock([30, 60, 90], 351, 384);

  // BLOCK NE-1 (East of Burns Park North: Hill/Cambridge Z=240 to Wells Z=325, Packard X=240 to Baldwin X=365)
  populateBlock([272, 302, 332], 266, 299);
  // BLOCK NE-2 (East of Burns Park South: Wells Z=325 to E Stadium Z=410, Packard X=240 to Baldwin X=365)
  populateBlock([272, 302, 332], 351, 384);

  // BLOCK SW-1 (Lower Burns Park West: E Stadium Z=410 to Granger Z=510, State X=0 to S Industrial X=120)
  populateBlock([30, 60, 90], 442, 478);
  // BLOCK S-CENTER-1 (South of Burns Park: E Stadium Z=410 to Granger Z=510, S Industrial X=120 to Stone School X=240)
  populateBlock([150, 180, 210], 442, 478);
  // BLOCK SE-1 (East Lower Burns Park: E Stadium Z=410 to Granger Z=510, Stone School X=240 to Baldwin X=365)
  populateBlock([272, 302, 332], 442, 478);

  // BLOCKS SOUTH OF GRANGER AVE (Granger Z=510 to E Eisenhower Pkwy Z=615)
  populateBlock([30, 60, 90], 542, 578);
  populateBlock([150, 180, 210], 542, 578);
  populateBlock([272, 302, 332], 542, 578);

  // EAST SIDE OF BALDWIN AVE (X = 398, facing West rotY = -Math.PI/2 onto Baldwin Ave X = 365)
  const baldwinPairs = [
    [267, 297],
    [352, 382],
    [442, 476],
    [542, 576],
  ];
  for (const [zA, zB] of baldwinPairs) {
    // At rotY = -PI/2, local +X shifts world +Z; so zA puts garage toward +Z (+1) and zB puts garage toward -Z (-1)
    placeHouse(398, zA, -Math.PI / 2, { garageSide: 1 });
    placeHouse(398, zB, -Math.PI / 2, { garageSide: -1 });
  }

  // Extra Tree-Lined Boulevard Shade Trees along Burns Park residential streets (safely on lot edges!)
  const extraTrees = [
    [18, 282], [102, 282], [18, 367], [102, 367],
    [258, 282], [346, 282], [258, 367], [346, 367],
    [18, 460], [102, 460], [138, 460], [222, 460], [258, 460], [346, 460],
    [18, 560], [102, 560], [138, 560], [222, 560], [258, 560], [346, 560],
    [416, 282], [416, 367], [416, 460], [416, 560],
  ];
  for (const [tx, tz] of extraTrees) {
    addShadeTree(hood, tx, tz, 1.15, 0.04, registerCircleCollider);
  }

  // Dynamic twilight/night warm porch lights & parlor windows across all 68 Burns Park homes!
  if (animated) {
    animated.push({
      update(t, _dt, nightFactor = 0.25) {
        const cozyFlicker = 0.97 + Math.sin(t * 1.9) * 0.03;
        HOUSE_PORCH_LIGHT_MAT.emissiveIntensity = (0.32 + nightFactor * 1.25) * cozyFlicker;
        HOUSE_WARM_WIN_MAT.emissiveIntensity = 0.18 + nightFactor * 0.78;
        HOUSE_DIM_WIN_MAT.emissiveIntensity = 0.03 + nightFactor * 0.24;
      },
    });
  }

  worldGroup.add(hood);
}

// ============================================================================
// 4. MASTER ORCHESTRATOR CALLED BY src/worldBuilder.js
// ============================================================================

export function buildSouthUAndBurnsParkDistrict3D({
  worldGroup,
  placeLandmark3D,
  colliders,
  mapBuildings,
  props,
  animated,
  makeLabelTexture,
  registerCircleCollider = null,
}) {
  // --- PART 1: SOUTH UNIVERSITY (SOUTH U) CORRIDOR ---
  // (Integrates cleanly around existing Pizza House at 168, 178, 32x22 & doorway venue 168, 163.5!)

  // 1A. Good Time Charley's (Iconic South U & East U corner bar & outdoor deck patio)
  placeLandmark3D(buildGoodTimeCharleys3D(makeLabelTexture, animated), {
    x: 142,
    z: 174,
    w: 14,
    d: 24,
    h: 11.5,
    label: "Good Time Charley's",
    minimapColor: '#15803d',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  // 1B. Rendezvous Hookah Lounge & South U Ramen/Boba/Espresso Strip (East of Pizza House!)
  placeLandmark3D(buildRendezvousAndSouthUStrip3D(makeLabelTexture, animated), {
    x: 205,
    z: 174,
    w: 32,
    d: 20,
    h: 13.5,
    label: 'Rendezvous Hookah Lounge',
    minimapColor: '#a21caf',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  // 1C. Rick's American Cafe (Upgraded neon facade at EXACT preserved footprint 155,112, 26x22; keeps SMG at 155,127.5 clear!)
  placeLandmark3D(buildRicksAmericanCafe3D(makeLabelTexture, animated), {
    x: 155,
    z: 112,
    w: 26,
    d: 22,
    h: 13.5,
    label: "Rick's American Cafe",
    minimapColor: '#16a34a',
    plazaPad: 1.8,
    brickPlaza: true,
  });

  // 1D. The Brown Jug (Iconic 1936 South U Corner Pub & Apartments)
  placeLandmark3D(buildBrownJug3D(makeLabelTexture, animated), {
    x: 192,
    z: 114,
    w: 22,
    d: 20,
    h: 12.5,
    label: 'The Brown Jug',
    minimapColor: '#b45309',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  // 1E. South U Galleria (Bubble Island, Sadako Sushi & Student Lofts on Observatory corner)
  placeLandmark3D(buildSouthUGalleria3D(makeLabelTexture, animated), {
    x: 215.5,
    z: 114,
    w: 17,
    d: 20,
    h: 15.5,
    label: 'South U Galleria',
    minimapColor: '#db2777',
    plazaPad: 1.5,
    brickPlaza: true,
  });

  // 1F. Contemporary South U Student Residential High-Rises (Landmark, The Hub / The Nine & Zaragon / Six11!)
  // Rising behind Good Time Charley's, Pizza House & Rendezvous so all classic South U spots stay 100% unobstructed!
  placeLandmark3D(
    buildSouthUStudentHighRise3D(animated, {
      w: 38,
      d: 22,
      podiumH: 8.4,
      mainShaftH: 28.4,
      mainStories: 8,
      setbackH: 8.2,
      setbackStories: 2,
      setbackOffsetX: -2.2,
      brickMat: SOUTH_U_RED_BRICK,
      metalMat: ARCH_MATS.charcoalMetal,
      glassMat: ARCH_MATS.blueCurtainGlass,
      canopyFaces: ['south', 'north', 'west'],
      lobbyFace: 'south',
      balconyStyle: 'projecting',
      signTitle: 'THE LANDMARK • SOUTH U',
      signSub: 'URBAN MARKET • COFFEE & BAGELS • SKYLINE RESIDENCES',
      signBg: '#0f172a',
      signNeon: '#ffcb05',
      signAccent: '#38bdf8',
      signFaces: ['south', 'north'],
      bladeTitle: 'LANDMARK',
      bladeCorner: [-1, 1],
      seed: 13,
    }),
    {
      x: 158,
      z: 211,
      w: 38,
      d: 22,
      h: 49.0,
      label: 'Landmark South U',
      minimapColor: '#0284c7',
      plazaPad: 1.8,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildSouthUStudentHighRise3D(animated, {
      w: 34,
      d: 22,
      podiumH: 8.0,
      mainShaftH: 25.8,
      mainStories: 7,
      setbackH: 7.4,
      setbackStories: 2,
      setbackOffsetX: 2.4,
      brickMat: SOUTH_U_BUFF_BRICK,
      metalMat: ARCH_MATS.zincPanel,
      glassMat: ARCH_MATS.emeraldCurtainGlass,
      canopyFaces: ['south', 'east', 'north'],
      lobbyFace: 'east',
      balconyStyle: 'mixed',
      signTitle: 'THE HUB & NINE • SOUTH U',
      signSub: 'SLICE & SUBS • STUDENT LOFTS • ROOFTOP TERRACE',
      signBg: '#172554',
      signNeon: '#38bdf8',
      signAccent: '#f97316',
      signFaces: ['south', 'east'],
      bladeTitle: 'THEHUB',
      bladeCorner: [1, 1],
      seed: 29,
    }),
    {
      x: 205,
      z: 211,
      w: 34,
      d: 22,
      h: 45.2,
      label: 'The Hub South U',
      minimapColor: '#0ea5e9',
      plazaPad: 1.8,
      brickPlaza: true,
    }
  );

  // NW Corner Gateway of South U & East U (inspired by Six11 & Zaragon Place — clean open lot east of Hatcher!)
  placeLandmark3D(
    buildSouthUStudentHighRise3D(animated, {
      w: 18,
      d: 24,
      podiumH: 8.2,
      mainShaftH: 31.5,
      mainStories: 9,
      setbackH: 7.6,
      setbackStories: 2,
      setbackOffsetX: 0,
      brickMat: SOUTH_U_TERRA_BRICK,
      metalMat: ARCH_MATS.charcoalMetal,
      glassMat: ARCH_MATS.darkGlass,
      canopyFaces: ['south', 'east'],
      lobbyFace: 'south',
      balconyStyle: 'projecting',
      signTitle: 'ZARAGON & SIX11 SOUTH U',
      signSub: 'EAST U ESPRESSO • PINBALL & BOBA • SKYLINE LOFTS',
      signBg: '#1e1b4b',
      signNeon: '#fde047',
      signAccent: '#ec4899',
      signFaces: ['south', 'east'],
      bladeTitle: 'SIX11',
      bladeCorner: [1, 1],
      seed: 41,
    }),
    {
      x: 95.5,
      z: 113,
      w: 18,
      d: 24,
      h: 51.2,
      label: 'Zaragon & Six11',
      minimapColor: '#6366f1',
      plazaPad: 1.4,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildSouthUStudentBlock3D(makeLabelTexture, animated, {
      w: 26,
      d: 18,
      h: 15.5,
      wallMat: SOUTH_U_RED_BRICK,
      awningColor: 0x1e3a8a,
      signTitle: 'EAST U ESPRESSO & FLATS',
      signSub: 'CAMPUS COFFEE HOUSE • STUDENT HOUSING',
      signBg: '#0f172a',
      signNeon: '#7dd3fc',
      signAccent: '#ffcb05',
      signFace: 'south',
    }),
    {
      x: 156,
      z: 76,
      w: 26,
      d: 18,
      h: 15.5,
      label: 'East U Student Flats',
      minimapColor: '#7f1d1d',
      plazaPad: 1.6,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildSouthUStudentBlock3D(makeLabelTexture, animated, {
      w: 34,
      d: 18,
      h: 14.5,
      wallMat: SOUTH_U_BUFF_BRICK,
      awningColor: 0x14532d,
      signTitle: 'CHURCH ST BOOKS & CO-OP',
      signSub: 'STUDENT CO-OP • USED TEXTBOOKS & CAFE',
      signBg: '#063322',
      signNeon: '#fef08a',
      signAccent: '#4ade80',
      signFace: 'south',
    }),
    {
      x: 202,
      z: 76,
      w: 34,
      d: 18,
      h: 14.5,
      label: 'Church St Student Co-Op',
      minimapColor: '#78716c',
      plazaPad: 1.6,
      brickPlaza: true,
    }
  );

  // 1G. South U Pedestrian Brick Setbacks, Bike Racks & Vintage Globe Streetlamps
  buildSouthUStreetscapeDetails3D(worldGroup, animated, props);

  // --- PART 2: BURNS PARK CENTERPIECE (X: 134..226, Z: 254..396) ---
  buildBurnsParkCenterpiece3D({
    worldGroup,
    placeLandmark3D,
    colliders,
    mapBuildings,
    animated,
    makeLabelTexture,
    props,
    registerCircleCollider,
  });

  // --- PART 3: BURNS PARK RESIDENTIAL NEIGHBORHOOD (68 Colorful Ann Arbor Archetype Homes!) ---
  buildBurnsParkNeighborhood3D({
    worldGroup,
    colliders,
    mapBuildings,
    animated,
    props,
    registerCircleCollider,
  });
}
