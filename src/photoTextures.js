import * as THREE from 'three';

/**
 * Hand-verified architectural elevation crop rectangles [u0, v0, u1, v1] (0..1 from top-left)
 * inspected directly from each Wikimedia Commons Ann Arbor photograph in ./assets/buildings/
 * so sky, trees, and street clutter are trimmed cleanly for hybrid 3D + photo-facade PBR panels.
 *
 * surfaceProfile controls procedural per-pixel roughness, bump, and night-emissive synthesis:
 * - 'brick_glass'       : Matte tactile brick/mortar (0.88) + reflective smooth glass panes (0.12)
 * - 'stone_glass'       : Honed carved limestone (0.64) + recessed reflective glass panes (0.12)
 * - 'terracotta_ornate' : Sculpted cream terra-cotta, polychrome glazed tile (0.24) & window glass (0.14)
 * - 'curtain_glass'     : Sleek dark stadium press-box / high-rise reflective curtain glass (0.09)
 * - 'metal_sign'        : Painted structural steel / stadium scoreboard cladding (0.42)
 * - 'signage_emissive'  : Illuminated theater vestibule, poster cases, or night-lit windows
 */
export const PHOTO_FACADE_SPECS = {
  // --- Core Campus & City Landmarks ---
  burton_tower: {
    url: './assets/buildings/burton_tower.jpg',
    crop: [0.415, 0.06, 0.68, 0.95],
    w: 512, h: 1024,
    frameHex: '#cfc6b4',
    surfaceProfile: 'stone_glass',
  },
  angell_hall: {
    url: './assets/buildings/angell_hall.jpg',
    crop: [0.225, 0.23, 0.775, 0.675],
    w: 1024, h: 512,
    frameHex: '#d5cdbc',
    surfaceProfile: 'stone_glass',
  },
  nickels_arcade: {
    url: './assets/buildings/nickels_arcade.jpg',
    crop: [0.03, 0.02, 0.97, 0.95],
    w: 512, h: 512,
    frameHex: '#8c6d46',
    surfaceProfile: 'terracotta_ornate',
  },
  hill_auditorium: {
    url: './assets/buildings/hill_auditorium.jpg',
    crop: [0.25, 0.19, 0.83, 0.71],
    w: 1024, h: 512,
    frameHex: '#6c2b23',
    surfaceProfile: 'brick_glass',
  },
  zingermans: {
    url: './assets/buildings/zingermans.jpg',
    crop: [0.375, 0.255, 0.668, 0.745],
    w: 512, h: 512,
    frameHex: '#843624',
    surfaceProfile: 'brick_glass',
  },
  kerrytown: {
    url: './assets/buildings/kerrytown.jpg',
    crop: [0.34, 0.30, 0.91, 0.74],
    w: 1024, h: 512,
    frameHex: '#8d4932',
    surfaceProfile: 'brick_glass',
  },
  crisler_center: {
    url: './assets/buildings/crisler_center.jpg',
    crop: [0.26, 0.46, 0.60, 0.76],
    w: 1024, h: 512,
    frameHex: '#1e3a5f',
    surfaceProfile: 'stone_glass',
  },
  beyster_eecs: {
    url: './assets/buildings/beyster_eecs.jpg',
    crop: [0.54, 0.14, 0.81, 0.74],
    w: 512, h: 512,
    frameHex: '#9d5840',
    surfaceProfile: 'brick_glass',
  },
  beyster_west: {
    url: './assets/buildings/beyster_eecs.jpg',
    crop: [0.18, 0.19, 0.50, 0.78],
    w: 1024, h: 512,
    frameHex: '#9d5840',
    surfaceProfile: 'brick_glass',
  },
  duderstadt: {
    url: './assets/buildings/duderstadt.jpg',
    crop: [0.02, 0.02, 0.80, 0.74],
    w: 1024, h: 512,
    frameHex: '#9b5a44',
    surfaceProfile: 'brick_glass',
  },
  ross_business: {
    url: './assets/buildings/ross_business.jpg',
    crop: [0.02, 0.24, 0.81, 0.71],
    w: 1024, h: 512,
    frameHex: '#a84c2c',
    surfaceProfile: 'terracotta_ornate',
  },
  yost_arena: {
    url: './assets/buildings/yost_arena.jpg',
    crop: [0.04, 0.21, 0.86, 0.76],
    w: 1024, h: 512,
    frameHex: '#723329',
    surfaceProfile: 'brick_glass',
  },
  main_street: {
    url: './assets/buildings/main_street.jpg',
    crop: [0.44, 0.33, 0.99, 0.64],
    w: 1024, h: 512,
    frameHex: '#5b3a2e',
    surfaceProfile: 'brick_glass',
  },
  um_hospital: {
    url: './assets/buildings/um_hospital.jpg',
    crop: [0.41, 0.23, 0.66, 0.44],
    w: 512, h: 512,
    frameHex: '#cbd5e1',
    surfaceProfile: 'stone_glass',
  },
  tower_plaza: {
    url: './assets/buildings/tower_plaza.jpg',
    crop: [0.135, 0.185, 0.895, 0.93],
    w: 512, h: 1024,
    frameHex: '#334155',
    surfaceProfile: 'curtain_glass',
  },

  // --- 1. MICHIGAN STADIUM (THE BIG HOUSE) HIGH-RES PBR FACADES ---
  michigan_stadium: {
    url: './assets/buildings/michigan_stadium_facade.jpg',
    crop: [0.580, 0.138, 0.708, 0.735],
    w: 512, h: 1024,
    frameHex: '#752d22',
    surfaceProfile: 'brick_glass',
  },
  michigan_stadium_east: {
    url: './assets/buildings/crisler_center.jpg',
    crop: [0.75, 0.18, 0.99, 0.50],
    w: 1024, h: 512,
    frameHex: '#6b2d24',
    surfaceProfile: 'brick_glass',
  },
  michigan_stadium_tower_arch: {
    url: './assets/buildings/michigan_stadium_facade.jpg',
    crop: [0.580, 0.138, 0.708, 0.735],
    w: 384, h: 1024,
    frameHex: '#752d22',
    surfaceProfile: 'brick_glass',
    padRatio: 0.012,
  },
  michigan_stadium_blind_arches: {
    url: './assets/buildings/michigan_stadium_colonnade.jpg',
    crop: [0.020, 0.322, 0.255, 0.585],
    w: 512, h: 512,
    frameHex: '#782e23',
    surfaceProfile: 'brick_glass',
    padRatio: 0.014,
  },
  michigan_stadium_press_glass: {
    url: './assets/buildings/michigan_stadium.jpg',
    crop: [0.238, 0.245, 0.340, 0.465],
    w: 512, h: 512,
    frameHex: '#0d2240',
    surfaceProfile: 'curtain_glass',
    padRatio: 0.01,
  },
  michigan_stadium_scoreboard_m: {
    url: './assets/buildings/michigan_stadium_scoreboard.jpg',
    crop: [0.040, 0.334, 0.952, 0.550],
    w: 1024, h: 384,
    frameHex: '#00274c',
    surfaceProfile: 'metal_sign',
    padRatio: 0.0,
  },

  // --- 2. MICHIGAN UNION COLLEGIATE GOTHIC HIGH-RES PBR FACADES ---
  michigan_union: {
    url: './assets/buildings/michigan_union.jpg',
    crop: [0.210, 0.445, 0.655, 0.815],
    w: 1024, h: 512,
    frameHex: '#7c3026',
    surfaceProfile: 'brick_glass',
    keystoneTop: -0.02,
    emissiveWindows: true,
  },
  michigan_union_tower: {
    url: './assets/buildings/michigan_union_front.jpg',
    crop: [0.408, 0.172, 0.572, 0.285],
    w: 512, h: 512,
    frameHex: '#7c3026',
    surfaceProfile: 'brick_glass',
    emissiveWindows: true,
  },
  michigan_union_tower_crown: {
    url: './assets/buildings/michigan_union_front.jpg',
    crop: [0.408, 0.172, 0.572, 0.285],
    w: 512, h: 512,
    frameHex: '#7c3026',
    surfaceProfile: 'brick_glass',
    padRatio: 0.012,
    emissiveWindows: true,
  },
  michigan_union_ballroom_bay: {
    url: './assets/buildings/michigan_union_ballroom.jpg',
    crop: [0.525, 0.145, 0.925, 0.955],
    w: 512, h: 1024,
    frameHex: '#7c3026',
    surfaceProfile: 'brick_glass',
    padRatio: 0.01,
    emissiveWindows: true,
  },
  michigan_union_ballroom_pair: {
    url: './assets/buildings/michigan_union_ballroom.jpg',
    crop: [0.080, 0.165, 0.930, 0.945],
    w: 1024, h: 1024,
    frameHex: '#7c3026',
    surfaceProfile: 'brick_glass',
    padRatio: 0.01,
    emissiveWindows: true,
  },
  michigan_union_portal_oriel: {
    url: './assets/buildings/michigan_union_front.jpg',
    crop: [0.432, 0.445, 0.550, 0.832],
    w: 512, h: 1024,
    frameHex: '#dfd8c8',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  michigan_union_north_wing: {
    url: './assets/buildings/michigan_union.jpg',
    crop: [0.210, 0.445, 0.655, 0.815],
    w: 1024, h: 512,
    frameHex: '#7c3026',
    surfaceProfile: 'brick_glass',
    keystoneTop: -0.024,
    padRatio: 0.012,
    emissiveWindows: true,
  },
  michigan_union_night_glow: {
    url: './assets/buildings/michigan_union_night.jpg',
    crop: [0.535, 0.415, 0.765, 0.820],
    w: 512, h: 512,
    frameHex: '#5c241c',
    surfaceProfile: 'signage_emissive',
    padRatio: 0.01,
    emissiveWindows: true,
  },

  // --- 3. MICHIGAN THEATER ROMANESQUE / TERRA-COTTA & LOBBY PBR FACADES ---
  michigan_theater: {
    url: './assets/buildings/michigan_theater_facade.jpg',
    crop: [0.442, 0.285, 0.616, 0.402],
    w: 1024, h: 512,
    frameHex: '#d8ceb8',
    surfaceProfile: 'terracotta_ornate',
    emissiveWindows: true,
  },
  michigan_theater_triple_arch: {
    url: './assets/buildings/michigan_theater_facade.jpg',
    crop: [0.442, 0.285, 0.616, 0.402],
    w: 1024, h: 512,
    frameHex: '#d8ceb8',
    surfaceProfile: 'terracotta_ornate',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  michigan_theater_east_frieze: {
    url: './assets/buildings/michigan_theater_facade.jpg',
    crop: [0.660, 0.324, 0.800, 0.476],
    w: 512, h: 512,
    frameHex: '#d8ceb8',
    surfaceProfile: 'terracotta_ornate',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  michigan_theater_west_frieze: {
    url: './assets/buildings/michigan_theater_facade.jpg',
    crop: [0.228, 0.298, 0.392, 0.472],
    w: 512, h: 512,
    frameHex: '#d8ceb8',
    surfaceProfile: 'terracotta_ornate',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  michigan_theater_lobby_doors: {
    url: './assets/buildings/michigan_theater_entrance.jpg',
    crop: [0.285, 0.678, 0.555, 0.855],
    w: 1024, h: 512,
    frameHex: '#3b2014',
    surfaceProfile: 'signage_emissive',
    padRatio: 0.0,
    emissiveWindows: true,
  },
  michigan_theater_poster_a: {
    url: './assets/buildings/michigan_theater_entrance.jpg',
    crop: [0.205, 0.708, 0.242, 0.824],
    w: 256, h: 512,
    frameHex: '#27201a',
    surfaceProfile: 'signage_emissive',
    padRatio: 0.0,
    emissiveWindows: true,
  },
  michigan_theater_poster_b: {
    url: './assets/buildings/michigan_theater_entrance.jpg',
    crop: [0.575, 0.722, 0.612, 0.840],
    w: 256, h: 512,
    frameHex: '#27201a',
    surfaceProfile: 'signage_emissive',
    padRatio: 0.0,
    emissiveWindows: true,
  },

  // --- 4. MICHIGAN LAW QUADRANGLE COLLEGIATE GOTHIC HIGH-RES PBR FACADES ---
  law_quad: {
    url: './assets/buildings/law_quad_wing.jpg',
    crop: [0.305, 0.420, 0.750, 0.815],
    w: 1024, h: 512,
    frameHex: '#6a5642',
    tintHex: '#bfa88c',
    surfaceProfile: 'stone_glass',
    emissiveWindows: true,
  },
  law_quad_snowy_archive: {
    url: './assets/buildings/law_quad.jpg',
    crop: [0.10, 0.27, 0.82, 0.81],
    w: 1024, h: 512,
    frameHex: '#7d6b57',
    tintHex: '#b59d80',
    surfaceProfile: 'stone_glass',
  },
  law_quad_cathedral_window: {
    url: './assets/buildings/law_quad_cathedral.jpg',
    crop: [0.708, 0.440, 0.822, 0.705],
    w: 512, h: 1024,
    frameHex: '#695642',
    tintHex: '#c4ae92',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  law_quad_belfry_tracery: {
    url: './assets/buildings/law_quad_cathedral.jpg',
    crop: [0.598, 0.168, 0.648, 0.292],
    w: 384, h: 512,
    frameHex: '#73614d',
    tintHex: '#b59e82',
    surfaceProfile: 'stone_glass',
    padRatio: 0.01,
  },
  law_quad_stacks_wing: {
    url: './assets/buildings/law_quad_cathedral.jpg',
    crop: [0.142, 0.356, 0.380, 0.735],
    w: 1024, h: 1024,
    frameHex: '#6b5743',
    tintHex: '#b8a184',
    surfaceProfile: 'stone_glass',
    padRatio: 0.01,
    emissiveWindows: true,
  },
  law_quad_wing_oriel: {
    url: './assets/buildings/law_quad_wing.jpg',
    crop: [0.522, 0.485, 0.658, 0.815],
    w: 512, h: 768,
    frameHex: '#87755f',
    tintHex: '#ad987d',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  law_quad_wing_bay: {
    url: './assets/buildings/law_quad_wing.jpg',
    crop: [0.320, 0.595, 0.498, 0.805],
    w: 512, h: 512,
    frameHex: '#695642',
    tintHex: '#bfa98d',
    surfaceProfile: 'stone_glass',
    padRatio: 0.01,
    emissiveWindows: true,
  },
  law_quad_casement_clean: {
    url: './assets/buildings/law_quad_wing.jpg',
    crop: [0.686, 0.588, 0.748, 0.800],
    w: 384, h: 768,
    frameHex: '#786651',
    tintHex: '#b69f83',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  law_quad_portal_tracery: {
    url: './assets/buildings/law_quad_portal.jpg',
    crop: [0.348, 0.180, 0.658, 0.865],
    w: 768, h: 1024,
    frameHex: '#7d6c57',
    tintHex: '#b39d82',
    surfaceProfile: 'stone_glass',
    padRatio: 0.006,
    emissiveWindows: true,
  },
  law_quad_gate_oriel: {
    url: './assets/buildings/law_quad_arch.jpg',
    crop: [0.290, 0.008, 0.720, 0.285],
    w: 1024, h: 512,
    frameHex: '#8a7862',
    tintHex: '#a89378',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  law_quad_turret_stone: {
    url: './assets/buildings/law_quad_wing.jpg',
    crop: [0.312, 0.455, 0.505, 0.585],
    w: 512, h: 512,
    frameHex: '#695642',
    tintHex: '#bfa88c',
    surfaceProfile: 'stone_glass',
    padRatio: 0.0,
  },

  // --- 5. HARLAN HATCHER GRADUATE LIBRARY NEOCLASSICAL & STACK TOWER PBR FACADES ---
  hatcher_library: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.068, 0.015, 0.932, 0.895],
    w: 1024, h: 768,
    frameHex: '#7b2e24',
    surfaceProfile: 'brick_glass',
    emissiveWindows: true,
  },
  hatcher_angled_archive: {
    url: './assets/buildings/hatcher_library.jpg',
    crop: [0.24, 0.05, 0.85, 0.83],
    w: 1024, h: 512,
    frameHex: '#7b2e24',
    surfaceProfile: 'brick_glass',
    emissiveWindows: true,
  },
  hatcher_reading_windows: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.088, 0.102, 0.912, 0.496],
    w: 1024, h: 512,
    frameHex: '#7b2e24',
    surfaceProfile: 'brick_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  hatcher_single_reading_bay: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.438, 0.108, 0.562, 0.492],
    w: 384, h: 1024,
    frameHex: '#232b34',
    surfaceProfile: 'curtain_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  hatcher_diamond_frieze: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.055, 0.014, 0.945, 0.086],
    w: 1024, h: 256,
    frameHex: '#84392b',
    surfaceProfile: 'terracotta_ornate',
    padRatio: 0.0,
  },
  hatcher_medallion_spandrel: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.088, 0.504, 0.912, 0.606],
    w: 1024, h: 256,
    frameHex: '#7b2e24',
    surfaceProfile: 'brick_glass',
    padRatio: 0.006,
  },
  hatcher_single_medallion: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.214, 0.504, 0.358, 0.606],
    w: 512, h: 384,
    frameHex: '#7b2e24',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
  },
  hatcher_library_tablet: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.440, 0.504, 0.560, 0.606],
    w: 512, h: 384,
    frameHex: '#dfd7c6',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
  },
  hatcher_entry_doors: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.265, 0.625, 0.735, 0.905],
    w: 1024, h: 512,
    frameHex: '#2c353d',
    surfaceProfile: 'brick_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  hatcher_single_door: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.440, 0.622, 0.560, 0.905],
    w: 384, h: 768,
    frameHex: '#2e383f',
    surfaceProfile: 'curtain_glass',
    padRatio: 0.006,
    emissiveWindows: true,
  },
  hatcher_ground_window: {
    url: './assets/buildings/hatcher_library_facade.jpg',
    crop: [0.084, 0.618, 0.194, 0.850],
    w: 384, h: 768,
    frameHex: '#2e383f',
    surfaceProfile: 'curtain_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },
  hatcher_south_stacks: {
    url: './assets/buildings/hatcher_library_south.jpg',
    crop: [0.408, 0.315, 0.678, 0.515],
    w: 1024, h: 768,
    frameHex: '#9d4f3b',
    surfaceProfile: 'brick_glass',
    padRatio: 0.008,
    emissiveWindows: true,
  },

  // --- 6. ANN & ROBERT H. LURIE BELL TOWER POSTMODERN CARILLON PBR FACADES ---
  lurie_tower: {
    url: './assets/buildings/lurie_tower_front.jpg',
    crop: [0.340, 0.135, 0.625, 0.795],
    w: 512, h: 1024,
    frameHex: '#c8967c',
    surfaceProfile: 'stone_glass',
  },
  lurie_angled_archive: {
    url: './assets/buildings/lurie_tower.jpg',
    crop: [0.39, 0.20, 0.625, 0.82],
    w: 512, h: 1024,
    frameHex: '#b88f7d',
    surfaceProfile: 'stone_glass',
  },
  lurie_shaft_brick: {
    url: './assets/buildings/lurie_tower_belfry.jpg',
    crop: [0.398, 0.455, 0.625, 0.625],
    w: 512, h: 768,
    frameHex: '#c99374',
    surfaceProfile: 'brick_glass',
    padRatio: 0.0,
  },
  lurie_pure_brick: {
    url: './assets/buildings/lurie_tower_belfry.jpg',
    crop: [0.518, 0.460, 0.622, 0.630],
    w: 512, h: 768,
    frameHex: '#c99374',
    surfaceProfile: 'brick_glass',
    padRatio: 0.0,
  },
  lurie_belfry_louvers: {
    url: './assets/buildings/lurie_tower_front.jpg',
    crop: [0.415, 0.186, 0.570, 0.350],
    w: 512, h: 768,
    frameHex: '#d8d5cc',
    surfaceProfile: 'stone_glass',
    padRatio: 0.008,
  },
  lurie_bronze_chevron: {
    url: './assets/buildings/lurie_tower_detail.jpg',
    crop: [0.040, 0.040, 0.960, 0.960],
    w: 512, h: 512,
    frameHex: '#594235',
    surfaceProfile: 'metal_sign',
    padRatio: 0.0,
  },
};

const materialCache = new Map();
const imagePromiseCache = new Map();

function loadCachedImage(url) {
  if (imagePromiseCache.has(url)) return imagePromiseCache.get(url);
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = url;
  });
  imagePromiseCache.set(url, promise);
  return promise;
}

/**
 * Draws a cropped (and optionally aspect-fitted & keystone-straightened) facade slice onto ctx.
 */
function drawRectifiedCrop(ctx, img, spec, W, H, targetAspect = null) {
  let [u0, v0, u1, v1] = spec.crop;

  // Aspect-ratio aware 'cover' crop so recessed panels never stretch or squish masonry/windows
  if (targetAspect && targetAspect > 0 && img.width > 0 && img.height > 0) {
    const rawW = (u1 - u0) * img.width;
    const rawH = (v1 - v0) * img.height;
    const srcAspect = rawW / Math.max(1, rawH);
    if (srcAspect > targetAspect * 1.18) {
      const keepFrac = (targetAspect * 1.08) / srcAspect;
      const midU = (u0 + u1) * 0.5;
      const halfSpan = (u1 - u0) * 0.5 * keepFrac;
      u0 = midU - halfSpan;
      u1 = midU + halfSpan;
    } else if (targetAspect > srcAspect * 1.18) {
      const keepFrac = (srcAspect * 1.08) / targetAspect;
      const midV = (v0 + v1) * 0.5;
      const halfSpan = (v1 - v0) * 0.5 * keepFrac;
      v0 = midV - halfSpan;
      v1 = midV + halfSpan;
    }
  }

  const sx = Math.max(0, Math.floor(u0 * img.width));
  const sy = Math.max(0, Math.floor(v0 * img.height));
  const sw = Math.max(16, Math.min(img.width - sx, Math.floor((u1 - u0) * img.width)));
  const sh = Math.max(16, Math.min(img.height - sy, Math.floor((v1 - v0) * img.height)));

  const padRatio = spec.padRatio !== undefined ? spec.padRatio : 0.014;
  const pad = Math.round(Math.min(W, H) * padRatio);
  const dstX = pad;
  const dstY = pad;
  const dstW = W - pad * 2;
  const dstH = H - pad * 2;

  const keystone = spec.keystoneTop || 0;
  if (Math.abs(keystone) > 0.001) {
    // 48-strip scanline perspective keystone correction so verticals stand plumb with 3D piers
    const strips = 48;
    for (let i = 0; i < strips; i++) {
      const t0 = i / strips;
      const t1 = (i + 1) / strips;
      const insetFrac = (1 - t0) * keystone;
      const rowSx = Math.max(0, Math.min(img.width - 8, sx + sw * insetFrac));
      const rowSw = Math.max(8, Math.min(img.width - rowSx, sw * (1 - insetFrac * 2)));
      const rowSy = sy + sh * t0;
      const rowSh = Math.max(1, sh * (t1 - t0) + 0.6);
      const rowDy = dstY + dstH * t0;
      const rowDh = Math.ceil(dstH * (t1 - t0)) + 1;
      ctx.drawImage(img, rowSx, rowSy, rowSw, rowSh, dstX, rowDy, dstW, rowDh);
    }
  } else {
    ctx.drawImage(img, sx, sy, sw, sh, dstX, dstY, dstW, dstH);
  }

  // Subtle recessed architectural reveal shadow around panel perimeter so 3D frames cast depth
  if (pad > 0) {
    ctx.strokeStyle = 'rgba(10, 8, 6, 0.28)';
    ctx.lineWidth = Math.max(2, pad);
    ctx.strokeRect(pad * 0.5, pad * 0.5, W - pad, H - pad);
  }
}

/**
 * Synthesizes per-pixel PBR bumpMap, roughnessMap, and optional emissiveMap so:
 * - Window glass panes reflect the Three.js PMREM sky/sun smoothly (low roughness, recessed bump)
 * - Polychrome glazed terra-cotta tiles gleam softly
 * - Brick and carved limestone stay tactile and matte with micro-relief mortar grain
 */
function synthesizePbrMaps(colorCanvas, spec) {
  const S = 256;
  const profile = spec.surfaceProfile || 'brick_glass';

  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = S;
  sampleCanvas.height = S;
  const sCtx = sampleCanvas.getContext('2d');
  sCtx.drawImage(colorCanvas, 0, 0, S, S);

  const bumpCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  bumpCanvas.width = roughCanvas.width = S;
  bumpCanvas.height = roughCanvas.height = S;
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');

  let emissiveCanvas = null;
  let eCtx = null;
  if (spec.emissiveWindows || profile === 'signage_emissive') {
    emissiveCanvas = document.createElement('canvas');
    emissiveCanvas.width = S;
    emissiveCanvas.height = S;
    eCtx = emissiveCanvas.getContext('2d');
  }

  if (typeof sCtx.getImageData === 'function') {
    const src = sCtx.getImageData(0, 0, S, S).data;
    const bImg = bCtx.createImageData(S, S);
    const rImg = rCtx.createImageData(S, S);
    const bData = bImg.data;
    const rData = rImg.data;
    const eImg = eCtx ? eCtx.createImageData(S, S) : null;
    const eData = eImg ? eImg.data : null;

    for (let y = 0; y < S; y++) {
      const mortarRow = (y % 8 === 0) ? 1 : 0;
      for (let x = 0; x < S; x++) {
        const idx = (y * S + x) * 4;
        const r = src[idx];
        const g = src[idx + 1];
        const b = src[idx + 2];
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

        // Detect sky-reflective or dark interior window glass vs masonry/stone/glazed tile
        const isCoolGlass = (b > r + 10 && lum < 185) || (lum < 68 && sat < 0.38);
        const isGlazedTile = profile === 'terracotta_ornate' && sat > 0.28 && (b > r || g > r);
        const isPaleStone = lum > 172 && sat < 0.24;
        const mortarJoint = (mortarRow || ((x + (y >> 3) * 8) % 16 === 0)) ? 1 : 0;

        let bumpVal = lum;
        let roughVal = 215; // ~0.84 default masonry roughness

        if (profile === 'curtain_glass') {
          roughVal = lum < 90 ? 24 : 46;
          bumpVal = lum < 55 ? 165 : 95;
        } else if (profile === 'metal_sign') {
          roughVal = sat > 0.45 ? 92 : 112; // painted maize M vs satin navy steel
          bumpVal = sat > 0.45 ? 190 : 128;
        } else if (isCoolGlass) {
          // Smooth reflective glass pane recessed behind muntins/stone
          roughVal = 30;
          bumpVal = 52;
        } else if (isGlazedTile) {
          // Glossy polychrome glazed architectural terra-cotta diamond tiles
          roughVal = 58;
          bumpVal = 175 + (lum - 128) * 0.35;
        } else if (isPaleStone) {
          // Carved limestone / cream terra-cotta trim
          roughVal = 158;
          bumpVal = Math.min(255, 165 + (lum - 160) * 0.8);
        } else {
          // Warm red/buff brick with subtle micro-mortar recess
          roughVal = mortarJoint ? 244 : 218;
          bumpVal = Math.max(0, Math.min(255, lum * 1.15 - (mortarJoint ? 26 : 0)));
        }

        const bv = Math.max(0, Math.min(255, Math.round(bumpVal)));
        const rv = Math.max(0, Math.min(255, Math.round(roughVal)));

        bData[idx] = bData[idx + 1] = bData[idx + 2] = bv;
        bData[idx + 3] = 255;

        rData[idx] = rData[idx + 1] = rData[idx + 2] = rv;
        rData[idx + 3] = 255;

        if (eData) {
          if (profile === 'signage_emissive') {
            // Warm vestibule glow, poster lightboxes, and lit night windows
            const boost = lum > 88 ? Math.min(1, (lum - 60) / 155) : 0.08;
            eData[idx] = Math.round(r * boost);
            eData[idx + 1] = Math.round(g * boost * 0.94);
            eData[idx + 2] = Math.round(b * boost * 0.86);
            eData[idx + 3] = 255;
          } else if (isCoolGlass) {
            // Subtle warm interior candle/chandelier glow behind leaded & casement windows at dusk
            eData[idx] = 115;
            eData[idx + 1] = 82;
            eData[idx + 2] = 38;
            eData[idx + 3] = 255;
          } else {
            eData[idx] = eData[idx + 1] = eData[idx + 2] = 0;
            eData[idx + 3] = 255;
          }
        }
      }
    }

    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    if (eCtx && eImg) eCtx.putImageData(eImg, 0, 0);
  } else {
    bCtx.drawImage(colorCanvas, 0, 0, S, S);
    rCtx.fillStyle = '#c8c8c8';
    rCtx.fillRect(0, 0, S, S);
    if (eCtx) eCtx.drawImage(colorCanvas, 0, 0, S, S);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  let emissiveMap = null;
  if (emissiveCanvas) {
    emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
  }
  return { bumpMap, roughnessMap, emissiveMap };
}

/**
 * Creates a PBR MeshStandardMaterial initially backed by procedural fallbackMat (so rendering never blocks or breaks),
 * and asynchronously composites the perspective-cropped real architectural photograph + glass/stone/brick PBR maps.
 */
export function getPhotoFacadeMaterial(photoKey, fallbackMat, options = {}) {
  if (!photoKey || !PHOTO_FACADE_SPECS[photoKey]) return fallbackMat;

  const targetAspect = options.targetAspect ? Math.round(options.targetAspect * 20) / 20 : 0;
  const emissiveBoost = options.emissiveIntensity !== undefined ? options.emissiveIntensity : null;
  const cacheKey = `${photoKey}__a${targetAspect}__e${emissiveBoost ?? 'd'}`;
  if (materialCache.has(cacheKey)) return materialCache.get(cacheKey);

  const spec = PHOTO_FACADE_SPECS[photoKey];
  const mat = fallbackMat ? fallbackMat.clone() : new THREE.MeshStandardMaterial({ color: spec.frameHex || '#7c3026' });
  materialCache.set(cacheKey, mat);

  // Safe guard for headless WebKit JSC verification where Image is undefined
  if (typeof Image === 'undefined') return mat;

  loadCachedImage(spec.url)
    .then((img) => {
      const W = spec.w || 512;
      const H = spec.h || 512;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = spec.frameHex || '#64748b';
      ctx.fillRect(0, 0, W, H);

      drawRectifiedCrop(ctx, img, spec, W, H, targetAspect || null);

      const colorTex = new THREE.CanvasTexture(canvas);
      colorTex.colorSpace = THREE.SRGBColorSpace;
      if (options.repeatX || options.repeatY) {
        colorTex.wrapS = colorTex.wrapT = THREE.RepeatWrapping;
        if (colorTex.repeat) colorTex.repeat.set(options.repeatX || 1, options.repeatY || 1);
      }

      const { bumpMap, roughnessMap, emissiveMap } = synthesizePbrMaps(canvas, spec);
      if (options.repeatX || options.repeatY) {
        for (const t of [bumpMap, roughnessMap, emissiveMap]) {
          if (!t) continue;
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          if (t.repeat) t.repeat.set(options.repeatX || 1, options.repeatY || 1);
        }
      }

      const profile = spec.surfaceProfile || 'brick_glass';

      // Apply optional architectural stone/masonry warm tint (or clear to white for untinted sRGB photos)
      const tint = options.tintHex || spec.tintHex || 0xffffff;
      if (mat.color && mat.color.set) mat.color.set(tint);
      else if (mat.color && mat.color.setHex && typeof tint === 'number') mat.color.setHex(tint);
      mat.map = colorTex;
      mat.bumpMap = bumpMap;
      mat.bumpScale = options.bumpScale !== undefined
        ? options.bumpScale
        : (profile === 'curtain_glass' ? 0.25 : profile === 'metal_sign' ? 0.32 : 0.62);
      mat.roughnessMap = roughnessMap;
      mat.roughness = profile === 'curtain_glass' ? 0.42 : 0.92;
      mat.metalness = profile === 'curtain_glass' ? 0.34 : profile === 'metal_sign' ? 0.28 : 0.12;
      if (mat.envMapIntensity !== undefined) {
        mat.envMapIntensity = profile === 'curtain_glass' ? 1.5 : spec.tintHex ? 0.84 : 1.18;
      }

      if (emissiveMap) {
        mat.emissiveMap = emissiveMap;
        if (mat.emissive && mat.emissive.setHex) {
          mat.emissive.setHex(profile === 'signage_emissive' ? 0xffe8c2 : 0xffcf87);
        }
        mat.emissiveIntensity = emissiveBoost !== null
          ? emissiveBoost
          : (profile === 'signage_emissive' ? 0.68 : 0.16);
      }

      mat.needsUpdate = true;
    })
    .catch((err) => {
      console.warn(`[photoTextures] Failed to load ${spec.url} (${photoKey}); keeping procedural fallback.`, err);
    });

  return mat;
}

/**
 * Builds a 3D recessed photo-facade architectural panel framed by projecting 3D stone/brick trim
 * (jamb pilasters, header lintel, and optional projecting window sill) so photo facades always sit
 * inside crisp 3D depth with real parallax and shadow casting.
 */
export function createPhotoFacadePanel(photoKey, fallbackMat, {
  width,
  height,
  recess = 0.22,
  panelThickness = 0.12,
  trimMat = null,
  frameBorder = 0.24,
  frameDepth = 0.34,
  hasSill = true,
  hasHeader = true,
  emissiveIntensity = undefined,
} = {}) {
  const group = new THREE.Group();
  const mat = getPhotoFacadeMaterial(photoKey, fallbackMat, {
    targetAspect: width / Math.max(0.2, height),
    emissiveIntensity,
  });

  // Recessed photo-facade masonry/glass backing slab (front face sits at z = -recess)
  // Parent landmark massing already casts structural shadows; keep recessed trim/slabs shadow-free for crisp FPS.
  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, panelThickness),
    mat
  );
  panel.position.z = -recess - panelThickness * 0.5;
  panel.castShadow = false;
  panel.receiveShadow = true;
  group.add(panel);

  if (trimMat && frameBorder > 0) {
    // Left & Right 3D Jamb Pilasters
    for (const sx of [-1, 1]) {
      const jamb = new THREE.Mesh(
        new THREE.BoxGeometry(frameBorder, height + frameBorder * 0.6, frameDepth),
        trimMat
      );
      jamb.position.set(sx * (width * 0.5 + frameBorder * 0.42), 0, -frameDepth * 0.35);
      jamb.castShadow = false;
      jamb.receiveShadow = true;
      group.add(jamb);
    }

    if (hasHeader) {
      const lintel = new THREE.Mesh(
        new THREE.BoxGeometry(width + frameBorder * 2.2, frameBorder * 1.15, frameDepth + 0.1),
        trimMat
      );
      lintel.position.set(0, height * 0.5 + frameBorder * 0.45, -frameDepth * 0.3);
      lintel.castShadow = false;
      group.add(lintel);
    }

    if (hasSill) {
      const sill = new THREE.Mesh(
        new THREE.BoxGeometry(width + frameBorder * 2.35, frameBorder * 0.85, frameDepth + 0.16),
        trimMat
      );
      sill.position.set(0, -height * 0.5 - frameBorder * 0.35, -frameDepth * 0.25);
      sill.castShadow = false;
      group.add(sill);
    }
  }

  group.userData.photoMaterial = mat;
  return group;
}
