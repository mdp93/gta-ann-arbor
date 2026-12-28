import * as THREE from 'three';

// Global anisotropic filtering level — capped reasonably (<= 4) to avoid 16x texture-tap bandwidth stalls
let globalAnisotropy = 4;
const trackedTextures = new Set();

export function getPbrAnisotropy() {
  return globalAnisotropy;
}

export function configurePbrAnisotropy(renderer, maxCap = 4) {
  const safeCap = Math.max(1, Math.min(8, Math.floor(maxCap || 4)));
  let maxAniso = safeCap;
  try {
    if (renderer && renderer.capabilities && typeof renderer.capabilities.getMaxAnisotropy === 'function') {
      const cap = renderer.capabilities.getMaxAnisotropy();
      if (Number.isFinite(cap) && cap >= 1) {
        maxAniso = Math.min(cap, safeCap);
      }
    }
  } catch {
    // fallback to capped anisotropy
  }
  globalAnisotropy = maxAniso;
  for (const tex of trackedTextures) {
    if (tex) {
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
    }
  }
  return maxAniso;
}

export function applyPbrTextureSettings(tex, {
  repeatX = 1,
  repeatY = 1,
  srgb = false,
  wrap = true,
} = {}) {
  if (!tex) return tex;
  if (wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  if (tex.repeat && typeof tex.repeat.set === 'function') {
    tex.repeat.set(Math.max(0.25, repeatX), Math.max(0.25, repeatY));
  }
  if (srgb && THREE.SRGBColorSpace !== undefined) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.generateMipmaps = true;
  if (THREE.LinearMipmapLinearFilter !== undefined) {
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  if (THREE.LinearFilter !== undefined) {
    tex.magFilter = THREE.LinearFilter;
  }
  tex.anisotropy = globalAnisotropy;
  trackedTextures.add(tex);
  return tex;
}

// Fast deterministic integer hash in [0, 1]
function hash2i(x, y, seed = 0) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// Seamless periodic value noise on [0, period)
function periodicNoise(x, y, period, seed) {
  const gx = Math.floor(x);
  const gy = Math.floor(y);
  const fx = x - gx;
  const fy = y - gy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const x0 = ((gx % period) + period) % period;
  const y0 = ((gy % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;

  const v00 = hash2i(x0, y0, seed);
  const v10 = hash2i(x1, y0, seed);
  const v01 = hash2i(x0, y1, seed);
  const v11 = hash2i(x1, y1, seed);

  const nx0 = v00 + (v10 - v00) * ux;
  const nx1 = v01 + (v11 - v01) * ux;
  return nx0 + (nx1 - nx0) * uy;
}

function periodicFbm(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let period = basePeriod;
  for (let o = 0; o < octaves; o++) {
    sum += amp * periodicNoise(u * period, v * period, period, seed + o * 31);
    norm += amp;
    amp *= 0.5;
    period *= 2;
  }
  return sum / norm;
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Convert a seamless float heightfield [0..1] into a tangent-space normal map canvas (Sobel operator)
export function buildNormalCanvasFromHeight(heightField, W, H, strength = 2.4) {
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof ctx.createImageData !== 'function') {
    if (ctx) {
      ctx.fillStyle = '#8080ff';
      ctx.fillRect(0, 0, W, H);
    }
    return canvas;
  }

  const img = ctx.createImageData(W, H);
  const out = img.data;

  for (let y = 0; y < H; y++) {
    const ym = (y - 1 + H) % H;
    const yp = (y + 1) % H;
    const rowM = ym * W;
    const row0 = y * W;
    const rowP = yp * W;

    for (let x = 0; x < W; x++) {
      const xm = (x - 1 + W) % W;
      const xp = (x + 1) % W;

      const tl = heightField[rowM + xm];
      const t  = heightField[rowM + x];
      const tr = heightField[rowM + xp];
      const l  = heightField[row0 + xm];
      const r  = heightField[row0 + xp];
      const bl = heightField[rowP + xm];
      const b  = heightField[rowP + x];
      const br = heightField[rowP + xp];

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (row0 + x) * 4;
      out[idx]     = clampByte((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

// Convert a grayscale height/bump canvas into a tangent-space normal map canvas
export function buildNormalCanvasFromBumpCanvas(bumpCanvas, strength = 2.6) {
  const W = bumpCanvas.width;
  const H = bumpCanvas.height;
  const bCtx = bumpCanvas.getContext('2d');
  if (!bCtx || typeof bCtx.getImageData !== 'function') {
    const fallback = makeCanvas(W, H);
    const fCtx = fallback.getContext('2d');
    if (fCtx) {
      fCtx.fillStyle = '#8080ff';
      fCtx.fillRect(0, 0, W, H);
    }
    return fallback;
  }
  const src = bCtx.getImageData(0, 0, W, H).data;
  const heights = new Float32Array(W * H);
  for (let i = 0, p = 0; i < heights.length; i++, p += 4) {
    heights[i] = src[p] / 255;
  }
  return buildNormalCanvasFromHeight(heights, W, H, strength);
}

// ============================================================================
// Seamless 512x512 Procedural PBR Surface Generators
// ============================================================================
const baseSurfaceCache = new Map();

function generateAsphaltCanvases(S = 512) {
  const albedo = makeCanvas(S, S);
  const rough = makeCanvas(S, S);
  const aCtx = albedo.getContext('2d');
  const rCtx = rough.getContext('2d');

  if (!aCtx || typeof aCtx.createImageData !== 'function') {
    if (aCtx) { aCtx.fillStyle = '#262a33'; aCtx.fillRect(0, 0, S, S); }
    if (rCtx) { rCtx.fillStyle = '#d4d4d4'; rCtx.fillRect(0, 0, S, S); }
    return { albedo, rough, normal: buildNormalCanvasFromHeight(new Float32Array(1), 1, 1, 1) };
  }

  const aImg = aCtx.createImageData(S, S);
  const rImg = rCtx.createImageData(S, S);
  const aOut = aImg.data;
  const rOut = rImg.data;
  const heights = new Float32Array(S * S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const idx = y * S + x;

      // Multi-scale mineral aggregate + subtle asphalt patching
      const macro = periodicFbm(u, v, 4, 3, 11);
      const med = periodicFbm(u, v, 16, 2, 47);
      const grain = hash2i(x, y, 103);
      const pebble = hash2i(x >> 1, y >> 1, 211);

      // Subtle longitudinal tire-wear polish tracks (two subtle bands across tile)
      const wearWave = 0.5 + 0.5 * Math.cos(u * Math.PI * 4);
      const wearPolish = Math.pow(wearWave, 3) * 0.14;

      // Crushed stone aggregate sparkle (light quartz & dark basalt flecks)
      const isLightFleck = grain > 0.89 ? 1.0 : 0.0;
      const isDarkPit = grain < 0.12 ? 1.0 : 0.0;

      // Fine organic micro-crack veins via ridge noise
      const ridge = Math.abs(periodicFbm(u, v, 6, 3, 307) - 0.5);
      const crack = ridge < 0.011 ? (1.0 - ridge / 0.011) : 0.0;

      // Heightfield for normal map
      let h = 0.48 + (med - 0.5) * 0.24 + (pebble - 0.5) * 0.26 + (grain - 0.5) * 0.22;
      h += isLightFleck * 0.14 - isDarkPit * 0.18 - crack * 0.36;
      heights[idx] = Math.max(0, Math.min(1, h));

      // Albedo RGB (rich dark asphalt #232730..#353a45 with mineral speckle)
      let baseLum = 38 + macro * 13 + (med - 0.5) * 8 + (pebble - 0.5) * 9 + wearPolish * 8;
      baseLum += isLightFleck * 24 - isDarkPit * 14 - crack * 18;
      const p4 = idx * 4;
      aOut[p4]     = clampByte(baseLum * 0.96);
      aOut[p4 + 1] = clampByte(baseLum * 1.00);
      aOut[p4 + 2] = clampByte(baseLum * 1.12);
      aOut[p4 + 3] = 255;

      // Roughness map: rough aggregate peaks, slightly smoother tire-wear & tarred cracks
      let rVal = 224 + (grain - 0.5) * 26 - wearPolish * 46 - crack * 58 + isDarkPit * 18;
      const rByte = clampByte(rVal);
      rOut[p4] = rOut[p4 + 1] = rOut[p4 + 2] = rByte;
      rOut[p4 + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normal = buildNormalCanvasFromHeight(heights, S, S, 2.35);
  return { albedo, rough, normal };
}

function generateConcreteCanvases(S = 512) {
  const albedo = makeCanvas(S, S);
  const rough = makeCanvas(S, S);
  const aCtx = albedo.getContext('2d');
  const rCtx = rough.getContext('2d');

  if (!aCtx || typeof aCtx.createImageData !== 'function') {
    if (aCtx) { aCtx.fillStyle = '#c6c9cf'; aCtx.fillRect(0, 0, S, S); }
    if (rCtx) { rCtx.fillStyle = '#dcdcdc'; rCtx.fillRect(0, 0, S, S); }
    return { albedo, rough, normal: buildNormalCanvasFromHeight(new Float32Array(1), 1, 1, 1) };
  }

  const aImg = aCtx.createImageData(S, S);
  const rImg = rCtx.createImageData(S, S);
  const aOut = aImg.data;
  const rOut = rImg.data;
  const heights = new Float32Array(S * S);

  // 2x2 concrete expansion-joint slab grid per tile
  const slabSize = S / 2;

  for (let y = 0; y < S; y++) {
    const v = y / S;
    const gy = y % slabSize;
    const distY = Math.min(gy, slabSize - gy);
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const gx = x % slabSize;
      const distX = Math.min(gx, slabSize - gx);
      const idx = y * S + x;

      const macro = periodicFbm(u, v, 4, 3, 503);
      const fine = periodicFbm(u, v, 24, 2, 613);
      const grain = hash2i(x, y, 719);

      // Expansion joint groove + subtle beveled edge + weathering stain near seam
      const edgeDist = Math.min(distX, distY);
      const isJoint = edgeDist < 2.2 ? 1.0 : 0.0;
      const bevel = edgeDist >= 2.2 && edgeDist < 6.0 ? (1.0 - (edgeDist - 2.2) / 3.8) : 0.0;
      const seamWeather = edgeDist < 16 ? (1.0 - edgeDist / 16) * 0.08 : 0.0;

      // Subtle per-slab tonal difference
      const slabId = ((x >= slabSize ? 1 : 0) + (y >= slabSize ? 2 : 0));
      const slabShift = (hash2i(slabId, 7, 811) - 0.5) * 9;

      let h = 0.62 + (fine - 0.5) * 0.14 + (grain - 0.5) * 0.12;
      h -= isJoint * 0.45 + bevel * 0.14;
      heights[idx] = Math.max(0, Math.min(1, h));

      let lum = 198 + (macro - 0.5) * 20 + (fine - 0.5) * 10 + (grain - 0.5) * 14 + slabShift;
      lum -= isJoint * 62 + bevel * 14 + seamWeather * 24;

      const p4 = idx * 4;
      aOut[p4]     = clampByte(lum * 1.00);
      aOut[p4 + 1] = clampByte(lum * 1.00);
      aOut[p4 + 2] = clampByte(lum * 1.02);
      aOut[p4 + 3] = 255;

      // Troweled concrete smoother in middle, rougher in expansion joints & weathered edges
      let rVal = 208 + (macro - 0.5) * 24 + (grain - 0.5) * 18 + isJoint * 42 + seamWeather * 28;
      const rByte = clampByte(rVal);
      rOut[p4] = rOut[p4 + 1] = rOut[p4 + 2] = rByte;
      rOut[p4 + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normal = buildNormalCanvasFromHeight(heights, S, S, 2.2);
  return { albedo, rough, normal };
}

// Neutral-bright tinted grass PBR maps (designed to be multiplied by mat.color so
// a single cached texture set drives parks, fairways, Arb, AND cleanly turns to snow in winter!)
function generateGrassCanvases(S = 512, mowed = false) {
  const albedo = makeCanvas(S, S);
  const rough = makeCanvas(S, S);
  const aCtx = albedo.getContext('2d');
  const rCtx = rough.getContext('2d');

  if (!aCtx || typeof aCtx.createImageData !== 'function') {
    if (aCtx) { aCtx.fillStyle = '#dce8d6'; aCtx.fillRect(0, 0, S, S); }
    if (rCtx) { rCtx.fillStyle = '#f4f4f4'; rCtx.fillRect(0, 0, S, S); }
    return { albedo, rough, normal: buildNormalCanvasFromHeight(new Float32Array(1), 1, 1, 1) };
  }

  const aImg = aCtx.createImageData(S, S);
  const rImg = rCtx.createImageData(S, S);
  const aOut = aImg.data;
  const rOut = rImg.data;
  const heights = new Float32Array(S * S);

  for (let y = 0; y < S; y++) {
    const v = y / S;
    for (let x = 0; x < S; x++) {
      const u = x / S;
      const idx = y * S + x;

      // Organic clover/turf mottling + directional blade micro-grain
      const macro = periodicFbm(u, v, 4, 3, mowed ? 911 : 1013);
      const patch = periodicFbm(u, v, 12, 2, mowed ? 947 : 1049);
      const bladeX = periodicNoise(u * 64, v * 16, 64, 1117);
      const bladeY = periodicNoise(u * 16, v * 64, 64, 1213);
      const blade = (bladeX + bladeY) * 0.5;
      const micro = hash2i(x, y, 1307);

      // Subtle mowed stripe modulation for parks, Diag, Burns Park & UM Golf fairways
      const stripe = mowed ? Math.sin(u * Math.PI * 4) * 0.065 : 0;

      let h = 0.5 + (patch - 0.5) * 0.24 + (blade - 0.5) * 0.36 + (micro - 0.5) * 0.28;
      heights[idx] = Math.max(0, Math.min(1, h));

      // Bright near-neutral albedo with warm/cool organic turf variation (multiplied by mat.color)
      const lum = 222 + (macro - 0.5) * 32 + (patch - 0.5) * 20 + (blade - 0.5) * 22 + (micro - 0.5) * 16 + stripe * 255;
      // Subtle yellow-warmth in sunlit blades vs cooler green in shadowed turf pockets
      const warmShift = (macro - 0.5) * 12;

      const p4 = idx * 4;
      aOut[p4]     = clampByte(lum + warmShift);
      aOut[p4 + 1] = clampByte(lum + 6);
      aOut[p4 + 2] = clampByte(lum - 8 - warmShift * 0.5);
      aOut[p4 + 3] = 255;

      // High matte roughness (232..254 => 0.91..0.996) so grass NEVER looks shiny like plastic
      const rByte = clampByte(244 + (micro - 0.5) * 18 - (macro - 0.5) * 10);
      rOut[p4] = rOut[p4 + 1] = rOut[p4 + 2] = rByte;
      rOut[p4 + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  const normal = buildNormalCanvasFromHeight(heights, S, S, mowed ? 1.85 : 2.25);
  return { albedo, rough, normal };
}

function getBaseSurfaceCanvases(kind, variant = 'default') {
  const key = `${kind}_${variant}`;
  if (baseSurfaceCache.has(key)) return baseSurfaceCache.get(key);

  let canvases;
  if (kind === 'asphalt') {
    canvases = generateAsphaltCanvases(512);
  } else if (kind === 'concrete') {
    canvases = generateConcreteCanvases(512);
  } else if (kind === 'grass') {
    canvases = generateGrassCanvases(512, variant === 'mowed');
  } else {
    canvases = generateConcreteCanvases(512);
  }
  baseSurfaceCache.set(key, canvases);
  return canvases;
}

// Return raw base canvases (e.g., so streetscape.js can composite asphalt grain under lane paint)
export function getSurfaceBaseCanvases(kind, variant = 'default') {
  return getBaseSurfaceCanvases(kind, variant);
}

// Helper to tile a base canvas onto a target canvas (headless-safe when drawImage is absent)
export function tileCanvasOnto(ctx, srcCanvas, targetW, targetH, tilesX = 1, tilesY = 1) {
  if (!ctx || typeof ctx.drawImage !== 'function' || !srcCanvas) return false;
  const cellW = targetW / Math.max(1, tilesX);
  const cellH = targetH / Math.max(1, tilesY);
  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      ctx.drawImage(srcCanvas, tx * cellW, ty * cellH, cellW, cellH);
    }
  }
  return true;
}

// Cached tiled normalMap + roughnessMap matching a non-repeating decal canvas (roads, parking lots, runway)
const overlayPbrCache = new Map();
export function getOverlayPbrDetailMaps(kind, {
  width = 512,
  height = 512,
  tilesX = 1,
  tilesY = 1,
  variant = 'default',
} = {}) {
  const key = `${kind}_${variant}_${width}_${height}_${tilesX}_${tilesY}`;
  if (overlayPbrCache.has(key)) return overlayPbrCache.get(key);

  const { normal, rough } = getBaseSurfaceCanvases(kind, variant);
  const nCanvas = makeCanvas(width, height);
  const rCanvas = makeCanvas(width, height);
  const nCtx = nCanvas.getContext('2d');
  const rCtx = rCanvas.getContext('2d');

  if (!tileCanvasOnto(nCtx, normal, width, height, tilesX, tilesY) && nCtx) {
    nCtx.fillStyle = '#8080ff';
    nCtx.fillRect(0, 0, width, height);
  }
  if (!tileCanvasOnto(rCtx, rough, width, height, tilesX, tilesY) && rCtx) {
    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, width, height);
  }

  const normalMap = applyPbrTextureSettings(new THREE.CanvasTexture(nCanvas), { repeatX: 1, repeatY: 1, srgb: false, wrap: false });
  const roughnessMap = applyPbrTextureSettings(new THREE.CanvasTexture(rCanvas), { repeatX: 1, repeatY: 1, srgb: false, wrap: false });
  const res = { normalMap, roughnessMap };
  overlayPbrCache.set(key, res);
  return res;
}

// Create a cloned set of Three.js CanvasTextures sharing the cached procedural canvases
// with custom world-space repeat scaling and max anisotropic filtering.
const textureSetCache = new Map();

export function getTiledPbrTextureSet(kind, {
  variant = 'default',
  repeatX = 1,
  repeatY = 1,
  includeAlbedo = true,
} = {}) {
  // Quantize repeat to 0.5 increments to maximize cache sharing without visible stretching
  const qx = Math.max(0.5, Math.round(repeatX * 2) / 2);
  const qy = Math.max(0.5, Math.round(repeatY * 2) / 2);
  const key = `${kind}_${variant}_${qx}_${qy}_${includeAlbedo ? 1 : 0}`;
  if (textureSetCache.has(key)) return textureSetCache.get(key);

  const { albedo, rough, normal } = getBaseSurfaceCanvases(kind, variant);
  const normalMap = applyPbrTextureSettings(new THREE.CanvasTexture(normal), { repeatX: qx, repeatY: qy, srgb: false });
  const roughnessMap = applyPbrTextureSettings(new THREE.CanvasTexture(rough), { repeatX: qx, repeatY: qy, srgb: false });
  const map = includeAlbedo
    ? applyPbrTextureSettings(new THREE.CanvasTexture(albedo), { repeatX: qx, repeatY: qy, srgb: true })
    : null;

  const set = { map, normalMap, roughnessMap };
  textureSetCache.set(key, set);
  return set;
}

// Cached world-space tiled PBR MeshStandardMaterial factory
const tiledMatCache = new Map();

const DEFAULT_TILE_METERS = {
  asphalt: 10,
  concrete: 6,
  grass: 16,
};

export function createTiledPbrMaterial(kind, {
  width = 16,
  depth = 16,
  tileMeters = DEFAULT_TILE_METERS[kind] || 10,
  repeatX = null,
  repeatY = null,
  tintHex = null,
  variant = 'default',
  roughness = null,
  metalness = null,
  normalScale = null,
} = {}) {
  const rx = repeatX !== null ? repeatX : Math.max(0.5, width / tileMeters);
  const ry = repeatY !== null ? repeatY : Math.max(0.5, depth / tileMeters);
  const qx = Math.max(0.5, Math.round(rx * 2) / 2);
  const qy = Math.max(0.5, Math.round(ry * 2) / 2);

  const defTint = kind === 'grass' ? 0x335d36 : 0xffffff;
  const finalTint = tintHex !== null ? tintHex : defTint;
  const defRough = kind === 'asphalt' ? 0.82 : kind === 'grass' ? 0.96 : 0.88;
  const defMetal = kind === 'asphalt' ? 0.08 : kind === 'grass' ? 0.0 : 0.04;
  const defNorm = kind === 'asphalt' ? 0.65 : kind === 'grass' ? 0.55 : 0.62;

  const rVal = roughness !== null ? roughness : defRough;
  const mVal = metalness !== null ? metalness : defMetal;
  const nVal = normalScale !== null ? normalScale : defNorm;

  const key = `${kind}_${variant}_${finalTint}_${qx}_${qy}_${rVal}_${mVal}_${nVal}`;
  if (tiledMatCache.has(key)) return tiledMatCache.get(key);

  const { map, normalMap, roughnessMap } = getTiledPbrTextureSet(kind, {
    variant,
    repeatX: qx,
    repeatY: qy,
    includeAlbedo: true,
  });

  const mat = new THREE.MeshStandardMaterial({
    color: finalTint,
    map,
    normalMap,
    normalScale: new THREE.Vector2(nVal, nVal),
    roughnessMap,
    roughness: rVal,
    metalness: mVal,
  });

  mat.userData = mat.userData || {};
  mat.userData.pbrSurface = kind;
  mat.userData.origHex = finalTint;

  tiledMatCache.set(key, mat);
  return mat;
}
