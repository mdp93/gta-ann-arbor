import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
} from './architecture3D.js';
import { SIDEWALK_HEIGHT } from './worldData.js';

// Shared architectural & residential materials for South University & Burns Park
const SOUTH_U_RED_BRICK = getMasonryMaterial('#7e2f24', '#4e1a13', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_DARK_BRICK = getMasonryMaterial('#532e25', '#321a14', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_BUFF_BRICK = getMasonryMaterial('#c5aa88', '#957b5b', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_TERRA_BRICK = getMasonryMaterial('#9a4731', '#652a1b', { style: 'brick', repeatX: 3, repeatY: 3 });
const SOUTH_U_PLUM_BRICK = getMasonryMaterial('#4c2638', '#2c1320', { style: 'brick', repeatX: 3, repeatY: 3 });
const PAVILION_FIELDSTONE = getMasonryMaterial('#7d7265', '#4c443b', { style: 'limestone', repeatX: 3, repeatY: 2 });

// Curated Burns Park residential siding & masonry palettes (reused across all homes for crisp FPS)
const HOUSE_WALL_PALETTE = [
  getMasonryMaterial('#6d846c', '#4f644e', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // Ann Arbor Craftsman Sage
  getMasonryMaterial('#e2d4ad', '#bfb087', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // Warm Buttercream Clapboard
  getMasonryMaterial('#5e7389', '#425568', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // Historic Slate Blue
  getMasonryMaterial('#863a2c', '#572219', { style: 'brick',     repeatX: 2, repeatY: 2 }), // Burns Park Colonial Red Brick
  getMasonryMaterial('#d6ccb9', '#b5aa95', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // Cream Bungalow Siding
  getMasonryMaterial('#8f6848', '#66482f', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // Cedar Shingle Brown
  getMasonryMaterial('#7c848c', '#59616a', { style: 'clapboard', repeatX: 2, repeatY: 2 }), // Pewter Colonial Gray
  getMasonryMaterial('#9d553b', '#6d3623', { style: 'brick',     repeatX: 2, repeatY: 2 }), // Warm Autumn Brick
];

const HOUSE_ROOF_PALETTE = [
  new THREE.MeshStandardMaterial({ color: 0x262e3a, roughness: 0.72 }), // Charcoal Shingle
  new THREE.MeshStandardMaterial({ color: 0x45352d, roughness: 0.76 }), // Weathered Cedar Shingle
  new THREE.MeshStandardMaterial({ color: 0x293b34, roughness: 0.74 }), // Historic Forest Slate
  new THREE.MeshStandardMaterial({ color: 0x52312a, roughness: 0.72 }), // Deep Barn-Red Shingle
];

const SHUTTER_PALETTE = [
  new THREE.MeshStandardMaterial({ color: 0x163a2d, roughness: 0.65 }), // Forest Green
  new THREE.MeshStandardMaterial({ color: 0x162542, roughness: 0.65 }), // Michigan Navy
  new THREE.MeshStandardMaterial({ color: 0x5c1d22, roughness: 0.65 }), // Deep Burgundy
  new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.65 }), // Matte Black
];

const TUDOR_STUCCO_MAT = new THREE.MeshStandardMaterial({ color: 0xebe3d0, roughness: 0.84 });
const TUDOR_TIMBER_MAT = new THREE.MeshStandardMaterial({ color: 0x3a2417, roughness: 0.78 });
const TRIM_WHITE_MAT = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.62 });
const PORCH_WOOD_MAT = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.76 });
const FOUNDATION_MAT = new THREE.MeshStandardMaterial({ color: 0x6c6e75, roughness: 0.9 });
const DRIVEWAY_MAT = new THREE.MeshStandardMaterial({ color: 0xb0b3ba, roughness: 0.9 });
const HEDGE_MAT = new THREE.MeshStandardMaterial({ color: 0x245629, roughness: 0.88 });
const FENCE_CEDAR_MAT = new THREE.MeshStandardMaterial({ color: 0x8b6743, roughness: 0.82 });
const PICKET_WHITE_MAT = new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.72 });
const GARAGE_DOOR_MAT = new THREE.MeshStandardMaterial({ color: 0xe6e4dc, roughness: 0.64 });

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
    canopy.castShadow = true;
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

function addShadeTree(parent, tx, tz, scale = 1.0, baseY = 0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.46 * scale, 3.6 * scale, 7),
    TRUNK_MAT
  );
  trunk.position.y = 1.8 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const idx = Math.abs(Math.round(tx * 5 + tz * 11)) % CANOPY_MATS.length;
  const mat = CANOPY_MATS[idx];
  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.45 * scale, 1), mat);
  crown.position.y = 4.8 * scale;
  crown.castShadow = true;
  g.add(crown);

  const sub1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65 * scale, 1), mat);
  sub1.position.set(1.15 * scale, 4.2 * scale, 0.65 * scale);
  const sub2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 1), mat);
  sub2.position.set(-1.05 * scale, 4.35 * scale, -0.75 * scale);
  g.add(sub1, sub2);

  g.position.set(tx, baseY, tz);
  parent.add(g);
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
}) {
  const park = new THREE.Group();

  // 1. Lush Manicured Burns Park Turf Apron (X: 134..226, Z: 254..396 -> 92m x 142m, y = 0.04)
  const lawnMat = new THREE.MeshStandardMaterial({ color: 0x3b7a3d, roughness: 0.92 });
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(92, 142), lawnMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(180, 0.04, 325);
  lawn.receiveShadow = true;
  park.add(lawn);

  // 2. Paved Walking Paths & Central Plaza (y = 0.08 — completely flat, drivable & walkable!)
  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc9c4b8, roughness: 0.86 });
  // E-W Wells St Park Promenade (connects Wells St West Gate X=133.4 to East Gate X=226.6!)
  const ewPath = new THREE.Mesh(new THREE.PlaneGeometry(93.6, 4.6), pathMat);
  ewPath.rotation.x = -Math.PI / 2;
  ewPath.position.set(180, 0.08, 325);
  ewPath.receiveShadow = true;
  // N-S Central Park Path (Hill St Z=253.4 to Stadium Blvd Z=396.6)
  const nsPath = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 143.6), pathMat);
  nsPath.rotation.x = -Math.PI / 2;
  nsPath.position.set(180, 0.08, 325);
  nsPath.receiveShadow = true;
  // Perimeter Walking Loop (X = 141..219, Z = 261..389)
  const perimN = new THREE.Mesh(new THREE.PlaneGeometry(80.8, 2.8), pathMat);
  perimN.rotation.x = -Math.PI / 2;
  perimN.position.set(180, 0.075, 261);
  const perimS = perimN.clone();
  perimS.position.set(180, 0.075, 389);
  const perimW = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 128), pathMat);
  perimW.rotation.x = -Math.PI / 2;
  perimW.position.set(141, 0.075, 325);
  const perimE = perimW.clone();
  perimE.position.set(219, 0.075, 325);
  park.add(ewPath, nsPath, perimN, perimS, perimW, perimE);

  // Central Circular Park Plaza at (180, 325) with Brick Rim
  const plazaOuter = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.0, 0.12, 28), ARCH_MATS.limestoneLight);
  plazaOuter.position.set(180, 0.06, 325);
  plazaOuter.receiveShadow = true;
  const plazaInner = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, 0.14, 24), pathMat);
  plazaInner.position.set(180, 0.065, 325);
  plazaInner.receiveShadow = true;
  park.add(plazaOuter, plazaInner);

  // 3. BURNS PARK BASEBALL / SOFTBALL DIAMOND (North Half: X = 148..214, Z = 263..318 — wide open & drivable!)
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0xb99162, roughness: 0.95 });
  const infieldGrassMat = new THREE.MeshStandardMaterial({ color: 0x458b44, roughness: 0.9 });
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
    addShadeTree(park, tx, tz, sc, 0.04);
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
// 3. VARIED PROCEDURAL ANN ARBOR RESIDENTIAL HOUSES (BURNS PARK NEIGHBORHOOD)
// ============================================================================

export function buildAnnArborHouse3D({
  style = 'craftsman', // 'craftsman' | 'tudor' | 'colonial' | 'foursquare'
  w = 11.4,
  d = 9.4,
  wallIdx = 0,
  roofIdx = 0,
  shutterIdx = 0,
  garageSide = 1,      // +1 or -1 local X side for driveway & detached garage
  hasGarage = true,
  fenceType = 'hedge', // 'hedge' | 'picket' | 'cedar'
  drivewayLen = 18.0,
} = {}) {
  const g = new THREE.Group();
  const wallMat = HOUSE_WALL_PALETTE[Math.abs(wallIdx) % HOUSE_WALL_PALETTE.length];
  const roofMat = HOUSE_ROOF_PALETTE[Math.abs(roofIdx) % HOUSE_ROOF_PALETTE.length];
  const shutterMat = SHUTTER_PALETTE[Math.abs(shutterIdx) % SHUTTER_PALETTE.length];

  const isTwoStory = style === 'colonial' || style === 'foursquare' || style === 'tudor';
  const bodyH = style === 'craftsman' ? 4.3 : style === 'foursquare' ? 6.4 : 6.1;
  const plinthH = 0.72;

  // 1. Concrete / Masonry Foundation Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.18, plinthH, d + 0.18), FOUNDATION_MAT);
  plinth.position.y = plinthH / 2;
  plinth.receiveShadow = true;
  g.add(plinth);

  // 2. Main House Body (style-specific upper/lower masonry & siding!)
  if (style === 'tudor') {
    const lowerBrick = new THREE.Mesh(new THREE.BoxGeometry(w, 3.0, d), HOUSE_WALL_PALETTE[3]);
    lowerBrick.position.y = plinthH + 1.5;
    lowerBrick.castShadow = true;
    lowerBrick.receiveShadow = true;
    const upperStucco = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, bodyH - 3.0, d + 0.22), TUDOR_STUCCO_MAT);
    upperStucco.position.y = plinthH + 3.0 + (bodyH - 3.0) / 2;
    upperStucco.castShadow = true;
    g.add(lowerBrick, upperStucco);

    // Classic Tudor Half-Timbering Beams on Front & Side Upper Story
    for (let tx = -w * 0.42; tx <= w * 0.43; tx += w * 0.21) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.18, bodyH - 3.0, 0.14), TUDOR_TIMBER_MAT);
      beam.position.set(tx, plinthH + 3.0 + (bodyH - 3.0) / 2, d / 2 + 0.13);
      g.add(beam);
    }
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.28, 0.22, d + 0.28), TUDOR_TIMBER_MAT);
    crossBeam.position.y = plinthH + 3.05;
    g.add(crossBeam);
  } else {
    const mainBox = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, d), wallMat);
    mainBox.position.y = plinthH + bodyH / 2;
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    g.add(mainBox);

    // Crisp corner trim boards
    for (const cx of [-w / 2, w / 2]) {
      for (const cz of [-d / 2, d / 2]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.24, bodyH, 0.24), TRIM_WHITE_MAT);
        corner.position.set(cx, plinthH + bodyH / 2, cz);
        g.add(corner);
      }
    }
  }

  // 3. Glowing Warm Residential Windows with Trim & Optional Shutters
  const winGlass = ARCH_MATS.warmWindowGlass;
  const rows = isTwoStory ? [plinthH + 1.75, plinthH + 4.45] : [plinthH + 1.95];
  const frontWinXs = style === 'colonial' ? [-3.4, -1.35, 1.35, 3.4] : [-3.2, 3.2];

  for (let rIdx = 0; rIdx < rows.length; rIdx++) {
    const wy = rows[rIdx];
    const xs = rIdx === 0 ? [-3.2, 3.2] : frontWinXs;
    for (const wx of xs) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.48, 0.16), winGlass);
      pane.position.set(wx, wy, d / 2 + 0.04);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.24), TRIM_WHITE_MAT);
      sill.position.set(wx, wy - 0.78, d / 2 + 0.08);
      g.add(pane, sill);

      if (style === 'colonial') {
        for (const sx of [-0.88, 0.88]) {
          const shut = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.5, 0.1), shutterMat);
          shut.position.set(wx + sx, wy, d / 2 + 0.06);
          g.add(shut);
        }
      }
    }
    // Side windows
    for (const sideX of [-1, 1]) {
      for (const wz of [-2.2, 2.2]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 1.25), winGlass);
        sw.position.set(sideX * (w / 2 + 0.04), wy, wz);
        g.add(sw);
      }
    }
  }

  // Front Entry Door + Warm Glowing Porch Lantern
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.35, 0.16), shutterMat);
  door.position.set(0, plinthH + 1.18, d / 2 + 0.05);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lantern.position.set(0.95, plinthH + 2.05, d / 2 + 0.28);
  g.add(door, lantern);

  // 4. Roof Architecture (Pitched Gable, Steep Tudor Cross-Gable, or Foursquare Hip + Front Dormer + Brick Chimney!)
  const eaveY = plinthH + bodyH;
  if (style === 'foursquare') {
    const hip = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 3.2, 4), roofMat);
    hip.rotation.y = Math.PI / 4;
    hip.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    hip.position.y = eaveY + 1.6;
    hip.castShadow = true;
    g.add(hip);

    // Classic Midwest Foursquare Central Front Dormer
    const dormBox = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.45, 2.2), wallMat);
    dormBox.position.set(0, eaveY + 1.05, d / 2 - 1.2);
    const dormWin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 0.16), winGlass);
    dormWin.position.set(0, eaveY + 1.05, d / 2 - 0.08);
    const dormRoof = createPitchedRoofMesh(3.3, 2.5, 0.9, roofMat, false);
    dormRoof.position.set(0, eaveY + 1.75, d / 2 - 1.2);
    g.add(dormBox, dormWin, dormRoof);
  } else if (style === 'tudor') {
    const mainRoof = createPitchedRoofMesh(w, d, 3.6, roofMat, true);
    mainRoof.position.y = eaveY;
    g.add(mainRoof);
    // Steep Projecting Front Tudor Gable Peak
    const frontGable = createPitchedRoofMesh(w * 0.56, d * 0.52, 3.8, roofMat, false);
    frontGable.position.set(-w * 0.16, eaveY - 0.1, d * 0.28);
    g.add(frontGable);
  } else {
    const roofH = style === 'craftsman' ? 2.75 : 3.1;
    const mainRoof = createPitchedRoofMesh(w, d, roofH, roofMat, true);
    mainRoof.position.y = eaveY;
    g.add(mainRoof);

    if (style === 'craftsman') {
      // Wide Craftsman Shed/Gable Front Dormer
      const dormBox = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.35, 2.4), wallMat);
      dormBox.position.set(0, eaveY + 0.95, d / 2 - 1.3);
      const dormWin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.88, 0.14), winGlass);
      dormWin.position.set(0, eaveY + 0.95, d / 2 - 0.08);
      const dormRoof = createPitchedRoofMesh(4.6, 2.6, 0.95, roofMat, false);
      dormRoof.position.set(0, eaveY + 1.62, d / 2 - 1.3);
      g.add(dormBox, dormWin, dormRoof);
    }
  }

  // Brick Chimney
  const chim = new THREE.Mesh(new THREE.BoxGeometry(1.1, eaveY + 3.2, 1.0), SOUTH_U_RED_BRICK);
  chim.position.set(-garageSide * (w / 2 - 0.35), (eaveY + 3.2) / 2, -0.8);
  chim.castShadow = true;
  g.add(chim);

  // 5. Front Porch / Entry Portico & Steps (facing +Z local)
  const porchW = style === 'colonial' || style === 'tudor' ? 4.4 : w * 0.82;
  const porchD = 2.4;
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(porchW, plinthH, porchD), PORCH_WOOD_MAT);
  porchDeck.position.set(0, plinthH / 2, d / 2 + porchD / 2);
  porchDeck.receiveShadow = true;
  g.add(porchDeck);

  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(porchW + 0.65, 0.24, porchD + 0.65), roofMat);
  porchRoof.position.set(0, plinthH + 2.85, d / 2 + porchD / 2 + 0.12);
  porchRoof.rotation.x = 0.16;
  porchRoof.castShadow = true;
  g.add(porchRoof);

  const numCols = porchW > 6 ? 4 : 2;
  for (let c = 0; c < numCols; c++) {
    const cx = -porchW * 0.44 + (c / Math.max(1, numCols - 1)) * porchW * 0.88;
    if (style === 'craftsman') {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.25, 0.56), SOUTH_U_RED_BRICK);
      pier.position.set(cx, plinthH + 0.62, d / 2 + porchD - 0.28);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.65, 0.24), TRIM_WHITE_MAT);
      col.position.set(cx, plinthH + 2.0, d / 2 + porchD - 0.28);
      g.add(pier, col);
    } else {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.75, 8), TRIM_WHITE_MAT);
      col.position.set(cx, plinthH + 1.38, d / 2 + porchD - 0.28);
      g.add(col);
    }
  }
  // Porch steps + concrete front walk to street
  const steps = new THREE.Mesh(new THREE.BoxGeometry(2.1, plinthH * 0.55, 0.9), DRIVEWAY_MAT);
  steps.position.set(0, plinthH * 0.275, d / 2 + porchD + 0.45);
  const frontWalk = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 6.8), DRIVEWAY_MAT);
  frontWalk.position.set(0, 0.04, d / 2 + porchD + 4.1);
  frontWalk.receiveShadow = true;
  g.add(steps, frontWalk);

  // 6. Side Concrete Driveway + Matching Detached Backyard Garage!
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
    const gh = 3.1;
    const gar = new THREE.Group();
    gar.position.set(gx, 0, gz);

    const gBody = new THREE.Mesh(new THREE.BoxGeometry(gw, gh, gd), wallMat);
    gBody.position.y = gh / 2;
    gBody.castShadow = true;
    gBody.receiveShadow = true;
    const gRoof = createPitchedRoofMesh(gw, gd, 1.45, roofMat, false);
    gRoof.position.y = gh;
    const gDoor = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.3, 0.12), GARAGE_DOOR_MAT);
    gDoor.position.set(0, 1.2, gd / 2 + 0.04);
    gar.add(gBody, gRoof, gDoor);
    g.add(gar);
    garageLocal = { lx: gx, lz: gz, w: gw, d: gd, h: gh + 1.5 };
  }

  // 7. Yard Hedges & Fences (low decorative accents framing front yards & side boundaries)
  if (fenceType === 'hedge') {
    for (const sx of [-1, 1]) {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 0.9), HEDGE_MAT);
      hedge.position.set(sx * (w * 0.34), 0.48, d / 2 + 3.2);
      g.add(hedge);
    }
  } else if (fenceType === 'picket') {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.82, 0.14), PICKET_WHITE_MAT);
    rail.position.set(-garageSide * 1.1, 0.44, d / 2 + 5.6);
    g.add(rail);
  } else {
    // Side cedar privacy fence along the non-driveway yard border
    const fence = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.55, 8.5), FENCE_CEDAR_MAT);
    fence.position.set(-garageSide * (w / 2 + 1.8), 0.78, -2.2);
    g.add(fence);
  }

  return { group: g, garageLocal, totalH: eaveY + 3.5 };
}

// Assemble all 68 Burns Park & Lower Burns Park Residential Houses, Driveways, Garages & Tree-Lined Streets!
export function buildBurnsParkNeighborhood3D({ worldGroup, colliders, mapBuildings }) {
  const hood = new THREE.Group();
  const styles = ['craftsman', 'tudor', 'colonial', 'foursquare'];
  const fences = ['hedge', 'picket', 'cedar'];
  const houseMinimapColors = ['#8c6244', '#7c6f64', '#6d7a6c', '#945243', '#6b7280'];

  let idx = 0;

  function placeHouse(hx, hz, rotY, opts = {}) {
    const i = idx++;
    const style = opts.style || styles[i % styles.length];
    const w = opts.w || (style === 'craftsman' ? 11.2 : style === 'tudor' ? 12.2 : 11.6);
    const d = opts.d || (style === 'craftsman' ? 9.6 : 9.2);
    const garageSide = opts.garageSide !== undefined ? opts.garageSide : (i % 2 === 0 ? 1 : -1);
    const hasGarage = opts.hasGarage !== undefined ? opts.hasGarage : (i % 3 !== 2);

    const { group, garageLocal, totalH } = buildAnnArborHouse3D({
      style,
      w,
      d,
      wallIdx: i * 3 + 1,
      roofIdx: i * 2,
      shutterIdx: i,
      garageSide,
      hasGarage,
      fenceType: fences[i % fences.length],
      drivewayLen: opts.drivewayLen || 21.5,
    });

    group.position.set(hx, 0, hz);
    group.rotation.y = rotY;
    hood.add(group);

    // Exact world-space house collider & minimap footprint
    const mColor = houseMinimapColors[i % houseMinimapColors.length];
    registerCardinalBox(colliders, mapBuildings, hx, hz, w, d + 2.0, totalH, rotY, '', mColor);

    // Exact world-space detached garage collider & minimap footprint
    if (garageLocal) {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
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
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      const tlx = -garageSide * (w * 0.44);
      const tlz = d / 2 + 5.2;
      const twx = hx + tlx * cosR + tlz * sinR;
      const twz = hz - tlx * sinR + tlz * cosR;
      addShadeTree(hood, twx, twz, 0.95 + (i % 3) * 0.12, 0.04);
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
    addShadeTree(hood, tx, tz, 1.15, 0.04);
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

  // 1F. South U Mixed-Use Student Apartment Blocks above Ground-Floor Retail (facing Hill St & Church St)
  placeLandmark3D(
    buildSouthUStudentBlock3D(makeLabelTexture, animated, {
      w: 38,
      d: 22,
      h: 19.5,
      wallMat: SOUTH_U_BUFF_BRICK,
      awningColor: 0x7c2d12,
      signTitle: 'SOUTH U COFFEE & BAGELS',
      signSub: 'UNIVERSITY TOWERS ANNEX • STUDENT APARTMENTS',
      signBg: '#271408',
      signNeon: '#fde047',
      signAccent: '#f97316',
      signFace: 'south',
    }),
    {
      x: 158,
      z: 211,
      w: 38,
      d: 22,
      h: 19.5,
      label: 'University Towers Annex',
      minimapColor: '#92400e',
      plazaPad: 1.8,
      brickPlaza: true,
    }
  );

  placeLandmark3D(
    buildSouthUStudentBlock3D(makeLabelTexture, animated, {
      w: 34,
      d: 22,
      h: 18.0,
      wallMat: SOUTH_U_TERRA_BRICK,
      awningColor: 0x991b1b,
      signTitle: 'SOUTH U SLICE & SUBS',
      signSub: 'FOREST AVE STUDENT LOFTS • OPEN LATE',
      signBg: '#3b0a0a',
      signNeon: '#fca5a5',
      signAccent: '#ffcb05',
      signFace: 'south',
    }),
    {
      x: 205,
      z: 211,
      w: 34,
      d: 22,
      h: 18.0,
      label: 'Forest Ave Student Lofts',
      minimapColor: '#9a3412',
      plazaPad: 1.8,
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
  });

  // --- PART 3: BURNS PARK RESIDENTIAL NEIGHBORHOOD (68 Varied Ann Arbor Houses!) ---
  buildBurnsParkNeighborhood3D({
    worldGroup,
    colliders,
    mapBuildings,
  });
}
