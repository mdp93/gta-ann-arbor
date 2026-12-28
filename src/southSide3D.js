import * as THREE from 'three';
import {
  UM_GOLF_SAND_ZONES,
  UM_GOLF_WATER_ZONES,
} from './worldData.js';
import {
  getMasonryMaterial,
  ARCH_MATS,
  createPitchedRoofMesh,
  build3DArchitecturalWing,
} from './architecture3D.js';
import {
  applyPbrTextureSettings,
  createTiledPbrMaterial,
  getOverlayPbrDetailMaps,
  getSurfaceBaseCanvases,
  tileCanvasOnto,
} from './pbrTextures.js';

const GOLF_BRICK = getMasonryMaterial('#7d2f24', '#4d1a13', { style: 'brick', repeatX: 3, repeatY: 3 });
const MALL_TRAVERTINE = getMasonryMaterial('#dfd7c8', '#bfb5a2', { style: 'limestone', repeatX: 3, repeatY: 2 });
const MALL_BUFF_BRICK = getMasonryMaterial('#c6ad8f', '#9b8265', { style: 'brick', repeatX: 4, repeatY: 3 });
const COSTCO_TILTUP = getMasonryMaterial('#d6d1c7', '#b4aea2', { style: 'clapboard', repeatX: 4, repeatY: 3 });
const HANGAR_STEEL_CLAD = getMasonryMaterial('#cbd5e1', '#94a3b8', { style: 'clapboard', repeatX: 3, repeatY: 3 });

function addSignRig(parent, makeSign, text, {
  x = 0, y = 5.5, z = 0, rotY = 0, w = 16, h = 2.4,
  bg = '#00274c', fg = '#ffcb05', border = null, fontSize = 44, subText = '',
} = {}) {
  if (!makeSign) return;
  const rig = new THREE.Group();
  rig.position.set(x, y, z);
  rig.rotation.y = rotY;
  const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, h + 0.36, 0.34), ARCH_MATS.graniteDark);
  const tex = makeSign(text, {
    bg,
    fg,
    border: border !== null ? border : fg,
    fontSize,
    subText,
  });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  front.position.z = 0.19;
  rig.add(back, front);
  parent.add(rig);
}

// Procedural high-resolution parking lot & Briarwood drift ring-road asphalt texture
function createBriarwoodLotTexture() {
  const W = 1024;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Rich dark commercial PBR asphalt base + aggregate speckle
  const { albedo: asphaltBase } = getSurfaceBaseCanvases('asphalt');
  if (!tileCanvasOnto(ctx, asphaltBase, W, H, 4, 2)) {
    ctx.fillStyle = '#242831';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect((i * 131) % W, (i * 197) % H, 2, 2);
    }
  }

  // Outer & Inner spacious Ring Road loop markings (ideal for drifting & circuit chases!)
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(86, 56, W - 172, H - 112);
  ctx.strokeRect(91, 61, W - 182, H - 122);

  // Dashed white multi-lane drift divider inside the ring road
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.82)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([18, 16]);
  ctx.strokeRect(52, 32, W - 104, H - 64);
  ctx.strokeRect(126, 86, W - 252, H - 172);
  ctx.setLineDash([]);

  // Crisp white parking stall rows in North, South, West & East parking fields
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.lineWidth = 2;
  const drawStallRow = (x0, x1, yCenter, pitch = 16, rowH = 26) => {
    ctx.beginPath();
    ctx.moveTo(x0, yCenter);
    ctx.lineTo(x1, yCenter);
    for (let x = x0; x <= x1; x += pitch) {
      ctx.moveTo(x, yCenter - rowH / 2);
      ctx.lineTo(x, yCenter + rowH / 2);
    }
    ctx.stroke();
  };

  drawStallRow(170, W - 170, 118, 15, 24);
  drawStallRow(170, W - 170, H - 118, 15, 24);

  // West & East flanking parking bays
  const drawVertStallCol = (xCenter, y0, y1, pitch = 14, colW = 28) => {
    ctx.beginPath();
    ctx.moveTo(xCenter, y0);
    ctx.lineTo(xCenter, y1);
    for (let y = y0; y <= y1; y += pitch) {
      ctx.moveTo(xCenter - colW / 2, y);
      ctx.lineTo(xCenter + colW / 2, y);
    }
    ctx.stroke();
  };
  drawVertStallCol(168, 148, H - 148, 14, 28);
  drawVertStallCol(216, 148, H - 148, 14, 28);
  drawVertStallCol(W - 168, 148, H - 148, 14, 28);
  drawVertStallCol(W - 216, 148, H - 148, 14, 28);

  // Mall Main Atrium Crosswalks (North & South)
  ctx.fillStyle = '#f8fafc';
  for (let s = -28; s <= 28; s += 8) {
    ctx.fillRect(W / 2 + s - 2, 48, 4, 48);
    ctx.fillRect(W / 2 + s - 2, H - 96, 4, 48);
  }

  const tex = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return tex;
}

// Procedural Costco Parking Lot texture with extra-wide double-striped wholesale parking stalls
function createCostcoLotTexture() {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const { albedo: asphaltBase } = getSurfaceBaseCanvases('asphalt');
  if (!tileCanvasOnto(ctx, asphaltBase, W, H, 2, 2)) {
    ctx.fillStyle = '#262a33';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect((i * 89) % W, (i * 157) % H, 2, 2);
    }
  }

  // Costco double-line white stalls across the west customer lot
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.75)';
  ctx.lineWidth = 2;
  for (const rowY of [110, 195, 285, 375, 450]) {
    ctx.beginPath();
    ctx.moveTo(36, rowY);
    ctx.lineTo(250, rowY);
    for (let x = 36; x <= 250; x += 18) {
      ctx.moveTo(x - 1.5, rowY - 22);
      ctx.lineTo(x - 1.5, rowY + 22);
      ctx.moveTo(x + 1.5, rowY - 22);
      ctx.lineTo(x + 1.5, rowY + 22);
    }
    ctx.stroke();
  }

  // Yellow fire-lane striping in front of Costco entrance canopy
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(262, 72, 18, H - 144);

  const tex = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return tex;
}

// High-resolution FAA Runway 06/24 texture (piano-key thresholds, numbers, dashed centerline, aiming blocks)
function createRunwayTexture() {
  const W = 2048;
  const H = 256;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Deep grooved aviation PBR asphalt + center rubber touchdown wear streak
  const { albedo: asphaltBase } = getSurfaceBaseCanvases('asphalt');
  if (!tileCanvasOnto(ctx, asphaltBase, W, H, 8, 1)) {
    ctx.fillStyle = '#1f242d';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 3500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.1)';
      ctx.fillRect((i * 173) % W, (i * 97) % H, 3, 2);
    }
  }
  ctx.fillStyle = 'rgba(12, 15, 20, 0.42)';
  ctx.fillRect(140, H * 0.28, W - 280, H * 0.44);

  // Blast-pad yellow chevrons on far left (0..64) & far right (W-64..W)
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  for (const xBase of [18, 42]) {
    ctx.beginPath();
    ctx.moveTo(xBase + 18, 22);
    ctx.lineTo(xBase, H / 2);
    ctx.lineTo(xBase + 18, H - 22);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(W - xBase - 18, 22);
    ctx.lineTo(W - xBase, H / 2);
    ctx.lineTo(W - xBase - 18, H - 22);
    ctx.stroke();
  }

  // Solid white runway side edge lines + threshold bars
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(68, 12, W - 136, 7);
  ctx.fillRect(68, H - 19, W - 136, 7);
  ctx.fillRect(68, 12, 9, H - 24);
  ctx.fillRect(W - 77, 12, 9, H - 24);

  // FAA Piano-Key Runway Threshold Stripes (8 keys on each end)
  for (let k = 0; k < 8; k++) {
    const ky = 28 + k * 25 + (k >= 4 ? 12 : 0);
    ctx.fillRect(88, ky, 74, 15);
    ctx.fillRect(W - 162, ky, 74, 15);
  }

  // Runway Designation Numbers ("06" at West threshold facing East, "24" at East threshold facing West!)
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 66px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.save();
  ctx.translate(215, H / 2);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('06', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(W - 215, H / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('24', 0, 0);
  ctx.restore();

  // Touchdown zone bars & 1000-ft aiming point blocks
  for (const dx of [290, 460]) {
    ctx.fillRect(dx, 44, 52, 16);
    ctx.fillRect(dx, H - 60, 52, 16);
    ctx.fillRect(W - dx - 52, 44, 52, 16);
    ctx.fillRect(W - dx - 52, H - 60, 52, 16);
  }
  ctx.fillRect(365, 36, 76, 36);
  ctx.fillRect(365, H - 72, 76, 36);
  ctx.fillRect(W - 441, 36, 76, 36);
  ctx.fillRect(W - 441, H - 72, 76, 36);

  // Dashed White Centerline down the full length of Runway 06/24
  for (let x = 275; x < W - 295; x += 68) {
    ctx.fillRect(x, H / 2 - 4, 42, 8);
  }

  const tex = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  return tex;
}

// ============================================================================
// 1. UM GOLF COURSE (South & Southwest across from The Big House!)
// ============================================================================
export function buildUmGolfCourseGrounds3D(worldGroup, makeSign, animated = []) {
  const golf = new THREE.Group();

  // Nature-compatible PBR greens so WeatherController snow/autumn seasons transform the course cleanly!
  const roughTurfMat = createTiledPbrMaterial('grass', {
    width: 192,
    depth: 174,
    tileMeters: 16,
    tintHex: 0x2b6830,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.55,
  });
  const westRoughTurfMat = createTiledPbrMaterial('grass', {
    width: 52,
    depth: 174,
    tileMeters: 16,
    tintHex: 0x2b6830,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.55,
  });
  const fairwayTurfMat = createTiledPbrMaterial('grass', {
    width: 38,
    depth: 148,
    tileMeters: 12,
    tintHex: 0x3b733c,
    variant: 'mowed',
    roughness: 0.95,
    metalness: 0.0,
    normalScale: 0.48,
  });
  const puttingGreenMat = createTiledPbrMaterial('grass', {
    width: 18,
    depth: 18,
    tileMeters: 8,
    tintHex: 0x386c34,
    variant: 'mowed',
    roughness: 0.93,
    metalness: 0.0,
    normalScale: 0.42,
  });
  const sandBunkerMat = new THREE.MeshStandardMaterial({ color: 0xe7cfa1, roughness: 0.94 });
  const pondWaterMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    roughness: 0.08,
    metalness: 0.7,
  });
  const cartPathMat = createTiledPbrMaterial('concrete', {
    width: 4,
    depth: 48,
    tileMeters: 6,
    tintHex: 0xe6e0d2,
    roughness: 0.88,
    metalness: 0.03,
    normalScale: 0.55,
  });
  const lotAsphaltMat = createTiledPbrMaterial('asphalt', {
    width: 48,
    depth: 32,
    tileMeters: 10,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });

  // Main Championship Course Rough Base (-206..-14, 425..599) & West Nine Rough (-286..-234, 425..599)
  const eastCourseBase = new THREE.Mesh(new THREE.PlaneGeometry(192, 174), roughTurfMat);
  eastCourseBase.rotation.x = -Math.PI / 2;
  eastCourseBase.position.set(-110, 0.04, 512);
  eastCourseBase.receiveShadow = true;
  golf.add(eastCourseBase);

  const westCourseBase = new THREE.Mesh(new THREE.PlaneGeometry(52, 174), westRoughTurfMat);
  westCourseBase.rotation.x = -Math.PI / 2;
  westCourseBase.position.set(-260, 0.04, 512);
  westCourseBase.receiveShadow = true;
  golf.add(westCourseBase);

  // Rolling contoured fairways & gentle low drivable terrain swells (open for high-speed off-road chases!)
  const fairways = [
    { x: -168, z: 508, w: 36, len: 148, rot: 0.14 },
    { x: -108, z: 514, w: 40, len: 152, rot: -0.16 },
    { x: -48,  z: 506, w: 34, len: 144, rot: 0.11 },
    { x: -260, z: 562, w: 32, len: 62,  rot: -0.08 },
  ];
  for (const fw of fairways) {
    const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(fw.w, fw.len), fairwayTurfMat);
    ribbon.rotation.order = 'YXZ';
    ribbon.rotation.y = fw.rot;
    ribbon.rotation.x = -Math.PI / 2;
    ribbon.position.set(fw.x, 0.08, fw.z);
    ribbon.receiveShadow = true;
    golf.add(ribbon);
  }

  // Gentle rolling glacial fairway mounds (smooth low 0.65m–0.9m domes for authentic rolling topography)
  const swells = [
    { x: -182, z: 452, rx: 22, rz: 18, h: 0.75 },
    { x: -132, z: 462, rx: 20, rz: 16, h: 0.7 },
    { x: -78,  z: 512, rx: 24, rz: 19, h: 0.82 },
    { x: -145, z: 572, rx: 25, rz: 16, h: 0.72 },
    { x: -34,  z: 574, rx: 18, rz: 16, h: 0.68 },
  ];
  for (const sw of swells) {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      fairwayTurfMat
    );
    dome.scale.set(sw.rx, sw.h, sw.rz);
    dome.position.set(sw.x, -0.05, sw.z);
    dome.receiveShadow = true;
    golf.add(dome);
  }

  // 4 Elevated Putting Greens + Fiberglass Pins & Maize-and-Blue UM Golf Flags!
  const flagClothMat = new THREE.MeshStandardMaterial({
    color: 0xffcb05,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  const flagMeshes = [];
  const greens = [
    { x: -164, z: 446, r: 12.5 },
    { x: -102, z: 580, r: 13.5 },
    { x: -46,  z: 448, r: 12.0 },
    { x: -258, z: 580, r: 10.5 },
  ];
  for (const gr of greens) {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(gr.r, gr.r + 1.2, 0.14, 24), puttingGreenMat);
    pad.position.set(gr.x, 0.11, gr.z);
    pad.receiveShadow = true;
    golf.add(pad);

    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.18, 10), ARCH_MATS.darkIron);
    cup.position.set(gr.x + 1.5, 0.12, gr.z - 1.0);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 6), pinMat);
    pin.position.set(gr.x + 1.5, 1.48, gr.z - 1.0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.58), flagClothMat);
    flag.position.set(gr.x + 1.98, 2.52, gr.z - 1.0);
    golf.add(cup, pin, flag);
    flagMeshes.push(flag);
  }

  // 6 Sculpted Golden Sand Bunkers matching worldData.js UM_GOLF_SAND_ZONES
  for (const bk of UM_GOLF_SAND_ZONES) {
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.06, 0.11, 22), sandBunkerMat);
    sand.scale.set(bk.rx, 1, bk.rz);
    sand.position.set(bk.x, 0.095, bk.z);
    sand.receiveShadow = true;
    golf.add(sand);
  }

  // 2 Shimmering Water-Hazard Ponds with Cut-Stone Banks & Fountain Jets
  const pondJets = [];
  for (const pz of UM_GOLF_WATER_ZONES) {
    const stoneRim = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.1, 0.14, 24), ARCH_MATS.limestone);
    stoneRim.scale.set(pz.rx, 1, pz.rz);
    stoneRim.position.set(pz.x, 0.09, pz.z);

    const water = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 24), pondWaterMat);
    water.scale.set(pz.rx, 1, pz.rz);
    water.position.set(pz.x, 0.125, pz.z);

    const jet = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 2.4, 8),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.72 })
    );
    jet.position.set(pz.x, 1.3, pz.z);
    golf.add(stoneRim, water, jet);
    pondJets.push(jet);
  }

  // Winding Crushed-Stone Golf Cart Path snaking smoothly across the fairways
  const cartPts = [
    [-204, 488], [-178, 488], [-146, 476], [-108, 492], [-72, 484], [-36, 498], [-16, 498],
  ];
  for (let i = 0; i < cartPts.length - 1; i++) {
    const [x1, z1] = cartPts[i];
    const [x2, z2] = cartPts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, len + 1.0), cartPathMat);
    seg.rotation.order = 'YXZ';
    seg.rotation.y = Math.atan2(dx, dz);
    seg.rotation.x = -Math.PI / 2;
    seg.position.set((x1 + x2) / 2, 0.122, (z1 + z2) / 2);
    golf.add(seg);
  }

  // Paved Clubhouse Parking Lot (-260, 502) + Driveway Apron to S Main St (-220)
  const clubLot = new THREE.Mesh(new THREE.BoxGeometry(44, 0.12, 36), lotAsphaltMat);
  clubLot.position.set(-260, 0.06, 502);
  clubLot.receiveShadow = true;
  const clubDrive = new THREE.Mesh(new THREE.BoxGeometry(22, 0.12, 11), lotAsphaltMat);
  clubDrive.position.set(-234, 0.06, 502);
  golf.add(clubLot, clubDrive);

  // White parking stripes in Clubhouse parking lot
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let sx = -278; sx <= -242; sx += 4.5) {
    const stN = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 5.2), stripeMat);
    stN.rotation.x = -Math.PI / 2;
    stN.position.set(sx, 0.13, 488);
    const stS = stN.clone();
    stS.position.set(sx, 0.13, 516);
    golf.add(stN, stS);
  }

  // Row of 4 Parked White-Canopy UM Golf Carts outside the Clubhouse Veranda
  const cartBodyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.35, metalness: 0.4 });
  const cartRoofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  for (let c = 0; c < 4; c++) {
    const cg = new THREE.Group();
    cg.position.set(-273 + c * 4.2, 0.12, 476.5);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.72, 2.35), cartBodyMat);
    hull.position.y = 0.52;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.25, 0.75), ARCH_MATS.limestoneLight);
    seat.position.set(0, 0.94, -0.15);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 2.15), cartRoofMat);
    top.position.set(0, 1.82, -0.05);
    cg.add(hull, seat, top);
    for (const px of [-0.6, 0.6]) {
      for (const pz of [-0.85, 0.75]) {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.98, 6), ARCH_MATS.steelMullion);
        strut.position.set(px, 1.32, pz);
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10), ARCH_MATS.darkIron);
        wh.rotation.z = Math.PI / 2;
        wh.position.set(px, 0.24, pz);
        cg.add(strut, wh);
      }
    }
    golf.add(cg);
  }

  // Scattered Tall Michigan White Pines & Fairway Oaks (widely spaced so shortcut driving lines stay open!)
  const pineTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.94 });
  const pineNeedleMat = new THREE.MeshStandardMaterial({ color: 0x225429, roughness: 0.86 });
  const golfTrees = [
    [-196, 440], [-196, 542], [-196, 588],
    [-136, 438], [-132, 590],
    [-76, 438],  [-74, 590],
    [-22, 444],  [-22, 522],  [-22, 586],
    [-280, 442], [-280, 544], [-242, 590],
  ];
  for (const [tx, tz] of golfTrees) {
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.6, 7), pineTrunkMat);
    tr.position.y = 1.8;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.7, 4.5, 8), pineNeedleMat);
    c1.position.y = 4.6;
    c1.castShadow = false;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.8, 8), pineNeedleMat);
    c2.position.y = 6.9;
    c2.castShadow = false;
    t.add(tr, c1, c2);
    golf.add(t);
  }

  // UM Golf Course Stone Entrance Monument Sign facing Stadium Blvd & S Main St (-200, 432)
  const mon = new THREE.Group();
  mon.position.set(-196, 0, 430);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.1, 1.5), ARCH_MATS.limestone);
  plinth.position.y = 0.55;
  mon.add(plinth);
  addSignRig(mon, makeSign, 'M  UNIVERSITY OF MICHIGAN GOLF COURSE', {
    x: 0, y: 2.15, z: 0, rotY: Math.PI, w: 8.2, h: 1.85,
    bg: '#00274c', fg: '#ffcb05', fontSize: 34,
    subText: 'DESIGNED BY ALISTER MACKENZIE • EST. 1931',
  });
  golf.add(mon);

  animated.push({
    update(t) {
      for (let i = 0; i < flagMeshes.length; i++) {
        flagMeshes[i].rotation.y = Math.sin(t * 3.4 + i) * 0.22;
      }
      for (let i = 0; i < pondJets.length; i++) {
        pondJets[i].scale.y = 0.88 + Math.sin(t * 5.2 + i * 1.7) * 0.14;
      }
    },
  });

  worldGroup.add(golf);
}

export function buildUmGolfClubhouse3D(makeSign) {
  const g = new THREE.Group();

  // Classic Collegiate Brick Gabled Main Lodge + White Pillars Fairway Veranda
  const lodge = build3DArchitecturalWing({
    w: 26, d: 16, h: 9.8,
    wallMat: GOLF_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 6, baysZ: 3, stories: 2,
    groundHeight: 4.0,
    hasStorefront: true,
    awningColor: 0x00274c,
    awningFaces: ['south', 'east'],
    roofType: 'gable_ew',
    roofMat: ARCH_MATS.slateRoof,
    roofHeight: 3.8,
    hasDormers: true,
  });
  g.add(lodge);

  // Covered Fairway-View Colonnade Porch along South Face (+Z)
  const porchDeck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.36, 3.6), ARCH_MATS.limestoneLight);
  porchDeck.position.set(0, 0.18, 9.6);
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.32, 3.9), ARCH_MATS.slateRoof);
  porchRoof.position.set(0, 3.95, 9.7);
  g.add(porchDeck, porchRoof);

  for (let px = -10.5; px <= 10.5; px += 4.2) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.6, 10), ARCH_MATS.precastWhite);
    col.position.set(px, 1.98, 11.2);
    g.add(col);
  }

  // Brick Chimney Stack
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.8, 14.6, 1.8), GOLF_BRICK);
  chimney.position.set(-9.5, 7.3, -2.5);
  chimney.castShadow = true;
  g.add(chimney);

  addSignRig(g, makeSign, 'UM GOLF COURSE CLUBHOUSE & PRO SHOP', {
    x: 0, y: 5.2, z: 8.45, rotY: 0, w: 17.5, h: 1.9,
    bg: '#00274c', fg: '#ffcb05',
    subText: 'WOLVERINE LINKS • LOUNGE & CART RENTALS',
  });

  return g;
}

// ============================================================================
// 2. EISENHOWER PKWY & BRIARWOOD MALL (Ring Road, Parking, Islands & Anchors!)
// ============================================================================
export function buildBriarwoodParkingAndRingRoad3D(worldGroup, makeSign, props = []) {
  const group = new THREE.Group();

  // Expansive 270m x 160m Paved Ring Road & Drift Parking Lot Expanse (y = 0.06, PBR weather-reactive!)
  const lotTex = createBriarwoodLotTexture();
  const { normalMap: lotNorm, roughnessMap: lotRough } = getOverlayPbrDetailMaps('asphalt', {
    width: 1024,
    height: 512,
    tilesX: 4,
    tilesY: 2,
  });
  const lotMat = new THREE.MeshStandardMaterial({
    map: lotTex,
    normalMap: lotNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: lotRough,
    roughness: 0.82,
    metalness: 0.08,
  });
  lotMat.userData = { pbrSurface: 'asphalt' };
  const lotPad = new THREE.Mesh(new THREE.PlaneGeometry(270, 160), lotMat);
  lotPad.rotation.x = -Math.PI / 2;
  lotPad.position.set(-150, 0.06, 710);
  lotPad.receiveShadow = true;
  group.add(lotPad);

  // 4 Wide Paved Boulevard Entry Aprons connecting Ring Road seamlessly to Eisenhower, State, Briarwood Cir S & W
  const apronMat = createTiledPbrMaterial('asphalt', {
    width: 24,
    depth: 18,
    tileMeters: 10,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const entrances = [
    { x: -150, z: 622, w: 24, d: 18 }, // North to W Eisenhower Pkwy
    { x: -150, z: 798, w: 24, d: 18 }, // South to Briarwood Cir S
    { x: -8,   z: 710, w: 18, d: 24 }, // East to S State St
    { x: -292, z: 710, w: 18, d: 24 }, // West to Briarwood Cir W
  ];
  for (const en of entrances) {
    const ap = new THREE.Mesh(new THREE.PlaneGeometry(en.w, en.d), apronMat);
    ap.rotation.x = -Math.PI / 2;
    ap.position.set(en.x, 0.115, en.z);
    group.add(ap);
  }

  // Landscaped Curbed Parking Islands (low mountable curbs so high-speed drifts never snag!)
  const islandGrassMat = createTiledPbrMaterial('grass', {
    width: 10.5,
    depth: 3.5,
    tileMeters: 8,
    tintHex: 0x3b733c,
    variant: 'mowed',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.48,
  });
  const islandTreeMat = new THREE.MeshStandardMaterial({ color: 0x2b6830, roughness: 0.84 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3623, roughness: 0.94 });
  const islandCoords = [
    [-256, 650], [-95, 650], [-42, 650],
    [-256, 770], [-95, 770], [-42, 770],
    [-264, 710], [-36, 710],
  ];
  for (const [ix, iz] of islandCoords) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.18, 4.4), ARCH_MATS.limestoneLight);
    curb.position.set(ix, 0.09, iz);
    const turf = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 3.5), islandGrassMat);
    turf.position.set(ix, 0.11, iz);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.0, 7), trunkMat);
    tr.position.set(ix, 1.6, iz);
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.85, 1), islandTreeMat);
    crown.position.set(ix, 3.8, iz);
    crown.castShadow = false;
    group.add(curb, turf, tr, crown);
  }

  // Twin-Head High-Mast Mall Parking Lot Light Poles (registered in destructible props for GTA mayhem!)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.32 });
  const ledHeadMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const lightSpots = [
    [-242, 650], [-186, 650], [-114, 650], [-58, 650],
    [-242, 770], [-186, 770], [-114, 770], [-58, 770],
    [-258, 682], [-258, 738], [-42, 682],  [-42, 738],
  ];
  for (const [lx, lz] of lightSpots) {
    const lg = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.75, 8), ARCH_MATS.precastWhite);
    base.position.y = 0.38;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 8.8, 8), poleMat);
    shaft.position.y = 4.8;
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.16), poleMat);
    crossArm.position.y = 9.2;
    lg.add(base, shaft, crossArm);
    for (const sx of [-1.1, 1.1]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.42), ledHeadMat);
      lamp.position.set(sx, 9.1, 0);
      lg.add(lamp);
    }
    lg.position.set(lx, 0.06, lz);
    group.add(lg);
    props.push({
      mesh: lg,
      x: lx,
      z: lz,
      baseY: 0.06,
      vx: 0, vy: 0, vz: 0,
      knocked: false,
      timer: 0,
      origX: lx, origZ: lz,
    });
  }

  // Tall Illuminated BRIARWOOD MALL Pylon Monument Signs at Eisenhower & State Corners!
  for (const [px, pz, rot] of [[-24, 638, 0], [-216, 638, 0]]) {
    const pylon = new THREE.Group();
    pylon.position.set(px, 0, pz);
    pylon.rotation.y = rot;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.2, 1.6), MALL_TRAVERTINE);
    ped.position.y = 1.1;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 10.5, 1.1), ARCH_MATS.graniteDark);
    tower.position.y = 7.4;
    tower.castShadow = true;
    pylon.add(ped, tower);

    const pTex = makeSign('BRIARWOOD', {
      bg: '#0f172a', fg: '#f8fafc', border: '#38bdf8', width: 512, height: 256, fontSize: 58,
      subText: "MACY'S • VON MAUR • APPLE • DINING",
    });
    const faceMat = new THREE.MeshBasicMaterial({ map: pTex });
    for (const side of [-1, 1]) {
      const board = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 4.4), faceMat);
      board.position.set(0, 8.8, side * 0.58);
      if (side < 0) board.rotation.y = Math.PI;
      pylon.add(board);
    }
    group.add(pylon);
  }

  worldGroup.add(group);
}

export function buildBriarwoodMall3D(makeSign) {
  const g = new THREE.Group();

  // Central Retail Concourse Galleria (w = 82, d = 42, h = 11.4)
  const concourse = build3DArchitecturalWing({
    w: 82, d: 42, h: 11.4,
    wallMat: MALL_BUFF_BRICK,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.darkGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 12, baysZ: 6, stories: 2,
    groundHeight: 5.2,
    hasStorefront: true,
    awningColor: 0x0f172a,
    awningFaces: ['north', 'south'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(concourse);

  // Vaulted Blue-Glass Skylight Spine running East-West atop the Central Mall Concourse!
  const skylightBase = new THREE.Mesh(new THREE.BoxGeometry(66, 1.1, 11.5), ARCH_MATS.precastWhite);
  skylightBase.position.y = 11.95;
  const skylightRidge = createPitchedRoofMesh(64, 10.6, 2.8, ARCH_MATS.skylightGlass, true);
  skylightRidge.position.y = 12.45;
  g.add(skylightBase, skylightRidge);

  // West Anchor Department Store Wing ("VON MAUR", w = 34, d = 52, h = 14.6)
  const westAnchor = build3DArchitecturalWing({
    w: 34, d: 52, h: 14.6,
    wallMat: GOLF_BRICK,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.warmWindowGlass,
    baysX: 5, baysZ: 7, stories: 2,
    groundHeight: 5.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  westAnchor.position.x = -57;
  g.add(westAnchor);

  // East Anchor Department Store Wing ("MACY'S", w = 34, d = 52, h = 14.6)
  const eastAnchor = build3DArchitecturalWing({
    w: 34, d: 52, h: 14.6,
    wallMat: MALL_TRAVERTINE,
    trimMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 5, baysZ: 7, stories: 2,
    groundHeight: 5.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  eastAnchor.position.x = 57;
  g.add(eastAnchor);

  // Grand North (Eisenhower) & South Glass Atrium Entrance Pavilions + Drop-Off Canopies
  for (const dirZ of [-1, 1]) {
    const atrium = new THREE.Mesh(new THREE.BoxGeometry(22, 13.4, 7.2), ARCH_MATS.blueCurtainGlass);
    atrium.position.set(0, 6.7, dirZ * 23.0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.9, 8.2), ARCH_MATS.precastWhite);
    frame.position.set(0, 13.5, dirZ * 23.0);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(25.0, 0.48, 5.5), ARCH_MATS.graniteDark);
    canopy.position.set(0, 5.1, dirZ * 27.2);
    g.add(atrium, frame, canopy);

    addSignRig(g, makeSign, 'BRIARWOOD MALL', {
      x: 0,
      y: 11.2,
      z: dirZ * 26.85,
      rotY: dirZ < 0 ? Math.PI : 0,
      w: 20.5,
      h: 2.6,
      bg: '#0f172a',
      fg: '#38bdf8',
      border: '#f8fafc',
      fontSize: 50,
      subText: 'ANN ARBOR PREMIER SHOPPING & DINING',
    });
  }

  // Anchor Store Exterior Facade Signage (North, South, East & West)
  addSignRig(g, makeSign, 'VON MAUR', {
    x: -57, y: 11.8, z: -26.4, rotY: Math.PI, w: 18, h: 2.4,
    bg: '#450a0a', fg: '#fef08a',
  });
  addSignRig(g, makeSign, 'VON MAUR', {
    x: -74.4, y: 11.8, z: 0, rotY: -Math.PI / 2, w: 18, h: 2.4,
    bg: '#450a0a', fg: '#fef08a',
  });
  addSignRig(g, makeSign, "★ MACY'S", {
    x: 57, y: 11.8, z: -26.4, rotY: Math.PI, w: 18, h: 2.4,
    bg: '#991b1b', fg: '#ffffff',
  });
  addSignRig(g, makeSign, "★ MACY'S", {
    x: 74.4, y: 11.8, z: 0, rotY: Math.PI / 2, w: 18, h: 2.4,
    bg: '#991b1b', fg: '#ffffff',
  });

  return g;
}

export function buildEastEisenhowerHotel3D(makeSign) {
  const g = new THREE.Group();
  const tower = build3DArchitecturalWing({
    w: 44, d: 22, h: 20.5,
    wallMat: MALL_TRAVERTINE,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 9, baysZ: 4, stories: 5,
    groundHeight: 4.6,
    hasStorefront: true,
    awningColor: 0x00274c,
    awningFaces: ['north'],
    roofType: 'flat_cornice',
    rooftopUnits: true,
  });
  g.add(tower);

  const porte = new THREE.Mesh(new THREE.BoxGeometry(13, 0.45, 6.2), ARCH_MATS.precastWhite);
  porte.position.set(0, 4.4, -13.2);
  g.add(porte);

  addSignRig(g, makeSign, 'THE KENSINGTON HOTEL • EISENHOWER', {
    x: 0, y: 17.8, z: -11.4, rotY: Math.PI, w: 24, h: 2.2,
    bg: '#00274c', fg: '#ffcb05',
  });
  return g;
}

// ============================================================================
// 3. RESERVED FUTURE HIGHWAY CORRIDOR (I-94 / Ring Highway, Z = 822..928)
//    Clear east-west right-of-way buffer — ZERO permanent buildings or tall landmarks!
// ============================================================================
export function buildHighwayCorridorRightOfWay3D(worldGroup, makeSign, colliders = []) {
  const row = new THREE.Group();

  const rowTurfMat = new THREE.MeshStandardMaterial({ color: 0x386c34, roughness: 0.94 });
  const gravelBedMat = new THREE.MeshStandardMaterial({ color: 0x8d8980, roughness: 0.95 });
  const bridgeConcreteMat = new THREE.MeshStandardMaterial({ color: 0xbac0ca, roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.36 });

  // Graded East-West Right-of-Way Turf Buffer Strips between the 3 N-S Overpass Crossings (-300, 0, 240)
  const corridorSpans = [
    [-362, -315],
    [-285, -15],
    [15,   225],
    [255,  432],
  ];

  for (const [x0, x1] of corridorSpans) {
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;

    const turf = new THREE.Mesh(new THREE.PlaneGeometry(w, 96), rowTurfMat);
    turf.rotation.x = -Math.PI / 2;
    turf.position.set(cx, 0.042, 875);
    turf.receiveShadow = true;
    row.add(turf);

    // Dual graded crushed-limestone future WB (z=857) & EB (z=893) highway roadbed survey strips
    for (const bedZ of [857, 893]) {
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, 18), gravelBedMat);
      bed.rotation.x = -Math.PI / 2;
      bed.position.set(cx, 0.072, bedZ);
      row.add(bed);
    }
  }

  // Low-profile Concrete Overpass Bridge Parapets & Sloped Abutments along the 3 N-S Arterial Crossings
  const overpassXs = [
    { x: -300, label: 'Lohr Rd Overpass' },
    { x: 0,    label: 'S State St Overpass' },
    { x: 240,  label: 'Stone School Overpass' },
  ];

  for (const ov of overpassXs) {
    for (const side of [-1, 1]) {
      const px = ov.x + side * 13.85;
      // Low 1.15m concrete highway bridge parapet flanking the outer sidewalk edge across the corridor
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.15, 62), bridgeConcreteMat);
      parapet.position.set(px, 0.58, 875);
      parapet.castShadow = false;
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 62), postMat);
      topRail.position.set(px, 1.32, 875);
      row.add(parapet, topRail);

      // Wing-wall abutment piers at North (z=844) & South (z=906) ends of each overpass
      for (const endZ of [844, 906]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.55, 1.45), ARCH_MATS.limestoneLight);
        pillar.position.set(px, 0.78, endZ);
        row.add(pillar);
      }

      colliders.push({
        minX: px - 0.55,
        maxX: px + 0.55,
        minZ: 844,
        maxZ: 906,
        height: 2.2,
        label: `${ov.label} Parapet`,
      });
    }

    // Low MDOT Green Right-of-Way Plaque beside each overpass approach
    const sign = new THREE.Group();
    sign.position.set(ov.x + 17.5, 0, 836);
    for (const sx of [-1.2, 1.2]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 6), postMat);
      p.position.set(sx, 1.2, 0);
      sign.add(p);
    }
    addSignRig(sign, makeSign, 'FUTURE I-94 RING CORRIDOR', {
      x: 0, y: 2.1, z: 0, rotY: Math.PI, w: 4.8, h: 1.15,
      bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', fontSize: 32,
      subText: 'RESERVED MDOT HIGHWAY RIGHT-OF-WAY',
    });
    row.add(sign);
  }

  worldGroup.add(row);
}

// ============================================================================
// 4. ANN ARBOR MUNICIPAL AIRPORT (ARB) — 670m Runway 06/24, Taxiways, Tower & Hangars!
// ============================================================================
export function buildArbAirfieldRunwayAndTarmac3D(worldGroup, makeSign) {
  const air = new THREE.Group();

  const airfieldTurfMat = createTiledPbrMaterial('grass', {
    width: 710,
    depth: 86,
    tileMeters: 18,
    tintHex: 0x335d36,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.52,
  });
  const apronTarmacMat = createTiledPbrMaterial('asphalt', {
    width: 357,
    depth: 36,
    tileMeters: 12,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const taxiwayAlphaMat = createTiledPbrMaterial('asphalt', {
    width: 650,
    depth: 14,
    tileMeters: 12,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const connTarmacMat = createTiledPbrMaterial('asphalt', {
    width: 24,
    depth: 40,
    tileMeters: 12,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const taxiYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const edgeBlueMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const edgeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  // Open mowed airfield grass field south of Airport Dr / Costco (-355..+355, z = 1090..1174)
  const fieldGrass = new THREE.Mesh(new THREE.PlaneGeometry(710, 86), airfieldTurfMat);
  fieldGrass.rotation.x = -Math.PI / 2;
  fieldGrass.position.set(0, 0.04, 1131);
  fieldGrass.receiveShadow = true;
  air.add(fieldGrass);

  // Airside Paved Tarmac / Aircraft Apron in front of Hangars & Terminal (-255..+102, z = 1063..1098)
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(357, 36), apronTarmacMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(-76.5, 0.085, 1080);
  apron.receiveShadow = true;
  air.add(apron);

  // 3 Wide Open Vehicle Tarmac Entry Drives connecting Airport Dr (z=1025) straight onto the Apron & Runway!
  for (const [gx, gw] of [[-268, 30], [-92, 42], [28, 26], [96, 20]]) {
    const gateDrive = new THREE.Mesh(new THREE.PlaneGeometry(gw, 38), connTarmacMat);
    gateDrive.rotation.x = -Math.PI / 2;
    gateDrive.position.set(gx, 0.095, 1048);
    air.add(gateDrive);
  }

  // Parallel Taxiway Alpha (z = 1102, x = -325..+325, 14m wide) + Solid Yellow Taxi Centerline
  const taxiwayAlpha = new THREE.Mesh(new THREE.PlaneGeometry(650, 14), taxiwayAlphaMat);
  taxiwayAlpha.rotation.x = -Math.PI / 2;
  taxiwayAlpha.position.set(0, 0.09, 1102);
  taxiwayAlpha.receiveShadow = true;
  air.add(taxiwayAlpha);

  const taxiLine = new THREE.Mesh(new THREE.PlaneGeometry(644, 0.35), taxiYellowMat);
  taxiLine.rotation.x = -Math.PI / 2;
  taxiLine.position.set(0, 0.105, 1102);
  air.add(taxiLine);

  // 5 Perpendicular Connector Taxiways linking Tarmac/Taxiway Alpha directly onto Runway 06/24 (z = 1140)
  for (const cx of [-315, -165, -18, 128, 315]) {
    const conn = new THREE.Mesh(new THREE.PlaneGeometry(16, 40), connTarmacMat);
    conn.rotation.x = -Math.PI / 2;
    conn.position.set(cx, 0.095, 1120);
    air.add(conn);

    const cLine = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 34), taxiYellowMat);
    cLine.rotation.x = -Math.PI / 2;
    cLine.position.set(cx, 0.108, 1118);
    air.add(cLine);

    // Double Yellow FAA Hold-Short Bar right before entering Runway 06/24
    const holdBar = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 0.55), taxiYellowMat);
    holdBar.rotation.x = -Math.PI / 2;
    holdBar.position.set(cx, 0.112, 1123.5);
    air.add(holdBar);
  }

  // MAIN DRIVABLE RUNWAY 06/24 — 700m x 30m (x = -350..+350, z = 1140), 100% obstacle-free end-to-end!
  const runwayTex = createRunwayTexture();
  const { normalMap: rwyNorm, roughnessMap: rwyRough } = getOverlayPbrDetailMaps('asphalt', {
    width: 2048,
    height: 256,
    tilesX: 8,
    tilesY: 1,
  });
  const runwayMat = new THREE.MeshStandardMaterial({
    map: runwayTex,
    normalMap: rwyNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: rwyRough,
    roughness: 0.82,
    metalness: 0.08,
  });
  runwayMat.userData = { pbrSurface: 'asphalt' };
  const runwayMesh = new THREE.Mesh(new THREE.PlaneGeometry(700, 30), runwayMat);
  runwayMesh.rotation.x = -Math.PI / 2;
  runwayMesh.position.set(0, 0.13, 1140);
  runwayMesh.receiveShadow = true;
  air.add(runwayMesh);

  // Flush Low-Profile Runway Edge Lights (white/amber) & Taxiway Blue Reflectors (visual domes, zero snagging!)
  for (let lx = -330; lx <= 330; lx += 30) {
    for (const rz of [1124.2, 1155.8]) {
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 6), edgeWhiteMat);
      pod.position.set(lx, 0.16, rz);
      air.add(pod);
    }
    if (lx >= -315 && lx <= 315) {
      const tPod = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), edgeBlueMat);
      tPod.position.set(lx, 0.14, 1094.6);
      air.add(tPod);
    }
  }

  // Orange-and-White Segmented Airfield Windsock near West Threshold (-295, 1118)
  const ws = new THREE.Group();
  ws.position.set(-292, 0, 1118);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.2, 8), ARCH_MATS.precastWhite);
  mast.position.y = 2.6;
  const sockOrange = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 2.4, 10, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, side: THREE.DoubleSide })
  );
  sockOrange.rotation.z = -Math.PI / 2 + 0.18;
  sockOrange.position.set(1.25, 4.95, 0);
  ws.add(mast, sockOrange);
  air.add(ws);

  // Airfield Entrance Monument Sign at S State Rd & Airport Dr (-10, 1041)
  const airMon = new THREE.Group();
  airMon.position.set(-54, 0, 1042);
  addSignRig(airMon, makeSign, '✈  ANN ARBOR MUNICIPAL AIRPORT (KARB)', {
    x: 0, y: 1.9, z: 0, rotY: Math.PI, w: 9.8, h: 1.85,
    bg: '#00274c', fg: '#ffcb05', fontSize: 34,
    subText: 'RUNWAY 06/24 • OPEN TARMAC ACCESS',
  });
  air.add(airMon);

  worldGroup.add(air);
}

export function buildArbAirportTerminal3D(makeSign) {
  const g = new THREE.Group();

  const terminal = build3DArchitecturalWing({
    w: 40, d: 17, h: 8.8,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    mullionMat: ARCH_MATS.steelMullion,
    baysX: 8, baysZ: 3, stories: 2,
    groundHeight: 4.4,
    hasStorefront: true,
    roofType: 'flat_cornice',
  });
  g.add(terminal);

  // Sweeping Silver Aviation Wing Overhang Roof
  const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(43.5, 0.52, 20.5), ARCH_MATS.steelMullion);
  wingRoof.position.y = 9.25;
  wingRoof.castShadow = true;
  g.add(wingRoof);

  // Landside Drop-Off Canopy (North side facing Airport Dr, -Z)
  const dropCanopy = new THREE.Mesh(new THREE.BoxGeometry(20, 0.4, 4.6), ARCH_MATS.graniteDark);
  dropCanopy.position.set(0, 4.4, -10.5);
  g.add(dropCanopy);

  addSignRig(g, makeSign, 'ANN ARBOR MUNICIPAL AIRPORT • ARB', {
    x: 0, y: 7.4, z: -8.9, rotY: Math.PI, w: 22.5, h: 2.1,
    bg: '#00274c', fg: '#ffcb05',
    subText: '801 AIRPORT DR • FLIGHT OPERATIONS & TERMINAL',
  });
  addSignRig(g, makeSign, 'KARB • ELEV 839 FT', {
    x: 0, y: 7.4, z: 8.9, rotY: 0, w: 16.5, h: 1.9,
    bg: '#0f172a', fg: '#38bdf8',
  });

  return g;
}

export function buildArbControlTower3D(makeSign, animated = []) {
  const g = new THREE.Group();

  // Base Equipment Building + Flared Concrete Control Shaft
  const basePod = new THREE.Mesh(new THREE.BoxGeometry(10.2, 5.2, 10.2), ARCH_MATS.precastWhite);
  basePod.position.y = 2.6;
  basePod.castShadow = true;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 4.1, 18.5, 8), ARCH_MATS.limestoneLight);
  shaft.position.y = 14.2;
  shaft.castShadow = true;
  g.add(basePod, shaft);

  // Catwalk Gallery Deck & Guardrail
  const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 4.2, 1.2, 8), ARCH_MATS.graniteDark);
  catwalk.position.y = 23.6;
  g.add(catwalk);

  // 360-Degree Cantilevered Sloped-Glass Air Traffic Control Cab
  const cabGlass = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 4.5, 3.6, 8), ARCH_MATS.blueCurtainGlass);
  cabGlass.position.y = 25.9;
  const cabGlow = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.4, 2.8, 8), ARCH_MATS.warmWindowGlass);
  cabGlow.position.y = 25.8;
  const cabRoof = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 5.6, 0.55, 8), ARCH_MATS.graniteDark);
  cabRoof.position.y = 27.95;
  g.add(cabGlass, cabGlow, cabRoof);

  // Rotating Green & White Aerodrome Beacon atop the Control Tower
  const beaconPivot = new THREE.Group();
  beaconPivot.position.y = 29.1;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.4, 8), ARCH_MATS.steelMullion);
  const lampGreen = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  lampGreen.position.set(0.42, 0.35, 0);
  const lampWhite = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  lampWhite.position.set(-0.42, 0.35, 0);
  beaconPivot.add(mast, lampGreen, lampWhite);
  g.add(beaconPivot);

  animated.push({
    update(t) {
      beaconPivot.rotation.y = t * 2.8;
    },
  });

  addSignRig(g, makeSign, 'ARB TOWER • 120.3', {
    x: 0, y: 4.1, z: -5.3, rotY: Math.PI, w: 8.6, h: 1.4,
    bg: '#00274c', fg: '#ffcb05', fontSize: 34,
  });

  return g;
}

export function buildArbHangar3D(makeSign, {
  w = 38, d = 18, h = 10.2,
  title = 'MICHIGAN FLYERS • ARB HANGAR',
  accentHex = 0x00274c,
} = {}) {
  const g = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 1.6, d), HANGAR_STEEL_CLAD);
  body.position.y = (h - 1.6) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = createPitchedRoofMesh(w + 0.6, d + 0.6, 2.2, ARCH_MATS.slateRoof, true);
  roof.position.y = h - 1.6;
  g.add(roof);

  // Colored Aviation Fascia Band + Wide Bi-Fold Hangar Doors facing South onto the Tarmac (+Z)
  const stripeMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.4, metalness: 0.35 });
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.3, d + 0.3), stripeMat);
  fascia.position.y = h - 2.2;
  g.add(fascia);

  // Wide sliding steel hangar bay doors on Tarmac face (+Z)
  const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, h - 3.2, 0.35), ARCH_MATS.graniteDark);
  doorRecess.position.set(0, (h - 3.2) / 2, d / 2 - 0.05);
  g.add(doorRecess);

  for (const sx of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w * 0.24, h - 3.3, 0.45), ARCH_MATS.precastWhite);
    leaf.position.set(sx * (w * 0.26), (h - 3.3) / 2, d / 2 + 0.08);
    g.add(leaf);
  }

  addSignRig(g, makeSign, title, {
    x: 0, y: h - 2.1, z: d / 2 + 0.3, rotY: 0, w: Math.min(w * 0.78, 22), h: 1.75,
    bg: '#00274c', fg: '#ffcb05', fontSize: 36,
  });
  addSignRig(g, makeSign, title, {
    x: 0, y: h - 2.1, z: -d / 2 - 0.3, rotY: Math.PI, w: Math.min(w * 0.78, 22), h: 1.75,
    bg: '#00274c', fg: '#ffcb05', fontSize: 36,
  });

  return g;
}

// Detailed 3D Parked Prop-Plane (High-Wing Skyhawk / Executive Twin-Prop) for ARB Apron
export function buildParkedPropPlane3D({
  bodyHex = 0xf8fafc,
  accentHex = 0x00274c,
  stripeHex = 0xffcb05,
  twinEngine = false,
} = {}) {
  const plane = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.26, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.3, metalness: 0.45 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.3, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });

  // Streamlined Fuselage + Nose Cone + Cockpit Glass Canopy (oriented +Z toward Taxiway/Runway)
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.35, 7.6), bodyMat);
  fuselage.position.set(0, 1.45, 0);
  fuselage.castShadow = true;
  const cheatline = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 7.4), accentMat);
  cheatline.position.set(0, 1.42, 0);
  const goldPin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 7.3), stripeMat);
  goldPin.position.set(0, 1.6, 0);
  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 2.3), ARCH_MATS.blueCurtainGlass);
  cabinGlass.position.set(0, 1.98, 0.85);
  plane.add(fuselage, cheatline, goldPin, cabinGlass);

  // Main 10.6m Wingspan + Wingtip Navigation Strobes
  const wingY = twinEngine ? 1.25 : 2.28;
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.16, 1.55), bodyMat);
  mainWing.position.set(0, wingY, 0.65);
  mainWing.castShadow = true;
  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(10.64, 0.17, 0.32), accentMat);
  wingStripe.position.set(0, wingY, 1.22);
  plane.add(mainWing, wingStripe);

  // Vertical Tail Fin + Horizontal Stabilizer
  const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.95, 1.55), accentMat);
  vTail.position.set(0, 2.75, -3.15);
  const rudderStripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.45, 1.5), stripeMat);
  rudderStripe.position.set(0, 3.25, -3.15);
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.14, 1.05), bodyMat);
  hTail.position.set(0, 1.72, -3.3);
  plane.add(vTail, rudderStripe, hTail);

  // Nose Spinner(s) & 3-Blade Propellers
  const propPositions = twinEngine ? [-2.35, 2.35] : [0];
  for (const px of propPositions) {
    if (twinEngine) {
      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 1.9, 10), accentMat);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(px, wingY, 1.15);
      plane.add(nacelle);
    }
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 10), ARCH_MATS.steelMullion);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.set(px, twinEngine ? wingY : 1.45, twinEngine ? 2.25 : 4.05);
    plane.add(spinner);

    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.55, 0.05), ARCH_MATS.darkIron);
      blade.rotation.z = (b / 3) * Math.PI * 2;
      blade.position.set(px, twinEngine ? wingY : 1.45, twinEngine ? 2.12 : 3.92);
      plane.add(blade);
    }
  }

  // Tricycle Landing Gear Struts & Rubber Tires
  for (const [gx, gz] of [[0, 2.65], [-1.35, 0.25], [1.35, 0.25]]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), ARCH_MATS.steelMullion);
    strut.position.set(gx, 0.68, gz);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(gx, 0.28, gz);
    plane.add(strut, wheel);
  }

  return plane;
}

// ============================================================================
// 5. COSTCO WAREHOUSE & GAS STATION (771 Airport Blvd — Near the Airport!)
// ============================================================================
export function buildCostcoParkingLot3D(worldGroup, props = []) {
  const group = new THREE.Group();

  const lotTex = createCostcoLotTexture();
  const { normalMap: costcoNorm, roughnessMap: costcoRough } = getOverlayPbrDetailMaps('asphalt', {
    width: 512,
    height: 512,
    tilesX: 2,
    tilesY: 2,
  });
  const lotMat = new THREE.MeshStandardMaterial({
    map: lotTex,
    normalMap: costcoNorm,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: costcoRough,
    roughness: 0.82,
    metalness: 0.08,
  });
  lotMat.userData = { pbrSurface: 'asphalt' };
  const lotMesh = new THREE.Mesh(new THREE.PlaneGeometry(212, 98), lotMat);
  lotMesh.rotation.x = -Math.PI / 2;
  lotMesh.position.set(242, 0.06, 1010);
  lotMesh.receiveShadow = true;
  group.add(lotMesh);

  // Paved Driveway Aprons connecting Costco Lot & Gas Station to Airport Blvd (x=120 & z=1075) & E Ellsworth Rd (z=945)
  const apronMat = createTiledPbrMaterial('asphalt', {
    width: 22,
    depth: 18,
    tileMeters: 10,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  for (const ap of [
    { x: 128, z: 980,  w: 18, d: 18 }, // West Gas Station Entrance off Airport Blvd
    { x: 128, z: 1036, w: 18, d: 20 }, // West Main Lot Entrance off Airport Blvd
    { x: 204, z: 953,  w: 22, d: 18 }, // North Entrance off E Ellsworth Rd
    { x: 204, z: 1067, w: 22, d: 18 }, // South Entrance off Airport Blvd Loop
  ]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ap.w, ap.d), apronMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(ap.x, 0.115, ap.z);
    group.add(m);
  }

  // Red "CART RETURN" Corrals & Parking Light Poles
  const redSteelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.5 });
  for (const [cx, cz] of [[186, 998], [186, 1030], [212, 1014]]) {
    const corral = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 2.1), redSteelMat);
    corral.position.set(cx, 0.58, cz);
    group.add(corral);
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.32 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  for (const [lx, lz] of [[148, 1012], [198, 974], [198, 1046], [228, 974], [228, 1046]]) {
    const lg = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 8.6, 8), poleMat);
    p.position.y = 4.3;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 0.45), bulbMat);
    head.position.y = 8.6;
    lg.add(p, head);
    lg.position.set(lx, 0.06, lz);
    group.add(lg);
    props.push({
      mesh: lg,
      x: lx, z: lz, baseY: 0.06,
      vx: 0, vy: 0, vz: 0,
      knocked: false, timer: 0,
      origX: lx, origZ: lz,
    });
  }

  worldGroup.add(group);
}

export function buildCostcoWarehouse3D(makeSign) {
  const g = new THREE.Group();

  const W = 94;
  const D = 54;
  const H = 12.2;

  const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.2 });
  const blueAccentMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42, metalness: 0.2 });

  // Main Big-Box Corrugated Tilt-Up Warehouse Hull
  const warehouse = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), COSTCO_TILTUP);
  warehouse.position.y = H / 2;
  warehouse.castShadow = true;
  warehouse.receiveShadow = true;
  g.add(warehouse);

  // Signature Costco Crimson-Red & Royal-Blue Horizontal Exterior Wall Stripes + Parapet Cap
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 1.35, D + 0.3), redAccentMat);
  redStripe.position.y = 8.8;
  const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.65, D + 0.3), blueAccentMat);
  blueStripe.position.y = 7.65;
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.55, D + 0.5), ARCH_MATS.precastWhite);
  parapet.position.y = H + 0.25;
  g.add(redStripe, blueStripe, parapet);

  // Elevated West & North Sign Gable Pediments with Oversized Red "COSTCO WHOLESALE" Facade Signage!
  const westPediment = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.4, 28), ARCH_MATS.precastWhite);
  westPediment.position.set(-W / 2 + 0.5, H + 1.6, -4);
  const northPediment = new THREE.Mesh(new THREE.BoxGeometry(30, 3.4, 1.4), ARCH_MATS.precastWhite);
  northPediment.position.set(-14, H + 1.6, -D / 2 + 0.5);
  g.add(westPediment, northPediment);

  addSignRig(g, makeSign, 'COSTCO', {
    x: -W / 2 - 0.35, y: H + 0.8, z: -4, rotY: -Math.PI / 2, w: 25.5, h: 3.8,
    bg: '#f8fafc', fg: '#dc2626', border: '#1d4ed8', fontSize: 64,
    subText: 'WHOLESALE • ANN ARBOR #771',
  });
  addSignRig(g, makeSign, 'COSTCO', {
    x: -14, y: H + 0.8, z: -D / 2 - 0.35, rotY: Math.PI, w: 26.5, h: 3.8,
    bg: '#f8fafc', fg: '#dc2626', border: '#1d4ed8', fontSize: 64,
    subText: 'WHOLESALE • MEMBER ENTRANCE ←',
  });

  // Covered Member Entrance / Exit & Cart Vestibule Canopy along West Front (-X)
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.72, 30), redAccentMat);
  canopyRoof.position.set(-W / 2 - 3.1, 5.6, -4);
  canopyRoof.castShadow = true;
  g.add(canopyRoof);

  for (let cz = -17; cz <= 9; cz += 6.5) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.4, 0.55), ARCH_MATS.precastWhite);
    col.position.set(-W / 2 - 6.0, 2.7, cz);
    g.add(col);
  }

  // Roll-up Member Entrance & Exit Steel Doors + Warm Interior Warehouse Glow
  for (const dz of [-10.5, 2.5]) {
    const openGlow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.4, 7.6), ARCH_MATS.warmWindowGlass);
    openGlow.position.set(-W / 2 - 0.05, 2.2, dz);
    g.add(openGlow);
  }

  // 4-Bay COSTCO TIRE CENTER Garage Doors on South-West Front
  for (let tz = 13.5; tz <= 23.5; tz += 3.3) {
    const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 2.5), ARCH_MATS.steelMullion);
    bayDoor.position.set(-W / 2 - 0.05, 1.9, tz);
    g.add(bayDoor);
  }
  addSignRig(g, makeSign, 'COSTCO TIRE CENTER', {
    x: -W / 2 - 0.3, y: 5.2, z: 18.5, rotY: -Math.PI / 2, w: 12.0, h: 1.5,
    bg: '#1d4ed8', fg: '#ffffff', fontSize: 36,
  });

  // 3 Rear Semi-Truck Receiving / Loading Dock Bays on South-East Wall (+Z)
  for (let dx = 16; dx <= 34; dx += 9) {
    const dockPad = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.4, 0.6), ARCH_MATS.graniteDark);
    dockPad.position.set(dx, 2.5, D / 2 + 0.15);
    g.add(dockPad);
  }

  // 15 Translucent Industrial Rooftop Skylights
  for (let rx = -32; rx <= 32; rx += 16) {
    for (let rz = -16; rz <= 16; rz += 16) {
      const sky = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.45, 4.2), ARCH_MATS.skylightGlass);
      sky.position.set(rx, H + 0.3, rz);
      g.add(sky);
    }
  }

  return g;
}

export function buildCostcoGasStation3D(makeSign) {
  const g = new THREE.Group();

  const redFasciaMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.82 });

  // Bright Concrete Refueling Apron Pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 16), padMat);
  pad.position.y = 0.06;
  pad.receiveShadow = true;
  g.add(pad);

  // High-Clearance Drive-Through Red & White Canopy Roof
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(24, 1.05, 15.5), redFasciaMat);
  canopy.position.y = 6.1;
  canopy.castShadow = true;
  const whiteBand = new THREE.Mesh(new THREE.BoxGeometry(24.15, 0.32, 15.65), ARCH_MATS.precastWhite);
  whiteBand.position.y = 6.1;
  const underCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(23.2, 14.8),
    new THREE.MeshBasicMaterial({ color: 0xfefce8 })
  );
  underCeiling.rotation.x = Math.PI / 2;
  underCeiling.position.y = 5.56;
  g.add(canopy, whiteBand, underCeiling);

  // 3 Raised Fuel Pump Islands (x = -6.5, 0, +6.5) leaving wide drive-through lanes between them!
  for (const ix of [-6.5, 0, 6.5]) {
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 10.6), ARCH_MATS.limestoneLight);
    island.position.set(ix, 0.18, 0);
    g.add(island);

    for (const pz of [-3.4, 3.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 5.6, 10), ARCH_MATS.precastWhite);
      col.position.set(ix, 2.9, pz);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.15, 0.78), redFasciaMat);
      pump.position.set(ix, 1.25, pz * 0.55);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.55, 0.5), ARCH_MATS.warmWindowGlass);
      screen.position.set(ix, 1.55, pz * 0.55);
      g.add(col, pump, screen);
    }
  }

  addSignRig(g, makeSign, 'COSTCO GASOLINE', {
    x: 0, y: 6.15, z: -7.95, rotY: Math.PI, w: 16.5, h: 1.35,
    bg: '#dc2626', fg: '#ffffff', border: '#ffffff', fontSize: 42,
    subText: 'KIRKLAND SIGNATURE™ TOP TIER FUEL',
  });
  addSignRig(g, makeSign, 'COSTCO GASOLINE', {
    x: -12.15, y: 6.15, z: 0, rotY: -Math.PI / 2, w: 13.5, h: 1.35,
    bg: '#dc2626', fg: '#ffffff', border: '#ffffff', fontSize: 42,
  });

  return g;
}
