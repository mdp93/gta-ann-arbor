import * as THREE from 'three';
import { NODES, ROADS, ROAD_WIDTH } from './worldData.js';

// Deterministic Mulberry32 PRNG so pothole placement & textures are reproducible every session
function createRng(seed = 7342026) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cachedPotholeTex = null;
let cachedPatchTex = null;
let cachedPuddleTex = null;

// Crisp radial jagged pothole decal texture:
// fractured light-gray rim lip, radiating hairline asphalt cracks, recessed dark charcoal crater & gravel sub-base
function getPotholeTexture() {
  if (cachedPotholeTex) return cachedPotholeTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const rng = createRng(918273);

    ctx.clearRect(0, 0, size, size);

    // 1. Hairline spiderweb asphalt cracks radiating from crater rim
    ctx.strokeStyle = 'rgba(15, 18, 24, 0.72)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 14; i++) {
      const baseAngle = (i / 14) * Math.PI * 2 + (rng() - 0.5) * 0.32;
      const startR = 62 + rng() * 14;
      const endR = 92 + rng() * 30;
      ctx.lineWidth = 1.2 + rng() * 1.4;
      ctx.beginPath();
      let x = cx + Math.cos(baseAngle) * startR;
      let y = cy + Math.sin(baseAngle) * startR;
      ctx.moveTo(x, y);
      const segs = 3;
      for (let s = 1; s <= segs; s++) {
        const frac = s / segs;
        const rNow = startR + (endR - startR) * frac;
        const jitter = (rng() - 0.5) * 0.22;
        x = cx + Math.cos(baseAngle + jitter) * rNow;
        y = cy + Math.sin(baseAngle + jitter) * rNow;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Build jagged organic polygon vertices for outer lip and inner pit
    const verts = 28;
    const outerPts = [];
    const midPts = [];
    const innerPts = [];
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2;
      const wave =
        Math.sin(a * 3 + 0.6) * 7 +
        Math.cos(a * 5 - 1.1) * 5 +
        (rng() - 0.5) * 14;
      const rOut = 78 + wave;
      const rMid = rOut - (7 + rng() * 5);
      const rIn = rMid - (10 + rng() * 8);
      outerPts.push([cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut]);
      midPts.push([cx + Math.cos(a) * rMid, cy + Math.sin(a) * rMid]);
      innerPts.push([cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn]);
    }

    const tracePoly = (pts) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
        else ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.closePath();
    };

    // 2. Dusty fractured asphalt rim ring (gives crisp contrast against dark wet/dry road)
    tracePoly(outerPts);
    ctx.fillStyle = 'rgba(72, 78, 88, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 22, 28, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 3. Stepped dark broken asphalt ledge
    tracePoly(midPts);
    ctx.fillStyle = 'rgba(28, 31, 38, 0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 122, 134, 0.55)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 4. Deep recessed pit interior with subtle directional bevel shadow
    tracePoly(innerPts);
    const pitGrad = ctx.createRadialGradient(cx - 10, cy - 10, 6, cx + 4, cy + 4, 68);
    pitGrad.addColorStop(0, '#090b0f');
    pitGrad.addColorStop(0.68, '#14171f');
    pitGrad.addColorStop(1, '#262930');
    ctx.fillStyle = pitGrad;
    ctx.fill();

    // 5. Coarse broken gravel / aggregate chunks inside recessed pit
    for (let i = 0; i < 150; i++) {
      const a = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * 56;
      const gx = cx + Math.cos(a) * dist;
      const gy = cy + Math.sin(a) * dist;
      const gSize = 1.2 + rng() * 2.4;
      const shade = 38 + Math.floor(rng() * 68);
      ctx.fillStyle = `rgba(${shade}, ${shade - 2}, ${shade - 6}, 0.72)`;
      ctx.fillRect(gx, gy, gSize, gSize);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedPotholeTex = tex;
  return tex;
}

// Cracked asphalt & Michigan winter cold-patch repair decal texture
function getColdPatchTexture() {
  if (cachedPatchTex) return cachedPatchTex;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    const rng = createRng(445566);

    ctx.clearRect(0, 0, size, size);

    // Radiating alligator cracks around the patch
    ctx.strokeStyle = 'rgba(12, 15, 20, 0.75)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const r0 = 36 + rng() * 22;
      const r1 = 88 + rng() * 34;
      ctx.lineWidth = 1.3 + rng() * 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      const midA = a + (rng() - 0.5) * 0.25;
      const midR = (r0 + r1) * 0.52;
      ctx.lineTo(cx + Math.cos(midA) * midR, cy + Math.sin(midA) * midR);
      ctx.lineTo(cx + Math.cos(a + (rng() - 0.5) * 0.2) * r1, cy + Math.sin(a + (rng() - 0.5) * 0.2) * r1);
      ctx.stroke();
    }

    // Irregular dark-tar cold-patch blob
    const verts = 20;
    ctx.beginPath();
    for (let i = 0; i < verts; i++) {
      const a = (i / verts) * Math.PI * 2;
      const r = 68 + Math.sin(a * 2 + 0.8) * 14 + (rng() - 0.5) * 12;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 23, 29, 0.86)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(10, 12, 16, 0.9)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Fresh coarse tar grit speckle
    for (let i = 0; i < 120; i++) {
      const a = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * 58;
      const shade = 22 + Math.floor(rng() * 44);
      ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.55)`;
      ctx.fillRect(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedPatchTex = tex;
  return tex;
}

// Soft radial puddle alpha mask for rain-filled deep potholes
function getRainPuddleTexture() {
  if (cachedPuddleTex) return cachedPuddleTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(cx - 8, cy - 8, 6, cx, cy, 54);
    grad.addColorStop(0, 'rgba(203, 224, 245, 0.92)');
    grad.addColorStop(0.55, 'rgba(148, 178, 210, 0.78)');
    grad.addColorStop(0.84, 'rgba(100, 130, 165, 0.35)');
    grad.addColorStop(1, 'rgba(100, 130, 165, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPuddleTex = tex;
  return tex;
}

// Classify each road segment into real-world Ann Arbor pavement roughness tiers:
// - 'notorious': Plymouth Rd, S State St (toward Briarwood/Eisenhower), Ellsworth Rd (near ARB),
//                and the Washtenaw Ave / Packard / E Stadium east-side arterial corridor
// - 'residential': Older Burns Park & Kerrytown / Detroit St side streets
// - 'worn': Occasional light cold-patches / smaller potholes on secondary arterials
function getRoadRoughnessProfile(road, na, nb) {
  if (road.isBridge) return null;
  const name = road.name || '';
  const midZ = (na.z + nb.z) * 0.5;

  // 1. Plymouth Road (North Campus commercial corridor — notorious Michigan freeze-thaw craters)
  if (name === 'Plymouth Rd') {
    return { tier: 'notorious', density: 0.055, minDepth: 0.48, maxDepth: 1.0, minR: 0.72, maxR: 1.42, patchChance: 0.36 };
  }

  // 2. Ellsworth Road (South Side / ARB Airport corridor)
  if (name === 'W Ellsworth Rd' || name === 'E Ellsworth Rd') {
    return { tier: 'notorious', density: 0.052, minDepth: 0.46, maxDepth: 0.98, minR: 0.72, maxR: 1.40, patchChance: 0.34 };
  }

  // 3. South State Street heading toward Briarwood / Eisenhower / ARB
  if (
    (name === 'S State St' && midZ >= 180) ||
    name === 'S State St Overpass' ||
    name === 'S State Rd'
  ) {
    return { tier: 'notorious', density: 0.054, minDepth: 0.48, maxDepth: 1.0, minR: 0.74, maxR: 1.44, patchChance: 0.35 };
  }

  // 4. Washtenaw Avenue / Packard / E Stadium / Hill corridor (notorious east-side rough asphalt)
  if (
    name === 'E Stadium Blvd' ||
    name === 'Packard St' ||
    name === 'Packard / Stone School' ||
    name === 'Hill St' ||
    name === 'Cambridge Rd' ||
    name === 'South University Ave'
  ) {
    return { tier: 'notorious', density: 0.048, minDepth: 0.44, maxDepth: 0.96, minR: 0.68, maxR: 1.38, patchChance: 0.34 };
  }

  // 5. Burns Park older residential side streets
  if (
    name === 'Wells St' ||
    name === 'Granger Ave' ||
    name === 'Lincoln Ave' ||
    name === 'Baldwin Ave'
  ) {
    return { tier: 'residential', density: 0.026, minDepth: 0.28, maxDepth: 0.68, minR: 0.56, maxR: 1.02, patchChance: 0.28 };
  }

  // 6. Kerrytown / Detroit St historic side streets
  if (
    name === 'N Division St' ||
    name === 'E Kingsley St' ||
    name === 'W Kingsley St' ||
    name === 'Depot St' ||
    name === 'N State St' ||
    name === 'N Ashley St'
  ) {
    return { tier: 'residential', density: 0.028, minDepth: 0.30, maxDepth: 0.72, minR: 0.58, maxR: 1.05, patchChance: 0.30 };
  }

  // 7. Light occasional wear on secondary commuter / airport streets
  if (
    name === 'S Industrial Hwy' ||
    name === 'Airport Dr' ||
    name === 'Airport Blvd' ||
    name === 'Fuller Rd' ||
    name === 'E Hoover Ave' ||
    name === 'W Hoover Ave'
  ) {
    return { tier: 'worn', density: 0.018, minDepth: 0.25, maxDepth: 0.62, minR: 0.55, maxR: 0.95, patchChance: 0.32 };
  }

  return null;
}

const POTHOLE_GRID_CELL = 24;

export function buildAnnArborPotholes(worldGroup) {
  const rng = createRng(734048104);
  const potholes = [];
  const patches = [];
  const allDecals = []; // used to prevent any coplanar decal overlap
  const potholeGrid = new Map();

  const cellKey = (cx, cz) => `${cx},${cz}`;
  const insertPothole = (p) => {
    const minCx = Math.floor((p.x - p.r) / POTHOLE_GRID_CELL);
    const maxCx = Math.floor((p.x + p.r) / POTHOLE_GRID_CELL);
    const minCz = Math.floor((p.z - p.r) / POTHOLE_GRID_CELL);
    const maxCz = Math.floor((p.z + p.r) / POTHOLE_GRID_CELL);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const k = cellKey(cx, cz);
        let bucket = potholeGrid.get(k);
        if (!bucket) {
          bucket = [];
          potholeGrid.set(k, bucket);
        }
        bucket.push(p);
      }
    }
  };

  const hasOverlap = (x, z, r) => {
    for (let i = 0; i < allDecals.length; i++) {
      const o = allDecals[i];
      const minSep = r + o.r + 0.65;
      const dx = x - o.x;
      const dz = z - o.z;
      if (dx * dx + dz * dz < minSep * minSep) return true;
    }
    return false;
  };

  const intersectionMargin = ROAD_WIDTH * 0.5 + 4.8; // 12.8m clear of intersections & crosswalks
  let nextId = 1;

  for (const road of ROADS) {
    const na = NODES[road.a];
    const nb = NODES[road.b];
    if (!na || !nb) continue;
    const profile = getRoadRoughnessProfile(road, na, nb);
    if (!profile) continue;

    const dx = nb.x - na.x;
    const dz = nb.z - na.z;
    const len = Math.hypot(dx, dz);
    const usableLen = len - intersectionMargin * 2;
    if (usableLen < 16) continue;

    const ux = dx / len;
    const uz = dz / len;
    // Perpendicular vector across road width
    const px = -uz;
    const pz = ux;

    // Target count scaled by segment length + tier density
    const targetCount = Math.max(1, Math.round(usableLen * profile.density));
    // Cluster centers on notorious streets create authentic Michigan rough stretches!
    const clusterCount = profile.tier === 'notorious' ? Math.max(1, Math.round(usableLen / 46)) : targetCount;
    const clusterCenters = [];
    for (let c = 0; c < clusterCount; c++) {
      clusterCenters.push(intersectionMargin + ((c + 0.2 + rng() * 0.6) / clusterCount) * usableLen);
    }

    for (let i = 0; i < targetCount; i++) {
      let placed = false;
      for (let attempt = 0; attempt < 8 && !placed; attempt++) {
        const baseS =
          profile.tier === 'notorious'
            ? clusterCenters[i % clusterCenters.length] + (rng() - 0.5) * 20
            : intersectionMargin + rng() * usableLen;
        const s = Math.max(intersectionMargin, Math.min(len - intersectionMargin, baseS));

        // Offset off the exact centerline so players can swerve/slalom around potholes!
        // Keep clear of double-yellow center [-1.2..+1.2] and outer curb/bike lane [±6.1]
        const laneSign = rng() < 0.5 ? -1 : 1;
        const maxLat = road.laneStyle === 'bike_ave' ? 4.4 : 5.45;
        const latOffset = laneSign * (1.45 + rng() * (maxLat - 1.45));

        const x = na.x + ux * s + px * latOffset;
        const z = na.z + uz * s + pz * latOffset;
        const r = profile.minR + rng() * (profile.maxR - profile.minR);

        if (hasOverlap(x, z, r)) continue;

        const isColdPatch = rng() < profile.patchChance * 0.55;
        if (isColdPatch) {
          const patch = {
            x,
            z,
            r: r * (1.05 + rng() * 0.35),
            rotY: rng() * Math.PI * 2,
            scaleX: 0.85 + rng() * 0.45,
            scaleZ: 0.85 + rng() * 0.45,
          };
          patches.push(patch);
          allDecals.push({ x, z, r: patch.r * 1.15 });
          placed = true;
        } else {
          const depth = profile.minDepth + rng() * (profile.maxDepth - profile.minDepth);
          const pothole = {
            id: nextId++,
            x,
            z,
            r,
            depth,
            roadName: road.name,
            rotY: rng() * Math.PI * 2,
            scaleX: 0.88 + rng() * 0.36,
            scaleZ: 0.88 + rng() * 0.36,
            _qStamp: 0,
          };
          potholes.push(pothole);
          allDecals.push({ x, z, r: r * 1.15 });
          insertPothole(pothole);
          placed = true;
        }
      }
    }
  }

  // Build 3 ultra-lightweight InstancedMeshes (2 draw calls normally, 3 in rain; zero z-fighting!)
  const discGeo = new THREE.PlaneGeometry(2, 2);
  discGeo.rotateX(-Math.PI / 2);

  const potholeMat = new THREE.MeshStandardMaterial({
    map: getPotholeTexture(),
    transparent: true,
    roughness: 0.94,
    metalness: 0.04,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const patchMat = new THREE.MeshStandardMaterial({
    map: getColdPatchTexture(),
    transparent: true,
    roughness: 0.86,
    metalness: 0.06,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const puddleMat = new THREE.MeshStandardMaterial({
    map: getRainPuddleTexture(),
    color: 0xaec8e8,
    transparent: true,
    opacity: 0.78,
    roughness: 0.05,
    metalness: 0.88,
    envMapIntensity: 2.1,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  const dummy = new THREE.Object3D();

  // 1. Pothole Decals InstancedMesh
  let potholeInstMesh = null;
  if (potholes.length > 0) {
    potholeInstMesh = new THREE.InstancedMesh(discGeo, potholeMat, potholes.length);
    potholeInstMesh.receiveShadow = true;
    potholeInstMesh.castShadow = false;
    potholeInstMesh.frustumCulled = false;
    for (let i = 0; i < potholes.length; i++) {
      const p = potholes[i];
      dummy.position.set(p.x, 0.124, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      // Visual radius slightly larger than core hit radius to include cracked rim
      const visR = p.r * 1.18;
      dummy.scale.set(visR * p.scaleX, 1, visR * p.scaleZ);
      if (typeof dummy.updateMatrix === 'function') dummy.updateMatrix();
      potholeInstMesh.setMatrixAt(i, dummy.matrix);
    }
    if (potholeInstMesh.instanceMatrix) potholeInstMesh.instanceMatrix.needsUpdate = true;
    worldGroup.add(potholeInstMesh);
  }

  // 2. Cracked Asphalt / Cold-Patch Decals InstancedMesh
  let patchInstMesh = null;
  if (patches.length > 0) {
    patchInstMesh = new THREE.InstancedMesh(discGeo, patchMat, patches.length);
    patchInstMesh.receiveShadow = true;
    patchInstMesh.castShadow = false;
    patchInstMesh.frustumCulled = false;
    for (let i = 0; i < patches.length; i++) {
      const pt = patches[i];
      dummy.position.set(pt.x, 0.120, pt.z);
      dummy.rotation.set(0, pt.rotY, 0);
      dummy.scale.set(pt.r * pt.scaleX, 1, pt.r * pt.scaleZ);
      if (typeof dummy.updateMatrix === 'function') dummy.updateMatrix();
      patchInstMesh.setMatrixAt(i, dummy.matrix);
    }
    if (patchInstMesh.instanceMatrix) patchInstMesh.instanceMatrix.needsUpdate = true;
    worldGroup.add(patchInstMesh);
  }

  // 3. Rain-Mode Reflective Puddle Glint InstancedMesh (deep potholes only!)
  const deepPotholes = potholes.filter((p) => p.depth >= 0.62);
  let puddleInstMesh = null;
  if (deepPotholes.length > 0) {
    puddleInstMesh = new THREE.InstancedMesh(discGeo, puddleMat, deepPotholes.length);
    puddleInstMesh.receiveShadow = false;
    puddleInstMesh.castShadow = false;
    puddleInstMesh.frustumCulled = false;
    puddleInstMesh.visible = false; // Enabled in rain mode!
    for (let i = 0; i < deepPotholes.length; i++) {
      const p = deepPotholes[i];
      dummy.position.set(p.x, 0.128, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      const puddleR = p.r * 0.72;
      dummy.scale.set(puddleR * p.scaleX, 1, puddleR * p.scaleZ);
      if (typeof dummy.updateMatrix === 'function') dummy.updateMatrix();
      puddleInstMesh.setMatrixAt(i, dummy.matrix);
    }
    if (puddleInstMesh.instanceMatrix) puddleInstMesh.instanceMatrix.needsUpdate = true;
    worldGroup.add(puddleInstMesh);
  }

  let queryStamp = 0;
  function forEachNearbyPothole(x, z, searchRadius, cb) {
    queryStamp++;
    const minCx = Math.floor((x - searchRadius) / POTHOLE_GRID_CELL);
    const maxCx = Math.floor((x + searchRadius) / POTHOLE_GRID_CELL);
    const minCz = Math.floor((z - searchRadius) / POTHOLE_GRID_CELL);
    const maxCz = Math.floor((z + searchRadius) / POTHOLE_GRID_CELL);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = potholeGrid.get(cellKey(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (item._qStamp === queryStamp) continue;
          item._qStamp = queryStamp;
          cb(item);
        }
      }
    }
  }

  function setRainMode(isRain) {
    const wet = Boolean(isRain);
    if (puddleInstMesh) {
      puddleInstMesh.visible = wet;
    }
    potholeMat.roughness = wet ? 0.32 : 0.94;
    potholeMat.metalness = wet ? 0.32 : 0.04;
    patchMat.roughness = wet ? 0.24 : 0.86;
    patchMat.metalness = wet ? 0.38 : 0.06;
  }

  return {
    potholes,
    patches,
    potholeCount: potholes.length,
    patchCount: patches.length,
    puddleCount: deepPotholes.length,
    forEachNearbyPothole,
    setRainMode,
  };
}
