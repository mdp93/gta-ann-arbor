import * as THREE from 'three';

// Hand-verified architectural elevation crop rectangles [u0, v0, u1, v1] (0..1 from top-left)
// inspected directly from each downloaded Wikimedia Commons Ann Arbor photograph so sky, trees, and cars are trimmed cleanly!
export const PHOTO_FACADE_SPECS = {
  burton_tower: {
    url: './assets/buildings/burton_tower.jpg',
    crop: [0.415, 0.06, 0.68, 0.95],
    w: 512, h: 1024,
    frameHex: '#cfc6b4',
  },
  angell_hall: {
    url: './assets/buildings/angell_hall.jpg',
    crop: [0.225, 0.23, 0.775, 0.675],
    w: 1024, h: 512,
    frameHex: '#d5cdbc',
  },
  michigan_union: {
    url: './assets/buildings/michigan_union.jpg',
    crop: [0.185, 0.445, 0.705, 0.825],
    w: 1024, h: 512,
    frameHex: '#7c3026',
  },
  michigan_union_tower: {
    url: './assets/buildings/michigan_union.jpg',
    crop: [0.59, 0.25, 0.77, 0.56],
    w: 512, h: 512,
    frameHex: '#7c3026',
  },
  michigan_theater: {
    url: './assets/buildings/michigan_theater.jpg',
    crop: [0.12, 0.08, 0.94, 0.84],
    w: 1024, h: 512,
    frameHex: '#b99c7b',
  },
  nickels_arcade: {
    url: './assets/buildings/nickels_arcade.jpg',
    crop: [0.03, 0.02, 0.97, 0.95],
    w: 512, h: 512,
    frameHex: '#8c6d46',
  },
  law_quad: {
    url: './assets/buildings/law_quad.jpg',
    crop: [0.10, 0.27, 0.82, 0.81],
    w: 1024, h: 512,
    frameHex: '#c8bfb0',
  },
  hatcher_library: {
    url: './assets/buildings/hatcher_library.jpg',
    crop: [0.06, 0.02, 0.88, 0.84],
    w: 1024, h: 512,
    frameHex: '#7b2e24',
  },
  hill_auditorium: {
    url: './assets/buildings/hill_auditorium.jpg',
    crop: [0.25, 0.19, 0.83, 0.71],
    w: 1024, h: 512,
    frameHex: '#6c2b23',
  },
  zingermans: {
    url: './assets/buildings/zingermans.jpg',
    crop: [0.375, 0.255, 0.668, 0.745],
    w: 512, h: 512,
    frameHex: '#843624',
  },
  kerrytown: {
    url: './assets/buildings/kerrytown.jpg',
    crop: [0.34, 0.30, 0.91, 0.74],
    w: 1024, h: 512,
    frameHex: '#8d4932',
  },
  michigan_stadium: {
    url: './assets/buildings/michigan_stadium.jpg',
    crop: [0.08, 0.15, 0.35, 0.64],
    w: 512, h: 512,
    frameHex: '#6b2d24',
  },
  michigan_stadium_east: {
    url: './assets/buildings/crisler_center.jpg',
    crop: [0.75, 0.18, 0.99, 0.50],
    w: 1024, h: 512,
    frameHex: '#6b2d24',
  },
  crisler_center: {
    url: './assets/buildings/crisler_center.jpg',
    crop: [0.26, 0.46, 0.60, 0.76],
    w: 1024, h: 512,
    frameHex: '#1e3a5f',
  },
  lurie_tower: {
    url: './assets/buildings/lurie_tower.jpg',
    crop: [0.39, 0.20, 0.625, 0.82],
    w: 512, h: 1024,
    frameHex: '#b88f7d',
  },
  beyster_eecs: {
    url: './assets/buildings/beyster_eecs.jpg',
    crop: [0.54, 0.14, 0.81, 0.74],
    w: 512, h: 512,
    frameHex: '#9d5840',
  },
  beyster_west: {
    url: './assets/buildings/beyster_eecs.jpg',
    crop: [0.18, 0.19, 0.50, 0.78],
    w: 1024, h: 512,
    frameHex: '#9d5840',
  },
  duderstadt: {
    url: './assets/buildings/duderstadt.jpg',
    crop: [0.02, 0.02, 0.80, 0.74],
    w: 1024, h: 512,
    frameHex: '#9b5a44',
  },
  ross_business: {
    url: './assets/buildings/ross_business.jpg',
    crop: [0.02, 0.24, 0.81, 0.71],
    w: 1024, h: 512,
    frameHex: '#a84c2c',
  },
  yost_arena: {
    url: './assets/buildings/yost_arena.jpg',
    crop: [0.04, 0.21, 0.86, 0.76],
    w: 1024, h: 512,
    frameHex: '#723329',
  },
  main_street: {
    url: './assets/buildings/main_street.jpg',
    crop: [0.44, 0.33, 0.99, 0.64],
    w: 1024, h: 512,
    frameHex: '#5b3a2e',
  },
  um_hospital: {
    url: './assets/buildings/um_hospital.jpg',
    crop: [0.41, 0.23, 0.66, 0.44],
    w: 512, h: 512,
    frameHex: '#cbd5e1',
  },
  tower_plaza: {
    url: './assets/buildings/tower_plaza.jpg',
    crop: [0.135, 0.185, 0.895, 0.93],
    w: 512, h: 1024,
    frameHex: '#334155',
  },
};

const materialCache = new Map();

// Creates a PBR MeshStandardMaterial initially backed by procedural fallbackMat,
// and asynchronously composites the cropped real Wikimedia Commons architectural photograph + bump map!
export function getPhotoFacadeMaterial(photoKey, fallbackMat) {
  if (!photoKey || !PHOTO_FACADE_SPECS[photoKey]) return fallbackMat;
  if (materialCache.has(photoKey)) return materialCache.get(photoKey);

  const spec = PHOTO_FACADE_SPECS[photoKey];
  const mat = fallbackMat.clone();
  materialCache.set(photoKey, mat);

  // Guard for headless JSC tests where Image doesn't exist
  if (typeof Image === 'undefined') return mat;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const W = spec.w || 512;
    const H = spec.h || 512;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Architectural masonry border frame so edges blend cleanly into 3D stone/brick corners
    ctx.fillStyle = spec.frameHex || '#64748b';
    ctx.fillRect(0, 0, W, H);

    const [u0, v0, u1, v1] = spec.crop;
    const sx = Math.floor(u0 * img.width);
    const sy = Math.floor(v0 * img.height);
    const sw = Math.max(16, Math.floor((u1 - u0) * img.width));
    const sh = Math.max(16, Math.floor((v1 - v0) * img.height));

    const pad = Math.round(W * 0.016);
    ctx.drawImage(img, sx, sy, sw, sh, pad, pad, W - pad * 2, H - pad * 2);

    // Subtle stone cornice & corner quoin shading
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = pad;
    ctx.strokeRect(pad / 2, pad / 2, W - pad, H - pad);

    const colorTex = new THREE.CanvasTexture(canvas);
    colorTex.colorSpace = THREE.SRGBColorSpace;

    // Derive grayscale architectural relief bump map from the real photo
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 256;
    bumpCanvas.height = 256;
    const bCtx = bumpCanvas.getContext('2d');
    bCtx.filter = 'grayscale(100%) contrast(145%)';
    bCtx.drawImage(canvas, 0, 0, 256, 256);
    const bumpTex = new THREE.CanvasTexture(bumpCanvas);

    mat.map = colorTex;
    mat.bumpMap = bumpTex;
    mat.bumpScale = 0.85;
    mat.roughnessMap = null;
    mat.metalnessMap = null;
    mat.roughness = 0.58;
    mat.metalness = 0.14;
    mat.needsUpdate = true;
  };
  img.onerror = (err) => {
    console.warn(`[photoTextures] Failed to load ${spec.url} (${photoKey}); keeping procedural fallback.`, err);
  };
  img.src = spec.url;

  return mat;
}
