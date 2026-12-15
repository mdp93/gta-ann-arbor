import * as THREE from 'three';

// Diverse realistic skin tones
export const SKIN_TONES = [
  '#f6d2b8',
  '#ecc09c',
  '#dfa67b',
  '#c6885c',
  '#9f643d',
  '#6e4228',
];

export const HAIR_COLORS = [
  0x181512, // Jet black
  0x3b2618, // Dark espresso brown
  0x6b4428, // Chestnut brown
  0xb5894a, // Golden blonde
  0x8c3b24, // Auburn
  0x9ca3af, // Silver / professor gray
];

// Shared unit geometries (allocated ONCE for 60fps performance across 90+ characters!)
const GEOM = {
  pelvis:      new THREE.CylinderGeometry(0.19, 0.17, 0.22, 12),
  torsoLower:  new THREE.CylinderGeometry(0.21, 0.185, 0.38, 14),
  torsoChest:  new THREE.CylinderGeometry(0.245, 0.21, 0.44, 14),
  shoulderCap: new THREE.SphereGeometry(0.105, 10, 8),
  neck:        new THREE.CylinderGeometry(0.072, 0.082, 0.14, 10),
  head:        new THREE.SphereGeometry(0.185, 16, 14),
  ear:         new THREE.SphereGeometry(0.036, 8, 6),
  nose:        new THREE.ConeGeometry(0.026, 0.065, 6),

  // 2-segment legs
  thigh:       new THREE.CylinderGeometry(0.105, 0.082, 0.43, 10),
  kneeJoint:   new THREE.SphereGeometry(0.078, 8, 8),
  shin:        new THREE.CylinderGeometry(0.078, 0.062, 0.41, 10),
  shoeUpper:   new THREE.BoxGeometry(0.15, 0.095, 0.29),
  shoeSole:    new THREE.BoxGeometry(0.16, 0.038, 0.305),

  // 2-segment arms
  upperArm:    new THREE.CylinderGeometry(0.078, 0.066, 0.33, 10),
  elbowJoint:  new THREE.SphereGeometry(0.062, 8, 8),
  forearm:     new THREE.CylinderGeometry(0.064, 0.052, 0.31, 10),
  hand:        new THREE.SphereGeometry(0.056, 8, 8),

  // Clothing details & accessories
  hoodCollar:  new THREE.CylinderGeometry(0.155, 0.19, 0.11, 12),
  badgePatch:  new THREE.PlaneGeometry(0.15, 0.15),
  fullPatch:   new THREE.PlaneGeometry(0.26, 0.22),
  jacketLapel: new THREE.BoxGeometry(0.05, 0.42, 0.03),

  // Hair & Headwear
  capDome:     new THREE.SphereGeometry(0.196, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
  capVisor:    new THREE.BoxGeometry(0.23, 0.025, 0.17),
  beanieDome:  new THREE.SphereGeometry(0.198, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
  beanieCuff:  new THREE.CylinderGeometry(0.198, 0.198, 0.075, 14),
  beaniePom:   new THREE.SphereGeometry(0.055, 8, 8),
  hairShort:   new THREE.SphereGeometry(0.194, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
  hairBun:     new THREE.SphereGeometry(0.085, 10, 8),
  hairLongBack:new THREE.BoxGeometry(0.28, 0.28, 0.11),
  shakoHat:    new THREE.CylinderGeometry(0.19, 0.18, 0.24, 14),
  shakoPlume:  new THREE.CylinderGeometry(0.02, 0.05, 0.22, 8),
  glassesRim:  new THREE.BoxGeometry(0.09, 0.055, 0.02),
  headphoneCup:new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10),

  // Backpacks & Props
  backpackMain:new THREE.BoxGeometry(0.32, 0.40, 0.17),
  backpackPkt: new THREE.BoxGeometry(0.26, 0.20, 0.06),
  strap:       new THREE.BoxGeometry(0.055, 0.40, 0.28),
  coffeeCup:   new THREE.CylinderGeometry(0.045, 0.034, 0.13, 10),
  coffeeLid:   new THREE.CylinderGeometry(0.048, 0.048, 0.022, 10),
  phone:       new THREE.BoxGeometry(0.065, 0.012, 0.12),
  bookBag:     new THREE.BoxGeometry(0.08, 0.28, 0.36),
  toteBag:     new THREE.BoxGeometry(0.12, 0.30, 0.26),
  skateboard:  new THREE.BoxGeometry(0.24, 0.03, 0.78),
  skateWheel:  new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8),
  brassHorn:   new THREE.ConeGeometry(0.16, 0.42, 12),
};

// Cached procedural face, fabric & Block 'M' emblem textures
const faceTexCache = new Map();
function getFaceTexture(skinHex, expression = 'neutral') {
  const key = `${skinHex}_${expression}`;
  if (faceTexCache.has(key)) return faceTexCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Base skin wrap (Equirectangular sphere UV: front of face when facing +Z is at U = 0.25 or U = 0.5 depending on SphereGeometry!
  // Wait: let's verify Three.js SphereGeometry UV mapping!!
  // In Three.js SphereGeometry(r, wSeg, hSeg):
  // phi goes 0..2*PI: x = -r * cos(phi) * sin(theta), z = r * sin(phi) * sin(theta).
  // At +Z (x = 0, z = +r): cos(phi) = 0, sin(phi) = +1 -> phi = PI / 2 -> u = (PI/2) / (2*PI) = 0.25!!
  // AND if we rotate head mesh by head.rotation.y = -Math.PI / 2 (so u = 0.5 faces +Z!), let's verify:
  // At u = 0.5 (phi = PI): x = -r * (-1) = +r, z = 0 (+X). Rotating +X by -PI/2 around Y maps (+1, 0, 0) -> (0, 0, +1) = +Z!!
  // YES!! Setting head.rotation.y = -Math.PI / 2 puts UV center (u = 0.5, v = 0.5, pixel x = 128, y = 128) DEAD-CENTER ON THE +Z FRONT OF THE FACE!!
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle cheek warmth & jawline shading
  ctx.fillStyle = 'rgba(185, 95, 75, 0.14)';
  ctx.fillRect(96, 132, 20, 14);
  ctx.fillRect(140, 132, 20, 14);

  // Eyebrows
  ctx.fillStyle = '#231812';
  ctx.fillRect(101, 106, 17, 4);
  ctx.fillRect(138, 106, 17, 4);

  // Eyes (sclera + iris + dark pupil)
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(103, 115, 14, 9);
  ctx.fillRect(139, 115, 14, 9);

  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(107, 116, 7, 7);
  ctx.fillRect(143, 116, 7, 7);

  ctx.fillStyle = '#090b10';
  ctx.fillRect(109, 118, 4, 4);
  ctx.fillRect(145, 118, 4, 4);

  // Mouth / natural expression
  ctx.fillStyle = 'rgba(110, 48, 44, 0.78)';
  if (expression === 'smile') {
    ctx.fillRect(117, 152, 22, 4);
    ctx.fillRect(114, 150, 4, 3);
    ctx.fillRect(138, 150, 4, 3);
  } else {
    ctx.fillRect(118, 152, 20, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTexCache.set(key, tex);
  return tex;
}

let blockMPatchMat = null;
function getBlockMPatchMat() {
  if (blockMPatchMat) return blockMPatchMat;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#ffcb05';
  ctx.font = '900 96px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#00274c';
  ctx.lineWidth = 8;
  ctx.strokeText('M', 64, 68);
  ctx.fillText('M', 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  blockMPatchMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  return blockMPatchMat;
}

const matCache = new Map();
function getStdMat(hex, roughness = 0.68, metalness = 0.06) {
  const key = `${hex}_${roughness}_${metalness}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness, metalness }));
  }
  return matCache.get(key);
}

/**
 * Builds a realistic, multi-jointed 3D human character with knees, elbows, neck, facial features,
 * varied hairstyles/hats, sneakers, and UM / Ann Arbor outfits & props.
 */
export function buildRealisticCharacter({
  archetype = 'um_student', // 'player' | 'um_student' | 'varsity' | 'professor' | 'medic' | 'marching_band' | 'jogger' | 'skater' | 'townie' | 'rival' | 'cop' | 'hacker'
  shirtColor = 0x00274c,
  sleeveColor = null,
  trimColor = 0xffcb05,
  pantsColor = 0x1e293b,
  shoeColor = 0xf8fafc,
  skinHex = null,
  hairStyle = 'auto', // 'short' | 'long' | 'bun' | 'cap' | 'beanie' | 'shako' | 'cop_cap'
  hairColor = null,
  hasBackpack = false,
  backpackColor = 0x1f2937,
  hasGlasses = false,
  hasHeadphones = false,
  propType = 'none', // 'none' | 'coffee' | 'phone' | 'briefcase' | 'tote' | 'skateboard' | 'horn'
  heightScale = 1.0,
  buildScale = 1.0,
} = {}) {
  const group = new THREE.Group();
  group.scale.set(heightScale * buildScale, heightScale, heightScale * buildScale);

  const chosenSkin = skinHex || SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
  const chosenHairColor = hairColor ?? HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)];

  const skinMat = getStdMat(chosenSkin, 0.56, 0.04);
  const bodyShirtMat = getStdMat(shirtColor, 0.65, 0.06);
  const armSleeveMat = getStdMat(sleeveColor ?? shirtColor, 0.62, 0.08);
  const accentMat = getStdMat(trimColor, 0.5, 0.12);
  const pantsMat = getStdMat(pantsColor, 0.78, 0.04);
  const sneakerUpperMat = getStdMat(shoeColor, 0.52, 0.08);
  const sneakerSoleMat = getStdMat(0xf8fafc, 0.7, 0.02);
  const hairMat = getStdMat(chosenHairColor, 0.78, 0.05);
  const darkMetalMat = getStdMat(0x1e293b, 0.32, 0.78);
  const goldBrassMat = getStdMat(0xfbbf24, 0.22, 0.88);

  // Body root group allows natural vertical stride bounce!
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // 1. PELVIS & TWO-JOINT LEGS (Hip -> Thigh -> Knee -> Shin -> Two-Tone Sneaker!)
  const pelvis = new THREE.Mesh(GEOM.pelvis, pantsMat);
  pelvis.scale.set(1.06, 1, 0.78);
  pelvis.position.y = 0.92;
  bodyRoot.add(pelvis);

  const makeArticulatedLeg = (xOff) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(xOff, 0.90, 0);

    const thigh = new THREE.Mesh(GEOM.thigh, archetype === 'jogger' ? skinMat : pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hipPivot.add(thigh);

    // Jogger shorts cuff
    if (archetype === 'jogger') {
      const shortsLeg = new THREE.Mesh(GEOM.thigh, pantsMat);
      shortsLeg.scale.set(1.08, 0.52, 1.08);
      shortsLeg.position.y = -0.11;
      hipPivot.add(shortsLeg);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.43, 0);
    hipPivot.add(kneePivot);

    const kneeBall = new THREE.Mesh(GEOM.kneeJoint, archetype === 'jogger' ? skinMat : pantsMat);
    kneePivot.add(kneeBall);

    const shin = new THREE.Mesh(GEOM.shin, archetype === 'jogger' ? skinMat : pantsMat);
    shin.position.y = -0.205;
    shin.castShadow = true;
    kneePivot.add(shin);

    // Sculpted modern athletic sneaker
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.43, 0.055);
    const upper = new THREE.Mesh(GEOM.shoeUpper, sneakerUpperMat);
    upper.position.y = 0.03;
    shoeGroup.add(upper);
    const sole = new THREE.Mesh(GEOM.shoeSole, sneakerSoleMat);
    sole.position.y = -0.025;
    shoeGroup.add(sole);
    // Side sneaker accent stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.03, 0.14), accentMat);
    stripe.position.set(0, 0.035, 0.01);
    shoeGroup.add(stripe);
    kneePivot.add(shoeGroup);

    return { hipPivot, kneePivot };
  };

  const leftLeg = makeArticulatedLeg(-0.125);
  const rightLeg = makeArticulatedLeg(0.125);
  bodyRoot.add(leftLeg.hipPivot, rightLeg.hipPivot);

  // 2. ANATOMICAL TORSO, SHOULDERS & OUTFIT LAYERING
  const spineGroup = new THREE.Group();
  spineGroup.position.y = 0.98;
  bodyRoot.add(spineGroup);

  const lowerTorso = new THREE.Mesh(GEOM.torsoLower, bodyShirtMat);
  lowerTorso.scale.set(1.06, 1, 0.72);
  lowerTorso.position.y = 0.18;
  lowerTorso.castShadow = true;
  spineGroup.add(lowerTorso);

  const chest = new THREE.Mesh(GEOM.torsoChest, bodyShirtMat);
  chest.scale.set(1.12, 1, 0.74);
  chest.position.y = 0.48;
  chest.castShadow = true;
  spineGroup.add(chest);

  // Collar / Hood / Jacket Details by Archetype
  if (archetype === 'um_student' || archetype === 'player' || archetype === 'varsity' || archetype === 'skater' || archetype === 'hacker') {
    const hood = new THREE.Mesh(GEOM.hoodCollar, archetype === 'varsity' || archetype === 'player' ? accentMat : bodyShirtMat);
    hood.position.set(0, 0.71, -0.03);
    spineGroup.add(hood);

    // Block 'M' emblem on front of UM hoodies & varsity jackets!
    const isVarsity = archetype === 'varsity' || archetype === 'player';
    const patch = new THREE.Mesh(isVarsity ? GEOM.badgePatch : GEOM.fullPatch, getBlockMPatchMat());
    patch.position.set(isVarsity ? -0.10 : 0, 0.53, 0.188);
    spineGroup.add(patch);
  } else if (archetype === 'professor' || archetype === 'medic') {
    // Open blazer / white doctor lab-coat lapels over inner shirt!
    const innerColor = archetype === 'medic' ? 0x0284c7 : 0xe2e8f0;
    const innerFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.04), getStdMat(innerColor, 0.6));
    innerFront.position.set(0, 0.42, 0.172);
    spineGroup.add(innerFront);
    for (const sx of [-0.095, 0.095]) {
      const lapel = new THREE.Mesh(GEOM.jacketLapel, bodyShirtMat);
      lapel.position.set(sx, 0.48, 0.184);
      lapel.rotation.z = sx * 0.14;
      spineGroup.add(lapel);
    }
  } else if (archetype === 'marching_band') {
    // Maize cross-sash & gold shoulder epaulets!
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.37), accentMat);
    sash.position.set(0, 0.44, 0);
    sash.rotation.z = 0.48;
    spineGroup.add(sash);
  } else if (archetype === 'cop') {
    // Gold AAPD police badge on chest + utility belt
    const copBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 6), goldBrassMat);
    copBadge.rotation.x = Math.PI / 2;
    copBadge.position.set(-0.10, 0.55, 0.186);
    spineGroup.add(copBadge);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.07, 14), darkMetalMat);
    belt.scale.set(1.07, 1, 0.76);
    belt.position.y = 0.04;
    spineGroup.add(belt);
  }

  // 3D Student Backpack with Straps & Front Pocket!
  if (hasBackpack) {
    const bpMat = getStdMat(backpackColor, 0.75, 0.05);
    const pack = new THREE.Mesh(GEOM.backpackMain, bpMat);
    pack.position.set(0, 0.46, -0.24);
    pack.castShadow = true;
    spineGroup.add(pack);
    const pkt = new THREE.Mesh(GEOM.backpackPkt, bpMat);
    pkt.position.set(0, 0.38, -0.34);
    spineGroup.add(pkt);
    for (const sx of [-0.12, 0.12]) {
      const strap = new THREE.Mesh(GEOM.strap, darkMetalMat);
      strap.position.set(sx, 0.49, -0.01);
      spineGroup.add(strap);
    }
  }

  // 3. NECK, REALISTIC SCULPTED HEAD, FACE, GLASSES & HAIRSTYLE / HAT
  const neck = new THREE.Mesh(GEOM.neck, skinMat);
  neck.position.y = 0.75;
  spineGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.94;
  spineGroup.add(headGroup);

  const faceMat = new THREE.MeshStandardMaterial({
    map: getFaceTexture(chosenSkin, Math.random() < 0.5 ? 'smile' : 'neutral'),
    roughness: 0.56,
    metalness: 0.03,
  });
  const headMesh = new THREE.Mesh(GEOM.head, faceMat);
  headMesh.scale.set(0.91, 1.05, 0.96);
  // Rotate -PI/2 so equirectangular UV center (u=0.5, v=0.5) faces straight forward (+Z)!
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // 3D Nose & Ears
  const nose = new THREE.Mesh(GEOM.nose, skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.01, 0.185);
  headGroup.add(nose);

  for (const sx of [-0.17, 0.17]) {
    const ear = new THREE.Mesh(GEOM.ear, skinMat);
    ear.scale.set(0.6, 1.1, 0.8);
    ear.position.set(sx, 0.0, -0.01);
    headGroup.add(ear);
  }

  // Eyeglasses (Professors, Medics, EECS students)
  if (hasGlasses) {
    for (const gx of [-0.062, 0.062]) {
      const rim = new THREE.Mesh(GEOM.glassesRim, darkMetalMat);
      rim.position.set(gx, 0.025, 0.176);
      headGroup.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.014, 0.02), darkMetalMat);
    bridge.position.set(0, 0.032, 0.18);
    headGroup.add(bridge);
  }

  // Over-ear Studio Headphones
  if (hasHeadphones) {
    for (const hx of [-0.185, 0.185]) {
      const cup = new THREE.Mesh(GEOM.headphoneCup, darkMetalMat);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(hx, 0.01, 0);
      headGroup.add(cup);
    }
  }

  // Diverse Hairstyles & UM / A2 Headwear
  let resolvedHair = hairStyle;
  if (resolvedHair === 'auto') {
    const styles = ['short', 'long', 'bun', 'cap', 'beanie'];
    resolvedHair = styles[Math.floor(Math.random() * styles.length)];
  }

  if (resolvedHair === 'cap' || resolvedHair === 'cop_cap') {
    const capMat = resolvedHair === 'cop_cap' ? getStdMat(0x0f172a, 0.5) : getStdMat(0x00274c, 0.55);
    const billMat = resolvedHair === 'cop_cap' ? darkMetalMat : accentMat;
    const dome = new THREE.Mesh(GEOM.capDome, capMat);
    dome.scale.set(0.93, 1.02, 0.98);
    dome.position.y = 0.03;
    headGroup.add(dome);
    const visor = new THREE.Mesh(GEOM.capVisor, billMat);
    visor.position.set(0, 0.045, 0.19);
    visor.rotation.x = 0.1;
    headGroup.add(visor);
  } else if (resolvedHair === 'beanie') {
    const beanieMat = getStdMat(Math.random() < 0.65 ? 0x00274c : 0x991b1b, 0.85);
    const bDome = new THREE.Mesh(GEOM.beanieDome, beanieMat);
    bDome.scale.set(0.94, 1.05, 0.98);
    bDome.position.y = 0.035;
    headGroup.add(bDome);
    const cuff = new THREE.Mesh(GEOM.beanieCuff, accentMat);
    cuff.scale.set(0.94, 1, 0.98);
    cuff.position.y = 0.065;
    headGroup.add(cuff);
    const pom = new THREE.Mesh(GEOM.beaniePom, accentMat);
    pom.position.y = 0.24;
    headGroup.add(pom);
  } else if (resolvedHair === 'shako') {
    // Michigan Marching Band Tall Shako Hat + Plume!
    const shako = new THREE.Mesh(GEOM.shakoHat, getStdMat(0x00274c, 0.5));
    shako.position.y = 0.18;
    headGroup.add(shako);
    const visor = new THREE.Mesh(GEOM.capVisor, darkMetalMat);
    visor.position.set(0, 0.07, 0.18);
    headGroup.add(visor);
    const plume = new THREE.Mesh(GEOM.shakoPlume, getStdMat(0xffcb05, 0.6));
    plume.position.set(0, 0.38, 0.13);
    headGroup.add(plume);
  } else if (resolvedHair === 'winged_helmet') {
    // Iconic Michigan Wolverines Maize-and-Blue Winged Football Helmet + Steel Facemask!
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 12), getStdMat(0x00274c, 0.24, 0.45));
    shell.scale.set(0.96, 1.08, 1.05);
    shell.position.set(0, 0.03, -0.01);
    headGroup.add(shell);
    const centerWing = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.34), getStdMat(0xffcb05, 0.28, 0.35));
    centerWing.position.set(0, 0.13, 0.01);
    headGroup.add(centerWing);
    for (const sx of [-1, 1]) {
      const browWing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.12), getStdMat(0xffcb05, 0.28, 0.35));
      browWing.position.set(sx * 0.11, 0.12, 0.14);
      browWing.rotation.y = -sx * 0.4;
      headGroup.add(browWing);
    }
    const maskBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.1), darkMetalMat);
    maskBar1.position.set(0, -0.04, 0.18);
    const maskBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.1), darkMetalMat);
    maskBar2.position.set(0, -0.09, 0.175);
    headGroup.add(maskBar1, maskBar2);
  } else {
    // Sculpted 3D Hair ('short', 'long', 'bun')
    const crown = new THREE.Mesh(GEOM.hairShort, hairMat);
    crown.scale.set(0.95, 1.06, 1.0);
    crown.position.set(0, 0.03, -0.015);
    crown.rotation.x = -0.14;
    headGroup.add(crown);

    if (resolvedHair === 'long') {
      const backHair = new THREE.Mesh(GEOM.hairLongBack, hairMat);
      backHair.position.set(0, -0.08, -0.14);
      headGroup.add(backHair);
    } else if (resolvedHair === 'bun') {
      const bun = new THREE.Mesh(GEOM.hairBun, hairMat);
      bun.position.set(0, 0.14, -0.18);
      headGroup.add(bun);
    }
  }

  // 4. TWO-JOINT ARTICULATED ARMS (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand + Props/Weapons!)
  const makeArticulatedArm = (xOff) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(xOff, 0.64, 0);

    const deltoid = new THREE.Mesh(GEOM.shoulderCap, armSleeveMat);
    shoulderPivot.add(deltoid);

    const upper = new THREE.Mesh(GEOM.upperArm, armSleeveMat);
    upper.position.y = -0.165;
    upper.castShadow = true;
    shoulderPivot.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.33, 0);
    shoulderPivot.add(elbowPivot);

    const elbowBall = new THREE.Mesh(GEOM.elbowJoint, archetype === 'jogger' ? skinMat : armSleeveMat);
    elbowPivot.add(elbowBall);

    const fore = new THREE.Mesh(GEOM.forearm, archetype === 'jogger' ? skinMat : armSleeveMat);
    fore.position.y = -0.155;
    elbowPivot.add(fore);

    const hand = new THREE.Mesh(GEOM.hand, skinMat);
    hand.position.y = -0.33;
    elbowPivot.add(hand);

    return { shoulderPivot, elbowPivot, hand };
  };

  const leftArm = makeArticulatedArm(-0.31);
  const rightArm = makeArticulatedArm(0.31);
  spineGroup.add(leftArm.shoulderPivot, rightArm.shoulderPivot);

  // Handheld Campus Props (Iced Coffee, Smartphone, Briefcase, Zingerman's Tote, Brass Horn, Skateboard)
  let carriedPropMode = 'none';
  if (propType === 'coffee') {
    const cup = new THREE.Group();
    const body = new THREE.Mesh(GEOM.coffeeCup, getStdMat(0xf8fafc, 0.4));
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.039, 0.06, 10), getStdMat(0xb45309, 0.8));
    const lid = new THREE.Mesh(GEOM.coffeeLid, getStdMat(0x166534, 0.4));
    lid.position.y = 0.07;
    cup.add(body, sleeve, lid);
    cup.position.set(0, -0.34, 0.08);
    cup.rotation.x = Math.PI / 2;
    rightArm.elbowPivot.add(cup);
    carriedPropMode = 'carry_front';
  } else if (propType === 'phone') {
    const ph = new THREE.Mesh(GEOM.phone, darkMetalMat);
    ph.position.set(0, -0.34, 0.08);
    rightArm.elbowPivot.add(ph);
    carriedPropMode = 'phone';
  } else if (propType === 'briefcase') {
    const bag = new THREE.Mesh(GEOM.bookBag, getStdMat(0x5c3a21, 0.65));
    bag.position.set(0.05, -0.46, 0);
    rightArm.elbowPivot.add(bag);
  } else if (propType === 'tote') {
    const tote = new THREE.Mesh(GEOM.toteBag, getStdMat(0xd97706, 0.8));
    tote.position.set(0.06, -0.46, 0);
    leftArm.elbowPivot.add(tote);
  } else if (propType === 'horn') {
    const horn = new THREE.Mesh(GEOM.brassHorn, goldBrassMat);
    horn.position.set(-0.08, -0.32, 0.18);
    horn.rotation.x = -Math.PI / 2;
    rightArm.elbowPivot.add(horn);
    carriedPropMode = 'horn';
  } else if (propType === 'skateboard') {
    const boardGroup = new THREE.Group();
    const deck = new THREE.Mesh(GEOM.skateboard, getStdMat(0x00274c, 0.6));
    deck.position.y = 0.06;
    boardGroup.add(deck);
    for (const wz of [-0.24, 0.24]) {
      const axle = new THREE.Mesh(GEOM.skateWheel, getStdMat(0xffcb05, 0.5));
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.035, wz);
      boardGroup.add(axle);
    }
    group.add(boardGroup);
    carriedPropMode = 'skateboard';
  }

  // Detailed 3D Weapon Attachment Node on Right Forearm/Hand
  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.01, -0.34, 0.16);
  weaponGroup.visible = false;
  rightArm.elbowPivot.add(weaponGroup);

  // Default SMG / Pistol visual for armed NPCs; player swaps 3D weapon sub-meshes dynamically!
  const smgBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.52), darkMetalMat);
  const smgMag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.08), accentMat);
  smgMag.position.set(0, -0.12, 0.05);
  weaponGroup.add(smgBody, smgMag);

  // 9mm Pistol sub-mesh
  const pistolGroup = new THREE.Group();
  const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.085, 0.28), getStdMat(0xcbd5e1, 0.25, 0.82));
  pSlide.position.set(0, 0.03, 0.08);
  const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.15, 0.075), darkMetalMat);
  pGrip.position.set(0, -0.06, -0.02);
  pGrip.rotation.x = -0.2;
  pistolGroup.add(pSlide, pGrip);
  pistolGroup.visible = false;
  weaponGroup.add(pistolGroup);

  // Sawed-Off / Pump Shotgun sub-mesh
  const shotgunGroup = new THREE.Group();
  const sgStock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.34), getStdMat(0x7c2d12, 0.65));
  sgStock.position.set(0, -0.02, -0.08);
  sgStock.rotation.x = -0.14;
  const sgBarrels = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.065, 0.62), darkMetalMat);
  sgBarrels.position.set(0, 0.03, 0.34);
  const sgPump = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.075, 0.22), getStdMat(0x92400e, 0.65));
  sgPump.position.set(0, -0.015, 0.30);
  shotgunGroup.add(sgStock, sgBarrels, sgPump);
  shotgunGroup.visible = false;
  weaponGroup.add(shotgunGroup);

  // Assault Carbine (M4) sub-mesh
  const rifleGroup = new THREE.Group();
  const rfReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.13, 0.56), darkMetalMat);
  rfReceiver.position.set(0, 0.02, 0.12);
  const rfBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.42, 8), darkMetalMat);
  rfBarrel.rotation.x = Math.PI / 2;
  rfBarrel.position.set(0, 0.04, 0.54);
  const rfMag = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.22, 0.085), getStdMat(0x334155, 0.45, 0.5));
  rfMag.position.set(0, -0.12, 0.16);
  rfMag.rotation.x = 0.22;
  const rfOptic = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.12), accentMat);
  rfOptic.position.set(0, 0.11, 0.12);
  rifleGroup.add(rfReceiver, rfBarrel, rfMag, rfOptic);
  rifleGroup.visible = false;
  weaponGroup.add(rifleGroup);

  // Hockey Stick sub-mesh (for player 'stick' mode)
  const hockeyGroup = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 8), getStdMat(0xd97706, 0.5));
  shaft.rotation.x = Math.PI / 2.4;
  shaft.position.set(0, -0.1, 0.45);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.34), getStdMat(0x111827, 0.6));
  blade.position.set(0, -0.34, 1.05);
  hockeyGroup.add(shaft, blade);
  hockeyGroup.visible = false;
  weaponGroup.add(hockeyGroup);

  // Rocket Launcher sub-mesh
  const launcherTube = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.96, 12), getStdMat(0x00274c, 0.4, 0.5));
  launcherTube.rotation.x = Math.PI / 2;
  launcherTube.position.set(0.02, 0.06, 0.22);
  launcherTube.visible = false;
  weaponGroup.add(launcherTube);

  return {
    group,
    bodyRoot,
    spineGroup,
    headGroup,
    // Keep legL/legR & armL/armR references + knee/elbow joints for full biomechanical animation!
    legL: leftLeg.hipPivot,
    legR: rightLeg.hipPivot,
    kneeL: leftLeg.kneePivot,
    kneeR: rightLeg.kneePivot,
    armL: leftArm.shoulderPivot,
    armR: rightArm.shoulderPivot,
    elbowL: leftArm.elbowPivot,
    elbowR: rightArm.elbowPivot,
    weaponProp: weaponGroup,
    weaponVisuals: { smgBody, smgMag, pistolGroup, shotgunGroup, rifleGroup, hockeyGroup, launcherTube },
    carriedPropMode,
  };
}

/**
 * Applies realistic human biomechanical walk / jog / sprint / idle / skate animation to a character rig!
 * Note in Three.js (+Z forward):
 * - hip.rotation.x < 0 swings leg FORWARD (+Z); hip.rotation.x > 0 swings leg BACKWARD (-Z)
 * - knee.rotation.x >= 0 bends shin BACKWARD (-Z) naturally
 * - elbow.rotation.x <= 0 bends forearm FORWARD/UP (+Z) naturally
 */
export function animateCharacterRig(rig, {
  walkCycle = 0,
  speed = 0,
  isSprinting = false,
  isArmed = false,
  attackOverride = false,
  idleTime = 0,
  isTalking = false,
  isWaving = false,
}) {
  if (rig.carriedPropMode === 'skateboard' && speed > 0.3) {
    // Skateboarder stance: sideways torso twist, bent knees on deck, occasional push!
    rig.spineGroup.rotation.y = 0.55;
    rig.legL.rotation.x = -0.15;
    rig.kneeL.rotation.x = 0.28;
    const push = Math.sin(walkCycle * 0.6);
    rig.legR.rotation.x = push > 0.3 ? push * 0.45 : 0.12;
    rig.kneeR.rotation.x = 0.25;
    rig.armL.rotation.x = -0.25;
    rig.armR.rotation.x = 0.2;
    rig.elbowL.rotation.x = -0.45;
    rig.elbowR.rotation.x = -0.45;
    rig.bodyRoot.position.y = 0.05;
    return;
  }

  if (speed > 0.25) {
    const strideAmp = isSprinting ? 0.78 : Math.min(0.62, 0.24 + speed * 0.055);
    const kneeAmp = isSprinting ? 0.95 : 0.62;
    const s = Math.sin(walkCycle);
    const c = Math.cos(walkCycle);

    // Legs swing opposite each other
    rig.legL.rotation.x = s * strideAmp;
    rig.legR.rotation.x = -s * strideAmp;

    // Knees bend backward (>= 0!) during leg lift / recovery phase
    rig.kneeL.rotation.x = Math.max(0, c * 0.65 + 0.32) * kneeAmp;
    rig.kneeR.rotation.x = Math.max(0, -c * 0.65 + 0.32) * kneeAmp;

    // Subtle vertical stride bounce & natural spine counter-twist + forward sprint lean
    rig.bodyRoot.position.y = Math.abs(c) * (isSprinting ? 0.065 : 0.035);
    rig.spineGroup.rotation.y = s * 0.10;
    rig.spineGroup.rotation.x = isSprinting ? 0.14 : 0.03;

    // Left arm swings opposite left leg
    rig.armL.rotation.x = -s * strideAmp * 0.82;
    rig.elbowL.rotation.x = -0.22 - Math.max(0, s) * (isSprinting ? 0.65 : 0.32);

    // Right arm: either holding coffee/phone/horn, aiming weapon, or natural stride swing!
    if (!attackOverride) {
      if (isArmed) {
        rig.armR.rotation.x = -1.25;
        rig.elbowR.rotation.x = -0.22;
      } else if (rig.carriedPropMode === 'carry_front' || rig.carriedPropMode === 'phone') {
        rig.armR.rotation.x = -0.42 + s * 0.08;
        rig.elbowR.rotation.x = -1.15;
        if (rig.carriedPropMode === 'phone') rig.headGroup.rotation.x = 0.22;
      } else if (rig.carriedPropMode === 'horn') {
        rig.armR.rotation.x = -0.85;
        rig.elbowR.rotation.x = -1.05;
        rig.armL.rotation.x = -0.75;
        rig.elbowL.rotation.x = -0.95;
      } else {
        rig.armR.rotation.x = s * strideAmp * 0.82;
        rig.elbowR.rotation.x = -0.22 - Math.max(0, -s) * (isSprinting ? 0.65 : 0.32);
      }
    }
  } else {
    // Natural breathing / conversing / waving idle animation!
    rig.legL.rotation.x = 0;
    rig.legR.rotation.x = 0;
    rig.kneeL.rotation.x = 0.04;
    rig.kneeR.rotation.x = 0.04;
    rig.bodyRoot.position.y = 0;
    rig.spineGroup.rotation.x = 0;
    rig.spineGroup.rotation.y = Math.sin(idleTime * 1.3) * 0.05;
    rig.headGroup.rotation.y = isTalking ? Math.sin(idleTime * 2.2) * 0.22 : Math.sin(idleTime * 0.8) * 0.1;

    rig.armL.rotation.x = isTalking ? -0.25 + Math.sin(idleTime * 3.1) * 0.18 : 0;
    rig.elbowL.rotation.x = isTalking ? -0.65 : -0.14;

    if (!attackOverride) {
      if (isWaving) {
        rig.armR.rotation.x = -2.45;
        rig.armR.rotation.z = -0.25 + Math.sin(idleTime * 7) * 0.28;
        rig.elbowR.rotation.x = -0.35;
      } else if (isArmed) {
        rig.armR.rotation.x = -1.25;
        rig.elbowR.rotation.x = -0.2;
      } else if (rig.carriedPropMode === 'carry_front' || rig.carriedPropMode === 'phone') {
        rig.armR.rotation.x = -0.45;
        rig.elbowR.rotation.x = -1.2;
      } else if (isTalking) {
        rig.armR.rotation.x = -0.3 + Math.cos(idleTime * 2.7) * 0.2;
        rig.elbowR.rotation.x = -0.75;
      } else {
        rig.armR.rotation.x = 0;
        rig.armR.rotation.z = 0;
        rig.elbowR.rotation.x = -0.14;
      }
    }
  }
}
