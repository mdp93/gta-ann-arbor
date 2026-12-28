import * as THREE from 'three';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
} from './architecture3D.js';
import { getPhotoFacadeMaterial, createPhotoFacadePanel } from './photoTextures.js';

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
const HATCHER_KAHN_BRICK = getMasonryMaterial('#7a2d23', '#4e1a13', { style: 'brick', repeatX: 4, repeatY: 4 });
const LAW_SEAM_GRANITE = getMasonryMaterial('#8d7e6a', '#645746', { style: 'limestone', repeatX: 3, repeatY: 3 });
const LURIE_SALMON_BRICK = getMasonryMaterial('#c89375', '#996a50', { style: 'brick', repeatX: 4, repeatY: 4 });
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

// 3. MICHIGAN UNION — Native 3D Pond & Pond 1919 Collegiate Gothic Red Brick, Striped Limestone Friezes,
//    Pointed-Gothic Ballroom Tracery Windows, Arched Portal + Oriel, Slate Gables/Dormers & Square Corner Tower!
function buildGothicMullionWindowBay({
  w = 3.2,
  h = 3.4,
  cols = 2,
  rows = 2,
  arched = false,
  glassMat = ARCH_MATS.darkGlass,
  frameMat = ARCH_MATS.limestoneLight,
  mullionMat = ARCH_MATS.limestoneLight,
}) {
  const win = new THREE.Group();

  // Recessed Reflective / Warm-Lit Glass Backing
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w - 0.24, h - 0.24, 0.14), glassMat);
  glass.position.z = -0.18;
  win.add(glass);

  // Carved White Limestone Jambs, Projecting Sill & Header Lintel
  for (const sx of [-1, 1]) {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, h + 0.12, 0.34), frameMat);
    jamb.position.set(sx * (w * 0.5 - 0.06), 0, -0.05);
    win.add(jamb);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.24, 0.44), frameMat);
  sill.position.set(0, -h * 0.5 - 0.08, 0.0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.26, 0.38), frameMat);
  lintel.position.set(0, h * 0.5 + 0.08, -0.02);
  win.add(sill, lintel);

  // Vertical Stone Mullions & Horizontal Transoms
  for (let c = 1; c < cols; c++) {
    const mx = -w * 0.5 + (c / cols) * w;
    const vMul = new THREE.Mesh(new THREE.BoxGeometry(0.14, h - 0.12, 0.22), mullionMat);
    vMul.position.set(mx, 0, -0.1);
    win.add(vMul);
  }
  for (let r = 1; r < rows; r++) {
    const my = -h * 0.5 + (r / rows) * h;
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(w - 0.18, 0.1, 0.18), mullionMat);
    hBar.position.set(0, my, -0.11);
    win.add(hBar);
  }

  // Optional Pointed / Tudor Gothic Limestone Arch Hood Molding
  if (arched) {
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(w * 0.48, 0.14, 8, 16, Math.PI),
      frameMat
    );
    arch.position.set(0, h * 0.5 - 0.15, 0.04);
    win.add(arch);
  }

  return win;
}

export function buildMichiganUnion3D(makeSign, animatedList) {
  const g = new THREE.Group();

  // Dynamic evening window glow material shared across Union Ballroom & Tower leaded windows
  const unionWindowGlowMat = new THREE.MeshStandardMaterial({
    color: 0x1a344d,
    emissive: 0xf5b963,
    emissiveIntensity: 0.24,
    roughness: 0.12,
    metalness: 0.55,
  });

  // (A) Main North-South Collegiate Gothic Spine (x = -2.4, w = 18.8, d = 32.6, h = 17.6)
  const mainHall = build3DArchitecturalWing({
    w: 18.8, d: 32.6, h: 17.6,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: unionWindowGlowMat,
    mullionMat: ARCH_MATS.limestoneLight,
    baysX: 4, baysZ: 7, stories: 3,
    groundHeight: 3.2,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 5.6,
    hasDormers: true,
  });
  mainHall.position.x = -2.4;
  g.add(mainHall);

  // Rusticated Cut-Limestone Basement Plinth + Recessed Basement Window Trios around Main Spine
  const mainStoneBase = new THREE.Mesh(new THREE.BoxGeometry(19.3, 3.1, 33.1), ARCH_MATS.limestone);
  mainStoneBase.position.set(-2.4, 1.55, 0);
  mainStoneBase.castShadow = true;
  mainStoneBase.receiveShadow = true;
  const mainWaterTable = new THREE.Mesh(new THREE.BoxGeometry(19.65, 0.34, 33.45), ARCH_MATS.limestoneLight);
  mainWaterTable.position.set(-2.4, 3.22, 0);
  g.add(mainStoneBase, mainWaterTable);

  // Stepped Collegiate Gothic Gable-End Limestone Raking Parapets & Tall Tudor Brick Chimneys
  for (const sz of [-1, 1]) {
    const endGable = createPitchedRoofMesh(19.1, 0.55, 5.85, ARCH_MATS.limestoneLight, false);
    endGable.position.set(-2.4, 18.05, sz * 16.3);
    g.add(endGable);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.65, 6.8, 1.35), UM_RED_BRICK);
    chimney.position.set(-6.5, 22.4, sz * 11.2);
    chimney.castShadow = true;
    const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.42, 1.65), ARCH_MATS.limestoneLight);
    chimCap.position.set(-6.5, 25.95, sz * 11.2);
    g.add(chimney, chimCap);
  }

  // Copper Roof Ridge Cresting along Main Slate Gable
  const ridgeCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 33.2, 8), ARCH_MATS.copperPatina);
  ridgeCrest.rotation.x = Math.PI / 2;
  ridgeCrest.position.set(-2.4, 23.85, 0);
  g.add(ridgeCrest);

  // (B) South Ballroom / Pendleton Gothic Wing (facing State Street +X and Madison +Z — 100% Native 3D!)
  const ballroomCore = new THREE.Mesh(new THREE.BoxGeometry(8.2, 17.8, 14.6), UM_RED_BRICK);
  ballroomCore.position.set(5.2, 8.9, 9.1);
  ballroomCore.castShadow = true;
  ballroomCore.receiveShadow = true;
  g.add(ballroomCore);

  const ballroomPlinth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.1, 15.0), ARCH_MATS.limestone);
  ballroomPlinth.position.set(5.2, 1.55, 9.1);
  const ballroomLedge = new THREE.Mesh(new THREE.BoxGeometry(8.88, 0.32, 15.28), ARCH_MATS.limestoneLight);
  ballroomLedge.position.set(5.2, 3.22, 9.1);
  g.add(ballroomPlinth, ballroomLedge);

  // Pond & Pond Signature 4 Alternating White-Limestone & Red-Brick Horizontal Frieze Stripes on Ballroom Wing
  for (let s = 0; s < 4; s++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.56, 0.24, 14.92), ARCH_MATS.limestoneLight);
    stripe.position.set(5.2, 15.1 + s * 0.68, 9.1);
    g.add(stripe);
  }

  // Pitched Slate Roof + Twin Stone-Coped Dormer Parapet Gables over the Ballroom Wing!
  const ballroomRoof = createPitchedRoofMesh(8.0, 14.4, 3.8, ARCH_MATS.slateRoof, false);
  ballroomRoof.position.set(5.2, 17.8, 9.1);
  g.add(ballroomRoof);

  // Helper to build a Native 3D Michigan Union Ballroom Gothic Bay (Basement Trio + Tripartite 1F + Double-Height Pointed-Gothic Tracery 2F + Top Pair!)
  const addNativeBallroomBay = (bx, bz, rotY) => {
    const bay = new THREE.Group();
    bay.position.set(bx, 0, bz);
    bay.rotation.y = rotY;

    // Ground-level basement window trio set into the limestone plinth
    const baseWin = buildGothicMullionWindowBay({
      w: 3.1, h: 1.35, cols: 3, rows: 1, glassMat: ARCH_MATS.darkGlass,
    });
    baseWin.position.set(0, 1.65, 0.22);
    bay.add(baseWin);

    // 1st-Floor Tripartite Multi-Pane Leaded Window
    const firstWin = buildGothicMullionWindowBay({
      w: 3.7, h: 2.9, cols: 3, rows: 2, glassMat: unionWindowGlowMat,
    });
    firstWin.position.set(0, 5.2, 0.08);
    bay.add(firstWin);

    // 2nd/3rd-Floor Monumental Double-Height Pointed-Gothic Tracery Ballroom Window!
    const grandWin = buildGothicMullionWindowBay({
      w: 3.9, h: 5.5, cols: 3, rows: 3, arched: true, glassMat: unionWindowGlowMat,
    });
    grandWin.position.set(0, 10.65, 0.08);
    bay.add(grandWin);

    // Pointed Gothic Center Tracery Chevron inside the Grand Ballroom Arch
    for (const s of [-1, 1]) {
      const traceryRib = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.2), ARCH_MATS.limestoneLight);
      traceryRib.position.set(s * 0.42, 12.95, 0.02);
      traceryRib.rotation.z = s * 0.56;
      bay.add(traceryRib);
    }

    // 4th-Floor Paired Dormer-Attic Windows + Carved Corbel Brackets below Sill
    for (const wx of [-1.05, 1.05]) {
      const atticWin = buildGothicMullionWindowBay({
        w: 1.55, h: 2.1, cols: 2, rows: 2, glassMat: unionWindowGlowMat,
      });
      atticWin.position.set(wx, 16.05, 0.08);
      bay.add(atticWin);
    }
    for (let cx = -1.65; cx <= 1.65; cx += 0.82) {
      const corb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.34), ARCH_MATS.limestoneLight);
      corb.position.set(cx, 14.72, 0.14);
      bay.add(corb);
    }

    g.add(bay);
  };

  for (const bz of [5.45, 12.65]) {
    addNativeBallroomBay(9.32, bz, Math.PI / 2);

    // Triangular Collegiate Gothic Dormer Gable Crown above each Ballroom Bay
    const dormerGable = createPitchedRoofMesh(4.4, 1.3, 1.75, UM_RED_BRICK, true);
    dormerGable.position.set(8.85, 17.8, bz);
    const gableCoping = createPitchedRoofMesh(4.65, 0.36, 1.9, ARCH_MATS.limestoneLight, true);
    gableCoping.position.set(9.38, 17.8, bz);
    g.add(dormerGable, gableCoping);
  }

  // 3D Stepped Brick & Limestone Buttress Piers + Dark Copper Downspout dividing the Ballroom Bays
  for (const pz of [1.95, 9.05, 16.15]) {
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.95, 18.2, 0.92), UM_RED_BRICK);
    buttress.position.set(9.45, 9.1, pz);
    buttress.castShadow = true;
    const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.35, 0.42), ARCH_MATS.limestoneLight);
    corbel.position.set(9.88, 14.3, pz);
    g.add(buttress, corbel);
  }
  const downspout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 17.6, 8), ARCH_MATS.darkIron);
  downspout.position.set(9.88, 8.8, 9.05);
  g.add(downspout);

  // South Madison Elevation (+Z face) Native 3D Ballroom Gothic Window Bay
  addNativeBallroomBay(5.2, 16.42, 0);

  // (C) North Regents' Plaza Wing + Projecting 2-Story North Limestone Bay-Window Oriel (z = -12.3 — 100% Native 3D!)
  const northWing = build3DArchitecturalWing({
    w: 8.2, d: 8.8, h: 17.2,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: unionWindowGlowMat,
    mullionMat: ARCH_MATS.limestoneLight,
    baysX: 2, baysZ: 2, stories: 3,
    groundHeight: 3.1,
    roofType: 'gable_ns',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 3.7,
    hasDormers: true,
  });
  northWing.position.set(4.6, 0, -12.3);
  g.add(northWing);

  const northPlinth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 3.1, 9.2), ARCH_MATS.limestone);
  northPlinth.position.set(4.6, 1.55, -12.3);
  g.add(northPlinth);

  // Projecting 2-Story White Limestone Bay-Window Oriel on North Elevation (-Z facing Regents' Plaza Cube)
  const northOriel = build3DArchitecturalWing({
    w: 4.2, d: 2.2, h: 12.8,
    wallMat: ARCH_MATS.limestone,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: unionWindowGlowMat,
    mullionMat: ARCH_MATS.limestoneLight,
    baysX: 2, baysZ: 1, stories: 2,
    groundHeight: 2.8,
    roofType: 'flat_cornice',
  });
  northOriel.position.set(3.2, 0, -16.9);
  g.add(northOriel);

  // (D) West Courtyard Rear Cross-Gable Wing (x = -11.2, facing West Quad Courtyard -X — 100% Native 3D!)
  const westWing = build3DArchitecturalWing({
    w: 4.2, d: 18.5, h: 16.2,
    wallMat: UM_RED_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: unionWindowGlowMat,
    mullionMat: ARCH_MATS.limestoneLight,
    baysX: 1, baysZ: 4, stories: 3,
    groundHeight: 3.1,
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 4.2,
    hasDormers: true,
  });
  westWing.position.set(-11.2, 0, -0.5);
  g.add(westWing);

  // (E) Iconic Offset Square Collegiate Gothic Tower (x = 5.4, z = -3.2, w = 10.2, d = 10.0, h = 30.4 — 100% Native 3D!)
  const towerCore = new THREE.Mesh(new THREE.BoxGeometry(10.0, 30.2, 9.8), UM_RED_BRICK);
  towerCore.position.set(5.4, 15.1, -3.2);
  towerCore.castShadow = true;
  towerCore.receiveShadow = true;
  g.add(towerCore);

  // Horizontal Limestone Belt Courses & Pond & Pond Striped Gothic Crown Bands on the Square Tower
  for (const by of [18.4, 22.8, 26.8, 28.0, 29.2]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(10.35, 0.28, 10.15), ARCH_MATS.limestoneLight);
    belt.position.set(5.4, by, -3.2);
    g.add(belt);
  }

  // Native 3D Twin Mullioned Casement Windows + Checkerboard Limestone Quoin Strips on All 4 Upper Tower Faces!
  const towerFaceDirs = [
    { x: 10.42, z: -3.2, rotY: Math.PI / 2 },
    { x: 0.38,  z: -3.2, rotY: -Math.PI / 2 },
    { x: 5.4,   z: 1.72, rotY: 0 },
    { x: 5.4,   z: -8.12, rotY: Math.PI },
  ];
  for (const tf of towerFaceDirs) {
    const face = new THREE.Group();
    face.position.set(tf.x, 0, tf.z);
    face.rotation.y = tf.rotY;

    for (const storyY of [20.6, 24.8]) {
      for (const wx of [-1.75, 1.75]) {
        const tWin = buildGothicMullionWindowBay({
          w: 2.35, h: 2.95, cols: 2, rows: 3, glassMat: unionWindowGlowMat,
        });
        tWin.position.set(wx, storyY, 0.06);
        face.add(tWin);
      }
    }

    // Pond & Pond Signature Vertical Checkerboard Limestone Quoin Blocks flanking the Tower Windows
    for (const qx of [-3.35, 0, 3.35]) {
      for (let qy = 19.2; qy <= 29.4; qy += 1.05) {
        const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.16), ARCH_MATS.limestoneLight);
        quoin.position.set(qx, qy, 0.05);
        face.add(quoin);
      }
    }
    g.add(face);
  }

  // 8 Stepped Collegiate Gothic Corner Buttresses + Notched Limestone Crenellated Battlements!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.45, 31.8, 0.95), UM_RED_BRICK);
      b1.position.set(5.4 + sx * 4.75, 15.9, -3.2 + sz * 4.15);
      b1.castShadow = true;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 31.8, 1.45), UM_RED_BRICK);
      b2.position.set(5.4 + sx * 4.15, 15.9, -3.2 + sz * 4.75);
      b2.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.55, 1.68), ARCH_MATS.limestoneLight);
      cap.position.set(5.4 + sx * 4.65, 32.0, -3.2 + sz * 4.65);
      g.add(b1, b2, cap);
    }
  }
  // Central Gothic Gable Merlons on each Tower Parapet Face
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const merlon = createPitchedRoofMesh(3.8, 0.7, 1.25, UM_RED_BRICK, false);
    merlon.position.set(5.4 + Math.sin(rot) * 4.65, 30.2, -3.2 + Math.cos(rot) * 4.65);
    merlon.rotation.y = rot;
    const merlonCap = createPitchedRoofMesh(4.0, 0.85, 1.38, ARCH_MATS.limestoneLight, false);
    merlonCap.position.set(5.4 + Math.sin(rot) * 4.65, 30.35, -3.2 + Math.cos(rot) * 4.65);
    merlonCap.rotation.y = rot;
    g.add(merlon, merlonCap);
  }

  // Rooftop Flagpole & Dimensional Maize-and-Blue Striped Ann Arbor Pennant Flag
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 7.2, 8), ARCH_MATS.steelMullion);
  flagPole.position.set(5.4, 33.8, -3.2);
  g.add(flagPole);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(5.4, 36.3, -3.2);
  const flagNavyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.52 });
  const flagCloth = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 0.08), flagNavyMat);
  flagCloth.position.x = 1.35;
  const flagStripe = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.42, 0.1), ARCH_MATS.brassGold);
  flagStripe.position.x = 1.35;
  flagPivot.add(flagCloth, flagStripe);
  g.add(flagPivot);

  // (F) Grand Arched Limestone Entrance Portal + Scholar/Athlete Statues + Native 3D 2-Story Polygonal Limestone Bay Oriel (+X State St)
  const portalGroup = new THREE.Group();
  portalGroup.position.set(11.35, 0, -3.2);
  g.add(portalGroup);

  // Projecting Carved White-Limestone Portal Piers & Gothic Archivolts
  for (const sz of [-1, 1]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 6.8, 1.85), ARCH_MATS.limestoneLight);
    pier.position.set(0, 3.4, sz * 2.55);
    pier.castShadow = true;
    pier.receiveShadow = true;
    portalGroup.add(pier);

    // Bronze Historical Dedication Plaque on each Entrance Pier
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.65), ARCH_MATS.bronze);
    plaque.position.set(1.22, 2.35, sz * 2.55);
    portalGroup.add(plaque);

    // Twin Carved Limestone "Athletics" & "Scholar" Statues in Corbeled Niches above the Portal Piers!
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, 0.85), ARCH_MATS.limestone);
    pedestal.position.set(0.95, 7.15, sz * 2.35);
    const statueTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.85, 10), ARCH_MATS.limestoneLight);
    statueTorso.position.set(0.95, 8.42, sz * 2.35);
    statueTorso.castShadow = true;
    const statueHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), ARCH_MATS.limestoneLight);
    statueHead.position.set(0.95, 9.52, sz * 2.35);
    portalGroup.add(pedestal, statueTorso, statueHead);
  }

  const portalHeader = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.1, 6.95), ARCH_MATS.limestoneLight);
  portalHeader.position.set(0, 5.85, 0);
  portalHeader.castShadow = true;
  portalGroup.add(portalHeader);

  // Concentric 3D Carved Limestone Entrance Arch Rings
  for (const [rad, tube, xOff] of [[1.72, 0.22, 1.12], [1.46, 0.16, 0.96]]) {
    const archRing = new THREE.Mesh(
      new THREE.TorusGeometry(rad, tube, 10, 20, Math.PI),
      ARCH_MATS.limestoneLight
    );
    archRing.rotation.y = Math.PI / 2;
    archRing.position.set(xOff, 3.65, 0);
    portalGroup.add(archRing);
  }

  // Deep Recessed Mahogany-and-Leaded-Glass Triple Entrance Doors + Warm Interior Foyer Glow
  const oakDoorRecess = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.8, 3.45), ARCH_MATS.mahoganyWood);
  oakDoorRecess.position.set(-0.65, 2.55, 0);
  const transomGlow = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.7, 3.1), ARCH_MATS.warmWindowGlass);
  transomGlow.position.set(-0.48, 3.85, 0);
  portalGroup.add(oakDoorRecess, transomGlow);
  for (const dz of [-1.05, 0, 1.05]) {
    const doorLeafGlass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.1, 0.68), ARCH_MATS.warmWindowGlass);
    doorLeafGlass.position.set(-0.46, 2.45, dz);
    const brassPush = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.76), ARCH_MATS.brassGold);
    brassPush.position.set(-0.42, 2.05, dz);
    portalGroup.add(doorLeafGlass, brassPush);
  }

  // Native 3D 2-Story 3-Faceted Polygonal White Limestone Bay-Window Oriel rising out of the Tower Portal (y = 6.9..18.5)!
  const orielCenter = new THREE.Mesh(new THREE.BoxGeometry(1.95, 11.6, 3.3), ARCH_MATS.limestoneLight);
  orielCenter.position.set(0.45, 12.7, 0);
  orielCenter.castShadow = true;
  portalGroup.add(orielCenter);

  // 3 Stacked Native 3D Mullioned Oriel Window Tiers on the Front (+X) Face of the Limestone Oriel
  for (const [oy, oh, arched] of [[8.4, 2.25, true], [12.35, 2.9, false], [16.1, 2.85, false]]) {
    const orielWin = buildGothicMullionWindowBay({
      w: 2.65, h: oh, cols: 2, rows: 2, arched, glassMat: unionWindowGlowMat,
    });
    orielWin.position.set(1.44, oy, 0);
    orielWin.rotation.y = Math.PI / 2;
    portalGroup.add(orielWin);
  }
  // Carved Limestone Belt Spandrel Moldings between Oriel Stories
  for (const sy of [10.35, 14.3, 18.2]) {
    const spandrelBand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 4.9), ARCH_MATS.limestone);
    spandrelBand.position.set(0.45, sy, 0);
    portalGroup.add(spandrelBand);
  }

  // Angled Chamfered Side Facets of the Polygonal Limestone Oriel
  for (const sz of [-1, 1]) {
    const chamferWall = new THREE.Mesh(new THREE.BoxGeometry(1.5, 11.5, 1.35), ARCH_MATS.limestoneLight);
    chamferWall.position.set(0.15, 12.7, sz * 2.05);
    chamferWall.rotation.y = sz * 0.46;
    const chamferGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 8.6, 0.78), unionWindowGlowMat);
    chamferGlass.position.set(0.18, 13.0, sz * 2.05);
    chamferGlass.rotation.y = sz * 0.46;
    portalGroup.add(chamferWall, chamferGlass);
  }
  const orielCrown = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 5.2), ARCH_MATS.limestoneLight);
  orielCrown.position.set(0.45, 18.65, 0);
  portalGroup.add(orielCrown);

  // Warm Entrance Porch Emissive Lantern Globe (replaces PointLight for crisp FPS + bloom glow)
  const unionPorchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc7,
    emissive: 0xffc978,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const unionPorchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), unionPorchGlowMat);
  unionPorchLantern.position.set(1.6, 4.4, 0);
  portalGroup.add(unionPorchLantern);

  // (G) State Street Front Plaza: 6-Step Limestone Grand Staircase, Wrought-Iron Handrails, 5-Globe Cluster Lamps & Monument Wall!
  for (let st = 0; st < 6; st++) {
    const stepW = 3.3 - st * 0.48;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stepW, 0.2, 8.6),
      ARCH_MATS.limestoneLight
    );
    step.position.set(12.55 + stepW * 0.5, 0.24 + st * 0.2, -3.2);
    step.receiveShadow = true;
    g.add(step);
  }

  // Limestone Stair Cheek-Wall Pedestals + Twin 5-Globe Heritage Cast-Iron Cluster Streetlamps!
  for (const sz of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.48, 0.85), ARCH_MATS.limestone);
    cheek.position.set(14.1, 0.88, -3.2 + sz * 4.65);
    cheek.castShadow = true;
    g.add(cheek);

    const lampCluster = new THREE.Group();
    lampCluster.position.set(15.2, 1.62, -3.2 + sz * 4.65);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.65, 8), ARCH_MATS.darkIron);
    post.position.y = 1.32;
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.96), ARCH_MATS.darkIron);
    crossBar.position.y = 2.45;
    const crossBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.12), ARCH_MATS.darkIron);
    crossBar2.position.y = 2.45;
    lampCluster.add(post, crossBar, crossBar2);

    for (const [gx, gy, gz] of [[0, 2.86, 0], [0, 2.65, 0.45], [0, 2.65, -0.45], [0.45, 2.65, 0], [-0.45, 2.65, 0]]) {
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), ARCH_MATS.warmWindowGlass);
      globe.position.set(gx, gy, gz);
      lampCluster.add(globe);
    }
    g.add(lampCluster);
  }

  // 3 Black Wrought-Iron Entrance Stair Handrails
  for (const rz of [-2.4, 0, 2.4]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.07, 0.06), ARCH_MATS.darkIron);
    rail.position.set(14.15, 1.48, -3.2 + rz);
    rail.rotation.z = -0.34;
    const postFront = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), ARCH_MATS.darkIron);
    postFront.position.set(15.55, 0.65, -3.2 + rz);
    g.add(rail, postFront);
  }

  // Manicured Raised Front Terrace Lawns (y_top = 0.21m — cleanly above y = 0.14m plaza apron) + Wrought-Iron Fence & Brick Monument Sign!
  const unionLawnMat = new THREE.MeshStandardMaterial({ color: 0x356b38, roughness: 0.9 });
  for (const [lz, ld] of [[-12.4, 8.2], [9.2, 13.4]]) {
    const lawn = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.08, ld), unionLawnMat);
    lawn.position.set(12.6, 0.18, lz);
    lawn.receiveShadow = true;
    const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, ld - 0.4), ARCH_MATS.darkIron);
    fenceRail.position.set(15.35, 0.88, lz);
    g.add(lawn, fenceRail);
    const pickets = Math.max(3, Math.floor(ld / 1.4));
    for (let k = 0; k <= pickets; k++) {
      const pz = lz - (ld - 0.6) * 0.5 + (k / pickets) * (ld - 0.6);
      const picket = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.06), ARCH_MATS.darkIron);
      picket.position.set(15.35, 0.53, pz);
      g.add(picket);
    }
  }

  // Low Red-Brick & Limestone Front Lawn Monument Sign Wall ("MICHIGAN UNION • EST. 1919")
  const monWall = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.35, 6.6), UM_RED_BRICK);
  monWall.position.set(14.85, 0.82, 9.2);
  monWall.castShadow = true;
  const monCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 6.9), ARCH_MATS.limestoneLight);
  monCap.position.set(14.85, 1.56, 9.2);
  g.add(monWall, monCap);

  addDimensionalSign(g, makeSign, 'MICHIGAN UNION', {
    x: 15.12, y: 0.9, z: 9.2, rotY: Math.PI / 2, w: 5.6, h: 0.95, bg: '#e4ddd0', fg: '#00274c',
  });

  if (animatedList) {
    animatedList.push({
      update(t, dt, nightFactor = 0.2) {
        flagPivot.rotation.y = Math.sin(t * 2.1) * 0.14;
        unionPorchGlowMat.emissiveIntensity = 0.35 + nightFactor * 1.45;
        unionWindowGlowMat.emissiveIntensity = 0.12 + nightFactor * 0.62;
      },
    });
  }

  return g;
}

// 4. MICHIGAN LAW QUADRANGLE — Full-Block Walk-In & Drive-In 4-Sided Collegiate Gothic Quadrangle!
//    Rich Multi-Hued Massachusetts Seam-Face Granite & Weathered Buff-Sandstone Palette (zero chalk-white glare),
//    3 Open Walk-Through / Drive-Through Rib-Vaulted Gothic Gatehouse Archways (State St, South University & East Quad),
//    W.W. Cook Legal Research Cathedral, Lawyers Club Dining Commons, Walkable Cloister Arcades & Spacious Inner Courtyard!
let _lawSeamGraniteCache = null;
function getLawQuadSeamGraniteMaterial() {
  if (_lawSeamGraniteCache) return _lawSeamGraniteCache;

  const S = 256;
  const canvas = document.createElement('canvas');
  const bump = document.createElement('canvas');
  const rough = document.createElement('canvas');
  canvas.width = bump.width = rough.width = S;
  canvas.height = bump.height = rough.height = S;
  const ctx = canvas.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');

  // Deep dark umber-charcoal mortar bed
  ctx.fillStyle = '#3a3026';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#484848';
  bCtx.fillRect(0, 0, S, S);
  rCtx.fillStyle = '#f2f2f2';
  rCtx.fillRect(0, 0, S, S);

  // Authentic Weymouth/Massachusetts seam-face granite ashlar hues (russet-ochre, warm umber, bronze-tan, charcoal slate)
  const blockHues = [
    '#6e523a', '#7c5b3d', '#5c4a3a', '#695846',
    '#524c45', '#765f47', '#4d4034', '#664e39',
  ];
  const rows = 10;
  const rh = S / rows;
  for (let r = 0; r < rows; r++) {
    const y = Math.round(r * rh);
    let x = -((r * 23) % 36);
    let colIdx = 0;
    while (x < S) {
      const bw = 28 + ((r * 13 + colIdx * 19) % 26);
      const hue = blockHues[(r * 5 + colIdx * 3) % blockHues.length];
      ctx.fillStyle = hue;
      ctx.fillRect(x + 2, y + 2, bw - 3, rh - 3);

      const bumpShade = 155 + ((r * 11 + colIdx * 7) % 55);
      bCtx.fillStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
      bCtx.fillRect(x + 2, y + 2, bw - 3, rh - 3);

      rCtx.fillStyle = '#d4d4d4';
      rCtx.fillRect(x + 2, y + 2, bw - 3, rh - 3);

      x += bw;
      colIdx++;
    }
  }

  for (let i = 0; i < 750; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,220,180,0.04)' : 'rgba(18,12,8,0.07)';
    ctx.fillRect((i * 83) % S, (i * 151) % S, 2, 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  if (map.repeat) map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  if (bumpMap.repeat) bumpMap.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(rough);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  if (roughnessMap.repeat) roughnessMap.repeat.set(3, 3);

  _lawSeamGraniteCache = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: 0.68,
    roughnessMap,
    roughness: 0.92,
    metalness: 0.04,
    envMapIntensity: 0.78,
  });
  return _lawSeamGraniteCache;
}

const LAW_TRIM_SANDSTONE = getMasonryMaterial('#9a8870', '#6b5c49', {
  style: 'limestone',
  roughness: 0.86,
  repeatX: 2,
  repeatY: 2,
});
const LAW_PLINTH_GRANITE = getMasonryMaterial('#5a4b3c', '#3b3026', {
  style: 'limestone',
  roughness: 0.9,
  repeatX: 3,
  repeatY: 2,
});
const LAW_COURTYARD_FLAGSTONE = getMasonryMaterial('#756b5d', '#4c443a', {
  style: 'limestone',
  roughness: 0.9,
  repeatX: 8,
  repeatY: 8,
});
const LAW_DARK_SLATE = new THREE.MeshStandardMaterial({
  color: 0x202731,
  roughness: 0.72,
  metalness: 0.14,
});

function buildGothicPinnacleSpire(height = 3.8, baseW = 1.08, trimMat = LAW_TRIM_SANDSTONE) {
  const pin = new THREE.Group();
  const shaftH = height * 0.44;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(baseW, shaftH, baseW), trimMat);
  shaft.position.y = shaftH * 0.5;
  shaft.castShadow = true;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(baseW * 1.18, 0.22, baseW * 1.18), trimMat);
  collar.position.y = shaftH + 0.1;
  const spireH = height * 0.52;
  const spire = new THREE.Mesh(new THREE.ConeGeometry(baseW * 0.68, spireH, 4), trimMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = shaftH + 0.2 + spireH * 0.5;
  spire.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(baseW * 0.16, 6, 6), trimMat);
  finial.position.y = shaftH + 0.24 + spireH;
  pin.add(shaft, collar, spire, finial);
  return pin;
}

function buildGothicSlateDormer(wallMat, glassMat, trimMat = LAW_TRIM_SANDSTONE) {
  const dormer = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.05, 2.4), wallMat);
  body.castShadow = true;
  const gableFace = createPitchedRoofMesh(2.45, 0.36, 1.35, trimMat, false);
  gableFace.position.set(0, 1.02, 1.12);
  const slateCap = createPitchedRoofMesh(2.3, 2.55, 1.28, LAW_DARK_SLATE, false);
  slateCap.position.set(0, 1.02, 0);
  const win = buildGothicMullionWindowBay({
    w: 1.72, h: 1.45, cols: 3, rows: 2, glassMat, frameMat: trimMat, mullionMat: trimMat,
  });
  win.position.set(0, 0.05, 1.24);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.65, 4), trimMat);
  finial.rotation.y = Math.PI / 4;
  finial.position.set(0, 2.62, 1.15);
  dormer.add(body, gableFace, slateCap, win, finial);
  return dormer;
}

function buildTudorChimneyStack(wallMat, h = 4.6, trimMat = LAW_TRIM_SANDSTONE) {
  const stack = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, h, 1.15), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.36, 1.42), trimMat);
  cap.position.y = h + 0.16;
  stack.add(body, cap);
  for (const px of [-0.52, 0, 0.52]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.78, 8), ARCH_MATS.redTileRoof);
    pot.position.set(px, h + 0.72, 0);
    stack.add(pot);
  }
  return stack;
}

// Placed at world (x = 50.25, z = 214.0): builds the South Cathedral (Cook Legal Research),
// North Wing + Open 12.4m South-University Gatehouse Archway, East Wing + Open 9.6m East Archway,
// 4-Sided Walkable Cloister Arcades, and Spacious 48.5m x 37.8m Enterable Inner Quadrangle Courtyard!
export function buildLawQuadReadingRoom3D(makeSign, animatedList) {
  const g = new THREE.Group();
  const lx = (wx) => wx - 50.25;
  const lz = (wz) => wz - 214.0;

  const seamGraniteMat = getLawQuadSeamGraniteMaterial();
  const lawLeadedGlassMat = new THREE.MeshStandardMaterial({
    color: 0x162838,
    emissive: 0xf4b659,
    emissiveIntensity: 0.22,
    roughness: 0.13,
    metalness: 0.52,
  });
  const photoMats = [];

  // =========================================================================
  // (A) SOUTH CATHEDRAL WING — W.W. COOK LEGAL RESEARCH READING ROOM
  //     (world x = 17.0..83.5, world z = 206.0..222.0)
  // =========================================================================
  const naveCenterX = lx(50.25); // 0
  const naveW = 41.6;            // world x = 29.45..71.05
  const naveCore = new THREE.Mesh(new THREE.BoxGeometry(naveW, 19.8, 14.6), seamGraniteMat);
  naveCore.position.set(naveCenterX, 9.9, 0);
  naveCore.castShadow = true;
  naveCore.receiveShadow = true;
  g.add(naveCore);

  const navePlinth = new THREE.Mesh(new THREE.BoxGeometry(naveW + 0.6, 3.3, 15.2), LAW_PLINTH_GRANITE);
  navePlinth.position.set(naveCenterX, 1.65, 0);
  navePlinth.castShadow = true;
  navePlinth.receiveShadow = true;
  const naveWaterTable = new THREE.Mesh(new THREE.BoxGeometry(naveW + 0.95, 0.36, 15.55), LAW_TRIM_SANDSTONE);
  naveWaterTable.position.set(naveCenterX, 3.42, 0);
  g.add(navePlinth, naveWaterTable);

  // Steep Dark-Slate Cathedral Roof + Verdigris Copper Ridge & 2-Stage Octagonal Copper Fleche Spire!
  const naveRoof = createPitchedRoofMesh(naveW - 0.2, 14.5, 7.0, LAW_DARK_SLATE, true);
  naveRoof.position.set(naveCenterX, 19.85, 0);
  g.add(naveRoof);

  const copperRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, naveW + 0.4, 8), ARCH_MATS.copperPatina);
  copperRidge.rotation.z = Math.PI / 2;
  copperRidge.position.set(naveCenterX, 26.92, 0);
  g.add(copperRidge);

  const flecheGroup = new THREE.Group();
  flecheGroup.position.set(lx(56.0), 26.6, 0);
  const flecheBase = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 1.8, 8), ARCH_MATS.copperPatina);
  flecheBase.position.y = 0.9;
  const flecheLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.95, 1.6, 8), ARCH_MATS.darkIron);
  flecheLantern.position.y = 2.45;
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.75, 0.14), ARCH_MATS.copperPatina);
    rib.position.set(Math.cos(ang) * 0.92, 2.45, Math.sin(ang) * 0.92);
    flecheGroup.add(rib);
  }
  const flecheSpire = new THREE.Mesh(new THREE.ConeGeometry(1.05, 4.5, 8), ARCH_MATS.copperPatina);
  flecheSpire.position.y = 5.45;
  flecheSpire.castShadow = true;
  const flecheCross = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.15, 6), ARCH_MATS.brassGold);
  flecheCross.position.y = 8.05;
  flecheGroup.add(flecheBase, flecheLantern, flecheSpire, flecheCross);
  g.add(flecheGroup);

  // Weathered-Sandstone Quatrefoil Parapet Balustrade + 8 Steep Dark-Slate Roof Dormers along the Cathedral Nave
  for (const sz of [-1, 1]) {
    const eaveCornice = new THREE.Mesh(new THREE.BoxGeometry(naveW + 0.4, 0.42, 0.65), LAW_TRIM_SANDSTONE);
    eaveCornice.position.set(naveCenterX, 19.85, sz * 7.42);
    const parapetRail = new THREE.Mesh(new THREE.BoxGeometry(naveW + 0.4, 0.24, 0.52), LAW_TRIM_SANDSTONE);
    parapetRail.position.set(naveCenterX, 20.95, sz * 7.42);
    g.add(eaveCornice, parapetRail);

    for (let qx = -19.2; qx <= 19.2; qx += 1.48) {
      const baluster = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.34), LAW_TRIM_SANDSTONE);
      baluster.position.set(qx, 20.45, sz * 7.42);
      g.add(baluster);
    }

    for (const dx of [-14.5, -4.8, 4.8, 14.5]) {
      const dormer = buildGothicSlateDormer(seamGraniteMat, lawLeadedGlassMat);
      dormer.position.set(dx, 22.05, sz * 4.55);
      if (sz < 0) dormer.rotation.y = Math.PI;
      g.add(dormer);
    }
  }

  // 8 Stepped 2-Stage Granite & Sandstone Buttresses + Pinnacles framing 7 Monumental Stained-Glass Lancet Bays!
  for (let bi = 0; bi <= 7; bi++) {
    const bx = -20.3 + (bi / 7) * 40.6;
    for (const sz of [-1, 1]) {
      const lowerStage = new THREE.Mesh(new THREE.BoxGeometry(1.26, 12.4, 1.85), LAW_PLINTH_GRANITE);
      lowerStage.position.set(bx, 6.2, sz * 7.95);
      lowerStage.castShadow = true;
      lowerStage.receiveShadow = true;
      const weatherCap = createPitchedRoofMesh(1.38, 1.95, 0.65, LAW_TRIM_SANDSTONE, true);
      weatherCap.position.set(bx, 12.4, sz * 7.95);

      const upperStage = new THREE.Mesh(new THREE.BoxGeometry(1.02, 7.6, 1.22), seamGraniteMat);
      upperStage.position.set(bx, 16.2, sz * 7.68);
      upperStage.castShadow = true;

      const pinnacle = buildGothicPinnacleSpire(4.2, 0.96);
      pinnacle.position.set(bx, 20.0, sz * 7.68);
      g.add(lowerStage, weatherCap, upperStage, pinnacle);
    }

    if (bi < 7) {
      const bayX = bx + (40.6 / 7) * 0.5;
      for (const sz of [-1, 1]) {
        const lancetPanel = createPhotoFacadePanel('law_quad_cathedral_window', seamGraniteMat, {
          width: 4.15,
          height: 11.5,
          recess: 0.24,
          trimMat: LAW_TRIM_SANDSTONE,
          frameBorder: 0.22,
          frameDepth: 0.42,
          hasSill: true,
          hasHeader: false,
        });
        lancetPanel.position.set(bayX, 11.45, sz * 7.32);
        if (sz < 0) lancetPanel.rotation.y = Math.PI;
        g.add(lancetPanel);
        if (lancetPanel.userData.photoMaterial) photoMats.push(lancetPanel.userData.photoMaterial);

        const archHood = new THREE.Mesh(
          new THREE.TorusGeometry(2.02, 0.17, 8, 16, Math.PI),
          LAW_TRIM_SANDSTONE
        );
        archHood.position.set(bayX, 15.2, sz * 7.45);
        if (sz < 0) archHood.rotation.y = Math.PI;
        g.add(archHood);

        for (const mx of [-0.72, 0.72]) {
          const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.15, 11.1, 0.22), LAW_TRIM_SANDSTONE);
          mullion.position.set(bayX + mx, 11.3, sz * 7.22);
          g.add(mullion);
        }
        for (const ty of [8.2, 11.4, 14.5]) {
          const saddleBar = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.08, 0.16), ARCH_MATS.darkIron);
          saddleBar.position.set(bayX, ty, sz * 7.18);
          g.add(saddleBar);
        }
      }
    }
  }

  // Twin Pinnacled Cook Legal Research Square Cathedral Towers (world x = 26.2 and 74.3, h = 25.4m + 4.3m Pinnacles)
  for (const sx of [-1, 1]) {
    const tx = sx * 24.05;
    const towerGroup = new THREE.Group();
    towerGroup.position.set(tx, 0, 0);
    g.add(towerGroup);

    const tBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 25.4, 15.4), seamGraniteMat);
    tBody.position.y = 12.7;
    tBody.castShadow = true;
    tBody.receiveShadow = true;
    towerGroup.add(tBody);

    for (const by of [3.42, 13.8, 19.8, 25.2]) {
      const belt = new THREE.Mesh(new THREE.BoxGeometry(6.55, 0.3, 15.75), LAW_TRIM_SANDSTONE);
      belt.position.y = by;
      towerGroup.add(belt);
    }

    for (const sz of [-1, 1]) {
      const belfryPanel = createPhotoFacadePanel('law_quad_belfry_tracery', seamGraniteMat, {
        width: 3.3,
        height: 4.2,
        recess: 0.18,
        trimMat: LAW_TRIM_SANDSTONE,
        frameBorder: 0.2,
        frameDepth: 0.34,
      });
      belfryPanel.position.set(0, 22.4, sz * 7.72);
      if (sz < 0) belfryPanel.rotation.y = Math.PI;
      towerGroup.add(belfryPanel);

      for (const cx of [-2.85, 2.85]) {
        const cButtress = new THREE.Mesh(new THREE.BoxGeometry(0.95, 25.5, 0.98), LAW_PLINTH_GRANITE);
        cButtress.position.set(cx, 12.75, sz * 7.55);
        cButtress.castShadow = true;
        const tPin = buildGothicPinnacleSpire(4.3, 0.96);
        tPin.position.set(cx, 25.4, sz * 7.55);
        towerGroup.add(cButtress, tPin);
      }
    }
  }

  // South-West & South-East Corner Gothic Pavilions tying into the West & East Quadrangle Ranges (world x = 20.1 & 80.4)
  for (const sx of [-1, 1]) {
    const wx = sx * 30.15;
    const cornerWing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 17.0, 15.6), seamGraniteMat);
    cornerWing.position.set(wx, 8.5, 0);
    cornerWing.castShadow = true;
    cornerWing.receiveShadow = true;

    const cornerPlinth = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.2, 15.9), LAW_PLINTH_GRANITE);
    cornerPlinth.position.set(wx, 1.6, 0);
    const cornerRoof = createPitchedRoofMesh(6.1, 15.5, 5.0, LAW_DARK_SLATE, false);
    cornerRoof.position.set(wx, 17.05, 0);
    g.add(cornerWing, cornerPlinth, cornerRoof);

    const chim = buildTudorChimneyStack(seamGraniteMat, 4.6);
    chim.position.set(wx - sx * 1.4, 19.0, 3.5);
    g.add(chim);

    for (const pz of [-3.9, 3.9]) {
      const stacksPanel = createPhotoFacadePanel('law_quad_stacks_wing', seamGraniteMat, {
        width: 5.8,
        height: 11.6,
        recess: 0.18,
        trimMat: LAW_TRIM_SANDSTONE,
        frameBorder: 0.2,
        frameDepth: 0.32,
      });
      stacksPanel.position.set(wx + sx * 3.12, 9.6, pz);
      stacksPanel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(stacksPanel);
      if (stacksPanel.userData.photoMaterial) photoMats.push(stacksPanel.userData.photoMaterial);
    }

    const southGable = createPitchedRoofMesh(6.4, 0.42, 5.2, LAW_TRIM_SANDSTONE, false);
    southGable.position.set(wx, 17.1, 7.82);
    const orielSouth = createPhotoFacadePanel('law_quad_wing_oriel', LAW_TRIM_SANDSTONE, {
      width: 3.8,
      height: 8.8,
      recess: 0.14,
      trimMat: LAW_TRIM_SANDSTONE,
      frameBorder: 0.22,
      frameDepth: 0.52,
    });
    orielSouth.position.set(wx, 8.4, 7.96);
    g.add(southGable, orielSouth);
    if (orielSouth.userData.photoMaterial) photoMats.push(orielSouth.userData.photoMaterial);
  }

  // Grand Sculpted Gothic Courtyard Entrance Porch on Axis at world (x = 56.0, z = 204.3)!
  const porchGroup = new THREE.Group();
  porchGroup.position.set(lx(56.0), 0, lz(204.45));
  g.add(porchGroup);

  const porchBody = new THREE.Mesh(new THREE.BoxGeometry(7.4, 7.8, 3.5), seamGraniteMat);
  porchBody.position.y = 3.9;
  porchBody.castShadow = true;
  porchBody.receiveShadow = true;
  const porchGable = createPitchedRoofMesh(7.55, 3.65, 2.6, LAW_DARK_SLATE, false);
  porchGable.position.y = 7.85;
  const porchCoping = createPitchedRoofMesh(7.75, 0.42, 2.75, LAW_TRIM_SANDSTONE, false);
  porchCoping.position.set(0, 7.88, -1.78);
  porchGroup.add(porchBody, porchGable, porchCoping);

  const portalPanel = createPhotoFacadePanel('law_quad_portal_tracery', LAW_TRIM_SANDSTONE, {
    width: 4.4,
    height: 6.0,
    recess: 0.28,
    trimMat: LAW_TRIM_SANDSTONE,
    frameBorder: 0.28,
    frameDepth: 0.46,
    hasSill: false,
    hasHeader: true,
  });
  portalPanel.position.set(0, 3.2, -1.76);
  portalPanel.rotation.y = Math.PI;
  porchGroup.add(portalPanel);
  if (portalPanel.userData.photoMaterial) photoMats.push(portalPanel.userData.photoMaterial);

  for (const [rad, tube, zOff] of [[2.24, 0.2, -1.96], [1.94, 0.14, -1.86]]) {
    const pArch = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 8, 18, Math.PI), LAW_TRIM_SANDSTONE);
    pArch.position.set(0, 4.2, zOff);
    porchGroup.add(pArch);
  }

  for (const sx of [-1, 1]) {
    const pPier = new THREE.Mesh(new THREE.BoxGeometry(1.15, 8.0, 1.05), LAW_PLINTH_GRANITE);
    pPier.position.set(sx * 3.3, 4.0, -1.65);
    pPier.castShadow = true;
    const pPin = buildGothicPinnacleSpire(2.6, 0.78);
    pPin.position.set(sx * 3.3, 8.0, -1.65);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.65), ARCH_MATS.darkIron);
    arm.position.set(sx * 3.2, 3.2, -2.35);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.68, 6), ARCH_MATS.warmWindowGlass);
    lantern.position.set(sx * 3.2, 3.6, -2.58);
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.34, 6), ARCH_MATS.darkIron);
    lCap.position.set(sx * 3.2, 4.07, -2.58);
    porchGroup.add(pPier, pPin, arm, lantern, lCap);
  }

  for (let st = 0; st < 4; st++) {
    const stepD = 1.9 - st * 0.4;
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.18, stepD), LAW_TRIM_SANDSTONE);
    step.position.set(0, 0.16 + st * 0.18, -1.9 - stepD * 0.5);
    step.receiveShadow = true;
    porchGroup.add(step);
  }

  const lawPorchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc7,
    emissive: 0xffc978,
    emissiveIntensity: 0.42,
    roughness: 0.25,
  });
  const lawPorchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), lawPorchGlowMat);
  lawPorchLantern.position.set(0, 4.5, -3.4);
  porchGroup.add(lawPorchLantern);

  // =========================================================================
  // (B) NORTH WING — LAWYERS CLUB DINING COMMONS & OPEN 12.4m SOUTH-U GATEHOUSE ARCHWAY!
  //     (world x = 27.0..83.5, world z = 159.8..168.2; OPEN ARCHWAY at world x = 49.8..62.2!)
  // =========================================================================
  const northCenterZ = lz(164.0); // -50.0
  const buildGothicPerimeterWing = ({ cx, cz, w, d, h, ridgeAlongX, panelKeys }) => {
    const wg = new THREE.Group();
    wg.position.set(cx, 0, cz);

    const core = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), seamGraniteMat);
    core.position.y = h * 0.5;
    core.castShadow = true;
    core.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 2.7, d + 0.36), LAW_PLINTH_GRANITE);
    plinth.position.y = 1.35;
    const waterTable = new THREE.Mesh(new THREE.BoxGeometry(w + 0.52, 0.28, d + 0.52), LAW_TRIM_SANDSTONE);
    waterTable.position.y = 2.78;
    const roof = createPitchedRoofMesh(w - 0.15, d - 0.15, 4.9, LAW_DARK_SLATE, ridgeAlongX);
    roof.position.y = h + 0.05;
    wg.add(core, plinth, waterTable, roof);

    const span = ridgeAlongX ? w : d;
    const depth = ridgeAlongX ? d : w;
    const numBays = Math.max(2, Math.round(span / 6.2));

    for (const side of [-1, 1]) {
      const eave = new THREE.Mesh(
        new THREE.BoxGeometry(ridgeAlongX ? w + 0.3 : 0.48, 0.65, ridgeAlongX ? 0.48 : d + 0.3),
        LAW_TRIM_SANDSTONE
      );
      if (ridgeAlongX) eave.position.set(0, h + 0.22, side * (d * 0.5 + 0.05));
      else eave.position.set(side * (w * 0.5 + 0.05), h + 0.22, 0);
      wg.add(eave);

      for (let b = 0; b < numBays; b++) {
        const t = ((b + 0.5) / numBays - 0.5) * (span - 2.2);
        const pKey = panelKeys[(b + (side > 0 ? 1 : 0)) % panelKeys.length];
        const isOriel = pKey === 'law_quad_wing_oriel';
        const p = createPhotoFacadePanel(pKey, seamGraniteMat, {
          width: Math.min(4.4, (span / numBays) * 0.74),
          height: h - 4.4,
          recess: 0.16,
          trimMat: LAW_TRIM_SANDSTONE,
          frameBorder: 0.2,
          frameDepth: isOriel ? 0.52 : 0.32,
        });
        if (ridgeAlongX) {
          p.position.set(t, h * 0.5 + 0.8, side * (d * 0.5 + 0.03));
          if (side < 0) p.rotation.y = Math.PI;
        } else {
          p.position.set(side * (w * 0.5 + 0.03), h * 0.5 + 0.8, t);
          p.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        wg.add(p);
        if (p.userData.photoMaterial) photoMats.push(p.userData.photoMaterial);

        if (b % 2 === 0) {
          const drm = buildGothicSlateDormer(seamGraniteMat, lawLeadedGlassMat);
          drm.scale.set(0.82, 0.82, 0.82);
          if (ridgeAlongX) {
            drm.position.set(t, h + 1.85, side * (depth * 0.26));
            if (side < 0) drm.rotation.y = Math.PI;
          } else {
            drm.position.set(side * (depth * 0.26), h + 1.85, t);
            drm.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          wg.add(drm);
        }
      }
    }

    const chim = buildTudorChimneyStack(seamGraniteMat, 4.4);
    chim.position.set(ridgeAlongX ? -span * 0.22 : 0.9, h + 2.1, ridgeAlongX ? 0.9 : -span * 0.22);
    wg.add(chim);

    g.add(wg);
  };

  // North-West Lawyers Club Dining Commons (world x = 27.0..49.8 -> center 38.4, w = 22.8)
  buildGothicPerimeterWing({
    cx: lx(38.4), cz: northCenterZ, w: 22.8, d: 8.4, h: 16.0, ridgeAlongX: true,
    panelKeys: ['law_quad_wing_oriel', 'law_quad_wing_bay', 'law_quad_casement_clean'],
  });

  // North-East Gothic Dormitory Range (world x = 62.2..83.5 -> center 72.85, w = 21.3)
  buildGothicPerimeterWing({
    cx: lx(72.85), cz: northCenterZ, w: 21.3, d: 8.4, h: 15.6, ridgeAlongX: true,
    panelKeys: ['law_quad_wing_bay', 'law_quad_wing_oriel', 'law_quad_casement_clean'],
  });

  // Monumental North Gatehouse Tower & Rib-Vaulted 12.4m Open Drive-Through Archway at world (x = 56.0, z = 164.0)!
  const northGateX = lx(56.0);
  const northBridge = new THREE.Mesh(new THREE.BoxGeometry(15.2, 13.8, 8.8), seamGraniteMat);
  northBridge.position.set(northGateX, 14.5, northCenterZ);
  northBridge.castShadow = true;
  northBridge.receiveShadow = true;
  const northBridgeRoof = createPitchedRoofMesh(15.0, 8.6, 3.6, LAW_DARK_SLATE, true);
  northBridgeRoof.position.set(northGateX, 21.45, northCenterZ);
  const northArchSoffit = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.55, 8.8), LAW_PLINTH_GRANITE);
  northArchSoffit.position.set(northGateX, 7.55, northCenterZ);
  const northArchRoad = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.14, 10.6), LAW_COURTYARD_FLAGSTONE);
  northArchRoad.position.set(northGateX, 0.08, northCenterZ);
  northArchRoad.receiveShadow = true;
  g.add(northBridge, northBridgeRoof, northArchSoffit, northArchRoad);

  for (const sz of [-1, 1]) {
    const gateOriel = createPhotoFacadePanel('law_quad_gate_oriel', LAW_TRIM_SANDSTONE, {
      width: 6.4,
      height: 6.4,
      recess: 0.14,
      trimMat: LAW_TRIM_SANDSTONE,
      frameBorder: 0.24,
      frameDepth: 0.55,
    });
    gateOriel.position.set(northGateX, 12.6, northCenterZ + sz * 4.45);
    if (sz < 0) gateOriel.rotation.y = Math.PI;
    g.add(gateOriel);
    if (gateOriel.userData.photoMaterial) photoMats.push(gateOriel.userData.photoMaterial);

    // Wide Tudor-Gothic Molded Sandstone Arch Portal Beam & Spandrel Haunches over the 12.4m Opening
    const lintelTrim = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.65, 0.55), LAW_TRIM_SANDSTONE);
    lintelTrim.position.set(northGateX, 7.55, northCenterZ + sz * 4.42);
    g.add(lintelTrim);

    for (const sx of [-1, 1]) {
      // Octagonal Gatehouse Turrets flanking the 12.4m opening cleanly at world x = 48.75 & 63.25!
      const turX = northGateX + sx * 7.25;
      const turZ = northCenterZ + sz * 4.05;
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.46, 23.6, 8), seamGraniteMat);
      turret.position.set(turX, 11.8, turZ);
      turret.castShadow = true;
      for (let qy = 2.6; qy <= 22.8; qy += 3.4) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 0.28, 8), LAW_TRIM_SANDSTONE);
        ring.position.set(turX, qy, turZ);
        g.add(ring);
      }
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 3.3, 8), ARCH_MATS.copperPatina);
      spire.position.set(turX, 25.25, turZ);
      g.add(turret, spire);
    }
  }

  const northGateLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.85, 6), lawPorchGlowMat);
  northGateLantern.position.set(northGateX, 6.75, northCenterZ);
  g.add(northGateLantern);

  addDimensionalSign(g, makeSign, 'MICHIGAN LAW QUADRANGLE', {
    x: northGateX, y: 8.55, z: northCenterZ - 4.65, rotY: Math.PI, w: 11.8, h: 1.55, bg: '#27221d', fg: '#e7d3ad',
  });

  // =========================================================================
  // (C) EAST WING — JOHN P. COOK EAST RANGE & OPEN 9.6m EAST GOTHIC ARCHWAY!
  //     (world x = 75.5..83.5, world z = 168.2..206.0; OPEN ARCHWAY at world z = 178.2..187.8!)
  // =========================================================================
  const eastCenterX = lx(79.5); // +29.25

  // East-North Range (world z = 168.2..178.2 -> center 173.2, d = 10.0)
  buildGothicPerimeterWing({
    cx: eastCenterX, cz: lz(173.2), w: 8.0, d: 10.0, h: 15.4, ridgeAlongX: false,
    panelKeys: ['law_quad_stacks_wing', 'law_quad_wing_oriel'],
  });

  // East-South Range (world z = 187.8..206.0 -> center 196.9, d = 18.2)
  buildGothicPerimeterWing({
    cx: eastCenterX, cz: lz(196.9), w: 8.0, d: 18.2, h: 15.6, ridgeAlongX: false,
    panelKeys: ['law_quad_wing_oriel', 'law_quad_stacks_wing', 'law_quad_casement_clean'],
  });

  // East Gatehouse Bridge spanning cleanly over the 9.6m Open East Archway (world z = 178.2..187.8, y = 6.9..19.2m)
  const eastGateZ = lz(183.0);
  const eastBridge = new THREE.Mesh(new THREE.BoxGeometry(8.2, 10.8, 10.4), seamGraniteMat);
  eastBridge.position.set(eastCenterX, 12.4, eastGateZ);
  eastBridge.castShadow = true;
  const eastBridgeRoof = createPitchedRoofMesh(8.0, 10.2, 3.8, LAW_DARK_SLATE, false);
  eastBridgeRoof.position.set(eastCenterX, 17.85, eastGateZ);
  const eastSoffit = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.5, 10.2), LAW_PLINTH_GRANITE);
  eastSoffit.position.set(eastCenterX, 6.95, eastGateZ);
  g.add(eastBridge, eastBridgeRoof, eastSoffit);

  for (const sx of [-1, 1]) {
    const eOriel = createPhotoFacadePanel('law_quad_wing_oriel', LAW_TRIM_SANDSTONE, {
      width: 4.4,
      height: 5.8,
      recess: 0.14,
      trimMat: LAW_TRIM_SANDSTONE,
      frameBorder: 0.2,
      frameDepth: 0.45,
    });
    eOriel.position.set(eastCenterX + sx * 4.14, 12.2, eastGateZ);
    eOriel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(eOriel);
    if (eOriel.userData.photoMaterial) photoMats.push(eOriel.userData.photoMaterial);
  }

  // =========================================================================
  // (D) WALKABLE INNER COURTYARD CLOISTER ARCADES & SPACIOUS 48.5m x 37.8m ENTERABLE QUADRANGLE!
  //     (world x = 27.0..75.5, world z = 168.2..206.0)
  // =========================================================================
  const addCloisterArcadeRun = (wx0, wz0, wx1, wz1) => {
    const x0 = lx(wx0), z0 = lz(wz0), x1 = lx(wx1), z1 = lz(wz1);
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    const rotY = Math.atan2(dx, dz);

    const arcade = new THREE.Group();
    arcade.position.set((x0 + x1) * 0.5, 0, (z0 + z1) * 0.5);
    arcade.rotation.y = rotY;

    const walkDeck = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, len + 0.4), LAW_COURTYARD_FLAGSTONE);
    walkDeck.position.y = 0.08;
    walkDeck.receiveShadow = true;
    const upperFrieze = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, len + 0.3), seamGraniteMat);
    upperFrieze.position.y = 4.25;
    upperFrieze.castShadow = true;
    const coping = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.2, len + 0.45), LAW_TRIM_SANDSTONE);
    coping.position.y = 4.82;
    const slateRoof = createPitchedRoofMesh(2.85, len + 0.2, 1.55, LAW_DARK_SLATE, false);
    slateRoof.position.y = 4.9;
    arcade.add(walkDeck, upperFrieze, coping, slateRoof);

    const bays = Math.max(2, Math.round(len / 3.5));
    for (let i = 0; i <= bays; i++) {
      const bz = -len * 0.5 + (i / bays) * len;
      for (const px of [-1.18, 1.18]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.48, 3.85, 0.5), LAW_TRIM_SANDSTONE);
        pier.position.set(px, 1.95, bz);
        pier.castShadow = true;
        arcade.add(pier);
      }
      if (i < bays) {
        const bayMidZ = bz + (len / bays) * 0.5;
        const archR = Math.max(0.72, (len / bays - 0.52) * 0.48);
        for (const px of [-1.18, 1.18]) {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(archR, 0.11, 8, 14, Math.PI), LAW_TRIM_SANDSTONE);
          arch.rotation.y = Math.PI / 2;
          arch.position.set(px, 2.95, bayMidZ);
          arcade.add(arch);
        }
        if (i % 2 === 1) {
          const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.4, 0.24), ARCH_MATS.warmWindowGlass);
          lantern.position.set(0, 3.55, bayMidZ);
          arcade.add(lantern);
        }
      }
    }
    g.add(arcade);
  };

  // Cloister walkways hugging the South Cathedral & North/East Courtyard walls (leaving all 3 Archways & Porch wide open!)
  addCloisterArcadeRun(29.0, 204.4, 50.5, 204.4);
  addCloisterArcadeRun(61.5, 204.4, 73.8, 204.4);
  addCloisterArcadeRun(29.0, 169.8, 47.8, 169.8);
  addCloisterArcadeRun(64.2, 169.8, 73.8, 169.8);

  // Lush Deep-Emerald Manicured Quadrangle Turf spanning the entire 48.5m x 37.8m Inner Courtyard!
  const lawQuadLawnMat = new THREE.MeshStandardMaterial({ color: 0x2d6130, roughness: 0.92 });
  const courtyardTurf = new THREE.Mesh(new THREE.BoxGeometry(49.2, 0.05, 38.4), lawQuadLawnMat);
  courtyardTurf.position.set(lx(51.25), 0.03, lz(187.1));
  courtyardTurf.receiveShadow = true;
  g.add(courtyardTurf);

  // Wide Driveable & Walkable Dark Weathered-Slate Flagstone Avenues connecting ALL 3 Archways & Cathedral Porch!
  // 1. North-South Avenue (South University Sidewalk z = 158.6 -> through North Gatehouse -> to Cathedral Porch z = 204.5 at world x = 56.0)
  const nsAve = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 46.2), LAW_COURTYARD_FLAGSTONE);
  nsAve.position.set(lx(56.0), 0.095, lz(181.5));
  nsAve.receiveShadow = true;
  g.add(nsAve);

  // 2. East-West Avenue (State Street Sidewalk x = 13.6 -> through West Lawyers Club Archway -> across Quad -> out East Archway x = 84.5 at world z = 183.0)
  const ewAve = new THREE.Mesh(new THREE.BoxGeometry(71.2, 0.08, 6.4), LAW_COURTYARD_FLAGSTONE);
  ewAve.position.set(lx(49.1), 0.095, lz(183.0));
  ewAve.receiveShadow = true;
  g.add(ewAve);

  // 3. Diagonal X-Walkways & Sculpted Octagonal Crossroads Medallion Plaza at world (56.0, 183.0)!
  for (const [wx0, wz0, wx1, wz1] of [
    [29.5, 170.5, 73.5, 203.0],
    [29.5, 203.0, 73.5, 170.5],
  ]) {
    const dx = wx1 - wx0, dz = wz1 - wz0;
    const len = Math.hypot(dx, dz);
    const dPath = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.075, len), LAW_COURTYARD_FLAGSTONE);
    dPath.position.set(lx((wx0 + wx1) * 0.5), 0.09, lz((wz0 + wz1) * 0.5));
    dPath.rotation.y = Math.atan2(dx, dz);
    dPath.receiveShadow = true;
    g.add(dPath);
  }

  const crossMedallion = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.0, 0.09, 8), LAW_PLINTH_GRANITE);
  crossMedallion.position.set(lx(56.0), 0.1, lz(183.0));
  crossMedallion.receiveShadow = true;
  const crossInnerRing = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.1, 8), LAW_TRIM_SANDSTONE);
  crossInnerRing.position.set(lx(56.0), 0.105, lz(183.0));
  crossInnerRing.receiveShadow = true;
  g.add(crossMedallion, crossInnerRing);

  // 4 Collegiate Shade Oaks, Glowing Gothic Courtyard Lamp Posts & Weathered Sandstone Benches inside the 4 Lawn Quadrants!
  const oakTrunkMat = new THREE.MeshStandardMaterial({ color: 0x432e1e, roughness: 0.94 });
  const oakLeafMat = new THREE.MeshStandardMaterial({ color: 0x285d2c, roughness: 0.85 });
  const quadSpots = [
    [38.0, 175.0],
    [68.5, 175.0],
    [38.0, 195.0],
    [68.5, 195.0],
  ];
  for (const [qx, qz] of quadSpots) {
    // Mature Courtyard Shade Oak
    const tree = new THREE.Group();
    tree.position.set(lx(qx), 0, lz(qz));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.54, 4.2, 8), oakTrunkMat);
    trunk.position.y = 2.1;
    const crownA = new THREE.Mesh(new THREE.DodecahedronGeometry(3.1, 1), oakLeafMat);
    crownA.position.y = 5.8;
    crownA.castShadow = true;
    const crownB = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), oakLeafMat);
    crownB.position.set(1.3, 5.0, 0.8);
    tree.add(trunk, crownA, crownB);
    g.add(tree);

    // Wrought-Iron Gothic Courtyard Lamp Standard & Weathered Sandstone Bench along the Axial Avenue
    const lampX = qx < 56 ? 51.4 : 60.6;
    const lampZ = qz < 183 ? 176.2 : 190.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 3.2, 8), ARCH_MATS.darkIron);
    post.position.set(lx(lampX), 1.6, lz(lampZ));
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.58, 6), ARCH_MATS.warmWindowGlass);
    lantern.position.set(lx(lampX), 3.42, lz(lampZ));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.28, 6), ARCH_MATS.darkIron);
    cap.position.set(lx(lampX), 3.84, lz(lampZ));

    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 2.5), LAW_TRIM_SANDSTONE);
    bench.position.set(lx(lampX), 0.3, lz(lampZ + (qz < 183 ? -2.2 : 2.2)));
    g.add(post, lantern, cap, bench);
  }

  addDimensionalSign(g, makeSign, 'W.W. COOK LEGAL RESEARCH • LAW QUAD', {
    x: lx(66.5), y: 5.5, z: lz(203.0), rotY: Math.PI, w: 14.5, h: 1.9, bg: '#27221d', fg: '#e7d3ad',
  });

  if (animatedList) {
    animatedList.push({
      update(t, dt, nightFactor = 0.2) {
        lawPorchGlowMat.emissiveIntensity = 0.35 + nightFactor * 1.5;
        lawLeadedGlassMat.emissiveIntensity = 0.12 + nightFactor * 0.58;
        for (const pm of photoMats) {
          pm.emissiveIntensity = 0.08 + nightFactor * 0.44;
        }
      },
    });
  }

  return g;
}

// Placed at world (x = 22.0, z = 182.9): 46.2m-long West State Street Range of the Lawyers Club
// with a wide 10.0m Open Walk-Through / Drive-Through Rib-Vaulted Gothic Gatehouse Archway at world z = 178.0..188.0!
export function buildLawyersClubTower3D(makeSign, animatedList) {
  const g = new THREE.Group();

  const seamGraniteMat = getLawQuadSeamGraniteMaterial();
  const clubGlassMat = new THREE.MeshStandardMaterial({
    color: 0x162838,
    emissive: 0xf4b659,
    emissiveIntensity: 0.22,
    roughness: 0.13,
    metalness: 0.52,
  });
  const clubPhotoMats = [];

  // (A) Extended North & South Collegiate Gothic Lawyers Club Dormitory Ranges
  //     North Range: world z = 159.8..178.0 -> local z = -23.1..-4.9 (len = 18.2m, center = -14.0)
  //     South Range: world z = 188.0..206.0 -> local z = +5.1..+23.1 (len = 18.0m, center = +14.1)
  const wingConfigs = [
    { cz: -14.0, d: 18.2, endDir: -1 },
    { cz:  14.1, d: 18.0, endDir:  1 },
  ];
  for (const wc of wingConfigs) {
    const wingCore = new THREE.Mesh(new THREE.BoxGeometry(9.6, 16.4, wc.d), seamGraniteMat);
    wingCore.position.set(0, 8.2, wc.cz);
    wingCore.castShadow = true;
    wingCore.receiveShadow = true;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.0, 2.8, wc.d + 0.2), LAW_PLINTH_GRANITE);
    plinth.position.set(0, 1.4, wc.cz);
    const waterTable = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.28, wc.d + 0.35), LAW_TRIM_SANDSTONE);
    waterTable.position.set(0, 2.85, wc.cz);
    const roof = createPitchedRoofMesh(9.5, wc.d - 0.1, 5.1, LAW_DARK_SLATE, false);
    roof.position.set(0, 16.45, wc.cz);
    const endGable = createPitchedRoofMesh(9.8, 0.42, 5.3, LAW_TRIM_SANDSTONE, false);
    endGable.position.set(0, 16.5, wc.cz + wc.endDir * (wc.d * 0.5));
    g.add(wingCore, plinth, waterTable, roof, endGable);

    const chim = buildTudorChimneyStack(seamGraniteMat, 4.5);
    chim.position.set(-1.8, 18.6, wc.cz + wc.endDir * 3.2);
    g.add(chim);

    // State St (-X) & Inner Courtyard (+X) Elevations: 3 Bays per Range with Oriels, Casements & Slate Dormers!
    for (const sx of [-1, 1]) {
      const eaveRail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, wc.d), LAW_TRIM_SANDSTONE);
      eaveRail.position.set(sx * 4.85, 16.72, wc.cz);
      g.add(eaveRail);

      for (let b = 0; b < 3; b++) {
        const bz = wc.cz + (b - 1) * 5.6;
        const isMiddle = b === 1;
        const pKey = isMiddle ? 'law_quad_wing_oriel' : (sx < 0 ? 'law_quad_wing_bay' : 'law_quad_casement_clean');
        const bayPanel = createPhotoFacadePanel(pKey, seamGraniteMat, {
          width: isMiddle ? 4.2 : 3.4,
          height: 10.6,
          recess: 0.16,
          trimMat: LAW_TRIM_SANDSTONE,
          frameBorder: 0.2,
          frameDepth: isMiddle ? 0.54 : 0.32,
        });
        bayPanel.position.set(sx * 4.84, 8.8, bz);
        bayPanel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        g.add(bayPanel);
        if (bayPanel.userData.photoMaterial) clubPhotoMats.push(bayPanel.userData.photoMaterial);

        if (b !== 1) {
          const dormer = buildGothicSlateDormer(seamGraniteMat, clubGlassMat);
          dormer.scale.set(0.82, 0.82, 0.82);
          dormer.position.set(sx * 2.65, 18.2, bz);
          dormer.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
          g.add(dormer);
        }
      }
    }
  }

  // Iconic North-West Corner Octagonal Turret at State St & South University Ave (world 17.6, 160.3)!
  const nwCornerTurret = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, 20.5, 8), seamGraniteMat);
  nwCornerTurret.position.set(-4.35, 10.25, -22.5);
  nwCornerTurret.castShadow = true;
  const nwCornerCap = new THREE.Mesh(new THREE.ConeGeometry(1.52, 3.4, 8), ARCH_MATS.copperPatina);
  nwCornerCap.position.set(-4.35, 22.2, -22.5);
  g.add(nwCornerTurret, nwCornerCap);

  // (B) Central Twin-Turreted Lawyers Club Gatehouse Tower & 10.0m-Wide Open Rib-Vaulted Walkthrough/Drive-Through Archway!
  //     (Archway clear opening: local z = -4.9..+5.1 -> world z = 178.0..188.0, clear height y = 7.15m!)
  const gateCenterZ = 0.1; // world z = 183.0
  const upperTower = new THREE.Mesh(new THREE.BoxGeometry(10.2, 19.8, 12.6), seamGraniteMat);
  upperTower.position.set(0, 17.1, gateCenterZ);
  upperTower.castShadow = true;
  upperTower.receiveShadow = true;
  g.add(upperTower);

  // Flat-Soffit + Molded Tudor-Gothic Vaulted Portal Ceiling cleanly above y = 7.15m so cars & players pass freely!
  const portalCeiling = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.55, 10.6), LAW_PLINTH_GRANITE);
  portalCeiling.position.set(0, 7.35, gateCenterZ);
  g.add(portalCeiling);

  for (const rx of [-3.8, -1.3, 1.3, 3.8]) {
    const ribBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 10.2), LAW_TRIM_SANDSTONE);
    ribBeam.position.set(rx, 7.05, gateCenterZ);
    g.add(ribBeam);
  }

  const gateChain = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), ARCH_MATS.darkIron);
  gateChain.position.set(0, 6.75, gateCenterZ);
  const gateLanternMat = new THREE.MeshStandardMaterial({
    color: 0xffefc7,
    emissive: 0xffc978,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const gateLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.82, 6), gateLanternMat);
  gateLantern.position.set(0, 6.0, gateCenterZ);
  g.add(gateChain, gateLantern);

  for (const by of [7.4, 15.6, 21.6, 26.9]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(10.65, 0.32, 13.0), LAW_TRIM_SANDSTONE);
    belt.position.set(0, by, gateCenterZ);
    g.add(belt);
  }

  // State St (-X) & Courtyard (+X) Gatehouse Elevations: Tudor-Gothic Arch Haunches, Heraldic Shields & Cantilevered Oriels!
  for (const sx of [-1, 1]) {
    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 10.8), LAW_TRIM_SANDSTONE);
    archHeader.position.set(sx * 5.2, 7.25, gateCenterZ);
    g.add(archHeader);

    // Sculpted Gothic Spandrel Haunches at the top corners of the 10m Portal
    for (const sz of [-1, 1]) {
      const haunch = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.45, 1.25), LAW_TRIM_SANDSTONE);
      haunch.position.set(sx * 5.18, 6.45, gateCenterZ + sz * 4.45);
      haunch.rotation.x = sz * 0.42;
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.24, 12), LAW_TRIM_SANDSTONE);
      shield.rotation.z = Math.PI / 2;
      shield.scale.set(1, 1, 1.3);
      shield.position.set(sx * 5.22, 8.35, gateCenterZ + sz * 3.6);
      g.add(haunch, shield);
    }

    // Cantilevered Weathered-Sandstone Bay-Window Oriel directly above the Gatehouse Arch (y = 8.0..15.2m)
    const orielCorbel = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.35, 1.0, 4), LAW_TRIM_SANDSTONE);
    orielCorbel.rotation.y = Math.PI / 4;
    orielCorbel.position.set(sx * 5.05, 8.15, gateCenterZ);
    g.add(orielCorbel);

    const gateOrielPanel = createPhotoFacadePanel('law_quad_gate_oriel', LAW_TRIM_SANDSTONE, {
      width: 5.8,
      height: 6.6,
      recess: 0.14,
      trimMat: LAW_TRIM_SANDSTONE,
      frameBorder: 0.24,
      frameDepth: 0.58,
    });
    gateOrielPanel.position.set(sx * 5.18, 11.95, gateCenterZ);
    gateOrielPanel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(gateOrielPanel);
    if (gateOrielPanel.userData.photoMaterial) clubPhotoMats.push(gateOrielPanel.userData.photoMaterial);

    // Upper Belfry Louvered Gothic Tracery Pairs (y = 17.0..25.4m)
    for (const bz of [-2.4, 2.4]) {
      const belfryWin = createPhotoFacadePanel('law_quad_belfry_tracery', seamGraniteMat, {
        width: 2.5,
        height: 4.9,
        recess: 0.18,
        trimMat: LAW_TRIM_SANDSTONE,
        frameBorder: 0.18,
        frameDepth: 0.32,
      });
      belfryWin.position.set(sx * 5.14, 21.1, gateCenterZ + bz);
      belfryWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(belfryWin);
    }
  }

  // 4 Full-Height Octagonal Seam-Face Granite & Sandstone-Quoined Gatehouse Turrets flanking the 10m Archway!
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * 4.45;
      const tz = gateCenterZ + sz * 5.95; // cleanly outside [-4.9, +5.1] archway opening!
      const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.52, 28.4, 8), seamGraniteMat);
      turret.position.set(tx, 14.2, tz);
      turret.castShadow = true;
      turret.receiveShadow = true;
      g.add(turret);

      for (let qy = 2.4; qy <= 27.6; qy += 3.2) {
        const quoinCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.52, 0.3, 8), LAW_TRIM_SANDSTONE);
        quoinCollar.position.set(tx, qy, tz);
        g.add(quoinCollar);
      }

      const turretCap = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.54, 0.6, 8), LAW_TRIM_SANDSTONE);
      turretCap.position.set(tx, 28.6, tz);
      const spirelet = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.6, 8), ARCH_MATS.copperPatina);
      spirelet.position.set(tx, 30.7, tz);
      spirelet.castShadow = true;
      g.add(turretCap, spirelet);
    }
  }

  addDimensionalSign(g, makeSign, 'THE LAWYERS CLUB • ENTER QUAD', {
    x: -5.52, y: 8.35, z: gateCenterZ, rotY: -Math.PI / 2, w: 8.6, h: 1.35, bg: '#27221d', fg: '#e7d3ad',
  });

  if (animatedList) {
    animatedList.push({
      update(t, dt, nightFactor = 0.2) {
        gateLanternMat.emissiveIntensity = 0.35 + nightFactor * 1.5;
        clubGlassMat.emissiveIntensity = 0.12 + nightFactor * 0.55;
        for (const pm of clubPhotoMats) {
          pm.emissiveIntensity = 0.08 + nightFactor * 0.44;
        }
      },
    });
  }

  return g;
}

// 5. HARLAN HATCHER GRADUATE LIBRARY — Hybrid 3D + Photo-Facade PBR Albert Kahn 1920 Neoclassical North Reading Room,
//    7 Double-Height Arched Reading Windows with Juliet Grilles, Carved Limestone Medallions & "LIBRARY" Tablet,
//    Terracotta Diamond Frieze, Bracketed Copper/Tile Roofline, Iconic Diag Plaza Steps & 8-Story Stepped South Stack Tower!
export function buildHatcherLibrary3D(makeSign, animatedList) {
  const g = new THREE.Group();

  const hatcherGlassMat = new THREE.MeshStandardMaterial({
    color: 0x183854,
    emissive: 0xf6c168,
    emissiveIntensity: 0.2,
    roughness: 0.09,
    metalness: 0.62,
  });
  const bronzeFrameMat = new THREE.MeshStandardMaterial({
    color: 0x27302c,
    roughness: 0.36,
    metalness: 0.72,
  });
  const hatcherPhotoMats = [];

  // (A) Albert Kahn 1920 Neoclassical North Reading Room Building (z = -4.2, w = 37.6, d = 11.4, h = 19.8m; Diag face at z = -9.9)
  const northZ = -4.2;
  const northCore = new THREE.Mesh(new THREE.BoxGeometry(37.4, 19.6, 11.2), HATCHER_KAHN_BRICK);
  northCore.position.set(0, 9.8, northZ);
  northCore.castShadow = true;
  northCore.receiveShadow = true;
  g.add(northCore);

  // Cut Indiana Limestone Ground Plinth & Molded Water-Table Belt
  const northPlinth = new THREE.Mesh(new THREE.BoxGeometry(37.8, 1.55, 11.6), ARCH_MATS.limestone);
  northPlinth.position.set(0, 0.775, northZ);
  northPlinth.receiveShadow = true;
  const northSillCourse = new THREE.Mesh(new THREE.BoxGeometry(38.0, 0.28, 11.8), ARCH_MATS.limestoneLight);
  northSillCourse.position.set(0, 1.62, northZ);
  const secondFloorBelt = new THREE.Mesh(new THREE.BoxGeometry(37.9, 0.32, 11.7), ARCH_MATS.limestoneLight);
  secondFloorBelt.position.set(0, 8.22, northZ);
  g.add(northPlinth, northSillCourse, secondFloorBelt);

  // East & West Flemish-Bond Brick Corner Pavilions with Limestone Quoins & Flanking Casements (x = ±16.25)
  for (const sx of [-1, 1]) {
    const cornerPav = new THREE.Mesh(new THREE.BoxGeometry(4.9, 19.6, 11.5), HATCHER_KAHN_BRICK);
    cornerPav.position.set(sx * 16.3, 9.8, northZ);
    cornerPav.castShadow = true;
    g.add(cornerPav);

    for (let qy = 2.2; qy <= 16.2; qy += 1.4) {
      const quoin = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.28), ARCH_MATS.limestone);
      quoin.position.set(sx * 18.55, qy, -9.98);
      g.add(quoin);
    }

    // Outer Corner Pavilion Ground & Upper Windows on Diag Face
    const cornerGroundWin = createPhotoFacadePanel('hatcher_ground_window', HATCHER_KAHN_BRICK, {
      width: 2.35,
      height: 3.55,
      recess: 0.18,
      trimMat: ARCH_MATS.limestoneLight,
      frameBorder: 0.16,
      frameDepth: 0.28,
    });
    cornerGroundWin.position.set(sx * 16.1, 3.65, -9.92);
    cornerGroundWin.rotation.y = Math.PI;
    g.add(cornerGroundWin);
    if (cornerGroundWin.userData.photoMaterial) hatcherPhotoMats.push(cornerGroundWin.userData.photoMaterial);
  }

  // 8 Deep 3D Red-Brick Classical Pilasters with Carved Terracotta Rosette Capitals framing 7 Monumental Reading Room Bays!
  const pilasterXs = [-13.3, -9.5, -5.7, -1.9, 1.9, 5.7, 9.5, 13.3];
  for (const px of pilasterXs) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(1.02, 14.9, 0.68), HATCHER_KAHN_BRICK);
    pilaster.position.set(px, 9.1, -9.92);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;

    const capBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.55, 0.82), ARCH_MATS.limestone);
    capBase.position.set(px, 16.32, -9.96);
    const rosette = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.18, 10), ARCH_MATS.limestoneLight);
    rosette.rotation.x = Math.PI / 2;
    rosette.position.set(px, 16.32, -10.38);
    g.add(pilaster, capBase, rosette);
  }

  // 7 Symmetrical Monumental Bays on the Diag North Elevation (z = -9.9):
  //   - Upper Double-Height Arched/Segmental Reading Room Windows + 3D Bronze Mullions + Wrought-Iron Juliet Grilles
  //   - Mid Spandrels: 6 Carved Printer's-Mark Circular Limestone Medallions + Central Carved "LIBRARY" Stone Tablet
  //   - Ground Level: 3 Central Tall Bronze/Glass Entrance Portals + 4 Flanking Multi-Pane Reading Windows
  const bayXs = [-11.4, -7.6, -3.8, 0, 3.8, 7.6, 11.4];
  for (let i = 0; i < bayXs.length; i++) {
    const bx = bayXs[i];
    const isCenterThree = Math.abs(i - 3) <= 1;
    const isExactCenter = i === 3;

    // 1. Grand Double-Height Reading Room Window Panel (y = 8.45..16.05m)
    const readPanel = createPhotoFacadePanel('hatcher_single_reading_bay', hatcherGlassMat, {
      width: 2.68,
      height: 7.45,
      recess: 0.24,
      trimMat: ARCH_MATS.limestoneLight,
      frameBorder: 0.14,
      frameDepth: 0.28,
      hasSill: true,
      hasHeader: false,
    });
    readPanel.position.set(bx, 12.22, -9.85);
    readPanel.rotation.y = Math.PI;
    g.add(readPanel);
    if (readPanel.userData.photoMaterial) hatcherPhotoMats.push(readPanel.userData.photoMaterial);

    // 3D Segmental/Round Neoclassical Arch Crown + Limestone Keystone over Each Reading Room Window!
    const winArch = new THREE.Mesh(
      new THREE.TorusGeometry(1.32, 0.16, 8, 16, Math.PI),
      ARCH_MATS.limestoneLight
    );
    winArch.position.set(bx, 15.32, -9.95);
    winArch.scale.set(1.0, 0.52, 1.0);
    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.42), ARCH_MATS.limestoneLight);
    keystone.position.set(bx, 16.02, -10.02);
    g.add(winArch, keystone);

    // 3D Dark-Bronze Multi-Pane Muntin Grid & Black Wrought-Iron Juliet Balcony Grille at Sill!
    for (const mx of [-0.45, 0.45]) {
      const vMul = new THREE.Mesh(new THREE.BoxGeometry(0.08, 7.25, 0.14), bronzeFrameMat);
      vMul.position.set(bx + mx, 12.2, -9.76);
      g.add(vMul);
    }
    for (const hy of [10.3, 12.2, 14.1]) {
      const hMul = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.07, 0.12), bronzeFrameMat);
      hMul.position.set(bx, hy, -9.76);
      g.add(hMul);
    }
    const julietTop = new THREE.Mesh(new THREE.BoxGeometry(2.66, 0.08, 0.18), ARCH_MATS.darkIron);
    julietTop.position.set(bx, 9.25, -9.96);
    g.add(julietTop);
    for (let jx = -1.15; jx <= 1.15; jx += 0.38) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.08), ARCH_MATS.darkIron);
      bar.position.set(bx + jx, 8.88, -9.96);
      g.add(bar);
    }

    // 2. Spandrel Panel (y = 5.85..8.0m): Central "LIBRARY" Limestone Tablet vs. Circular Carved Printer's Medallions
    const spandrelPanel = createPhotoFacadePanel(
      isExactCenter ? 'hatcher_library_tablet' : 'hatcher_single_medallion',
      HATCHER_KAHN_BRICK,
      {
        width: 2.58,
        height: 1.95,
        recess: 0.1,
        trimMat: ARCH_MATS.limestoneLight,
        frameBorder: 0.12,
        frameDepth: 0.22,
      }
    );
    spandrelPanel.position.set(bx, 6.92, -9.86);
    spandrelPanel.rotation.y = Math.PI;
    g.add(spandrelPanel);

    if (isExactCenter) {
      const tabletRelief = new THREE.Mesh(new THREE.BoxGeometry(2.25, 1.32, 0.16), ARCH_MATS.limestoneLight);
      tabletRelief.position.set(bx, 6.92, -9.95);
      g.add(tabletRelief);
    } else {
      const medRelief = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.18, 16), ARCH_MATS.limestoneLight);
      medRelief.rotation.x = Math.PI / 2;
      medRelief.position.set(bx, 6.92, -9.95);
      g.add(medRelief);
    }

    // 3. Ground-Floor Triple Bronze-and-Glass Diag Portals (center 3 bays) & Multi-Pane Reading Windows (outer 4 bays)
    const groundPanel = createPhotoFacadePanel(
      isCenterThree ? 'hatcher_single_door' : 'hatcher_ground_window',
      hatcherGlassMat,
      {
        width: 2.58,
        height: isCenterThree ? 4.05 : 3.65,
        recess: isCenterThree ? 0.34 : 0.2,
        trimMat: isCenterThree ? bronzeFrameMat : ARCH_MATS.limestoneLight,
        frameBorder: 0.16,
        frameDepth: 0.34,
        hasSill: !isCenterThree,
        hasHeader: true,
      }
    );
    groundPanel.position.set(bx, isCenterThree ? 3.58 : 3.68, -9.86);
    groundPanel.rotation.y = Math.PI;
    g.add(groundPanel);
    if (groundPanel.userData.photoMaterial) hatcherPhotoMats.push(groundPanel.userData.photoMaterial);
  }

  // East & West Side Elevations of Hatcher North Wing (x = ±18.75)
  for (const sx of [-1, 1]) {
    for (const szOff of [-6.8, -1.6]) {
      const sideWin = createPhotoFacadePanel('hatcher_single_reading_bay', hatcherGlassMat, {
        width: 3.2,
        height: 7.3,
        recess: 0.2,
        trimMat: ARCH_MATS.limestoneLight,
        frameBorder: 0.16,
        frameDepth: 0.28,
      });
      sideWin.position.set(sx * 18.72, 12.2, szOff);
      sideWin.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      g.add(sideWin);
      if (sideWin.userData.photoMaterial) hatcherPhotoMats.push(sideWin.userData.photoMaterial);
    }
  }

  // Polychrome Terracotta Diamond Frieze, Bracketed Neoclassical Cornice, Verdigris Copper Cresting & Hipped Tile/Slate Roof!
  const diamondFriezeMat = getPhotoFacadeMaterial('hatcher_diamond_frieze', HATCHER_KAHN_BRICK, {
    targetAspect: 16.0,
  });
  const northFrieze = new THREE.Mesh(new THREE.BoxGeometry(36.8, 1.32, 0.26), diamondFriezeMat);
  northFrieze.position.set(0, 17.35, -9.86);
  g.add(northFrieze);

  for (const sx of [-1, 1]) {
    const sideFrieze = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.32, 11.0), diamondFriezeMat);
    sideFrieze.position.set(sx * 18.66, 17.35, northZ);
    g.add(sideFrieze);
  }

  const lowerArchitrave = new THREE.Mesh(new THREE.BoxGeometry(38.1, 0.32, 11.85), ARCH_MATS.limestone);
  lowerArchitrave.position.set(0, 16.62, northZ);
  const upperCornice = new THREE.Mesh(new THREE.BoxGeometry(38.9, 0.78, 12.65), HATCHER_KAHN_BRICK);
  upperCornice.position.set(0, 19.25, northZ);
  upperCornice.castShadow = true;
  const copperCrest = new THREE.Mesh(new THREE.BoxGeometry(39.15, 0.48, 12.9), ARCH_MATS.copperPatina);
  copperCrest.position.set(0, 19.85, northZ);
  g.add(lowerArchitrave, upperCornice, copperCrest);

  // 28 Sculpted 3D Modillion Cornice Brackets under the Overhanging Eave
  for (let mx = -18.0; mx <= 18.0; mx += 1.38) {
    for (const sz of [-1, 1]) {
      const modillion = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.58), ARCH_MATS.limestone);
      modillion.position.set(mx, 18.68, northZ + sz * 5.95);
      g.add(modillion);
    }
  }

  // Low-Sloped Clay-Tile / Slate Hipped Roof + Copper Ridge Cap over Hatcher North Hall (matching hatcher_aug2013_157.jpg!)
  const hipRoof = new THREE.Mesh(new THREE.ConeGeometry(24.2, 2.75, 4), ARCH_MATS.redTileRoof);
  hipRoof.rotation.y = Math.PI / 4;
  hipRoof.scale.set(38.4 / 34.2, 1, 12.2 / 34.2);
  hipRoof.position.set(0, 21.45, northZ);
  hipRoof.castShadow = true;
  const hipRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 25.5, 8), ARCH_MATS.copperPatina);
  hipRidge.rotation.z = Math.PI / 2;
  hipRidge.position.set(0, 22.72, northZ);
  g.add(hipRoof, hipRidge);

  // (B) Iconic Diag Plaza Steps, Herringbone Brick Forecourt, Cheek-Wall Pedestals, Arts & Crafts Lanterns & 5-Globe Lamps!
  const diagPaverMat = getMasonryMaterial('#8d4131', '#5c261b', { style: 'brick', repeatX: 10, repeatY: 4 });
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(35.0, 0.06, 4.6), diagPaverMat);
  forecourt.position.set(0, 0.16, -12.3);
  forecourt.receiveShadow = true;
  g.add(forecourt);

  // Lower Broad 3-Step Limestone Diag Terrace + Upper 4-Step Entrance Staircase (y = 0.18..1.55m)
  for (let s = 0; s < 3; s++) {
    const dStep = 4.1 - s * 0.55;
    const step = new THREE.Mesh(new THREE.BoxGeometry(26.4, 0.18, dStep), ARCH_MATS.limestoneLight);
    step.position.set(0, 0.25 + s * 0.18, -10.0 - dStep * 0.5);
    step.receiveShadow = true;
    g.add(step);
  }
  for (let s = 0; s < 4; s++) {
    const dStep = 2.4 - s * 0.44;
    const step = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.21, dStep), ARCH_MATS.limestoneLight);
    step.position.set(0, 0.8 + s * 0.21, -10.0 - dStep * 0.5);
    step.receiveShadow = true;
    g.add(step);
  }

  // 4 Brushed Dark-Bronze Stair Handrails
  for (const rx of [-5.8, -1.9, 1.9, 5.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.8), bronzeFrameMat);
    rail.position.set(rx, 1.48, -12.0);
    rail.rotation.x = 0.34;
    const postLo = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.88, 0.12), bronzeFrameMat);
    postLo.position.set(rx, 0.68, -13.75);
    const postHi = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.82, 0.12), bronzeFrameMat);
    postHi.position.set(rx, 1.55, -10.35);
    g.add(rail, postLo, postHi);
  }

  // Flanking Buff-Limestone Cheek Walls, Terrace Railings, Kahn Lattice-Bronze Pedestal Lanterns & 5-Globe Heritage Lamps!
  for (const sx of [-1, 1]) {
    // Raised Side Terrace Wall + Wrought-Iron Balustrade
    const sideTerrace = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.25, 2.2), ARCH_MATS.limestone);
    sideTerrace.position.set(sx * 10.2, 0.78, -11.0);
    const ironRail = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.55, 0.08), ARCH_MATS.darkIron);
    ironRail.position.set(sx * 10.2, 1.68, -11.95);
    g.add(sideTerrace, ironRail);

    // Inner Cheek-Wall Pedestal + Albert Kahn Pyramidal Bronze Arts & Crafts Lantern (visible in hatcher_library_facade.jpg!)
    const innerPed = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.68, 1.35), ARCH_MATS.limestone);
    innerPed.position.set(sx * 6.95, 0.98, -11.85);
    innerPed.castShadow = true;
    const kahnFrame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.92, 4), bronzeFrameMat);
    kahnFrame.rotation.y = Math.PI / 4;
    kahnFrame.position.set(sx * 6.95, 2.28, -11.85);
    const kahnGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 8), ARCH_MATS.warmWindowGlass);
    kahnGlass.position.set(sx * 6.95, 2.86, -11.85);
    const kahnCap = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.22, 8), bronzeFrameMat);
    kahnCap.position.set(sx * 6.95, 3.2, -11.85);
    g.add(innerPed, kahnFrame, kahnGlass, kahnCap);

    // Outer Diag Plaza Pedestal + 5-Globe UM Heritage Cast-Iron Cluster Streetlamp!
    const outerPed = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.15, 1.35), ARCH_MATS.limestone);
    outerPed.position.set(sx * 13.6, 0.72, -13.55);
    const lampCluster = new THREE.Group();
    lampCluster.position.set(sx * 13.6, 1.3, -13.55);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.75, 8), ARCH_MATS.darkIron);
    post.position.y = 1.38;
    const barA = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.12), ARCH_MATS.darkIron);
    barA.position.y = 2.55;
    const barB = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.95), ARCH_MATS.darkIron);
    barB.position.y = 2.55;
    lampCluster.add(post, barA, barB);
    for (const [gx, gy, gz] of [[0, 2.95, 0], [0.44, 2.74, 0], [-0.44, 2.74, 0], [0, 2.74, 0.44], [0, 2.74, -0.44]]) {
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), ARCH_MATS.warmWindowGlass);
      globe.position.set(gx, gy, gz);
      lampCluster.add(globe);
    }
    g.add(outerPed, lampCluster);
  }

  const hatcherPorchGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff2cc,
    emissive: 0xffcf82,
    emissiveIntensity: 0.42,
    roughness: 0.25,
  });
  const hatcherPorchLantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), hatcherPorchGlowMat);
  hatcherPorchLantern.position.set(0, 4.6, -12.0);
  g.add(hatcherPorchLantern);

  // (C) 8-Story Stepped Hatcher South Stack Tower, Recessed Ribbon Windows, Skybridge Connector & Copper Penthouse!
  //     (Modeled directly from hatcher_library_south.jpg, z = +1.4..+9.9, h = 33.8m)
  const bridgeNeck = new THREE.Mesh(new THREE.BoxGeometry(22.0, 16.8, 2.2), ARCH_MATS.blueCurtainGlass);
  bridgeNeck.position.set(0, 9.6, 1.8);
  g.add(bridgeNeck);

  // Main Stepped East/Center 8-Story Red-Brick Stack Volume (x = +2.8, w = 21.6, d = 8.2, h = 33.6m)
  const southMain = new THREE.Mesh(new THREE.BoxGeometry(21.6, 33.6, 8.2), SALMON_BRICK);
  southMain.position.set(2.8, 16.8, 5.7);
  southMain.castShadow = true;
  southMain.receiveShadow = true;
  g.add(southMain);

  // Stepped West Brick Stair/Elevator Core Wing (x = -11.4, w = 5.4, d = 7.6, h = 30.8m) + Vertical Glass Reveal Slot!
  const southWestCore = new THREE.Mesh(new THREE.BoxGeometry(5.4, 30.8, 7.6), SALMON_BRICK);
  southWestCore.position.set(-11.4, 15.4, 5.6);
  southWestCore.castShadow = true;
  const verticalGlassSlot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 29.4, 7.2), ARCH_MATS.blueCurtainGlass);
  verticalGlassSlot.position.set(-8.35, 15.5, 5.6);
  g.add(southWestCore, verticalGlassSlot);

  // Recessed Hatcher South Photo-Facade Stack Panels on Upper North (Diag-visible!) & South Faces
  for (const sz of [-1, 1]) {
    const stackPanel = createPhotoFacadePanel('hatcher_south_stacks', SALMON_BRICK, {
      width: 19.6,
      height: 15.8,
      recess: 0.16,
      trimMat: ARCH_MATS.limestoneLight,
      frameBorder: 0.18,
      frameDepth: 0.3,
    });
    stackPanel.position.set(2.8, 22.0, 5.7 + sz * 4.12);
    if (sz < 0) stackPanel.rotation.y = Math.PI;
    g.add(stackPanel);
    if (stackPanel.userData.photoMaterial) hatcherPhotoMats.push(stackPanel.userData.photoMaterial);
  }

  // 3D Recessed Dark-Bronze Ribbon Window Bands + Crisp White Limestone Sill/Lintel Courses across Stories 2..7!
  for (let st = 0; st < 6; st++) {
    const ry = 6.2 + st * 3.85;
    const ribbonGlass = new THREE.Mesh(new THREE.BoxGeometry(21.76, 1.32, 8.34), hatcherGlassMat);
    ribbonGlass.position.set(2.8, ry, 5.7);
    const sillBand = new THREE.Mesh(new THREE.BoxGeometry(21.92, 0.22, 8.5), ARCH_MATS.limestoneLight);
    sillBand.position.set(2.8, ry - 0.75, 5.7);
    const lintelBand = new THREE.Mesh(new THREE.BoxGeometry(21.92, 0.22, 8.5), ARCH_MATS.limestoneLight);
    lintelBand.position.set(2.8, ry + 0.75, 5.7);
    g.add(ribbonGlass, sillBand, lintelBand);
  }

  // Cantilevered Top Brick Attic Fascia + Sloped Copper/Crimson Standing-Seam Penthouse Cap (from hatcher_library_south.jpg!)
  const atticCrown = new THREE.Mesh(new THREE.BoxGeometry(22.2, 3.6, 8.7), SALMON_BRICK);
  atticCrown.position.set(2.8, 31.8, 5.7);
  atticCrown.castShadow = true;
  const atticUndersill = new THREE.Mesh(new THREE.BoxGeometry(22.3, 0.32, 8.8), ARCH_MATS.limestoneLight);
  atticUndersill.position.set(2.8, 29.9, 5.7);
  const copperRoofMat = new THREE.MeshStandardMaterial({ color: 0xa64b46, roughness: 0.38, metalness: 0.54 });
  const standingSeamPenthouse = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 10.2, 1.85, 4), copperRoofMat);
  standingSeamPenthouse.rotation.y = Math.PI / 4;
  standingSeamPenthouse.scale.set(1.38, 1, 0.54);
  standingSeamPenthouse.position.set(2.8, 34.5, 5.7);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 4.4, 6), ARCH_MATS.steelMullion);
  mast.position.set(2.8, 37.4, 5.7);
  g.add(atticCrown, atticUndersill, standingSeamPenthouse, mast);

  // South University (+Z) Ground-Floor Limestone Entrance Loggia Colonnade
  const southLoggiaGlass = new THREE.Mesh(new THREE.BoxGeometry(17.5, 4.0, 0.5), ARCH_MATS.warmWindowGlass);
  southLoggiaGlass.position.set(2.8, 2.1, 9.55);
  g.add(southLoggiaGlass);
  for (let cx = -5.6; cx <= 11.2; cx += 4.2) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.2, 0.85), ARCH_MATS.limestoneLight);
    col.position.set(cx, 2.1, 9.85);
    g.add(col);
  }

  addDimensionalSign(g, makeSign, 'HARLAN HATCHER GRADUATE LIBRARY', {
    x: 0, y: 5.55, z: -10.35, rotY: Math.PI, w: 17.5, h: 1.85, bg: '#00274c', fg: '#ffcb05',
  });
  addDimensionalSign(g, makeSign, 'HATCHER SOUTH • GRADUATE LIBRARY', {
    x: 2.8, y: 4.55, z: 10.05, rotY: 0, w: 15.5, h: 1.65, bg: '#7a2d23', fg: '#f8fafc',
  });

  if (animatedList) {
    animatedList.push({
      update(t, dt, nightFactor = 0.2) {
        hatcherPorchGlowMat.emissiveIntensity = 0.35 + nightFactor * 1.5;
        hatcherGlassMat.emissiveIntensity = 0.1 + nightFactor * 0.52;
        for (const pm of hatcherPhotoMats) {
          pm.emissiveIntensity = 0.08 + nightFactor * 0.45;
        }
      },
    });
  }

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

// (Michigan Theater moved to src/stateStreet3D.js for high-fidelity Romanesque/neon marquee modeling)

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

// 12. ANN & ROBERT H. LURIE BELL TOWER — Hybrid 3D + Photo-Facade PBR Charles Moore 1996 Carillon Landmark:
//     Walkthrough Breezeway Base Pavilions, Slender Salmon-Buff Brick & Limestone Shaft, Recessed Vertical Window/Chevron Slots,
//     Cantilevered Flared Observation Deck, Arched Open-Air Belfry with 9 Hanging Bronze Bells, Stepped Copper Spire Cap &
//     Warm Twilight / Night Architectural Uplighting!
export function buildLurieTower3D(makeSign, animatedList) {
  const g = new THREE.Group();

  const lurieBrickPhotoMat = getPhotoFacadeMaterial('lurie_pure_brick', LURIE_SALMON_BRICK, {
    repeatX: 1,
    repeatY: 2,
  });
  const lurieChevronMetalMat = getPhotoFacadeMaterial('lurie_bronze_chevron', ARCH_MATS.bronze);

  // Warm-washed precast limestone material for cantilevered observation deck, vertical belfry fins & crown cage
  const lurieUplightPrecastMat = new THREE.MeshStandardMaterial({
    color: 0xeae5dc,
    emissive: 0xffb357,
    emissiveIntensity: 0.04,
    roughness: 0.56,
    metalness: 0.06,
  });
  const lurieUplightBrickMat = lurieBrickPhotoMat.clone ? lurieBrickPhotoMat.clone() : lurieBrickPhotoMat;
  if (lurieUplightBrickMat !== lurieBrickPhotoMat && lurieUplightBrickMat.emissive) {
    lurieUplightBrickMat.emissive.setHex(0xff9f43);
    lurieUplightBrickMat.emissiveIntensity = 0.02;
  }

  const lurieSlotGlowMat = new THREE.MeshStandardMaterial({
    color: 0x16293d,
    emissive: 0xffbe63,
    emissiveIntensity: 0.16,
    roughness: 0.12,
    metalness: 0.55,
  });
  const lurieOculusMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffbf5e,
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.25,
  });
  const darkMansardMat = new THREE.MeshStandardMaterial({
    color: 0x262322,
    roughness: 0.52,
    metalness: 0.38,
  });

  // (A) Octagonal Herringbone Brick Plaza Plinth & 4 Recessed Ground Brass Architectural Uplight Pods
  const basePaverMat = getMasonryMaterial('#8e4434', '#5c281c', { style: 'brick', repeatX: 6, repeatY: 6 });
  const octPlinth = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.45, 0.16, 8), basePaverMat);
  octPlinth.rotation.y = Math.PI / 8;
  octPlinth.position.y = 0.11;
  octPlinth.receiveShadow = true;
  const octRim = new THREE.Mesh(new THREE.CylinderGeometry(7.48, 7.56, 0.12, 8), ARCH_MATS.limestoneLight);
  octRim.rotation.y = Math.PI / 8;
  octRim.position.y = 0.08;
  g.add(octPlinth, octRim);

  for (const [ux, uz] of [[-4.7, -5.8], [4.7, -5.8], [-4.7, 5.8], [4.7, 5.8]]) {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.18, 10), ARCH_MATS.bronze);
    housing.position.set(ux, 0.22, uz);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.21, 10), lurieOculusMat);
    lens.position.set(ux, 0.23, uz);
    g.add(housing, lens);
  }

  // (B) Twin Asymmetric Postmodern Salmon-Buff Brick Base Pavilions Framing the Central Walkthrough Breezeway (y = 0..14.4m)!
  //     Left (-X) & Right (+X) pavilions leave x = -1.55..+1.55, y = 0..9.3m open as the iconic breezeway portal!
  const pavSpecs = [
    { sx: -1, x: -3.35, hWall: 9.75, collarH: 4.55 },
    { sx:  1, x:  3.35, hWall: 9.35, collarH: 4.15 },
  ];
  for (const pv of pavSpecs) {
    const pavWall = new THREE.Mesh(new THREE.BoxGeometry(3.55, pv.hWall, 10.4), lurieBrickPhotoMat);
    pavWall.position.set(pv.x, pv.hWall * 0.5, 0);
    pavWall.castShadow = true;
    pavWall.receiveShadow = true;

    const stoneSockle = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.55, 10.55), ARCH_MATS.limestone);
    stoneSockle.position.set(pv.x, 0.32, 0);
    g.add(pavWall, stoneSockle);

    // Horizontal Darker-Brick Reveal Courses & Small Square Postmodern Window Niches (matching lurie_tower_belfry.jpg!)
    for (const ry of [2.8, 5.4, 7.9]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(3.62, 0.16, 10.46), darkMansardMat);
      band.position.set(pv.x, ry, 0);
      g.add(band);
    }

    for (const sz of [-1, 1]) {
      // Recessed Oak/Bronze Carillonneur Entrance Door on Front/Back Pavilion Faces
      const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.55, 0.24), ARCH_MATS.mahoganyWood);
      doorRecess.position.set(pv.x, 1.45, sz * 5.14);
      const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.24, 0.36), ARCH_MATS.limestoneLight);
      doorLintel.position.set(pv.x, 2.82, sz * 5.18);
      g.add(doorRecess, doorLintel);

      for (const nx of [-0.68, 0.68]) {
        const niche = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.95, 0.24), lurieSlotGlowMat);
        niche.position.set(pv.x + nx, 8.55, sz * 5.14);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.34), ARCH_MATS.limestoneLight);
        sill.position.set(pv.x + nx, 8.02, sz * 5.18);
        g.add(niche, sill);
      }
    }

    // Battered Truncated-Pyramid Dark-Slate / Bronze Mansard Collar atop Each Base Pavilion
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.65, pv.collarH, 4), darkMansardMat);
    collar.rotation.y = Math.PI / 4;
    collar.scale.set(0.96, 1, 2.55);
    collar.position.set(pv.x, pv.hWall + pv.collarH * 0.5, 0);
    collar.castShadow = true;
    const collarCap = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.24, 7.1), ARCH_MATS.limestoneLight);
    collarCap.position.set(pv.x, pv.hWall + pv.collarH + 0.1, 0);
    g.add(collar, collarCap);
  }

  // Breezeway Soffit Lintel Ceiling at y = 9.4m + Axial Striped Riveted-Bronze & Precast Columns inside the Portal!
  const breezewayFloor = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 10.6), ARCH_MATS.limestoneLight);
  breezewayFloor.position.set(0, 0.14, 0);
  breezewayFloor.receiveShadow = true;
  const breezewayCeiling = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.65, 8.4), ARCH_MATS.limestone);
  breezewayCeiling.position.set(0, 9.45, 0);
  g.add(breezewayFloor, breezewayCeiling);

  for (const pz of [-3.95, 3.95]) {
    const portalPillar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 9.3, 0.92), lurieChevronMetalMat);
    portalPillar.position.set(0, 4.65, pz);
    portalPillar.castShadow = true;
    g.add(portalPillar);
    for (let sy = 1.1; sy <= 8.6; sy += 1.5) {
      const stoneStripe = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.52, 0.98), lurieUplightPrecastMat);
      stoneStripe.position.set(0, sy, pz);
      g.add(stoneStripe);
    }
  }

  // (C) Tall Slender Salmon-Buff Brick & Limestone Carillon Shaft + Recessed Vertical Window & Chevron Slots (y = 9.5..33.8m)
  //     Split into Left & Right brick piers framing a genuine deeply recessed 1.32m central vertical window/chevron channel!
  for (const sx of [-1, 1]) {
    const shaftHalf = new THREE.Mesh(new THREE.BoxGeometry(3.04, 24.4, 7.6), lurieBrickPhotoMat);
    shaftHalf.position.set(sx * 2.18, 21.6, 0);
    shaftHalf.castShadow = true;
    shaftHalf.receiveShadow = true;
    g.add(shaftHalf);

    // Subtle Indiana Limestone Corner Trim Strips along the Slender Shaft
    for (const sz of [-1, 1]) {
      const cornerTrim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 24.4, 0.28), ARCH_MATS.limestone);
      cornerTrim.position.set(sx * 3.62, 21.6, sz * 3.72);
      g.add(cornerTrim);
    }
  }

  // Recessed Photo-Facade Salmon-Brick Shaft Panels on Upper North/South Flanking Wings & East/West Sides
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const shaftPanel = createPhotoFacadePanel('lurie_pure_brick', lurieBrickPhotoMat, {
        width: 2.35,
        height: 18.2,
        recess: 0.06,
        trimMat: null,
        frameBorder: 0,
      });
      shaftPanel.position.set(sx * 2.22, 23.4, sz * 3.81);
      if (sz < 0) shaftPanel.rotation.y = Math.PI;
      g.add(shaftPanel);
    }
  }

  // Crisp Horizontal Masonry Shadow-Reveal Courses every 3.6m up the Shaft
  for (let jy = 13.4; jy <= 31.4; jy += 3.6) {
    const joint = new THREE.Mesh(new THREE.BoxGeometry(7.48, 0.14, 7.68), darkMansardMat);
    joint.position.y = jy;
    g.add(joint);
  }

  // Deeply Recessed Central Vertical Window & Riveted-Bronze/Precast Chevron Acoustic Slot (North & South Faces, y = 9.6..33.8m)
  const innerGlassCore = new THREE.Mesh(new THREE.BoxGeometry(1.36, 24.2, 6.75), lurieSlotGlowMat);
  innerGlassCore.position.y = 21.7;
  g.add(innerGlassCore);

  for (let cy = 10.6; cy <= 33.0; cy += 1.72) {
    const isWhite = Math.round((cy - 10.6) / 1.72) % 2 === 0;
    const chevBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.72, 7.42),
      isWhite ? lurieUplightPrecastMat : lurieChevronMetalMat
    );
    chevBlock.position.y = cy;
    chevBlock.castShadow = true;
    g.add(chevBlock);
  }

  // East & West Narrow Recessed Vertical Stairwell Window Slots with Bronze Transom Bars
  for (const sx of [-1, 1]) {
    const sideSlotGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 19.6, 0.76), lurieSlotGlowMat);
    sideSlotGlass.position.set(sx * 3.62, 22.8, 0);
    g.add(sideSlotGlass);
    for (let ty = 14.5; ty <= 31.0; ty += 2.75) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.86), ARCH_MATS.limestoneLight);
      bar.position.set(sx * 3.68, ty, 0);
      g.add(bar);
    }
  }

  // (D) Dramatic 45° Flared White Precast-Limestone Cantilevered Observation Deck (y = 33.6..37.4m) + 4 Glowing Soffit Oculi!
  const corbelCone = new THREE.Mesh(new THREE.CylinderGeometry(6.55, 4.95, 3.2, 4), lurieUplightPrecastMat);
  corbelCone.rotation.y = Math.PI / 4;
  corbelCone.scale.set(0.92, 1, 1.12);
  corbelCone.position.y = 35.2;
  corbelCone.castShadow = true;
  corbelCone.receiveShadow = true;

  const deckSlab = new THREE.Mesh(new THREE.BoxGeometry(8.55, 0.72, 10.4), lurieUplightPrecastMat);
  deckSlab.position.y = 37.05;
  deckSlab.castShadow = true;
  const deckCoping = new THREE.Mesh(new THREE.BoxGeometry(8.78, 0.24, 10.62), ARCH_MATS.limestoneLight);
  deckCoping.position.y = 37.48;
  g.add(corbelCone, deckSlab, deckCoping);

  // Stainless-Steel Cantilevered Observation Deck Perimeter Guardrails & 4 Circular Recessed Soffit Downlights (from lurie_looking_up.jpg!)
  for (const sz of [-1, 1]) {
    const railNS = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.08, 0.08), ARCH_MATS.steelMullion);
    railNS.position.set(0, 38.22, sz * 5.15);
    g.add(railNS);
    for (const ox of [-2.4, -0.8, 0.8, 2.4]) {
      const oculusRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), ARCH_MATS.steelMullion);
      oculusRing.position.set(ox, 35.55, sz * 4.45);
      const oculusLens = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 12), lurieOculusMat);
      oculusLens.position.set(ox, 35.54, sz * 4.45);
      g.add(oculusRing, oculusLens);
    }
  }
  for (const sx of [-1, 1]) {
    const railEW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 10.2), ARCH_MATS.steelMullion);
    railEW.position.set(sx * 4.2, 38.22, 0);
    g.add(railEW);
  }

  // (E) Arched Open-Air Belfry / Bell Chamber (y = 37.5..50.6m) with Visible 60-Bell Bronze Carillon & Dark Interior Depth!
  //     Deep recessed dark acoustic core (w = 3.6, d = 3.6) leaves an open 2.0m perimeter gallery so hanging bells & sky depth show!
  const acousticCore = new THREE.Mesh(new THREE.BoxGeometry(3.5, 12.8, 3.5), darkMansardMat);
  acousticCore.position.y = 43.95;
  g.add(acousticCore);

  // Structural Dark-Steel Carillon Bell-Frame Girders + 9 Visible Hanging 3D Cast-Bronze Carillon Bells (6-Ton Bourdon + 8 Treble Bells)!
  for (const gy of [42.6, 46.8, 49.6]) {
    const beamX = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.28, 0.32), ARCH_MATS.darkIron);
    beamX.position.set(0, gy, 0);
    const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 7.6), ARCH_MATS.darkIron);
    beamZ.position.set(0, gy, 0);
    g.add(beamX, beamZ);
  }

  const bellPlacements = [
    // Massive central Bourdon & major bass bells visible right through the North/South & East/West open belfry arches
    [0, 41.2, -2.55, 1.28],
    [0, 41.2,  2.55, 1.28],
    [-2.25, 41.5, 0, 1.15],
    [ 2.25, 41.5, 0, 1.15],
    // Upper tier mid & treble carillon bells
    [-1.15, 45.4, -2.45, 0.88],
    [ 1.15, 45.4, -2.45, 0.88],
    [-1.15, 45.4,  2.45, 0.88],
    [ 1.15, 45.4,  2.45, 0.88],
    [0, 47.9, 0, 1.42],
  ];
  for (const [bx, by, bz, bScale] of bellPlacements) {
    const bellGroup = new THREE.Group();
    bellGroup.position.set(bx, by, bz);
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.85 * bScale, 0.26 * bScale, 0.35 * bScale), ARCH_MATS.darkIron);
    yoke.position.y = 0.88 * bScale;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * bScale, 0.72 * bScale, 1.32 * bScale, 14), ARCH_MATS.bronze);
    body.castShadow = true;
    const soundBow = new THREE.Mesh(new THREE.TorusGeometry(0.7 * bScale, 0.08 * bScale, 8, 16), ARCH_MATS.brassGold);
    soundBow.rotation.x = Math.PI / 2;
    soundBow.position.y = -0.62 * bScale;
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.16 * bScale, 8, 8), ARCH_MATS.brassGold);
    clapper.position.y = -0.74 * bScale;
    bellGroup.add(yoke, body, soundBow, clapper);
    g.add(bellGroup);
  }

  // North (-Z) & South (+Z) Belfry Faces: 3 Towering White Precast-Limestone Vertical Fins framing 4 Arched Open-Air Bell Slots!
  const belfryLouverMat = getPhotoFacadeMaterial('lurie_belfry_louvers', ARCH_MATS.limestone);
  for (const sz of [-1, 1]) {
    for (const fx of [-1.82, 0, 1.82]) {
      const finH = fx === 0 ? 13.3 : 12.8;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.88, finH, 1.55), lurieUplightPrecastMat);
      fin.position.set(fx, 37.55 + finH * 0.5, sz * 4.15);
      fin.castShadow = true;
      fin.receiveShadow = true;
      g.add(fin);
    }

    // Outer Corner Brick/Limestone Belfry Jamb Piers + 4 Arched Open-Air Belfry Slot Crowns & Acoustic Louver Tie-Bars
    for (const cx of [-3.35, 3.35]) {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.78, 12.6, 1.15), lurieBrickPhotoMat);
      jamb.position.set(cx, 43.85, sz * 3.72);
      jamb.castShadow = true;
      g.add(jamb);
    }

    for (const slotX of [-2.58, -0.91, 0.91, 2.58]) {
      const slotArch = new THREE.Mesh(
        new THREE.TorusGeometry(0.52, 0.12, 8, 14, Math.PI),
        lurieUplightPrecastMat
      );
      slotArch.position.set(slotX, 49.55, sz * 4.12);
      if (sz < 0) slotArch.rotation.y = Math.PI;
      g.add(slotArch);

      for (let ly = 39.2; ly <= 48.8; ly += 1.6) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.36), ARCH_MATS.darkIron);
        louver.position.set(slotX, ly, sz * 3.88);
        louver.rotation.x = sz * 0.35;
        g.add(louver);
      }
    }

    // Subtle Inner Belfry Spandrel Backing Band using Real Lurie Belfry Photo Texture
    const upperSpandrel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.65, 0.24), belfryLouverMat);
    upperSpandrel.position.set(0, 49.75, sz * 3.35);
    g.add(upperSpandrel);
  }

  // East (+X) & West (-X) Belfry Faces: 3-Stage Stepped Salmon-Buff Brick Vertical Buttress Tiers (from lurie_tower_belfry.jpg!)
  for (const sx of [-1, 1]) {
    for (const bz of [-2.35, 2.35]) {
      const tier1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.2, 1.42), lurieBrickPhotoMat);
      tier1.position.set(sx * 3.55, 40.15, bz);
      tier1.castShadow = true;
      const cap1 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.2, 1.52), ARCH_MATS.limestoneLight);
      cap1.position.set(sx * 3.55, 42.8, bz);

      const tier2 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 4.2, 1.2), lurieBrickPhotoMat);
      tier2.position.set(sx * 3.38, 44.95, bz);
      tier2.castShadow = true;
      const cap2 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.2, 1.3), ARCH_MATS.limestoneLight);
      cap2.position.set(sx * 3.38, 47.1, bz);

      const tier3 = new THREE.Mesh(new THREE.BoxGeometry(0.72, 3.3, 0.98), lurieBrickPhotoMat);
      tier3.position.set(sx * 3.22, 48.8, bz);
      g.add(tier1, cap1, tier2, cap2, tier3);
    }

    // Central Arched Open-Air Bell Opening on East & West Faces
    const sideArch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 8, 16, Math.PI), ARCH_MATS.limestoneLight);
    sideArch.rotation.y = Math.PI / 2;
    sideArch.position.set(sx * 3.35, 48.7, 0);
    g.add(sideArch);
  }

  // (F) Open-Grid White Precast/Steel Lantern Crown & Stepped Verdigris-Copper Pyramidal Spire Cap (y = 50.5..57.6m)!
  const belfryCornice = new THREE.Mesh(new THREE.BoxGeometry(7.15, 0.42, 7.65), lurieUplightPrecastMat);
  belfryCornice.position.y = 50.65;
  const lanternGlassCore = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.55, 5.8), lurieSlotGlowMat);
  lanternGlassCore.position.y = 52.1;
  g.add(belfryCornice, lanternGlassCore);

  // Open 4x2 White Architectural Grid Frame around all 4 Faces of the Lantern Crown
  for (const rot of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const cageFace = new THREE.Group();
    cageFace.rotation.y = rot;
    const zFace = rot % Math.PI === 0 ? 3.55 : 3.35;
    const span = rot % Math.PI === 0 ? 6.6 : 7.0;
    for (let i = 0; i <= 4; i++) {
      const postX = -span * 0.5 + (i / 4) * span;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.65, 0.28), lurieUplightPrecastMat);
      post.position.set(postX, 52.15, zFace);
      cageFace.add(post);
    }
    for (const barY of [52.1, 53.38]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(span + 0.26, 0.24, 0.3), lurieUplightPrecastMat);
      bar.position.set(0, barY, zFace);
      cageFace.add(bar);
    }
    g.add(cageFace);
  }

  // Stepped Spire Collar + Verdigris Green Copper Pyramidal Spire Cap & Bronze Lightning Finial!
  const spireStep1 = new THREE.Mesh(new THREE.BoxGeometry(7.05, 0.34, 7.45), ARCH_MATS.limestoneLight);
  spireStep1.position.y = 53.55;
  const spireStep2 = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.32, 6.75), lurieUplightPrecastMat);
  spireStep2.position.y = 53.88;
  const copperSpire = new THREE.Mesh(new THREE.ConeGeometry(4.65, 2.55, 4), ARCH_MATS.copperPatina);
  copperSpire.rotation.y = Math.PI / 4;
  copperSpire.scale.set(0.96, 1, 1.02);
  copperSpire.position.y = 55.3;
  copperSpire.castShadow = true;
  const finialOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), ARCH_MATS.brassGold);
  finialOrb.position.y = 56.65;
  const finialRod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 1.25, 6), ARCH_MATS.brassGold);
  finialRod.position.y = 57.25;
  g.add(spireStep1, spireStep2, copperSpire, finialOrb, finialRod);

  if (makeSign) {
    addDimensionalSign(g, makeSign, 'ANN & ROBERT H. LURIE TOWER', {
      x: 3.35, y: 4.15, z: 5.38, rotY: 0, w: 3.35, h: 0.92, bg: '#00274c', fg: '#ffcb05',
    });
  }

  // (G) Tasteful Warm Architectural Emissive Uplighting at Twilight / Night (zero dynamic PointLight shader cost!)
  if (animatedList) {
    animatedList.push({
      update(t, dt, nightFactor = 0.2) {
        const uplightCurve = Math.max(0, Math.min(1, (nightFactor - 0.08) / 0.85));
        const bellPulse = 0.96 + Math.sin(t * 1.4) * 0.04;
        lurieUplightPrecastMat.emissiveIntensity = 0.04 + uplightCurve * 0.36 * bellPulse;
        lurieSlotGlowMat.emissiveIntensity = 0.1 + uplightCurve * 0.92 * bellPulse;
        lurieOculusMat.emissiveIntensity = 0.22 + uplightCurve * 1.38 * bellPulse;
        if (lurieUplightBrickMat !== lurieBrickPhotoMat) {
          lurieUplightBrickMat.emissiveIntensity = uplightCurve * 0.16;
        }
      },
    });
  }

  return g;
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

// 17. MICHIGAN STADIUM ("THE BIG HOUSE") — Hybrid 3D + Photo-Facade Bowl Cladding, 2010 Brick/Glass Press Box Towers,
//     Dual-Sided Block 'M' HD Scoreboards, Championship Gates, Circle of Champions Plaza & 48m LED Floodlight Towers!
function createBigHouseFieldTexture() {
  const W = 1024;
  const H = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Sideline emerald turf border
  ctx.fillStyle = '#22722f';
  ctx.fillRect(0, 0, W, H);

  const leftX = 68;
  const rightX = W - 68;
  const fieldW = rightX - leftX;
  const northGoalY = 236;
  const southGoalY = H - 236;
  const playH = southGoalY - northGoalY; // 100 yards

  // UM Navy-Blue Endzones (y = 36..236 and H-236..H-36)
  ctx.fillStyle = '#00274c';
  ctx.fillRect(leftX, 36, fieldW, northGoalY - 36);
  ctx.fillRect(leftX, southGoalY, fieldW, northGoalY - 36);

  // Alternating 5-Yard Mowed FieldTurf Bands (20 bands across 100 yards)
  for (let i = 0; i < 20; i++) {
    const y0 = northGoalY + (i / 20) * playH;
    const bandH = playH / 20 + 1;
    ctx.fillStyle = i % 2 === 0 ? '#237931' : '#2b883a';
    ctx.fillRect(leftX, y0, fieldW, bandH);
  }

  // Subtle turf fiber texture speckles
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,25,10,0.04)';
    ctx.fillRect(leftX + ((i * 173) % fieldW), northGoalY + ((i * 293) % playH), 4, 4);
  }

  // Crisp White Perimeter Sidelines & Endlines
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(leftX, 36, fieldW, H - 72);

  // 5-Yard Full Lines & 1-Yard NCAA Inner Hash + Sideline Tick Marks
  const hashL = Math.round(W * 0.39);
  const hashR = Math.round(W * 0.61);
  for (let yd = 0; yd <= 100; yd++) {
    const y = northGoalY + (yd / 100) * playH;
    if (yd % 5 === 0) {
      ctx.strokeStyle = yd === 0 || yd === 100 ? '#ffffff' : 'rgba(255,255,255,0.92)';
      ctx.lineWidth = (yd === 0 || yd === 50 || yd === 100) ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(leftX, y);
      ctx.lineTo(rightX, y);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.82)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(leftX + 10, y); ctx.lineTo(leftX + 28, y);
      ctx.moveTo(rightX - 28, y); ctx.lineTo(rightX - 10, y);
      ctx.moveTo(hashL - 12, y); ctx.lineTo(hashL + 12, y);
      ctx.moveTo(hashR - 12, y); ctx.lineTo(hashR + 12, y);
      ctx.stroke();
    }
  }

  // Stenciled Yard Numbers (10 20 30 40 50 40 30 20 10) along Both Sidelines
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px Impact, "Arial Black", sans-serif';
  for (let yd = 10; yd <= 90; yd += 10) {
    const label = String(yd <= 50 ? yd : 100 - yd);
    const y = northGoalY + (yd / 100) * playH;

    ctx.save();
    ctx.translate(leftX + 108, y);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(label, 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(rightX - 108, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(label, 0, 0);
    ctx.restore();
  }

  // B1G Conference Logos on Both 25-Yard Lines
  for (const [yd, xPos] of [[25, leftX + 235], [75, rightX - 235]]) {
    const y = northGoalY + (yd / 100) * playH;
    ctx.fillStyle = '#00274c';
    ctx.fillRect(xPos - 44, y - 22, 88, 44);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(xPos - 44, y - 22, 88, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 28px Impact, "Arial Black", sans-serif';
    ctx.fillText('B1G', xPos, y + 1);
  }

  // Original Non-Copyrighted 50-Yard Line Ann Arbor Football Crest (Maize & Blue Shield + Star + 'A2')
  const midY = H / 2;
  ctx.fillStyle = '#00274c';
  ctx.beginPath();
  ctx.arc(W / 2, midY, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffcb05';
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(W / 2, midY, 88, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffcb05';
  ctx.font = '900 94px Impact, "Arial Black", sans-serif';
  ctx.fillText('A2', W / 2, midY + 4);

  // Endzone Bold Maize "ANN ARBOR" & "THE BIG HOUSE" Wordmarks (zero copyrighted Block M!)
  ctx.font = '900 98px Impact, "Arial Black", sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffcb05';

  ctx.save();
  ctx.translate(W / 2, 136);
  ctx.rotate(Math.PI);
  ctx.strokeText('ANN ARBOR', 0, 0);
  ctx.fillText('ANN ARBOR', 0, 0);
  ctx.restore();

  ctx.strokeText('THE BIG HOUSE', W / 2, H - 134);
  ctx.fillText('THE BIG HOUSE', W / 2, H - 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBigHouseVideoBoardTexture(isNorth) {
  const W = 1024;
  const H = 384;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Deep LED Stadium Cabinet Background
  ctx.fillStyle = '#041226';
  ctx.fillRect(0, 0, W, H);

  // Top Speaker Header Bar ("MICHIGAN STADIUM" flanked by Maize Block M logos)
  ctx.fillStyle = '#00274c';
  ctx.fillRect(0, 0, W, 86);
  ctx.strokeStyle = '#ffcb05';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, W - 8, H - 8);
  ctx.beginPath();
  ctx.moveTo(4, 86);
  ctx.lineTo(W - 4, 86);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffcb05';
  ctx.font = '900 46px Impact, "Arial Black", sans-serif';
  ctx.fillText('★', 68, 45);
  ctx.fillText('★', W - 68, 45);
  ctx.font = '900 42px Impact, "Arial Black", sans-serif';
  ctx.fillText('THE BIG HOUSE  •  ANN ARBOR', W / 2, 45);

  // Main Widescreen HD Scoreboard Display
  const grad = ctx.createLinearGradient(0, 90, 0, H);
  grad.addColorStop(0, '#071c38');
  grad.addColorStop(1, '#020916');
  ctx.fillStyle = grad;
  ctx.fillRect(10, 90, W - 20, H - 100);

  if (isNorth) {
    ctx.fillStyle = '#ffcb05';
    ctx.font = '900 68px Impact, "Arial Black", sans-serif';
    ctx.fillText('WELCOME TO THE BIG HOUSE', W / 2, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('12x NATIONAL CHAMPIONS  •  EST. 1927  •  CAPACITY 107,601', W / 2, 238);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 32px Impact, "Arial Black", sans-serif';
    ctx.fillText('THOSE WHO STAY WILL BE CHAMPIONS  •  GO BLUE!', W / 2, 314);
  } else {
    // Live Game Telemetry Scoreboard
    ctx.fillStyle = '#ffcb05';
    ctx.font = '900 82px Impact, "Arial Black", sans-serif';
    ctx.fillText('MICH  42', 260, 185);
    ctx.fillStyle = '#f87171';
    ctx.fillText('OHIO  27', W - 260, 185);

    ctx.fillStyle = '#111827';
    ctx.fillRect(W / 2 - 110, 128, 220, 108);
    ctx.strokeStyle = '#ffcb05';
    ctx.lineWidth = 3;
    ctx.strokeRect(W / 2 - 110, 128, 220, 108);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 44px Impact, "Arial Black", sans-serif';
    ctx.fillText('00:00', W / 2, 166);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('4TH QTR • FINAL', W / 2, 210);

    ctx.fillStyle = '#ffcb05';
    ctx.font = '900 34px Impact, "Arial Black", sans-serif';
    ctx.fillText('ATTENDANCE: 110,637  •  HAIL! TO THE VICTORS VALIANT!', W / 2, 316);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildMichiganStadium3D(bh, makeSign, animatedList) {
  const root = new THREE.Group();
  root.position.set(bh.x, 0, bh.z);

  const stadiumBrickMat = getMasonryMaterial('#7b2e23', '#521b14', { style: 'brick', repeatX: 4, repeatY: 3 });
  const navyFasciaMat = new THREE.MeshStandardMaterial({ color: 0x091d3a, roughness: 0.36, metalness: 0.42 });
  const maizeTrimMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.32, metalness: 0.38 });
  const steelTrussMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.72 });
  const silverColumnMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.65 });
  const blueBleacherMat = new THREE.MeshStandardMaterial({ color: 0x163968, roughness: 0.62 });
  const maizeBleacherMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.52 });
  const aisleConcreteMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
  const trackApronMat = new THREE.MeshStandardMaterial({ color: 0x993b2b, roughness: 0.88 });
  const brickPaverMat = getMasonryMaterial('#8a4334', '#5c281d', { style: 'brick', repeatX: 8, repeatY: 8 });

  // 1. Brick-Red Field Perimeter Track Apron (y = 0.05) + High-Res 1024x2048 Championship Turf (y = 0.095)
  const apronMesh = new THREE.Mesh(new THREE.PlaneGeometry(75, 104), trackApronMat);
  apronMesh.rotation.x = -Math.PI / 2;
  apronMesh.position.y = 0.05;
  apronMesh.receiveShadow = true;
  root.add(apronMesh);

  const turfTex = createBigHouseFieldTexture();
  const fieldMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(68, 98),
    new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.84 })
  );
  fieldMesh.rotation.x = -Math.PI / 2;
  fieldMesh.position.y = 0.095;
  fieldMesh.receiveShadow = true;
  root.add(fieldMesh);

  // North & South Drive-Through Tunnel Asphalt Approaches (y = 0.09, zero Z-fighting!)
  const tunnelRoadMat = new THREE.MeshStandardMaterial({ color: 0x252932, roughness: 0.84 });
  for (const tz of [-65, 65]) {
    const tunRoad = new THREE.Mesh(new THREE.PlaneGeometry(21, 38), tunnelRoadMat);
    tunRoad.rotation.x = -Math.PI / 2;
    tunRoad.position.set(0, 0.09, tz);
    tunRoad.receiveShadow = true;
    root.add(tunRoad);
  }

  // 4 Orange Endzone Goal-Line Corner Pylons + Sideline Team Benches (safely outside central driving lane!)
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0xff5a00, roughness: 0.4 });
  for (const px of [-29.2, 29.2]) {
    for (const pz of [-37.6, 37.6]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.24), pylonMat);
      pylon.position.set(px, 0.56, pz);
      root.add(pylon);
    }
    for (const bz of [-14, 0, 14]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 7.5), silverColumnMat);
      bench.position.set(px * 1.12, 0.36, bz);
      root.add(bench);
    }
  }

  // Authentic NCAA Gooseneck Offset Goalposts + UM Navy Padded Base & Wind Ribbons
  const goalMat = new THREE.MeshStandardMaterial({ color: 0xffd60a, roughness: 0.26, metalness: 0.52 });
  for (const dir of [-1, 1]) {
    const gz = dir * 45.5;
    const baseOffsetZ = gz + dir * 2.1;
    const padPost = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 2.4, 12), navyFasciaMat);
    padPost.position.set(0, 1.25, baseOffsetZ);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.5, 12), goalMat);
    stem.position.set(0, 2.8, baseOffsetZ);
    const gooseneck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 2.3, 10), goalMat);
    gooseneck.rotation.x = Math.PI / 2;
    gooseneck.position.set(0, 5.55, gz + dir * 1.05);
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.34, 0.34), goalMat);
    crossbar.position.set(0, 5.65, gz);
    root.add(padPost, stem, gooseneck, crossbar);

    for (const side of [-4.25, 4.25]) {
      const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 9.4, 10), goalMat);
      upright.position.set(side, 10.35, gz);
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 0.35), pylonMat);
      ribbon.position.set(side, 15.1, gz + 0.18);
      root.add(upright, ribbon);
    }
  }

  // 2. Sculpted 36-Segment Elliptical Bowl + Native 3D Blind-Arch Red-Brick Wall, Steel X-Trusses & Navy/Maize Rim!
  const SEGMENTS = 36;
  const rimFlags = [];
  for (let s = 0; s < SEGMENTS; s++) {
    const a0 = (s / SEGMENTS) * Math.PI * 2;
    const a1 = ((s + 1) / SEGMENTS) * Math.PI * 2;
    const aMid = (a0 + a1) * 0.5;
    const cosA = Math.cos(aMid);
    const sinA = Math.sin(aMid);

    // Keep the exact 24m-wide North & South drive-through field tunnels wide open!
    if (Math.abs(cosA) < 0.23) continue;

    // Inner Field Brick Retaining Wall + Padded UM-Navy Safety Wall
    const wallRx = 36.2;
    const wallRz = 44.2;
    const wallSegW = (2 * Math.PI * Math.max(wallRx, wallRz)) / SEGMENTS + 0.9;
    const innerWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.3, wallSegW), stadiumBrickMat);
    innerWall.position.set(cosA * wallRx, 1.15, sinA * wallRz);
    innerWall.rotation.y = -aMid;
    const safetyPad = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.65, wallSegW), navyFasciaMat);
    safetyPad.position.set(cosA * (wallRx - 0.72), 0.95, sinA * (wallRz - 0.72));
    safetyPad.rotation.y = -aMid;
    root.add(innerWall, safetyPad);

    // 7 Stepped Seating Tiers with Classic Maize & Blue Championship Stripe Bands (zero copyrighted Block M!)
    for (let tier = 0; tier < 7; tier++) {
      const rx = 37.8 + tier * 3.15;
      const rz = 45.8 + tier * 2.68;
      const th = 2.9 + tier * 2.55;
      const sx = cosA * rx;
      const sz = sinA * rz;
      const segW = (2 * Math.PI * Math.max(rx, rz)) / SEGMENTS + 1.05;

      const isMaize = tier === 3 || (tier === 5 && s % 2 === 0);

      const block = new THREE.Mesh(
        new THREE.BoxGeometry(3.35, th, segW),
        isMaize ? maizeBleacherMat : blueBleacherMat
      );
      block.position.set(sx, th * 0.5, sz);
      block.rotation.y = -aMid;
      block.castShadow = true;
      block.receiveShadow = true;
      root.add(block);
    }

    // Radial Concrete Stair Aisle Strip up the Bowl
    const aisle = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.45, 0.95), aisleConcreteMat);
    aisle.position.set(cosA * 47.2, 10.9, sinA * 53.8);
    aisle.rotation.y = -aMid;
    aisle.rotation.z = cosA >= 0 ? -0.68 : 0.68;
    root.add(aisle);

    // Native 3D Exterior Bowl Cladding (Red-Brick Wall + Sculpted 3D Blind Romanesque Brick Arches + Steel X-Trusses + Navy/Maize Rim!)
    const ox = cosA * 58.6;
    const oz = sinA * 63.6;
    const extSegW = (2 * Math.PI * 63.6) / SEGMENTS + 1.15;
    const extGroup = new THREE.Group();
    extGroup.position.set(ox, 0, oz);
    extGroup.rotation.y = -aMid;

    // Lower & Mid Solid Brick Wall + Recessed Blind-Arch Brick Panels + 3D Projecting Arch Rings
    const stonePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.4, extSegW), ARCH_MATS.limestone);
    stonePlinth.position.y = 0.7;
    const brickWall = new THREE.Mesh(new THREE.BoxGeometry(2.35, 13.0, extSegW - 0.6), stadiumBrickMat);
    brickWall.position.y = 7.9;
    brickWall.castShadow = true;
    brickWall.receiveShadow = true;

    // Twin 3D Blind Romanesque Brick Arches per Exterior Bay
    const archSpan = extSegW * 0.24;
    for (const az of [-extSegW * 0.23, extSegW * 0.23]) {
      const blindArchRing = new THREE.Mesh(
        new THREE.TorusGeometry(archSpan * 0.72, 0.22, 8, 14, Math.PI),
        stadiumBrickMat
      );
      blindArchRing.rotation.y = Math.PI / 2;
      blindArchRing.position.set(1.25, 10.6, az);
      const impost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, archSpan * 1.6), ARCH_MATS.limestoneLight);
      impost.position.set(1.22, 10.45, az);
      extGroup.add(blindArchRing, impost);
    }

    // 3D Projecting Brick Structural Pilasters & White Globe Wall Sconces
    for (const pz of [-(extSegW * 0.46), 0, extSegW * 0.46]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.15, 14.8, pz === 0 ? 0.95 : 1.45), stadiumBrickMat);
      pier.position.set(0.15, 7.4, pz);
      pier.castShadow = true;
      extGroup.add(pier);
    }
    const stoneBelt = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.55, extSegW + 0.3), ARCH_MATS.limestoneLight);
    stoneBelt.position.y = 14.55;
    extGroup.add(stonePlinth, brickWall, stoneBelt);

    if (s % 2 === 0) {
      const sconceArm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.12), ARCH_MATS.darkIron);
      sconceArm.position.set(1.68, 6.2, 0);
      const sconceGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), ARCH_MATS.warmWindowGlass);
      sconceGlobe.position.set(2.0, 6.45, 0);
      extGroup.add(sconceArm, sconceGlobe);
    }

    // Open-Air Upper Concourse Dark Shadow + 3D Steel Vertical Columns & Diagonal X-Truss Bracing (y = 14.6..19.2)
    const concourseBack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.6, extSegW - 0.4), ARCH_MATS.graniteDark);
    concourseBack.position.set(-0.6, 16.9, 0);
    extGroup.add(concourseBack);

    for (const tz of [-extSegW * 0.32, extSegW * 0.32]) {
      const steelCol = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.6, 0.45), steelTrussMat);
      steelCol.position.set(1.1, 16.9, tz);
      extGroup.add(steelCol);
    }
    for (const diagSign of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, extSegW * 0.78), steelTrussMat);
      brace.position.set(1.05, 16.9, 0);
      brace.rotation.x = diagSign * 0.48;
      extGroup.add(brace);
    }

    // Crisp Outward-Cantilevered Dark-Navy Corrugated Metal Rim Fascia + Maize-Gold Crown Stripe!
    const navyRim = new THREE.Mesh(new THREE.BoxGeometry(1.15, 3.1, extSegW + 0.5), navyFasciaMat);
    navyRim.position.set(1.45, 20.6, 0);
    navyRim.rotation.z = -0.14;
    navyRim.castShadow = true;
    const maizeCrown = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, extSegW + 0.6), maizeTrimMat);
    maizeCrown.position.set(1.68, 22.25, 0);
    extGroup.add(navyRim, maizeCrown);

    // Stadium Rim Perimeter Flagpoles on Endzone Curves
    if (Math.abs(cosA) < 0.72 && s % 3 === 0) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 5.4, 6), silverColumnMat);
      pole.position.set(1.4, 24.9, 0);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 1.75), s % 6 === 0 ? maizeTrimMat : navyFasciaMat);
      flag.position.set(1.4, 26.9, 0.92);
      extGroup.add(pole, flag);
      rimFlags.push(flag);
    }

    root.add(extGroup);
  }

  // 3. Native 3D Monumental 2010 West (Main St) & East (Crisler) Arched Red-Brick Colonnades & Cantilevered Glass Press-Box Towers!
  for (const side of [-1, 1]) {
    const px = side * 56.2;

    // (A) Ground-to-Rim Double-Height Arched Red-Brick Street Colonnade (y = 0..21.4, d = 54m)
    const colonnadeGlassCore = new THREE.Mesh(new THREE.BoxGeometry(5.6, 20.6, 52.0), ARCH_MATS.darkGlass);
    colonnadeGlassCore.position.set(px, 10.5, 0);
    root.add(colonnadeGlassCore);

    const numArches = 8;
    const spanZ = 52.0;
    for (let i = 0; i <= numArches; i++) {
      const az = -spanZ * 0.5 + (i / numArches) * spanZ;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(6.8, 21.4, 1.65), stadiumBrickMat);
      pier.position.set(px, 10.7, az);
      pier.castShadow = true;
      pier.receiveShadow = true;
      root.add(pier);

      if (i < numArches) {
        const midZ = az + (spanZ / numArches) * 0.5;
        const archW = spanZ / numArches - 1.65;
        const spandrel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.8, archW + 0.2), stadiumBrickMat);
        spandrel.position.set(px, 10.2, midZ);
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(archW * 0.48, 0.38, 8, 14, Math.PI),
          ARCH_MATS.limestoneLight
        );
        arch.rotation.y = Math.PI / 2;
        arch.position.set(px + side * 3.32, 18.6, midZ);
        root.add(spandrel, arch);
      }
    }
    const colonnadeCornice = new THREE.Mesh(new THREE.BoxGeometry(7.3, 0.85, 53.6), ARCH_MATS.limestoneLight);
    colonnadeCornice.position.set(px, 21.5, 0);
    root.add(colonnadeCornice);

    // (B) Twin Native 3D 5-Story Red-Brick Stair/Elevator Corner Towers (deeply recessed arched glass channels + mullions!)
    for (const endSign of [-1, 1]) {
      const tz = endSign * 30.8;
      const cx = px + side * 0.4;

      // Recessed reflective glass core inside the 5-story brick tower
      const towerGlassCore = new THREE.Mesh(new THREE.BoxGeometry(7.9, 28.2, 8.3), ARCH_MATS.blueCurtainGlass);
      towerGlassCore.position.set(cx, 15.6, tz);
      root.add(towerGlassCore);

      // 4 Thick Structural Red-Brick Corner Piers creating deep recessed vertical window channels on all 4 sides!
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const cPier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 33.0, 2.9), stadiumBrickMat);
          cPier.position.set(cx + sx * 3.0, 16.5, tz + sz * 3.15);
          cPier.castShadow = true;
          cPier.receiveShadow = true;
          root.add(cPier);
        }
      }
      // Upper brick attic crown above the arched window head + limestone cornice cap
      const towerAttic = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.2, 9.2), stadiumBrickMat);
      towerAttic.position.set(cx, 30.9, tz);
      const towerCap = new THREE.Mesh(new THREE.BoxGeometry(9.45, 0.85, 9.85), ARCH_MATS.limestoneLight);
      towerCap.position.set(cx, 33.2, tz);
      root.add(towerAttic, towerCap);

      // Floor Spandrels, Steel Vertical Mullions & Semicircular Brick-and-Limestone Window Arch Crowns on Outer & End Faces!
      for (const by of [8.2, 15.6, 23.0, 29.8]) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(9.05, 0.42, 9.45), ARCH_MATS.limestoneLight);
        belt.position.set(cx, by, tz);
        root.add(belt);
      }
      const streetMul = new THREE.Mesh(new THREE.BoxGeometry(0.18, 25.5, 0.18), ARCH_MATS.darkIron);
      streetMul.position.set(cx + side * 4.12, 15.6, tz);
      const streetArch = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.34, 8, 16, Math.PI), stadiumBrickMat);
      streetArch.rotation.y = Math.PI / 2;
      streetArch.position.set(cx + side * 4.35, 27.6, tz);

      const endMul = new THREE.Mesh(new THREE.BoxGeometry(0.18, 25.5, 0.18), ARCH_MATS.darkIron);
      endMul.position.set(cx, 15.6, tz + endSign * 4.32);
      const endArch = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.34, 8, 16, Math.PI), stadiumBrickMat);
      endArch.position.set(cx, 27.6, tz + endSign * 4.55);
      root.add(streetMul, streetArch, endMul, endArch);
    }

    // (C) Native 3D 3-Story Navy-Steel & Reflective-Glass Skybox / Press Box Superstructure (y = 21.8..32.4, d = 52m)
    const skyboxCore = new THREE.Mesh(new THREE.BoxGeometry(7.8, 10.4, 52.0), ARCH_MATS.blueCurtainGlass);
    skyboxCore.position.set(px - side * 0.4, 27.0, 0);
    skyboxCore.castShadow = true;
    root.add(skyboxCore);

    // Rhythmic Dark-Navy Steel Vertical Mullion Fins along the Skybox Glass Curtain Wall
    for (let mz = -24; mz <= 24; mz += 4.8) {
      const mFin = new THREE.Mesh(new THREE.BoxGeometry(8.2, 10.4, 0.38), navyFasciaMat);
      mFin.position.set(px - side * 0.4, 27.0, mz);
      root.add(mFin);
    }

    // Warm-lit VIP Luxury Suites gleaming behind the press-box glass
    for (let sz = -20; sz <= 20; sz += 10) {
      const vipGlow = new THREE.Mesh(new THREE.BoxGeometry(8.0, 2.2, 4.2), ARCH_MATS.warmWindowGlass);
      vipGlow.position.set(px - side * 0.4, 25.4 + ((Math.abs(sz) % 3) * 1.4), sz);
      root.add(vipGlow);
    }

    // Cantilevered Inward-Sloped Field-Facing Broadcast Booth Deck + Dark-Navy Fascia Beams!
    const fieldPressBox = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.6, 51.5), ARCH_MATS.darkGlass);
    fieldPressBox.position.set(px - side * 4.9, 27.5, 0);
    fieldPressBox.rotation.z = side * 0.16;
    root.add(fieldPressBox);

    for (const fy of [22.2, 25.6, 29.0, 32.1]) {
      const navyBeam = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.75, 52.6), navyFasciaMat);
      navyBeam.position.set(px - side * 1.2, fy, 0);
      root.add(navyBeam);
    }

    const skyboxRoof = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.6, 52.8), ARCH_MATS.precastWhite);
    skyboxRoof.position.set(px - side * 0.8, 32.5, 0);
    root.add(skyboxRoof);

    // Rooftop Broadcast HVAC & Satellite Dishes
    for (const hz of [-14, 0, 14]) {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 4.2), silverColumnMat);
      hvac.position.set(px - side * 0.6, 33.5, hz);
      root.add(hvac);
    }

    // Exterior Street-Facing "MICHIGAN STADIUM" & National Championship Years Frieze Signage!
    addDimensionalSign(
      root,
      makeSign,
      side < 0 ? 'MICHIGAN STADIUM • THE BIG HOUSE' : 'ANN ARBOR • 12x NATIONAL CHAMPIONS',
      {
        x: px + side * 3.75,
        y: 30.8,
        z: 0,
        rotY: side > 0 ? Math.PI / 2 : -Math.PI / 2,
        w: 36,
        h: 2.3,
        bg: '#00274c',
        fg: '#ffcb05',
      }
    );

    // Bowl-Facing Championship Years Honor Frieze along Press Box Rim!
    addDimensionalSign(
      root,
      makeSign,
      side < 0
        ? 'NATIONAL CHAMPIONS • 1901  1902  1903  1904  1918  1923'
        : 'NATIONAL CHAMPIONS • 1932  1933  1947  1948  1997  2023',
      {
        x: px - side * 6.6,
        y: 22.3,
        z: 0,
        rotY: side > 0 ? -Math.PI / 2 : Math.PI / 2,
        w: 42,
        h: 1.85,
        bg: '#00274c',
        fg: '#ffcb05',
      }
    );
  }

  // 4. North (Hoover Ave) & South (Stadium Blvd) Arched Tunnel Gatehouses, Wrought-Iron Gates & Massive Dual-Sided Video Scoreboards!
  const videoBoardMats = [];

  for (const endDir of [-1, 1]) {
    const ez = endDir * 56.0;
    const isNorth = endDir < 0;

    // Monumental Brick & Cut-Limestone Tunnel Gatehouse Arch spanning cleanly OVER the 24m drive-through tunnel (y = 11.2..21.4m)
    const gateBridge = new THREE.Mesh(new THREE.BoxGeometry(27.5, 9.8, 5.2), stadiumBrickMat);
    gateBridge.position.set(0, 16.3, ez);
    gateBridge.castShadow = true;
    const gateArchTrim = new THREE.Mesh(new THREE.BoxGeometry(28.2, 0.9, 5.7), ARCH_MATS.limestoneLight);
    gateArchTrim.position.set(0, 11.5, ez);
    const gateTopCap = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.95, 5.8), navyFasciaMat);
    gateTopCap.position.set(0, 21.4, ez);
    root.add(gateBridge, gateArchTrim, gateTopCap);

    // Flanking Brick Gate Piers, Wrought-Iron Entrance Gates & White Heritage Globe Lanterns (outside tunnel x = ±13.2..±26)
    for (const sideX of [-1, 1]) {
      const pierInner = new THREE.Mesh(new THREE.BoxGeometry(2.6, 12.0, 5.4), stadiumBrickMat);
      pierInner.position.set(sideX * 13.0, 6.0, ez);
      pierInner.castShadow = true;
      root.add(pierInner);

      // Ornamental Wrought-Iron Concourse Gate + Brick Gatepost Pier with Globe Lamp
      const gateX = sideX * 19.5;
      const gateZ = ez + endDir * 5.2;
      const ironGate = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.1, 0.22), ARCH_MATS.darkIron);
      ironGate.position.set(gateX, 1.65, gateZ);
      root.add(ironGate);

      for (const postOff of [-4.8, 4.8]) {
        const gPier = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.6, 1.35), stadiumBrickMat);
        gPier.position.set(gateX + postOff, 1.8, gateZ);
        const gCap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.25, 1.55), ARCH_MATS.limestoneLight);
        gCap.position.set(gateX + postOff, 3.72, gateZ);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), ARCH_MATS.warmWindowGlass);
        globe.position.set(gateX + postOff, 4.15, gateZ);
        root.add(gPier, gCap, globe);
      }

      const gateLabel = isNorth
        ? (sideX < 0 ? 'GATE 1 • MAIN CONCOURSE' : 'GATE 9 • STUDENT SECTION')
        : (sideX < 0 ? 'GATE 2 • STADIUM BLVD' : 'GATE 8 • VICTORS PLAZA');
      addDimensionalSign(root, makeSign, gateLabel, {
        x: gateX,
        y: 3.65,
        z: gateZ + endDir * 0.2,
        rotY: isNorth ? Math.PI : 0,
        w: 7.4,
        h: 1.05,
        bg: '#00274c',
        fg: '#ffcb05',
      });
    }

    // Famous Tunnel Portal Motto Banners (Exterior & Field-Facing)
    addDimensionalSign(
      root,
      makeSign,
      isNorth ? 'MICHIGAN STADIUM • EST. 1927' : 'THE TEAM • THE TEAM • THE TEAM',
      {
        x: 0,
        y: 13.4,
        z: ez + endDir * 2.75,
        rotY: isNorth ? Math.PI : 0,
        w: 23.5,
        h: 2.1,
        bg: '#00274c',
        fg: '#ffcb05',
      }
    );
    addDimensionalSign(
      root,
      makeSign,
      isNorth ? 'THOSE WHO STAY WILL BE CHAMPIONS' : 'HAIL! TO THE VICTORS VALIANT!',
      {
        x: 0,
        y: 13.4,
        z: ez - endDir * 2.75,
        rotY: isNorth ? 0 : Math.PI,
        w: 23.5,
        h: 2.1,
        bg: '#00274c',
        fg: '#ffcb05',
      }
    );

    // 8 Thick Pale-Silver Cylindrical Steel Columns supporting the Massive Endzone Scoreboard!
    for (let c = 0; c < 8; c++) {
      const cx = -14.7 + (c / 7) * 29.4;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 7.6, 12), silverColumnMat);
      col.position.set(cx, 22.2, ez);
      col.castShadow = true;
      root.add(col);
    }

    // Massive Dual-Sided HD Video Scoreboard Cabinet (y = 25.4..37.8, w = 34.5m, h = 12.4m)
    const boardCabinet = new THREE.Mesh(new THREE.BoxGeometry(34.6, 12.4, 2.3), navyFasciaMat);
    boardCabinet.position.set(0, 31.6, ez);
    boardCabinet.castShadow = true;
    const boardMaizeRimTop = new THREE.Mesh(new THREE.BoxGeometry(35.0, 0.45, 2.5), maizeTrimMat);
    boardMaizeRimTop.position.set(0, 37.9, ez);
    const boardMaizeRimBot = new THREE.Mesh(new THREE.BoxGeometry(35.0, 0.35, 2.5), maizeTrimMat);
    boardMaizeRimBot.position.set(0, 25.35, ez);
    root.add(boardCabinet, boardMaizeRimTop, boardMaizeRimBot);

    // Native 3D Corrugated Navy-Steel Exterior Scoreboard Back with Structural Vertical Ribs & Non-Copyrighted "THE BIG HOUSE" Crest!
    for (let rx = -15.5; rx <= 15.5; rx += 3.1) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 12.1, 0.28), steelTrussMat);
      rib.position.set(rx, 31.6, ez + endDir * 1.2);
      root.add(rib);
    }
    addDimensionalSign(
      root,
      makeSign,
      isNorth ? 'THE BIG HOUSE • EST. 1927' : 'ANN ARBOR • STADIUM DISTRICT',
      {
        x: 0,
        y: 31.6,
        z: ez + endDir * 1.32,
        rotY: isNorth ? Math.PI : 0,
        w: 28.5,
        h: 5.2,
        bg: '#00274c',
        fg: '#ffcb05',
      }
    );

    // Interior Bowl-Facing Widescreen HD LED Video Display (Emissive at Twilight / Night!)
    const videoTex = createBigHouseVideoBoardTexture(isNorth);
    const videoMat = new THREE.MeshStandardMaterial({
      map: videoTex,
      emissiveMap: videoTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.72,
      roughness: 0.25,
    });
    videoBoardMats.push(videoMat);
    const innerScreen = new THREE.Mesh(new THREE.PlaneGeometry(33.8, 11.8), videoMat);
    innerScreen.position.set(0, 31.6, ez - endDir * 1.2);
    if (!isNorth) innerScreen.rotation.y = Math.PI;
    root.add(innerScreen);
  }

  // 5. Sculpted NW Granite Victory Obelisk & Bronze Football Monument + NE White Limestone "Circle of Champions" Colonnade!
  // NW Corner Monument (world x = -185, z = 264 — zero copyrighted Block M!)
  const victoryMonument = new THREE.Group();
  victoryMonument.position.set(-49.5, 0, -60.5);
  victoryMonument.rotation.y = 0.55;
  const monBrickPad = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.16, 20), brickPaverMat);
  monBrickPad.position.y = 0.08;
  const monPlanter = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.85, 3.6), stadiumBrickMat);
  monPlanter.position.y = 0.48;
  const monPlanterCap = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 4.0), ARCH_MATS.limestoneLight);
  monPlanterCap.position.y = 0.96;
  const granitePedestal = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.85, 1.8), ARCH_MATS.graniteDark);
  granitePedestal.position.y = 1.95;
  const bronzeFootball = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), ARCH_MATS.bronze);
  bronzeFootball.scale.set(1.55, 0.85, 0.85);
  bronzeFootball.rotation.z = 0.22;
  bronzeFootball.position.set(0, 3.45, 0);
  const footballLace = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.18), ARCH_MATS.brassGold);
  footballLace.rotation.z = 0.22;
  footballLace.position.set(0, 4.22, 0);
  victoryMonument.add(monBrickPad, monPlanter, monPlanterCap, granitePedestal, bronzeFootball, footballLace);
  root.add(victoryMonument);

  // NE Corner White Limestone "Circle of Champions" Colonnade (world x = -87, z = 264 — matching stad_colonnade.jpg!)
  const champsRingGroup = new THREE.Group();
  champsRingGroup.position.set(48.0, 0, -60.5);
  const champsPaver = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.4, 0.16, 24), brickPaverMat);
  champsPaver.position.y = 0.08;
  champsRingGroup.add(champsPaver);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const cx = Math.cos(ang) * 4.4;
    const cz = Math.sin(ang) * 4.4;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.95), ARCH_MATS.limestoneLight);
    ped.position.set(cx, 0.38, cz);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 4.1, 12), ARCH_MATS.limestoneLight);
    col.position.set(cx, 2.68, cz);
    col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.35, 0.92), ARCH_MATS.limestoneLight);
    cap.position.set(cx, 4.9, cz);
    champsRingGroup.add(ped, col, cap);
  }
  const entabRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.42, 8, 28), ARCH_MATS.limestoneLight);
  entabRing.rotation.x = Math.PI / 2;
  entabRing.position.y = 5.32;
  champsRingGroup.add(entabRing);
  root.add(champsRingGroup);

  // 6. Four Towering 47m Stadium LED Floodlight Towers with Catwalk Platforms & Twilight/Night Bloom!
  const floodGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfff6d6,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = sx * 49.0;
      const lz = sz * 52.0;

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 1.12, 45.0, 12), silverColumnMat);
      mast.position.set(lx, 22.5, lz);
      mast.castShadow = true;
      root.add(mast);

      // Service Catwalk Platform & Railing below the Light Head
      const catwalk = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.35, 2.6), steelTrussMat);
      catwalk.position.set(lx, 41.2, lz);
      catwalk.lookAt(0, 41.2, 0);
      root.add(catwalk);

      // 3-Tier Cross-Braced Stadium LED Floodlight Array aimed at the 50-Yard Line
      const rack = new THREE.Group();
      rack.position.set(lx, 44.6, lz);
      rack.lookAt(0, 8, 0);

      const frameBack = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.6, 0.95), ARCH_MATS.graniteDark);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.35, 1.65), navyFasciaMat);
      visor.position.set(0, 2.9, 0.35);
      rack.add(frameBack, visor);

      for (const ry of [-1.65, 0, 1.65]) {
        const ledRow = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.15, 0.28), floodGlowMat);
        ledRow.position.set(0, ry, 0.52);
        rack.add(ledRow);
      }
      root.add(rack);
    }
  }

  if (animatedList) {
    animatedList.push({
      update(t, dt, nightFactor = 0.2) {
        const wave = Math.sin(t * 2.6) * 0.12;
        for (let i = 0; i < rimFlags.length; i++) {
          rimFlags[i].rotation.y = wave * (i % 2 === 0 ? 1 : -1);
        }
        floodGlowMat.emissiveIntensity = 0.55 + nightFactor * 1.85;
        const screenGlow = 0.48 + nightFactor * 0.85;
        for (const vm of videoBoardMats) {
          vm.emissiveIntensity = screenGlow;
        }
      },
    });
  }

  return root;
}
