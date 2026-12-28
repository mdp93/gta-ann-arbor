import * as THREE from 'three';
import { applyPbrTextureSettings, buildNormalCanvasFromBumpCanvas } from './pbrTextures.js';

// High-resolution tactile masonry, stone, stucco & architectural PBR textures (512x512 albedo + normal + roughness)
const grainCache = new Map();

export function getMasonryMaterial(baseHex, mortarHex, {
  style = 'brick', // 'brick' | 'limestone' | 'terracotta' | 'concrete' | 'stucco' | 'clapboard' | 'shingle' | 'metal_panel'
  roughness = 0.88,
  metalness = 0.05,
  repeatX = 2,
  repeatY = 2,
} = {}) {
  const key = `${baseHex}_${mortarHex}_${style}_${roughness}_${metalness}_${repeatX}_${repeatY}`;
  if (grainCache.has(key)) return grainCache.get(key);

  const S = 512;
  const canvas = document.createElement('canvas');
  const bump = document.createElement('canvas');
  const rough = document.createElement('canvas');
  canvas.width = bump.width = rough.width = S;
  canvas.height = bump.height = rough.height = S;
  const ctx = canvas.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#d4d4d4';
  bCtx.fillRect(0, 0, S, S);

  // Base surface roughness (slightly smoother than mortar joints so faces catch glancing sun & streetlight)
  const faceRough = style === 'limestone'
    ? '#bcbcbc'
    : style === 'concrete'
      ? '#c6c6c6'
      : style === 'stucco'
        ? '#d8d8d8'
        : style === 'clapboard'
          ? '#b8b8b8'
          : style === 'metal_panel'
            ? '#969696'
            : '#c4c4c4';
  rCtx.fillStyle = faceRough;
  rCtx.fillRect(0, 0, S, S);

  if (style === 'brick' || style === 'terracotta') {
    const rows = 16;
    const rh = S / rows; // 32px
    const bw = 64;
    const mortarW = 4;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(r * rh);
      const off = (r % 2) * (bw / 2);
      for (let x = -bw; x < S + bw; x += bw) {
        const bx = x + off;
        // Rich natural per-brick tonal & sheen variation (warm clay / kiln-fired iron-spot / sunlit face)
        const h = ((r * 37 + Math.round(x / bw) * 19 + 7) % 11) - 5;
        if (h !== 0) {
          ctx.fillStyle = h > 0
            ? `rgba(255,232,205,${(h * 0.018).toFixed(3)})`
            : `rgba(18,8,4,${(-h * 0.022).toFixed(3)})`;
          ctx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, rh - mortarW);

          const rShade = Math.max(158, Math.min(228, 196 - h * 6));
          rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
          rCtx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, rh - mortarW);

          const bShade = Math.max(188, Math.min(238, 214 + h * 4));
          bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
          bCtx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, rh - mortarW);
        }
        // Subtle crisp upper bevel highlight on brick face
        ctx.fillStyle = 'rgba(255,245,235,0.05)';
        ctx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, 2);
        bCtx.fillStyle = '#e8e8e8';
        bCtx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, 2);

        // Recessed vertical mortar joint
        ctx.fillStyle = mortarHex;
        ctx.fillRect(bx, y, mortarW, rh);
        bCtx.fillStyle = '#404040';
        bCtx.fillRect(bx, y, mortarW, rh);
        rCtx.fillStyle = '#f8f8f8';
        rCtx.fillRect(bx, y, mortarW, rh);
      }
      // Recessed horizontal mortar bed joint
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, y, S, mortarW);
      bCtx.fillStyle = '#3a3a3a';
      bCtx.fillRect(0, y, S, mortarW);
      rCtx.fillStyle = '#f8f8f8';
      rCtx.fillRect(0, y, S, mortarW);
    }
  } else if (style === 'limestone') {
    const rows = 8;
    const rh = S / rows; // 64px
    const bw = 128;
    const mortarW = 4;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(r * rh);
      const off = (r % 2) * (bw / 2);
      for (let x = -bw; x < S + bw; x += bw) {
        const bx = x + off;
        const h = ((r * 23 + Math.round(x / bw) * 13 + 3) % 9) - 4;
        if (h !== 0) {
          ctx.fillStyle = h > 0
            ? `rgba(255,248,236,${(h * 0.015).toFixed(3)})`
            : `rgba(28,24,18,${(-h * 0.016).toFixed(3)})`;
          ctx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, rh - mortarW);

          const rShade = Math.max(154, Math.min(220, 188 - h * 5));
          rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
          rCtx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, rh - mortarW);

          const bShade = Math.max(196, Math.min(238, 218 + h * 4));
          bCtx.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
          bCtx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, rh - mortarW);
        }
        // Carved ashlar stone top highlight & bottom lip
        bCtx.fillStyle = '#e6e6e6';
        bCtx.fillRect(bx + mortarW, y + mortarW, bw - mortarW, 2);

        ctx.fillStyle = mortarHex;
        ctx.fillRect(bx, y, mortarW, rh);
        bCtx.fillStyle = '#606060';
        bCtx.fillRect(bx, y, mortarW, rh);
        rCtx.fillStyle = '#f4f4f4';
        rCtx.fillRect(bx, y, mortarW, rh);
      }
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, y, S, mortarW);
      bCtx.fillStyle = '#5a5a5a';
      bCtx.fillRect(0, y, S, mortarW);
      rCtx.fillStyle = '#f4f4f4';
      rCtx.fillRect(0, y, S, mortarW);
    }
  } else if (style === 'concrete') {
    // Architectural precast concrete panels with crisp reveal seams & form-tie dimples
    const cols = 2;
    const rows = 4;
    const cw = S / cols;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(r * rh);
      for (let c = 0; c < cols; c++) {
        const x = Math.round(c * cw);
        const h = ((r * 7 + c * 11) % 5) - 2;
        if (h !== 0) {
          ctx.fillStyle = h > 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
          ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
        }
        // Subtle form-tie dimples
        for (const tx of [x + 34, x + cw - 34]) {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(tx - 2, y + rh * 0.5 - 2, 4, 4);
          bCtx.fillStyle = '#707070';
          bCtx.fillRect(tx - 2, y + rh * 0.5 - 2, 4, 4);
        }
      }
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, y, S, 3);
      bCtx.fillStyle = '#585858';
      bCtx.fillRect(0, y, S, 3);
      rCtx.fillStyle = '#f0f0f0';
      rCtx.fillRect(0, y, S, 3);
    }
    for (let c = 0; c < cols; c++) {
      const x = Math.round(c * cw);
      ctx.fillStyle = mortarHex;
      ctx.fillRect(x, 0, 3, S);
      bCtx.fillStyle = '#585858';
      bCtx.fillRect(x, 0, 3, S);
      rCtx.fillStyle = '#f0f0f0';
      rCtx.fillRect(x, 0, 3, S);
    }
  } else if (style === 'stucco') {
    // Organic troweled plaster & warm architectural stucco mottling
    for (let i = 0; i < 420; i++) {
      const x = (i * 97) % S;
      const y = (i * 193) % S;
      const w = 14 + (i % 24);
      const h = 8 + ((i * 7) % 16);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.045)' : 'rgba(40,30,18,0.04)';
      ctx.fillRect(x, y, w, h);
      bCtx.fillStyle = i % 2 === 0 ? '#dfdfdf' : '#bebebe';
      bCtx.fillRect(x, y, w, h);
      rCtx.fillStyle = i % 3 === 0 ? '#e6e6e6' : '#d2d2d2';
      rCtx.fillRect(x, y, w, h);
    }
  } else if (style === 'clapboard') {
    for (let y = 0; y < S; y += 28) {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, y + 4, S, 3);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, y, S, 4);
      bCtx.fillStyle = '#525252';
      bCtx.fillRect(0, y, S, 5);
      rCtx.fillStyle = '#efefef';
      rCtx.fillRect(0, y, S, 5);
    }
  } else if (style === 'shingle') {
    const rows = 16;
    const rh = S / rows;
    const sw = 48;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(r * rh);
      const off = (r % 2) * (sw / 2);
      for (let x = -sw; x < S + sw; x += sw) {
        const shade = ((r * 13 + Math.round(x / sw) * 5) % 5) - 2;
        if (shade !== 0) {
          ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
          ctx.fillRect(x + off + 2, y + 2, sw - 4, rh - 4);
          const rVal = shade > 0 ? '#bdbdbd' : '#dcdcdc';
          rCtx.fillStyle = rVal;
          rCtx.fillRect(x + off + 2, y + 2, sw - 4, rh - 4);
        }
        ctx.fillStyle = mortarHex;
        ctx.fillRect(x + off, y + 5, 3, rh - 5);
        bCtx.fillStyle = '#505050';
        bCtx.fillRect(x + off, y + 5, 3, rh - 5);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(0, y + rh - 4, S, 4);
      bCtx.fillStyle = '#404040';
      bCtx.fillRect(0, y + rh - 4, S, 4);
      rCtx.fillStyle = '#f2f2f2';
      rCtx.fillRect(0, y + rh - 4, S, 4);
    }
  } else if (style === 'metal_panel') {
    const cols = 4;
    const rows = 4;
    const cw = S / cols;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(r * rh);
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, y, S, 5);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(0, y, S, 5);
      rCtx.fillStyle = '#dcdcdc';
      rCtx.fillRect(0, y, S, 5);
    }
    for (let c = 0; c < cols; c++) {
      const x = Math.round(c * cw);
      ctx.fillStyle = mortarHex;
      ctx.fillRect(x, 0, 5, S);
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(x, 0, 5, S);
      rCtx.fillStyle = '#dcdcdc';
      rCtx.fillRect(x, 0, 5, S);
    }
  }

  // Crisp mineral / aggregate micro-grain across all 3 maps
  const grainCount = style === 'stucco' ? 3200 : 2400;
  for (let i = 0; i < grainCount; i++) {
    const gx = (i * 137) % S;
    const gy = (i * 251) % S;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.055)';
    ctx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
    bCtx.fillRect(gx, gy, 2, 2);
  }

  const rx = Math.max(1, repeatX);
  const ry = Math.max(1, repeatY);

  const map = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), { repeatX: rx, repeatY: ry, srgb: true });
  const normalCanvas = buildNormalCanvasFromBumpCanvas(bump, style === 'metal_panel' ? 2.2 : 2.8);
  const normalMap = applyPbrTextureSettings(new THREE.CanvasTexture(normalCanvas), { repeatX: rx, repeatY: ry, srgb: false });
  const roughnessMap = applyPbrTextureSettings(new THREE.CanvasTexture(rough), { repeatX: rx, repeatY: ry, srgb: false });

  // Keep non-metallic masonry >=0.88 so WeatherController never mistakes wall maps for 0.82 road asphalt
  const safeRoughness = style === 'metal_panel' ? Math.min(roughness, 0.55) : Math.max(roughness, 0.88);
  const nScale = style === 'metal_panel' ? 0.55 : style === 'stucco' ? 0.52 : 0.78;
  const mat = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(nScale, nScale),
    roughnessMap,
    roughness: safeRoughness,
    metalness,
  });
  mat.userData = mat.userData || {};
  mat.userData.pbrSurface = 'masonry';

  grainCache.set(key, mat);
  return mat;
}

// Shared PBR Architectural Materials (3D Reflective Glass, Warm Interior Lit Glass, Bronze, Copper, Slate, Limestone)
export const ARCH_MATS = {
  darkGlass: THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x10283e,
        roughness: 0.07,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.45,
      })
    : new THREE.MeshStandardMaterial({ color: 0x10283e, roughness: 0.1, metalness: 0.78, envMapIntensity: 1.45 }),

  blueCurtainGlass: THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x1e567c,
        roughness: 0.06,
        metalness: 0.3,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.55,
      })
    : new THREE.MeshStandardMaterial({ color: 0x1e567c, roughness: 0.1, metalness: 0.8, envMapIntensity: 1.55 }),

  warmWindowGlass: new THREE.MeshStandardMaterial({
    color: 0xffdfa8,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.45,
  }),

  skylightGlass: new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.75,
    transparent: true,
    opacity: 0.68,
  }),

  limestone: getMasonryMaterial('#d6cebe', '#b7ae9c', { style: 'limestone', repeatX: 2, repeatY: 2 }),
  limestoneLight: getMasonryMaterial('#e4ddd0', '#c8bfb0', { style: 'limestone', roughness: 0.88, metalness: 0.04, repeatX: 2, repeatY: 2 }),
  precastWhite: getMasonryMaterial('#ebe8e1', '#d4d0c7', { style: 'concrete', roughness: 0.88, metalness: 0.05, repeatX: 2, repeatY: 2 }),
  stuccoWarm: getMasonryMaterial('#efe7d4', '#dfd5be', { style: 'stucco', roughness: 0.90, metalness: 0.02, repeatX: 2, repeatY: 2 }),
  graniteDark: getMasonryMaterial('#3b4049', '#252931', { style: 'limestone', roughness: 0.88, metalness: 0.16, repeatX: 2, repeatY: 2 }),
  slateRoof: getMasonryMaterial('#222c3a', '#131922', { style: 'shingle', roughness: 0.88, metalness: 0.14, repeatX: 3, repeatY: 3 }),
  redTileRoof: getMasonryMaterial('#8f3424', '#5c1d13', { style: 'shingle', roughness: 0.88, metalness: 0.08, repeatX: 3, repeatY: 3 }),
  copperPatina: new THREE.MeshStandardMaterial({ color: 0x34967d, roughness: 0.42, metalness: 0.48 }),
  bronze: new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.36, metalness: 0.72 }),
  brassGold: new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.86 }),
  steelMullion: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.78 }),
  darkIron: new THREE.MeshStandardMaterial({ color: 0x171b24, roughness: 0.45, metalness: 0.68 }),
  mahoganyWood: new THREE.MeshStandardMaterial({ color: 0x4a2518, roughness: 0.58, metalness: 0.08 }),
  roofMembrane: new THREE.MeshStandardMaterial({ color: 0x2a303a, roughness: 0.9, metalness: 0.08 }),
  charcoalMetal: getMasonryMaterial('#242a34', '#11151c', {
    style: 'metal_panel',
    roughness: 0.38,
    metalness: 0.66,
    repeatX: 3,
    repeatY: 4,
  }),
  zincPanel: getMasonryMaterial('#3b4656', '#1e2530', {
    style: 'metal_panel',
    roughness: 0.42,
    metalness: 0.58,
    repeatX: 3,
    repeatY: 4,
  }),
  champagneMetal: new THREE.MeshStandardMaterial({ color: 0xbca37f, roughness: 0.3, metalness: 0.78 }),
  balconyGlass: new THREE.MeshStandardMaterial({
    color: 0xcbe4f9,
    roughness: 0.14,
    metalness: 0.55,
    transparent: true,
    opacity: 0.58,
  }),
  emeraldCurtainGlass: THREE.MeshPhysicalMaterial
    ? new THREE.MeshPhysicalMaterial({
        color: 0x164e63,
        roughness: 0.06,
        metalness: 0.32,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.55,
      })
    : new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.1, metalness: 0.82, envMapIntensity: 1.55 }),
};

// Extrude a 3D Pitched Gable Roof Prism (exact triangular roof cross-section!)
export function createPitchedRoofMesh(w, d, roofH, mat = ARCH_MATS.slateRoof, ridgeAlongX = false) {
  const span = ridgeAlongX ? d : w;
  const length = ridgeAlongX ? w : d;
  const shape = new THREE.Shape();
  shape.moveTo(-span / 2 - 0.45, 0);
  shape.lineTo(span / 2 + 0.45, 0);
  shape.lineTo(0, roofH);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, { depth: length + 0.7, bevelEnabled: false });
  geom.translate(0, 0, -(length + 0.7) / 2);
  if (ridgeAlongX) {
    geom.rotateY(Math.PI / 2);
  }
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Builds a TRUE 3D Architectural Wing with:
 * - Recessed 3D reflective glass window core (real parallax & shadows — zero painted 2D windows!)
 * - 3D protruding vertical structural piers dividing bays
 * - 3D protruding horizontal floor spandrels & stone window sills
 * - 3D window muntin/mullion bars
 * - Optional 3D semicircular Romanesque / pointed Gothic window arches on top story
 * - Optional 3D ground-floor colonnade / retail storefront with recessed doorway & sloped fabric awnings
 * - Optional 3D pitched roof with projecting 3D dormer windows or bracketed cornice & rooftop mechanicals
 */
export function build3DArchitecturalWing({
  w,
  d,
  h,
  wallMat,
  trimMat = ARCH_MATS.limestoneLight,
  glassMat = ARCH_MATS.darkGlass,
  mullionMat = ARCH_MATS.darkIron,
  baysX = null,
  baysZ = null,
  stories = null,
  pierDepth = 0.44,
  pierWidth = 0.95,
  spandrelHeight = 0.92,
  groundHeight = 3.8,
  hasStorefront = false,
  awningColor = null,
  awningFaces = [], // ['east', 'west', 'north', 'south']
  archedTopWindows = false,
  roofType = 'flat_cornice', // 'flat_cornice' | 'gable_ns' | 'gable_ew' | 'hip' | 'mansard' | 'none'
  roofMat = ARCH_MATS.slateRoof,
  roofHeight = 3.6,
  hasDormers = false,
  rooftopUnits = false,
}) {
  const group = new THREE.Group();

  const numBaysX = baysX || Math.max(2, Math.round(w / 4.2));
  const numBaysZ = baysZ || Math.max(2, Math.round(d / 4.2));
  const upperH = Math.max(2.5, h - groundHeight);
  const numStories = stories || Math.max(1, Math.round(upperH / 3.6));
  const storyH = upperH / numStories;

  // 1. Ground-Floor Base (Either 3D Recessed Storefront Colonnade OR Solid Rusticated Stone/Brick Plinth)
  if (hasStorefront) {
    // Warm glowing recessed retail/cafe glass core
    const shopCore = new THREE.Mesh(
      new THREE.BoxGeometry(w - pierDepth * 1.6, groundHeight - 0.2, d - pierDepth * 1.6),
      ARCH_MATS.warmWindowGlass
    );
    shopCore.position.y = groundHeight / 2;
    group.add(shopCore);

    // Dark storefront transom frame & lintel beam
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.75, d + 0.3), trimMat);
    lintel.position.y = groundHeight - 0.25;
    lintel.castShadow = true;
    group.add(lintel);

    const curbBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.55, d + 0.24), ARCH_MATS.graniteDark);
    curbBase.position.y = 0.275;
    group.add(curbBase);
  } else {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, groundHeight, d + 0.25), wallMat);
    plinth.position.y = groundHeight / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const waterTable = new THREE.Mesh(new THREE.BoxGeometry(w + 0.45, 0.42, d + 0.45), trimMat);
    waterTable.position.y = groundHeight;
    group.add(waterTable);
  }

  // 2. Recessed 3D Reflective Glass Core for Upper Stories (Real 3D Window Recess!)
  const recessW = Math.max(1.0, w - pierDepth * 2);
  const recessD = Math.max(1.0, d - pierDepth * 2);
  const glassCore = new THREE.Mesh(new THREE.BoxGeometry(recessW, upperH - 0.2, recessD), glassMat);
  glassCore.position.y = groundHeight + upperH / 2;
  group.add(glassCore);

  // Subtle scattered warm-lit interior rooms behind the 3D glass!
  const warmRoom = new THREE.Mesh(
    new THREE.BoxGeometry(recessW * 0.52, storyH * 0.72, recessD + 0.04),
    ARCH_MATS.warmWindowGlass
  );
  warmRoom.position.set(w * 0.12, groundHeight + storyH * 0.5 + ((Math.round(w + d) % numStories) * storyH), 0);
  group.add(warmRoom);

  // 3. 3D Protruding Corner Quoins & Vertical Structural Piers along North/South (+Z/-Z) and East/West (+X/-X) Faces!
  for (let i = 0; i <= numBaysX; i++) {
    const px = -w / 2 + (i / numBaysX) * w;
    const pw = (i === 0 || i === numBaysX) ? pierWidth * 1.25 : pierWidth;
    const pierSpanH = hasStorefront ? h : upperH;
    const pierY = hasStorefront ? h / 2 : groundHeight + upperH / 2;

    for (const sideZ of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(pw, pierSpanH, pierDepth + 0.08), wallMat);
      pier.position.set(px, pierY, sideZ * (d / 2 - pierDepth / 2));
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(pier);

      // 3D Vertical Window Mullion in the center of each bay
      if (i < numBaysX) {
        const bayCenterX = px + (w / numBaysX) * 0.5;
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.11, upperH, 0.12), mullionMat);
        mul.position.set(bayCenterX, groundHeight + upperH / 2, sideZ * (recessD / 2 + 0.04));
        group.add(mul);

        // Optional 3D Arched Window Crown at top story!
        if (archedTopWindows) {
          const bayW = w / numBaysX - pw;
          if (bayW > 0.8) {
            const arch = new THREE.Mesh(
              new THREE.CylinderGeometry(bayW * 0.5, bayW * 0.5, pierDepth + 0.1, 12, 1, false, 0, Math.PI),
              trimMat
            );
            arch.rotation.x = Math.PI / 2;
            arch.rotation.z = Math.PI / 2;
            arch.position.set(bayCenterX, h - spandrelHeight * 0.8, sideZ * (d / 2 - pierDepth / 2));
            // Use sleek stone lintel arch cap
            const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.65, pierDepth + 0.2), trimMat);
            keystone.position.set(bayCenterX, h - spandrelHeight * 0.45, sideZ * (d / 2 - pierDepth / 2));
            group.add(keystone);
          }
        }
      }
    }
  }

  for (let j = 0; j <= numBaysZ; j++) {
    const pz = -d / 2 + (j / numBaysZ) * d;
    const pw = (j === 0 || j === numBaysZ) ? pierWidth * 1.25 : pierWidth;
    const pierSpanH = hasStorefront ? h : upperH;
    const pierY = hasStorefront ? h / 2 : groundHeight + upperH / 2;

    for (const sideX of [-1, 1]) {
      if (j > 0 && j < numBaysZ) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(pierDepth + 0.08, pierSpanH, pw), wallMat);
        pier.position.set(sideX * (w / 2 - pierDepth / 2), pierY, pz);
        pier.castShadow = true;
        pier.receiveShadow = true;
        group.add(pier);
      }

      if (j < numBaysZ) {
        const bayCenterZ = pz + (d / numBaysZ) * 0.5;
        const mul = new THREE.Mesh(new THREE.BoxGeometry(0.12, upperH, 0.11), mullionMat);
        mul.position.set(sideX * (recessW / 2 + 0.04), groundHeight + upperH / 2, bayCenterZ);
        group.add(mul);
      }
    }
  }

  // 4. 3D Horizontal Floor Spandrel Bands & Projecting Stone Window Sills on Every Story!
  for (let s = 0; s <= numStories; s++) {
    const sy = groundHeight + s * storyH;
    const bandH = s === numStories ? spandrelHeight * 1.25 : spandrelHeight;
    const spandrel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, bandH, d + 0.04), wallMat);
    spandrel.position.y = sy;
    spandrel.castShadow = true;
    spandrel.receiveShadow = true;
    group.add(spandrel);

    // Crisp 3D projecting stone sill ledge below each row of windows
    if (s < numStories) {
      const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.18, d + 0.24), trimMat);
      sill.position.y = sy + bandH * 0.5 + 0.06;
      group.add(sill);

      // Horizontal window transom bar mid-story
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(recessW + 0.1, 0.09, recessD + 0.1), mullionMat);
      hBar.position.y = sy + storyH * 0.56;
      group.add(hBar);
    }
  }

  // 5. Sloped 3D Fabric Storefront Awnings with Valances
  if (awningColor && awningFaces.length > 0) {
    const awnMat = new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.72 });
    for (const face of awningFaces) {
      const isEW = face === 'east' || face === 'west';
      const span = (isEW ? d : w) * 0.84;
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(isEW ? 1.95 : span, 0.18, isEW ? span : 1.95),
        awnMat
      );
      const sign = (face === 'east' || face === 'south') ? 1 : -1;
      if (isEW) {
        canopy.position.set(sign * (w / 2 + 0.9), groundHeight - 0.45, 0);
        canopy.rotation.z = -sign * 0.26;
      } else {
        canopy.position.set(0, groundHeight - 0.45, sign * (d / 2 + 0.9));
        canopy.rotation.x = sign * 0.26;
      }
      canopy.castShadow = true;
      group.add(canopy);
    }
  }

  // 6. 3D Architectural Cornice Crown & Roofscape (Pitched Gables, Dormers, Hip Roofs, or Detailed Parapet Deck!)
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.95, 0.65, d + 0.95), trimMat);
  cornice.position.y = h + 0.32;
  cornice.castShadow = true;
  group.add(cornice);

  // Ornamental 3D Dentil Brackets under the Cornice!
  const dentilStep = 2.4;
  for (let dx = -w / 2 + 1; dx <= w / 2 - 1; dx += dentilStep) {
    for (const sz of [-1, 1]) {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.38), trimMat);
      brk.position.set(dx, h - 0.15, sz * (d / 2 + 0.18));
      group.add(brk);
    }
  }

  const roofCapDeck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), ARCH_MATS.roofMembrane);
  roofCapDeck.position.y = h + 0.55;
  group.add(roofCapDeck);

  if (roofType === 'gable_ns' || roofType === 'gable_ew') {
    const ridgeX = roofType === 'gable_ew';
    const gable = createPitchedRoofMesh(w, d, roofHeight, roofMat, ridgeX);
    gable.position.y = h + 0.64;
    group.add(gable);

    // 3D Projecting Roof Dormer Windows!
    if (hasDormers) {
      const count = Math.max(2, Math.floor((ridgeX ? w : d) / 8));
      for (let k = 0; k < count; k++) {
        const t = ((k + 0.5) / count - 0.5) * (ridgeX ? w * 0.72 : d * 0.72);
        for (const side of [-1, 1]) {
          const dormer = new THREE.Group();
          const dBox = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 2.2), wallMat);
          const dWin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 2.3), glassMat);
          const dCap = createPitchedRoofMesh(2.0, 2.3, 0.85, roofMat, false);
          dCap.position.y = 0.85;
          dormer.add(dBox, dWin, dCap);
          if (ridgeX) {
            dormer.position.set(t, h + 1.55, side * (d * 0.24));
            if (side < 0) dormer.rotation.y = Math.PI;
          } else {
            dormer.position.set(side * (w * 0.24), h + 1.55, t);
            dormer.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          group.add(dormer);
        }
      }
    }
  } else if (roofType === 'hip') {
    const hip = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, roofHeight, 4), roofMat);
    hip.rotation.y = Math.PI / 4;
    hip.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    hip.position.y = h + 0.64 + roofHeight / 2;
    hip.castShadow = true;
    group.add(hip);
  } else if (roofType === 'flat_cornice') {
    // Raised 3D perimeter parapet walls + stone coping caps
    for (const side of [-1, 1]) {
      const pNS = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.95, 0.55), wallMat);
      pNS.position.set(0, h + 1.05, side * (d / 2 - 0.1));
      group.add(pNS);
      const capNS = new THREE.Mesh(new THREE.BoxGeometry(w + 0.56, 0.18, 0.72), trimMat);
      capNS.position.set(0, h + 1.6, side * (d / 2 - 0.1));
      group.add(capNS);
      const pEW = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, d + 0.4), wallMat);
      pEW.position.set(side * (w / 2 - 0.1), h + 1.05, 0);
      group.add(pEW);
      const capEW = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, d + 0.56), trimMat);
      capEW.position.set(side * (w / 2 - 0.1), h + 1.6, 0);
      group.add(capEW);
    }

    if (rooftopUnits && w >= 12 && d >= 12) {
      const pent = new THREE.Mesh(new THREE.BoxGeometry(Math.min(6.5, w * 0.34), 2.7, Math.min(5.5, d * 0.32)), wallMat);
      pent.position.set(-w * 0.18, h + 1.9, -d * 0.16);
      pent.castShadow = true;
      group.add(pent);

      const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 2.3), ARCH_MATS.steelMullion);
      hvac.position.set(w * 0.2, h + 1.35, d * 0.16);
      group.add(hvac);

      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.35, 10), ARCH_MATS.darkIron);
      fan.position.set(w * 0.2, h + 2.25, d * 0.16);
      group.add(fan);
    }
  }

  return group;
}

/**
 * Splits a downtown city block into 3 distinct side-by-side 1890s-1920s Ann Arbor Main Street
 * historic 3D townhouses/storefronts (varied heights, brick/stone palettes, 3D window bays, cornices, awnings & water tower)!
 */
export function buildDowntownMainStreetRowblock({
  x, z, w, d, baseH, faceDir = 'east', signMaker, signs = [],
}) {
  const root = new THREE.Group();
  root.position.set(x, 0, z);

  const brickPalettes = [
    getMasonryMaterial('#7a2d22', '#4f1b13', { style: 'brick' }),
    getMasonryMaterial('#9c6644', '#6b442b', { style: 'brick' }),
    getMasonryMaterial('#4a352d', '#2c1e19', { style: 'brick' }),
    ARCH_MATS.limestone,
  ];
  const awningHexes = [0x991b1b, 0x14532d, 0x1e3a8a, 0xb45309];

  // Subdivide along Z (North-South along Main Street!) into 3 distinct buildings!
  const count = 3;
  const subD = (d - 0.6) / count;
  const heights = [baseH - 2.2, baseH + 2.4, baseH - 0.4];

  for (let i = 0; i < count; i++) {
    const oz = -d / 2 + subD * (i + 0.5) + i * 0.2;
    const bh = heights[i];
    const mat = brickPalettes[(Math.abs(Math.round(x + z)) + i) % brickPalettes.length];
    const awn = awningHexes[(i + Math.abs(Math.round(z))) % awningHexes.length];

    const subBldg = build3DArchitecturalWing({
      w,
      d: subD,
      h: bh,
      wallMat: mat,
      baysX: 4,
      baysZ: 3,
      stories: Math.max(2, Math.round((bh - 4) / 3.5)),
      hasStorefront: true,
      awningColor: awn,
      awningFaces: [faceDir],
      archedTopWindows: i === 1,
      roofType: 'flat_cornice',
      rooftopUnits: i === 1,
    });
    subBldg.position.z = oz;
    root.add(subBldg);

    // Classic Wooden Rooftop Water Tower on the tallest middle rowhouse!
    if (i === 1 && z < 0) {
      const wt = new THREE.Group();
      wt.position.set(-2, bh + 0.7, oz);
      for (const lx of [-1.1, 1.1]) {
        for (const lz of [-1.1, 1.1]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.6, 6), ARCH_MATS.darkIron);
          leg.position.set(lx, 1.3, lz);
          wt.add(leg);
        }
      }
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 3.1, 14), ARCH_MATS.mahoganyWood);
      barrel.position.y = 4.0;
      barrel.castShadow = true;
      wt.add(barrel);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.3, 14), ARCH_MATS.slateRoof);
      cone.position.y = 6.2;
      wt.add(cone);
      root.add(wt);
    }

    // Individual 3D Storefront Signboard
    if (signMaker && signs[i]) {
      const s = signs[i];
      const sTex = signMaker(s.text, { bg: s.bg, fg: s.fg, border: s.fg, fontSize: 42 });
      const sw = Math.min(subD * 0.85, 12.5);
      const sh = sw * 0.25;
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: sTex }));
      const signX = faceDir === 'east' ? w / 2 + 0.36 : -w / 2 - 0.36;
      plate.position.set(signX, 4.9, oz);
      plate.rotation.y = faceDir === 'east' ? Math.PI / 2 : -Math.PI / 2;
      root.add(plate);
    }
  }

  return root;
}

// ============================================================================
// REUSABLE CONTEMPORARY HIGH-RISE PODIUM, CURTAIN-WALL SHAFT, BALCONY & CROWN HELPERS
// ============================================================================

const UNIT_BOX_GEOM = new THREE.BoxGeometry(1, 1, 1);
const Y_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * Packs an array of arbitrary-sized boxes ({ x, y, z, w, h, d, rotY }) sharing one material
 * into a single THREE.InstancedMesh so high-rise spandrels, mullions, balconies & lit windows
 * render in minimal draw calls.
 */
export function createBatchedBoxInstances(
  boxes,
  material,
  { castShadow = false, receiveShadow = false } = {}
) {
  if (!boxes || boxes.length === 0) return null;
  const inst = new THREE.InstancedMesh(UNIT_BOX_GEOM, material, boxes.length);
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const mat4 = new THREE.Matrix4();

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    pos.set(b.x, b.y, b.z);
    quat.setFromAxisAngle(Y_AXIS, b.rotY || 0);
    scl.set(b.w, b.h, b.d);
    mat4.compose(pos, quat, scl);
    inst.setMatrixAt(i, mat4);
  }
  if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
  return inst;
}

/**
 * Builds a ground-floor + optional mezzanine mixed-use retail & residential lobby podium
 * with recessed glowing glass, masonry/limestone piers, cantilevered dark-metal canopies,
 * under-canopy warm light strips, and a double-height lobby entrance portal.
 */
export function buildHighRisePodium3D({
  w,
  d,
  h = 8.4,
  podiumMat = ARCH_MATS.limestone,
  accentMat = ARCH_MATS.charcoalMetal,
  trimMat = ARCH_MATS.limestoneLight,
  lobbyGlassMat = ARCH_MATS.warmWindowGlass,
  retailGlassMat = ARCH_MATS.darkGlass,
  canopyFaces = ['south'],
  lobbyFace = 'south',
  soffitGlowMat = ARCH_MATS.warmWindowGlass,
  baysX = null,
  baysZ = null,
} = {}) {
  const g = new THREE.Group();
  const numX = baysX || Math.max(3, Math.round(w / 5.5));
  const numZ = baysZ || Math.max(3, Math.round(d / 5.5));
  const groundH = Math.min(5.2, h * 0.62);

  // Granite base curb + warm recessed ground-floor retail/lobby glass core
  const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.52, d + 0.3), ARCH_MATS.graniteDark);
  curb.position.y = 0.26;
  g.add(curb);

  const retailWarmCore = new THREE.Mesh(
    new THREE.BoxGeometry(w - 1.1, groundH - 0.3, d - 1.1),
    lobbyGlassMat
  );
  retailWarmCore.position.y = groundH * 0.5 + 0.1;
  g.add(retailWarmCore);

  // Upper podium level (if h > groundH + 1.0)
  if (h > groundH + 1.0) {
    const upperPodiumH = h - groundH;
    const upperGlass = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.95, upperPodiumH - 0.25, d - 0.95),
      retailGlassMat
    );
    upperGlass.position.y = groundH + upperPodiumH * 0.5;
    g.add(upperGlass);

    const midBand = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.72, d + 0.16), accentMat);
    midBand.position.y = groundH;
    midBand.castShadow = true;
    g.add(midBand);
  }

  // Batched structural masonry/limestone podium piers around perimeter
  const pierBoxes = [];
  const pierW = 0.96;
  const pierD = 0.62;
  for (let i = 0; i <= numX; i++) {
    const px = -w / 2 + (i / numX) * w;
    const pw = (i === 0 || i === numX) ? pierW * 1.3 : pierW;
    for (const sz of [-1, 1]) {
      pierBoxes.push({ x: px, y: h / 2, z: sz * (d / 2 - pierD * 0.45), w: pw, h, d: pierD });
    }
  }
  for (let j = 1; j < numZ; j++) {
    const pz = -d / 2 + (j / numZ) * d;
    for (const sx of [-1, 1]) {
      pierBoxes.push({ x: sx * (w / 2 - pierD * 0.45), y: h / 2, z: pz, w: pierD, h, d: pierW });
    }
  }
  const piersInst = createBatchedBoxInstances(pierBoxes, podiumMat, { castShadow: true, receiveShadow: true });
  if (piersInst) g.add(piersInst);

  // Podium cornice coping ledge + rooftop terrace guardrail
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.75, 0.58, d + 0.75), trimMat);
  cornice.position.y = h + 0.24;
  cornice.castShadow = true;
  g.add(cornice);

  // Sleek cantilevered dark-metal retail canopies with glowing soffit light strips
  for (const face of canopyFaces) {
    const isEW = face === 'east' || face === 'west';
    const sign = (face === 'east' || face === 'south') ? 1 : -1;
    const span = (isEW ? d : w) * 0.86;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(isEW ? 2.1 : span, 0.26, isEW ? span : 2.1),
      accentMat
    );
    const soffit = new THREE.Mesh(
      new THREE.BoxGeometry(isEW ? 1.5 : span * 0.92, 0.08, isEW ? span * 0.92 : 1.5),
      soffitGlowMat
    );
    if (isEW) {
      canopy.position.set(sign * (w / 2 + 1.02), groundH - 0.35, 0);
      soffit.position.set(sign * (w / 2 + 0.96), groundH - 0.49, 0);
    } else {
      canopy.position.set(0, groundH - 0.35, sign * (d / 2 + 1.02));
      soffit.position.set(0, groundH - 0.49, sign * (d / 2 + 0.96));
    }
    canopy.castShadow = true;
    g.add(canopy, soffit);
  }

  // Signature Double-Height Lit Lobby Entrance Vestibule Portal
  if (lobbyFace) {
    const isEW = lobbyFace === 'east' || lobbyFace === 'west';
    const sign = (lobbyFace === 'east' || lobbyFace === 'south') ? 1 : -1;
    const portalH = Math.min(h - 0.4, groundH + 1.8);
    const portalSpan = Math.min(7.2, (isEW ? d : w) * 0.36);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(isEW ? 1.35 : portalSpan + 1.1, portalH, isEW ? portalSpan + 1.1 : 1.35),
      ARCH_MATS.champagneMetal
    );
    const vestGlass = new THREE.Mesh(
      new THREE.BoxGeometry(isEW ? 1.55 : portalSpan, portalH - 0.55, isEW ? portalSpan : 1.55),
      soffitGlowMat
    );
    if (isEW) {
      frame.position.set(sign * (w / 2 + 0.42), portalH / 2, 0);
      vestGlass.position.set(sign * (w / 2 + 0.46), (portalH - 0.55) / 2 + 0.1, 0);
    } else {
      frame.position.set(0, portalH / 2, sign * (d / 2 + 0.42));
      vestGlass.position.set(0, (portalH - 0.55) / 2 + 0.1, sign * (d / 2 + 0.46));
    }
    g.add(frame, vestGlass);
  }

  return g;
}

/**
 * Builds a contemporary multi-story residential or mixed-use tower shaft above baseY,
 * mixing warm brick/limestone piers, dark metal/aluminum spandrels & mullions,
 * recessed reflective curtain-wall glass, scattered warm-glowing twilight/night suites,
 * and batched projecting or corner-recessed glass-railed balconies.
 */
export function buildHighRiseTowerShaft3D({
  w,
  d,
  baseY = 8.4,
  shaftH = 34.0,
  stories = 10,
  primaryMat = ARCH_MATS.charcoalMetal,
  secondaryMat = ARCH_MATS.limestone,
  mullionMat = ARCH_MATS.steelMullion,
  glassMat = ARCH_MATS.blueCurtainGlass,
  litWindowMat = ARCH_MATS.warmWindowGlass,
  balconyDeckMat = ARCH_MATS.precastWhite,
  balconyGlassMat = ARCH_MATS.balconyGlass,
  baysX = null,
  baysZ = null,
  balconyStyle = 'projecting', // 'projecting' | 'corner_recessed' | 'mixed' | 'none'
  seed = 17,
} = {}) {
  const g = new THREE.Group();
  const storyH = shaftH / Math.max(1, stories);
  const numX = baysX || Math.max(3, Math.round(w / 4.8));
  const numZ = baysZ || Math.max(3, Math.round(d / 4.8));
  const recess = 0.48;

  // 1. Floor-to-Ceiling Recessed Curtain-Wall Reflective Glass Core
  const coreW = Math.max(2.0, w - recess * 2);
  const coreD = Math.max(2.0, d - recess * 2);
  const glassCore = new THREE.Mesh(new THREE.BoxGeometry(coreW, shaftH - 0.15, coreD), glassMat);
  glassCore.position.y = baseY + shaftH / 2;
  glassCore.castShadow = true;
  g.add(glassCore);

  // 2. Scattered Warm-Glowing Interior Rooms behind Glass (1 batched InstancedMesh!)
  const litBoxes = [];
  const bayW = coreW / numX;
  const bayD = coreD / numZ;
  for (let s = 0; s < stories; s++) {
    const sy = baseY + (s + 0.5) * storyH;
    // Deterministic scattered evening occupancy (~38% of bays glow warmly!)
    for (let ix = 0; ix < numX; ix++) {
      if (((s * 13 + ix * 7 + seed) % 5) <= 1) {
        const lx = -coreW / 2 + (ix + 0.5) * bayW;
        const side = ((s + ix + seed) % 2 === 0) ? 1 : -1;
        litBoxes.push({
          x: lx,
          y: sy,
          z: side * (coreD / 2 - 0.32),
          w: bayW * 0.76,
          h: storyH * 0.74,
          d: 0.72,
        });
      }
    }
    for (let iz = 1; iz < numZ - 1; iz++) {
      if (((s * 11 + iz * 9 + seed) % 5) === 0) {
        const lz = -coreD / 2 + (iz + 0.5) * bayD;
        const side = ((s + iz + seed) % 2 === 0) ? 1 : -1;
        litBoxes.push({
          x: side * (coreW / 2 - 0.32),
          y: sy,
          z: lz,
          w: 0.72,
          h: storyH * 0.74,
          d: bayD * 0.76,
        });
      }
    }
  }
  const litInst = createBatchedBoxInstances(litBoxes, litWindowMat);
  if (litInst) g.add(litInst);

  // 3. Full-Height Primary Brick/Limestone Vertical Framing Piers & Secondary Metal Panels
  const primaryBoxes = [];
  const secondaryBoxes = [];
  const mullionBoxes = [];

  for (let i = 0; i <= numX; i++) {
    const px = -w / 2 + (i / numX) * w;
    const isCorner = i === 0 || i === numX;
    const isMajorBrickPier = isCorner || i % 2 === 0;
    const pw = isCorner ? 1.05 : 0.68;
    for (const sz of [-1, 1]) {
      const targetArr = isMajorBrickPier ? secondaryBoxes : primaryBoxes;
      targetArr.push({
        x: px,
        y: baseY + shaftH / 2,
        z: sz * (d / 2 - recess * 0.45),
        w: pw,
        h: shaftH,
        d: recess + 0.08,
      });
      if (i < numX) {
        const midX = px + (w / numX) * 0.5;
        mullionBoxes.push({
          x: midX,
          y: baseY + shaftH / 2,
          z: sz * (coreD / 2 + 0.05),
          w: 0.1,
          h: shaftH,
          d: 0.14,
        });
      }
    }
  }

  for (let j = 0; j <= numZ; j++) {
    const pz = -d / 2 + (j / numZ) * d;
    const isCorner = j === 0 || j === numZ;
    const isMajorBrickPier = j % 2 === 0;
    if (!isCorner) {
      for (const sx of [-1, 1]) {
        const targetArr = isMajorBrickPier ? secondaryBoxes : primaryBoxes;
        targetArr.push({
          x: sx * (w / 2 - recess * 0.45),
          y: baseY + shaftH / 2,
          z: pz,
          w: recess + 0.08,
          h: shaftH,
          d: 0.68,
        });
      }
    }
    if (j < numZ) {
      const midZ = pz + (d / numZ) * 0.5;
      for (const sx of [-1, 1]) {
        mullionBoxes.push({
          x: sx * (coreW / 2 + 0.05),
          y: baseY + shaftH / 2,
          z: midZ,
          w: 0.14,
          h: shaftH,
          d: 0.1,
        });
      }
    }
  }

  // Horizontal Floor Spandrel Bands across every story
  for (let s = 0; s <= stories; s++) {
    const sy = baseY + s * storyH;
    const isAccentBand = s === stories || s % 3 === 0;
    const bandH = s === stories ? 0.78 : 0.48;
    (isAccentBand ? secondaryBoxes : primaryBoxes).push({
      x: 0,
      y: sy,
      z: 0,
      w: w + 0.1,
      h: bandH,
      d: d + 0.1,
    });
  }

  // 4. Stacked Projecting Balconies & Recessed Corner Balcony Loggias (Batched!)
  const balcSlabBoxes = [];
  const balcGlassBoxes = [];

  if (balconyStyle !== 'none') {
    for (let s = 1; s < stories; s++) {
      const fy = baseY + s * storyH;

      // Projecting stacked balcony columns on North/South faces
      if (balconyStyle === 'projecting' || balconyStyle === 'mixed') {
        for (let ix = 1; ix < numX - 1; ix += 2) {
          const bx = -w / 2 + (ix + 0.5) * (w / numX);
          const bw = Math.min(3.8, (w / numX) * 0.84);
          const proj = 1.18;
          for (const sz of [-1, 1]) {
            balcSlabBoxes.push({
              x: bx,
              y: fy + 0.12,
              z: sz * (d / 2 + proj * 0.48),
              w: bw,
              h: 0.24,
              d: proj,
            });
            balcGlassBoxes.push({
              x: bx,
              y: fy + 0.68,
              z: sz * (d / 2 + proj - 0.06),
              w: bw,
              h: 0.92,
              d: 0.08,
            });
            mullionBoxes.push({
              x: bx,
              y: fy + 1.16,
              z: sz * (d / 2 + proj - 0.06),
              w: bw + 0.06,
              h: 0.07,
              d: 0.11,
            });
          }
        }
      }

      // Sleek Corner Balconies wrapping the building corners
      if (balconyStyle === 'corner_recessed' || balconyStyle === 'mixed') {
        const cw = Math.min(3.6, (w / numX) * 0.95);
        const cd = Math.min(3.6, (d / numZ) * 0.95);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            if ((sx + sz + s) % 2 !== 0 && balconyStyle === 'mixed') continue;
            const cx = sx * (w / 2 - cw * 0.48 + 0.38);
            const cz = sz * (d / 2 - cd * 0.48 + 0.38);
            balcSlabBoxes.push({
              x: cx,
              y: fy + 0.12,
              z: cz,
              w: cw + 0.72,
              h: 0.24,
              d: cd + 0.72,
            });
            balcGlassBoxes.push({
              x: cx,
              y: fy + 0.68,
              z: sz * (d / 2 + 0.7),
              w: cw + 0.68,
              h: 0.92,
              d: 0.08,
            });
            balcGlassBoxes.push({
              x: sx * (w / 2 + 0.7),
              y: fy + 0.68,
              z: cz,
              w: 0.08,
              h: 0.92,
              d: cd + 0.68,
            });
          }
        }
      }
    }
  }

  const pInst = createBatchedBoxInstances(primaryBoxes, primaryMat, { castShadow: true, receiveShadow: true });
  const sInst = createBatchedBoxInstances(secondaryBoxes, secondaryMat, { castShadow: true, receiveShadow: true });
  const mInst = createBatchedBoxInstances(mullionBoxes, mullionMat);
  const bsInst = createBatchedBoxInstances(balcSlabBoxes, balconyDeckMat, { castShadow: true });
  const bgInst = createBatchedBoxInstances(balcGlassBoxes, balconyGlassMat);

  if (pInst) g.add(pInst);
  if (sInst) g.add(sInst);
  if (mInst) g.add(mInst);
  if (bsInst) g.add(bsInst);
  if (bgInst) g.add(bgInst);

  return g;
}

/**
 * Builds a stepped upper rooftop amenity terrace, glowing sky-lounge pavilion / pergola,
 * perimeter glass windbreak, and architectural mechanical penthouse with HVAC chillers.
 */
export function buildHighRiseRooftopCrown3D({
  w,
  d,
  baseY,
  penthouseH = 4.2,
  wallMat = ARCH_MATS.charcoalMetal,
  trimMat = ARCH_MATS.limestoneLight,
  glowMat = ARCH_MATS.warmWindowGlass,
  hasSkyTerrace = true,
} = {}) {
  const g = new THREE.Group();

  // Roof deck membrane + perimeter parapet / translucent glass terrace windscreen
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w, 0.34, d), ARCH_MATS.roofMembrane);
  deck.position.y = baseY + 0.17;
  g.add(deck);

  const railBoxes = [
    { x: 0, y: baseY + 0.85, z: d / 2 - 0.12, w: w - 0.2, h: 1.05, d: 0.1 },
    { x: 0, y: baseY + 0.85, z: -d / 2 + 0.12, w: w - 0.2, h: 1.05, d: 0.1 },
    { x: w / 2 - 0.12, y: baseY + 0.85, z: 0, w: 0.1, h: 1.05, d: d - 0.2 },
    { x: -w / 2 + 0.12, y: baseY + 0.85, z: 0, w: 0.1, h: 1.05, d: d - 0.2 },
  ];
  const railInst = createBatchedBoxInstances(railBoxes, ARCH_MATS.balconyGlass);
  if (railInst) g.add(railInst);

  // Stepped Mechanical & Sky-Lounge Penthouse (offset toward rear/center)
  const pw = w * 0.54;
  const pd = d * 0.52;
  const pzOff = hasSkyTerrace ? -d * 0.14 : 0;
  const pentBody = new THREE.Mesh(new THREE.BoxGeometry(pw, penthouseH, pd), wallMat);
  pentBody.position.set(0, baseY + 0.3 + penthouseH / 2, pzOff);
  pentBody.castShadow = true;
  g.add(pentBody);

  // Glowing Architectural Crown Clerestory Light Band around Penthouse
  const crownGlow = new THREE.Mesh(
    new THREE.BoxGeometry(pw + 0.22, 0.68, pd + 0.22),
    glowMat
  );
  crownGlow.position.set(0, baseY + penthouseH - 0.35, pzOff);
  g.add(crownGlow);

  const pentCap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.85, 0.38, pd + 0.85), trimMat);
  pentCap.position.set(0, baseY + 0.3 + penthouseH + 0.18, pzOff);
  pentCap.castShadow = true;
  g.add(pentCap);

  // Twin Rooftop Chiller / Fan Units atop Mechanical Penthouse
  for (const fx of [-pw * 0.24, pw * 0.24]) {
    const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 2.0), ARCH_MATS.steelMullion);
    hvac.position.set(fx, baseY + penthouseH + 1.0, pzOff);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.32, 10), ARCH_MATS.darkIron);
    fan.position.set(fx, baseY + penthouseH + 1.78, pzOff);
    g.add(hvac, fan);
  }

  // Front Rooftop Amenity Sky-Terrace Pergola, Planters & Glowing Fire-Lounge!
  if (hasSkyTerrace) {
    const terraceZ = d * 0.24;
    const tw = Math.min(w * 0.68, 14.0);
    const td = Math.min(d * 0.34, 6.4);

    const woodDeck = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.16, td), ARCH_MATS.mahoganyWood);
    woodDeck.position.set(0, baseY + 0.4, terraceZ);
    g.add(woodDeck);

    // Illuminated Metal Pergola Trellis + Warm Lantern Strip
    const pergolaBoxes = [];
    for (const px of [-tw * 0.44, 0, tw * 0.44]) {
      for (const pz of [terraceZ - td * 0.4, terraceZ + td * 0.4]) {
        pergolaBoxes.push({ x: px, y: baseY + 1.85, z: pz, w: 0.22, h: 2.8, d: 0.22 });
      }
    }
    for (let lx = -tw * 0.44; lx <= tw * 0.45; lx += Math.max(1.2, tw / 7)) {
      pergolaBoxes.push({ x: lx, y: baseY + 3.25, z: terraceZ, w: 0.16, h: 0.2, d: td * 0.92 });
    }
    const pergInst = createBatchedBoxInstances(pergolaBoxes, ARCH_MATS.darkIron, { castShadow: true });
    if (pergInst) g.add(pergInst);

    const terraceGlowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(tw * 0.84, 0.14, td * 0.68),
      glowMat
    );
    terraceGlowStrip.position.set(0, baseY + 3.12, terraceZ);
    g.add(terraceGlowStrip);

    // Glowing Rooftop Fire-Pit Table
    const fireBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.62, 1.2), ARCH_MATS.graniteDark);
    fireBase.position.set(0, baseY + 0.75, terraceZ);
    const fireFlame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.45), glowMat);
    fireFlame.position.set(0, baseY + 1.12, terraceZ);
    g.add(fireBase, fireFlame);
  }

  return g;
}
