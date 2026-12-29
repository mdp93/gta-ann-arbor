import * as THREE from 'three';
import {
  WORLD_BOUNDS,
  UM_GOLF_SAND_ZONES,
  UM_GOLF_WATER_ZONES,
} from './worldData.js';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
  createBatchedBoxInstances,
} from './architecture3D.js';
import {
  applyPbrTextureSettings,
  createTiledPbrMaterial,
  getOverlayPbrDetailMaps,
  getSurfaceBaseCanvases,
  tileCanvasOnto,
} from './pbrTextures.js';

const GOLF_BRICK = getMasonryMaterial('#7d2f24', '#4d1a13', { style: 'brick', repeatX: 3, repeatY: 3 });
const GOLF_FIELDSTONE = getMasonryMaterial('#8d8374', '#5c5448', { style: 'limestone', repeatX: 4, repeatY: 2 });
const GOLF_TIMBER_MAT = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.78, metalness: 0.04 });
const GOLF_CEDAR_MAT = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.84, metalness: 0.02 });
const MALL_TRAVERTINE = getMasonryMaterial('#dfd7c8', '#bfb5a2', { style: 'limestone', repeatX: 3, repeatY: 2 });
const MALL_BUFF_BRICK = getMasonryMaterial('#c6ad8f', '#9b8265', { style: 'brick', repeatX: 4, repeatY: 3 });
const OFFICE_DARK_BRICK = getMasonryMaterial('#4e2b24', '#2e1612', { style: 'brick', repeatX: 4, repeatY: 3 });
const REVEL_SLATE_BRICK = getMasonryMaterial('#343c4a', '#1d222c', { style: 'brick', repeatX: 4, repeatY: 2 });
const COSTCO_TILTUP = getMasonryMaterial('#d6d1c7', '#b4aea2', { style: 'clapboard', repeatX: 4, repeatY: 3 });
const HANGAR_STEEL_CLAD = getMasonryMaterial('#cbd5e1', '#94a3b8', { style: 'clapboard', repeatX: 3, repeatY: 3 });

// Shared East-of-Briarwood PBR surfaces & batched foliage materials (kept module-scoped to minimize draw calls)
const EAST_LOT_ASPHALT = createTiledPbrMaterial('asphalt', {
  width: 92,
  depth: 80,
  tileMeters: 12,
  roughness: 0.82,
  metalness: 0.08,
  normalScale: 0.65,
});
const EAST_DRIVE_ASPHALT = createTiledPbrMaterial('asphalt', {
  width: 24,
  depth: 24,
  tileMeters: 10,
  roughness: 0.82,
  metalness: 0.08,
  normalScale: 0.65,
});
const EAST_WALK_CONCRETE = createTiledPbrMaterial('concrete', {
  width: 18,
  depth: 18,
  tileMeters: 6,
  tintHex: 0xe2e5ec,
  roughness: 0.88,
  metalness: 0.03,
  normalScale: 0.52,
});
const BUHR_PARK_TURF = createTiledPbrMaterial('grass', {
  width: 96,
  depth: 160,
  tileMeters: 16,
  tintHex: 0x346f38,
  variant: 'mowed',
  roughness: 0.96,
  metalness: 0.0,
  normalScale: 0.5,
});
const BUHR_HILL_TURF = createTiledPbrMaterial('grass', {
  width: 64,
  depth: 38,
  tileMeters: 14,
  tintHex: 0x3e7d3f,
  variant: 'mowed',
  roughness: 0.95,
  metalness: 0.0,
  normalScale: 0.46,
});
const SHARED_POLE_MAT = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.32 });
const SHARED_LED_MAT = new THREE.MeshStandardMaterial({
  color: 0xfef9c3,
  emissive: 0xfde68a,
  emissiveIntensity: 0.45,
  roughness: 0.25,
});
const SHARED_TREE_TRUNK_MAT = new THREE.MeshStandardMaterial({ color: 0x4e3523, roughness: 0.94 });
const SHARED_TREE_CANOPY_MATS = [
  new THREE.MeshStandardMaterial({ color: 0x2b6830, roughness: 0.84 }),
  new THREE.MeshStandardMaterial({ color: 0x3c7e35, roughness: 0.84 }),
  new THREE.MeshStandardMaterial({ color: 0xc2661a, roughness: 0.82 }),
];

function addBatchedShadeTrees(parent, coords, registerCircleCollider = null) {
  if (!coords || !coords.length) return;
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.44, 3.6, 7);
  const crownGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const trunkInst = new THREE.InstancedMesh(trunkGeo, SHARED_TREE_TRUNK_MAT, coords.length);
  trunkInst.castShadow = false;
  trunkInst.receiveShadow = false;

  const buckets = SHARED_TREE_CANOPY_MATS.map(() => []);
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();

  for (let i = 0; i < coords.length; i++) {
    const [tx, tz, sc = 1.0, by = 0.04] = coords[i];
    pos.set(tx, by + 1.8 * sc, tz);
    scl.set(sc, sc, sc);
    mat4.compose(pos, quat, scl);
    trunkInst.setMatrixAt(i, mat4);

    if (registerCircleCollider) {
      const trunkR = Math.max(0.36, Math.min(0.62, 0.43 * sc));
      registerCircleCollider(tx, tz, trunkR, 'Shade Tree', { height: by + 6.8 * sc, kind: 'tree' });
    }

    const bIdx = Math.abs(Math.round(tx * 3 + tz * 5)) % buckets.length;
    buckets[bIdx].push([tx, by + 4.8 * sc, tz, 2.35 * sc]);
    buckets[bIdx].push([tx + 1.1 * sc, by + 4.2 * sc, tz + 0.65 * sc, 1.55 * sc]);
    buckets[bIdx].push([tx - 1.0 * sc, by + 4.35 * sc, tz - 0.7 * sc, 1.48 * sc]);
  }

  if (trunkInst.instanceMatrix) trunkInst.instanceMatrix.needsUpdate = true;
  if (typeof trunkInst.computeBoundingSphere === 'function') trunkInst.computeBoundingSphere();
  else trunkInst.frustumCulled = false;
  parent.add(trunkInst);

  for (let c = 0; c < buckets.length; c++) {
    const list = buckets[c];
    if (!list.length) continue;
    const inst = new THREE.InstancedMesh(crownGeo, SHARED_TREE_CANOPY_MATS[c], list.length);
    inst.castShadow = false;
    inst.receiveShadow = false;
    for (let k = 0; k < list.length; k++) {
      const [cx, cy, cz, cr] = list[k];
      pos.set(cx, cy, cz);
      scl.set(cr, cr, cr);
      mat4.compose(pos, quat, scl);
      inst.setMatrixAt(k, mat4);
    }
    if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
    if (typeof inst.computeBoundingSphere === 'function') inst.computeBoundingSphere();
    else inst.frustumCulled = false;
    parent.add(inst);
  }
}

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.5, z = 0, rotY = 0, w = 16, h = 2.4,
  bg = '#00274c', fg = '#ffcb05', border = null, fontSize = 44, subText = '',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, h + 0.36, 0.34), ARCH_MATS.graniteDark);
  const tex = makeSign(text, {
    bg,
    fg,
    border: border !== null ? border : fg,
    fontSize,
    subText,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  front.position.z = 0.19;
  rig.add(back, front);
  parent.add(rig);
}

// Procedural high-resolution parking lot & Briarwood drift ring-road asphalt texture
function createBriarwoodLotTexture() {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Rich dark commercial PBR asphalt base + aggregate speckle
  const { albedo: asphaltBase } = getSurfaceBaseCanvases('asphalt');
  if (!tileCanvasOnto(ctx, asphaltBase, W, H, 4, 2)) {
    ctx.fillStyle = '#242831';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect((i * 131) % W, (i * 197) % H, 2, 2);
    }
  }

  // Outer & Inner spacious Ring Road loop markings (ideal for drifting & circuit chases!)
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(86, 56, W - 172, H - 112);
  ctx.strokeRect(91, 61, W - 182, H - 122);

  // Dashed white multi-lane drift divider inside the ring road
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.82)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([18, 16]);
  ctx.strokeRect(52, 32, W - 104, H - 64);
  ctx.strokeRect(126, 86, W - 252, H - 172);
  ctx.setLineDash([]);

  // Crisp white parking stall rows in North, South, West & East parking fields
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.lineWidth = 2;
  const drawStallRow = (x0, x1, yCenter, pitch = 16, rowH = 26) => {
    ctx.beginPath();
    ctx.moveTo(x0, yCenter);
    ctx.lineTo(x1, yCenter);
    for (let x = x0; x <= x1; x += pitch) {
      ctx.moveTo(x, yCenter - rowH / 2);
      ctx.lineTo(x, yCenter + rowH / 2);
    }
    ctx.stroke();
  };

  drawStallRow(170, W - 170, 118, 15, 24);
  drawStallRow(170, W - 170, H - 118, 15, 24);

  // West & East flanking parking bays
  const drawVertStallCol = (xCenter, y0, y1, pitch = 14, colW = 28) => {
    ctx.beginPath();
    ctx.moveTo(xCenter, y0);
    ctx.lineTo(xCenter, y1);
    for (let y = y0; y <= y1; y += pitch) {
      ctx.moveTo(xCenter - colW / 2, y);
      ctx.lineTo(xCenter + colW / 2, y);
    }
    ctx.stroke();
  };
  drawVertStallCol(168, 148, H - 148, 14, 28);
  drawVertStallCol(216, 148, H - 148, 14, 28);
  drawVertStallCol(W - 168, 148, H - 148, 14, 28);
  drawVertStallCol(W - 216, 148, H - 148, 14, 28);

  // Mall Main Atrium Crosswalks (North & South)
  ctx.fillStyle = '#f8fafc';
  for (let s = -28; s <= 28; s += 8) {
    ctx.fillRect(W / 2 + s - 2, 48, 4, 48);
    ctx.fillRect(W / 2 + s - 2, H - 96, 4, 48);
  }

  const tex = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return tex;
}

// Procedural Costco Parking Lot texture with extra-wide double-striped wholesale parking stalls
function createCostcoLotTexture() {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const { albedo: asphaltBase } = getSurfaceBaseCanvases('asphalt');
  if (!tileCanvasOnto(ctx, asphaltBase, W, H, 2, 2)) {
    ctx.fillStyle = '#262a33';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect((i * 89) % W, (i * 157) % H, 2, 2);
    }
  }

  // Costco double-line white stalls across the west customer lot
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.75)';
  ctx.lineWidth = 2;
  for (const rowY of [110, 195, 285, 375, 450]) {
    ctx.beginPath();
    ctx.moveTo(36, rowY);
    ctx.lineTo(250, rowY);
    for (let x = 36; x <= 250; x += 18) {
      ctx.moveTo(x - 1.5, rowY - 22);
      ctx.lineTo(x - 1.5, rowY + 22);
      ctx.moveTo(x + 1.5, rowY - 22);
      ctx.lineTo(x + 1.5, rowY + 22);
    }
    ctx.stroke();
  }

  // Yellow fire-lane striping in front of Costco entrance canopy
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(262, 72, 18, H - 144);

  const tex = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return tex;
}

// High-resolution FAA Runway 06/24 texture (piano-key thresholds, numbers, dashed centerline, aiming blocks)
function createRunwayTexture() {
  const W = 2048;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Deep grooved aviation PBR asphalt + center rubber touchdown wear streak
  const { albedo: asphaltBase } = getSurfaceBaseCanvases('asphalt');
  if (!tileCanvasOnto(ctx, asphaltBase, W, H, 8, 1)) {
    ctx.fillStyle = '#1f242d';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.1)';
      ctx.fillRect((i * 173) % W, (i * 97) % H, 3, 2);
    }
  }
  ctx.fillStyle = 'rgba(12, 15, 20, 0.42)';
  ctx.fillRect(140, H * 0.28, W - 280, H * 0.44);

  // Blast-pad yellow chevrons on far left (0..64) & far right (W-64..W)
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  for (const xBase of [18, 42]) {
    ctx.beginPath();
    ctx.moveTo(xBase + 18, 22);
    ctx.lineTo(xBase, H / 2);
    ctx.lineTo(xBase + 18, H - 22);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(W - xBase - 18, 22);
    ctx.lineTo(W - xBase, H / 2);
    ctx.lineTo(W - xBase - 18, H - 22);
    ctx.stroke();
  }

  // Solid white runway side edge lines + threshold bars
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(68, 12, W - 136, 7);
  ctx.fillRect(68, H - 19, W - 136, 7);
  ctx.fillRect(68, 12, 9, H - 24);
  ctx.fillRect(W - 77, 12, 9, H - 24);

  // FAA Piano-Key Runway Threshold Stripes (8 keys on each end)
  for (let k = 0; k < 8; k++) {
    const ky = 28 + k * 25 + (k >= 4 ? 12 : 0);
    ctx.fillRect(88, ky, 74, 15);
    ctx.fillRect(W - 162, ky, 74, 15);
  }

  // Runway Designation Numbers ("06" at West threshold facing East, "24" at East threshold facing West!)
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 66px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  ctx.translate(215, H / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('06', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(W - 215, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('24', 0, 0);
  ctx.restore();

  // Touchdown zone bars & 1000-ft aiming point blocks
  for (const dx of [290, 460]) {
    ctx.fillRect(dx, 44, 52, 16);
    ctx.fillRect(dx, H - 60, 52, 16);
    ctx.fillRect(W - dx - 52, 44, 52, 16);
    ctx.fillRect(W - dx - 52, H - 60, 52, 16);
  }
  ctx.fillRect(365, 36, 76, 36);
  ctx.fillRect(365, H - 72, 76, 36);
  ctx.fillRect(W - 441, 36, 76, 36);
  ctx.fillRect(W - 441, H - 72, 76, 36);

  // Dashed White Centerline down the full length of Runway 06/24
  for (let x = 275; x < W - 295; x += 68) {
    ctx.fillRect(x, H / 2 - 4, 42, 8);
  }

  const tex = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return tex;
}

// ============================================================================
// 1. UM GOLF COURSE (South & Southwest across from The Big House!)
// ============================================================================

// Smooth 2D Catmull-Rom spline sampler (headless-safe, no external curve deps)
function sampleCatmullRom2D(pts, segmentsPerSpan = 8, closed = false) {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const out = [];
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const p0 = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const p3 = pts[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
    for (let s = 0; s < segmentsPerSpan; s++) {
      const t = s / segmentsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (
        2 * p1[0] +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      );
      const z = 0.5 * (
        2 * p1[1] +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      );
      out.push([x, z]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

// Build a smooth closed sweeping fairway polygon from centerline control points & widths
function buildFairwayRibbonPolygon(centerPts, widths, segmentsPerSpan = 8) {
  const n = centerPts.length;
  const sampled = [];
  for (let i = 0; i < n - 1; i++) {
    const p0 = centerPts[Math.max(0, i - 1)];
    const p1 = centerPts[i];
    const p2 = centerPts[Math.min(n - 1, i + 1)];
    const p3 = centerPts[Math.min(n - 1, i + 2)];
    const w1 = widths[i];
    const w2 = widths[i + 1];
    for (let s = 0; s < segmentsPerSpan; s++) {
      const t = s / segmentsPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (
        2 * p1[0] +
        (-p0[0] + p2[0]) * t +
        (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
        (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
      );
      const z = 0.5 * (
        2 * p1[1] +
        (-p0[1] + p2[1]) * t +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
      );
      const sm = t * t * (3 - 2 * t);
      sampled.push({ x, z, hw: (w1 + (w2 - w1) * sm) * 0.5 });
    }
  }
  sampled.push({
    x: centerPts[n - 1][0],
    z: centerPts[n - 1][1],
    hw: widths[n - 1] * 0.5,
  });

  const leftPts = [];
  const rightPts = [];
  const m = sampled.length;
  for (let i = 0; i < m; i++) {
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(m - 1, i + 1)];
    let dx = next.x - prev.x;
    let dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;
    leftPts.push([sampled[i].x + nx * sampled[i].hw, sampled[i].z + nz * sampled[i].hw]);
    rightPts.push([sampled[i].x - nx * sampled[i].hw, sampled[i].z - nz * sampled[i].hw]);
  }

  // Smooth rounded endcaps so fairway ends look organically mowed rather than squared off
  const addCap = (endPt, dirX, dirZ, hw, steps = 6) => {
    const cap = [];
    const baseAngle = Math.atan2(dirZ, dirX);
    for (let k = 1; k < steps; k++) {
      const a = baseAngle + (-Math.PI * 0.5 + (k / steps) * Math.PI);
      cap.push([endPt.x + Math.cos(a) * hw * 0.85, endPt.z + Math.sin(a) * hw * 0.85]);
    }
    return cap;
  };

  const s0 = sampled[0];
  const s1 = sampled[1];
  const startLen = Math.hypot(s0.x - s1.x, s0.z - s1.z) || 1;
  const startCap = addCap(s0, (s0.x - s1.x) / startLen, (s0.z - s1.z) / startLen, s0.hw, 6);

  const e0 = sampled[m - 1];
  const e1 = sampled[m - 2];
  const endLen = Math.hypot(e0.x - e1.x, e0.z - e1.z) || 1;
  const endCap = addCap(e0, (e0.x - e1.x) / endLen, (e0.z - e1.z) / endLen, e0.hw, 6);

  return [...leftPts, ...endCap, ...rightPts.reverse(), ...startCap];
}

// Build organic kidney / crescent / lobed 2D contour points for greens, bunkers & ponds
function buildOrganicBlobPoints(cx, cz, rx, rz, {
  samples = 32,
  rot = 0,
  kidney = 0,
  lobe2 = 0.08,
  lobe3 = 0.06,
  phase = 0,
} = {}) {
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const pts = [];
  for (let i = 0; i < samples; i++) {
    const a = (i / samples) * Math.PI * 2;
    const mod = 1.0 + lobe2 * Math.sin(2 * a + phase) + lobe3 * Math.cos(3 * a - phase * 1.3);
    const lx = Math.cos(a) * rx * mod;
    const ly = Math.sin(a) * rz * mod + kidney * rz * Math.cos(a) * Math.cos(a) * 0.45;
    pts.push([
      cx + lx * cosR - ly * sinR,
      cz + lx * sinR + ly * cosR,
    ]);
  }
  return pts;
}

// Convert world (x, z) closed polygon into a flat XZ ShapeGeometry with guaranteed +Y normals & world-space UVs
function createPlanarShapeGeometry(worldPts, { tileMeters = 14, stripeAngle = 0 } = {}) {
  const shapePts = worldPts.map(([wx, wz]) => [wx, -wz]);
  // Ensure counter-clockwise winding in XY so rotateX(-PI/2) faces straight UP (+Y)
  let area2 = 0;
  for (let i = 0; i < shapePts.length; i++) {
    const a = shapePts[i];
    const b = shapePts[(i + 1) % shapePts.length];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  if (area2 < 0) shapePts.reverse();

  const shape = new THREE.Shape();
  shape.moveTo(shapePts[0][0], shapePts[0][1]);
  for (let i = 1; i < shapePts.length; i++) {
    shape.lineTo(shapePts[i][0], shapePts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 1);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes && geo.attributes.position;
  const uvAttr = geo.attributes && geo.attributes.uv;
  if (posAttr && uvAttr && typeof uvAttr.setXY === 'function') {
    const cosA = Math.cos(stripeAngle);
    const sinA = Math.sin(stripeAngle);
    const invTile = 1 / Math.max(1, tileMeters);
    for (let i = 0; i < posAttr.count; i++) {
      const wx = posAttr.getX(i);
      const wz = posAttr.getZ(i);
      uvAttr.setXY(i, (wx * cosA - wz * sinA) * invTile, (wx * sinA + wz * cosA) * invTile);
    }
    uvAttr.needsUpdate = true;
  }
  return geo;
}

// Build a continuous non-indexed quad-strip BufferGeometry along a 2D spline for smooth winding cart paths
function createSplineStripGeometry(waypoints, width = 2.75, {
  segmentsPerSpan = 8,
  uvTileLen = 6.0,
  closed = false,
} = {}) {
  const pts = sampleCatmullRom2D(waypoints, segmentsPerSpan, closed);
  if (closed && pts.length > 2) pts.push(pts[0]);
  const n = pts.length;
  const hw = width * 0.5;
  const left = [];
  const right = [];
  const arc = [0];

  for (let i = 0; i < n; i++) {
    if (i > 0) {
      arc.push(arc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    const prev = pts[i > 0 ? i - 1 : (closed ? n - 2 : 0)];
    const next = pts[i < n - 1 ? i + 1 : (closed ? 1 : n - 1)];
    let dx = next[0] - prev[0];
    let dz = next[1] - prev[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;
    left.push([pts[i][0] + nx * hw, pts[i][1] + nz * hw]);
    right.push([pts[i][0] - nx * hw, pts[i][1] - nz * hw]);
  }

  const segs = Math.max(0, n - 1);
  const positions = new Float32Array(segs * 6 * 3);
  const normals = new Float32Array(segs * 6 * 3);
  const uvs = new Float32Array(segs * 6 * 2);

  let pOff = 0;
  let uOff = 0;
  const pushV = (x, z, u, v) => {
    positions[pOff] = x;
    positions[pOff + 1] = 0;
    positions[pOff + 2] = z;
    normals[pOff] = 0;
    normals[pOff + 1] = 1;
    normals[pOff + 2] = 0;
    pOff += 3;
    uvs[uOff] = u;
    uvs[uOff + 1] = v;
    uOff += 2;
  };

  for (let i = 0; i < segs; i++) {
    const v0 = arc[i] / uvTileLen;
    const v1 = arc[i + 1] / uvTileLen;
    const l0 = left[i];
    const r0 = right[i];
    const l1 = left[i + 1];
    const r1 = right[i + 1];

    // Two upward-facing (+Y) triangles per segment
    pushV(l0[0], l0[1], 0, v0);
    pushV(r1[0], r1[1], 1, v1);
    pushV(r0[0], r0[1], 1, v0);

    pushV(l0[0], l0[1], 0, v0);
    pushV(l1[0], l1[1], 0, v1);
    pushV(r1[0], r1[1], 1, v1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

// Procedural weather-compatible striped mowed turf PBR material (fairways, greens, tees)
const golfStripedMatCache = new Map();
function createGolfStripedTurfMaterial(tintHex, {
  stripeCycles = 4,
  stripeContrast = 0.085,
  roughness = 0.94,
  normalScale = 0.45,
  polygonOffsetFactor = -1,
} = {}) {
  const key = `${tintHex}_${stripeCycles}_${stripeContrast}_${roughness}_${polygonOffsetFactor}`;
  if (golfStripedMatCache.has(key)) return golfStripedMatCache.get(key);

  const { albedo: grassBase, normal: grassNormal, rough: grassRough } = getSurfaceBaseCanvases('grass', 'mowed');
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (!tileCanvasOnto(ctx, grassBase, S, S, 1, 1)) {
    ctx.fillStyle = '#dce8d6';
    ctx.fillRect(0, 0, S, S);
  }

  // Crisp alternating mower-pass directional sheen stripes (smooth cosine transitions)
  const bands = Math.max(2, stripeCycles * 2);
  const bandW = S / bands;
  for (let b = 0; b < bands; b++) {
    const isLight = b % 2 === 0;
    ctx.fillStyle = isLight
      ? `rgba(255, 255, 240, ${stripeContrast.toFixed(3)})`
      : `rgba(18, 42, 16, ${(stripeContrast * 0.95).toFixed(3)})`;
    ctx.fillRect(b * bandW, 0, bandW, S);
  }

  const map = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), { repeatX: 1, repeatY: 1, srgb: true });
  const normalMap = applyPbrTextureSettings(new THREE.CanvasTexture(grassNormal), { repeatX: 1, repeatY: 1, srgb: false });
  const roughnessMap = applyPbrTextureSettings(new THREE.CanvasTexture(grassRough), { repeatX: 1, repeatY: 1, srgb: false });

  const mat = new THREE.MeshStandardMaterial({
    color: tintHex,
    map,
    normalMap,
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap,
    roughness,
    metalness: 0.0,
    polygonOffset: polygonOffsetFactor !== 0,
    polygonOffsetFactor,
    polygonOffsetUnits: polygonOffsetFactor,
  });
  mat.userData = { pbrSurface: 'grass', origHex: tintHex };
  golfStripedMatCache.set(key, mat);
  return mat;
}

// Procedural raked silica bunker sand PBR material (soft warm gold with fine rake contours)
let _golfSandMat = null;
function getGolfRakedSandMaterial() {
  if (_golfSandMat) return _golfSandMat;
  const S = 512;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e8d4a6';
  ctx.fillRect(0, 0, S, S);
  // Subtle raked wave grooves
  for (let y = 0; y < S; y += 8) {
    ctx.fillStyle = (y / 8) % 2 === 0 ? 'rgba(255, 248, 232, 0.20)' : 'rgba(150, 118, 68, 0.14)';
    ctx.fillRect(0, y, S, 4);
  }
  // Fine silica & warm mineral grain speckle
  for (let i = 0; i < 2600; i++) {
    const gx = (i * 137) % S;
    const gy = (i * 251) % S;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 250, 238, 0.24)' : 'rgba(136, 104, 58, 0.16)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const map = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), { repeatX: 1, repeatY: 1, srgb: true });
  const { normalMap, roughnessMap } = getOverlayPbrDetailMaps('concrete', { width: 512, height: 512, tilesX: 2, tilesY: 2 });
  _golfSandMat = new THREE.MeshStandardMaterial({
    color: 0xf7ecd0,
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap,
    roughness: 0.95,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  return _golfSandMat;
}

// Procedural paved golf cart path material (weathered tan-gray asphalt/concrete with subtle curbed edges)
let _golfCartPathMat = null;
function getGolfCartPathMaterial() {
  if (_golfCartPathMat) return _golfCartPathMat;
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');

  const { albedo: concBase } = getSurfaceBaseCanvases('concrete');
  if (!tileCanvasOnto(ctx, concBase, S, S, 1, 1)) {
    ctx.fillStyle = '#c8c3b6';
    ctx.fillRect(0, 0, S, S);
  }
  // Warm weathered golf-cart path tint & softened dark asphalt/turf border shoulders along u=0 and u=1
  ctx.fillStyle = 'rgba(218, 210, 194, 0.26)';
  ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = 'rgba(58, 62, 54, 0.34)';
  ctx.fillRect(0, 0, 14, S);
  ctx.fillRect(S - 14, 0, 14, S);
  ctx.fillStyle = 'rgba(248, 245, 236, 0.24)';
  ctx.fillRect(14, 0, 4, S);
  ctx.fillRect(S - 18, 0, 4, S);

  const map = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), { repeatX: 1, repeatY: 1, srgb: true });
  const { normal: concNorm, rough: concRough } = getSurfaceBaseCanvases('concrete');
  const normalMap = applyPbrTextureSettings(new THREE.CanvasTexture(concNorm), { repeatX: 1, repeatY: 1, srgb: false });
  const roughnessMap = applyPbrTextureSettings(new THREE.CanvasTexture(concRough), { repeatX: 1, repeatY: 1, srgb: false });

  _golfCartPathMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c3,
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap,
    roughness: 0.89, // Avoid 0.82 so WeatherController keeps cart paths distinct from wet city asphalt
    metalness: 0.03,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  return _golfCartPathMat;
}

// Reflective natural pond water material with subtle ripples
let _golfPondWaterMat = null;
function getGolfPondWaterMaterial() {
  if (_golfPondWaterMat) return _golfPondWaterMat;
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d5e80';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 420; i++) {
    const x = (i * 83) % S;
    const y = (i * 149) % S;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(125, 211, 252, 0.14)' : 'rgba(6, 46, 68, 0.18)';
    ctx.fillRect(x, y, 16 + (i % 18), 3);
  }
  const map = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), { repeatX: 2, repeatY: 2, srgb: true });
  _golfPondWaterMat = THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x0e7490,
        map,
        roughness: 0.07,
        metalness: 0.58,
        clearcoat: 0.92,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.55,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      })
    : new THREE.MeshStandardMaterial({
        color: 0x0e7490,
        map,
        roughness: 0.08,
        metalness: 0.68,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
  return _golfPondWaterMat;
}

// Shared lightweight UM Golf Cart builder (zero shadow casting on tiny parts, reused geometries)
let _golfCartAssets = null;
function getGolfCartAssets() {
  if (_golfCartAssets) return _golfCartAssets;
  const wheelGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.17, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  _golfCartAssets = {
    bodyMat: new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.34, metalness: 0.38 }),
    creamBodyMat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.38, metalness: 0.18 }),
    roofMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 }),
    seatMat: new THREE.MeshStandardMaterial({ color: 0xd6c7a9, roughness: 0.78 }),
    windshieldMat: new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.52 }),
    bagMaizeMat: new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.62 }),
    bagRedMat: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.62 }),
    hullGeo: new THREE.BoxGeometry(1.32, 0.62, 2.38),
    noseGeo: new THREE.BoxGeometry(1.24, 0.42, 0.78),
    seatGeo: new THREE.BoxGeometry(1.18, 0.22, 0.68),
    backGeo: new THREE.BoxGeometry(1.16, 0.34, 0.14),
    roofGeo: new THREE.BoxGeometry(1.42, 0.08, 2.18),
    windGeo: new THREE.BoxGeometry(1.16, 0.64, 0.05),
    strutGeo: new THREE.CylinderGeometry(0.026, 0.026, 0.96, 6),
    bagGeo: new THREE.CylinderGeometry(0.14, 0.16, 0.88, 7),
    wheelGeo,
  };
  return _golfCartAssets;
}

function buildDetailedGolfCart3D(x, z, rotY = 0, creamPaint = false) {
  const a = getGolfCartAssets();
  const cg = new THREE.Group();
  cg.position.set(x, 0.12, z);
  cg.rotation.y = rotY;

  const paintMat = creamPaint ? a.creamBodyMat : a.bodyMat;
  const hull = new THREE.Mesh(a.hullGeo, paintMat);
  hull.position.set(0, 0.46, 0);
  const nose = new THREE.Mesh(a.noseGeo, paintMat);
  nose.position.set(0, 0.62, 0.74);
  const seat = new THREE.Mesh(a.seatGeo, a.seatMat);
  seat.position.set(0, 0.84, -0.08);
  const back = new THREE.Mesh(a.backGeo, a.seatMat);
  back.position.set(0, 1.06, -0.38);
  const top = new THREE.Mesh(a.roofGeo, a.roofMat);
  top.position.set(0, 1.82, -0.05);
  const wind = new THREE.Mesh(a.windGeo, a.windshieldMat);
  wind.position.set(0, 1.38, 0.68);
  wind.rotation.x = -0.18;
  cg.add(hull, nose, seat, back, top, wind);

  // Rear twin golf club bags tucked on the back rack
  const bagL = new THREE.Mesh(a.bagGeo, a.bagMaizeMat);
  bagL.position.set(-0.24, 1.06, -0.84);
  bagL.rotation.x = -0.16;
  const bagR = new THREE.Mesh(a.bagGeo, creamPaint ? a.bodyMat : a.bagRedMat);
  bagR.position.set(0.24, 1.06, -0.84);
  bagR.rotation.x = -0.16;
  cg.add(bagL, bagR);

  for (const px of [-0.58, 0.58]) {
    for (const pz of [-0.84, 0.74]) {
      const strut = new THREE.Mesh(a.strutGeo, ARCH_MATS.steelMullion);
      strut.position.set(px, 1.32, pz);
      const wh = new THREE.Mesh(a.wheelGeo, ARCH_MATS.darkIron);
      wh.position.set(px, 0.23, pz);
      cg.add(strut, wh);
    }
  }
  return cg;
}

export function buildUmGolfCourseGrounds3D(worldGroup, makeSign, animated = [], props = null, registerCircleCollider = null) {
  const golf = new THREE.Group();

  // --------------------------------------------------------------------------
  // 1A. LAYERED TURF MATERIALS (All weather-reactive PBR grass, zero z-fighting!)
  // --------------------------------------------------------------------------
  const roughTurfMat = createTiledPbrMaterial('grass', {
    width: 192,
    depth: 174,
    tileMeters: 16,
    tintHex: 0x26592b,
    variant: 'natural',
    roughness: 0.97,
    metalness: 0.0,
    normalScale: 0.58,
  });
  const westRoughTurfMat = createTiledPbrMaterial('grass', {
    width: 52,
    depth: 174,
    tileMeters: 16,
    tintHex: 0x26592b,
    variant: 'natural',
    roughness: 0.97,
    metalness: 0.0,
    normalScale: 0.58,
  });
  const moundRoughMat = createTiledPbrMaterial('grass', {
    width: 28,
    depth: 28,
    tileMeters: 12,
    tintHex: 0x2d6431,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.54,
  });
  const fairwayTurfMat = createGolfStripedTurfMaterial(0x458640, {
    stripeCycles: 4,
    stripeContrast: 0.085,
    roughness: 0.94,
    normalScale: 0.44,
    polygonOffsetFactor: -1,
  });
  const collarTurfMat = createGolfStripedTurfMaterial(0x4f9946, {
    stripeCycles: 4,
    stripeContrast: 0.05,
    roughness: 0.93,
    normalScale: 0.40,
    polygonOffsetFactor: -3,
  });
  const puttingGreenMat = createGolfStripedTurfMaterial(0x5eb84e, {
    stripeCycles: 6,
    stripeContrast: 0.065,
    roughness: 0.91,
    normalScale: 0.34,
    polygonOffsetFactor: -5,
  });
  const teeBoxMat = createGolfStripedTurfMaterial(0x52a647, {
    stripeCycles: 4,
    stripeContrast: 0.07,
    roughness: 0.92,
    normalScale: 0.38,
    polygonOffsetFactor: -5,
  });
  const bunkerLipMat = createTiledPbrMaterial('grass', {
    width: 16,
    depth: 16,
    tileMeters: 8,
    tintHex: 0x336f35,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.52,
  });

  const sandBunkerMat = getGolfRakedSandMaterial();
  const pondWaterMat = getGolfPondWaterMaterial();
  const cartPathMat = getGolfCartPathMaterial();
  const lotAsphaltMat = createTiledPbrMaterial('asphalt', {
    width: 48,
    depth: 32,
    tileMeters: 10,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });

  // --------------------------------------------------------------------------
  // 1B. BASE ROUGH TURF PARCELS (Y = 0.045)
  // --------------------------------------------------------------------------
  const eastCourseBase = new THREE.Mesh(new THREE.PlaneGeometry(192, 174), roughTurfMat);
  eastCourseBase.rotation.x = -Math.PI / 2;
  eastCourseBase.position.set(-110, 0.045, 512);
  eastCourseBase.receiveShadow = true;
  golf.add(eastCourseBase);

  const westCourseBase = new THREE.Mesh(new THREE.PlaneGeometry(52, 174), westRoughTurfMat);
  westCourseBase.rotation.x = -Math.PI / 2;
  westCourseBase.position.set(-260, 0.045, 512);
  westCourseBase.receiveShadow = true;
  golf.add(westCourseBase);

  // --------------------------------------------------------------------------
  // 1C. SUBTLE GLACIAL ELEVATION MOUNDS & HOLE-DIVIDING CONTOURS
  // (Smooth low rolling berms framed outside greens, bunkers, ponds & mission spawns)
  // --------------------------------------------------------------------------
  const contourMounds = [
    // Perimeter & hole-framing rolling hills inspired by Alister MacKenzie's Ann Arbor topography
    { x: -194, z: 462, rx: 14, rz: 20, h: 0.95, rot: 0.18 },
    { x: -192, z: 530, rx: 14, rz: 22, h: 0.88, rot: -0.12 },
    { x: -140, z: 454, rx: 13, rz: 16, h: 0.82, rot: 0.25 },
    { x: -140, z: 562, rx: 15, rz: 18, h: 0.92, rot: -0.20 },
    { x: -84,  z: 450, rx: 14, rz: 15, h: 0.78, rot: 0.10 },
    { x: -84,  z: 506, rx: 13, rz: 18, h: 0.86, rot: -0.15 },
    { x: -80,  z: 536, rx: 12, rz: 14, h: 0.72, rot: 0.22 },
    { x: -24,  z: 472, rx: 11, rz: 19, h: 0.98, rot: -0.08 },
    { x: -24,  z: 546, rx: 11, rz: 20, h: 0.90, rot: 0.12 },
    { x: -152, z: 590, rx: 16, rz: 9,  h: 0.70, rot: 0.05 },
    { x: -64,  z: 590, rx: 16, rz: 9,  h: 0.74, rot: -0.06 },
    { x: -276, z: 542, rx: 10, rz: 15, h: 0.76, rot: 0.10 },
    { x: -276, z: 582, rx: 10, rz: 14, h: 0.68, rot: -0.14 },
  ];
  const domeGeo = new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.5);
  {
    const mInst = new THREE.InstancedMesh(domeGeo, moundRoughMat, contourMounds.length);
    mInst.receiveShadow = true;
    mInst.castShadow = false;
    const cm4 = new THREE.Matrix4();
    const cPos = new THREE.Vector3();
    const cQuat = new THREE.Quaternion();
    const cScl = new THREE.Vector3();
    const yAxis = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < contourMounds.length; i++) {
      const m = contourMounds[i];
      cPos.set(m.x, -0.05, m.z);
      cQuat.setFromAxisAngle(yAxis, m.rot || 0);
      cScl.set(m.rx, m.h, m.rz);
      cm4.compose(cPos, cQuat, cScl);
      mInst.setMatrixAt(i, cm4);
    }
    if (mInst.instanceMatrix) mInst.instanceMatrix.needsUpdate = true;
    if (typeof mInst.computeBoundingSphere === 'function') mInst.computeBoundingSphere();
    else mInst.frustumCulled = false;
    golf.add(mInst);
  }

  // --------------------------------------------------------------------------
  // 1D. SWEEPING CURVED FAIRWAYS (ShapeGeometry ribbons, Y = 0.095)
  // --------------------------------------------------------------------------
  const fairwayDefs = [
    {
      // Hole 1: West Championship Par 4 (South -> North subtle S-dogleg weaving past bunkers & west pond)
      center: [
        [-176, 578],
        [-170, 548],
        [-159, 514],
        [-162, 478],
        [-166, 448],
      ],
      widths: [18, 28, 30, 27, 22],
      stripeAngle: 0.34,
    },
    {
      // Hole 2: Center Signature Par 5 (North -> South graceful double-dogleg around center bunker & pond)
      center: [
        [-116, 448],
        [-106, 478],
        [-108, 512],
        [-105, 548],
        [-104, 576],
      ],
      widths: [20, 30, 32, 29, 24],
      stripeAngle: -0.38,
    },
    {
      // Hole 3: East Ridge Par 4 (South -> North scenic dogleg curving around the East Pond)
      center: [
        [-42, 576],
        [-58, 550],
        [-64, 518],
        [-52, 480],
        [-44, 448],
      ],
      widths: [19, 26, 28, 27, 22],
      stripeAngle: 0.42,
    },
    {
      // Hole 10: West Nine Par 4 south of Clubhouse Lot (curving smoothly past West Nine Bunker)
      center: [
        [-260, 536],
        [-255, 554],
        [-256, 572],
        [-258, 584],
      ],
      widths: [17, 24, 24, 20],
      stripeAngle: -0.28,
    },
  ];
  for (const fw of fairwayDefs) {
    const poly = buildFairwayRibbonPolygon(fw.center, fw.widths, 9);
    const fwGeo = createPlanarShapeGeometry(poly, { tileMeters: 16, stripeAngle: fw.stripeAngle });
    const fwMesh = new THREE.Mesh(fwGeo, fairwayTurfMat);
    fwMesh.position.y = 0.095;
    fwMesh.receiveShadow = true;
    fwMesh.castShadow = false;
    golf.add(fwMesh);
  }

  // --------------------------------------------------------------------------
  // 1E. WINDING PAVED CART PATHS (Smooth spline ribbons, Y = 0.122)
  // --------------------------------------------------------------------------
  const cartPathRoutes = [
    // East Course Main Scenic Loop (S Main crossing -> Hole 1 Green -> Hole 2 Tee -> Hole 3 Green -> East Flank -> Hole 3 Tee -> Hole 2 Green -> Hole 1 Tee -> West Flank)
    {
      pts: [
        [-205, 484],
        [-190, 464],
        [-184, 440],
        [-152, 434],
        [-128, 444],
        [-126, 476],
        [-124, 496],
        [-94,  495],
        [-74,  482],
        [-32,  456],
        [-24,  484],
        [-24,  526],
        [-26,  564],
        [-34,  588],
        [-74,  590],
        [-122, 588],
        [-168, 590],
        [-194, 572],
        [-198, 530],
        [-198, 496],
        [-205, 484],
      ],
      width: 2.65,
    },
    // West Clubhouse Cart Staging East Exit -> S Main St Golf Crossing (meets apron cleanly without overlap!)
    {
      pts: [
        [-243.1, 478.2],
        [-239.2, 480.2],
        [-235.2, 483.2],
      ],
      width: 2.8,
    },
    // Clubhouse Staging West Exit -> West Lot Edge -> Hole 10 Tee -> Hole 10 Green
    {
      pts: [
        [-276.9, 478.2],
        [-283.8, 487.0],
        [-284.0, 518.0],
        [-274.0, 529.0],
        [-250.0, 534.0],
        [-242.0, 558.0],
        [-244.0, 582.0],
      ],
      width: 2.45,
    },
  ];
  for (const route of cartPathRoutes) {
    const stripGeo = createSplineStripGeometry(route.pts, route.width, {
      segmentsPerSpan: 7,
      uvTileLen: 5.5,
      closed: false,
    });
    const stripMesh = new THREE.Mesh(stripGeo, cartPathMat);
    stripMesh.position.y = 0.122;
    stripMesh.receiveShadow = true;
    stripMesh.castShadow = false;
    golf.add(stripMesh);
  }

  // --------------------------------------------------------------------------
  // 1F. SCULPTED KIDNEY/OVAL PUTTING GREENS, FRINGES, PIN CUPS & WAVING FLAGS
  // --------------------------------------------------------------------------
  const flagRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, side: THREE.DoubleSide });
  const flagMaizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.42, side: THREE.DoubleSide });
  const pinPoleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
  const cupLinerMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  const flagPivots = [];

  // Shared flagstick & cup geometries
  const cupOuterGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12);
  const cupInnerGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.07, 12);
  const pinStickGeo = new THREE.CylinderGeometry(0.036, 0.036, 2.85, 7);
  const pinFinialGeo = new THREE.SphereGeometry(0.065, 8, 6);
  const flagSeg1Geo = new THREE.PlaneGeometry(0.56, 0.54);
  const flagSeg2Geo = new THREE.PlaneGeometry(0.46, 0.44);

  const greens = [
    { x: -166, z: 444, rx: 12.2, rz: 8.8,  rot: 0.28,  kidney: 0.42, phase: 0.4, pinOff: [2.2, -1.1],  color: 'red',   stripe: 0.5 },
    { x: -104, z: 580, rx: 13.4, rz: 9.2,  rot: -0.22, kidney: -0.45, phase: 1.5, pinOff: [-2.4, 0.8], color: 'maize', stripe: -0.4 },
    { x: -44,  z: 444, rx: 11.8, rz: 8.4,  rot: -0.34, kidney: 0.38, phase: 2.3, pinOff: [1.8, 1.3],   color: 'red',   stripe: 0.25 },
    { x: -258, z: 584, rx: 10.6, rz: 7.4,  rot: 0.18,  kidney: -0.35, phase: 0.9, pinOff: [-1.5, -0.8], color: 'maize', stripe: -0.2 },
    // Clubhouse Warm-Up Practice Putting Green on the North Lawn (Z = 437, clear of Stadium Blvd & Clubhouse)
    { x: -260, z: 437, rx: 9.4,  rz: 4.8,  rot: 0.04,  kidney: 0.22, phase: 1.1, pinOff: null, practice: true, stripe: 0.0 },
  ];

  for (let gi = 0; gi < greens.length; gi++) {
    const gr = greens[gi];
    // Outer fringe / collar (Y = 0.142)
    const collarPts = buildOrganicBlobPoints(gr.x, gr.z, gr.rx + 2.1, gr.rz + 1.9, {
      samples: 36, rot: gr.rot, kidney: gr.kidney, lobe2: 0.07, lobe3: 0.04, phase: gr.phase,
    });
    const collarMesh = new THREE.Mesh(
      createPlanarShapeGeometry(collarPts, { tileMeters: 10, stripeAngle: gr.stripe }),
      collarTurfMat
    );
    collarMesh.position.y = 0.142;
    collarMesh.receiveShadow = true;
    golf.add(collarMesh);

    // Subtle elevated beveled green apron mound (soft 0.04m rise around green edge)
    const greenPts = buildOrganicBlobPoints(gr.x, gr.z, gr.rx, gr.rz, {
      samples: 36, rot: gr.rot, kidney: gr.kidney, lobe2: 0.07, lobe3: 0.04, phase: gr.phase,
    });
    const greenMesh = new THREE.Mesh(
      createPlanarShapeGeometry(greenPts, { tileMeters: 7.5, stripeAngle: gr.stripe }),
      puttingGreenMat
    );
    greenMesh.position.y = 0.178;
    greenMesh.receiveShadow = true;
    golf.add(greenMesh);

    const addPinFlag = (px, pz, isMaize, phaseSeed, shortPin = false) => {
      const liner = new THREE.Mesh(cupOuterGeo, cupLinerMat);
      liner.position.set(px, 0.165, pz);
      const hole = new THREE.Mesh(cupInnerGeo, ARCH_MATS.darkIron);
      hole.position.set(px, 0.17, pz);
      const stickH = shortPin ? 1.55 : 2.85;
      const pin = new THREE.Mesh(pinStickGeo, pinPoleMat);
      pin.scale.y = stickH / 2.85;
      pin.position.set(px, 0.18 + stickH * 0.5, pz);
      const finial = new THREE.Mesh(pinFinialGeo, isMaize ? flagMaizeMat : flagRedMat);
      finial.position.set(px, 0.18 + stickH + 0.04, pz);

      const pivot = new THREE.Group();
      pivot.position.set(px, 0.18 + stickH - (shortPin ? 0.20 : 0.30), pz);
      const mat = isMaize ? flagMaizeMat : flagRedMat;
      const flagSc = shortPin ? 0.62 : 1.0;
      const seg1 = new THREE.Mesh(flagSeg1Geo, mat);
      seg1.scale.set(flagSc, flagSc, flagSc);
      seg1.position.x = shortPin ? 0.18 : 0.28;
      const tailPivot = new THREE.Group();
      tailPivot.position.x = shortPin ? 0.34 : 0.54;
      const seg2 = new THREE.Mesh(flagSeg2Geo, mat);
      seg2.scale.set(flagSc, flagSc, flagSc);
      seg2.position.x = shortPin ? 0.14 : 0.22;
      tailPivot.add(seg2);
      pivot.add(seg1, tailPivot);

      golf.add(liner, hole, pin, finial, pivot);
      flagPivots.push({ pivot, tailPivot, phase: phaseSeed });
    };

    if (gr.practice) {
      addPinFlag(gr.x - 4.4, gr.z - 0.6, true, 0.4, true);
      addPinFlag(gr.x + 0.4, gr.z + 1.0, false, 1.9, true);
      addPinFlag(gr.x + 4.8, gr.z - 0.8, true, 3.2, true);
    } else if (gr.pinOff) {
      addPinFlag(gr.x + gr.pinOff[0], gr.z + gr.pinOff[1], gr.color === 'maize', gi * 1.35, false);
    }
  }

  // --------------------------------------------------------------------------
  // 1G. RAISED TEE BOXES + COLORED TEE MARKERS + BALL WASHERS & BENCHES
  // --------------------------------------------------------------------------
  const teeMarkerBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35 });
  const teeMarkerMaize = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.35 });
  const teeMarkerRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const washerGreenMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.42, metalness: 0.35 });
  const markerSphereGeo = new THREE.SphereGeometry(0.15, 8, 6);
  const washerPostGeo = new THREE.CylinderGeometry(0.045, 0.055, 1.15, 7);
  const washerHeadGeo = new THREE.BoxGeometry(0.24, 0.32, 0.22);

  const teeBoxes = [
    // Hole 1 Tee (South end of West Fairway, aiming North)
    { x: -176, z: 584, w: 9.0, d: 6.2, rotY: 0.08,  holeNum: '1', par: 'PAR 4 • 418 YDS' },
    // Hole 2 Tee (North end of Center Fairway near Stadium Blvd, aiming South)
    { x: -116, z: 438, w: 9.4, d: 6.4, rotY: Math.PI - 0.1, holeNum: '2', par: 'PAR 5 • 545 YDS' },
    // Hole 3 Tee (South end of East Fairway, aiming North-West)
    { x: -39,  z: 584, w: 8.8, d: 6.0, rotY: -0.22, holeNum: '3', par: 'PAR 4 • 392 YDS' },
    // Hole 10 Tee (West Nine south of Clubhouse Lot, aiming South)
    { x: -261, z: 531, w: 8.4, d: 5.6, rotY: Math.PI + 0.06, holeNum: '10', par: 'PAR 4 • 384 YDS' },
  ];

  const benchWoodBoxes = [];
  const benchIronBoxes = [];

  for (const tb of teeBoxes) {
    const tg = new THREE.Group();
    tg.position.set(tb.x, 0.08, tb.z);
    tg.rotation.y = tb.rotY;

    // Stepped beveled raised tee pad mound (base turf skirt + crisp flat tee deck top at Y = 0.25)
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(tb.w + 1.4, 0.12, tb.d + 1.4), collarTurfMat);
    skirt.position.y = 0.06;
    skirt.receiveShadow = true;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(tb.w, 0.16, tb.d), teeBoxMat);
    deck.position.y = 0.14;
    deck.receiveShadow = true;
    tg.add(skirt, deck);

    // Colored Championship (Blue), Regular (Maize) & Forward (Red) Tee Marker pairs
    const rows = [
      { zOff: 1.6,  mat: teeMarkerBlue },
      { zOff: 0.0,  mat: teeMarkerMaize },
      { zOff: -1.6, mat: teeMarkerRed },
    ];
    for (const r of rows) {
      for (const sx of [-2.4, 2.4]) {
        const mk = new THREE.Mesh(markerSphereGeo, r.mat);
        mk.position.set(sx, 0.30, r.zOff);
        tg.add(mk);
      }
    }

    // Ball Washer + Towel Post on right shoulder of tee deck
    const wPost = new THREE.Mesh(washerPostGeo, washerGreenMat);
    wPost.position.set(tb.w * 0.5 + 1.25, 0.58, 0.6);
    const wHead = new THREE.Mesh(washerHeadGeo, washerGreenMat);
    wHead.position.set(tb.w * 0.5 + 1.25, 1.18, 0.6);
    const wKnob = new THREE.Mesh(markerSphereGeo, teeMarkerMaize);
    wKnob.scale.set(0.55, 0.55, 0.55);
    wKnob.position.set(tb.w * 0.5 + 1.25, 1.40, 0.6);
    tg.add(wPost, wHead, wKnob);

    // Small Cedar Hole Info Sign Post
    const sPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), GOLF_TIMBER_MAT);
    sPost.position.set(-tb.w * 0.5 - 1.25, 0.58, 0.5);
    const sPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.08), ARCH_MATS.brassGold);
    sPlaque.position.set(-tb.w * 0.5 - 1.25, 1.12, 0.5);
    sPlaque.rotation.x = -0.35;
    tg.add(sPost, sPlaque);

    golf.add(tg);

    // Wooden Tee Bench positioned cleanly beside the tee box (shared geometries, knockable prop!)
    const cosY = Math.cos(tb.rotY);
    const sinY = Math.sin(tb.rotY);
    const localBx = tb.w * 0.5 + 2.4;
    const localBz = -1.2;
    const bx = tb.x + localBx * cosY + localBz * sinY;
    const bz = tb.z - localBx * sinY + localBz * cosY;
    const bRot = tb.rotY - Math.PI / 2;
    if (props) {
      const bg = new THREE.Group();
      bg.position.set(bx, 0.04, bz);
      bg.rotation.y = bRot;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.07, 0.46), GOLF_CEDAR_MAT);
      seat.position.y = 0.44;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.38, 0.07), GOLF_CEDAR_MAT);
      back.position.set(0, 0.74, -0.21);
      for (const side of [-0.7, 0.7]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 0.46), ARCH_MATS.darkIron);
        leg.position.set(side, 0.22, 0);
        bg.add(leg);
      }
      bg.add(seat, back);
      golf.add(bg);
      props.push({
        mesh: bg,
        x: bx, z: bz, baseY: 0.04,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bx, origZ: bz, origRotY: bRot,
        kind: 'bench', sfx: 'wood', speedMult: 0.92, radius: 0.78, height: 1.0,
      });
    } else {
      const bc = Math.cos(bRot);
      const bs = Math.sin(bRot);
      benchWoodBoxes.push(
        { x: bx, y: 0.48, z: bz, w: 1.85, h: 0.07, d: 0.46, rotY: bRot },
        { x: bx - bs * 0.21, y: 0.78, z: bz - bc * 0.21, w: 1.85, h: 0.38, d: 0.07, rotY: bRot }
      );
      for (const side of [-0.7, 0.7]) {
        benchIronBoxes.push({
          x: bx + bc * side,
          y: 0.26,
          z: bz - bs * side,
          w: 0.08,
          h: 0.44,
          d: 0.46,
          rotY: bRot,
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // 1H. ORGANIC SCULPTED SAND BUNKERS (Aligned to all 6 UM_GOLF_SAND_ZONES)
  // (Keep bunker centers & guard offsets (x+3.2, z+2.4) completely unobstructed!)
  // --------------------------------------------------------------------------
  const bunkerStyles = [
    { rot: 0.24,  kidney: 0.55, phase: 0.3, lipArcStart: -0.9, lipArcEnd: 1.2 },
    { rot: -0.28, kidney: -0.5, phase: 1.4, lipArcStart: 0.8,  lipArcEnd: 2.9 },
    { rot: -0.22, kidney: 0.48, phase: 2.1, lipArcStart: -1.1, lipArcEnd: 1.0 },
    { rot: 0.16,  kidney: -0.52, phase: 0.9, lipArcStart: 1.2, lipArcEnd: 3.4 },
    { rot: 0.32,  kidney: 0.46, phase: 2.6, lipArcStart: -0.7, lipArcEnd: 1.5 },
    { rot: -0.15, kidney: 0.44, phase: 1.8, lipArcStart: 1.0,  lipArcEnd: 3.1 },
  ];
  const lipMoundGeo = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const bunkerLipList = [];

  for (let bi = 0; bi < UM_GOLF_SAND_ZONES.length; bi++) {
    const bk = UM_GOLF_SAND_ZONES[bi];
    const st = bunkerStyles[bi % bunkerStyles.length];

    // Sculpted organic recessed sand floor matching UM_GOLF_SAND_ZONES footprint (Y = 0.148)
    const sandPts = buildOrganicBlobPoints(bk.x, bk.z, bk.rx * 0.92, bk.rz * 0.90, {
      samples: 30, rot: st.rot, kidney: st.kidney, lobe2: 0.09, lobe3: 0.06, phase: st.phase,
    });
    const sandMesh = new THREE.Mesh(
      createPlanarShapeGeometry(sandPts, { tileMeters: 9, stripeAngle: st.rot }),
      sandBunkerMat
    );
    sandMesh.position.y = 0.148;
    sandMesh.receiveShadow = true;
    golf.add(sandMesh);

    // Subtle organic raised grass lips rimming the bunker edges (smooth, drivable mounds — batched into 1 InstancedMesh!)
    const lipPts = buildOrganicBlobPoints(bk.x, bk.z, bk.rx * 1.03, bk.rz * 1.05, {
      samples: 14, rot: st.rot, kidney: st.kidney, lobe2: 0.09, lobe3: 0.06, phase: st.phase,
    });
    for (let li = 0; li < lipPts.length; li++) {
      const a = (li / lipPts.length) * Math.PI * 2;
      const isBackLip = Math.sin(a - st.lipArcStart) > -0.15;
      bunkerLipList.push([
        lipPts[li][0],
        0.04,
        lipPts[li][1],
        isBackLip ? 3.2 : 2.4,
        isBackLip ? 0.42 : 0.24,
        isBackLip ? 2.8 : 2.1,
      ]);
    }
  }
  if (bunkerLipList.length > 0) {
    const lipInst = new THREE.InstancedMesh(lipMoundGeo, bunkerLipMat, bunkerLipList.length);
    lipInst.receiveShadow = true;
    lipInst.castShadow = false;
    const lm4 = new THREE.Matrix4();
    const lPos = new THREE.Vector3();
    const lQuat = new THREE.Quaternion();
    const lScl = new THREE.Vector3();
    for (let i = 0; i < bunkerLipList.length; i++) {
      const [lx, ly, lz, sx, sy, sz] = bunkerLipList[i];
      lPos.set(lx, ly, lz);
      lScl.set(sx, sy, sz);
      lm4.compose(lPos, lQuat, lScl);
      lipInst.setMatrixAt(i, lm4);
    }
    if (lipInst.instanceMatrix) lipInst.instanceMatrix.needsUpdate = true;
    if (typeof lipInst.computeBoundingSphere === 'function') lipInst.computeBoundingSphere();
    else lipInst.frustumCulled = false;
    golf.add(lipInst);
  }

  // --------------------------------------------------------------------------
  // 1I. NATURAL WATER HAZARD PONDS (Aligned to both UM_GOLF_WATER_ZONES)
  // (Organic banks, reflective surface, shoreline boulders, reeds/cattails & fountains)
  // --------------------------------------------------------------------------
  const pondBankMat = new THREE.MeshStandardMaterial({
    color: 0x6e6450,
    roughness: 0.95,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const pondFoamMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.42 });
  const boulderMats = [
    new THREE.MeshStandardMaterial({ color: 0x7c7b74, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0x918879, roughness: 0.90 }),
  ];
  const reedStalkMat = new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.88 });
  const cattailTopMat = new THREE.MeshStandardMaterial({ color: 0x5c361d, roughness: 0.86 });

  const rockGeo = new THREE.DodecahedronGeometry(0.62, 0);
  const reedGeo = new THREE.CylinderGeometry(0.025, 0.04, 1.35, 5);
  const cattailGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.28, 6);

  const pondJets = [];
  const pondRipples = [];
  const reedPositions = [];
  const cattailPositions = [];

  for (let pi = 0; pi < UM_GOLF_WATER_ZONES.length; pi++) {
    const pz = UM_GOLF_WATER_ZONES[pi];
    const pRot = pi === 0 ? 0.22 : -0.32;
    const pKidney = pi === 0 ? -0.35 : 0.42;

    // Natural earth/pebble shoreline bank edging (Y = 0.132)
    const bankPts = buildOrganicBlobPoints(pz.x, pz.z, pz.rx * 1.08, pz.rz * 1.09, {
      samples: 34, rot: pRot, kidney: pKidney, lobe2: 0.11, lobe3: 0.07, phase: pi * 1.7,
    });
    const bankMesh = new THREE.Mesh(
      createPlanarShapeGeometry(bankPts, { tileMeters: 10 }),
      pondBankMat
    );
    bankMesh.position.y = 0.132;
    bankMesh.receiveShadow = true;
    golf.add(bankMesh);

    // Reflective water hazard surface (Y = 0.158)
    const waterPts = buildOrganicBlobPoints(pz.x, pz.z, pz.rx * 0.96, pz.rz * 0.96, {
      samples: 34, rot: pRot, kidney: pKidney, lobe2: 0.11, lobe3: 0.07, phase: pi * 1.7,
    });
    const waterMesh = new THREE.Mesh(
      createPlanarShapeGeometry(waterPts, { tileMeters: 14 }),
      pondWaterMat
    );
    waterMesh.position.y = 0.158;
    waterMesh.receiveShadow = true;
    golf.add(waterMesh);

    // Natural shoreline boulder clusters & marsh reed / cattail tufts along outer bank
    const rimPts = buildOrganicBlobPoints(pz.x, pz.z, pz.rx * 1.02, pz.rz * 1.02, {
      samples: 16, rot: pRot, kidney: pKidney, lobe2: 0.11, lobe3: 0.07, phase: pi * 1.7,
    });
    for (let ri = 0; ri < rimPts.length; ri++) {
      const [rxp, rzp] = rimPts[ri];
      // Keep the side closest to Center Pond Bunker (-112, 512) clear of big rocks
      if (Math.hypot(rxp - (-112), rzp - 512) < 16) continue;

      if (ri % 3 === 0) {
        const rock = new THREE.Mesh(rockGeo, boulderMats[ri % 2]);
        const sc = 0.72 + ((ri * 7 + pi * 3) % 5) * 0.18;
        rock.scale.set(sc * 1.25, sc * 0.58, sc * 1.05);
        rock.rotation.set(0.2, ri * 1.1, 0.15);
        rock.position.set(rxp, 0.24, rzp);
        rock.castShadow = false;
        golf.add(rock);
      }
      if (ri % 2 === 1) {
        for (let k = 0; k < 5; k++) {
          const ang = k * 1.25 + ri;
          const dist = 0.22 + (k % 3) * 0.24;
          const ox = rxp + Math.cos(ang) * dist;
          const oz = rzp + Math.sin(ang) * dist;
          const hScale = 0.75 + ((k + ri) % 4) * 0.18;
          reedPositions.push([ox, oz, hScale, (k % 2 === 0 ? 0.12 : -0.10)]);
          if (k < 2) cattailPositions.push([ox, oz, hScale]);
        }
      }
    }

    // Subtle Pond Aerator Fountain Plume & Animated Expanding Ripple Ring
    const jet = new THREE.Mesh(
      new THREE.ConeGeometry(0.58, 2.25, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.68 })
    );
    jet.position.set(pz.x, 1.28, pz.z);
    const ripple = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.65, 22), pondFoamMat);
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.set(pz.x, 0.172, pz.z);
    golf.add(jet, ripple);
    pondJets.push(jet);
    pondRipples.push(ripple);
  }

  // Batch all shoreline reeds & cattail heads into 2 lightweight InstancedMeshes (castShadow = false)
  if (reedPositions.length > 0) {
    const rInst = new THREE.InstancedMesh(reedGeo, reedStalkMat, reedPositions.length);
    const m4 = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const axisZ = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < reedPositions.length; i++) {
      const [rx, rz, hs, tilt] = reedPositions[i];
      pos.set(rx, 0.12 + 0.65 * hs, rz);
      quat.setFromAxisAngle(axisZ, tilt);
      scl.set(1, hs, 1);
      m4.compose(pos, quat, scl);
      rInst.setMatrixAt(i, m4);
    }
    if (rInst.instanceMatrix) rInst.instanceMatrix.needsUpdate = true;
    if (typeof rInst.computeBoundingSphere === 'function') rInst.computeBoundingSphere();
    else rInst.frustumCulled = false;
    golf.add(rInst);
  }
  if (cattailPositions.length > 0) {
    const cInst = new THREE.InstancedMesh(cattailGeo, cattailTopMat, cattailPositions.length);
    const m4 = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < cattailPositions.length; i++) {
      const [cx, cz, hs] = cattailPositions[i];
      pos.set(cx, 0.12 + 1.18 * hs, cz);
      m4.compose(pos, quat, scl);
      cInst.setMatrixAt(i, m4);
    }
    if (cInst.instanceMatrix) cInst.instanceMatrix.needsUpdate = true;
    if (typeof cInst.computeBoundingSphere === 'function') cInst.computeBoundingSphere();
    else cInst.frustumCulled = false;
    golf.add(cInst);
  }

  // --------------------------------------------------------------------------
  // 1J. CLUBHOUSE PARKING LOT, LIMESTONE CURB EDGING, CART APRON & PARKED CARTS
  // (Preserves exact stall rows at z=488 & z=516, driveway at (-234,502),
  //  mission beacon at (-240,502), and parked vehicles at (-258,502) & (-264,502)!)
  // --------------------------------------------------------------------------
  const clubLot = new THREE.Mesh(new THREE.BoxGeometry(44, 0.12, 36), lotAsphaltMat);
  clubLot.position.set(-260, 0.06, 502);
  clubLot.receiveShadow = true;
  const clubDrive = new THREE.Mesh(new THREE.BoxGeometry(22, 0.12, 11), lotAsphaltMat);
  clubDrive.position.set(-234, 0.06, 502);
  clubDrive.receiveShadow = true;
  golf.add(clubLot, clubDrive);

  // Crisp limestone parking lot perimeter curbs + cart staging apron (Z = 475.1..481.3)
  const cartApron = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), cartPathMat);
  cartApron.rotation.x = -Math.PI / 2;
  cartApron.position.set(-260, 0.125, 478.2);
  cartApron.receiveShadow = true;
  golf.add(cartApron);

  const curbBoxes = [
    // North, South, West & split East curbs framing the Clubhouse lot (-282..-238, 484..520)
    { x: -260, y: 0.14, z: 483.7, w: 44.8, h: 0.18, d: 0.55 },
    { x: -260, y: 0.14, z: 520.3, w: 44.8, h: 0.18, d: 0.55 },
    { x: -282.3, y: 0.14, z: 502, w: 0.55, h: 0.18, d: 37.1 },
    { x: -237.7, y: 0.14, z: 489.6, w: 0.55, h: 0.18, d: 11.4 },
    { x: -237.7, y: 0.14, z: 514.4, w: 0.55, h: 0.18, d: 11.4 },
    // Short stone entry cheek curbs flanking driveway to S Main St
    { x: -231.0, y: 0.14, z: 496.2, w: 12.8, h: 0.18, d: 0.45 },
    { x: -231.0, y: 0.14, z: 507.8, w: 12.8, h: 0.18, d: 0.45 },
  ];
  const curbInst = createBatchedBoxInstances(curbBoxes, ARCH_MATS.limestoneLight, { castShadow: false, receiveShadow: true });
  if (curbInst) golf.add(curbInst);

  // White parking stripes in Clubhouse parking lot (batched into 1 InstancedMesh!)
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const stripeBoxes = [];
  for (let sx = -278; sx <= -242; sx += 4.5) {
    stripeBoxes.push(
      { x: sx, y: 0.134, z: 488, w: 0.18, h: 0.014, d: 5.2 },
      { x: sx, y: 0.134, z: 516, w: 0.18, h: 0.014, d: 5.2 }
    );
  }
  const stripeInst = createBatchedBoxInstances(stripeBoxes, stripeMat, { castShadow: false, receiveShadow: false });
  if (stripeInst) golf.add(stripeInst);

  // Landscaped evergreen boxwood shrubs flanking the clubhouse lot corners (1 InstancedMesh!)
  const shrubGeo = new THREE.DodecahedronGeometry(0.75, 1);
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x2b6830, roughness: 0.88 });
  const shrubSpots = [
    [-280.5, 482.5], [-278.8, 482.5], [-241.2, 482.5], [-239.5, 482.5],
    [-280.5, 521.6], [-278.6, 521.6], [-241.0, 521.6], [-239.2, 521.6],
    [-236.2, 495.2], [-236.2, 508.8],
  ];
  {
    const shInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubSpots.length);
    const sm4 = new THREE.Matrix4();
    const sPos = new THREE.Vector3();
    const sQuat = new THREE.Quaternion();
    const sScl = new THREE.Vector3(1.1, 0.72, 1.0);
    for (let i = 0; i < shrubSpots.length; i++) {
      sPos.set(shrubSpots[i][0], 0.48, shrubSpots[i][1]);
      sm4.compose(sPos, sQuat, sScl);
      shInst.setMatrixAt(i, sm4);
    }
    if (shInst.instanceMatrix) shInst.instanceMatrix.needsUpdate = true;
    if (typeof shInst.computeBoundingSphere === 'function') shInst.computeBoundingSphere();
    else shInst.frustumCulled = false;
    golf.add(shInst);
  }

  // 7 Detailed Parked UM Golf Carts (4 at Clubhouse Staging Apron + 3 along scenic cart path turnouts!)
  const parkedCarts = [
    { x: -272.5, z: 478.2, rotY: 0.12,  cream: false },
    { x: -268.2, z: 478.2, rotY: 0.08,  cream: true },
    { x: -263.9, z: 478.2, rotY: 0.05,  cream: false },
    { x: -259.6, z: 478.2, rotY: 0.10,  cream: true },
    // Course cart-path turnouts (clear of fairways, bunkers, and mission spawns!)
    { x: -186.5, z: 583.0, rotY: 0.35,  cream: false },
    { x: -129.0, z: 441.0, rotY: 3.05,  cream: true },
    { x: -29.0,  z: 582.5, rotY: -0.25, cream: false },
  ];
  for (const pc of parkedCarts) {
    golf.add(buildDetailedGolfCart3D(pc.x, pc.z, pc.rotY, pc.cream));
  }

  // --------------------------------------------------------------------------
  // 1K. YARDAGE STAKES, TEE BENCHES & WOODEN SPLIT-RAIL PERIMETER FENCING
  // --------------------------------------------------------------------------
  const stakeGeo = new THREE.CylinderGeometry(0.045, 0.055, 1.12, 6);
  const stakeCapGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.28, 6);
  const stakeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const stakeBlueMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.4 });
  const stakeRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });

  // 150-yd (Maize/Blue-White) and 100-yd (Red-White) yardage stakes along fairway edges
  const yardageStakes = [
    { x: -179, z: 518, is150: true },
    { x: -145, z: 486, is150: false },
    { x: -121, z: 526, is150: true },
    { x: -91,  z: 542, is150: false },
    { x: -75,  z: 518, is150: true },
    { x: -37,  z: 486, is150: false },
    { x: -246, z: 556, is150: false },
  ];
  for (const ys of yardageStakes) {
    const post = new THREE.Mesh(stakeGeo, stakeWhiteMat);
    post.position.set(ys.x, 0.62, ys.z);
    const band = new THREE.Mesh(stakeCapGeo, ys.is150 ? stakeBlueMat : stakeRedMat);
    band.position.set(ys.x, 1.06, ys.z);
    golf.add(post, band);
  }

  // Flush batched tee benches
  const bWoodInst = createBatchedBoxInstances(benchWoodBoxes, GOLF_CEDAR_MAT, { castShadow: false, receiveShadow: true });
  const bIronInst = createBatchedBoxInstances(benchIronBoxes, ARCH_MATS.darkIron, { castShadow: false, receiveShadow: false });
  if (bWoodInst) golf.add(bWoodInst);
  if (bIronInst) golf.add(bIronInst);

  // Subtle Wooden Split-Rail Fencing along road edges (wide open shortcut gaps, batched, zero colliders!)
  const fencePostBoxes = [];
  const fenceRailBoxes = [];
  const addSplitRailRun = (x1, z1, x2, z2, step = 4.6) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const totalLen = Math.hypot(dx, dz);
    const count = Math.max(1, Math.round(totalLen / step));
    const rotY = Math.atan2(dx, dz);
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      fencePostBoxes.push({ x: px, y: 0.54, z: pz, w: 0.16, h: 1.04, d: 0.16, rotY });
      if (i < count) {
        const mx = px + (dx / count) * 0.5;
        const mz = pz + (dz / count) * 0.5;
        const segLen = totalLen / count + 0.08;
        fenceRailBoxes.push(
          { x: mx, y: 0.86, z: mz, w: 0.08, h: 0.11, d: segLen, rotY },
          { x: mx, y: 0.48, z: mz, w: 0.08, h: 0.11, d: segLen, rotY }
        );
      }
    }
  };

  // Stadium Blvd North Edge (leaves wide open shortcut gaps between runs + clears entrance monument at -196,430)
  addSplitRailRun(-184, 425.8, -142, 425.8);
  addSplitRailRun(-96,  425.8, -56,  425.8);
  addSplitRailRun(-284, 425.8, -242, 425.8);
  // S State St East Edge (open middle shortcut gap)
  addSplitRailRun(-15.2, 434, -15.2, 480);
  addSplitRailRun(-15.2, 536, -15.2, 588);
  // W Eisenhower Pkwy South Edge (open middle gap)
  addSplitRailRun(-196, 597.8, -148, 597.8);
  addSplitRailRun(-74,  597.8, -26,  597.8);
  addSplitRailRun(-282, 597.8, -242, 597.8);
  // S Main St East Course Edge (leaves wide cart crossing at Z = 472..498 & shortcut gap south)
  addSplitRailRun(-205.0, 438, -205.0, 470);
  addSplitRailRun(-205.0, 514, -205.0, 560);

  const postInst = createBatchedBoxInstances(fencePostBoxes, GOLF_TIMBER_MAT, { castShadow: false, receiveShadow: false });
  const railInst = createBatchedBoxInstances(fenceRailBoxes, GOLF_CEDAR_MAT, { castShadow: false, receiveShadow: false });
  if (postInst) golf.add(postInst);
  if (railInst) golf.add(railInst);

  // --------------------------------------------------------------------------
  // 1L. NATURAL MULTI-SPECIES TREE LINES (Oaks, Maples & Michigan White Pines)
  // (Programmatically filtered so zero trees ever overlap greens, tees, bunkers,
  //  ponds, fairways, cart paths, parking lot, clubhouse, or mission beacons/briefcases!)
  // --------------------------------------------------------------------------
  const isTreePositionClear = (x, z) => {
    // Keep within course boundaries with sidewalk buffer
    const inEast = x >= -202 && x <= -18 && z >= 429 && z <= 594;
    const inWest = x >= -283 && x <= -237 && z >= 429 && z <= 594;
    if (!inEast && !inWest) return false;
    // Clear Clubhouse, Practice Green, Cart Staging & Parking Lot + Driveway
    if (x >= -285 && x <= -232 && z >= 430 && z <= 525) {
      // Allow scenic perimeter trees only on the very far NW & NE corners of Clubhouse lawn
      if (!(z < 448 && (x < -274 || x > -244))) return false;
    }
    // Clear Monument Sign (-196, 430) & Sand Trap Sabotage mission spawns (-240,502), (-258,502), (-264,502), (-120,488)
    if (Math.hypot(x - (-196), z - 430) < 11) return false;
    if (Math.hypot(x - (-120), z - 488) < 10) return false;
    // Clear all 6 Sand Bunkers + Sand Trap Sabotage guard offsets (bk.x + 3.2, bk.z + 2.4)
    for (const bk of UM_GOLF_SAND_ZONES) {
      const nx = (x - bk.x) / (bk.rx + 4.5);
      const nz = (z - bk.z) / (bk.rz + 4.5);
      if (nx * nx + nz * nz <= 1.0) return false;
      if (Math.hypot(x - (bk.x + 3.2), z - (bk.z + 2.4)) < 7.0) return false;
    }
    // Clear both Water Hazard Ponds + shoreline buffer
    for (const pz of UM_GOLF_WATER_ZONES) {
      const nx = (x - pz.x) / (pz.rx + 4.5);
      const nz = (z - pz.z) / (pz.rz + 4.5);
      if (nx * nx + nz * nz <= 1.0) return false;
    }
    // Clear all Putting Greens & Collars
    for (const gr of greens) {
      const nx = (x - gr.x) / (gr.rx + 5.5);
      const nz = (z - gr.z) / (gr.rz + 5.5);
      if (nx * nx + nz * nz <= 1.0) return false;
    }
    // Clear all Tee Boxes & Benches
    for (const tb of teeBoxes) {
      if (Math.hypot(x - tb.x, z - tb.z) < 10.5) return false;
    }
    // Clear Fairway center corridors so holes stay open, scenic, and fast to drive!
    for (const fw of fairwayDefs) {
      const pts = sampleCatmullRom2D(fw.center, 6, false);
      for (let i = 0; i < pts.length; i++) {
        if (Math.hypot(x - pts[i][0], z - pts[i][1]) < 13.0) return false;
      }
    }
    // Clear Winding Cart Paths
    for (const rt of cartPathRoutes) {
      const pts = sampleCatmullRom2D(rt.pts, 5, false);
      for (let i = 0; i < pts.length; i++) {
        if (Math.hypot(x - pts[i][0], z - pts[i][1]) < 4.5) return false;
      }
    }
    return true;
  };

  // Curated natural groves framing the course perimeter & separating holes 1, 2, 3, and 10
  // Format: [x, z, species ('oak'|'maple'|'pine'), scale, toneIdx]
  const rawTreeGroves = [
    // North Stadium Blvd Perimeter Grove (framing views from The Big House!)
    [-198, 444, 'pine', 1.15, 0], [-195, 456, 'oak', 1.08, 0], [-197, 468, 'maple', 0.96, 1],
    [-144, 434, 'oak', 1.12, 0],  [-136, 446, 'pine', 1.22, 0], [-139, 458, 'maple', 1.02, 2],
    [-86,  434, 'pine', 1.18, 0], [-78,  444, 'oak', 1.10, 1], [-88,  454, 'maple', 0.95, 0],
    [-25,  434, 'oak', 1.14, 0],  [-20,  448, 'pine', 1.25, 0], [-21,  462, 'maple', 1.04, 1],

    // West Flank of Hole 1 (along S Main St, leaving wide S Main crossing clear)
    [-200, 508, 'pine', 1.16, 0], [-194, 520, 'oak', 1.05, 1], [-200, 536, 'maple', 0.98, 2],
    [-196, 548, 'pine', 1.20, 0], [-200, 562, 'oak', 1.12, 0], [-196, 584, 'maple', 1.00, 1],

    // Hole 1 / Hole 2 Scenic Fairway Divider Island Groves (creates unmistakable aerial hole definition!)
    [-138, 474, 'oak', 1.06, 0],  [-142, 486, 'pine', 1.14, 0],
    [-138, 542, 'maple', 1.02, 1], [-144, 554, 'oak', 1.12, 0], [-136, 566, 'pine', 1.18, 0],
    [-142, 578, 'oak', 1.05, 1],  [-134, 588, 'maple', 0.94, 2],

    // Hole 2 / Hole 3 Scenic Fairway Divider Island Groves
    [-84, 466, 'oak', 1.08, 0],   [-82, 480, 'pine', 1.15, 0],
    [-84, 508, 'oak', 1.10, 1],   [-86, 522, 'maple', 1.04, 2], [-80, 534, 'pine', 1.18, 0],
    [-76, 544, 'oak', 0.96, 0],   [-72, 582, 'maple', 1.02, 1],

    // East State St Perimeter Tree Line (tall pines & oaks framing Hole 3)
    [-20, 478, 'oak', 1.15, 0],   [-20, 496, 'pine', 1.26, 0], [-20, 512, 'maple', 1.06, 1],
    [-20, 534, 'pine', 1.22, 0],  [-20, 552, 'oak', 1.14, 0],  [-20, 570, 'maple', 1.02, 2],
    [-21, 588, 'pine', 1.16, 0],

    // South W Eisenhower Pkwy Perimeter Clusters
    [-186, 592, 'pine', 1.12, 0], [-160, 592, 'oak', 1.08, 1], [-148, 591, 'maple', 0.96, 0],
    [-86,  592, 'pine', 1.16, 0], [-62,  591, 'oak', 1.10, 0], [-52,  592, 'maple', 0.98, 2],

    // West Nine & Clubhouse Lawn Groves (framing the historic Clubhouse & Hole 10!)
    [-280, 434, 'oak', 1.12, 0],  [-277, 444, 'pine', 1.18, 0],
    [-240, 434, 'maple', 1.04, 1], [-241, 444, 'oak', 1.06, 0],
    [-280, 534, 'pine', 1.18, 0], [-280, 548, 'oak', 1.08, 0], [-279, 564, 'maple', 1.02, 2],
    [-280, 580, 'pine', 1.20, 0], [-276, 591, 'oak', 1.04, 1],
    [-239, 544, 'oak', 1.02, 0],  [-239, 566, 'pine', 1.14, 0], [-240, 588, 'maple', 0.96, 1],
  ];

  // Expand each anchor grove naturally with 1-2 companion trees for organic clustered silhouettes
  const candidateTrees = [];
  for (let i = 0; i < rawTreeGroves.length; i++) {
    const [gx, gz, sp, sc, tone] = rawTreeGroves[i];
    candidateTrees.push([gx, gz, sp, sc, tone]);
    const compAng = i * 2.17 + 0.5;
    const cx1 = gx + Math.cos(compAng) * 5.2;
    const cz1 = gz + Math.sin(compAng) * 5.2;
    const compSp = sp === 'pine' ? 'oak' : sp === 'oak' ? 'maple' : 'pine';
    candidateTrees.push([cx1, cz1, compSp, sc * 0.84, (tone + 1) % 3]);
  }

  const placedTrees = [];
  for (const cand of candidateTrees) {
    const [tx, tz] = cand;
    if (!isTreePositionClear(tx, tz)) continue;
    let tooClose = false;
    for (const pt of placedTrees) {
      if (Math.hypot(tx - pt[0], tz - pt[1]) < 4.2) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) placedTrees.push(cand);
  }

  // Weather-compatible canopy materials (exact hexes indexed by WeatherController in weather.js!)
  const golfCanopyMats = [
    new THREE.MeshStandardMaterial({ color: 0x2b6830, roughness: 0.85 }), // Deep Michigan Oak green
    new THREE.MeshStandardMaterial({ color: 0x3b7d34, roughness: 0.84 }), // Bright summer Maple green
    new THREE.MeshStandardMaterial({ color: 0xc86a19, roughness: 0.83 }), // Warm golden-amber Maple accent
    new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.83 }), // Rich crimson Maple accent
  ];
  const golfPineNeedleMat = new THREE.MeshStandardMaterial({ color: 0x225429, roughness: 0.86 });

  const trunkMatrices = [];
  const pineConeMatrices = [];
  const crownBuckets = golfCanopyMats.map(() => []);

  const m4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();

  for (let i = 0; i < placedTrees.length; i++) {
    const [tx, tz, sp, sc, tone] = placedTrees[i];
    if (registerCircleCollider) {
      const spMult = sp === 'oak' ? 1.12 : sp === 'pine' ? 0.90 : 0.96;
      const trunkR = Math.max(0.36, Math.min(0.64, 0.43 * sc * spMult));
      registerCircleCollider(tx, tz, trunkR, 'Golf Course Tree', { height: 7.5 * sc, kind: 'tree' });
    }
    if (sp === 'pine') {
      // Tall 3-tiered Michigan White Pine
      trunkMatrices.push([tx, 2.2 * sc, tz, 0.85 * sc, 1.25 * sc, 0.85 * sc]);
      pineConeMatrices.push([tx, 4.4 * sc, tz, 2.55 * sc, 3.8 * sc, 2.55 * sc]);
      pineConeMatrices.push([tx, 6.7 * sc, tz, 2.05 * sc, 3.4 * sc, 2.05 * sc]);
      pineConeMatrices.push([tx, 8.7 * sc, tz, 1.38 * sc, 2.7 * sc, 1.38 * sc]);
    } else if (sp === 'oak') {
      // Broad spreading Michigan Oak silhouette
      const bIdx = tone % 2; // Forest & summer greens
      trunkMatrices.push([tx, 1.9 * sc, tz, 1.12 * sc, 1.05 * sc, 1.12 * sc]);
      crownBuckets[bIdx].push([tx, 5.1 * sc, tz, 2.55 * sc, 1.95 * sc, 2.55 * sc]);
      crownBuckets[bIdx].push([tx + 1.45 * sc, 4.5 * sc, tz + 0.75 * sc, 1.80 * sc, 1.45 * sc, 1.72 * sc]);
      crownBuckets[bIdx].push([tx - 1.35 * sc, 4.65 * sc, tz - 0.85 * sc, 1.75 * sc, 1.42 * sc, 1.68 * sc]);
      crownBuckets[bIdx].push([tx + 0.25 * sc, 6.15 * sc, tz - 0.35 * sc, 1.65 * sc, 1.28 * sc, 1.60 * sc]);
    } else {
      // Ann Arbor Sugar Maple (taller rounded crown with occasional warm autumn accent!)
      const bIdx = (i % 7 === 0) ? 3 : (tone === 2 ? 2 : 1);
      trunkMatrices.push([tx, 2.05 * sc, tz, 0.92 * sc, 1.12 * sc, 0.92 * sc]);
      crownBuckets[bIdx].push([tx, 5.4 * sc, tz, 2.15 * sc, 2.35 * sc, 2.15 * sc]);
      crownBuckets[bIdx].push([tx + 1.05 * sc, 4.65 * sc, tz - 0.65 * sc, 1.50 * sc, 1.55 * sc, 1.50 * sc]);
      crownBuckets[bIdx].push([tx - 1.0 * sc, 4.8 * sc, tz + 0.75 * sc, 1.45 * sc, 1.50 * sc, 1.45 * sc]);
    }
  }

  const addInstancedBatch = (geo, mat, list) => {
    if (!list.length) return;
    const inst = new THREE.InstancedMesh(geo, mat, list.length);
    inst.castShadow = false;
    inst.receiveShadow = false;
    for (let k = 0; k < list.length; k++) {
      const [ix, iy, iz, sx, sy, sz] = list[k];
      pos.set(ix, iy, iz);
      scl.set(sx, sy, sz);
      m4.compose(pos, quat, scl);
      inst.setMatrixAt(k, m4);
    }
    if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
    if (typeof inst.computeBoundingSphere === 'function') inst.computeBoundingSphere();
    else inst.frustumCulled = false;
    golf.add(inst);
  };

  addInstancedBatch(new THREE.CylinderGeometry(0.26, 0.42, 3.6, 7), SHARED_TREE_TRUNK_MAT, trunkMatrices);
  addInstancedBatch(new THREE.ConeGeometry(1.0, 1.0, 8), golfPineNeedleMat, pineConeMatrices);
  const oakCrownGeo = new THREE.DodecahedronGeometry(1.0, 1);
  for (let c = 0; c < crownBuckets.length; c++) {
    addInstancedBatch(oakCrownGeo, golfCanopyMats[c], crownBuckets[c]);
  }

  // --------------------------------------------------------------------------
  // 1M. HISTORIC FIELDSTONE ENTRANCE MONUMENT SIGN (Stadium Blvd & S Main St)
  // --------------------------------------------------------------------------
  const mon = new THREE.Group();
  mon.position.set(-196, 0, 430);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.15, 1.7), GOLF_FIELDSTONE);
  plinth.position.y = 0.575;
  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.16, 1.9), ARCH_MATS.limestoneLight);
  plinthCap.position.y = 1.22;
  for (const px of [-4.45, 4.45]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.85, 3.1, 1.85), GOLF_FIELDSTONE);
    pier.position.set(px, 1.55, 0);
    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.18, 2.02), ARCH_MATS.limestoneLight);
    pierCap.position.set(px, 3.18, 0);
    mon.add(pier, pierCap);
  }
  mon.add(plinth, plinthCap);
  addSignRig(mon, makeSign, 'M  UNIVERSITY OF MICHIGAN GOLF COURSE', {
    x: 0, y: 2.22, z: 0, rotY: Math.PI, w: 8.1, h: 1.85,
    bg: '#00274c', fg: '#ffcb05', fontSize: 34,
    subText: 'DESIGNED BY ALISTER MACKENZIE • EST. 1931',
  });
  golf.add(mon);

  // --------------------------------------------------------------------------
  // 1N. GENTLE ANIMATIONS (Waving flags & pond aerator fountains)
  // --------------------------------------------------------------------------
  animated.push({
    update(t) {
      for (let i = 0; i < flagPivots.length; i++) {
        const fp = flagPivots[i];
        fp.pivot.rotation.y = Math.sin(t * 3.2 + fp.phase) * 0.24;
        fp.tailPivot.rotation.y = Math.sin(t * 5.8 + fp.phase + 0.9) * 0.34;
      }
      for (let i = 0; i < pondJets.length; i++) {
        pondJets[i].scale.y = 0.88 + Math.sin(t * 5.2 + i * 1.7) * 0.15;
        const rPhase = (t * 0.65 + i * 0.5) % 1;
        const rSc = 0.65 + rPhase * 2.1;
        pondRipples[i].scale.set(rSc, rSc, rSc);
      }
    },
  });

  worldGroup.add(golf);
}

export function buildUmGolfClubhouse3D(makeSign) {
  const g = new THREE.Group();

  // Historic 1931 Ann Arbor Brick, Fieldstone & Half-Timbered Tudor/Craftsman Main Lodge
  // (Preserves exact 28 x 18 collision footprint registered at (-260, 460) in worldBuilder.js!)
  const lodge = build3DArchitecturalWing({
    w: 26, d: 16, h: 9.8,
    wallMat: GOLF_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 6, baysZ: 3, stories: 2,
    groundHeight: 4.1,
    hasStorefront: true,
    awningColor: 0x00274c,
    awningFaces: ['south', 'east'],
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 4.1,
    hasDormers: true,
  });
  g.add(lodge);

  // Sculpted Fieldstone Foundation Plinth / Wainscot wrapping ground story
  const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(26.5, 1.55, 16.5), GOLF_FIELDSTONE);
  stonePlinth.position.set(0, 0.78, 0);
  stonePlinth.receiveShadow = true;
  const stoneBelt = new THREE.Mesh(new THREE.BoxGeometry(26.7, 0.22, 16.7), ARCH_MATS.limestoneLight);
  stoneBelt.position.set(0, 1.62, 0);
  g.add(stonePlinth, stoneBelt);

  // Central Half-Timbered Tudor Cross-Gable Pediment & Roof Accent (South & North Faces)
  const crossGableCore = new THREE.Mesh(new THREE.BoxGeometry(9.4, 4.4, 16.8), ARCH_MATS.stuccoWarm);
  crossGableCore.position.set(0, 7.6, 0);
  const crossGableRoof = createPitchedRoofMesh(9.8, 17.0, 4.3, ARCH_MATS.slateRoof, false);
  crossGableRoof.position.set(0, 9.8, 0);
  g.add(crossGableCore, crossGableRoof);

  // Dark Oak Half-Timbering Beams across the Cross-Gable Stucco & East/West Gables
  const timberBoxes = [];
  for (const sz of [-8.46, 8.46]) {
    timberBoxes.push(
      { x: 0, y: 5.55, z: sz, w: 9.5, h: 0.22, d: 0.16 },
      { x: 0, y: 9.75, z: sz, w: 9.5, h: 0.22, d: 0.16 },
      { x: -4.5, y: 7.65, z: sz, w: 0.22, h: 4.2, d: 0.16 },
      { x: -1.5, y: 7.65, z: sz, w: 0.20, h: 4.2, d: 0.16 },
      { x: 1.5,  y: 7.65, z: sz, w: 0.20, h: 4.2, d: 0.16 },
      { x: 4.5,  y: 7.65, z: sz, w: 0.22, h: 4.2, d: 0.16 }
    );
  }
  // Copper Roof Ridge Cap
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(26.8, 0.24, 0.34), ARCH_MATS.copperPatina);
  ridgeCap.position.set(0, 13.95, 0);
  g.add(ridgeCap);

  // Classic Octagonal Louvered Rooftop Cupola & Maize-Gold Weathervane
  const cupolaBase = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.25, 2.7), ARCH_MATS.precastWhite);
  cupolaBase.position.set(0, 14.3, 0);
  const cupolaLouver = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.22, 1.35, 8), ARCH_MATS.darkIron);
  cupolaLouver.position.set(0, 15.5, 0);
  const cupolaDome = new THREE.Mesh(new THREE.ConeGeometry(1.48, 1.45, 8), ARCH_MATS.copperPatina);
  cupolaDome.position.set(0, 16.85, 0);
  const vaneMast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.25, 6), ARCH_MATS.brassGold);
  vaneMast.position.set(0, 17.9, 0);
  const vaneBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.08), ARCH_MATS.brassGold);
  vaneBar.position.set(0, 18.25, 0);
  g.add(cupolaBase, cupolaLouver, cupolaDome, vaneMast, vaneBar);

  // Twin Fieldstone-and-Brick Fireplace Chimneys with Terracotta Chimney Pots
  for (const cx of [-10.2, 10.2]) {
    const chBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 5.2, 2.1), GOLF_FIELDSTONE);
    chBase.position.set(cx, 2.6, -2.6);
    const chStack = new THREE.Mesh(new THREE.BoxGeometry(1.75, 10.2, 1.75), GOLF_BRICK);
    chStack.position.set(cx, 9.9, -2.6);
    chStack.castShadow = true;
    const chCrown = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.28, 2.05), ARCH_MATS.limestoneLight);
    chCrown.position.set(cx, 15.1, -2.6);
    g.add(chBase, chStack, chCrown);
    for (const po of [-0.4, 0.4]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.65, 8), ARCH_MATS.redTileRoof);
      pot.position.set(cx + po, 15.52, -2.6);
      g.add(pot);
    }
  }

  // --------------------------------------------------------------------------
  // COVERED SOUTH FAIRWAY PATIO / VERANDA (local z = +8.0..+13.3, world Z = 468..473.3)
  // (Comfortably clear of Cart Staging at Z = 478.2 and Parking Lot at Z = 484!)
  // --------------------------------------------------------------------------
  const patioDeck = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.34, 5.2), ARCH_MATS.limestoneLight);
  patioDeck.position.set(0, 0.17, 10.6);
  patioDeck.receiveShadow = true;
  const patioRoof = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.28, 5.4), ARCH_MATS.slateRoof);
  patioRoof.position.set(0, 4.02, 10.7);
  patioRoof.rotation.x = 0.08;
  patioRoof.castShadow = true;
  const patioBeam = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.26, 0.26), GOLF_TIMBER_MAT);
  patioBeam.position.set(0, 3.74, 13.05);
  g.add(patioDeck, patioRoof, patioBeam);

  // Craftsman Stone Piers + Tapered Timber Columns + Low Stone Terrace Walls + Warm Sconces
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  for (const px of [-11.4, -7.6, -3.8, 3.8, 7.6, 11.4]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.25, 0.76), GOLF_FIELDSTONE);
    pier.position.set(px, 0.92, 13.05);
    const pierCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.12, 0.88), ARCH_MATS.limestoneLight);
    pierCap.position.set(px, 1.58, 13.05);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.25, 0.32), GOLF_TIMBER_MAT);
    col.position.set(px, 2.72, 13.05);
    g.add(pier, pierCap, col);
    if (Math.abs(px) === 3.8 || Math.abs(px) === 11.4) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.22), lanternMat);
      lamp.position.set(px, 2.65, 13.28);
      g.add(lamp);
    }
  }
  // Low stone terrace cheek walls leaving a wide central step opening (x = -3.4..+3.4)
  for (const sx of [-7.6, 7.6]) {
    const lowWall = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.78, 0.42), GOLF_FIELDSTONE);
    lowWall.position.set(sx, 0.72, 13.05);
    const railCap = new THREE.Mesh(new THREE.BoxGeometry(7.7, 0.1, 0.52), ARCH_MATS.limestoneLight);
    railCap.position.set(sx, 1.15, 13.05);
    g.add(lowWall, railCap);
  }
  const patioSteps = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.20, 0.95), ARCH_MATS.limestone);
  patioSteps.position.set(0, 0.10, 13.55);
  g.add(patioSteps);

  // 4 Patio Dining Tables with Alternating UM Maize & Navy Patio Umbrellas (castShadow = false!)
  const umbNavyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.55 });
  const umbMaizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.52 });
  const tableTopGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.08, 12);
  const tableLegGeo = new THREE.CylinderGeometry(0.055, 0.12, 0.76, 8);
  const umbPoleGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.35, 7);
  const umbCanopyGeo = new THREE.ConeGeometry(1.55, 0.48, 8);
  const chairGeo = new THREE.BoxGeometry(0.46, 0.48, 0.46);

  const patioTables = [
    { x: -9.5, z: 10.7, maize: false },
    { x: -5.6, z: 10.7, maize: true },
    { x: 5.6,  z: 10.7, maize: false },
    { x: 9.5,  z: 10.7, maize: true },
  ];
  for (const pt of patioTables) {
    const leg = new THREE.Mesh(tableLegGeo, ARCH_MATS.darkIron);
    leg.position.set(pt.x, 0.72, pt.z);
    const top = new THREE.Mesh(tableTopGeo, GOLF_CEDAR_MAT);
    top.position.set(pt.x, 1.12, pt.z);
    const pole = new THREE.Mesh(umbPoleGeo, ARCH_MATS.steelMullion);
    pole.position.set(pt.x, 1.92, pt.z);
    const canopy = new THREE.Mesh(umbCanopyGeo, pt.maize ? umbMaizeMat : umbNavyMat);
    canopy.position.set(pt.x, 3.12, pt.z);
    g.add(leg, top, pole, canopy);
    for (const [cx, cz] of [[-0.86, 0], [0.86, 0]]) {
      const ch = new THREE.Mesh(chairGeo, GOLF_TIMBER_MAT);
      ch.position.set(pt.x + cx, 0.58, pt.z + cz);
      g.add(ch);
    }
  }

  // --------------------------------------------------------------------------
  // NORTH ARRIVAL ENTRANCE CANOPY / PORTICO (facing Stadium Blvd, local z = -8..-11.2)
  // --------------------------------------------------------------------------
  const northStoop = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.30, 3.2), ARCH_MATS.limestoneLight);
  northStoop.position.set(0, 0.15, -9.6);
  const northPorticoRoof = createPitchedRoofMesh(8.8, 3.4, 2.0, ARCH_MATS.slateRoof, false);
  northPorticoRoof.position.set(0, 3.95, -9.65);
  g.add(northStoop, northPorticoRoof);
  for (const px of [-3.6, 3.6]) {
    const nPier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.3, 0.75), GOLF_FIELDSTONE);
    nPier.position.set(px, 0.85, -10.85);
    const nCol = new THREE.Mesh(new THREE.BoxGeometry(0.30, 2.55, 0.30), GOLF_TIMBER_MAT);
    nCol.position.set(px, 2.72, -10.85);
    g.add(nPier, nCol);
  }

  // Flush batched half-timbering beams
  const timberInst = createBatchedBoxInstances(timberBoxes, GOLF_TIMBER_MAT, { castShadow: false, receiveShadow: false });
  if (timberInst) g.add(timberInst);

  addSignRig(g, makeSign, 'UM GOLF COURSE CLUBHOUSE & PRO SHOP', {
    x: 0, y: 5.35, z: 8.62, rotY: 0, w: 17.5, h: 1.9,
    bg: '#00274c', fg: '#ffcb05',
    subText: 'WOLVERINE LINKS • LOUNGE & CART RENTALS',
  });

  return g;
}

// ============================================================================
// 2. EISENHOWER PKWY & BRIARWOOD MALL (Ring Road, Parking, Islands & Anchors!)
// ============================================================================
export function buildBriarwoodParkingAndRingRoad3D(worldGroup, makeSign, props = [], registerCircleCollider = null) {
  const group = new THREE.Group();

  // Expansive 270m x 160m Paved Ring Road & Drift Parking Lot Expanse (y = 0.06, PBR weather-reactive!)
  const lotTex = createBriarwoodLotTexture();
  const { normalMap: lotNorm, roughnessMap: lotRough } = getOverlayPbrDetailMaps('asphalt', {
    width: 1024,
    height: 512,
    tilesX: 4,
    tilesY: 2,
  });
  const lotMat = new THREE.MeshStandardMaterial({
    map: lotTex,
    normalMap: lotNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: lotRough,
    roughness: 0.82,
    metalness: 0.08,
  });
  lotMat.userData = { pbrSurface: 'asphalt' };
  const lotPad = new THREE.Mesh(new THREE.PlaneGeometry(270, 160), lotMat);
  lotPad.rotation.x = -Math.PI / 2;
  lotPad.position.set(-150, 0.06, 710);
  lotPad.receiveShadow = true;
  group.add(lotPad);

  // 4 Wide Paved Boulevard Entry Aprons connecting Ring Road seamlessly to Eisenhower, State, Briarwood Cir S & W
  const apronMat = createTiledPbrMaterial('asphalt', {
    width: 24,
    depth: 18,
    tileMeters: 10,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const entrances = [
    { x: -150, z: 622, w: 24, d: 18 }, // North to W Eisenhower Pkwy
    { x: -150, z: 798, w: 24, d: 18 }, // South to Briarwood Cir S
    { x: -8,   z: 710, w: 18, d: 24 }, // East to S State St & Kensington Boulevard
    { x: -8,   z: 738, w: 18, d: 18 }, // East-South straight onto Boardwalk Loop
    { x: -292, z: 710, w: 18, d: 24 }, // West to Briarwood Cir W
  ];
  for (const en of entrances) {
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(en.w, en.d), apronMat);
    ap.rotation.x = -Math.PI / 2;
    ap.position.set(en.x, 0.115, en.z);
    group.add(ap);
  }

  // Landscaped Curbed Parking Islands (low mountable curbs so high-speed drifts never snag!)
  const islandGrassMat = createTiledPbrMaterial('grass', {
    width: 10.5,
    depth: 3.5,
    tileMeters: 8,
    tintHex: 0x3b733c,
    variant: 'mowed',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.48,
  });
  const islandTreeMat = new THREE.MeshStandardMaterial({ color: 0x2b6830, roughness: 0.84 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3623, roughness: 0.94 });
  const islandCoords = [
    [-256, 650], [-95, 650], [-42, 650],
    [-256, 770], [-95, 770], [-42, 770],
    [-264, 710], [-36, 710],
  ];
  for (const [ix, iz] of islandCoords) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.18, 4.4), ARCH_MATS.limestoneLight);
    curb.position.set(ix, 0.09, iz);
    const turf = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 3.5), islandGrassMat);
    turf.position.set(ix, 0.11, iz);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.0, 7), trunkMat);
    tr.position.set(ix, 1.6, iz);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.85, 1), islandTreeMat);
    crown.position.set(ix, 3.8, iz);
    crown.castShadow = false;
    group.add(curb, turf, tr, crown);
    if (registerCircleCollider) {
      registerCircleCollider(ix, iz, 0.38, 'Briarwood Island Tree', { height: 5.5, kind: 'tree' });
    }
  }

  // Twin-Head High-Mast Mall Parking Lot Light Poles (registered in destructible props for GTA mayhem!)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.32 });
  const ledHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const lightSpots = [
    [-242, 650], [-186, 650], [-114, 650], [-58, 650],
    [-242, 770], [-186, 770], [-114, 770], [-58, 770],
    [-258, 682], [-258, 738], [-42, 682],  [-42, 738],
  ];
  for (const [lx, lz] of lightSpots) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.75, 8), ARCH_MATS.precastWhite);
    base.position.y = 0.38;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 8.8, 8), poleMat);
    shaft.position.y = 4.8;
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.16), poleMat);
    crossArm.position.y = 9.2;
    lg.add(base, shaft, crossArm);
    for (const sx of [-1.1, 1.1]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.42), ledHeadMat);
      lamp.position.set(sx, 9.1, 0);
      lg.add(lamp);
    }
    lg.position.set(lx, 0.06, lz);
    group.add(lg);
    props.push({
      mesh: lg,
      x: lx,
      z: lz,
      baseY: 0.06,
      vx: 0, vy: 0, vz: 0,
      knocked: false,
      timer: 0,
      origX: lx, origZ: lz, origRotY: 0,
      kind: 'lamp', sfx: 'clang', speedMult: 0.88, radius: 0.44, height: 9.2,
    });
  }

  // Tall Illuminated BRIARWOOD MALL Pylon Monument Signs at Eisenhower & State Corners!
  for (const [px, pz, rot] of [[-24, 638, 0], [-216, 638, 0]]) {
    if (registerCircleCollider) {
      for (const ox of [-1.3, 1.3]) {
        registerCircleCollider(px + ox, pz, 0.65, 'Briarwood Pylon Sign', { height: 12.0, kind: 'monument' });
      }
    }
    const pylon = new THREE.Group();
    pylon.position.set(px, 0, pz);
    pylon.rotation.y = rot;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 1.6), MALL_TRAVERTINE);
    ped.position.y = 1.1;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 10.5, 1.1), ARCH_MATS.graniteDark);
    tower.position.y = 7.4;
    tower.castShadow = true;
    pylon.add(ped, tower);

    const pTex = makeSign('BRIARWOOD', {
      bg: '#0f172a', fg: '#f8fafc', border: '#38bdf8', width: 512, height: 256, fontSize: 58,
      subText: "MACY'S • VON MAUR • APPLE • DINING",
    });
    const faceMat = new THREE.MeshBasicMaterial({ map: pTex });
    for (const side of [-1, 1]) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 4.4), faceMat);
      board.position.set(0, 8.8, side * 0.58);
      if (side < 0) board.rotation.y = Math.PI;
      pylon.add(board);
    }
    group.add(pylon);
  }

  worldGroup.add(group);
}

export function buildBriarwoodMall3D(makeSign) {
  const g = new THREE.Group();

  // Central Retail Concourse Galleria (w = 82, d = 42, h = 11.4)
  const concourse = build3DArchitecturalWing({
    w: 82, d: 42, h: 11.4,
    wallMat: MALL_BUFF_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 12, baysZ: 6, stories: 2,
    groundHeight: 5.2,
    hasStorefront: true,
    awningColor: 0x0f172a,
    awningFaces: ['north', 'south'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(concourse);

  // Vaulted Blue-Glass Skylight Spine running East-West atop the Central Mall Concourse!
  const skylightBase = new THREE.Mesh(new THREE.BoxGeometry(66, 1.1, 11.5), ARCH_MATS.precastWhite);
  skylightBase.position.y = 11.95;
  const skylightRidge = createPitchedRoofMesh(64, 10.6, 2.8, ARCH_MATS.skylightGlass, true);
  skylightRidge.position.y = 12.45;
  g.add(skylightBase, skylightRidge);

  // West Anchor Department Store Wing ("VON MAUR", w = 34, d = 52, h = 14.6)
  const westAnchor = build3DArchitecturalWing({
    w: 34, d: 52, h: 14.6,
    wallMat: GOLF_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 5, baysZ: 7, stories: 2,
    groundHeight: 5.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  westAnchor.position.x = -57;
  g.add(westAnchor);

  // East Anchor Department Store Wing ("MACY'S", w = 34, d = 52, h = 14.6)
  const eastAnchor = build3DArchitecturalWing({
    w: 34, d: 52, h: 14.6,
    wallMat: MALL_TRAVERTINE,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 5, baysZ: 7, stories: 2,
    groundHeight: 5.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  eastAnchor.position.x = 57;
  g.add(eastAnchor);

  // Grand North (Eisenhower) & South Glass Atrium Entrance Pavilions + Drop-Off Canopies
  for (const dirZ of [-1, 1]) {
    const atrium = new THREE.Mesh(new THREE.BoxGeometry(22, 13.4, 7.2), ARCH_MATS.blueCurtainGlass);
    atrium.position.set(0, 6.7, dirZ * 23.0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.9, 8.2), ARCH_MATS.precastWhite);
    frame.position.set(0, 13.5, dirZ * 23.0);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.48, 5.5), ARCH_MATS.graniteDark);
    canopy.position.set(0, 5.1, dirZ * 27.2);
    g.add(atrium, frame, canopy);

    addSignRig(g, makeSign, 'BRIARWOOD MALL', {
      x: 0,
      y: 11.2,
      z: dirZ * 26.85,
      rotY: dirZ < 0 ? Math.PI : 0,
      w: 20.5,
      h: 2.6,
      bg: '#0f172a',
      fg: '#38bdf8',
      border: '#f8fafc',
      fontSize: 50,
      subText: 'ANN ARBOR PREMIER SHOPPING & DINING',
    });
  }

  // Anchor Store Exterior Facade Signage (North, South, East & West)
  addSignRig(g, makeSign, 'VON MAUR', {
    x: -57, y: 11.8, z: -26.4, rotY: Math.PI, w: 18, h: 2.4,
    bg: '#450a0a', fg: '#fef08a',
  });
  addSignRig(g, makeSign, 'VON MAUR', {
    x: -74.4, y: 11.8, z: 0, rotY: -Math.PI / 2, w: 18, h: 2.4,
    bg: '#450a0a', fg: '#fef08a',
  });
  addSignRig(g, makeSign, "★ MACY'S", {
    x: 57, y: 11.8, z: -26.4, rotY: Math.PI, w: 18, h: 2.4,
    bg: '#991b1b', fg: '#ffffff',
  });
  addSignRig(g, makeSign, "★ MACY'S", {
    x: 74.4, y: 11.8, z: 0, rotY: Math.PI / 2, w: 18, h: 2.4,
    bg: '#991b1b', fg: '#ffffff',
  });

  return g;
}

export function buildEastEisenhowerHotel3D(makeSign, animated = []) {
  const g = new THREE.Group();

  // Upgraded 5-story Kensington / Sheraton-style hotel tower (preserves exact 44x22 footprint!)
  const tower = build3DArchitecturalWing({
    w: 44, d: 22, h: 20.5,
    wallMat: MALL_TRAVERTINE,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 9, baysZ: 4, stories: 5,
    groundHeight: 4.8,
    hasStorefront: true,
    awningColor: 0x00274c,
    awningFaces: ['north', 'west'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(tower);

  // Warm illuminated lobby & atrium glass glow + twilight cornice accent strip
  const hotelGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.42,
    roughness: 0.16,
    metalness: 0.35,
  });

  // Double-height glazed lobby entrance bays on North (-Z) & West (-X) faces
  const lobbyGlassN = new THREE.Mesh(new THREE.BoxGeometry(15.5, 4.1, 0.38), hotelGlowMat);
  lobbyGlassN.position.set(0, 2.2, -11.02);
  const lobbyGlassW = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.1, 9.2), hotelGlowMat);
  lobbyGlassW.position.set(-22.02, 2.2, 0);
  g.add(lobbyGlassN, lobbyGlassW);

  // Grand Covered Porte-Cochère Entrance Canopy on North arrival drive (-Z) with 4 limestone/steel columns
  const porteRoof = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.68, 7.6), ARCH_MATS.precastWhite);
  porteRoof.position.set(0, 4.95, -14.7);
  porteRoof.castShadow = true;
  const porteTrim = new THREE.Mesh(new THREE.BoxGeometry(17.7, 0.24, 7.8), ARCH_MATS.graniteDark);
  porteTrim.position.set(0, 5.25, -14.7);
  const porteSoffit = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 6.8), hotelGlowMat);
  porteSoffit.rotation.x = Math.PI / 2;
  porteSoffit.position.set(0, 4.58, -14.7);
  g.add(porteRoof, porteTrim, porteSoffit);

  for (const px of [-7.6, -2.6, 2.6, 7.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 0.55), ARCH_MATS.limestoneLight);
    col.position.set(px, 2.3, -18.0);
    col.castShadow = false;
    g.add(col);
  }

  // Rooftop Sheraton/Kensington architectural mechanical crown & subtle warm cornice light band
  const crown = new THREE.Mesh(new THREE.BoxGeometry(28, 2.1, 10.5), ARCH_MATS.graniteDark);
  crown.position.set(0, 21.55, 0);
  crown.castShadow = false;
  const corniceBand = new THREE.Mesh(new THREE.BoxGeometry(44.4, 0.26, 22.4), hotelGlowMat);
  corniceBand.position.set(0, 20.1, 0);
  g.add(crown, corniceBand);

  addSignRig(g, makeSign, 'THE KENSINGTON HOTEL • EISENHOWER', {
    x: 0, y: 17.8, z: -11.4, rotY: Math.PI, w: 24, h: 2.2,
    bg: '#00274c', fg: '#ffcb05',
    subText: 'CONFERENCE CENTER • DINING • STATE & EISENHOWER',
  });
  addSignRig(g, makeSign, 'THE KENSINGTON', {
    x: -22.4, y: 17.8, z: 0, rotY: -Math.PI / 2, w: 16.5, h: 2.1,
    bg: '#00274c', fg: '#ffcb05',
    subText: 'ANN ARBOR HOTEL & SUITES',
  });

  if (animated) {
    animated.push({
      update(_t, _dt, nightFactor = 0.25) {
        hotelGlowMat.emissiveIntensity = 0.28 + nightFactor * 1.15;
      },
    });
  }

  return g;
}

// ============================================================================
// 2B. REVEL & ROLL (COLONIAL LANES) — BOWLING ALLEY & ARCADE EAST OF BRIARWOOD
// ============================================================================
export function buildRevelAndRoll3D(makeSign, animated = []) {
  const g = new THREE.Group();
  const W = 46;
  const D = 22;
  const H = 9.2;

  // Classic low-slung bowling alley & arcade hall (retro-modern dark brick + steel fascia)
  const hall = build3DArchitecturalWing({
    w: W, d: D, h: H,
    wallMat: REVEL_SLATE_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 8, baysZ: 4, stories: 2,
    groundHeight: 4.6,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(hall);

  // Retro brick wing accent on the west arcade lounge corner
  const brickWing = new THREE.Mesh(new THREE.BoxGeometry(14.5, H + 0.5, D + 0.35), GOLF_BRICK);
  brickWing.position.set(-15.5, (H + 0.5) / 2, 0);
  brickWing.castShadow = true;
  brickWing.receiveShadow = true;
  g.add(brickWing);

  // Mid-century angled steel entrance marquee canopy facing South (parking lot) & West (State St / Briarwood)
  const canopyS = new THREE.Mesh(new THREE.BoxGeometry(20, 0.45, 4.4), ARCH_MATS.charcoalMetal);
  canopyS.position.set(-4, 4.75, D / 2 + 2.0);
  canopyS.rotation.x = -0.08;
  canopyS.castShadow = false;
  const canopyW = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 11.5), ARCH_MATS.charcoalMetal);
  canopyW.position.set(-W / 2 - 1.7, 4.75, 1.5);
  canopyW.rotation.z = 0.08;
  canopyW.castShadow = false;
  g.add(canopyS, canopyW);

  for (const px of [-12.5, 4.5]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.6, 8), ARCH_MATS.steelMullion);
    strut.position.set(px, 2.3, D / 2 + 3.8);
    strut.castShadow = false;
    g.add(strut);
  }

  // Dynamic evening neon accents (electric cyan, hot rose/magenta, golden maize)
  const neonCyanMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const neonRoseMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.78,
    roughness: 0.2,
  });
  const neonGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xfacc15,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const arcadeGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfbcfe8,
    emissive: 0xec4899,
    emissiveIntensity: 0.45,
    roughness: 0.16,
    metalness: 0.3,
  });

  // Wrapping upper & mid-wall neon light tubes across all 4 facades
  const topNeon = new THREE.Mesh(new THREE.BoxGeometry(W + 0.55, 0.26, D + 0.55), neonCyanMat);
  topNeon.position.y = H - 0.45;
  const midNeon = new THREE.Mesh(new THREE.BoxGeometry(W + 0.55, 0.22, D + 0.55), neonRoseMat);
  midNeon.position.y = H - 1.15;
  const canopyRimS = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.18, 0.18), neonGoldMat);
  canopyRimS.position.set(-4, 4.95, D / 2 + 4.18);
  const canopyRimW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 11.7), neonGoldMat);
  canopyRimW.position.set(-W / 2 - 3.55, 4.95, 1.5);
  g.add(topNeon, midNeon, canopyRimS, canopyRimW);

  // Backlit arcade & bowling lounge storefront windows
  const arcadeWinS = new THREE.Mesh(new THREE.BoxGeometry(17.5, 3.2, 0.3), arcadeGlowMat);
  arcadeWinS.position.set(-4, 2.1, D / 2 + 0.04);
  const arcadeWinW = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 9.5), arcadeGlowMat);
  arcadeWinW.position.set(-W / 2 - 0.04, 2.1, 1.5);
  g.add(arcadeWinS, arcadeWinW);

  // Rooftop iconic 3D Bowling Pin & Glowing Cobalt Bowling Ball marquee crest!
  const pinGroup = new THREE.Group();
  pinGroup.position.set(-15.5, H + 0.4, 2.0);
  const pinWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 });
  const pinBelly = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.56, 2.4, 12), pinWhiteMat);
  pinBelly.position.y = 1.2;
  const pinNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.62, 1.35, 12), pinWhiteMat);
  pinNeck.position.y = 3.05;
  const pinBand = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.42, 0.34, 12), neonRoseMat);
  pinBand.position.y = 3.35;
  const pinHead = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), pinWhiteMat);
  pinHead.position.y = 4.05;
  const ballMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    emissive: 0x2563eb,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.55,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), ballMat);
  ball.position.set(1.65, 1.15, 0.35);
  pinGroup.add(pinBelly, pinNeck, pinBand, pinHead, ball);
  g.add(pinGroup);

  // Bold Retro/Modern Facade Signage on North (Eisenhower), West (Briarwood/State), and South (Lot)
  addSignRig(g, makeSign, 'REVEL & ROLL • COLONIAL LANES', {
    x: 2, y: 7.1, z: -D / 2 - 0.35, rotY: Math.PI, w: 23.5, h: 2.35,
    bg: '#0f172a', fg: '#38bdf8', border: '#f43f5e', fontSize: 44,
    subText: 'BOWLING • ARCADE • CRAFT PUB • EISENHOWER',
  });
  addSignRig(g, makeSign, 'REVEL & ROLL', {
    x: -4, y: 7.0, z: D / 2 + 0.35, rotY: 0, w: 19.5, h: 2.25,
    bg: '#0f172a', fg: '#fde047', border: '#38bdf8', fontSize: 52,
    subText: 'COLONIAL LANES • BOWLING & ARCADE',
  });
  addSignRig(g, makeSign, 'REVEL & ROLL', {
    x: -W / 2 - 0.35, y: 7.1, z: 0, rotY: -Math.PI / 2, w: 15.5, h: 2.1,
    bg: '#0f172a', fg: '#fb7185', border: '#facc15', fontSize: 46,
    subText: 'BOWLING & ARCADE',
  });

  if (animated) {
    animated.push({
      update(t, _dt, nightFactor = 0.25) {
        const pulse = 0.92 + Math.sin(t * 2.6) * 0.08;
        neonCyanMat.emissiveIntensity = (0.45 + nightFactor * 1.45) * pulse;
        neonRoseMat.emissiveIntensity = (0.48 + nightFactor * 1.55) * (0.92 + Math.cos(t * 2.1) * 0.08);
        neonGoldMat.emissiveIntensity = 0.42 + nightFactor * 1.3;
        arcadeGlowMat.emissiveIntensity = 0.24 + nightFactor * 1.05;
      },
    });
  }

  return g;
}

// ============================================================================
// 2C. EISENHOWER / BOARDWALK MID-RISE GLASS & BRICK OFFICE BUILDINGS
// ============================================================================
export function buildEisenhowerOfficeBuilding3D(makeSign, {
  w = 46,
  d = 22,
  h = 18.0,
  stories = 4,
  wallMat = ARCH_MATS.precastWhite,
  trimMat = ARCH_MATS.steelMullion,
  glassMat = ARCH_MATS.blueCurtainGlass,
  title = 'BOARDWALK TECH PLAZA',
  subText = 'EISENHOWER & BOARDWALK COMMERCE PARK',
  signFace = 'north', // 'north' | 'south'
  signBg = '#0f172a',
  signFg = '#38bdf8',
  accentColor = 0x0f172a,
} = {}) {
  const g = new THREE.Group();

  const mainWing = build3DArchitecturalWing({
    w, d, h,
    wallMat,
    trimMat,
    glassMat,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: Math.max(7, Math.round(w / 5.2)),
    baysZ: Math.max(3, Math.round(d / 5.5)),
    stories,
    groundHeight: 4.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(mainWing);

  // Projecting modern glass-and-steel lobby vestibule & entrance canopy
  const dirZ = signFace === 'north' ? -1 : 1;
  const lobbyAtrium = new THREE.Mesh(new THREE.BoxGeometry(13.5, h - 1.8, 2.2), glassMat);
  lobbyAtrium.position.set(0, (h - 1.8) / 2, dirZ * (d / 2 + 0.45));
  lobbyAtrium.castShadow = false;
  const entryCanopy = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.42, 4.2), ARCH_MATS.charcoalMetal);
  entryCanopy.position.set(0, 4.45, dirZ * (d / 2 + 2.2));
  entryCanopy.castShadow = false;
  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.6, 0.35), ARCH_MATS.warmWindowGlass);
  lobbyGlow.position.set(0, 2.0, dirZ * (d / 2 + 1.5));
  g.add(lobbyAtrium, entryCanopy, lobbyGlow);

  // Rooftop architectural screen wall & subtle accent fascia
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.42, metalness: 0.45 });
  const roofScreen = new THREE.Mesh(new THREE.BoxGeometry(w * 0.56, 1.8, d * 0.42), accentMat);
  roofScreen.position.set(0, h + 0.9, 0);
  roofScreen.castShadow = false;
  g.add(roofScreen);

  addSignRig(g, makeSign, title, {
    x: 0,
    y: h - 2.1,
    z: dirZ * (d / 2 + 1.75),
    rotY: dirZ < 0 ? Math.PI : 0,
    w: Math.min(w * 0.52, 22),
    h: 2.0,
    bg: signBg,
    fg: signFg,
    subText,
  });

  // Opposite-side secondary monument fascia sign so the building reads cleanly from both arterial sides
  addSignRig(g, makeSign, title, {
    x: 0,
    y: h - 2.1,
    z: -dirZ * (d / 2 + 0.35),
    rotY: dirZ < 0 ? 0 : Math.PI,
    w: Math.min(w * 0.46, 19),
    h: 1.75,
    bg: signBg,
    fg: signFg,
  });

  return g;
}

// ============================================================================
// 2D. EAST EISENHOWER / BOARDWALK GROUNDS (PBR LOTS, LOOPED DRIVES, MEDIANS & POLES)
// ============================================================================
export function buildEastEisenhowerGrounds3D(worldGroup, makeSign, props = [], animated = [], registerCircleCollider = null) {
  const group = new THREE.Group();

  // 1. Compact Striped Parking Lot for Revel & Roll (North Block A: X=14..106, Z=630..684)
  const revelLot = new THREE.Mesh(new THREE.PlaneGeometry(92, 54), EAST_LOT_ASPHALT);
  revelLot.rotation.x = -Math.PI / 2;
  revelLot.position.set(60, 0.06, 657);
  revelLot.receiveShadow = true;
  group.add(revelLot);

  // 2. Kensington Hotel Looped Arrival Court & South Office Lot (Center & South Block A)
  const hotelCourt = new THREE.Mesh(new THREE.PlaneGeometry(92, 41), EAST_LOT_ASPHALT);
  hotelCourt.rotation.x = -Math.PI / 2;
  hotelCourt.position.set(60, 0.06, 704.5);
  hotelCourt.receiveShadow = true;
  const southOfficeALot = new THREE.Mesh(new THREE.PlaneGeometry(92, 38), EAST_LOT_ASPHALT);
  southOfficeALot.rotation.x = -Math.PI / 2;
  southOfficeALot.position.set(60, 0.06, 771);
  southOfficeALot.receiveShadow = true;
  group.add(hotelCourt, southOfficeALot);

  // 3. Boardwalk Office Cluster North & South Paved Parking Fields (Block B: X=134..226)
  const boardwalkNorthLot = new THREE.Mesh(new THREE.PlaneGeometry(92, 93), EAST_LOT_ASPHALT);
  boardwalkNorthLot.rotation.x = -Math.PI / 2;
  boardwalkNorthLot.position.set(180, 0.06, 676.5);
  boardwalkNorthLot.receiveShadow = true;
  const boardwalkSouthLot = new THREE.Mesh(new THREE.PlaneGeometry(92, 38), EAST_LOT_ASPHALT);
  boardwalkSouthLot.rotation.x = -Math.PI / 2;
  boardwalkSouthLot.position.set(180, 0.06, 771);
  boardwalkSouthLot.receiveShadow = true;
  group.add(boardwalkNorthLot, boardwalkSouthLot);

  // 4. Paved Looped Access Drive Aprons linking straight across S State St to Briarwood's Ring Road,
  //    E Eisenhower Pkwy, Boardwalk Dr, Boardwalk Loop, Victors Way & Stone School Rd!
  const aprons = [
    // Linking directly across S State St from Briarwood Mall East Ring Road (Z=710) into Kensington Hotel Loop
    { x: 11,  z: 710, w: 14, d: 20 },
    // Revel & Roll compact lot entries (State St, Eisenhower Pkwy, Boardwalk Dr)
    { x: 11,  z: 672, w: 14, d: 14 },
    { x: 90,  z: 623, w: 16, d: 14 },
    { x: 109, z: 672, w: 14, d: 14 },
    // Kensington Porte-Cochère east exit to Boardwalk Dr & south exit to Boardwalk Loop
    { x: 109, z: 690, w: 14, d: 14 },
    { x: 60,  z: 726, w: 18, d: 14 },
    // Victors Way Corporate Center north/south access drives
    { x: 60,  z: 750, w: 18, d: 14 },
    { x: 60,  z: 793, w: 18, d: 14 },
    // Boardwalk Tech Plaza & Boardwalk Commons looped campus drives (Eisenhower, Boardwalk Dr, Stone School Rd, Boardwalk Loop, Victors Way)
    { x: 180, z: 623, w: 18, d: 14 },
    { x: 131, z: 654, w: 14, d: 14 },
    { x: 229, z: 654, w: 14, d: 14 },
    { x: 131, z: 712, w: 14, d: 14 },
    { x: 229, z: 712, w: 14, d: 14 },
    { x: 180, z: 726, w: 18, d: 14 },
    { x: 180, z: 750, w: 18, d: 14 },
    { x: 180, z: 793, w: 18, d: 14 },
  ];
  for (const ap of aprons) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ap.w, ap.d), EAST_DRIVE_ASPHALT);
    m.rotation.x = -Math.PI / 2;
    m.position.set(ap.x, 0.115, ap.z);
    group.add(m);
  }

  // 5. Crisp Batched White Parking Stall Striping (1 InstancedMesh draw call across all East Eisenhower lots!)
  const stripeBoxes = [];
  // Revel & Roll south parking stalls (Z = 674)
  for (let sx = 28; sx <= 92; sx += 4.2) {
    stripeBoxes.push({ x: sx, y: 0.102, z: 675, w: 0.18, h: 0.015, d: 5.2 });
  }
  // Kensington Hotel east flanking stalls
  for (let sz = 696; sz <= 718; sz += 4.2) {
    stripeBoxes.push({ x: 96, y: 0.102, z: sz, w: 5.0, h: 0.015, d: 0.18 });
  }
  // Boardwalk Tech Plaza north & south campus parking bays
  for (let sx = 148; sx <= 212; sx += 4.4) {
    stripeBoxes.push({ x: sx, y: 0.102, z: 644, w: 0.18, h: 0.015, d: 5.2 });
    stripeBoxes.push({ x: sx, y: 0.102, z: 712, w: 0.18, h: 0.015, d: 5.2 });
  }
  // South office parking bays
  for (let sx = 22; sx <= 32; sx += 4.5) {
    stripeBoxes.push({ x: sx, y: 0.102, z: 771, w: 0.18, h: 0.015, d: 14.0 });
  }
  for (let sx = 88; sx <= 98; sx += 4.5) {
    stripeBoxes.push({ x: sx, y: 0.102, z: 771, w: 0.18, h: 0.015, d: 14.0 });
  }
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const stripeInst = createBatchedBoxInstances(stripeBoxes, stripeMat, { castShadow: false, receiveShadow: false });
  if (stripeInst) group.add(stripeInst);

  // 6. Landscaped Curbed Medians & Entry Roundabout Islands (batched curbs + grass caps = 2 draw calls!)
  const medians = [
    // Boulevard median directly opposite Briarwood Mall East Gate splitting Kensington Hotel entry drive
    { x: 25,  z: 710, w: 10.5, d: 4.8 },
    // Divider median separating Revel & Roll parking lot from Kensington Hotel north porte-cochère loop
    { x: 60,  z: 683, w: 46.0, d: 2.8 },
    // North Eisenhower landscaped frontage islands
    { x: 24,  z: 635, w: 12.0, d: 3.4 },
    { x: 95,  z: 635, w: 12.0, d: 3.4 },
    { x: 152, z: 635, w: 18.0, d: 3.4 },
    { x: 208, z: 635, w: 18.0, d: 3.4 },
    // Boardwalk Office Park central landscaped campus medians
    { x: 154, z: 704, w: 14.0, d: 3.2 },
    { x: 206, z: 704, w: 14.0, d: 3.2 },
    // South office frontage landscaped strips
    { x: 24,  z: 758, w: 10.0, d: 2.8 },
    { x: 96,  z: 758, w: 10.0, d: 2.8 },
    { x: 144, z: 758, w: 10.0, d: 2.8 },
    { x: 216, z: 758, w: 10.0, d: 2.8 },
  ];
  const curbBoxes = medians.map((m) => ({ x: m.x, y: 0.1, z: m.z, w: m.w, h: 0.2, d: m.d }));
  const turfBoxes = medians.map((m) => ({ x: m.x, y: 0.14, z: m.z, w: m.w - 0.8, h: 0.2, d: m.d - 0.8 }));
  const curbInst = createBatchedBoxInstances(curbBoxes, ARCH_MATS.limestoneLight, { castShadow: false, receiveShadow: true });
  const turfInst = createBatchedBoxInstances(turfBoxes, BUHR_PARK_TURF, { castShadow: false, receiveShadow: true });
  if (curbInst) group.add(curbInst);
  if (turfInst) group.add(turfInst);

  // 7. Retro Neon Monument Pylon for Revel & Roll at State & Eisenhower Corner (23, 635)
  const rrPylon = new THREE.Group();
  rrPylon.position.set(23, 0.06, 635);
  const rrBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.4, 1.2), GOLF_BRICK);
  rrBase.position.y = 0.7;
  const rrPost = new THREE.Mesh(new THREE.BoxGeometry(3.1, 6.2, 0.75), ARCH_MATS.charcoalMetal);
  rrPost.position.y = 4.4;
  rrPylon.add(rrBase, rrPost);
  addSignRig(rrPylon, makeSign, 'REVEL & ROLL', {
    x: 0, y: 5.5, z: -0.44, rotY: Math.PI, w: 3.0, h: 2.2,
    bg: '#0f172a', fg: '#38bdf8', border: '#f43f5e', fontSize: 38,
    subText: 'BOWLING & ARCADE',
  });
  addSignRig(rrPylon, makeSign, 'REVEL & ROLL', {
    x: 0, y: 5.5, z: 0.44, rotY: 0, w: 3.0, h: 2.2,
    bg: '#0f172a', fg: '#fde047', border: '#38bdf8', fontSize: 38,
    subText: 'COLONIAL LANES',
  });
  group.add(rrPylon);

  // 8. Gateway Monument Plaque on Kensington Boulevard Median facing Briarwood Mall (22, 710)
  const gwSign = new THREE.Group();
  gwSign.position.set(21.5, 0.16, 710);
  const gwPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 4.2), MALL_TRAVERTINE);
  gwPlinth.position.y = 0.5;
  gwSign.add(gwPlinth);
  addSignRig(gwSign, makeSign, 'EISENHOWER & BOARDWALK', {
    x: -0.58, y: 1.55, z: 0, rotY: -Math.PI / 2, w: 4.0, h: 1.15,
    bg: '#00274c', fg: '#ffcb05', fontSize: 28,
    subText: 'THE KENSINGTON • TECH PLAZA',
  });
  group.add(gwSign);
  if (registerCircleCollider) {
    registerCircleCollider(21.5, 708.8, 0.58, 'Eisenhower Gateway Sign', { height: 2.5, kind: 'monument' });
    registerCircleCollider(21.5, 711.2, 0.58, 'Eisenhower Gateway Sign', { height: 2.5, kind: 'monument' });
  }

  // 9. Destructible Commercial Parking Lot Light Poles (castShadow = false, shared materials!)
  const poleSpots = [
    [26, 668], [92, 668],
    [32, 683], [88, 683],
    [96, 718], [26, 722],
    [146, 654], [214, 654],
    [146, 704], [214, 704],
    [24, 772], [96, 772],
    [144, 772], [216, 772],
  ];
  for (const [lx, lz] of poleSpots) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.65, 6), ARCH_MATS.precastWhite);
    base.position.y = 0.33;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 7.6, 6), SHARED_POLE_MAT);
    shaft.position.y = 4.2;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.14), SHARED_POLE_MAT);
    arm.position.y = 8.05;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.36), SHARED_LED_MAT);
    lamp.position.y = 7.95;
    lg.add(base, shaft, arm, lamp);
    lg.position.set(lx, 0.06, lz);
    group.add(lg);
    props.push({
      mesh: lg,
      x: lx, z: lz, baseY: 0.06,
      vx: 0, vy: 0, vz: 0,
      knocked: false, timer: 0,
      origX: lx, origZ: lz, origRotY: 0,
      kind: 'lamp', sfx: 'clang', speedMult: 0.89, radius: 0.42, height: 8.1,
    });
  }

  // 10. Batched Shade Trees along Medians & Campus Edges (4 draw calls total!)
  addBatchedShadeTrees(group, [
    [27, 710, 0.85, 0.2],
    [42, 683, 0.82, 0.2], [78, 683, 0.82, 0.2],
    [95, 635, 0.9, 0.2], [150, 635, 0.95, 0.2], [210, 635, 0.95, 0.2],
    [154, 704, 0.88, 0.2], [206, 704, 0.88, 0.2],
    [24, 758, 0.85, 0.2], [96, 758, 0.85, 0.2],
    [144, 758, 0.85, 0.2], [216, 758, 0.85, 0.2],
  ], registerCircleCollider);

  if (animated) {
    animated.push({
      update(_t, _dt, nightFactor = 0.25) {
        SHARED_LED_MAT.emissiveIntensity = 0.35 + nightFactor * 1.65;
      },
    });
  }

  worldGroup.add(group);
}

// ============================================================================
// 2E. BUHR PARK (NORTHEAST, BRIDGING TOWARD BURNS PARK ALONG PACKARD / STONE SCHOOL)
//     Open green park, walking paths, tennis & basketball courts, outdoor pool deck,
//     Ice Arena & Pool Pavilion, mature shade trees & gentle Sled Hill mound!
// ============================================================================
function createBuhrTennisCourtTexture() {
  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Ann Arbor emerald-green acrylic outer apron + US-Open blue playing court
  ctx.fillStyle = '#1f5c3a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#25638f';
  ctx.fillRect(28, 34, W - 56, H - 68);

  // Crisp white regulation doubles & singles tennis court lines
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 34, W - 56, H - 68);
  ctx.beginPath();
  // Singles sidelines
  ctx.moveTo(52, 34); ctx.lineTo(52, H - 34);
  ctx.moveTo(W - 52, 34); ctx.lineTo(W - 52, H - 34);
  // Service lines
  ctx.moveTo(52, 146); ctx.lineTo(W - 52, 146);
  ctx.moveTo(52, H - 146); ctx.lineTo(W - 52, H - 146);
  // Center service line & net line
  ctx.moveTo(W / 2, 146); ctx.lineTo(W / 2, H - 146);
  ctx.moveTo(20, H / 2); ctx.lineTo(W - 20, H / 2);
  ctx.stroke();

  return applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1, repeatY: 1, srgb: true, wrap: false,
  });
}

function createBuhrBasketballCourtTexture() {
  const W = 256;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#334155';
  ctx.fillRect(18, 22, W - 36, H - 44);

  // Painted Maize & Blue keys
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(W / 2 - 34, 22, 68, 98);
  ctx.fillRect(W / 2 - 34, H - 120, 68, 98);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 22, W - 36, H - 44);
  ctx.beginPath();
  ctx.moveTo(18, H / 2); ctx.lineTo(W - 18, H / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, 54, 72, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(W / 2, H - 54, 72, 1.15 * Math.PI, 1.85 * Math.PI);
  ctx.stroke();

  return applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1, repeatY: 1, srgb: true, wrap: false,
  });
}

function createBuhrPoolWaterTexture() {
  const W = 256;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
  ctx.fillRect(0, 0, W, H);

  // 5 Crisp swimming lap lane stripes
  ctx.fillStyle = '#0369a1';
  for (let i = 1; i <= 5; i++) {
    const y = Math.round((i / 6) * H);
    ctx.fillRect(18, y - 2, W - 36, 4);
    ctx.fillRect(18, y - 7, 4, 14);
    ctx.fillRect(W - 22, y - 7, 4, 14);
  }

  return applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1, repeatY: 1, srgb: true, wrap: false,
  });
}

export function buildBuhrParkPavilion3D(makeSign, animated = []) {
  const g = new THREE.Group();
  const W = 34;
  const D = 22;
  const H = 8.4;

  // Classic Ann Arbor Buhr Park Ice Arena & Outdoor Pool Pavilion (warm brick base + open-span pitched rink roof!)
  const brickBase = new THREE.Mesh(new THREE.BoxGeometry(W, 4.6, D), GOLF_BRICK);
  brickBase.position.y = 2.3;
  brickBase.castShadow = true;
  brickBase.receiveShadow = true;
  g.add(brickBase);

  // Upper timber/steel clerestory hall with glowing rink windows
  const rinkGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.32,
    roughness: 0.16,
    metalness: 0.45,
  });
  const clerestory = new THREE.Mesh(new THREE.BoxGeometry(W - 1.2, 2.4, D - 1.2), rinkGlowMat);
  clerestory.position.y = 5.8;
  g.add(clerestory);

  // Rhythmic exterior timber/steel structural ribs flanking the pavilion walls
  const ribBoxes = [];
  for (let rx = -14; rx <= 14; rx += 5.6) {
    ribBoxes.push({ x: rx, y: 3.6, z: -D / 2 - 0.18, w: 0.65, h: 7.1, d: 0.5 });
    ribBoxes.push({ x: rx, y: 3.6, z: D / 2 + 0.18, w: 0.65, h: 7.1, d: 0.5 });
  }
  const ribInst = createBatchedBoxInstances(ribBoxes, ARCH_MATS.mahoganyWood, { castShadow: false, receiveShadow: true });
  if (ribInst) g.add(ribInst);

  // Broad pitched corrugated metal & slate-gray ice-rink pavilion roof with generous eaves
  const roof = createPitchedRoofMesh(W + 2.4, D + 2.6, 3.6, ARCH_MATS.slateRoof, true);
  roof.position.y = 7.0;
  g.add(roof);

  // Covered West entry porch (facing Stone School / Packard Rd) & East pool-house check-in awning
  const westPorch = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 10.5), ARCH_MATS.mahoganyWood);
  westPorch.position.set(-W / 2 - 1.7, 3.9, 0);
  const eastAwning = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.3, 12.0), ARCH_MATS.precastWhite);
  eastAwning.position.set(W / 2 + 1.5, 3.8, 0);
  g.add(westPorch, eastAwning);

  addSignRig(g, makeSign, 'BUHR PARK ICE ARENA & POOL', {
    x: 0, y: 5.5, z: -D / 2 - 0.55, rotY: Math.PI, w: 18.5, h: 1.85,
    bg: '#00274c', fg: '#ffcb05', fontSize: 38,
    subText: 'ANN ARBOR PARKS & REC • PACKARD & EISENHOWER',
  });
  addSignRig(g, makeSign, 'BUHR PARK PAVILION', {
    x: -W / 2 - 0.55, y: 5.5, z: 0, rotY: -Math.PI / 2, w: 13.5, h: 1.65,
    bg: '#14532d', fg: '#fef08a', fontSize: 36,
    subText: 'ICE ARENA • OUTDOOR POOL',
  });

  if (animated) {
    animated.push({
      update(_t, _dt, nightFactor = 0.25) {
        rinkGlowMat.emissiveIntensity = 0.22 + nightFactor * 0.92;
      },
    });
  }

  return g;
}

export function buildBuhrParkGrounds3D(worldGroup, makeSign, props = null, registerCircleCollider = null) {
  const park = new THREE.Group();

  // 1. Main Buhr Park Open Green Turf (Block C: X=254..351, Z=629..791) + East Meadow (Block D: X=379..429, Z=631..789)
  const mainLawn = new THREE.Mesh(new THREE.PlaneGeometry(97, 162), BUHR_PARK_TURF);
  mainLawn.rotation.x = -Math.PI / 2;
  mainLawn.position.set(302.5, 0.042, 710);
  mainLawn.receiveShadow = true;
  park.add(mainLawn);

  const eastMeadow = new THREE.Mesh(new THREE.PlaneGeometry(50, 158), BUHR_PARK_TURF);
  eastMeadow.rotation.x = -Math.PI / 2;
  eastMeadow.position.set(404, 0.042, 710);
  eastMeadow.receiveShadow = true;
  park.add(eastMeadow);

  // 2. Concrete Walking Path Loop & Cross-Park Promenades (y = 0.088 — cleanly >= 0.04m above turf!)
  const pathSpans = [
    // Main park perimeter loop
    { x: 260,   z: 710,   w: 3.4,  d: 148 }, // West Promenade along Stone School / Packard Rd
    { x: 345,   z: 710,   w: 3.4,  d: 148 }, // East Promenade along Platt Rd
    { x: 302.5, z: 636,   w: 88,   d: 3.4 }, // North Promenade along E Eisenhower Pkwy
    { x: 302.5, z: 784,   w: 88,   d: 3.4 }, // South Promenade north of Hilton Blvd
    // Central park E-W walkway between Ice Arena/Pool & Sports Courts
    { x: 302.5, z: 688,   w: 96,   d: 3.6 },
    // Spur connecting Boardwalk Loop T-intersection (X=240, Z=738) straight into Buhr Park West Gate & Sled Hill
    { x: 274,   z: 738,   w: 40,   d: 3.6 },
    // East Meadow scenic orchard trail loop (east of Platt Rd)
    { x: 402,   z: 710,   w: 3.0,  d: 126 },
    { x: 390,   z: 688,   w: 24,   d: 3.0 },
  ];
  for (const ps of pathSpans) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(ps.w, ps.d), EAST_WALK_CONCRETE);
    p.rotation.x = -Math.PI / 2;
    p.position.set(ps.x, 0.088, ps.z);
    p.receiveShadow = true;
    park.add(p);
  }

  // Compact Asphalt Park Drop-Off & Access Apron from Stone School / Packard Rd to Ice Arena Pavilion
  const pavApron = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), EAST_DRIVE_ASPHALT);
  pavApron.rotation.x = -Math.PI / 2;
  pavApron.position.set(257, 0.112, 662);
  park.add(pavApron);

  // 3. Outdoor Community Pool Deck & Lap Swimming Pool (East of Ice Arena Pavilion: X=305..341, Z=648..676)
  const poolDeck = new THREE.Mesh(new THREE.PlaneGeometry(36, 28), EAST_WALK_CONCRETE);
  poolDeck.rotation.x = -Math.PI / 2;
  poolDeck.position.set(323, 0.09, 662);
  poolDeck.receiveShadow = true;
  park.add(poolDeck);

  const poolCoping = new THREE.Mesh(new THREE.BoxGeometry(25.4, 0.1, 15.4), ARCH_MATS.limestoneLight);
  poolCoping.position.set(323, 0.08, 662);
  const poolMat = new THREE.MeshStandardMaterial({
    map: createBuhrPoolWaterTexture(),
    roughness: 0.1,
    metalness: 0.45,
  });
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(23.4, 13.4), poolMat);
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.set(323, 0.172, 662);
  park.add(poolCoping, poolWater);

  // Colorful poolside sun umbrellas (castShadow = false)
  const umbBlueMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.65 });
  const umbMaizeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  const umbrellaSpots = [[314, 652], [332, 652], [314, 672], [332, 672]];
  for (let i = 0; i < umbrellaSpots.length; i++) {
    const [ux, uz] = umbrellaSpots[i];
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), ARCH_MATS.steelMullion);
    pole.position.set(ux, 1.3, uz);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.58, 8), i % 2 === 0 ? umbBlueMat : umbMaizeMat);
    top.position.set(ux, 2.55, uz);
    top.castShadow = false;
    park.add(pole, top);
  }

  // 4. Two Acrylic Tennis Courts & Multi-Sport Basketball Court (Z=698..732)
  const tennisMat = new THREE.MeshStandardMaterial({
    map: createBuhrTennisCourtTexture(),
    roughness: 0.88,
    metalness: 0.02,
  });
  const netMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.65, side: THREE.DoubleSide });
  for (const cx of [314, 333]) {
    const court = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 28.5), tennisMat);
    court.rotation.x = -Math.PI / 2;
    court.position.set(cx, 0.092, 714);
    court.receiveShadow = true;
    const net = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 0.98), netMat);
    net.position.set(cx, 0.6, 714);
    park.add(court, net);
  }

  const bballMat = new THREE.MeshStandardMaterial({
    map: createBuhrBasketballCourtTexture(),
    roughness: 0.88,
    metalness: 0.03,
  });
  const bballCourt = new THREE.Mesh(new THREE.PlaneGeometry(16, 27), bballMat);
  bballCourt.rotation.x = -Math.PI / 2;
  bballCourt.position.set(279, 0.092, 714);
  bballCourt.receiveShadow = true;
  park.add(bballCourt);

  // Batched court posts, basketball stanchions & park benches (2 lightweight InstancedMeshes!)
  const courtIronBoxes = [
    // Tennis net posts
    { x: 307.8, y: 0.62, z: 714, w: 0.14, h: 1.15, d: 0.14 },
    { x: 320.2, y: 0.62, z: 714, w: 0.14, h: 1.15, d: 0.14 },
    { x: 326.8, y: 0.62, z: 714, w: 0.14, h: 1.15, d: 0.14 },
    { x: 339.2, y: 0.62, z: 714, w: 0.14, h: 1.15, d: 0.14 },
    // Tennis perimeter corner fence posts
    { x: 306, y: 1.6, z: 699.5, w: 0.16, h: 3.1, d: 0.16 },
    { x: 341, y: 1.6, z: 699.5, w: 0.16, h: 3.1, d: 0.16 },
    { x: 306, y: 1.6, z: 728.5, w: 0.16, h: 3.1, d: 0.16 },
    { x: 341, y: 1.6, z: 728.5, w: 0.16, h: 3.1, d: 0.16 },
    // Basketball hoop stanchions (north & south ends)
    { x: 279, y: 1.85, z: 701.2, w: 0.22, h: 3.6, d: 0.22 },
    { x: 279, y: 1.85, z: 726.8, w: 0.22, h: 3.6, d: 0.22 },
  ];
  const backboardBoxes = [
    { x: 279, y: 3.35, z: 702.0, w: 1.9, h: 1.15, d: 0.12 },
    { x: 279, y: 3.35, z: 726.0, w: 1.9, h: 1.15, d: 0.12 },
  ];
  const benchBoxes = [
    { x: 266, y: 0.42, z: 685, w: 2.6, h: 0.52, d: 0.75 },
    { x: 302, y: 0.42, z: 685, w: 2.6, h: 0.52, d: 0.75 },
    { x: 338, y: 0.42, z: 685, w: 2.6, h: 0.52, d: 0.75 },
    { x: 271, y: 0.42, z: 741, w: 2.6, h: 0.52, d: 0.75 },
    { x: 334, y: 0.42, z: 741, w: 2.6, h: 0.52, d: 0.75 },
    { x: 398, y: 0.42, z: 685, w: 2.6, h: 0.52, d: 0.75 },
  ];
  const ironInst = createBatchedBoxInstances(courtIronBoxes, ARCH_MATS.darkIron, { castShadow: false, receiveShadow: false });
  const boardInst = createBatchedBoxInstances(backboardBoxes, ARCH_MATS.precastWhite, { castShadow: false, receiveShadow: false });
  if (ironInst) park.add(ironInst);
  if (boardInst) park.add(boardInst);

  if (registerCircleCollider) {
    // Basketball hoop stanchions & tennis corner fence posts
    registerCircleCollider(279, 701.2, 0.38, 'Basketball Hoop Post', { height: 4.0, kind: 'pole' });
    registerCircleCollider(279, 726.8, 0.38, 'Basketball Hoop Post', { height: 4.0, kind: 'pole' });
    for (const [fx, fz] of [[306, 699.5], [341, 699.5], [306, 728.5], [341, 728.5]]) {
      registerCircleCollider(fx, fz, 0.36, 'Tennis Fence Post', { height: 3.3, kind: 'pole' });
    }
  }

  // Knockable Buhr Park wooden benches (shared geometry/material!)
  const buhrBenchGeo = new THREE.BoxGeometry(2.6, 0.52, 0.75);
  for (const bb of benchBoxes) {
    const bm = new THREE.Mesh(buhrBenchGeo, ARCH_MATS.mahoganyWood);
    bm.position.set(bb.x, bb.y, bb.z);
    bm.receiveShadow = true;
    park.add(bm);
    if (props) {
      props.push({
        mesh: bm,
        x: bb.x, z: bb.z, baseY: bb.y,
        vx: 0, vy: 0, vz: 0,
        knocked: false, timer: 0,
        origX: bb.x, origZ: bb.z, origRotY: 0,
        kind: 'bench', sfx: 'wood', speedMult: 0.91, radius: 0.88, height: 1.0,
      });
    }
  }

  // 5. Gentle Buhr Park Sled Hill Mound (South-Central Buhr Park: X=302.5, Z=760, smooth rolling turf dome!)
  const sledHill = new THREE.Mesh(
    new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    BUHR_HILL_TURF
  );
  sledHill.scale.set(32, 4.1, 18.5);
  sledHill.position.set(302.5, -0.05, 760);
  sledHill.receiveShadow = true;
  park.add(sledHill);

  // Subtle wooden crest rail & sled-hill trail marker sign at north slope foot
  const sledSign = new THREE.Group();
  sledSign.position.set(274, 0.04, 743);
  const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 6), ARCH_MATS.mahoganyWood);
  sPost.position.y = 1.1;
  sledSign.add(sPost);
  addSignRig(sledSign, makeSign, 'BUHR PARK SLED HILL', {
    x: 0, y: 2.0, z: 0, rotY: Math.PI, w: 4.4, h: 0.95,
    bg: '#14532d', fg: '#fef08a', fontSize: 30,
    subText: 'WINTER SLEDDING • SCENIC OVERLOOK',
  });
  park.add(sledSign);
  if (props) {
    props.push({
      mesh: sledSign,
      x: 274, z: 743, baseY: 0.04,
      vx: 0, vy: 0, vz: 0,
      knocked: false, timer: 0,
      origX: 274, origZ: 743, origRotY: 0,
      kind: 'sign', sfx: 'wood', speedMult: 0.94, radius: 0.50, height: 2.6,
    });
  }

  // 6. Buhr Park Stone & Timber Entrance Monument Sign at NW Corner (Eisenhower & Stone School/Packard)
  const parkMon = new THREE.Group();
  parkMon.position.set(264, 0.04, 636);
  const pPlinth = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.95, 1.3), ARCH_MATS.limestone);
  pPlinth.position.y = 0.48;
  parkMon.add(pPlinth);
  addSignRig(parkMon, makeSign, 'BUHR PARK • ANN ARBOR', {
    x: 0, y: 1.85, z: 0, rotY: Math.PI, w: 6.8, h: 1.55,
    bg: '#14532d', fg: '#fef08a', fontSize: 36,
    subText: 'ICE ARENA • POOL • COURTS • SLED HILL',
  });
  park.add(parkMon);
  if (registerCircleCollider) {
    for (const ox of [-2.3, 0, 2.3]) {
      registerCircleCollider(264 + ox, 636, 0.62, 'Buhr Park Monument', { height: 2.8, kind: 'monument' });
    }
  }

  // 7. Mature Shade Trees framing Buhr Park & East Meadow (batched into 4 InstancedMesh draw calls, castShadow = false!)
  addBatchedShadeTrees(park, [
    // North & West Park Border along Eisenhower & Stone School / Packard Rd
    [257, 646, 1.15], [257, 680, 1.1], [257, 704, 1.18], [257, 728, 1.12], [257, 756, 1.2], [257, 778, 1.15],
    [282, 633, 1.05], [312, 633, 1.12], [336, 633, 1.1],
    // East Park Border along Platt Rd
    [348, 646, 1.18], [348, 676, 1.12], [348, 706, 1.16], [348, 736, 1.15], [348, 764, 1.22], [348, 782, 1.1],
    // South Border & Sled Hill Flanking Groves (keeping north-to-south sled run wide open!)
    [268, 780, 1.12], [286, 786, 1.05], [318, 786, 1.08], [336, 780, 1.15],
    [296, 694, 0.95], [265, 748, 1.08], [339, 752, 1.1],
    // Buhr Park East Meadow / Orchard Grove (east of Platt Rd: X=382..424, Z=642..778)
    [386, 648, 1.2], [416, 646, 1.25], [392, 674, 1.12], [420, 682, 1.22],
    [386, 708, 1.18], [416, 714, 1.24], [390, 742, 1.15], [418, 748, 1.2],
    [388, 774, 1.16], [416, 776, 1.22],
  ], registerCircleCollider);

  worldGroup.add(park);
}

// ============================================================================
// 3. RESERVED FUTURE HIGHWAY CORRIDOR (I-94 / Ring Highway, Z = 822..928)
//    Clear east-west right-of-way buffer — ZERO permanent buildings or tall landmarks!
// ============================================================================
export function buildHighwayCorridorRightOfWay3D(worldGroup, makeSign, colliders = []) {
  const row = new THREE.Group();

  const rowTurfMat = new THREE.MeshStandardMaterial({ color: 0x386c34, roughness: 0.94 });
  const gravelBedMat = new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 });
  const bridgeConcreteMat = new THREE.MeshStandardMaterial({ color: 0xbac0ca, roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });

  // Graded East-West Right-of-Way Turf Buffer Strips between the 3 N-S Overpass Crossings (-300, 0, 240)
  const corridorSpans = [
    [-362, -315],
    [-285, -15],
    [15,   225],
    [255,  WORLD_BOUNDS.maxX - 3],
  ];

  for (const [x0, x1] of corridorSpans) {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;

    const turf = new THREE.Mesh(new THREE.PlaneGeometry(w, 96), rowTurfMat);
    turf.rotation.x = -Math.PI / 2;
    turf.position.set(cx, 0.042, 875);
    turf.receiveShadow = true;
    row.add(turf);

    // Dual graded crushed-limestone future WB (z=857) & EB (z=893) highway roadbed survey strips
    for (const bedZ of [857, 893]) {
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, 18), gravelBedMat);
      bed.rotation.x = -Math.PI / 2;
      bed.position.set(cx, 0.072, bedZ);
      row.add(bed);
    }
  }

  // Low-profile Concrete Overpass Bridge Parapets & Sloped Abutments along the 3 N-S Arterial Crossings
  const overpassXs = [
    { x: -300, label: 'Lohr Rd Overpass' },
    { x: 0,    label: 'S State St Overpass' },
    { x: 240,  label: 'Stone School Overpass' },
  ];

  for (const ov of overpassXs) {
    for (const side of [-1, 1]) {
      const px = ov.x + side * 13.85;
      // Low 1.15m concrete highway bridge parapet flanking the outer sidewalk edge across the corridor
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 62), bridgeConcreteMat);
      parapet.position.set(px, 0.58, 875);
      parapet.castShadow = false;
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 62), postMat);
      topRail.position.set(px, 1.32, 875);
      row.add(parapet, topRail);

      // Wing-wall abutment piers at North (z=844) & South (z=906) ends of each overpass
      for (const endZ of [844, 906]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.55, 1.45), ARCH_MATS.limestoneLight);
        pillar.position.set(px, 0.78, endZ);
        row.add(pillar);
      }

      colliders.push({
        minX: px - 0.55,
        maxX: px + 0.55,
        minZ: 844,
        maxZ: 906,
        height: 2.2,
        label: `${ov.label} Parapet`,
      });
    }

    // Low MDOT Green Right-of-Way Plaque beside each overpass approach
    const sign = new THREE.Group();
    sign.position.set(ov.x + 17.5, 0, 836);
    for (const sx of [-1.2, 1.2]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 6), postMat);
      p.position.set(sx, 1.2, 0);
      sign.add(p);
    }
    addSignRig(sign, makeSign, 'FUTURE I-94 RING CORRIDOR', {
      x: 0, y: 2.1, z: 0, rotY: Math.PI, w: 4.8, h: 1.15,
      bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', fontSize: 32,
      subText: 'RESERVED MDOT HIGHWAY RIGHT-OF-WAY',
    });
    row.add(sign);
  }

  worldGroup.add(row);
}

// ============================================================================
// 4. ANN ARBOR MUNICIPAL AIRPORT (ARB) — 670m Runway 06/24, Taxiways, Tower & Hangars!
// ============================================================================
export function buildArbAirfieldRunwayAndTarmac3D(worldGroup, makeSign) {
  const air = new THREE.Group();

  const airfieldTurfMat = createTiledPbrMaterial('grass', {
    width: 710,
    depth: 86,
    tileMeters: 18,
    tintHex: 0x335d36,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.52,
  });
  const apronTarmacMat = createTiledPbrMaterial('asphalt', {
    width: 357,
    depth: 36,
    tileMeters: 12,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const taxiwayAlphaMat = createTiledPbrMaterial('asphalt', {
    width: 650,
    depth: 14,
    tileMeters: 12,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const connTarmacMat = createTiledPbrMaterial('asphalt', {
    width: 24,
    depth: 40,
    tileMeters: 12,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const taxiYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const edgeBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const edgeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  // Open mowed airfield grass field south of Airport Dr / Costco (-355..+355, z = 1090..1174)
  const fieldGrass = new THREE.Mesh(new THREE.PlaneGeometry(710, 86), airfieldTurfMat);
  fieldGrass.rotation.x = -Math.PI / 2;
  fieldGrass.position.set(0, 0.04, 1131);
  fieldGrass.receiveShadow = true;
  air.add(fieldGrass);

  // Airside Paved Tarmac / Aircraft Apron in front of Hangars & Terminal (-255..+102, z = 1063..1098)
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(357, 36), apronTarmacMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(-76.5, 0.085, 1080);
  apron.receiveShadow = true;
  air.add(apron);

  // 3 Wide Open Vehicle Tarmac Entry Drives connecting Airport Dr (z=1025) straight onto the Apron & Runway!
  for (const [gx, gw] of [[-268, 30], [-92, 42], [28, 26], [96, 20]]) {
    const gateDrive = new THREE.Mesh(new THREE.PlaneGeometry(gw, 38), connTarmacMat);
    gateDrive.rotation.x = -Math.PI / 2;
    gateDrive.position.set(gx, 0.095, 1048);
    air.add(gateDrive);
  }

  // Parallel Taxiway Alpha (z = 1102, x = -325..+325, 14m wide) + Solid Yellow Taxi Centerline
  const taxiwayAlpha = new THREE.Mesh(new THREE.PlaneGeometry(650, 14), taxiwayAlphaMat);
  taxiwayAlpha.rotation.x = -Math.PI / 2;
  taxiwayAlpha.position.set(0, 0.09, 1102);
  taxiwayAlpha.receiveShadow = true;
  air.add(taxiwayAlpha);

  const taxiLine = new THREE.Mesh(new THREE.PlaneGeometry(644, 0.35), taxiYellowMat);
  taxiLine.rotation.x = -Math.PI / 2;
  taxiLine.position.set(0, 0.105, 1102);
  air.add(taxiLine);

  // 5 Perpendicular Connector Taxiways linking Tarmac/Taxiway Alpha directly onto Runway 06/24 (z = 1140)
  for (const cx of [-315, -165, -18, 128, 315]) {
    const conn = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), connTarmacMat);
    conn.rotation.x = -Math.PI / 2;
    conn.position.set(cx, 0.095, 1120);
    air.add(conn);

    const cLine = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 34), taxiYellowMat);
    cLine.rotation.x = -Math.PI / 2;
    cLine.position.set(cx, 0.108, 1118);
    air.add(cLine);

    // Double Yellow FAA Hold-Short Bar right before entering Runway 06/24
    const holdBar = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 0.55), taxiYellowMat);
    holdBar.rotation.x = -Math.PI / 2;
    holdBar.position.set(cx, 0.112, 1123.5);
    air.add(holdBar);
  }

  // MAIN DRIVABLE RUNWAY 06/24 — 700m x 30m (x = -350..+350, z = 1140), 100% obstacle-free end-to-end!
  const runwayTex = createRunwayTexture();
  const { normalMap: rwyNorm, roughnessMap: rwyRough } = getOverlayPbrDetailMaps('asphalt', {
    width: 2048,
    height: 256,
    tilesX: 8,
    tilesY: 1,
  });
  const runwayMat = new THREE.MeshStandardMaterial({
    map: runwayTex,
    normalMap: rwyNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: rwyRough,
    roughness: 0.82,
    metalness: 0.08,
  });
  runwayMat.userData = { pbrSurface: 'asphalt' };
  const runwayMesh = new THREE.Mesh(new THREE.PlaneGeometry(700, 30), runwayMat);
  runwayMesh.rotation.x = -Math.PI / 2;
  runwayMesh.position.set(0, 0.13, 1140);
  runwayMesh.receiveShadow = true;
  air.add(runwayMesh);

  // Flush Low-Profile Runway Edge Lights (white/amber) & Taxiway Blue Reflectors (visual domes, zero snagging!)
  for (let lx = -330; lx <= 330; lx += 30) {
    for (const rz of [1124.2, 1155.8]) {
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 6), edgeWhiteMat);
      pod.position.set(lx, 0.16, rz);
      air.add(pod);
    }
    if (lx >= -315 && lx <= 315) {
      const tPod = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), edgeBlueMat);
      tPod.position.set(lx, 0.14, 1094.6);
      air.add(tPod);
    }
  }

  // Orange-and-White Segmented Airfield Windsock near West Threshold (-295, 1118)
  const ws = new THREE.Group();
  ws.position.set(-292, 0, 1118);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), ARCH_MATS.precastWhite);
  mast.position.y = 2.6;
  const sockOrange = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 2.4, 10, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, side: THREE.DoubleSide })
  );
  sockOrange.rotation.z = -Math.PI / 2 + 0.18;
  sockOrange.position.set(1.25, 4.95, 0);
  ws.add(mast, sockOrange);
  air.add(ws);

  // Airfield Entrance Monument Sign at S State Rd & Airport Dr (-10, 1041)
  const airMon = new THREE.Group();
  airMon.position.set(-54, 0, 1042);
  addSignRig(airMon, makeSign, '✈  ANN ARBOR MUNICIPAL AIRPORT (KARB)', {
    x: 0, y: 1.9, z: 0, rotY: Math.PI, w: 9.8, h: 1.85,
    bg: '#00274c', fg: '#ffcb05', fontSize: 34,
    subText: 'RUNWAY 06/24 • OPEN TARMAC ACCESS',
  });
  air.add(airMon);

  worldGroup.add(air);
}

export function buildArbAirportTerminal3D(makeSign) {
  const g = new THREE.Group();

  const terminal = build3DArchitecturalWing({
    w: 40, d: 17, h: 8.8,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 8, baysZ: 3, stories: 2,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(terminal);

  // Sweeping Silver Aviation Wing Overhang Roof
  const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(43.5, 0.52, 20.5), ARCH_MATS.steelMullion);
  wingRoof.position.y = 9.25;
  wingRoof.castShadow = true;
  g.add(wingRoof);

  // Landside Drop-Off Canopy (North side facing Airport Dr, -Z)
  const dropCanopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 4.6), ARCH_MATS.graniteDark);
  dropCanopy.position.set(0, 4.4, -10.5);
  g.add(dropCanopy);

  addSignRig(g, makeSign, 'ANN ARBOR MUNICIPAL AIRPORT • ARB', {
    x: 0, y: 7.4, z: -8.9, rotY: Math.PI, w: 22.5, h: 2.1,
    bg: '#00274c', fg: '#ffcb05',
    subText: '801 AIRPORT DR • FLIGHT OPERATIONS & TERMINAL',
  });
  addSignRig(g, makeSign, 'KARB • ELEV 839 FT', {
    x: 0, y: 7.4, z: 8.9, rotY: 0, w: 16.5, h: 1.9,
    bg: '#0f172a', fg: '#38bdf8',
  });

  return g;
}

export function buildArbControlTower3D(makeSign, animated = []) {
  const g = new THREE.Group();

  // Base Equipment Building + Flared Concrete Control Shaft
  const basePod = new THREE.Mesh(new THREE.BoxGeometry(10.2, 5.2, 10.2), ARCH_MATS.precastWhite);
  basePod.position.y = 2.6;
  basePod.castShadow = true;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 4.1, 18.5, 8), ARCH_MATS.limestoneLight);
  shaft.position.y = 14.2;
  shaft.castShadow = true;
  g.add(basePod, shaft);

  // Catwalk Gallery Deck & Guardrail
  const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 4.2, 1.2, 8), ARCH_MATS.graniteDark);
  catwalk.position.y = 23.6;
  g.add(catwalk);

  // 360-Degree Cantilevered Sloped-Glass Air Traffic Control Cab
  const cabGlass = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 4.5, 3.6, 8), ARCH_MATS.blueCurtainGlass);
  cabGlass.position.y = 25.9;
  const cabGlow = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.4, 2.8, 8), ARCH_MATS.warmWindowGlass);
  cabGlow.position.y = 25.8;
  const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.6, 0.55, 8), ARCH_MATS.graniteDark);
  cabRoof.position.y = 27.95;
  g.add(cabGlass, cabGlow, cabRoof);

  // Rotating Green & White Aerodrome Beacon atop the Control Tower
  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = 29.1;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.4, 8), ARCH_MATS.steelMullion);
  const lampGreen = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  lampGreen.position.set(0.42, 0.35, 0);
  const lampWhite = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  lampWhite.position.set(-0.42, 0.35, 0);
  beaconPivot.add(mast, lampGreen, lampWhite);
  g.add(beaconPivot);

  animated.push({
    update(t) {
      beaconPivot.rotation.y = t * 2.8;
    },
  });

  addSignRig(g, makeSign, 'ARB TOWER • 120.3', {
    x: 0, y: 4.1, z: -5.3, rotY: Math.PI, w: 8.6, h: 1.4,
    bg: '#00274c', fg: '#ffcb05', fontSize: 34,
  });

  return g;
}

export function buildArbHangar3D(makeSign, {
  w = 38, d = 18, h = 10.2,
  title = 'MICHIGAN FLYERS • ARB HANGAR',
  accentHex = 0x00274c,
} = {}) {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 1.6, d), HANGAR_STEEL_CLAD);
  body.position.y = (h - 1.6) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = createPitchedRoofMesh(w + 0.6, d + 0.6, 2.2, ARCH_MATS.slateRoof, true);
  roof.position.y = h - 1.6;
  g.add(roof);

  // Colored Aviation Fascia Band + Wide Bi-Fold Hangar Doors facing South onto the Tarmac (+Z)
  const stripeMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4, metalness: 0.35 });
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.3, d + 0.3), stripeMat);
  fascia.position.y = h - 2.2;
  g.add(fascia);

  // Wide sliding steel hangar bay doors on Tarmac face (+Z)
  const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, h - 3.2, 0.35), ARCH_MATS.graniteDark);
  doorRecess.position.set(0, (h - 3.2) / 2, d / 2 - 0.05);
  g.add(doorRecess);

  for (const sx of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, h - 3.3, 0.45), ARCH_MATS.precastWhite);
    leaf.position.set(sx * (w * 0.26), (h - 3.3) / 2, d / 2 + 0.08);
    g.add(leaf);
  }

  addSignRig(g, makeSign, title, {
    x: 0, y: h - 2.1, z: d / 2 + 0.3, rotY: 0, w: Math.min(w * 0.78, 22), h: 1.75,
    bg: '#00274c', fg: '#ffcb05', fontSize: 36,
  });
  addSignRig(g, makeSign, title, {
    x: 0, y: h - 2.1, z: -d / 2 - 0.3, rotY: Math.PI, w: Math.min(w * 0.78, 22), h: 1.75,
    bg: '#00274c', fg: '#ffcb05', fontSize: 36,
  });

  return g;
}

// Detailed 3D Parked Prop-Plane (High-Wing Skyhawk / Executive Twin-Prop) for ARB Apron
export function buildParkedPropPlane3D({
  bodyHex = 0xf8fafc,
  accentHex = 0x00274c,
  stripeHex = 0xffcb05,
  twinEngine = false,
} = {}) {
  const plane = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.26, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.3, metalness: 0.45 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.3, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });

  // Streamlined Fuselage + Nose Cone + Cockpit Glass Canopy (oriented +Z toward Taxiway/Runway)
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, 7.6), bodyMat);
  fuselage.position.set(0, 1.45, 0);
  fuselage.castShadow = true;
  const cheatline = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 7.4), accentMat);
  cheatline.position.set(0, 1.42, 0);
  const goldPin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 7.3), stripeMat);
  goldPin.position.set(0, 1.6, 0);
  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 2.3), ARCH_MATS.blueCurtainGlass);
  cabinGlass.position.set(0, 1.98, 0.85);
  plane.add(fuselage, cheatline, goldPin, cabinGlass);

  // Main 10.6m Wingspan + Wingtip Navigation Strobes
  const wingY = twinEngine ? 1.25 : 2.28;
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.16, 1.55), bodyMat);
  mainWing.position.set(0, wingY, 0.65);
  mainWing.castShadow = true;
  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(10.64, 0.17, 0.32), accentMat);
  wingStripe.position.set(0, wingY, 1.22);
  plane.add(mainWing, wingStripe);

  // Vertical Tail Fin + Horizontal Stabilizer
  const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.95, 1.55), accentMat);
  vTail.position.set(0, 2.75, -3.15);
  const rudderStripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.45, 1.5), stripeMat);
  rudderStripe.position.set(0, 3.25, -3.15);
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.05), bodyMat);
  hTail.position.set(0, 1.72, -3.3);
  plane.add(vTail, rudderStripe, hTail);

  // Nose Spinner(s) & 3-Blade Propellers
  const propPositions = twinEngine ? [-2.35, 2.35] : [0];
  for (const px of propPositions) {
    if (twinEngine) {
      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 1.9, 10), accentMat);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(px, wingY, 1.15);
      plane.add(nacelle);
    }
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 10), ARCH_MATS.steelMullion);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.set(px, twinEngine ? wingY : 1.45, twinEngine ? 2.25 : 4.05);
    plane.add(spinner);

    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, 0.05), ARCH_MATS.darkIron);
      blade.rotation.z = (b / 3) * Math.PI * 2;
      blade.position.set(px, twinEngine ? wingY : 1.45, twinEngine ? 2.12 : 3.92);
      plane.add(blade);
    }
  }

  // Tricycle Landing Gear Struts & Rubber Tires
  for (const [gx, gz] of [[0, 2.65], [-1.35, 0.25], [1.35, 0.25]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), ARCH_MATS.steelMullion);
    strut.position.set(gx, 0.68, gz);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, 0.28, gz);
    plane.add(strut, wheel);
  }

  return plane;
}

// ============================================================================
// 5. COSTCO WAREHOUSE & GAS STATION (771 Airport Blvd — Near the Airport!)
// ============================================================================
export function buildCostcoParkingLot3D(worldGroup, props = []) {
  const group = new THREE.Group();

  const lotTex = createCostcoLotTexture();
  const { normalMap: costcoNorm, roughnessMap: costcoRough } = getOverlayPbrDetailMaps('asphalt', {
    width: 512,
    height: 512,
    tilesX: 2,
    tilesY: 2,
  });
  const lotMat = new THREE.MeshStandardMaterial({
    map: lotTex,
    normalMap: costcoNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: costcoRough,
    roughness: 0.82,
    metalness: 0.08,
  });
  lotMat.userData = { pbrSurface: 'asphalt' };
  const lotMesh = new THREE.Mesh(new THREE.PlaneGeometry(212, 98), lotMat);
  lotMesh.rotation.x = -Math.PI / 2;
  lotMesh.position.set(242, 0.06, 1010);
  lotMesh.receiveShadow = true;
  group.add(lotMesh);

  // Paved Driveway Aprons connecting Costco Lot & Gas Station to Airport Blvd (x=120 & z=1075) & E Ellsworth Rd (z=945)
  const apronMat = createTiledPbrMaterial('asphalt', {
    width: 22,
    depth: 18,
    tileMeters: 10,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  for (const ap of [
    { x: 128, z: 980,  w: 18, d: 18 }, // West Gas Station Entrance off Airport Blvd
    { x: 128, z: 1036, w: 18, d: 20 }, // West Main Lot Entrance off Airport Blvd
    { x: 204, z: 953,  w: 22, d: 18 }, // North Entrance off E Ellsworth Rd
    { x: 204, z: 1067, w: 22, d: 18 }, // South Entrance off Airport Blvd Loop
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ap.w, ap.d), apronMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(ap.x, 0.115, ap.z);
    group.add(m);
  }

  // Red "CART RETURN" Corrals & Parking Light Poles
  const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });
  for (const [cx, cz] of [[186, 998], [186, 1030], [212, 1014]]) {
    const corral = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 2.1), redSteelMat);
    corral.position.set(cx, 0.58, cz);
    group.add(corral);
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.32 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  for (const [lx, lz] of [[148, 1012], [198, 974], [198, 1046], [228, 974], [228, 1046]]) {
    const lg = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 8.6, 8), poleMat);
    p.position.y = 4.3;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.45), bulbMat);
    head.position.y = 8.6;
    lg.add(p, head);
    lg.position.set(lx, 0.06, lz);
    group.add(lg);
    props.push({
      mesh: lg,
      x: lx, z: lz, baseY: 0.06,
      vx: 0, vy: 0, vz: 0,
      knocked: false, timer: 0,
      origX: lx, origZ: lz, origRotY: 0,
      kind: 'lamp', sfx: 'clang', speedMult: 0.88, radius: 0.44, height: 8.8,
    });
  }

  worldGroup.add(group);
}

export function buildCostcoWarehouse3D(makeSign) {
  const g = new THREE.Group();

  const W = 94;
  const D = 54;
  const H = 12.2;

  const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.2 });
  const blueAccentMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.2 });

  // Main Big-Box Corrugated Tilt-Up Warehouse Hull
  const warehouse = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), COSTCO_TILTUP);
  warehouse.position.y = H / 2;
  warehouse.castShadow = true;
  warehouse.receiveShadow = true;
  g.add(warehouse);

  // Signature Costco Crimson-Red & Royal-Blue Horizontal Exterior Wall Stripes + Parapet Cap
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 1.35, D + 0.3), redAccentMat);
  redStripe.position.y = 8.8;
  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.65, D + 0.3), blueAccentMat);
  blueStripe.position.y = 7.65;
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.55, D + 0.5), ARCH_MATS.precastWhite);
  parapet.position.y = H + 0.25;
  g.add(redStripe, blueStripe, parapet);

  // Elevated West & North Sign Gable Pediments with Oversized Red "COSTCO WHOLESALE" Facade Signage!
  const westPediment = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.4, 28), ARCH_MATS.precastWhite);
  westPediment.position.set(-W / 2 + 0.5, H + 1.6, -4);
  const northPediment = new THREE.Mesh(new THREE.BoxGeometry(30, 3.4, 1.4), ARCH_MATS.precastWhite);
  northPediment.position.set(-14, H + 1.6, -D / 2 + 0.5);
  g.add(westPediment, northPediment);

  addSignRig(g, makeSign, 'COSTCO', {
    x: -W / 2 - 0.35, y: H + 0.8, z: -4, rotY: -Math.PI / 2, w: 25.5, h: 3.8,
    bg: '#f8fafc', fg: '#dc2626', border: '#1d4ed8', fontSize: 64,
    subText: 'WHOLESALE • ANN ARBOR #771',
  });
  addSignRig(g, makeSign, 'COSTCO', {
    x: -14, y: H + 0.8, z: -D / 2 - 0.35, rotY: Math.PI, w: 26.5, h: 3.8,
    bg: '#f8fafc', fg: '#dc2626', border: '#1d4ed8', fontSize: 64,
    subText: 'WHOLESALE • MEMBER ENTRANCE ←',
  });

  // Covered Member Entrance / Exit & Cart Vestibule Canopy along West Front (-X)
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 30), redAccentMat);
  canopyRoof.position.set(-W / 2 - 3.1, 5.6, -4);
  canopyRoof.castShadow = true;
  g.add(canopyRoof);

  for (let cz = -17; cz <= 9; cz += 6.5) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.4, 0.55), ARCH_MATS.precastWhite);
    col.position.set(-W / 2 - 6.0, 2.7, cz);
    g.add(col);
  }

  // Roll-up Member Entrance & Exit Steel Doors + Warm Interior Warehouse Glow
  for (const dz of [-10.5, 2.5]) {
    const openGlow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 7.6), ARCH_MATS.warmWindowGlass);
    openGlow.position.set(-W / 2 - 0.05, 2.2, dz);
    g.add(openGlow);
  }

  // 4-Bay COSTCO TIRE CENTER Garage Doors on South-West Front
  for (let tz = 13.5; tz <= 23.5; tz += 3.3) {
    const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 2.5), ARCH_MATS.steelMullion);
    bayDoor.position.set(-W / 2 - 0.05, 1.9, tz);
    g.add(bayDoor);
  }
  addSignRig(g, makeSign, 'COSTCO TIRE CENTER', {
    x: -W / 2 - 0.3, y: 5.2, z: 18.5, rotY: -Math.PI / 2, w: 12.0, h: 1.5,
    bg: '#1d4ed8', fg: '#ffffff', fontSize: 36,
  });

  // 3 Rear Semi-Truck Receiving / Loading Dock Bays on South-East Wall (+Z)
  for (let dx = 16; dx <= 34; dx += 9) {
    const dockPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.4, 0.6), ARCH_MATS.graniteDark);
    dockPad.position.set(dx, 2.5, D / 2 + 0.15);
    g.add(dockPad);
  }

  // 15 Translucent Industrial Rooftop Skylights
  for (let rx = -32; rx <= 32; rx += 16) {
    for (let rz = -16; rz <= 16; rz += 16) {
      const sky = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.45, 4.2), ARCH_MATS.skylightGlass);
      sky.position.set(rx, H + 0.3, rz);
      g.add(sky);
    }
  }

  return g;
}

export function buildCostcoGasStation3D(makeSign) {
  const g = new THREE.Group();

  const redFasciaMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 });

  // Bright Concrete Refueling Apron Pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 16), padMat);
  pad.position.y = 0.06;
  pad.receiveShadow = true;
  g.add(pad);

  // High-Clearance Drive-Through Red & White Canopy Roof
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(24, 1.05, 15.5), redFasciaMat);
  canopy.position.y = 6.1;
  canopy.castShadow = true;
  const whiteBand = new THREE.Mesh(new THREE.BoxGeometry(24.15, 0.32, 15.65), ARCH_MATS.precastWhite);
  whiteBand.position.y = 6.1;
  const underCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(23.2, 14.8),
    new THREE.MeshBasicMaterial({ color: 0xfefce8 })
  );
  underCeiling.rotation.x = Math.PI / 2;
  underCeiling.position.y = 5.56;
  g.add(canopy, whiteBand, underCeiling);

  // 3 Raised Fuel Pump Islands (x = -6.5, 0, +6.5) leaving wide drive-through lanes between them!
  for (const ix of [-6.5, 0, 6.5]) {
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 10.6), ARCH_MATS.limestoneLight);
    island.position.set(ix, 0.18, 0);
    g.add(island);

    for (const pz of [-3.4, 3.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.6, 10), ARCH_MATS.precastWhite);
      col.position.set(ix, 2.9, pz);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.15, 0.78), redFasciaMat);
      pump.position.set(ix, 1.25, pz * 0.55);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.55, 0.5), ARCH_MATS.warmWindowGlass);
      screen.position.set(ix, 1.55, pz * 0.55);
      g.add(col, pump, screen);
    }
  }

  addSignRig(g, makeSign, 'COSTCO GASOLINE', {
    x: 0, y: 6.15, z: -7.95, rotY: Math.PI, w: 16.5, h: 1.35,
    bg: '#dc2626', fg: '#ffffff', border: '#ffffff', fontSize: 42,
    subText: 'KIRKLAND SIGNATURE™ TOP TIER FUEL',
  });
  addSignRig(g, makeSign, 'COSTCO GASOLINE', {
    x: -12.15, y: 6.15, z: 0, rotY: -Math.PI / 2, w: 13.5, h: 1.35,
    bg: '#dc2626', fg: '#ffffff', border: '#ffffff', fontSize: 42,
  });

  return g;
}
