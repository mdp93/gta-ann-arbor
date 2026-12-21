import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
} from './architecture3D.js';
import { getPhotoFacadeMaterial } from './photoTextures.js';

let _gltfLoaderPromise = null;

function getGltfLoader() {
  if (!_gltfLoaderPromise) {
    _gltfLoaderPromise = import('three/addons/loaders/GLTFLoader.js').then(
      ({ GLTFLoader }) => new GLTFLoader()
    );
  }
  return _gltfLoaderPromise;
}

/**
 * Loads a custom .glb landmark model, enables castShadow and receiveShadow on
 * all meshes, auto-scales and centers its base at y = 0 to fit within
 * (targetW, targetD, targetH). Returns null on error so callers can fall back
 * gracefully to procedural geometry.
 */
export const loadLandmarkGltf = async function loadLandmarkGltf(url, targetW, targetD, targetH) {
  try {
    const loader = await getGltfLoader();
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene;

    root.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const sx = size.x > 0 ? targetW / size.x : 1;
    const sy = size.y > 0 ? targetH / size.y : 1;
    const sz = size.z > 0 ? targetD / size.z : 1;
    const scale = Math.min(sx, sy, sz);

    root.scale.setScalar(scale);
    root.position.set(
      -center.x * scale,
      -box.min.y * scale,
      -center.z * scale
    );

    const wrapper = new THREE.Group();
    wrapper.add(root);
    return wrapper;
  } catch (err) {
    console.warn(`[loadLandmarkGltf] Failed to load ${url}; using procedural fallback.`, err);
    return null;
  }
}

function swapWithLandmarkGltf(group, url, targetW, targetD, targetH) {
  loadLandmarkGltf(url, targetW, targetD, targetH).then((model) => {
    if (!model) return;
    group.clear();
    group.add(model);
  });
  return group;
}

const UM_RED_BRICK = getMasonryMaterial('#7d2f24', '#521c15', { style: 'brick', repeatX: 3, repeatY: 3 });
const BUFF_BRICK = getMasonryMaterial('#b59b7c', '#8a7358', { style: 'brick', repeatX: 3, repeatY: 3 });
const SALMON_BRICK = getMasonryMaterial('#a85d48', '#7a3f2e', { style: 'brick', repeatX: 3, repeatY: 3 });
const TERRACOTTA_ROSS = getMasonryMaterial('#b34b2c', '#7d2f18', { style: 'terracotta', repeatX: 2, repeatY: 3 });
const TEAL_CLAPBOARD = getMasonryMaterial('#1e6b7b', '#134954', { style: 'clapboard', repeatX: 2, repeatY: 2 });

function addDimensionalSign(parent, makeSign, text, {
  x = 0, y = 5.5, z = 0, rotY = 0, w = 14, h = 3.2, bg = '#00274c', fg = '#ffcb05',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, h + 0.35, 0.32), ARCH_MATS.graniteDark);
  const tex = makeSign(text, { bg, fg, border: fg, fontSize: 42 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  face.position.z = 0.18;
  rig.add(backing, face);
  parent.add(rig);
}

// 1. BURTON MEMORIAL TOWER — Stepped Art-Deco Limestone Shaft, Recessed Window Channels, Hollow Belfry, 3D Bronze Bells & Skeletal Clocks!
export function buildBurtonTower3D() {
  const g = new THREE.Group();

  // Stepped ground limestone podium + arched oak entrance portal
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.2, 15.2), ARCH_MATS.limestone);
  basePlinth.position.y = 1.1;
  g.add(basePlinth);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.8, 0.6), ARCH_MATS.limestoneLight);
  doorFrame.position.set(0, 2.1, 6.8);
  const oakDoor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.2, 0.7), ARCH_MATS.mahoganyWood);
  oakDoor.position.set(0, 1.8, 6.8);
  g.add(doorFrame, oakDoor);

  // Inner dark-glass recessed core (creates genuine 3D recessed casement windows!)
  const glassShaft = new THREE.Mesh(new THREE.BoxGeometry(11.6, 41, 11.6), ARCH_MATS.darkGlass);
  glassShaft.position.y = 22.5;
  g.add(glassShaft);

  // Main limestone corner piers & fluted Art-Deco vertical buttress ribs on all 4 elevations
  for (const cx of [-5.8, 5.8]) {
    for (const cz of [-5.8, 5.8]) {
      const cornerPier = new THREE.Mesh(new THREE.BoxGeometry(2.5, 43, 2.5), ARCH_MATS.limestone);
      cornerPier.position.set(cx, 22.5, cz);
      cornerPier.castShadow = true;
      g.add(cornerPier);
    }
  }

  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const side = new THREE.Group();
    side.rotation.y = rot;
    // 3 intermediate fluted limestone pilasters dividing 4 vertical window channels
    for (const px of [-2.6, 0, 2.6]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(1.25, 42.5, 1.1), ARCH_MATS.limestone);
      pilaster.position.set(px, 22.4, 6.25);
      pilaster.castShadow = true;
      side.add(pilaster);
    }
    // Limestone spandrel blocks between floors inside the channels
    for (let fy = 5; fy <= 41; fy += 4.5) {
      const spandrel = new THREE.Mesh(new THREE.BoxGeometry(11.8, 2.4, 0.75), ARCH_MATS.limestone);
      spandrel.position.set(0, fy, 6.05);
      side.add(spandrel);
    }

    // 3D Skeletal Metallic Clock Ring + Hands at y = 44.5!
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0, 45.2, 6.35);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.14, 8, 24), ARCH_MATS.limestoneLight);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.08, 6, 20), ARCH_MATS.limestoneLight);
    const handHour = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 0.14), ARCH_MATS.brassGold);
    handHour.position.set(-0.4, 0.45, 0.08);
    handHour.rotation.z = 0.7;
    const handMin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.14), ARCH_MATS.brassGold);
    handMin.position.set(0.2, 0.85, 0.1);
    handMin.rotation.z = -0.22;
    clockGroup.add(ring, innerRing, handHour, handMin);
    side.add(clockGroup);

    // Belfry vertical stone louver fins flanking open bell chamber (y = 44..52.5)
    for (const lx of [-4.2, -2.5, -0.85, 0.85, 2.5, 4.2]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.2, 1.0), ARCH_MATS.limestone);
      fin.position.set(lx, 48.0, 5.75);
      side.add(fin);
    }
    g.add(side);
  }

  // Open-air Hollow Carillon Chamber + Visible Hanging 3D Bronze Carillon Bells!
  const belfryFloor = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.8, 12.2), ARCH_MATS.limestone);
  belfryFloor.position.y = 43.4;
  g.add(belfryFloor);

  for (const [bx, bz, scale] of [[-2.0, -2.0, 1.1], [2.0, -2.0, 0.9], [-2.0, 2.0, 0.95], [2.0, 2.0, 1.05], [0, 0, 1.35]]) {
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.85 * scale, 1.6 * scale, 12), ARCH_MATS.bronze);
    bell.position.set(bx, 48.5, bz);
    g.add(bell);
  }

  // Art-Deco Stepped Limestone Crown & Verdigris Copper Cap
  const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.6, 11.8), ARCH_MATS.limestone);
  upperDeck.position.y = 53.2;
  const setbackAttic = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.8, 9.2), ARCH_MATS.limestone);
  setbackAttic.position.y = 55.4;
  const copperSpire = new THREE.Mesh(new THREE.ConeGeometry(6.2, 5.2, 4), ARCH_MATS.copperPatina);
  copperSpire.rotation.y = Math.PI / 4;
  copperSpire.position.y = 59.3;
  g.add(upperDeck, setbackAttic, copperSpire);

  return swapWithLandmarkGltf(g, './assets/models/burton_tower.glb', 14.5, 14.5, 61);
}

// 2. ANGELL HALL — Classical Greek Revival 8-Column Doric Portico, Flanking 3D Limestone Wings & Twin Observatory Domes!
export function buildAngellHall3D(makeSign) {
  const g = new THREE.Group();

  // Central Classical Temple Block
  const centerHall = build3DArchitecturalWing({
    w: 14, d: 34, h: 17.5,
    wallMat: getPhotoFacadeMaterial('angell_hall', ARCH_MATS.limestone),
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 3, baysZ: 7, stories: 3,
    groundHeight: 2.2,
    roofType: 'flat_cornice',
  });
  g.add(centerHall);

  // Symmetrical Recessed North & South Academic Wings (true multi-wing footprint!)
  for (const wz of [-22, 22]) {
    const wing = build3DArchitecturalWing({
      w: 12, d: 12, h: 15.8,
      wallMat: ARCH_MATS.limestone,
      trimMat: ARCH_MATS.limestoneLight,
      baysX: 3, baysZ: 3, stories: 3,
      groundHeight: 2.0,
      roofType: 'flat_cornice',
    });
    wing.position.set(0.8, 0, wz);
    g.add(wing);
  }

  // Grand 6-Step Stone Staircase + 8 Full-Height Fluted Doric Columns facing State St (-X)
  for (let st = 0; st < 5; st++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(3.6 - st * 0.45, 0.34, 32 - st * 0.5),
      ARCH_MATS.limestoneLight
    );
    step.position.set(-8.4 + st * 0.22, 0.17 + st * 0.34, 0);
    step.receiveShadow = true;
    g.add(step);
  }

  // Recessed Bronze Double-Doors inside the portico shadow
  for (let dz = -8; dz <= 8; dz += 4) {
    const bronzePortal = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.6, 2.1), ARCH_MATS.bronze);
    bronzePortal.position.set(-7.05, 3.5, dz);
    g.add(bronzePortal);
  }

  for (let i = 0; i < 8; i++) {
    const cz = -13.6 + (i / 7) * 27.2;
    const colGroup = new THREE.Group();
    colGroup.position.set(-8.6, 1.7, cz);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 1.9), ARCH_MATS.limestoneLight);
    plinth.position.y = 0.27;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.90, 12.6, 16), ARCH_MATS.limestoneLight);
    shaft.position.y = 6.85;
    shaft.castShadow = true;
    const capital = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.6, 1.95), ARCH_MATS.limestoneLight);
    capital.position.y = 13.45;
    colGroup.add(plinth, shaft, capital);
    g.add(colGroup);
  }

  // Carved Classical Entablature & Stepped Attic Crest over the 8 Columns
  const entablature = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 32.5), ARCH_MATS.limestone);
  entablature.position.set(-8.2, 16.6, 0);
  entablature.castShadow = true;
  const attic = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.0, 26), ARCH_MATS.limestoneLight);
  attic.position.set(-7.9, 18.7, 0);
  g.add(entablature, attic);

  addDimensionalSign(g, makeSign, 'ANGELL HALL', {
    x: -10.35, y: 16.6, z: 0, rotY: -Math.PI / 2, w: 18, h: 2.0, bg: '#d6cebe', fg: '#1e293b',
  });

  // Angell Hall Rooftop Student Astronomical Observatory Domes!
  for (const dz of [-5.5, 5.5]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.8, 16), ARCH_MATS.limestone);
    drum.position.set(0.5, 18.6, dz);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.55, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      ARCH_MATS.precastWhite
    );
    dome.position.set(0.5, 19.5, dz);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 1.8), ARCH_MATS.darkIron);
    slit.position.set(0.5, 20.8, dz + 0.7);
    g.add(drum, dome, slit);
  }

  return g;
}

// 3. MICHIGAN UNION — Collegiate Gothic Red Brick, Steep Slate Gables + Dormers, Limestone Bay Oriels & Square Corner Tower!
export function buildMichiganUnion3D(makeSign) {
  const g = new THREE.Group();

  const mainHall = build3DArchitecturalWing({
    w: 22, d: 34, h: 17.5,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 4, baysZ: 7, stories: 3,
    groundHeight: 3.4,
    roofType: 'gable_ns',
    roofHeight: 5.2,
    hasDormers: true,
  });
  mainHall.position.x = -1.5;
  g.add(mainHall);

  // Projecting East Cross-Gable Wing & Two 2-Story Limestone Bay-Window Oriels facing State St (+X)
  const crossGable = build3DArchitecturalWing({
    w: 8, d: 11, h: 17.5,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 2, baysZ: 2, stories: 3,
    roofType: 'gable_ew',
    roofHeight: 4.5,
  });
  crossGable.position.set(8.8, 0, 8.5);
  g.add(crossGable);

  for (const oz of [-2.5, 8.5]) {
    const oriel = build3DArchitecturalWing({
      w: 3.2, d: 4.4, h: 13.5,
      wallMat: ARCH_MATS.limestone,
      trimMat: ARCH_MATS.limestoneLight,
      baysX: 1, baysZ: 2, stories: 2,
      groundHeight: 2.5,
      roofType: 'flat_cornice',
    });
    oriel.position.set(11.6, 0, oz);
    g.add(oriel);
  }

  // Grand Arched Limestone Front Entrance Porch + Steps facing State St
  const porch = new THREE.Mesh(new THREE.BoxGeometry(4.2, 5.4, 8.2), ARCH_MATS.limestone);
  porch.position.set(11.2, 2.7, -2.5);
  const archVoid = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.8, 4.2), ARCH_MATS.mahoganyWood);
  archVoid.position.set(11.2, 2.1, -2.5);
  g.add(porch, archVoid);

  // Iconic 31-Unit Collegiate Gothic Crenellated Square Corner Tower + Turrets & UM Flag!
  const tower = build3DArchitecturalWing({
    w: 9.8, d: 9.8, h: 29.5,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 2, baysZ: 2, stories: 5,
    groundHeight: 4.0,
    archedTopWindows: true,
    roofType: 'flat_cornice',
  });
  tower.position.set(8.2, 0, -11.5);
  g.add(tower);

  for (const tx of [-4.7, 4.7]) {
    for (const tz of [-4.7, 4.7]) {
      const turret = new THREE.Mesh(new THREE.BoxGeometry(1.7, 32.2, 1.7), ARCH_MATS.limestone);
      turret.position.set(8.2 + tx, 16.1, -11.5 + tz);
      g.add(turret);
    }
  }
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.5, 8), ARCH_MATS.steelMullion);
  flagPole.position.set(8.2, 33.2, -11.5);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.35, 0.08), ARCH_MATS.brassGold);
  flag.position.set(9.4, 35.4, -11.5);
  g.add(flagPole, flag);

  addDimensionalSign(g, makeSign, 'MICHIGAN UNION', {
    x: 13.4, y: 6.2, z: -2.5, rotY: Math.PI / 2, w: 9.5, h: 2.1,
  });

  return g;
}

// 4. MICHIGAN LAW QUADRANGLE — Cook Legal Research Gothic Cathedral Hall + Twin Lawyers Club Gatehouse Towers!
export function buildLawQuadReadingRoom3D(makeSign) {
  const g = new THREE.Group();

  const hall = build3DArchitecturalWing({
    w: 58, d: 15.5, h: 19.5,
    wallMat: getPhotoFacadeMaterial('law_quad', ARCH_MATS.limestone),
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 9, baysZ: 3, stories: 1,
    groundHeight: 4.2,
    pierWidth: 1.3,
    pierDepth: 0.65,
    archedTopWindows: true,
    roofType: 'gable_ew',
    roofHeight: 5.8,
  });
  g.add(hall);

  // Rhythmic Gothic Stepped Exterior Limestone Buttresses + Carved Pinnacles + Copper Fleche Spire!
  for (let bx = -25.5; bx <= 25.5; bx += 6.375) {
    for (const sz of [-1, 1]) {
      const bLower = new THREE.Mesh(new THREE.BoxGeometry(1.35, 13, 2.2), ARCH_MATS.limestone);
      bLower.position.set(bx, 6.5, sz * 8.4);
      bLower.castShadow = true;
      const bUpper = new THREE.Mesh(new THREE.BoxGeometry(1.05, 8.5, 1.4), ARCH_MATS.limestoneLight);
      bUpper.position.set(bx, 16.5, sz * 8.1);
      const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.8, 4), ARCH_MATS.limestoneLight);
      pinnacle.rotation.y = Math.PI / 4;
      pinnacle.position.set(bx, 22.6, sz * 8.1);
      g.add(bLower, bUpper, pinnacle);
    }
  }

  // Steep Copper Fleche Spire on Roof Ridge + Arched Gothic Stone Entrance Porch
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.5, 8), ARCH_MATS.copperPatina);
  fleche.position.set(0, 28.5, 0);
  const porch = new THREE.Mesh(new THREE.BoxGeometry(7.5, 7.5, 3.6), ARCH_MATS.limestone);
  porch.position.set(-8, 3.75, -9.2);
  const porchRoof = createPitchedRoofMesh(7.6, 3.8, 2.4, ARCH_MATS.slateRoof, false);
  porchRoof.position.set(-8, 7.5, -9.2);
  g.add(fleche, porch, porchRoof);

  addDimensionalSign(g, makeSign, 'COOK LEGAL RESEARCH • LAW QUAD', {
    x: 10, y: 5.2, z: -8.3, rotY: Math.PI, w: 16, h: 2.4,
  });

  return g;
}

export function buildLawyersClubTower3D() {
  const g = new THREE.Group();

  // Twin Octagonal-Turreted Gothic Gatehouse Towers connected over a vaulted Gothic arch!
  for (const oz of [-7.2, 7.2]) {
    const t = build3DArchitecturalWing({
      w: 12.5, d: 9.2, h: 24.5,
      wallMat: ARCH_MATS.limestone,
      trimMat: ARCH_MATS.limestoneLight,
      baysX: 2, baysZ: 2, stories: 4,
      archedTopWindows: true,
      roofType: 'hip',
      roofMat: ARCH_MATS.slateRoof,
      roofHeight: 3.8,
    });
    t.position.z = oz;
    g.add(t);

    for (const cx of [-5.8, 5.8]) {
      for (const cz of [-4.2, 4.2]) {
        const spirelet = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.2, 6), ARCH_MATS.copperPatina);
        spirelet.position.set(cx, 27.2, oz + cz);
        g.add(spirelet);
      }
    }
  }

  // Connecting Upper Bridge Archway between the twin Gothic Towers
  const bridge = build3DArchitecturalWing({
    w: 10.5, d: 6.0, h: 14.5,
    wallMat: ARCH_MATS.limestone,
    baysX: 2, baysZ: 2, stories: 2,
    groundHeight: 6.5,
    roofType: 'gable_ns',
    roofHeight: 3.4,
  });
  bridge.position.y = 6.5;
  g.add(bridge);

  return g;
}

// 5. HARLAN HATCHER GRADUATE LIBRARY — Albert Kahn Ornate North Reading Hall + Stepped 8-Story South Stack Tower!
export function buildHatcherLibrary3D(makeSign) {
  const g = new THREE.Group();

  const kahnNorth = build3DArchitecturalWing({
    w: 38, d: 13, h: 19.5,
    wallMat: getPhotoFacadeMaterial('hatcher_library', UM_RED_BRICK),
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 7, baysZ: 3, stories: 2,
    groundHeight: 5.2,
    pierWidth: 1.25,
    pierDepth: 0.55,
    roofType: 'flat_cornice',
  });
  kahnNorth.position.z = -3.5;
  g.add(kahnNorth);

  // 3D Carved White Limestone Circular Medallions & Covered Diag Entrance Steps on North Face (-Z)
  for (let mx = -14; mx <= 14; mx += 5.6) {
    const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.35, 16), ARCH_MATS.limestoneLight);
    medallion.rotation.x = Math.PI / 2;
    medallion.position.set(mx, 6.4, -10.15);
    g.add(medallion);
  }
  const steps = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 3.6), ARCH_MATS.limestone);
  steps.position.set(0, 0.7, -11.4);
  g.add(steps);

  // 8-Story Mid-Century South Book-Stack High-Rise Tower!
  const southStacks = build3DArchitecturalWing({
    w: 26, d: 11, h: 33.5,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestone,
    baysX: 8, baysZ: 3, stories: 7,
    groundHeight: 4.5,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  southStacks.position.z = 4.5;
  g.add(southStacks);

  addDimensionalSign(g, makeSign, 'HATCHER GRADUATE LIBRARY', {
    x: 0, y: 4.6, z: -10.25, rotY: Math.PI, w: 18, h: 2.3,
  });

  return g;
}

// 6. HILL AUDITORIUM — Recessed 4-Column Limestone Grand Concert Loggia + Parabolic Brick Auditorium Shell!
export function buildHillAuditorium3D(makeSign) {
  const g = new THREE.Group();

  const frontBlock = build3DArchitecturalWing({
    w: 33, d: 14, h: 20.5,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 5, baysZ: 3, stories: 3,
    groundHeight: 4.5,
    roofType: 'hip',
    roofMat: ARCH_MATS.copperPatina,
    roofHeight: 2.8,
  });
  frontBlock.position.z = 4;
  g.add(frontBlock);

  // Grand Recessed 4-Column Limestone Entry Loggia facing North University (+Z)
  const loggiaFrame = new THREE.Mesh(new THREE.BoxGeometry(24, 14.5, 2.2), ARCH_MATS.limestoneLight);
  loggiaFrame.position.set(0, 7.8, 10.6);
  const recessedGlass = new THREE.Mesh(new THREE.BoxGeometry(21, 12.2, 2.5), ARCH_MATS.darkGlass);
  recessedGlass.position.set(0, 7.6, 10.6);
  g.add(loggiaFrame, recessedGlass);

  for (const cx of [-7.5, -2.5, 2.5, 7.5]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 12.5, 16), ARCH_MATS.limestoneLight);
    col.position.set(cx, 7.5, 11.4);
    col.castShadow = true;
    g.add(col);
  }
  const plazaSteps = new THREE.Mesh(new THREE.BoxGeometry(25, 1.3, 3.8), ARCH_MATS.limestone);
  plazaSteps.position.set(0, 0.65, 12.6);
  g.add(plazaSteps);

  // Curved Parabolic 3D Rear Auditorium Shell!
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 16.0, 19.5, 22), UM_RED_BRICK);
  shell.position.set(0, 9.75, -4.5);
  shell.castShadow = true;
  const shellDome = new THREE.Mesh(new THREE.ConeGeometry(15.2, 3.4, 22), ARCH_MATS.copperPatina);
  shellDome.position.set(0, 21.2, -4.5);
  g.add(shell, shellDome);

  addDimensionalSign(g, makeSign, 'HILL AUDITORIUM', {
    x: 0, y: 16.4, z: 11.4, rotY: 0, w: 18, h: 2.2, bg: '#7d2f24', fg: '#e4ddd0',
  });

  return g;
}

// 7. NICKELS ARCADE — WALKABLE / RIDEABLE VAULTED GLASS SHOPPING GALLERIA BETWEEN TWO 3D BEAUX-ARTS WINGS!
export function buildNickelsArcade3D(makeSign) {
  const g = new THREE.Group();

  // North & South 3-Story Beaux-Arts Terracotta & Buff-Brick Wings leaving a 9.0m wide open central passage!
  for (const sideZ of [-1, 1]) {
    const wing = build3DArchitecturalWing({
      w: 34, d: 9.4, h: 15.2,
      wallMat: BUFF_BRICK,
      trimMat: ARCH_MATS.limestoneLight,
      baysX: 8, baysZ: 2, stories: 2,
      groundHeight: 4.4,
      hasStorefront: true,
      roofType: 'flat_cornice',
    });
    wing.position.z = sideZ * 9.3;
    g.add(wing);
  }

  // Red-Quarried Tile Interior Promenade Floor running straight through the Arcade!
  const tileFloor = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.28, 9.2), ARCH_MATS.redTileRoof);
  tileFloor.position.y = 0.14;
  tileFloor.receiveShadow = true;
  g.add(tileFloor);

  // Translucent 3D Steel-Ribbed Barrel-Vault Glass Skylight spanning overhead (y = 14.5..19.2)!
  const vaultGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(5.0, 5.0, 34.4, 18, 1, false, 0, Math.PI),
    ARCH_MATS.skylightGlass
  );
  vaultGlass.rotation.z = Math.PI / 2;
  vaultGlass.position.y = 14.8;
  g.add(vaultGlass);

  // Steel Skylight Arch Ribs + Hanging Globe Lanterns + Teal & Maize NICKELS ARCADE Hanging Banners!
  const bannerMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 });
  for (let rx = -15; rx <= 15; rx += 5) {
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(5.05, 0.14, 8, 18, Math.PI),
      ARCH_MATS.darkIron
    );
    rib.rotation.y = Math.PI / 2;
    rib.position.set(rx, 14.8, 0);
    g.add(rib);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), ARCH_MATS.warmWindowGlass);
    globe.position.set(rx, 13.6, 0);
    g.add(globe);

    if (rx % 10 === 0) {
      for (const bz of [-3.2, 3.2]) {
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 1.3), bannerMat);
        flag.position.set(rx, 9.8, bz);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 1.32), ARCH_MATS.brassGold);
        trim.position.set(rx, 8.5, bz);
        g.add(flag, trim);
      }
    }
  }

  // Beaux-Arts Triumphal Limestone Portal Pediments on State St (+X) & Maynard (-X) ends
  for (const sx of [-1, 1]) {
    for (const pz of [-4.8, 4.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 13.5, 14), ARCH_MATS.limestoneLight);
      col.position.set(sx * 17.2, 6.75, pz);
      g.add(col);
    }
    const header = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 11.2), ARCH_MATS.limestoneLight);
    header.position.set(sx * 17.2, 14.2, 0);
    g.add(header);
  }

  addDimensionalSign(g, makeSign, 'NICKELS ARCADE • 1918', {
    x: 17.85, y: 14.2, z: 0, rotY: Math.PI / 2, w: 10.2, h: 1.85, bg: '#0f172a', fg: '#fcd34d',
  });

  return g;
}

// 8. MICHIGAN THEATER — 3D Romanesque Triple Arches, Twin Moorish Rooftop Domes, Trapezoidal Bulb Marquee & Vertical MICHIGAN Blade!
export function buildMichiganTheater3D(makeSign) {
  const g = new THREE.Group();

  const auditorium = build3DArchitecturalWing({
    w: 32, d: 28, h: 19.2,
    wallMat: BUFF_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 5, baysZ: 5, stories: 3,
    groundHeight: 5.0,
    hasStorefront: true,
    archedTopWindows: true,
    roofType: 'flat_cornice',
  });
  g.add(auditorium);

  // 3 Sculpted 3D Semicircular Romanesque Limestone Window Arches on Liberty St South Facade (+Z)
  for (const ax of [-4.8, 0, 4.8]) {
    const archRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.35, 10, 18, Math.PI),
      ARCH_MATS.limestoneLight
    );
    archRing.position.set(ax, 13.2, 14.2);
    g.add(archRing);

    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 4.8, 10), ARCH_MATS.limestoneLight);
    col.position.set(ax - 2.1, 10.8, 14.2);
    const colR = col.clone();
    colR.position.x = ax + 2.1;
    g.add(col, colR);
  }

  // Twin Octagonal White-and-Blue Moorish Rooftop Turret Domes!
  const blueDomeMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35, metalness: 0.25 });
  for (const tx of [-9.5, 9.5]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 20.5, 1.2), ARCH_MATS.limestoneLight);
    pier.position.set(tx, 10.25, 14.1);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.1, 3.0, 8), ARCH_MATS.precastWhite);
    drum.position.set(tx, 21.0, 12.5);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.95, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      blueDomeMat
    );
    dome.position.set(tx, 22.5, 12.5);
    g.add(pier, drum, dome);
  }

  // Projecting 3D Illuminated Trapezoidal Bulb Marquee + Vertical MICHIGAN Blade Sign!
  const marqueeCanopy = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.9, 4.6), ARCH_MATS.bronze);
  marqueeCanopy.position.set(-1.0, 5.4, 16.0);
  marqueeCanopy.castShadow = true;
  g.add(marqueeCanopy);

  if (makeSign) {
    const mTex = makeSign('MICHIGAN THEATER', {
      bg: '#111827', fg: '#fef08a', border: '#f59e0b', subText: 'HISTORIC 1928 MOVIE PALACE • LIVE STAGE',
    });
    const frontBoard = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 2.4), new THREE.MeshBasicMaterial({ map: mTex }));
    frontBoard.position.set(-1.0, 5.4, 18.35);
    g.add(frontBoard);

    const vTex = makeSign('M I C H I G A N', {
      bg: '#1e3a8a', fg: '#ffffff', border: '#f59e0b', width: 512, height: 128, fontSize: 52,
    });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.25, 13.8, 3.5), ARCH_MATS.bronze);
    blade.position.set(-8.2, 13.8, 16.0);
    for (const sx of [-0.66, 0.66]) {
      const vPlane = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 2.9), new THREE.MeshBasicMaterial({ map: vTex }));
      vPlane.position.set(-8.2 + sx, 13.8, 16.0);
      vPlane.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      vPlane.rotation.z = Math.PI / 2;
      g.add(vPlane);
    }
    g.add(blade);
  }

  return g;
}

// 9. TOWER PLAZA — 26-Story International High-Rise with 36 Full-Height 3D Precast Concrete Vertical Fins & Blinking Radio Mast!
export function buildTowerPlaza3D(animatedList) {
  const g = new THREE.Group();

  // Recessed ground-floor commercial piloti colonnade
  const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(20.5, 4.8, 20.5), ARCH_MATS.warmWindowGlass);
  lobbyGlass.position.y = 2.4;
  g.add(lobbyGlass);

  // Dark bronze-tinted 3D reflective glass core (stories 2..26)
  const glassTower = new THREE.Mesh(new THREE.BoxGeometry(22.6, 46.5, 22.6), ARCH_MATS.darkGlass);
  glassTower.position.y = 28.0;
  glassTower.castShadow = true;
  g.add(glassTower);

  // Scattered warmly-lit condominium rooms inside the 3D glass core for authentic evening depth!
  for (let k = 0; k < 14; k++) {
    const litApt = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.7, 22.75), ARCH_MATS.warmWindowGlass);
    litApt.position.set(((k * 7) % 15) - 7.5, 8 + k * 3.1, 0);
    if (k % 2 === 1) litApt.rotation.y = Math.PI / 2;
    g.add(litApt);
  }

  // Dark spandrel slab bands every floor
  for (let fy = 5.0; fy <= 50.5; fy += 2.15) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(23.1, 0.65, 23.1), ARCH_MATS.graniteDark);
    slab.position.y = fy;
    g.add(slab);
  }

  // 9 Full-Height 3D Precast White Concrete Vertical Structural Fins on All 4 Elevations!
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const face = new THREE.Group();
    face.rotation.y = rot;
    for (let i = 0; i <= 8; i++) {
      const fx = -11.5 + (i / 8) * 23.0;
      const finW = (i === 0 || i === 8) ? 1.15 : 0.52;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(finW, 51.5, 0.85), ARCH_MATS.precastWhite);
      fin.position.set(fx, 25.75, 11.65);
      fin.castShadow = true;
      face.add(fin);
    }
    g.add(face);
  }

  // Precast Concrete Crown Cap + Mechanical Penthouse + Blinking Red Aviation Radio Mast
  const crown = new THREE.Mesh(new THREE.BoxGeometry(24.2, 2.2, 24.2), ARCH_MATS.precastWhite);
  crown.position.y = 52.3;
  const mech = new THREE.Mesh(new THREE.BoxGeometry(11, 3.4, 11), ARCH_MATS.graniteDark);
  mech.position.set(-2, 55.0, -2);
  g.add(crown, mech);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.38, 10.5, 8), ARCH_MATS.steelMullion);
  mast.position.set(6, 58.2, 5);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), beaconMat);
  beacon.position.set(6, 63.6, 5);
  g.add(mast, beacon);

  if (animatedList) {
    animatedList.push({
      update(t) {
        beaconMat.color.setHex(Math.sin(t * 4.5) > 0 ? 0xff1744 : 0x450a0a);
      },
    });
  }

  return g;
}

// 10. ZINGERMAN'S DELICATESSEN + TEAL NEXT DOOR CAFE GABLE HOUSE!
export function buildZingermans3D(makeSign) {
  const g = new THREE.Group();

  // Historic 1902 2-Story Red-Brick Romanesque Corner Deli
  const deli = build3DArchitecturalWing({
    w: 18, d: 21, h: 13.2,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestone,
    baysX: 3, baysZ: 4, stories: 1,
    groundHeight: 5.0,
    hasStorefront: true,
    awningColor: 0x14532d,
    awningFaces: ['north', 'west'],
    archedTopWindows: true,
    roofType: 'flat_cornice',
  });
  g.add(deli);

  // Corbeled stepped brick cornice crest on North Kingsley front (-Z)
  const crest = new THREE.Mesh(new THREE.BoxGeometry(10, 1.3, 1.0), UM_RED_BRICK);
  crest.position.set(0, 14.3, -10.2);
  g.add(crest);

  addDimensionalSign(g, makeSign, "422 ZINGERMAN'S DELICATESSEN", {
    x: 0, y: 5.3, z: -10.85, rotY: Math.PI, w: 16.5, h: 2.1, bg: '#111827', fg: '#fde047',
  });

  // Adjoining 2-Story Teal-Green Clapboard Next Door Cafe Gable House (+15.5m East)!
  const cafe = build3DArchitecturalWing({
    w: 12.5, d: 17, h: 9.6,
    wallMat: TEAL_CLAPBOARD,
    trimMat: ARCH_MATS.precastWhite,
    baysX: 2, baysZ: 3, stories: 1,
    groundHeight: 4.0,
    hasStorefront: true,
    roofType: 'gable_ns',
    roofHeight: 4.2,
  });
  cafe.position.set(15.8, 0, 1.2);
  g.add(cafe);

  // Outdoor Patio Tables & Blue Umbrellas
  const blueUmbMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.68 });
  for (const ux of [-5, 7, 15.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6), ARCH_MATS.darkIron);
    pole.position.set(ux, 1.3, -13.2);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.0, 8), blueUmbMat);
    umb.position.set(ux, 2.7, -13.2);
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.12, 10), ARCH_MATS.mahoganyWood);
    tbl.position.set(ux, 0.95, -13.2);
    g.add(pole, umb, tbl);
  }

  return g;
}

// 11. KERRYTOWN MARKET & SHOPS — Brick Mill Hall, Glass Conservatory Atrium, Flower-Clock Chime Tower & Farmers Market Shed!
export function buildKerrytownMarket3D(makeSign) {
  const g = new THREE.Group();

  const mill = build3DArchitecturalWing({
    w: 40, d: 24, h: 13.8,
    wallMat: SALMON_BRICK,
    trimMat: ARCH_MATS.limestone,
    baysX: 7, baysZ: 4, stories: 2,
    groundHeight: 4.6,
    hasStorefront: true,
    awningColor: 0x991b1b,
    awningFaces: ['north'],
    roofType: 'gable_ew',
    roofHeight: 3.0,
  });
  g.add(mill);

  // 2-Story Dark-Steel & Glass Corner Conservatory Entrance Atrium
  const conservatory = build3DArchitecturalWing({
    w: 11, d: 9, h: 11.5,
    wallMat: ARCH_MATS.darkIron,
    trimMat: ARCH_MATS.darkIron,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 3, baysZ: 2, stories: 2,
    pierWidth: 0.35,
    groundHeight: 0.4,
    roofType: 'flat_cornice',
  });
  conservatory.position.set(3, 0, -11.5);
  g.add(conservatory);

  // Signature 4-Story Brick Chime Clock Tower + 3D Red-and-Gold Flower Clocks + Open Bell Cupola!
  const tower = new THREE.Mesh(new THREE.BoxGeometry(6.8, 19.5, 6.8), SALMON_BRICK);
  tower.position.set(-10.5, 9.75, -10.5);
  tower.castShadow = true;
  g.add(tower);

  const petalMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const flower = new THREE.Group();
    flower.position.set(-10.5 + Math.sin(rot) * 3.5, 16.0, -10.5 + Math.cos(rot) * 3.5);
    flower.rotation.y = rot;
    for (let p = 0; p < 8; p++) {
      const ang = (p / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.2, 10), petalMat);
      petal.rotation.x = Math.PI / 2;
      petal.position.set(Math.cos(ang) * 1.05, Math.sin(ang) * 1.05, 0);
      flower.add(petal);
    }
    const center = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.28, 12), ARCH_MATS.brassGold);
    center.rotation.x = Math.PI / 2;
    flower.add(center);
    g.add(flower);
  }

  // Open Steel Bell Cupola & Copper Pyramid Roof
  for (const cx of [-2.8, 2.8]) {
    for (const cz of [-2.8, 2.8]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.2, 0.45), ARCH_MATS.darkIron);
      post.position.set(-10.5 + cx, 21.6, -10.5 + cz);
      g.add(post);
    }
  }
  const bell = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 12), ARCH_MATS.bronze);
  bell.position.set(-10.5, 21.8, -10.5);
  const cupolaRoof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 3.6, 4), ARCH_MATS.copperPatina);
  cupolaRoof.rotation.y = Math.PI / 4;
  cupolaRoof.position.set(-10.5, 25.4, -10.5);
  g.add(bell, cupolaRoof);

  // Open-Air Green Farmers Market Pavilion Shed on West Side
  const marketRoof = createPitchedRoofMesh(14, 18, 2.2, ARCH_MATS.copperPatina, false);
  marketRoof.position.set(-27.5, 5.2, -2);
  g.add(marketRoof);
  for (const px of [-33.5, -21.5]) {
    for (const pz of [-9.5, 0, 5.5]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 5.2, 8), ARCH_MATS.darkIron);
      p.position.set(px, 2.6, pz);
      g.add(p);
    }
  }

  addDimensionalSign(g, makeSign, 'KERRYTOWN MARKET & SHOPS', {
    x: 4, y: 12.6, z: -12.4, rotY: Math.PI, w: 17, h: 2.2, bg: '#78350f', fg: '#fef08a',
  });

  return g;
}

// 12. LURIE BELL TOWER — Charles Moore's Postmodern Twin-Base Brick Pavilions, Flared Concrete Corbel & Stepped Belfry Fins!
export function buildLurieTower3D() {
  const g = new THREE.Group();

  // Twin Battered Salmon-Brick Base Pavilions with Sloped Dark-Slate Collars
  for (const sx of [-3.6, 3.6]) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 10.5, 9.2), SALMON_BRICK);
    base.position.set(sx, 5.25, 0);
    base.castShadow = true;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 3.6, 4), ARCH_MATS.slateRoof);
    collar.rotation.y = Math.PI / 4;
    collar.scale.set(0.95, 1, 1.7);
    collar.position.set(sx, 12.3, 0);
    g.add(base, collar);
  }

  // Central Salmon-Brick Shaft + Recessed Black-and-White Chevron Acoustic Channel
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(7.6, 38, 7.6), SALMON_BRICK);
  shaft.position.y = 19.0;
  shaft.castShadow = true;
  const darkChannel = new THREE.Mesh(new THREE.BoxGeometry(1.3, 36, 8.0), ARCH_MATS.darkIron);
  darkChannel.position.y = 19.0;
  g.add(shaft, darkChannel);

  for (let cy = 15; cy <= 33; cy += 1.8) {
    const chev = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 8.12), ARCH_MATS.precastWhite);
    chev.position.y = cy;
    g.add(chev);
  }

  // Dramatic 45° Flared White Precast-Concrete Cantilevered Corbel Shelf (y = 33..37)!
  const corbel = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 4.8, 4.0, 4), ARCH_MATS.precastWhite);
  corbel.rotation.y = Math.PI / 4;
  corbel.position.y = 35.2;
  corbel.castShadow = true;
  g.add(corbel);

  // Upper Bell Chamber Dark Louver Core + Stepped White Concrete Vertical Belfry Fins!
  const belfryDark = new THREE.Mesh(new THREE.BoxGeometry(7.0, 13.5, 7.0), ARCH_MATS.darkIron);
  belfryDark.position.y = 43.8;
  g.add(belfryDark);

  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const face = new THREE.Group();
    face.rotation.y = rot;
    for (const [fx, fh] of [[-2.4, 11.5], [-0.9, 13.2], [0.9, 13.2], [2.4, 11.5]]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.95, fh, 1.35), ARCH_MATS.precastWhite);
      fin.position.set(fx, 37.2 + fh / 2, 3.85);
      fin.castShadow = true;
      face.add(fin);
    }
    g.add(face);
  }

  // Open White-Steel Grid Pyramidal Crown!
  const crownGlass = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.8, 7.4), ARCH_MATS.blueCurtainGlass);
  crownGlass.position.y = 51.5;
  const pyramid = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3.8, 4), ARCH_MATS.precastWhite);
  pyramid.rotation.y = Math.PI / 4;
  pyramid.position.y = 54.8;
  g.add(crownGlass, pyramid);

  return swapWithLandmarkGltf(g, './assets/models/lurie_tower.glb', 10.5, 12.0, 56);
}

// 13. BOB & BETTY BEYSTER BUILDING (CSE / EECS) — Piloti Colonnade, 3D White Precast Eggcrate Brise-Soleil & Twin-Heart Sculpture!
export function buildBeysterEecs3D(makeSign) {
  const g = new THREE.Group();

  // Ground-Floor Recessed Blue-Glass Piloti Colonnade + Round Precast Concrete Columns
  const groundGlass = new THREE.Mesh(new THREE.BoxGeometry(40, 4.6, 22), ARCH_MATS.blueCurtainGlass);
  groundGlass.position.y = 2.3;
  g.add(groundGlass);

  for (let cx = -18; cx <= 18; cx += 6) {
    for (const cz of [-11.8, 11.8]) {
      const piloti = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.6, 12), ARCH_MATS.precastWhite);
      piloti.position.set(cx, 2.3, cz);
      piloti.castShadow = true;
      g.add(piloti);
    }
  }

  // Upper 3-Story Salmon/Orange-Brick & Blue-Glass Academic Block
  const upperBrick = new THREE.Mesh(new THREE.BoxGeometry(43.5, 15.8, 25.5), SALMON_BRICK);
  upperBrick.position.y = 12.5;
  upperBrick.castShadow = true;
  g.add(upperBrick);

  // North L-Wing Extension
  const northWing = build3DArchitecturalWing({
    w: 18, d: 14, h: 20.2,
    wallMat: SALMON_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 4, baysZ: 3, stories: 4,
    roofType: 'flat_cornice',
  });
  northWing.position.set(-12.5, 0, -16);
  g.add(northWing);

  // Signature 3D White Precast Concrete Eggcrate Brise-Soleil Sunshade Grids on South & East Facades!
  const addEggcrateGrid = (bx, bz, spanW, rotY) => {
    const rig = new THREE.Group();
    rig.position.set(bx, 12.6, bz);
    rig.rotation.y = rotY;
    const glassBack = new THREE.Mesh(new THREE.BoxGeometry(spanW - 0.6, 12.6, 0.5), ARCH_MATS.blueCurtainGlass);
    rig.add(glassBack);

    const cols = Math.round(spanW / 3.4);
    for (let i = 0; i <= cols; i++) {
      const vx = -spanW / 2 + (i / cols) * spanW;
      const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 13.0, 1.15), ARCH_MATS.precastWhite);
      vFin.position.set(vx, 0, 0.35);
      vFin.castShadow = true;
      rig.add(vFin);
    }
    for (let r = 0; r <= 3; r++) {
      const hy = -6.3 + (r / 3) * 12.6;
      const hFin = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.4, 0.42, 1.25), ARCH_MATS.precastWhite);
      hFin.position.set(0, hy, 0.4);
      hFin.castShadow = true;
      rig.add(hFin);
    }
    g.add(rig);
  };

  addEggcrateGrid(-6, 12.85, 22, 0);
  addEggcrateGrid(21.85, 0, 17, Math.PI / 2);

  // Projecting 3-Story Faceted Glass Curtain-Wall Staircase & Entry Atrium Cube!
  const atrium = build3DArchitecturalWing({
    w: 11.5, d: 6.5, h: 18.5,
    wallMat: ARCH_MATS.steelMullion,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 4, baysZ: 2, stories: 4,
    pierWidth: 0.28,
    groundHeight: 0.4,
    roofType: 'flat_cornice',
  });
  atrium.position.set(11.5, 0, 14.5);
  g.add(atrium);

  // Silver Metal Rooftop Mechanical Penthouse
  const roofPent = new THREE.Mesh(new THREE.BoxGeometry(34, 2.8, 16), ARCH_MATS.steelMullion);
  roofPent.position.y = 21.8;
  g.add(roofPent);

  // Iconic Red Twin-Heart Sculpture on Beyster Plaza!
  const heartMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.38, metalness: 0.25 });
  const ped = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.4, 1.4), ARCH_MATS.graniteDark);
  ped.position.set(15.5, 0.2, 19.2);
  const hL = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 10), heartMat);
  hL.scale.set(0.9, 1.35, 0.65);
  hL.rotation.z = 0.28;
  hL.position.set(15.0, 1.3, 19.2);
  const hR = hL.clone();
  hR.rotation.z = -0.28;
  hR.position.x = 16.0;
  g.add(ped, hL, hR);

  addDimensionalSign(g, makeSign, 'BOB & BETTY BEYSTER • CSE / EECS', {
    x: 11.5, y: 5.2, z: 18.0, rotY: 0, w: 12.5, h: 1.9,
  });

  return swapWithLandmarkGltf(g, './assets/models/beyster_eecs.glb', 44, 26, 24);
}

// 14. DUDERSTADT CENTER ("THE DUDE") — Double-Height Brick Colonnade Walkway, Precast Bands & Recessed Ribbon Windows!
export function buildDuderstadt3D(makeSign) {
  const g = new THREE.Group();

  const core = build3DArchitecturalWing({
    w: 36, d: 21, h: 18.8,
    wallMat: SALMON_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    baysX: 7, baysZ: 4, stories: 3,
    groundHeight: 5.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  core.position.z = -1.8;
  g.add(core);

  // Double-Height Covered South Promenade Colonnade Pillars + Overhanging Soffit Roof!
  const soffit = new THREE.Mesh(new THREE.BoxGeometry(38.5, 1.4, 5.5), ARCH_MATS.limestoneLight);
  soffit.position.set(0, 18.2, 10.6);
  soffit.castShadow = true;
  g.add(soffit);

  for (let px = -17.5; px <= 17.5; px += 5.83) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.4, 17.5, 1.4), SALMON_BRICK);
    col.position.set(px, 8.75, 12.4);
    col.castShadow = true;
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 1.6), ARCH_MATS.limestone);
    base.position.set(px, 0.9, 12.4);
    g.add(col, base);
  }

  addDimensionalSign(g, makeSign, 'JAMES & ANNE DUDERSTADT CENTER', {
    x: 0, y: 18.2, z: 13.55, rotY: 0, w: 19, h: 2.0,
  });

  return g;
}

// 15. ROSS SCHOOL OF BUSINESS — Ribbed Terracotta Sandstone Wings, Blue-Glass Winter Garden, Limestone Colonnade & Sky Lounge!
export function buildRossBusiness3D(makeSign) {
  const g = new THREE.Group();

  const mainTerracotta = build3DArchitecturalWing({
    w: 21.5, d: 31.5, h: 20.5,
    wallMat: TERRACOTTA_ROSS,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 5, baysZ: 7, stories: 4,
    groundHeight: 4.5,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(mainTerracotta);

  // Cantilevered Top-Floor Blue-Glass Executive Sky-Lounge Box!
  const skyLounge = build3DArchitecturalWing({
    w: 19.5, d: 28.5, h: 5.2,
    wallMat: ARCH_MATS.steelMullion,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 6, baysZ: 8, stories: 1,
    pierWidth: 0.25,
    groundHeight: 0.2,
    roofType: 'flat_cornice',
  });
  skyLounge.position.set(1.2, 20.6, 0);
  g.add(skyLounge);

  // East Entrance Glass Canopy + 5 Square Indiana Limestone Colonnade Pillars facing East University (+X)
  const glassCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 24), ARCH_MATS.skylightGlass);
  glassCanopy.position.set(12.4, 9.2, 0);
  g.add(glassCanopy);

  for (let pz = -10; pz <= 10; pz += 5) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 9.2, 1.1), ARCH_MATS.limestoneLight);
    pillar.position.set(13.6, 4.6, pz);
    pillar.castShadow = true;
    g.add(pillar);
  }

  addDimensionalSign(g, makeSign, 'ROSS SCHOOL OF BUSINESS', {
    x: 11.2, y: 10.6, z: 0, rotY: Math.PI / 2, w: 17, h: 2.2,
  });

  return g;
}

// 16. MICHIGAN MEDICINE HOSPITAL & YOST ICE ARENA
export function buildMichiganMedicine3D(makeSign) {
  const g = new THREE.Group();

  // Wide Clinical Diagnostic Podium (4 stories)
  const podium = build3DArchitecturalWing({
    w: 55, d: 27, h: 14.5,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 11, baysZ: 5, stories: 3,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(podium);

  // Stepped 11-Story Precast Waffle-Grid & Reflective Blue-Glass Inpatient Towers!
  const towerEast = build3DArchitecturalWing({
    w: 25, d: 19, h: 35.5,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 6, baysZ: 5, stories: 6,
    groundHeight: 14.5,
    roofType: 'flat_cornice',
  });
  towerEast.position.set(11, 0, -1);
  g.add(towerEast);

  const towerWest = build3DArchitecturalWing({
    w: 22, d: 17, h: 28.5,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 5, baysZ: 4, stories: 4,
    groundHeight: 14.5,
    roofType: 'flat_cornice',
  });
  towerWest.position.set(-13, 0, -1);
  g.add(towerWest);

  // Rooftop Helipad Deck
  if (makeSign) {
    const hTex = makeSign('H', {
      bg: '#1e293b', fg: '#fde047', border: '#fde047', width: 256, height: 256, fontSize: 150,
    });
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: hTex }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(11, 36.3, -1);
    g.add(pad);
  }

  addDimensionalSign(g, makeSign, 'MICHIGAN MEDICINE • EMERGENCY', {
    x: 0, y: 5.5, z: 13.9, rotY: 0, w: 21, h: 2.4, bg: '#00274c', fg: '#38bdf8',
  });

  return g;
}

export function buildYostArena3D(makeSign) {
  const g = new THREE.Group();

  const fieldhouse = build3DArchitecturalWing({
    w: 35, d: 31, h: 16.8,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 7, baysZ: 6, stories: 2,
    groundHeight: 3.6,
    archedTopWindows: true,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.redTileRoof,
    roofHeight: 5.2,
  });
  g.add(fieldhouse);

  // Barrel-Vaulted Clerestory Monitor Roof + Projecting South Ticket Gable Pavilion
  const monitor = new THREE.Mesh(
    new THREE.CylinderGeometry(7.5, 7.5, 29, 16, 1, false, 0, Math.PI),
    ARCH_MATS.slateRoof
  );
  monitor.rotation.x = Math.PI / 2;
  monitor.position.y = 20.5;
  g.add(monitor);

  const ticketPavilion = build3DArchitecturalWing({
    w: 16, d: 4.5, h: 10.5,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    baysX: 3, baysZ: 1, stories: 1,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.redTileRoof,
    roofHeight: 2.8,
  });
  ticketPavilion.position.set(0, 0, 16.5);
  g.add(ticketPavilion);

  addDimensionalSign(g, makeSign, 'YOST ICE ARENA • MICHIGAN HOCKEY', {
    x: 0, y: 8.6, z: 19.0, rotY: 0, w: 15, h: 2.2,
  });

  return g;
}
