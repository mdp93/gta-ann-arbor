import * as THREE from 'three';

// Fine tactile masonry & stone micro-grain textures (subtle surface material grain ONLY — zero painted 2D windows!)
const grainCache = new Map();

export function getMasonryMaterial(baseHex, mortarHex, {
  style = 'brick', // 'brick' | 'limestone' | 'terracotta' | 'concrete' | 'clapboard'
  roughness = 0.84,
  metalness = 0.05,
  repeatX = 2,
  repeatY = 2,
} = {}) {
  const key = `${baseHex}_${mortarHex}_${style}_${repeatX}_${repeatY}`;
  if (grainCache.has(key)) return grainCache.get(key);

  const S = 256;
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
  bCtx.fillStyle = '#d0d0d0';
  bCtx.fillRect(0, 0, S, S);
  // Base surface roughness (slightly smoother than mortar joints so faces catch glancing sun/PMREM light)
  const faceRough = style === 'limestone' ? '#c8c8c8' : style === 'clapboard' ? '#bdbdbd' : '#cfcfcf';
  rCtx.fillStyle = faceRough;
  rCtx.fillRect(0, 0, S, S);

  if (style === 'brick' || style === 'terracotta') {
    const rows = 16;
    const rh = S / rows;
    const bw = 32;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(r * rh);
      const off = (r % 2) * (bw / 2);
      for (let x = -bw; x < S + bw; x += bw) {
        // Subtle natural brick-to-brick tonal variation
        const shade = ((r * 17 + x * 7) % 5) - 2;
        if (shade !== 0) {
          ctx.fillStyle = shade > 0 ? 'rgba(255,235,215,0.06)' : 'rgba(20,10,5,0.08)';
          ctx.fillRect(x + off + 1, y + 1, bw - 2, rh - 2);
          rCtx.fillStyle = shade > 0 ? '#bfbfbf' : '#dcdcdc';
          rCtx.fillRect(x + off + 1, y + 1, bw - 2, rh - 2);
        }
        ctx.fillStyle = mortarHex;
        ctx.fillRect(x + off, y, 2, rh);
        bCtx.fillStyle = '#555555';
        bCtx.fillRect(x + off, y, 2, rh);
        rCtx.fillStyle = '#f5f5f5';
        rCtx.fillRect(x + off, y, 2, rh);
      }
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, y, S, 2);
      bCtx.fillStyle = '#555555';
      bCtx.fillRect(0, y, S, 2);
      rCtx.fillStyle = '#f5f5f5';
      rCtx.fillRect(0, y, S, 2);
    }
  } else if (style === 'limestone') {
    const rows = 8;
    const rh = S / rows;
    for (let r = 0; r < rows; r++) {
      const y = Math.round(r * rh);
      ctx.fillStyle = mortarHex;
      ctx.fillRect(0, y, S, 2);
      bCtx.fillStyle = '#7a7a7a';
      bCtx.fillRect(0, y, S, 2);
      rCtx.fillStyle = '#f2f2f2';
      rCtx.fillRect(0, y, S, 2);
      const bw = 64;
      const off = (r % 2) * 32;
      for (let x = off; x < S; x += bw) {
        ctx.fillRect(x, y, 2, rh);
        bCtx.fillRect(x, y, 2, rh);
        rCtx.fillRect(x, y, 2, rh);
      }
    }
  } else if (style === 'clapboard') {
    for (let y = 0; y < S; y += 14) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, y, S, 2);
      bCtx.fillStyle = '#606060';
      bCtx.fillRect(0, y, S, 3);
      rCtx.fillStyle = '#ececec';
      rCtx.fillRect(0, y, S, 3);
    }
  }

  // Fine mineral grain
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect((i * 79) % S, (i * 149) % S, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  if (map.repeat) map.repeat.set(Math.max(1, repeatX), Math.max(1, repeatY));
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  if (bumpMap.repeat) bumpMap.repeat.set(Math.max(1, repeatX), Math.max(1, repeatY));

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  if (roughnessMap.repeat) roughnessMap.repeat.set(Math.max(1, repeatX), Math.max(1, repeatY));

  const mat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.58,
    roughnessMap,
    roughness: Math.max(roughness, 0.92),
    metalness,
  });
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
  limestoneLight: new THREE.MeshStandardMaterial({ color: 0xe4ddd0, roughness: 0.68, metalness: 0.04 }),
  precastWhite: new THREE.MeshStandardMaterial({ color: 0xebe8e1, roughness: 0.58, metalness: 0.06 }),
  graniteDark: new THREE.MeshStandardMaterial({ color: 0x3b4049, roughness: 0.6, metalness: 0.18 }),
  slateRoof: new THREE.MeshStandardMaterial({ color: 0x222c3a, roughness: 0.66, metalness: 0.18 }),
  redTileRoof: new THREE.MeshStandardMaterial({ color: 0x8f3424, roughness: 0.65, metalness: 0.1 }),
  copperPatina: new THREE.MeshStandardMaterial({ color: 0x34967d, roughness: 0.42, metalness: 0.48 }),
  bronze: new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.36, metalness: 0.72 }),
  brassGold: new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.86 }),
  steelMullion: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.78 }),
  darkIron: new THREE.MeshStandardMaterial({ color: 0x171b24, roughness: 0.45, metalness: 0.68 }),
  mahoganyWood: new THREE.MeshStandardMaterial({ color: 0x4a2518, roughness: 0.58, metalness: 0.08 }),
  roofMembrane: new THREE.MeshStandardMaterial({ color: 0x2a303a, roughness: 0.9, metalness: 0.08 }),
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
