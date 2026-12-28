import * as THREE from 'three';
import { createTiledPbrMaterial } from './pbrTextures.js';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
} from './architecture3D.js';

const UM_RED_BRICK = getMasonryMaterial('#7d2f24', '#521c15', { style: 'brick', repeatX: 3, repeatY: 3 });
const NORTH_QUAD_TERRACOTTA = getMasonryMaterial('#a84b31', '#6e2d1b', { style: 'terracotta', repeatX: 2, repeatY: 3 });
const GOLDEN_TERRACOTTA = getMasonryMaterial('#c47d38', '#8a521d', { style: 'terracotta', repeatX: 2, repeatY: 3 });
const RUSTIC_FIELDSTONE = getMasonryMaterial('#756a60', '#453d36', { style: 'limestone', repeatX: 3, repeatY: 2 });

const MOTT_TEAL_GLASS = THREE.MeshPhysicalMaterial
  ? new THREE.MeshPhysicalMaterial({
      color: 0x0e7490,
      roughness: 0.06,
      metalness: 0.32,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  : new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.1, metalness: 0.78 });

const MIRROR_CURTAIN_GLASS = THREE.MeshPhysicalMaterial
  ? new THREE.MeshPhysicalMaterial({
      color: 0x1e293b,
      roughness: 0.03,
      metalness: 0.85,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
    })
  : new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.06, metalness: 0.88 });

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.2, z = 0, rotY = 0, w = 14, h = 2.2, bg = '#00274c', fg = '#ffcb05', subText = '',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.32, h + 0.32, 0.28), ARCH_MATS.graniteDark);
  const tex = makeSign(text, { bg, fg, border: fg, fontSize: 40, subText });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  front.position.z = 0.16;
  rig.add(back, front);
  parent.add(rig);
}

// 1. NORTH QUAD RESIDENTIAL & ACADEMIC COMPLEX (105 S State St — 10-Story Brick/Limestone Tower, Courtyard Wing & Romanesque Stone Arch!)
export function buildNorthQuad3D(makeSign) {
  const g = new THREE.Group();

  // 4-Story Academic & Dining Courtyard Podium along State & Huron
  const academicWing = build3DArchitecturalWing({
    w: 21, d: 21, h: 15.6,
    wallMat: NORTH_QUAD_TERRACOTTA,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 5, baysZ: 5, stories: 3,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(academicWing);

  // Signature 10-Story Collegiate Red-Brick & Limestone Residential High-Rise Tower on NW Corner!
  const resTower = build3DArchitecturalWing({
    w: 11.5, d: 11.5, h: 34.8,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 3, baysZ: 3, stories: 6,
    groundHeight: 15.6,
    roofType: 'hip',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 3.4,
  });
  resTower.position.set(-4.2, 0, -4.2);
  g.add(resTower);

  // Limestone Lantern Cupola Finial atop North Quad Tower
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 3.2), ARCH_MATS.limestoneLight);
  lantern.position.set(-4.2, 38.2, -4.2);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 4), ARCH_MATS.copperPatina);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(-4.2, 40.5, -4.2);
  g.add(lantern, spire);

  // Historic Salvaged 1890s Fieldstone Romanesque Archway on State St Forecourt (-X)!
  const archPierL = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 1.3), RUSTIC_FIELDSTONE);
  archPierL.position.set(-11.4, 1.9, 3.2);
  const archPierR = archPierL.clone();
  archPierR.position.z = 7.2;
  const archTop = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.52, 8, 16, Math.PI), RUSTIC_FIELDSTONE);
  archTop.rotation.y = Math.PI / 2;
  archTop.position.set(-11.4, 3.8, 5.2);
  g.add(archPierL, archPierR, archTop);

  addSignRig(g, makeSign, 'NORTH QUAD • UM INFORMATION & MEDIA', {
    x: -10.85, y: 5.2, z: -2.0, rotY: -Math.PI / 2, w: 14.5, h: 2.0, bg: '#00274c', fg: '#ffcb05',
    subText: '105 S STATE ST • RESIDENTIAL & ACADEMIC COMPLEX',
  });

  return g;
}

// 2. UPGRADED HORACE H. RACKHAM SCHOOL OF GRADUATE STUDIES + INGALLS MALL COOLEY FOUNTAIN!
export function buildEnhancedRackham3D(makeSign) {
  const g = new THREE.Group();

  // Monumental Neo-Classical / Art-Deco Indiana Limestone Hall
  const mainHall = build3DArchitecturalWing({
    w: 38, d: 16, h: 17.4,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 7, baysZ: 3, stories: 3,
    groundHeight: 4.8,
    pierWidth: 1.2,
    roofType: 'flat_cornice',
  });
  mainHall.position.z = 1.2;
  g.add(mainHall);

  // Famous Curved Semi-Circular Rear Limestone Amphitheater Drum facing E Huron St (-Z)!
  const rearDrum = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.0, 16.6, 20), ARCH_MATS.limestone);
  rearDrum.position.set(0, 8.3, -4.5);
  rearDrum.castShadow = true;
  const drumCopper = new THREE.Mesh(new THREE.ConeGeometry(11.8, 3.0, 20), ARCH_MATS.copperPatina);
  drumCopper.position.set(0, 18.1, -4.5);
  g.add(rearDrum, drumCopper);

  // Stepped Art-Deco Upper Limestone Penthouse & Verdigris Copper Hip Roof
  const penthouse = build3DArchitecturalWing({
    w: 24, d: 11.5, h: 5.2,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 5, baysZ: 2, stories: 1,
    groundHeight: 0.4,
    roofType: 'hip',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 3.1,
  });
  penthouse.position.set(0, 17.5, 1.2);
  g.add(penthouse);

  // Grand Fluted Limestone Pilasters, Broad Terrace Staircase & Triple Bronze Doors facing Ingalls Mall (+Z)
  for (let px = -9; px <= 9; px += 3.6) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 13.5, 0.85), ARCH_MATS.limestoneLight);
    pil.position.set(px, 8.2, 9.45);
    pil.castShadow = true;
    g.add(pil);
  }
  for (let st = 0; st < 3; st++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(22 - st * 1.6, 0.42, 3.6 - st * 0.8), ARCH_MATS.limestoneLight);
    step.position.set(0, 0.21 + st * 0.42, 10.6 - st * 0.35);
    g.add(step);
  }
  for (const dx of [-5.4, 0, 5.4]) {
    const portal = new THREE.Mesh(new THREE.BoxGeometry(2.3, 4.0, 0.5), ARCH_MATS.bronze);
    portal.position.set(dx, 3.2, 9.35);
    g.add(portal);
  }

  addSignRig(g, makeSign, 'RACKHAM SCHOOL OF GRADUATE STUDIES', {
    x: 0, y: 15.6, z: 9.65, rotY: 0, w: 22.5, h: 2.1, bg: '#d6cebe', fg: '#0f172a',
    subText: 'UNIVERSITY OF MICHIGAN • INGALLS MALL • EST. 1938',
  });

  return g;
}

export function buildIngallsMallFountain3D(worldGroup, animatedList) {
  const mall = new THREE.Group();
  // Positioned cleanly in the 16m Ingalls Mall axis (x = 43.4, z = -66) between Burton Tower and Hill Auditorium looking at Rackham!
  mall.position.set(43.4, 0, -66);

  const walkway = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.12, 34), ARCH_MATS.limestoneLight);
  walkway.position.y = 0.06;
  walkway.receiveShadow = true;
  mall.add(walkway);

  const rim = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.55, 20), ARCH_MATS.graniteDark);
  rim.position.y = 0.28;
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.08,
    metalness: 0.72,
    transparent: true,
    opacity: 0.88,
  });
  const pool = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 19), waterMat);
  pool.position.y = 0.36;
  mall.add(rim, pool);

  // Bronze Triton / Cooley Fountain Sculpture + 3 Animated Water Plumes!
  const statue = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.2, 8), ARCH_MATS.copperPatina);
  statue.position.y = 1.3;
  mall.add(statue);

  const jetMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.78 });
  const jets = [];
  for (const jz of [-5.5, 0, 5.5]) {
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.45, 2.8, 8), jetMat);
    jet.position.set(0, 1.8, jz);
    mall.add(jet);
    jets.push(jet);
  }

  if (animatedList) {
    animatedList.push({
      update(t) {
        for (let i = 0; i < jets.length; i++) {
          const s = 0.85 + Math.sin(t * 5.2 + i * 1.7) * 0.22;
          jets[i].scale.set(1, s, 1);
          jets[i].position.y = 0.55 + 1.4 * s;
        }
      },
    });
  }

  worldGroup.add(mall);
}

// 3. POWER CENTER FOR THE PERFORMING ARTS (Monolithic Reflective Mirror-Glass Curtain Wall + Twin Precast Stair Drums!)
export function buildPowerCenter3D(makeSign) {
  const g = new THREE.Group();

  const flyTower = build3DArchitecturalWing({
    w: 28, d: 14, h: 18.6,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: MIRROR_CURTAIN_GLASS,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 7, baysZ: 3, stories: 3,
    pierWidth: 0.32,
    groundHeight: 4.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  flyTower.position.z = -1.5;
  g.add(flyTower);

  // Sloped Reflective Mirror-Glass Lobby Promenade + Twin Cylindrical Concrete Spiral-Stair Drums!
  const mirrorFront = new THREE.Mesh(new THREE.BoxGeometry(23, 12.5, 3.4), MIRROR_CURTAIN_GLASS);
  mirrorFront.position.set(0, 6.25, 6.8);
  g.add(mirrorFront);

  for (const dx of [-12.2, 12.2]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 17.5, 18), ARCH_MATS.precastWhite);
    drum.position.set(dx, 8.75, 5.5);
    drum.castShadow = true;
    g.add(drum);
  }

  addSignRig(g, makeSign, 'POWER CENTER • PERFORMING ARTS', {
    x: 0, y: 13.4, z: 8.65, rotY: 0, w: 18.5, h: 2.0, bg: '#0f172a', fg: '#38bdf8',
  });

  return g;
}

// 4. FRANKEL CARDIOVASCULAR CENTER (CVC) + ELEVATED GLASS HOSPITAL SKYBRIDGE OVER E MEDICAL CENTER DR!
export function buildFrankelCvc3D(makeSign) {
  const g = new THREE.Group();

  const mainCvc = build3DArchitecturalWing({
    w: 28, d: 22, h: 23.5,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: MOTT_TEAL_GLASS,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 6, baysZ: 5, stories: 5,
    groundHeight: 4.6,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(mainCvc);

  // Curved Glass Winter-Garden Atrium facing South/East
  const winterGarden = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 16.5, 18), MOTT_TEAL_GLASS);
  winterGarden.position.set(9.5, 8.25, 6.5);
  g.add(winterGarden);

  addSignRig(g, makeSign, 'FRANKEL CARDIOVASCULAR CENTER', {
    x: 14.35, y: 6.2, z: -2.0, rotY: Math.PI / 2, w: 17.5, h: 2.1, bg: '#00274c', fg: '#38bdf8',
    subText: 'MICHIGAN MEDICINE • HEART & VASCULAR INSTITUTE',
  });

  return g;
}

export function buildMedicalSkybridgeAndHeli3D(worldGroup, animatedList) {
  // (A) Elevated Glass Hospital Skybridge spanning E Medical Center Dr (X = 100..138 at Z = -168, Y = 10.6m — high above Blue Buses!)
  const bridge = new THREE.Group();
  bridge.position.set(119, 10.8, -168);

  const floorBeam = new THREE.Mesh(new THREE.BoxGeometry(38, 0.65, 4.6), ARCH_MATS.precastWhite);
  floorBeam.position.y = -1.6;
  floorBeam.castShadow = true;
  const roofBeam = new THREE.Mesh(new THREE.BoxGeometry(38, 0.55, 4.8), ARCH_MATS.precastWhite);
  roofBeam.position.y = 1.65;
  const glassTunnel = new THREE.Mesh(new THREE.BoxGeometry(37.6, 2.75, 4.2), MOTT_TEAL_GLASS);
  bridge.add(floorBeam, roofBeam, glassTunnel);

  for (let mx = -16; mx <= 16; mx += 4) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 4.5), ARCH_MATS.steelMullion);
    rib.position.x = mx;
    bridge.add(rib);
  }
  // Support piers cleanly on the sidewalks (X = 103.5 & X = 134.5, completely outside the road & sidewalk walk tracks!)
  for (const px of [-15.5, 15.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 9.2, 12), ARCH_MATS.precastWhite);
    col.position.set(px, -6.2, 0);
    col.castShadow = true;
    bridge.add(col);
  }
  worldGroup.add(bridge);

  // (B) UM Survival Flight Maize-and-Blue Medical Helicopter perched on University Hospital's Helipad (176, 36.35, -173)!
  const heli = new THREE.Group();
  heli.position.set(176, 36.35, -173);

  const navyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.3, metalness: 0.5 });
  const maizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.3, metalness: 0.4 });

  // Skids
  for (const sz of [-0.95, 0.95]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 0.14), ARCH_MATS.steelMullion);
    skid.position.set(0, 0.08, sz);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 0.14), ARCH_MATS.steelMullion);
    strut.position.set(0, 0.4, sz * 0.8);
    heli.add(skid, strut);
  }

  // Fuselage + Maize Stripe + Cockpit Bubble + Tail Boom
  const cabin = new THREE.Mesh(new THREE.SphereGeometry(1.35, 12, 10), navyMat);
  cabin.scale.set(1.85, 1.05, 0.98);
  cabin.position.y = 1.35;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.32, 2.55), maizeMat);
  stripe.position.y = 1.32;
  const windshield = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), ARCH_MATS.skylightGlass);
  windshield.position.set(1.15, 1.48, 0);
  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.48, 0.45), navyMat);
  tailBoom.position.set(-3.4, 1.55, 0);
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 0.16), maizeMat);
  tailFin.position.set(-5.4, 1.95, 0);
  heli.add(cabin, stripe, windshield, tailBoom, tailFin);

  // Spinning Main Rotor & Tail Rotor!
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.7, 8), ARCH_MATS.steelMullion);
  mast.position.set(0, 2.55, 0);
  heli.add(mast);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.85, 0);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, 0.34), ARCH_MATS.darkIron);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 8.8), ARCH_MATS.darkIron);
  mainRotor.add(blade1, blade2);
  heli.add(mainRotor);

  if (animatedList) {
    animatedList.push({
      update(t) {
        mainRotor.rotation.y = t * 14.0;
      },
    });
  }
  worldGroup.add(heli);
}

// 5. ROGEL CANCER CENTER & LIFE SCIENCES INSTITUTE (9-Story Stepped Precast & Glass Research Tower + Rotunda!)
export function buildRogelCancerCenter3D(makeSign) {
  const g = new THREE.Group();

  const labWing = build3DArchitecturalWing({
    w: 44, d: 15.5, h: 26.5,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.limestone,
    glassMat: MOTT_TEAL_GLASS,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 9, baysZ: 3, stories: 6,
    groundHeight: 4.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(labWing);

  // Cylindrical Glass Corner Rotunda facing Fuller & E Medical Center Dr
  const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 22.5, 18), MOTT_TEAL_GLASS);
  rotunda.position.set(19.5, 11.25, -4.2);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 0.8, 18), ARCH_MATS.precastWhite);
  cap.position.set(19.5, 22.8, -4.2);
  g.add(rotunda, cap);

  addSignRig(g, makeSign, 'ROGEL CANCER CENTER • LIFE SCIENCES', {
    x: 0, y: 5.5, z: -8.15, rotY: Math.PI, w: 22, h: 2.1, bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

// 6. C.S. MOTT CHILDREN'S HOSPITAL & VON VOIGTLANDER WOMEN'S HOSPITAL (12-Story Curved Teal-Glass Tower!)
export function buildMottChildrensHospital3D(makeSign) {
  const g = new THREE.Group();

  const basePodium = build3DArchitecturalWing({
    w: 22, d: 32, h: 13.5,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: MOTT_TEAL_GLASS,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 5, baysZ: 7, stories: 3,
    groundHeight: 4.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(basePodium);

  // Sweeping Curved 12-Story Turquoise Curtain-Wall Inpatient Tower!
  const curvedTower = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.5, 34.0, 22), MOTT_TEAL_GLASS);
  curvedTower.scale.set(0.95, 1, 1.38);
  curvedTower.position.set(0.5, 17.0, 0);
  curvedTower.castShadow = true;
  g.add(curvedTower);

  // Horizontal Aluminum Sunshade Bands wrapping the curved glass tower
  for (let fy = 15.5; fy <= 33.5; fy += 3.6) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(10.75, 10.75, 0.42, 22), ARCH_MATS.precastWhite);
    ring.scale.set(0.95, 1, 1.38);
    ring.position.set(0.5, fy, 0);
    g.add(ring);
  }

  // Signature Colorful Pediatric Mosaic "Little Victors" Stripes on Entry Canopy!
  const mosaicColors = [0xf59e0b, 0x10b981, 0x3b82f6, 0xec4899];
  for (let i = 0; i < 4; i++) {
    const tile = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.6, 2.6),
      new THREE.MeshStandardMaterial({ color: mosaicColors[i], roughness: 0.4 })
    );
    tile.position.set(11.2, 6.2, -4.5 + i * 3.0);
    g.add(tile);
  }

  addSignRig(g, makeSign, "C.S. MOTT CHILDREN'S HOSPITAL", {
    x: 11.4, y: 10.2, z: 0, rotY: Math.PI / 2, w: 19.5, h: 2.2, bg: '#00274c', fg: '#ffcb05',
    subText: 'LITTLE VICTORS • WOMEN & CHILDREN EMERGENCY',
  });

  return g;
}

// 7. D. DAN & BETTY KAHN HEALTH CARE PAVILION (Curved Golden-Terracotta & Blue-Glass 11-Story Tower at Huron & Zina Pitcher!)
export function buildKahnPavilion3D(makeSign) {
  const g = new THREE.Group();

  const tower = build3DArchitecturalWing({
    w: 19, d: 16, h: 30.2,
    wallMat: GOLDEN_TERRACOTTA,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 5, baysZ: 4, stories: 7,
    groundHeight: 4.8,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(tower);

  // Rounded Glass West Prow facing Zina Pitcher & E Huron
  const glassProw = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 29.6, 18), ARCH_MATS.blueCurtainGlass);
  glassProw.position.set(-6.5, 14.8, 0);
  g.add(glassProw);

  addSignRig(g, makeSign, 'KAHN HEALTH CARE PAVILION', {
    x: 0, y: 5.6, z: -8.35, rotY: Math.PI, w: 16.5, h: 2.0, bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

// 8. EXPANDED NICHOLS ARBORETUM ("THE ARB"): PEONY GARDEN, WOODEN GATEHOUSE, MEANDERING TRAILS, ROLLING BLUFFS, AMPHITHEATER & RIVER DOCK!
export function buildNicholsArboretumExpansion3D(worldGroup, makeSign, registerCircleCollider = null) {
  const arb = new THREE.Group();

  // (A) Rustic Timber & Fieldstone Washington Heights Arb Entrance Gatehouse & Map Kiosk (257, -72)
  const gate = new THREE.Group();
  gate.position.set(257, 0, -72);
  for (const pz of [-4.6, 4.6]) {
    const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.5, 1.4), RUSTIC_FIELDSTONE);
    stoneBase.position.set(0, 0.75, pz);
    const timberPost = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.2, 8), ARCH_MATS.mahoganyWood);
    timberPost.position.set(0, 3.4, pz);
    timberPost.castShadow = true;
    gate.add(stoneBase, timberPost);
    if (registerCircleCollider) {
      registerCircleCollider(257, -72 + pz, 0.62, 'Arb Gatehouse Pillar', { height: 5.5, kind: 'pillar' });
    }
  }
  const crossLog = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 11.2), ARCH_MATS.mahoganyWood);
  crossLog.position.y = 5.3;
  gate.add(crossLog);

  addSignRig(gate, makeSign, 'NICHOLS ARBORETUM • EST. 1907', {
    x: -0.45, y: 5.55, z: 0, rotY: -Math.PI / 2, w: 9.6, h: 1.55, bg: '#14532d', fg: '#fef08a',
    subText: 'PEONY GARDEN • DOW PRAIRIE • HURON RIVER LANDING',
  });

  // Wooden Trail Map Kiosk beside gate
  const kioskRoof = createPitchedRoofMesh(2.4, 3.2, 0.9, ARCH_MATS.slateRoof, false);
  kioskRoof.position.set(2.5, 2.75, -7.2);
  const kioskBoard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.5, 2.4), ARCH_MATS.mahoganyWood);
  kioskBoard.position.set(2.5, 1.35, -7.2);
  gate.add(kioskRoof, kioskBoard);
  arb.add(gate);
  if (registerCircleCollider) {
    registerCircleCollider(259.5, -79.2, 0.55, 'Arb Trail Kiosk', { height: 3.4, kind: 'monument' });
  }

  // (B) THE FAMOUS W.E. UPJOHN PEONY GARDEN (266..298, -88..-56) — 8 Heirloom Flowerbeds bursting with 3D Pink/Magenta/White Peonies + Cedar Pergola!
  const brickWalkMat = new THREE.MeshStandardMaterial({ color: 0x8f4434, roughness: 0.88 });
  const mainAxisWalk = new THREE.Mesh(new THREE.BoxGeometry(38, 0.09, 3.6), brickWalkMat);
  mainAxisWalk.position.set(279, 0.045, -72);
  const crossWalk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, 32), brickWalkMat);
  crossWalk.position.set(282, 0.045, -72);
  arb.add(mainAxisWalk, crossWalk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x225429, roughness: 0.85 });
  const peonyColors = [
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 }), // Crimson Rose Peony
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5 }), // Soft Pink Peony
    new THREE.MeshStandardMaterial({ color: 0xfdf2f8, roughness: 0.5 }), // Ivory White Peony
    new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.5 }), // Deep Magenta Peony
  ];

  for (const bx of [268, 275.5, 288.5, 296]) {
    for (const bz of [-81.5, -62.5]) {
      const bed = new THREE.Group();
      bed.position.set(bx, 0, bz);
      const stoneBorder = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.32, 11.2), RUSTIC_FIELDSTONE);
      stoneBorder.position.y = 0.16;
      const greenMound = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.52, 10.5), foliageMat);
      greenMound.position.y = 0.34;
      bed.add(stoneBorder, greenMound);

      // 18 Lush 3D Peony Blossoms per bed (144 blossoms total!)
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 3; c++) {
          const px = -1.6 + c * 1.6;
          const pz = -4.2 + r * 1.68;
          const pMat = peonyColors[(r + c + Math.round(bx)) % peonyColors.length];
          const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), pMat);
          bloom.position.set(px, 0.72 + ((r + c) % 2) * 0.08, pz);
          bed.add(bloom);
        }
      }
      arb.add(bed);
    }
  }

  // Cedar Garden Pergola Arbor at East End of Peony Garden (302, -72)
  const pergola = new THREE.Group();
  pergola.position.set(302, 0, -72);
  for (const px of [-1.8, 1.8]) {
    for (const pz of [-4.2, -1.4, 1.4, 4.2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.3, 0.26), ARCH_MATS.mahoganyWood);
      post.position.set(px, 1.65, pz);
      pergola.add(post);
      if (registerCircleCollider) {
        registerCircleCollider(302 + px, -72 + pz, 0.36, 'Peony Pergola Post', { height: 3.6, kind: 'pillar' });
      }
    }
  }
  for (let rz = -4.6; rz <= 4.6; rz += 0.92) {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.18), ARCH_MATS.mahoganyWood);
    rafter.position.set(0, 3.38, rz);
    pergola.add(rafter);
  }
  arb.add(pergola);

  // (C) Meandering Crushed-Limestone Arb Footpaths winding from Peony Garden -> Overlook Gazebo -> Dow Prairie & North to Huron River!
  const trailMat = new THREE.MeshStandardMaterial({ color: 0xc8bfa8, roughness: 0.94 });
  const waypoints = [
    [282, -55], [292, -25], [298, 12], [298, 45], [318, 82], [344, 118], [362, 165],
  ];
  const riverTrail = [
    [282, -88], [298, -125], [318, -172], [328, -220], [328, -256],
  ];

  const addTrailChain = (pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, z1] = pts[i];
      const [x2, z2] = pts[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(3.8, len + 1.2), trailMat);
      seg.rotation.order = 'YXZ';
      seg.rotation.y = Math.atan2(dx, dz);
      seg.rotation.x = -Math.PI / 2;
      seg.position.set((x1 + x2) / 2, 0.065, (z1 + z2) / 2);
      seg.receiveShadow = true;
      arb.add(seg);
    }
  };
  addTrailChain(waypoints);
  addTrailChain(riverTrail);

  // (D) Rolling 3D Glacial Moraine Hills & Dow Prairie Golden Tallgrass Meadow!
  const hillGrassMat = createTiledPbrMaterial('grass', {
    width: 72,
    depth: 88,
    tileMeters: 16,
    tintHex: 0x386c34,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.55,
  });
  const prairieGoldMat = createTiledPbrMaterial('grass', {
    width: 68,
    depth: 68,
    tileMeters: 16,
    tintHex: 0x8d8c38,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.55,
  });

  const hills = [
    { x: 378, z: -135, rx: 36, rz: 44, h: 6.5 },
    { x: 392, z: 18,   rx: 34, rz: 52, h: 8.0 },
    { x: 385, z: 165,  rx: 38, rz: 42, h: 5.8 },
  ];
  for (const hl of hills) {
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), hillGrassMat);
    mound.scale.set(hl.rx, hl.h, hl.rz);
    mound.position.set(hl.x, -0.2, hl.z);
    mound.receiveShadow = true;
    arb.add(mound);
  }

  // Golden Dow Prairie Meadow Patch + Split-Rail Cedar Fence + Stone Council Ring Amphitheater (344, 118)
  const prairieDisk = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 0.08, 24), prairieGoldMat);
  prairieDisk.position.set(348, 0.04, 122);
  arb.add(prairieDisk);

  for (let i = 0; i < 7; i++) {
    const ang = -0.7 + (i / 6) * 1.9;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 0.85), RUSTIC_FIELDSTONE);
    bench.position.set(344 + Math.cos(ang) * 9.5, 0.28, 118 + Math.sin(ang) * 9.5);
    bench.rotation.y = -ang + Math.PI / 2;
    arb.add(bench);
  }

  // (E) Arb Huron River Wooden Overlook Deck behind the Stone River Quay (328, -261)
  const pier = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.28, 7.0), ARCH_MATS.mahoganyWood);
  pier.position.set(328, 0.24, -261.0);
  arb.add(pier);

  worldGroup.add(arb);
}
