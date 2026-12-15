import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  build3DArchitecturalWing,
} from './architecture3D.js';
import { SIDEWALK_HEIGHT } from './worldData.js';

const BUFF_ART_DECO = getMasonryMaterial('#dfd5c2', '#bfb39c', { style: 'brick', repeatX: 3, repeatY: 3 });
const STATE_MAROON = getMasonryMaterial('#7a1c24', '#4d0f15', { style: 'terracotta', repeatX: 2, repeatY: 3 });
const STATE_RED_BRICK = getMasonryMaterial('#7d2f24', '#521c15', { style: 'brick', repeatX: 3, repeatY: 3 });
const DARK_PUB_BRICK = getMasonryMaterial('#593126', '#381c15', { style: 'brick', repeatX: 3, repeatY: 3 });
const LITERATI_CREAM = getMasonryMaterial('#ebe6da', '#cbc3b2', { style: 'brick', repeatX: 2, repeatY: 3 });
const KELSEY_FIELDSTONE = getMasonryMaterial('#7b5748', '#4a3228', { style: 'limestone', repeatX: 3, repeatY: 2 });
const KELSEY_SANDSTONE = getMasonryMaterial('#8f392b', '#5c2117', { style: 'limestone', repeatX: 2, repeatY: 2 });

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.2, z = 0, rotY = 0, w = 13, h = 2.3, bg = '#00274c', fg = '#ffcb05', subText = '',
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

// Procedural colorful street-art canvas for Ann Arbor's famous Graffiti Alley off E Liberty & Maynard!
function createGraffitiMuralMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e1b4b';
  ctx.fillRect(0, 0, 512, 256);

  const colors = ['#ffcb05', '#ec4899', '#06b6d4', '#22c55e', '#f97316', '#a855f7', '#38bdf8'];
  for (let i = 0; i < 36; i++) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    const cx = (i * 67) % 512;
    const cy = 35 + ((i * 53) % 185);
    const r = 18 + (i % 5) * 11;
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bold geometric mural chevrons & Ann Arbor "A2 ART" motif
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  for (let x = 20; x < 500; x += 95) {
    ctx.strokeRect(x, 42, 74, 170);
  }
  ctx.fillStyle = '#ffcb05';
  ctx.font = '900 54px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A2  GRAFFITI  ALLEY', 256, 146);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
}

// 1. THE STATE THEATRE (233 S State St — 1942 C. Howard Crane Art-Deco Movie Palace, Corner V-Marquee & Neon STATE Blade!)
export function buildStateTheatre3D(makeSign) {
  const g = new THREE.Group();

  // Streamline Moderne Buff-Brick & Crimson-Terracotta Auditorium Body
  const theaterBody = build3DArchitecturalWing({
    w: 17.5, d: 19.5, h: 17.6,
    wallMat: BUFF_ART_DECO,
    trimMat: STATE_MAROON,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 4, baysZ: 4, stories: 3,
    groundHeight: 5.0,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(theaterBody);

  // Signature Art-Deco Stepped Maroon & Cream Vertical Pylon Fins rising above the State St (+X) & Liberty (+Z) Corner!
  for (const [fz, fh] of [[-2.4, 19.8], [0, 21.4], [2.4, 19.8]]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.1, fh, 1.05), STATE_MAROON);
    fin.position.set(8.85, fh / 2, 4.5 + fz);
    fin.castShadow = true;
    const goldPiping = new THREE.Mesh(new THREE.BoxGeometry(1.18, fh + 0.3, 0.28), ARCH_MATS.brassGold);
    goldPiping.position.set(8.92, fh / 2, 4.5 + fz);
    g.add(fin, goldPiping);
  }

  // Wrap-Around Glowing Streamline Corner Marquee facing State St (+X) and Liberty St (+Z)!
  const marqueeMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.32, metalness: 0.45 });
  const marqueeEast = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.5, 12.5), marqueeMat);
  marqueeEast.position.set(9.8, 5.1, 3.2);
  marqueeEast.castShadow = true;
  const marqueeSouth = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.5, 3.2), marqueeMat);
  marqueeSouth.position.set(3.6, 5.1, 10.6);
  marqueeSouth.castShadow = true;
  const bulbUnderside = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 12.0), ARCH_MATS.warmWindowGlass);
  bulbUnderside.position.set(9.7, 3.82, 3.2);
  g.add(marqueeEast, marqueeSouth, bulbUnderside);

  if (makeSign) {
    const mTex = makeSign('STATE THEATRE', {
      bg: '#fef3c7', fg: '#7f1d1d', border: '#f59e0b',
      subText: 'MIDNIGHT MOVIES • ART HOUSE • EST. 1942',
    });
    const eastBoard = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 2.1), new THREE.MeshBasicMaterial({ map: mTex }));
    eastBoard.position.set(11.45, 5.1, 3.2);
    eastBoard.rotation.y = Math.PI / 2;
    const southBoard = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.1), new THREE.MeshBasicMaterial({ map: mTex }));
    southBoard.position.set(3.6, 5.1, 12.25);
    g.add(eastBoard, southBoard);

    // Iconic Towering Crimson & Gold Vertical "S T A T E" Neon Blade Sign!
    const vTex = makeSign('S  T  A  T  E', {
      bg: '#991b1b', fg: '#fde047', border: '#fbbf24', width: 512, height: 128, fontSize: 58,
    });
    const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(3.1, 13.4, 1.15), marqueeMat);
    bladeCore.position.set(10.4, 13.4, 4.5);
    for (const sz of [-0.61, 0.61]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 2.65), new THREE.MeshBasicMaterial({ map: vTex }));
      face.position.set(10.4, 13.4, 4.5 + sz);
      if (sz < 0) face.rotation.y = Math.PI;
      face.rotation.z = Math.PI / 2;
      g.add(face);
    }
    g.add(bladeCore);
  }

  return g;
}

// 2. 200 S STATE STREET FLAGSHIP CAMPUS RETAIL & PUB ROW (M-Den Flagship, Ashley's Pub, Amer's / Savas)!
export function buildStateStreetRetailRow3D(makeSign) {
  const g = new THREE.Group();

  const shops = [
    {
      oz: -11.2, d: 10.8, h: 15.2, mat: STATE_RED_BRICK, awn: 0x00274c,
      title: 'THE M-DEN FLAGSHIP', sub: 'OFFICIAL WOLVERINE VICTORS GEAR', bg: '#00274c', fg: '#ffcb05',
    },
    {
      oz: 0, d: 11.2, h: 17.4, mat: DARK_PUB_BRICK, awn: 0x14532d,
      title: "ASHLEY'S BEER EMPORIUM", sub: 'STATE ST PUB • 70+ CRAFT TAPS', bg: '#064e3b', fg: '#fde047',
    },
    {
      oz: 11.2, d: 10.8, h: 14.4, mat: BUFF_ART_DECO, awn: 0x881337,
      title: "AMER'S DELI & SAVAS", sub: 'ESPRESSO • MEDITERRANEAN BISTRO', bg: '#4c0519', fg: '#fef08a',
    },
  ];

  for (let i = 0; i < shops.length; i++) {
    const s = shops[i];
    const bldg = build3DArchitecturalWing({
      w: 17.5, d: s.d, h: s.h,
      wallMat: s.mat,
      trimMat: ARCH_MATS.limestoneLight,
      glassMat: ARCH_MATS.darkGlass,
      baysX: 3, baysZ: 3, stories: 3,
      groundHeight: 4.5,
      hasStorefront: true,
      awningColor: s.awn,
      awningFaces: ['east'],
      archedTopWindows: i === 1,
      roofType: 'flat_cornice',
      rooftopUnits: i === 1,
    });
    bldg.position.z = s.oz;
    g.add(bldg);

    addSignRig(g, makeSign, s.title, {
      x: 9.1, y: 5.1, z: s.oz, rotY: Math.PI / 2, w: 9.8, h: 1.75, bg: s.bg, fg: s.fg, subText: s.sub,
    });
  }

  return g;
}

// 3. LITERATI BOOKSTORE CORNER (North of Nickels Arcade) & BIVOUAC / COMET COFFEE CORNER (South of Nickels Arcade)!
export function buildLiteratiCorner3D(makeSign) {
  const g = new THREE.Group();

  const bldg = build3DArchitecturalWing({
    w: 17.5, d: 12.5, h: 14.8,
    wallMat: LITERATI_CREAM,
    trimMat: ARCH_MATS.graniteDark,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 4, baysZ: 3, stories: 2,
    groundHeight: 4.3,
    hasStorefront: true,
    awningColor: 0x111827,
    awningFaces: ['east', 'north'],
    roofType: 'flat_cornice',
  });
  g.add(bldg);

  // Famous Literati Public Typewriter Stand & Sidewalk Book-Quote Chalkboard on State St Corner (+X)!
  const standPed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.0, 8), ARCH_MATS.darkIron);
  standPed.position.set(10.1, 0.5, -3.5);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.75), ARCH_MATS.mahoganyWood);
  desk.position.set(10.1, 1.02, -3.5);
  const typewriter = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.42), ARCH_MATS.steelMullion);
  typewriter.position.set(10.1, 1.18, -3.5);
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.28), ARCH_MATS.precastWhite);
  paper.position.set(10.0, 1.35, -3.5);
  g.add(standPed, desk, typewriter, paper);

  addSignRig(g, makeSign, 'LITERATI BOOKSTORE • ESPRESSO', {
    x: 9.1, y: 4.9, z: 0, rotY: Math.PI / 2, w: 11.2, h: 1.75, bg: '#111827', fg: '#fde047',
    subText: 'INDEPENDENT BOOKS • PUBLIC TYPEWRITER',
  });

  return g;
}

export function buildBivouacCorner3D(makeSign) {
  const g = new THREE.Group();

  const bldg = build3DArchitecturalWing({
    w: 17.5, d: 12.5, h: 15.2,
    wallMat: STATE_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 4, baysZ: 3, stories: 2,
    groundHeight: 4.3,
    hasStorefront: true,
    awningColor: 0x1e3a8a,
    awningFaces: ['east', 'south'],
    archedTopWindows: true,
    roofType: 'flat_cornice',
  });
  g.add(bldg);

  addSignRig(g, makeSign, 'BIVOUAC OUTDOOR & COMET COFFEE', {
    x: 9.1, y: 4.9, z: 0, rotY: Math.PI / 2, w: 11.2, h: 1.75, bg: '#00274c', fg: '#ffcb05',
    subText: '336 S STATE ST • OUTFITTERS SINCE 1971',
  });

  return g;
}

// 4. ENCORE RECORDS & ANN ARBOR'S FAMOUS GRAFFITI ALLEY (Maynard & Liberty District)!
export function buildEncoreAndGraffitiAlley3D(makeSign) {
  const g = new THREE.Group();

  const bldg = build3DArchitecturalWing({
    w: 15.5, d: 27, h: 14.5,
    wallMat: DARK_PUB_BRICK,
    trimMat: ARCH_MATS.limestone,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 6, stories: 2,
    groundHeight: 4.3,
    hasStorefront: true,
    awningColor: 0x7c2d12,
    awningFaces: ['west', 'south'],
    roofType: 'flat_cornice',
  });
  g.add(bldg);

  // Full-Length Colorful 3D Mural Wall along the East Alley Wall (+X facing Michigan Theater's Graffiti Alley!)
  const muralMat = createGraffitiMuralMaterial();
  const muralPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.6, 24.5), muralMat);
  muralPanel.position.set(7.92, 2.5, 0);
  g.add(muralPanel);

  addSignRig(g, makeSign, "ENCORE RECORDS & KNIGHT'S", {
    x: 0, y: 4.9, z: 13.85, rotY: 0, w: 13.8, h: 1.85, bg: '#431407', fg: '#fde047',
    subText: 'VINYL • STEAKHOUSE • GRAFFITI ALLEY →',
  });

  return g;
}

// 5. KELSEY MUSEUM OF ARCHAEOLOGY (Newberry Hall, 434 S State St — 1891 Romanesque Fieldstone Castle & Turret!)
export function buildKelseyMuseum3D(makeSign) {
  const g = new THREE.Group();

  const hall = build3DArchitecturalWing({
    w: 14, d: 22.5, h: 13.8,
    wallMat: KELSEY_FIELDSTONE,
    trimMat: KELSEY_SANDSTONE,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 3, baysZ: 5, stories: 2,
    groundHeight: 4.4,
    archedTopWindows: true,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 4.5,
    hasDormers: true,
  });
  g.add(hall);

  // Signature 3-Story Round Richardsonian Romanesque Fieldstone Turret + Conical Witch-Hat Spire facing State St (-X)!
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.0, 16.2, 16), KELSEY_FIELDSTONE);
  turret.position.set(-6.4, 8.1, -8.5);
  turret.castShadow = true;
  const sandstoneBand = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 0.55, 16), KELSEY_SANDSTONE);
  sandstoneBand.position.set(-6.4, 12.6, -8.5);
  const coneSpire = new THREE.Mesh(new THREE.ConeGeometry(3.45, 5.4, 16), ARCH_MATS.slateRoof);
  coneSpire.position.set(-6.4, 18.9, -8.5);
  coneSpire.castShadow = true;
  g.add(turret, sandstoneBand, coneSpire);

  // Triple Romanesque Red-Sandstone Entrance Arches facing State St (-X)
  const porch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 5.0, 8.8), KELSEY_SANDSTONE);
  porch.position.set(-7.6, 2.5, 1.5);
  g.add(porch);

  addSignRig(g, makeSign, 'KELSEY MUSEUM OF ARCHAEOLOGY', {
    x: -9.05, y: 5.4, z: 1.5, rotY: -Math.PI / 2, w: 12.5, h: 1.75, bg: '#4a1d15', fg: '#fde68a',
    subText: 'NEWBERRY HALL • 1891 • ANCIENT ARTIFACTS',
  });

  return g;
}

// 6. UM MUSEUM OF ART (UMMA, 525 S State St — Classical Beaux-Arts Portico + Cantilevered Modern Wing + Red "Orion" Sculpture!)
export function buildUmmaMuseum3D(makeSign) {
  const g = new THREE.Group();

  // 1910 Beaux-Arts Classical Limestone Alumni Memorial Hall (South Half)
  const classicalHall = build3DArchitecturalWing({
    w: 15.5, d: 13.5, h: 14.5,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 3, baysZ: 3, stories: 2,
    groundHeight: 3.6,
    roofType: 'flat_cornice',
  });
  classicalHall.position.z = 4.6;
  g.add(classicalHall);

  // 4 Monumental Beaux-Arts Limestone Columns & Pediment facing State St (-X)
  for (const cz of [0.8, 3.3, 5.9, 8.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 10.6, 14), ARCH_MATS.limestoneLight);
    col.position.set(-8.6, 5.8, cz);
    col.castShadow = true;
    g.add(col);
  }
  const entab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.9, 10.6), ARCH_MATS.limestoneLight);
  entab.position.set(-8.3, 12.0, 4.6);
  g.add(entab);

  // Frankel Modern Cantilevered Precast-Stone & Blue-Glass Wing (North Half facing Angell & State St!)
  const modernWing = build3DArchitecturalWing({
    w: 16.8, d: 10.5, h: 16.2,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 4, baysZ: 3, stories: 3,
    pierWidth: 0.36,
    groundHeight: 4.2,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  modernWing.position.set(-0.6, 0, -6.6);
  g.add(modernWing);

  // Mark di Suvero's Iconic Towering Red Steel I-Beam Modern Sculpture ("Orion") on UMMA's State St Lawn!
  const orionMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.55 });
  const orion = new THREE.Group();
  orion.position.set(-8.8, 0, -10.8);
  const beamspecs = [
    { pos: [-1.1, 3.6, -0.9], rot: [0.18, 0, -0.26], len: 8.0 },
    { pos: [1.1, 3.6, -0.9],  rot: [0.18, 0, 0.26],  len: 8.0 },
    { pos: [0, 3.6, 1.1],     rot: [-0.26, 0, 0],    len: 8.0 },
    { pos: [0.3, 6.8, 0],     rot: [0.35, 0.7, 1.15], len: 7.4 },
    { pos: [-0.4, 7.5, 0.2],  rot: [-0.4, -0.5, 0.65], len: 6.2 },
  ];
  for (const b of beamspecs) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, b.len, 0.32), orionMat);
    beam.position.set(b.pos[0], b.pos[1], b.pos[2]);
    beam.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    beam.castShadow = true;
    orion.add(beam);
  }
  g.add(orion);

  addSignRig(g, makeSign, 'UMMA • MUSEUM OF ART', {
    x: -9.15, y: 5.2, z: -6.6, rotY: -Math.PI / 2, w: 9.8, h: 1.85, bg: '#00274c', fg: '#ffcb05',
  });

  return g;
}

// 7. HORACE H. RACKHAM SCHOOL OF GRADUATE STUDIES (Monumental Limestone Neo-Classical Temple north of Hill Auditorium!)
export function buildRackhamGraduate3D(makeSign) {
  const g = new THREE.Group();

  const baseWing = build3DArchitecturalWing({
    w: 36, d: 15.5, h: 16.5,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 7, baysZ: 3, stories: 3,
    groundHeight: 4.6,
    roofType: 'flat_cornice',
  });
  g.add(baseWing);

  // Art-Deco / Neo-Classical Stepped Upper Limestone Penthouse & Copper Hip Crown
  const upperSetback = build3DArchitecturalWing({
    w: 22, d: 11.5, h: 4.8,
    wallMat: ARCH_MATS.limestoneLight,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 5, baysZ: 2, stories: 1,
    groundHeight: 0.4,
    roofType: 'hip',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 2.8,
  });
  upperSetback.position.y = 16.6;
  g.add(upperSetback);

  // Triple Bronze & Limestone Grand Portals facing South (+Z toward Burton Tower & Hill Auditorium!)
  const steps = new THREE.Mesh(new THREE.BoxGeometry(18, 1.3, 3.4), ARCH_MATS.limestoneLight);
  steps.position.set(0, 0.65, 9.2);
  g.add(steps);
  for (const px of [-4.5, 0, 4.5]) {
    const bronzeDoor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.8, 0.45), ARCH_MATS.bronze);
    bronzeDoor.position.set(px, 2.8, 7.85);
    g.add(bronzeDoor);
  }

  addSignRig(g, makeSign, 'RACKHAM SCHOOL OF GRADUATE STUDIES', {
    x: 0, y: 14.5, z: 8.15, rotY: 0, w: 21, h: 2.0, bg: '#d6cebe', fg: '#1e293b',
  });

  return g;
}

// 8. STATE STREET CORRIDOR DETAILS: REGENTS' PLAZA SPINNING BLACK CUBE ("ENDOVER"), DOUBLE-GLOBE BANNER LAMPS, PATIOS & BIKE RACKS!
export function buildStateStreetCorridorDetails(worldGroup, animatedList) {
  const group = new THREE.Group();

  // (A) REGENTS' PLAZA & THE FAMOUS SPINNING BLACK STEEL CUBE ("Endover" by Tony Rosenthal) north of Michigan Union (-24, 80)!
  const plazaPad = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0x9c4a38, roughness: 0.86 })
  );
  plazaPad.position.set(-25, 0.07, 79.5);
  plazaPad.receiveShadow = true;
  group.add(plazaPad);

  const cubePedestal = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.35, 16), ARCH_MATS.graniteDark);
  cubePedestal.position.set(-24, 0.24, 79.5);
  group.add(cubePedestal);

  // Pivot balanced on a single corner vertex so it spins like the real UM Regents' Plaza Cube!
  const cubeSpinPivot = new THREE.Group();
  cubeSpinPivot.position.set(-24, 2.45, 79.5);
  const blackSteelMat = new THREE.MeshStandardMaterial({ color: 0x161920, roughness: 0.32, metalness: 0.78 });
  const endoverCube = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.55, 2.55), blackSteelMat);
  endoverCube.rotation.set(0.615, 0, Math.PI / 4);
  endoverCube.castShadow = true;
  cubeSpinPivot.add(endoverCube);
  group.add(cubeSpinPivot);

  if (animatedList) {
    animatedList.push({
      update(t) {
        cubeSpinPivot.rotation.y = t * 0.65;
      },
    });
  }

  // Stone Regents' Plaza Benches around The Cube
  for (const [bx, bz, rot] of [[-29.5, 79.5, Math.PI / 2], [-18.5, 79.5, -Math.PI / 2]]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 0.75), ARCH_MATS.limestoneLight);
    bench.position.set(bx, 0.4, bz);
    bench.rotation.y = rot;
    group.add(bench);
  }

  // (B) 20 Signature State Street Decorative Double-Globe Cast-Iron Streetlamps + Maize & Navy "GO BLUE / STATE ST" Pole Banners!
  const lampIronMat = ARCH_MATS.darkIron;
  const umNavyBanner = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.55 });
  const umMaizeBanner = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.48 });

  const stateLampZs = [-192, -156, -98, -74, -50, -10, 14, 38, 82, 114, 172, 206];
  for (const lz of stateLampZs) {
    for (const sideX of [-1, 1]) {
      const lx = sideX * 12.5; // Outer promenade edge of State St's raised sidewalks (clear of curb poles)!
      const lamp = new THREE.Group();
      lamp.position.set(lx, SIDEWALK_HEIGHT, lz);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.8, 8), lampIronMat);
      base.position.y = 0.4;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.4, 8), lampIronMat);
      pole.position.y = 2.5;
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.1, 0.1), lampIronMat);
      crossArm.position.y = 4.45;
      lamp.add(base, pole, crossArm);

      // Twin warm glowing ornamental globes
      for (const gx of [-0.58, 0.58]) {
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), ARCH_MATS.warmWindowGlass);
        globe.position.set(gx, 4.75, 0);
        lamp.add(globe);
      }

      // Twin Maize & UM-Blue Vertical Street Pole Banners!
      const bL = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.35, 0.05), umNavyBanner);
      bL.position.set(-0.34, 3.35, 0);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.35, 0.05), umMaizeBanner);
      bR.position.set(0.34, 3.35, 0);
      lamp.add(bL, bR);

      group.add(lamp);
    }
  }

  // (C) State Street Outdoor Sidewalk Café Bistro Tables, Umbrellas, Blue "Michigan Daily" Newsboxes & Campus Bike Racks!
  const umbrellaNavy = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.65 });
  const umbrellaCrimson = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.65 });
  const patioSpots = [
    [-14.8, -94, umbrellaNavy],
    [-14.8, -86, umbrellaCrimson],
    [-14.8, -78, umbrellaNavy],
    [-14.8, -6,  umbrellaCrimson],
    [-14.8, 36,  umbrellaNavy],
  ];
  for (const [px, pz, uMat] of patioSpots) {
    const patio = new THREE.Group();
    patio.position.set(px, 0.14, pz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 6), lampIronMat);
    pole.position.y = 1.22;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.8, 8), uMat);
    canopy.position.y = 2.5;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 10), ARCH_MATS.limestoneLight);
    table.position.y = 0.85;
    patio.add(pole, canopy, table);
    group.add(patio);
  }

  // Blue "The Michigan Daily" Newspaper Boxes & Campus U-Loop Bike Racks with Parked 3D Bikes along State St!
  const dailyBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.3 });
  const bikeFrameColors = [0xffcb05, 0xef4444, 0x22c55e, 0x38bdf8];
  const newsAndBikeSpots = [
    [12.4, 24],
    [12.4, 90],
    [-12.4, 24],
    [-12.4, -48],
  ];
  for (let s = 0; s < newsAndBikeSpots.length; s++) {
    const [nx, nz] = newsAndBikeSpots[s];
    // Newspaper dispenser box
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.08, 0.55), dailyBlueMat);
    box.position.set(nx, SIDEWALK_HEIGHT + 0.54, nz);
    const windowHood = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.32, 0.57), ARCH_MATS.skylightGlass);
    windowHood.position.set(nx, SIDEWALK_HEIGHT + 0.84, nz);
    group.add(box, windowHood);

    // 3 Steel U-Loop Bike Racks + 2 Parked Student Bicycles
    for (let r = 0; r < 3; r++) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 12, Math.PI), ARCH_MATS.steelMullion);
      hoop.position.set(nx, SIDEWALK_HEIGHT + 0.45, nz + 1.8 + r * 0.95);
      group.add(hoop);
    }
    for (let b = 0; b < 2; b++) {
      const bz = nz + 1.8 + b * 0.95;
      const bike = new THREE.Group();
      bike.position.set(nx, SIDEWALK_HEIGHT, bz);
      const fMat = new THREE.MeshStandardMaterial({ color: bikeFrameColors[(s + b) % bikeFrameColors.length], roughness: 0.35 });
      for (const wx of [-0.48, 0.48]) {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.04, 6, 12), lampIronMat);
        wheel.position.set(wx, 0.33, 0);
        bike.add(wheel);
      }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.06), fMat);
      bar.position.set(0, 0.52, 0);
      bar.rotation.z = 0.18;
      bike.add(bar);
      group.add(bike);
    }
  }

  worldGroup.add(group);
}
