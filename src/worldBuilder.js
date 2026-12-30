import * as THREE from 'three';
import {
  WORLD_BOUNDS,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  MAIZE_N_SPRAY,
  BIG_HOUSE,
  DIAG_CENTER,
  SIDEWALK_HEIGHT,
  ROAD_WIDTH,
  NODES,
  ROADS,
  getSurfaceElevation,
} from './worldData.js';
import {
  buildRealisticStreetsAndSigns,
  advanceTrafficSignals,
  getTrafficSignalState,
  getIntersectionControl,
  isStopSignNode,
} from './streetscape.js';
import { buildAnnArborPotholes } from './potholes.js';
import { buildAdditionalParkingLotPads3D, PARKING_LOT_DEFS } from './parkingLots.js';
import { createTiledPbrMaterial } from './pbrTextures.js';
import {
  getMasonryMaterial,
  ARCH_MATS,
  build3DArchitecturalWing,
  buildDowntownMainStreetRowblock,
} from './architecture3D.js';
import {
  buildBurtonTower3D,
  buildAngellHall3D,
  buildMichiganUnion3D,
  buildLawQuadReadingRoom3D,
  buildLawyersClubTower3D,
  buildHatcherLibrary3D,
  buildHillAuditorium3D,
  buildNickelsArcade3D,
  buildTowerPlaza3D,
  buildZingermans3D,
  buildKerrytownMarket3D,
  buildLurieTower3D,
  buildBeysterEecs3D,
  buildDuderstadt3D,
  buildRossBusiness3D,
  buildMichiganMedicine3D,
  buildYostArena3D,
  buildMichiganStadium3D,
} from './landmarks3D.js';
import {
  buildGandyDancerDepot3D,
  buildDepotRailroadScene3D,
  buildArgoCanoeLivery3D,
  buildHandsOnMuseumFirehouse3D,
  buildDetroitFillingStation3D,
  buildKerrytownConcertHouse3D,
  buildBraunCourtRow3D,
  buildCaseysTavernLofts3D,
  buildKerrytownMarketCourtyardDetails,
} from './kerrytown3D.js';
import {
  buildMichiganTheater3D,
  buildStateTheatre3D,
  buildStateStreetRetailRow3D,
  buildLiteratiCorner3D,
  buildBivouacCorner3D,
  buildEncoreAndGraffitiAlley3D,
  buildKelseyMuseum3D,
  buildUmmaMuseum3D,
  buildStateStreetCorridorDetails,
} from './stateStreet3D.js';
import {
  buildNorthQuad3D,
  buildEnhancedRackham3D,
  buildIngallsMallFountain3D,
  buildPowerCenter3D,
  buildFrankelCvc3D,
  buildMedicalSkybridgeAndHeli3D,
  buildRogelCancerCenter3D,
  buildMottChildrensHospital3D,
  buildKahnPavilion3D,
  buildNicholsArboretumExpansion3D,
} from './medicalAndArb3D.js';
import {
  buildHuronTowers3D,
  buildMitchellField3D,
  buildGallupPark3D,
  buildHuronHighSchool3D,
  buildEarlVMooreMusic3D,
  buildNorthCampusMusicPond3D,
  buildStampsAndTaubman3D,
  buildBursleyHall3D,
  buildFordRobotics3D,
  buildGgBrownMechE3D,
  buildNcrcComplex3D,
  buildPierpontCommons3D,
  buildGerstackerGroveQuad3D,
  buildNcrbComplex3D,
} from './northCampus3D.js';
import {
  buildAmtrakStation3D,
  buildAmtrakLocomotiveTrain3D,
  buildFirstNationalBuilding3D,
  buildShinolaAndArkRow3D,
  buildFleetwoodChromeDiner3D,
  buildBillsBeerGarden3D,
  buildAadlAndBlakeTransit3D,
  buildDowntownUrbanPaving3D,
  buildDowntownMixedUseTower3D,
} from './downtownAndAmtrak3D.js';
import {
  buildUmGolfCourseGrounds3D,
  buildUmGolfClubhouse3D,
  buildBriarwoodParkingAndRingRoad3D,
  buildBriarwoodMall3D,
  buildEastEisenhowerHotel3D,
  buildRevelAndRoll3D,
  buildEisenhowerOfficeBuilding3D,
  buildEastEisenhowerGrounds3D,
  buildBuhrParkPavilion3D,
  buildBuhrParkGrounds3D,
  buildHighwayCorridorRightOfWay3D,
  buildArbAirfieldRunwayAndTarmac3D,
  buildArbAirportTerminal3D,
  buildArbControlTower3D,
  buildArbHangar3D,
  buildParkedPropPlane3D,
  buildCostcoParkingLot3D,
  buildCostcoWarehouse3D,
  buildCostcoGasStation3D,
} from './southSide3D.js';
import { buildSouthUAndBurnsParkDistrict3D } from './burnsPark3D.js';
import { buildCentralCampusInfill3D } from './centralInfill3D.js';
import { buildNorthCampusExpansion3D } from './northExpansion3D.js';

const labelTexCache = new Map();

export function makeLabelTexture(text, {
  bg = '#00274c',
  fg = '#ffcb05',
  border = '#ffcb05',
  width = 512,
  height = 128,
  fontSize = 46,
  subText = '',
} = {}) {
  const cacheKey = `${text}|${bg}|${fg}|${border}|${width}x${height}|${fontSize}|${subText}`;
  if (labelTexCache.has(cacheKey)) return labelTexCache.get(cacheKey);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 7;
    ctx.strokeRect(4, 4, width - 8, height - 8);
  }

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const padX = border ? 28 : 16;
  const maxTextW = Math.max(64, width - padX * 2);
  let fittedSize = fontSize;
  ctx.font = `900 ${fittedSize}px Impact, "Arial Black", sans-serif`;
  const measured = ctx.measureText(text).width;
  if (measured > maxTextW) {
    fittedSize = Math.max(18, Math.floor(fittedSize * (maxTextW / measured)));
    ctx.font = `900 ${fittedSize}px Impact, "Arial Black", sans-serif`;
  }

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillText(text, width / 2, subText ? height * 0.4 : height * 0.52, maxTextW);
  ctx.restore();

  if (subText) {
    let subSize = Math.max(12, Math.round(fontSize * 0.44));
    ctx.font = `700 ${subSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    const subMeasured = ctx.measureText(subText).width;
    if (subMeasured > maxTextW) {
      subSize = Math.max(10, Math.floor(subSize * (maxTextW / subMeasured)));
      ctx.font = `700 ${subSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(subText, width / 2, height * 0.77, maxTextW);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  labelTexCache.set(cacheKey, tex);
  return tex;
}

export function createAnnArborWorldBuilder(scene) {
  const colliders = [];
  const circleColliders = [];
  const mapBuildings = [];
  const props = [];
  const ramps = [];
  const trees = [];
  const animated = [];

  // ---------------------------------------------------------------------------
  // 2-TIER PROP COLLISION SYSTEM — O(1) 20m x 20m Spatial Grid & Safety Filter
  // ---------------------------------------------------------------------------
  const GRID_CELL_SIZE = 20;
  const circleGrid = new Map();
  const propGrid = new Map();
  let queryStamp = 0;

  function gridCellKey(cx, cz) {
    return ((cx + 512) << 10) | (cz + 512);
  }

  function insertIntoGrid(grid, item, x, z, r) {
    const rad = Math.max(0.1, r || 0.45);
    const minCx = Math.floor((x - rad) / GRID_CELL_SIZE);
    const maxCx = Math.floor((x + rad) / GRID_CELL_SIZE);
    const minCz = Math.floor((z - rad) / GRID_CELL_SIZE);
    const maxCz = Math.floor((z + rad) / GRID_CELL_SIZE);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = gridCellKey(cx, cz);
        let bucket = grid.get(key);
        if (!bucket) {
          bucket = [];
          grid.set(key, bucket);
        }
        bucket.push(item);
      }
    }
  }

  function forEachNearbyInGrid(grid, x, z, searchRadius, cb) {
    const stamp = ++queryStamp;
    const rad = Math.max(0.5, searchRadius || 2.0);
    const minCx = Math.floor((x - rad) / GRID_CELL_SIZE);
    const maxCx = Math.floor((x + rad) / GRID_CELL_SIZE);
    const minCz = Math.floor((z - rad) / GRID_CELL_SIZE);
    const maxCz = Math.floor((z + rad) / GRID_CELL_SIZE);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = grid.get(gridCellKey(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (item._qStamp === stamp) continue;
          item._qStamp = stamp;
          if (cb(item) === true) return;
        }
      }
    }
  }

  // Precompute active ROADS segments, parking bays, stunt ramp footprints & core beacon safety zones
  const roadSegments = ROADS.map((r) => {
    const na = NODES[r.a];
    const nb = NODES[r.b];
    const dx = nb.x - na.x;
    const dz = nb.z - na.z;
    return {
      ax: na.x,
      az: na.z,
      dx,
      dz,
      lenSq: dx * dx + dz * dz || 1,
      minX: Math.min(na.x, nb.x),
      maxX: Math.max(na.x, nb.x),
      minZ: Math.min(na.z, nb.z),
      maxZ: Math.max(na.z, nb.z),
    };
  });

  const parkingBayRects = [];
  for (const lot of PARKING_LOT_DEFS) {
    for (const row of lot.rows) {
      if (row.axis === 'x') {
        parkingBayRects.push({
          minX: row.x0 - 2.3,
          maxX: row.x1 + 2.3,
          minZ: row.z - 2.8,
          maxZ: row.z + 2.8,
        });
      } else {
        parkingBayRects.push({
          minX: row.x - 2.8,
          maxX: row.x + 2.8,
          minZ: row.z0 - 2.3,
          maxZ: row.z1 + 2.3,
        });
      }
    }
  }

  // Unique Stunt Jump ramp specs declared up front so the safety filter always keeps ramps & launch lanes clear
  const STUNT_RAMP_SPECS = [
    ['stunt_1',  60,   68,   0, -1, "Diag Bronze Block 'M' Launch", 18.8],
    ['stunt_2',  -135, 348,  0, -1, 'Big House 50-Yard Goalpost Launch', 18.8],
    ['stunt_3',  48,   -398, 0, -1, 'Lurie Bell Tower Spire Launch', 18.8],
    ['stunt_4',  -72,  -242, 0,  1, 'Kerrytown Depot Riverside Jump', 18.8],
    ['stunt_5',  18,   -256, 0, -1, 'Huron River Jump to North Campus', 29.5],
    ['stunt_6',  -57,  36,   0, -1, 'Maynard & Nickels Courtyard Launch', 18.8],
    ['stunt_7',  148,  -140, 0,  1, 'Michigan Medicine Loading Dock Launch', 18.8],
    ['stunt_8',  355,  -356, 1,  0, 'Fuller Court Bluff Megajump', 18.8],
    ['stunt_9',  296,  18,   0,  1, 'Nichols Arboretum Overlook Jump', 18.8],
    ['stunt_10', -166, -54,  0, -1, 'Downtown Courthouse Alley Jump', 18.8],
    ['stunt_11', 302.5, 735.0,  0, -1, 'Buhr Park Sled Hill Launch', 21.5],
    ['stunt_12', -112.0, 1084.0, 1,  0, 'ARB Airport Hangar Edge Jump', 20.5],
    ['stunt_13', -238.0, 710.0,  0, -1, 'Briarwood Mall Ring Road Launch', 19.2],
    ['stunt_14', 352.0,  995.0,  0, -1, 'Costco Loading Dock Launch', 19.2],
    ['stunt_15', 512.0, -622.0, -1,  0, 'Mcity Test Track Curve Launch', 20.0],
    ['stunt_16', 186.0, -834.0, -1,  0, 'Kroger Rear Service Lot Launch', 18.8],
    ['stunt_17', 630.0, -616.0, -1,  0, 'DoubleTree Rear Lot Launch', 19.0],
    ['stunt_18', 218.0, -458.0,  0, -1, 'Huron High Trackside Launch', 19.0],
  ];

  // Core safehouse, venue, garage carport & key mission start beacon exclusion zones
  const safeBeaconZones = [
    { x: MAIZE_N_SPRAY.x, z: MAIZE_N_SPRAY.z, r: 7.5 },
    // Shops, safehouses & personal garage carports
    { x: -159.5, z: -188.5, r: 4.0 },
    { x: -287.5, z: -3.5,   r: 4.0 },
    { x: 168.0,  z: 163.5,  r: 4.0 },
    { x: -13.8,  z: -98.5,  r: 4.0 },
    { x: -76.0,  z: 122.0,  r: 4.0 },
    { x: 82.5,   z: -362.5, r: 4.0 },
    { x: 45.5,   z: -353.0, r: 5.5 },
    { x: -60.0,  z: 24.0,   r: 4.0 },
    { x: -74.0,  z: 37.5,   r: 5.5 },
    // Story mission start beacons
    { x: -76,  z: 52,    r: 4.5 }, { x: 48,   z: 42,    r: 4.5 }, { x: 60,   z: -512, r: 4.5 },
    { x: -98,  z: -420,  r: 4.5 }, { x: -158, z: -456,  r: 4.5 }, { x: 18,   z: -460, r: 4.5 },
    { x: 54,   z: -460,  r: 4.5 }, { x: -92,  z: -162,  r: 4.5 }, { x: 14,   z: -48,  r: 4.5 },
    { x: -80,  z: -62,   r: 4.5 }, { x: 132,  z: 158,   r: 4.5 }, { x: -150, z: 652,  r: 4.5 },
    { x: 22,   z: 652,   r: 4.5 }, { x: 184,  z: 980,   r: 4.5 }, { x: -240, z: 502,  r: 4.5 },
    { x: -250, z: 472,   r: 4.5 }, { x: 255,  z: 660,   r: 4.5 }, { x: 180,  z: 325,  r: 4.5 },
    { x: 32,   z: -362,  r: 4.5 }, { x: -222, z: 1126,  r: 4.5 }, { x: -12,  z: 102,  r: 4.5 },
    { x: 254,  z: -72,   r: 4.5 }, { x: -56,  z: 300,   r: 4.5 },
    // Player spawn sidewalk clear zone
    { x: 10.8, z: 52.0,  r: 3.5 },
  ];

  function isBlockedBySafetyFilter(x, z, r) {
    // 1. Never intrude into active ROADS asphalt driving lanes
    const laneClear = ROAD_WIDTH * 0.5 + r + 0.22;
    const laneClearSq = laneClear * laneClear;
    for (let i = 0; i < roadSegments.length; i++) {
      const s = roadSegments[i];
      if (x < s.minX - laneClear || x > s.maxX + laneClear || z < s.minZ - laneClear || z > s.maxZ + laneClear) {
        continue;
      }
      const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.lenSq));
      const px = s.ax + t * s.dx;
      const pz = s.az + t * s.dz;
      const ddx = x - px;
      const ddz = z - pz;
      if (ddx * ddx + ddz * ddz < laneClearSq) return true;
    }

    // 2. Never intrude into active PARKING_LOT_DEFS parking bays
    const pad = r + 0.45;
    for (let i = 0; i < parkingBayRects.length; i++) {
      const b = parkingBayRects[i];
      if (x + pad > b.minX && x - pad < b.maxX && z + pad > b.minZ && z - pad < b.maxZ) {
        return true;
      }
    }

    // 3. Never obstruct ARB Runway 06/24
    if (x + r > -348 && x - r < 348 && z + r > 1122 && z - r < 1158) {
      return true;
    }

    // 4. Never block any Unique Stunt Jump ramp or its approach/launch corridor
    for (let i = 0; i < STUNT_RAMP_SPECS.length; i++) {
      const [, rx, rz, dirX, dirZ] = STUNT_RAMP_SPECS[i];
      const dx = x - rx;
      const dz = z - rz;
      if (dx * dx + dz * dz < (6.8 + r) * (6.8 + r)) return true;
      const along = dx * dirX + dz * dirZ;
      const perp = Math.abs(dx * (-dirZ) + dz * dirX);
      if (along > -10 && along < 14 && perp < 4.5 + r) return true;
    }

    // 5. Never block mission start beacons, safehouses, venues, or personal garage carports
    for (let i = 0; i < safeBeaconZones.length; i++) {
      const zObj = safeBeaconZones[i];
      const ddx = x - zObj.x;
      const ddz = z - zObj.z;
      const minR = zObj.r + r;
      if (ddx * ddx + ddz * ddz < minR * minR) return true;
    }

    return false;
  }

  function registerCircleCollider(x, z, r = 0.48, label = 'Solid Prop', opts = {}) {
    const radius = Math.max(0.28, Math.min(0.85, r));
    if (!opts.skipSafety && isBlockedBySafetyFilter(x, z, radius)) {
      return null;
    }
    const entry = {
      x,
      z,
      r: radius,
      height: opts.height ?? 7.5,
      label,
      kind: opts.kind || 'solid',
      _qStamp: 0,
    };
    circleColliders.push(entry);
    insertIntoGrid(circleGrid, entry, x, z, radius);
    return entry;
  }

  function registerKnockableProp(prop) {
    if (!prop) return null;
    if (prop.radius === undefined) prop.radius = 0.55;
    if (prop.height === undefined) prop.height = 3.2;
    if (prop.origX === undefined) prop.origX = prop.x;
    if (prop.origZ === undefined) prop.origZ = prop.z;
    if (prop.origRotY === undefined) prop.origRotY = prop.mesh?.rotation?.y || 0;
    if (prop.baseY === undefined) prop.baseY = prop.mesh?.position?.y || 0;
    if (prop.vx === undefined) prop.vx = 0;
    if (prop.vy === undefined) prop.vy = 0;
    if (prop.vz === undefined) prop.vz = 0;
    if (prop.knocked === undefined) prop.knocked = false;
    if (prop.timer === undefined) prop.timer = 0;
    prop._qStamp = 0;
    prop._indexed = true;
    props.push(prop);
    insertIntoGrid(propGrid, prop, prop.x, prop.z, prop.radius);
    return prop;
  }

  function rebuildCircleGrid() {
    circleGrid.clear();
    for (let i = 0; i < circleColliders.length; i++) {
      const c = circleColliders[i];
      insertIntoGrid(circleGrid, c, c.x, c.z, c.r);
    }
  }

  function pruneCircleColliders(avoidPoints = []) {
    if (!avoidPoints || !avoidPoints.length) return 0;
    let removed = 0;
    for (let i = circleColliders.length - 1; i >= 0; i--) {
      const c = circleColliders[i];
      for (let j = 0; j < avoidPoints.length; j++) {
        const ap = avoidPoints[j];
        const minR = (ap.r ?? 4.5) + c.r;
        const dx = c.x - ap.x;
        const dz = c.z - ap.z;
        if (dx * dx + dz * dz < minR * minR) {
          circleColliders.splice(i, 1);
          removed++;
          break;
        }
      }
    }
    if (removed > 0) rebuildCircleGrid();
    return removed;
  }

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const collegiateBrickMat = getMasonryMaterial('#7d2f24', '#521c15', { style: 'brick', repeatX: 3, repeatY: 3 });
  const historicBrownBrickMat = getMasonryMaterial('#5c3a2d', '#3a2219', { style: 'brick', repeatX: 3, repeatY: 3 });
  const modernOrangeBrickMat = getMasonryMaterial('#a45136', '#6e321e', { style: 'brick', repeatX: 3, repeatY: 3 });
  const urbanPlazaMat = createTiledPbrMaterial('concrete', {
    width: 18,
    depth: 18,
    tileMeters: 6,
    tintHex: 0xe6e8ee,
    roughness: 0.88,
    metalness: 0.04,
    normalScale: 0.58,
  });
  const brickPlazaMat = getMasonryMaterial('#823b2c', '#532117', {
    style: 'brick',
    roughness: 0.88,
    metalness: 0.04,
    repeatX: 4,
    repeatY: 4,
  });

  // Place a bespoke 3D Landmark Model with paved plaza apron, collider(s), and minimap footprint
  function placeLandmark3D(meshGroup, {
    x, z, w, d, h,
    label,
    minimapColor = '#64748b',
    plazaPad = 3.2,
    brickPlaza = false,
    collide = true,
  }) {
    meshGroup.position.set(x, 0, z);
    if (plazaPad > 0) {
      const apron = new THREE.Mesh(
        new THREE.BoxGeometry(w + plazaPad * 2, 0.14, d + plazaPad * 2),
        brickPlaza ? brickPlazaMat : urbanPlazaMat
      );
      apron.position.y = 0.07;
      apron.receiveShadow = true;
      meshGroup.add(apron);
    }
    worldGroup.add(meshGroup);

    if (collide) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        height: h + 4,
        label,
      });
    }
    mapBuildings.push({ x, z, w, d, color: minimapColor, label });
    return meshGroup;
  }

  // Place a true 3D Recessed-Glass & Masonry Architectural Building for secondary campus/city structures (zero 2D photo boxes!)
  function add3DBuilding({
    x, z, w, d, h,
    wallMat = collegiateBrickMat,
    glassMat = ARCH_MATS.darkGlass,
    label = '',
    signText = '',
    signBg = '#00274c',
    signFg = '#ffcb05',
    signFace = 'south',
    hasStorefront = false,
    awningColor = null,
    roofType = 'flat_cornice',
    hasDormers = false,
    minimapColor = '#4b5563',
  }) {
    const wing = build3DArchitecturalWing({
      w, d, h,
      wallMat,
      glassMat,
      hasStorefront,
      awningColor,
      awningFaces: awningColor ? [signFace] : [],
      roofType,
      hasDormers,
      rooftopUnits: roofType === 'flat_cornice',
    });

    if (signText) {
      const sTex = makeLabelTexture(signText, { bg: signBg, fg: signFg, border: signFg });
      const faceSpan = (signFace === 'east' || signFace === 'west') ? d : w;
      const sw = Math.min(faceSpan * 0.74, 19);
      const sh = sw * 0.23;
      const rig = new THREE.Group();
      const back = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.35, sh + 0.35, 0.32), ARCH_MATS.graniteDark);
      const front = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: sTex }));
      front.position.z = 0.18;
      rig.add(back, front);

      const sy = hasStorefront ? 5.2 : Math.min(h - 2.2, Math.max(5.5, h * 0.62));
      if (signFace === 'south') rig.position.set(0, sy, d / 2 + 0.35);
      else if (signFace === 'north') { rig.position.set(0, sy, -d / 2 - 0.35); rig.rotation.y = Math.PI; }
      else if (signFace === 'west')  { rig.position.set(-w / 2 - 0.35, sy, 0); rig.rotation.y = -Math.PI / 2; }
      else if (signFace === 'east')  { rig.position.set(w / 2 + 0.35, sy, 0); rig.rotation.y = Math.PI / 2; }
      wing.add(rig);
    }

    return placeLandmark3D(wing, {
      x, z, w, d, h,
      label,
      minimapColor,
      brickPlaza: hasStorefront,
    });
  }

  let potholeSystem = null;

  function buildRoadsAndTerrain() {
  // 1. TERRAIN & HURON RIVER VALLEY (dynamically sized from WORLD_BOUNDS)
  const terrainCenterX = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) * 0.5;
  const terrainSpanW = (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) + 260;
  const northSouthEdge = -334.5;
  const northFarEdge = WORLD_BOUNDS.minZ - 85;
  const northDepth = northSouthEdge - northFarEdge;

  const northGrassMat = createTiledPbrMaterial('grass', {
    width: terrainSpanW,
    depth: northDepth,
    tileMeters: 22,
    tintHex: 0x335d36,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.52,
  });

  const northGround = new THREE.Mesh(new THREE.BoxGeometry(terrainSpanW, 3, northDepth), northGrassMat);
  northGround.position.set(terrainCenterX, -1.5, (northSouthEdge + northFarEdge) * 0.5);
  northGround.receiveShadow = true;
  worldGroup.add(northGround);

  const southNorthEdge = -265.5;
  const southFarEdge = WORLD_BOUNDS.maxZ + 80;
  const southDepth = southFarEdge - southNorthEdge;
  const southGrassMat = createTiledPbrMaterial('grass', {
    width: terrainSpanW + 40,
    depth: southDepth,
    tileMeters: 22,
    tintHex: 0x335d36,
    variant: 'natural',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.52,
  });
  const southGround = new THREE.Mesh(new THREE.BoxGeometry(terrainSpanW + 40, 3, southDepth), southGrassMat);
  southGround.position.set(terrainCenterX, -1.5, (southNorthEdge + southFarEdge) / 2);
  southGround.receiveShadow = true;
  worldGroup.add(southGround);

  const riverBed = new THREE.Mesh(
    new THREE.BoxGeometry(terrainSpanW, 1, RIVER_HALF_WIDTH * 2 + 12),
    new THREE.MeshStandardMaterial({ color: 0x152c26, roughness: 0.95 })
  );
  riverBed.position.set(terrainCenterX, -2.6, RIVER_Z);
  worldGroup.add(riverBed);

  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0f6b99,
    roughness: 0.08,
    metalness: 0.72,
    transparent: true,
    opacity: 0.92,
  });
  const waterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(terrainSpanW, RIVER_HALF_WIDTH * 2 + 4, 34, 4),
    waterMat
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(terrainCenterX, -1.35, RIVER_Z);
  worldGroup.add(waterMesh);

  // Sculpted 3D Cut-Limestone Huron River Quays, Waterfront Promenades & Wrought-Iron Divider Barriers!
  // Eliminates coplanar riverbank Z-fighting and physically blocks vehicles & players from falling into the river!
  const quayPaverMat = getMasonryMaterial('#8c4637', '#59271d', { style: 'brick', repeatX: 12, repeatY: 2 });
  const quaySpans = [
    [WORLD_BOUNDS.minX - 15, -121.2], // West of Broadway Bridge (Amtrak, Argo, West North Campus)
    [-98.8,  10.0],                   // Broadway Bridge to Huron River Stunt Ramp gap
    [26.0,   228.8],                  // Huron River Stunt Ramp gap to Fuller Rd Bridge (Gandy Dancer, Medical Bluff)
    [251.2,  WORLD_BOUNDS.maxX + 15], // East of Fuller Rd Bridge (Huron Towers, Gallup Park & Nichols Arboretum)
  ];

  for (const bankDir of [-1, 1]) {
    // bankDir = -1 -> North Bank (z = -334.2); bankDir = +1 -> South Bank (z = -265.8)
    const zQuay = RIVER_Z + bankDir * (RIVER_HALF_WIDTH + 1.2);
    const zWalk = zQuay + bankDir * 1.85;

    for (const [x0, x1] of quaySpans) {
      const spanW = x1 - x0;
      const cx = (x0 + x1) / 2;

      // 1. Deep Cut-Limestone Seawall Bulkhead plunging cleanly into the river bed (y = -2.35..+0.28)
      const seawall = new THREE.Mesh(new THREE.BoxGeometry(spanW, 2.63, 2.1), ARCH_MATS.limestone);
      seawall.position.set(cx, -1.035, zQuay);
      seawall.receiveShadow = true;
      worldGroup.add(seawall);

      // 2. Raised Brick Waterfront Quay Promenade Walk (y_top = +0.18 — cleanly above y = 0.00 grass, zero Z-fighting!)
      const promenade = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.18, 3.1), quayPaverMat);
      promenade.position.set(cx, 0.09, zWalk);
      promenade.receiveShadow = true;
      worldGroup.add(promenade);

      // 3. Stone Parapet Divider Knee-Wall + White Limestone Coping Ledge (y = 0.28..0.98)
      const kneeWall = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.62, 0.86), ARCH_MATS.limestone);
      kneeWall.position.set(cx, 0.59, zQuay);
      kneeWall.castShadow = false;
      kneeWall.receiveShadow = true;
      const coping = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.2, 0.14, 1.06), ARCH_MATS.limestoneLight);
      coping.position.set(cx, 0.96, zQuay);
      coping.castShadow = false;
      worldGroup.add(kneeWall, coping);

      // 4. Twin Dark Wrought-Iron Ornamental River Guardrails above the Stone Parapet (y = 1.16 & 1.32)
      for (const ry of [1.16, 1.32]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(spanW - 0.6, 0.07, 0.09), ARCH_MATS.darkIron);
        rail.position.set(cx, ry, zQuay);
        worldGroup.add(rail);
      }

      // 5. Rhythmic Sculpted Limestone Bollard Pillars & Warm Waterfront Heritage Globe Lanterns!
      const numPillars = Math.max(2, Math.round(spanW / 14));
      for (let i = 0; i <= numPillars; i++) {
        const px = x0 + 0.6 + (i / numPillars) * (spanW - 1.2);
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.18, 1.18), ARCH_MATS.limestoneLight);
        pillar.position.set(px, 0.87, zQuay);
        pillar.castShadow = false;
        worldGroup.add(pillar);

        if (i % 3 === 0) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.55, 8), ARCH_MATS.darkIron);
          post.position.set(px, 2.22, zQuay);
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), ARCH_MATS.warmWindowGlass);
          globe.position.set(px, 3.08, zQuay);
          worldGroup.add(post, globe);
        }
      }

      // 6. Solid Quay Barrier Collider so vehicles & pedestrians cannot fall into the Huron River!
      colliders.push({
        minX: x0,
        maxX: x1,
        minZ: zQuay - 0.95,
        maxZ: zQuay + 0.95,
        height: 5.5,
        label: 'Huron River Quay',
      });
    }
  }

  animated.push({
    update(t) {
      waterMesh.position.y = -1.35 + Math.sin(t * 1.9) * 0.07;
    },
  });

  // Outer world boundary walls
  const B = WORLD_BOUNDS;
  colliders.push({ minX: B.minX - 20, maxX: B.minX, minZ: B.minZ, maxZ: B.maxZ, height: 30, label: 'West Border' });
  colliders.push({ minX: B.maxX, maxX: B.maxX + 20, minZ: B.minZ, maxZ: B.maxZ, height: 30, label: 'East Border' });
  colliders.push({ minX: B.minX, maxX: B.maxX, minZ: B.minZ - 20, maxZ: B.minZ, height: 30, label: 'North Border' });
  colliders.push({ minX: B.minX, maxX: B.maxX, minZ: B.maxZ, maxZ: B.maxZ + 20, height: 30, label: 'South Border' });

  // 2. LANE-MARKED STREETS, GREEN BIKE LANES, RAISED SIDEWALKS & STREET SIGNS
  buildRealisticStreetsAndSigns(worldGroup, colliders, props, registerCircleCollider);

  // 2B. AUTHENTIC ANN ARBOR POTHOLES & COLD-PATCH ASPHALT DECALS
  potholeSystem = buildAnnArborPotholes(worldGroup);

  // UM Blue Bus Shelters
  function addBusShelter(x, z, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, SIDEWALK_HEIGHT, z);
    g.rotation.y = rotY;
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x003f9e, roughness: 0.4, metalness: 0.6 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 0.12), ARCH_MATS.skylightGlass);
    back.position.set(0, 1.25, -0.8);
    g.add(back);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 1.9), frameMat);
    roof.position.set(0, 2.5, -0.1);
    g.add(roof);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.55), ARCH_MATS.limestoneLight);
    bench.position.set(0, 0.55, -0.45);
    g.add(bench);
    worldGroup.add(g);
  }
  addBusShelter(11.8, 48, -Math.PI / 2);
  addBusShelter(142, -392, 0);
  addBusShelter(-58, -392, 0);
  addBusShelter(149.8, -468, Math.PI / 2);
  addBusShelter(-158, -573, Math.PI);
  addBusShelter(132, -162, -Math.PI / 2);
  addBusShelter(-132, 626, Math.PI);
  }

  function buildLandmarksAndProps() {
  // Shared batched deciduous tree collector (declared up front so Central & North Campus trees batch into 5 global InstancedMeshes!)
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4f3623, roughness: 0.94 });
  const canopyMats = [
    new THREE.MeshStandardMaterial({ color: 0x2b6830, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: 0x3b7d34, roughness: 0.84 }),
    new THREE.MeshStandardMaterial({ color: 0xc86a19, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: 0.82 }),
  ];

  const treeInstances = [];
  function addTree(tx, tz, scale = 1, baseY = 0) {
    const matIdx = Math.abs(Math.round(tx * 3 + tz * 7)) % canopyMats.length;
    treeInstances.push({ tx, tz, scale, baseY, matIdx });
    trees.push({ x: tx, z: tz, r: 2.1 * scale, h: baseY + 7.2 * scale });
    const trunkR = Math.max(0.36, Math.min(0.64, 0.46 * scale));
    registerCircleCollider(tx, tz, trunkR, 'Tree Trunk', {
      height: baseY + 7.2 * scale,
      kind: 'tree',
    });
  }

  // 3. CENTRAL CAMPUS — TRUE 3D MULTI-PART ARCHITECTURAL LANDMARKS!
  const diagLawnMat = createTiledPbrMaterial('grass', {
    width: 94,
    depth: 148,
    tileMeters: 14,
    tintHex: 0x3b733c,
    variant: 'mowed',
    roughness: 0.96,
    metalness: 0.0,
    normalScale: 0.5,
  });
  const diagLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(94, 148),
    diagLawnMat
  );
  diagLawn.rotation.x = -Math.PI / 2;
  diagLawn.position.set(60, 0.04, 58);
  diagLawn.receiveShadow = true;
  worldGroup.add(diagLawn);

  const pathMat = new THREE.MeshStandardMaterial({ color: 0xc2bdb0, roughness: 0.84 });
  for (const angle of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 114), pathMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = angle;
    p.position.set(DIAG_CENTER.x, 0.08, DIAG_CENTER.z);
    worldGroup.add(p);
  }

  const plazaRing = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.8, 0.2, 32), ARCH_MATS.limestoneLight);
  plazaRing.position.set(DIAG_CENTER.x, 0.09, DIAG_CENTER.z);
  worldGroup.add(plazaRing);

  const blockMTex = makeLabelTexture('M', {
    bg: '#382a12', fg: '#ffcb05', border: '#d4af37', width: 256, height: 256, fontSize: 185,
  });
  const blockM = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 7.8),
    new THREE.MeshStandardMaterial({ map: blockMTex, roughness: 0.32, metalness: 0.65 })
  );
  blockM.rotation.x = -Math.PI / 2;
  blockM.position.set(DIAG_CENTER.x, 0.21, DIAG_CENTER.z);
  worldGroup.add(blockM);

  // Bespoke 3D Landmarks around Central Campus
  placeLandmark3D(buildAngellHall3D(makeLabelTexture), {
    x: 23.5, z: 58, w: 14, d: 56, h: 21,
    label: 'Angell Hall', minimapColor: '#cbd5e1',
  });

  placeLandmark3D(buildHatcherLibrary3D(makeLabelTexture, animated), {
    x: 62, z: 115, w: 38, d: 20, h: 34,
    label: 'Hatcher Library', minimapColor: '#991b1b',
  });

  placeLandmark3D(buildBurtonTower3D(), {
    x: 28, z: -58, w: 14.5, d: 14.5, h: 61,
    label: 'Burton Memorial Tower', minimapColor: '#fde047',
  });

  placeLandmark3D(buildHillAuditorium3D(makeLabelTexture), {
    x: 68, z: -62, w: 33, d: 25, h: 23,
    label: 'Hill Auditorium', minimapColor: '#9a3412',
  });

  // Expanded North-State / Ingalls Mall (North Quad, Enhanced Rackham & Cooley Fountain!)
  placeLandmark3D(buildEnhancedRackham3D(makeLabelTexture), {
    x: 70, z: -93, w: 38, d: 18, h: 23,
    label: 'Rackham Graduate School', minimapColor: '#cbd5e1',
  });
  buildIngallsMallFountain3D(worldGroup, animated);
  colliders.push({
    minX: 39.8, maxX: 47.0, minZ: -76.0, maxZ: -56.0, height: 3, label: 'Ingalls Mall Fountain',
  });

  placeLandmark3D(buildNorthQuad3D(makeLabelTexture), {
    x: 28, z: -92, w: 21, d: 21, h: 36,
    label: 'North Quad', minimapColor: '#c2410c', brickPlaza: true,
  });

  placeLandmark3D(buildKelseyMuseum3D(makeLabelTexture), {
    x: 25.5, z: 4, w: 15, d: 23, h: 19,
    label: 'Kelsey Museum', minimapColor: '#9a3412',
  });

  placeLandmark3D(buildUmmaMuseum3D(makeLabelTexture), {
    x: 26, z: 112, w: 17, d: 24, h: 18,
    label: 'UM Museum of Art (UMMA)', minimapColor: '#e2e8f0',
  });

  placeLandmark3D(buildMichiganUnion3D(makeLabelTexture, animated), {
    x: -33, z: 105, w: 26, d: 34, h: 32,
    label: 'Michigan Union', minimapColor: '#b45309',
  });

  add3DBuilding({
    x: -76, z: 102, w: 28, d: 32, h: 17.5,
    wallMat: collegiateBrickMat,
    label: 'West Quad',
    signText: 'WEST QUAD',
    signFace: 'north',
    roofType: 'gable_ew',
    hasDormers: true,
    minimapColor: '#9a3412',
  });

  // Full-Block Walk-In & Drive-In 4-Sided Michigan Law Quadrangle (Split Wing Colliders leaving 3 Vaulted Gothic Archways open!)
  placeLandmark3D(buildLawQuadReadingRoom3D(makeLabelTexture, animated), {
    x: 50.25, z: 214.0, w: 66.5, d: 16.0, h: 27,
    label: 'Law Quad Reading Room', minimapColor: '#8c785e', plazaPad: 0, collide: false,
  });

  const lawyersClubGroup = buildLawyersClubTower3D(makeLabelTexture, animated);
  lawyersClubGroup.position.set(22.0, 0, 182.9);
  worldGroup.add(lawyersClubGroup);

  // Split Quadrangle Colliders: South Cathedral + West, North & East Ranges with 3 Open Walk/Drive-Through Archways
  colliders.push({ minX: 17.0, maxX: 83.5, minZ: 206.0, maxZ: 222.0, height: 31, label: 'Law Quad Reading Room' });
  colliders.push({ minX: 17.0, maxX: 27.0, minZ: 159.8, maxZ: 178.0, height: 28, label: 'Lawyers Club North Wing' });
  colliders.push({ minX: 17.0, maxX: 27.0, minZ: 188.0, maxZ: 206.0, height: 28, label: 'Lawyers Club South Wing' });
  colliders.push({ minX: 27.0, maxX: 49.8, minZ: 159.8, maxZ: 168.2, height: 24, label: 'Law Quad Dining Commons' });
  colliders.push({ minX: 62.2, maxX: 83.5, minZ: 159.8, maxZ: 168.2, height: 24, label: 'Law Quad North Wing' });
  colliders.push({ minX: 75.5, maxX: 83.5, minZ: 168.2, maxZ: 178.2, height: 23, label: 'Law Quad East-North Wing' });
  colliders.push({ minX: 75.5, maxX: 83.5, minZ: 187.8, maxZ: 206.0, height: 23, label: 'Law Quad East-South Wing' });

  // Hollow Quadrangle Minimap Footprints showing the Open Courtyard & 3 Gatehouse Archway Entrances
  mapBuildings.push({ x: 22.0,  z: 168.9, w: 10.0, d: 18.2, color: '#8c785e', label: 'Lawyers Club Tower' });
  mapBuildings.push({ x: 22.0,  z: 197.0, w: 10.0, d: 18.0, color: '#8c785e', label: '' });
  mapBuildings.push({ x: 38.4,  z: 164.0, w: 22.8, d: 8.4,  color: '#8c785e', label: '' });
  mapBuildings.push({ x: 72.85, z: 164.0, w: 21.3, d: 8.4,  color: '#8c785e', label: '' });
  mapBuildings.push({ x: 79.5,  z: 173.2, w: 8.0,  d: 10.0, color: '#8c785e', label: '' });
  mapBuildings.push({ x: 79.5,  z: 196.9, w: 8.0,  d: 18.2, color: '#8c785e', label: '' });

  placeLandmark3D(buildRossBusiness3D(makeLabelTexture), {
    x: 98, z: 196, w: 22, d: 32, h: 26,
    label: 'Ross School of Business', minimapColor: '#c2410c',
  });

  // South U & East U Campus Strip (Pizza House preserved at exact venue footprint; surrounding South U & Burns Park built via burnsPark3D.js!)
  add3DBuilding({
    x: 168, z: 178, w: 32, d: 22, h: 17.5,
    wallMat: collegiateBrickMat,
    label: 'Pizza House South U',
    signText: 'PIZZA HOUSE',
    signBg: '#450a0a',
    signFg: '#fde047',
    signFace: 'north',
    hasStorefront: true,
    awningColor: 0x991b1b,
    minimapColor: '#7c2d12',
  });

  buildSouthUAndBurnsParkDistrict3D({
    worldGroup,
    placeLandmark3D,
    colliders,
    mapBuildings,
    props,
    animated,
    makeLabelTexture,
    registerCircleCollider,
  });

  add3DBuilding({
    x: 182, z: 32, w: 42, d: 30, h: 18.5,
    wallMat: ARCH_MATS.limestone,
    label: 'Ruthven Building',
    signText: 'RUTHVEN HALL',
    signFace: 'west',
    roofType: 'hip',
    minimapColor: '#94a3b8',
  });

  placeLandmark3D(buildYostArena3D(makeLabelTexture), {
    x: -55, z: 192, w: 36, d: 33, h: 23,
    label: 'Yost Ice Arena', minimapColor: '#1e3a8a',
  });

  // 3B. CENTRAL / MAIN CAMPUS INFILL — MASON/HAVEN & FISHBOWL, CHEMISTRY, KRAUS, RANDALL, DANA (SEAS), CLEMENTS, SHAPIRO,
  //     MICHIGAN LEAGUE, MLB, INGALLS MALL PROMENADE, MARTHA COOK, LS&A, WEILL HALL (FORD SCHOOL), EAST HALL, SOUTH QUAD & WALKWAYS!
  buildCentralCampusInfill3D({
    worldGroup,
    placeLandmark3D,
    props,
    animated,
    makeLabelTexture,
    addTree,
  });

  // 4. STATE STREET, WALKABLE NICKELS ARCADE, MICHIGAN THEATER, TOWER PLAZA & 18 MAIN STREET ROWHOUSES!
  // Walkable / Scooter-Rideable Vaulted Glass Nickels Arcade (Split North & South Wing Colliders!)
  placeLandmark3D(buildNickelsArcade3D(makeLabelTexture), {
    x: -35, z: 15, w: 34, d: 28, h: 19,
    label: 'Nickels Arcade', minimapColor: '#78716c', collide: false, brickPlaza: true,
  });
  colliders.push({ minX: -52, maxX: -18, minZ: 1.0,  maxZ: 10.4, height: 18, label: 'Nickels North Wing' });
  colliders.push({ minX: -52, maxX: -18, minZ: 19.6, maxZ: 29.0, height: 18, label: 'Nickels South Wing' });

  placeLandmark3D(buildMichiganTheater3D(makeLabelTexture, animated), {
    x: -56, z: -64, w: 32, d: 28, h: 24,
    label: 'Michigan Theater', minimapColor: '#eab308', brickPlaza: true,
  });

  // Expanded State Street Theater, Bookstore & Campus Retail District!
  placeLandmark3D(buildStateTheatre3D(makeLabelTexture), {
    x: -25, z: -54, w: 18, d: 20, h: 21,
    label: 'State Theatre', minimapColor: '#dc2626', brickPlaza: true,
  });

  placeLandmark3D(buildStateStreetRetailRow3D(makeLabelTexture), {
    x: -25, z: -87, w: 18, d: 34, h: 18,
    label: "M-Den & Ashley's State St", minimapColor: '#1d4ed8', brickPlaza: true,
  });

  placeLandmark3D(buildEncoreAndGraffitiAlley3D(makeLabelTexture), {
    x: -85, z: -88, w: 16, d: 27, h: 15,
    label: 'Encore Records & Graffiti Alley', minimapColor: '#7c2d12', brickPlaza: true,
  });

  placeLandmark3D(buildLiteratiCorner3D(makeLabelTexture), {
    x: -26, z: -8.5, w: 18, d: 13, h: 15.5,
    label: 'Literati Bookstore', minimapColor: '#eab308', brickPlaza: true,
  });

  placeLandmark3D(buildBivouacCorner3D(makeLabelTexture), {
    x: -26, z: 38.5, w: 18, d: 13, h: 15.5,
    label: 'Bivouac & Comet Coffee', minimapColor: '#1e3a8a', brickPlaza: true,
  });

  add3DBuilding({
    x: -74, z: -8.5, w: 22, d: 13, h: 14.5,
    wallMat: collegiateBrickMat,
    label: "Frank's Diner & Maynard Row",
    signText: "FRANK'S RESTAURANT • MAYNARD",
    signBg: '#7f1d1d',
    signFg: '#fef08a',
    signFace: 'north',
    hasStorefront: true,
    awningColor: 0x991b1b,
    minimapColor: '#78716c',
  });

  buildStateStreetCorridorDetails(worldGroup, animated, props, registerCircleCollider);
  colliders.push({
    minX: -25.6, maxX: -22.4, minZ: 77.9, maxZ: 81.1, height: 5, label: "Regents' Plaza Cube",
  });
  // UMMA Red "Orion" modern steel sculpture on State St lawn
  registerCircleCollider(17.2, 101.2, 0.65, 'UMMA Orion Sculpture', { height: 8.5, kind: 'statue' });

  placeLandmark3D(buildTowerPlaza3D(animated), {
    x: -74, z: 20, w: 24, d: 24, h: 58,
    label: 'Tower Plaza', minimapColor: '#38bdf8',
  });

  add3DBuilding({
    x: -138, z: -75, w: 22, d: 34, h: 23,
    wallMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    label: 'A2 Justice Center',
    signText: 'ANN ARBOR CITY HALL',
    signFace: 'north',
    hasStorefront: true,
    minimapColor: '#475569',
  });

  // DENSE DOWNTOWN MAIN STREET, ASHLEY STREET & FOURTH/FIFTH AVE URBAN CORE!
  buildDowntownUrbanPaving3D(worldGroup, props);

  placeLandmark3D(buildFirstNationalBuilding3D(makeLabelTexture), {
    x: -187, z: -53, w: 22, d: 18, h: 37,
    label: 'First National Bldg', minimapColor: '#eab308', brickPlaza: true,
  });

  placeLandmark3D(buildShinolaAndArkRow3D(makeLabelTexture), {
    x: -185, z: 102, w: 25, d: 44, h: 19,
    label: 'Shinola & The Ark', minimapColor: '#059669', brickPlaza: true,
  });

  placeLandmark3D(buildFleetwoodChromeDiner3D(makeLabelTexture), {
    x: -279, z: -8, w: 12, d: 11, h: 7,
    label: 'Fleetwood Diner', minimapColor: '#38bdf8', brickPlaza: true,
  });

  placeLandmark3D(buildBillsBeerGarden3D(makeLabelTexture), {
    x: -279, z: -75, w: 12, d: 36, h: 12,
    label: "Bill's Beer Garden", minimapColor: '#16a34a', brickPlaza: true,
  });

  add3DBuilding({
    x: -279, z: 22, w: 12, d: 34, h: 14.5,
    wallMat: historicBrownBrickMat,
    label: 'The Ravens Club & Ashley Mews',
    signText: 'THE RAVENS CLUB • ASHLEY',
    signBg: '#1e293b',
    signFg: '#fcd34d',
    signFace: 'west',
    hasStorefront: true,
    awningColor: 0x1e293b,
    minimapColor: '#64748b',
  });

  placeLandmark3D(buildAadlAndBlakeTransit3D(makeLabelTexture), {
    x: -141, z: 15, w: 22, d: 48, h: 17,
    label: 'AADL Library & Blake Transit', minimapColor: '#0284c7', brickPlaza: true,
  });

  // Modern Mixed-Use Downtown Towers Flanking Historic Main Street (preserving all historic Main St storefronts!)
  // 1. One Fifth Avenue Tower (East flank on Fifth/Division behind Shinola & The Ark — exact preserved 22x44 footprint!)
  placeLandmark3D(
    buildDowntownMixedUseTower3D(makeLabelTexture, animated, {
      w: 22,
      d: 44,
      podiumH: 10.6,
      mainShaftH: 34.4,
      mainStories: 10,
      setbackH: 7.0,
      setbackStories: 2,
      podiumMat: ARCH_MATS.limestone,
      shaftPrimaryMat: ARCH_MATS.charcoalMetal,
      shaftSecondaryMat: ARCH_MATS.limestoneLight,
      mullionMat: ARCH_MATS.steelMullion,
      glassMat: ARCH_MATS.blueCurtainGlass,
      canopyFaces: ['east', 'north', 'south'],
      lobbyFace: 'east',
      balconyStyle: 'corner_recessed',
      signTitle: 'ONE FIFTH AVENUE',
      signSub: 'FIFTH AVE SKYLINE RESIDENCES & OFFICES',
      signBg: '#0f172a',
      signFg: '#fde047',
      signFace: 'east',
      seed: 19,
    }),
    {
      x: -140,
      z: 102,
      w: 22,
      d: 44,
      h: 56.0,
      label: 'One Fifth Ave Tower',
      minimapColor: '#0284c7',
      brickPlaza: true,
    }
  );

  // 2. Ashley Terrace Tower (North-West flank at 111 N Ashley & W Huron behind North Main Row!)
  placeLandmark3D(
    buildDowntownMixedUseTower3D(makeLabelTexture, animated, {
      w: 14,
      d: 42,
      podiumH: 8.8,
      mainShaftH: 31.2,
      mainStories: 9,
      setbackH: 6.4,
      setbackStories: 2,
      podiumMat: collegiateBrickMat,
      shaftPrimaryMat: ARCH_MATS.zincPanel,
      shaftSecondaryMat: ARCH_MATS.precastWhite,
      mullionMat: ARCH_MATS.steelMullion,
      glassMat: ARCH_MATS.emeraldCurtainGlass,
      canopyFaces: ['west', 'south'],
      lobbyFace: 'west',
      balconyStyle: 'mixed',
      signTitle: 'ASHLEY TERRACE • 111 N ASHLEY',
      signSub: 'DOWNTOWN SKYLINE CONDOMINIUMS & RETAIL',
      signBg: '#0f172a',
      signFg: '#38bdf8',
      signFace: 'west',
      seed: 31,
    }),
    {
      x: -279.2,
      z: -168,
      w: 14,
      d: 42,
      h: 50.5,
      label: 'Ashley Terrace Tower',
      minimapColor: '#0ea5e9',
      plazaPad: 0.4,
      brickPlaza: true,
    }
  );

  // 3. South Ashley Commons Tower (South-West flank on S Ashley & W William behind Main St South-West Row!)
  placeLandmark3D(
    buildDowntownMixedUseTower3D(makeLabelTexture, animated, {
      w: 14,
      d: 44,
      podiumH: 8.4,
      mainShaftH: 28.0,
      mainStories: 8,
      setbackH: 6.2,
      setbackStories: 2,
      podiumMat: historicBrownBrickMat,
      shaftPrimaryMat: ARCH_MATS.charcoalMetal,
      shaftSecondaryMat: ARCH_MATS.limestone,
      mullionMat: ARCH_MATS.champagneMetal,
      glassMat: ARCH_MATS.darkGlass,
      canopyFaces: ['west', 'north'],
      lobbyFace: 'west',
      balconyStyle: 'corner_recessed',
      signTitle: '305 SOUTH ASHLEY TOWER',
      signSub: 'WEST MAIN & ASHLEY MIXED-USE LOFTS',
      signBg: '#1e293b',
      signFg: '#fcd34d',
      signFace: 'west',
      seed: 47,
    }),
    {
      x: -279.2,
      z: 102,
      w: 14,
      d: 44,
      h: 46.8,
      label: 'South Ashley Tower',
      minimapColor: '#38bdf8',
      plazaPad: 0.4,
      brickPlaza: true,
    }
  );

  add3DBuilding({
    x: -138, z: 192, w: 20, d: 46, h: 15.5,
    wallMat: historicBrownBrickMat,
    label: 'Packard Flatiron Lofts',
    signText: 'PACKARD & FIFTH LOFTS',
    signFace: 'east',
    hasStorefront: true,
    awningColor: 0x14532d,
    minimapColor: '#64748b',
  });

  // 14 Historic Multi-Storefront Rowblocks lining Main Street & Ashley Street (42 distinct 3D downtown townhouses & pubs!)
  const mainRowConfigs = [
    {
      x: -255, z: -170, w: 26, d: 52, h: 16.0, face: 'east', label: 'North Main Row',
      signs: [
        { text: 'ANN ARBOR DISTILLING', bg: '#1e293b', fg: '#fde047' },
        { text: 'SUMMIT FOUNDRY LOFTS', bg: '#450a0a', fg: '#fef08a' },
        { text: 'NORTH MAIN ROASTERY',  bg: '#064e3b', fg: '#ffffff' },
      ],
    },
    {
      x: -255, z: -75, w: 26, d: 52, h: 17.5, face: 'east', label: 'Main St North-West Row',
      signs: [
        { text: 'REAL SEAFOOD CO', bg: '#0f172a', fg: '#fde047' },
        { text: 'THE CHOP HOUSE',  bg: '#3b0764', fg: '#f0abfc' },
        { text: 'GRATZI RISTORANTE', bg: '#450a0a', fg: '#fef08a' },
      ],
    },
    {
      x: -182, z: -85, w: 26, d: 36, h: 17.5, face: 'west', label: 'Main St North-East Row',
      signs: [
        { text: 'PRETZEL BELL',      bg: '#00274c', fg: '#ffcb05' },
        { text: 'SWEETWATERS CAFE',  bg: '#14532d', fg: '#fef08a' },
        { text: "CONOR O'NEILL'S",   bg: '#064e3b', fg: '#fde047' },
      ],
    },
    {
      x: -255, z: 15, w: 26, d: 52, h: 17.5, face: 'east', label: 'Main St Mid-West Row',
      signs: [
        { text: 'THE BLIND PIG',   bg: '#450a0a', fg: '#fca5a5' },
        { text: '8 BALL SALOON',   bg: '#111827', fg: '#facc15' },
        { text: 'GRIZZLY PEAK',    bg: '#14532d', fg: '#fef08a' },
      ],
    },
    {
      x: -182, z: 15, w: 26, d: 52, h: 19.0, face: 'west', label: 'Main St Mid-East Row',
      signs: [
        { text: 'JOLLY PUMPKIN',   bg: '#431407', fg: '#fb923c' },
        { text: 'BLUE TRACTOR BBQ',bg: '#1e3a8a', fg: '#fde047' },
        { text: 'CAFE ZOLA',       bg: '#7c2d12', fg: '#fef3c7' },
      ],
    },
    {
      x: -255, z: 102, w: 26, d: 48, h: 16.5, face: 'east', label: 'Main St South-West Row',
      signs: [
        { text: 'MAIN ST BREWING', bg: '#00274c', fg: '#ffcb05' },
        { text: 'PALIO ROOFTOP',   bg: '#7f1d1d', fg: '#fde68a' },
        { text: 'SHALIMAR',        bg: '#312e81', fg: '#fcd34d' },
      ],
    },
    {
      x: -255, z: 192, w: 26, d: 52, h: 15.5, face: 'east', label: 'South Main Taproom Row',
      signs: [
        { text: 'WOLVERINE TAPROOM', bg: '#00274c', fg: '#ffcb05' },
        { text: 'EL HARISSA MARKET', bg: '#7c2d12', fg: '#fef08a' },
        { text: 'SOUTH MAIN BISTRO', bg: '#14532d', fg: '#ffffff' },
      ],
    },
    {
      x: -255, z: 302, w: 26, d: 60, h: 14.5, face: 'east', label: 'Stadium Main Tailgate Row',
      signs: [
        { text: 'STADIUM TAILGATE GRILL', bg: '#00274c', fg: '#ffcb05' },
        { text: 'VICTORS SPORTS PUB',     bg: '#1e3a8a', fg: '#fde047' },
        { text: 'ALLMENDINGER DELI',      bg: '#7f1d1d', fg: '#ffffff' },
      ],
    },
    {
      x: -255, z: 368, w: 26, d: 42, h: 13.5, face: 'east', label: 'Pioneer Corner Row',
      signs: [
        { text: 'BIG HOUSE OUTFITTERS', bg: '#00274c', fg: '#ffcb05' },
        { text: 'HOOVER & MAIN CAFE',   bg: '#431407', fg: '#fde68a' },
        { text: 'A2 ROASTERS',          bg: '#064e3b', fg: '#fef08a' },
      ],
    },
    // West side of Ashley Street (-332) facing East onto S/N Ashley St!
    {
      x: -332, z: -170, w: 22, d: 52, h: 14.5, face: 'east', label: 'Ashley North Row',
      signs: [
        { text: 'ARGUS FARM STOP',    bg: '#14532d', fg: '#fef08a' },
        { text: 'KINGSLEY BRICK MILL',bg: '#7c2d12', fg: '#ffffff' },
        { text: 'WEST SIDE BICYCLES', bg: '#0f172a', fg: '#38bdf8' },
      ],
    },
    {
      x: -332, z: -75, w: 22, d: 52, h: 16.0, face: 'east', label: 'Ashley Huron-Liberty Row',
      signs: [
        { text: 'THE EARLE WINE BAR',  bg: '#450a0a', fg: '#fde68a' },
        { text: 'FIRST ST WAREHOUSE',  bg: '#1e293b', fg: '#f8fafc' },
        { text: 'WEST HURON LOFTS',    bg: '#312e81', fg: '#fcd34d' },
      ],
    },
    {
      x: -332, z: 15, w: 22, d: 52, h: 15.5, face: 'east', label: 'Ashley Liberty-William Row',
      signs: [
        { text: 'BLANK SLATE CREAMERY',bg: '#0284c7', fg: '#ffffff' },
        { text: 'THE CIRC BAR',        bg: '#111827', fg: '#facc15' },
        { text: 'WEST LIBERTY LOFTS',  bg: '#7f1d1d', fg: '#fef08a' },
      ],
    },
    {
      x: -332, z: 102, w: 22, d: 46, h: 13.5, face: 'east', label: 'Washtenaw Dairy Ashley Row',
      signs: [
        { text: 'WASHTENAW DAIRY',      bg: '#7f1d1d', fg: '#ffffff' },
        { text: '602 ASHLEY DONUTS',    bg: '#1e3a8a', fg: '#fde047' },
        { text: 'OLD WEST SIDE MARKET', bg: '#14532d', fg: '#fef08a' },
      ],
    },
    {
      x: -332, z: 192, w: 22, d: 50, h: 14.0, face: 'east', label: 'Ashley Madison-Hoover Row',
      signs: [
        { text: 'HOMES BREWPUB ANNEX', bg: '#0f172a', fg: '#38bdf8' },
        { text: 'MADISON MILL LOFTS',  bg: '#7c2d12', fg: '#fde68a' },
        { text: 'HOOVER FOUNDRY',      bg: '#374151', fg: '#facc15' },
      ],
    },
  ];

  for (const b of mainRowConfigs) {
    const rowGroup = buildDowntownMainStreetRowblock({
      x: b.x, z: b.z, w: b.w, d: b.d, baseH: b.h,
      faceDir: b.face, signMaker: makeLabelTexture, signs: b.signs,
    });
    // buildDowntownMainStreetRowblock sets position internally; reset before placeLandmark3D
    rowGroup.position.set(0, 0, 0);
    placeLandmark3D(rowGroup, {
      x: b.x, z: b.z, w: b.w, d: b.d, h: b.h + 4,
      label: b.signs[0].text, minimapColor: '#64748b', brickPlaza: true,
    });
  }

  // 5. EXPANDED KERRYTOWN HISTORIC DISTRICT, FARMERS MARKET, GANDY DANCER DEPOT & MICHIGAN MEDICINE
  placeLandmark3D(buildZingermans3D(makeLabelTexture), {
    x: -168, z: -175, w: 20, d: 22, h: 16,
    label: "Zingerman's Deli", minimapColor: '#22c55e', brickPlaza: true,
  });
  colliders.push({
    minX: -158, maxX: -146, minZ: -182.5, maxZ: -165.5, height: 14, label: "Zingerman's Next Door Cafe",
  });

  placeLandmark3D(buildCaseysTavernLofts3D(makeLabelTexture), {
    x: -195, z: -182, w: 15, d: 27, h: 14,
    label: "Casey's Tavern", minimapColor: '#78350f', brickPlaza: true,
  });

  placeLandmark3D(buildHandsOnMuseumFirehouse3D(makeLabelTexture), {
    x: -184, z: -146, w: 28, d: 17, h: 26,
    label: 'Hands-On Museum', minimapColor: '#dc2626', brickPlaza: true,
  });

  placeLandmark3D(buildDetroitFillingStation3D(makeLabelTexture), {
    x: -134, z: -150, w: 15, d: 18, h: 10,
    label: 'Detroit St Filling Station', minimapColor: '#14b8a6', brickPlaza: true,
  });

  placeLandmark3D(buildKerrytownMarket3D(makeLabelTexture), {
    x: -55, z: -175, w: 40, d: 24, h: 24,
    label: 'Kerrytown Market & Shops', minimapColor: '#a16207', brickPlaza: true,
  });

  placeLandmark3D(buildKerrytownConcertHouse3D(makeLabelTexture), {
    x: -84, z: -146, w: 14, d: 16, h: 13,
    label: 'Kerrytown Concert House', minimapColor: '#fde68a',
  });

  placeLandmark3D(buildBraunCourtRow3D(makeLabelTexture), {
    x: -54, z: -145, w: 28, d: 15, h: 12,
    label: 'Braun Court & Miss Kim', minimapColor: '#d97706', brickPlaza: true,
  });

  add3DBuilding({
    x: -24, z: -166, w: 15, d: 42, h: 16.5,
    wallMat: collegiateBrickMat,
    label: 'Community High School',
    signText: 'COMMUNITY HIGH SCHOOL',
    signBg: '#00274c',
    signFg: '#ffcb05',
    signFace: 'east',
    roofType: 'flat_cornice',
    minimapColor: '#991b1b',
  });

  // ANN ARBOR AMTRAK STATION (325 Depot St) + P42 GENESIS TRAIN, GANDY DANCER & ARGO CANOE LIVERY!
  placeLandmark3D(buildAmtrakStation3D(makeLabelTexture), {
    x: -148, z: -245, w: 26, d: 11, h: 11,
    label: 'Ann Arbor Amtrak Station', minimapColor: '#2563eb', brickPlaza: true,
  });
  buildAmtrakLocomotiveTrain3D(worldGroup, makeLabelTexture);
  colliders.push({
    minX: -172, maxX: -128, minZ: -261.3, maxZ: -257.7, height: 6, label: 'Amtrak Wolverine Train',
  });

  placeLandmark3D(buildGandyDancerDepot3D(makeLabelTexture), {
    x: -24, z: -247, w: 32, d: 14, h: 19,
    label: 'The Gandy Dancer Depot', minimapColor: '#b45309', brickPlaza: true,
  });
  buildDepotRailroadScene3D(worldGroup, makeLabelTexture);
  colliders.push({
    minX: -34.5, maxX: -9.5, minZ: -261.3, maxZ: -257.7, height: 6, label: 'Wolverine Passenger Coach',
  });

  placeLandmark3D(buildArgoCanoeLivery3D(makeLabelTexture), {
    x: -196, z: -248, w: 22, d: 11, h: 10,
    label: 'Argo Canoe Livery', minimapColor: '#059669',
  });

  buildKerrytownMarketCourtyardDetails(worldGroup, makeLabelTexture, props, registerCircleCollider);

  // EXPANDED MICHIGAN MEDICINE MEDICAL CENTER COMPLEX!
  placeLandmark3D(buildMichiganMedicine3D(makeLabelTexture), {
    x: 165, z: -172, w: 56, d: 28, h: 37,
    label: 'Michigan Medicine Hospital', minimapColor: '#0284c7',
  });

  placeLandmark3D(buildMottChildrensHospital3D(makeLabelTexture), {
    x: 210, z: -172, w: 22, d: 32, h: 35,
    label: "Mott Children's Hospital", minimapColor: '#06b6d4',
  });

  placeLandmark3D(buildFrankelCvc3D(makeLabelTexture), {
    x: 86, z: -162, w: 28, d: 22, h: 24,
    label: 'Frankel Cardiovascular Ctr', minimapColor: '#0ea5e9',
  });

  placeLandmark3D(buildRogelCancerCenter3D(makeLabelTexture), {
    x: 64, z: -194, w: 44, d: 15.5, h: 27,
    label: 'Rogel Cancer Center', minimapColor: '#38bdf8',
  });

  placeLandmark3D(buildPowerCenter3D(makeLabelTexture), {
    x: 36, z: -152, w: 28, d: 16, h: 19,
    label: 'Power Center', minimapColor: '#475569',
  });

  placeLandmark3D(buildKahnPavilion3D(makeLabelTexture), {
    x: 146, z: -96, w: 19, d: 16, h: 31,
    label: 'Kahn Health Pavilion', minimapColor: '#d97706',
  });

  buildMedicalSkybridgeAndHeli3D(worldGroup, animated);

  add3DBuilding({
    x: 180, z: -75, w: 40, d: 26, h: 19.5,
    wallMat: collegiateBrickMat,
    label: 'Couzens Hall',
    signText: 'COUZENS HALL',
    signFace: 'south',
    roofType: 'gable_ew',
    hasDormers: true,
    minimapColor: '#9a3412',
  });

  add3DBuilding({
    x: 215, z: -75, w: 16, d: 28, h: 18.5,
    wallMat: collegiateBrickMat,
    label: 'School of Nursing & Alice Lloyd',
    signText: 'ALICE LLOYD • NURSING',
    signFace: 'east',
    roofType: 'flat_cornice',
    minimapColor: '#7f1d1d',
  });

  // 6. MAIZE 'N' SPRAY CUSTOM BODY SHOP
  const sp = MAIZE_N_SPRAY;
  const sprayMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.4, metalness: 0.35 });
  const sprayWallL = new THREE.Mesh(new THREE.BoxGeometry(3, 9.5, 18), collegiateBrickMat);
  sprayWallL.position.set(sp.x - 9, 4.75, sp.z);
  worldGroup.add(sprayWallL);
  const sprayWallR = new THREE.Mesh(new THREE.BoxGeometry(3, 9.5, 18), collegiateBrickMat);
  sprayWallR.position.set(sp.x + 9, 4.75, sp.z);
  worldGroup.add(sprayWallR);
  const sprayRoof = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 19), sprayMat);
  sprayRoof.position.set(sp.x, 10, sp.z);
  worldGroup.add(sprayRoof);

  const spraySignTex = makeLabelTexture("MAIZE 'N' SPRAY AUTO", {
    bg: '#00274c',
    fg: '#ffcb05',
    border: '#38bdf8',
    subText: 'RESPRAY • CLEAR WANTED STARS • REPAIR ($200)',
  });
  for (const face of [1, -1]) {
    const sMesh = new THREE.Mesh(new THREE.PlaneGeometry(20.5, 4.8), new THREE.MeshBasicMaterial({ map: spraySignTex }));
    sMesh.position.set(sp.x, 11.8, sp.z + face * 9.65);
    if (face === -1) sMesh.rotation.y = Math.PI;
    worldGroup.add(sMesh);
  }
  const sprayPad = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.8, 28),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  sprayPad.rotation.x = -Math.PI / 2;
  sprayPad.position.set(sp.x, 0.16, sp.z);
  worldGroup.add(sprayPad);
  colliders.push({ minX: sp.x - 10.5, maxX: sp.x - 7.5, minZ: sp.z - 9, maxZ: sp.z + 9, height: 10, label: 'Spray Wall' });
  colliders.push({ minX: sp.x + 7.5, maxX: sp.x + 10.5, minZ: sp.z - 9, maxZ: sp.z + 9, height: 10, label: 'Spray Wall' });
  mapBuildings.push({ x: sp.x, z: sp.z, w: 20, d: 18, color: '#38bdf8', label: "Maize 'n' Spray" });

  // 7. SOUTH CAMPUS — THE BIG HOUSE (HYBRID 3D + PHOTO-FACADE STADIUM BOWL, 2010 PRESS BOX TOWERS & BLOCK 'M' SCOREBOARDS) & CRISLER CENTER!
  const bh = BIG_HOUSE;
  worldGroup.add(buildMichiganStadium3D(bh, makeLabelTexture, animated));

  // Preserve exact bowl & drive-through tunnel colliders so vehicles, missions, stunts, and pickups stay 100% aligned
  for (const side of [-1, 1]) {
    colliders.push({
      minX: bh.x + (side < 0 ? -62 : 36),
      maxX: bh.x + (side < 0 ? -36 : 62),
      minZ: bh.z - 59,
      maxZ: bh.z + 59,
      height: 34,
      label: 'Michigan Stadium Bowl',
    });
  }
  for (const endDir of [-1, 1]) {
    const ez = bh.z + endDir * 56;
    for (const wingSide of [-1, 1]) {
      const wx = bh.x + wingSide * 29;
      colliders.push({
        minX: wx - 17,
        maxX: wx + 17,
        minZ: ez - 7,
        maxZ: ez + 7,
        height: 22,
        label: 'Big House Tunnel Wall',
      });
    }
  }
  mapBuildings.push({ x: bh.x, z: bh.z, w: 120, d: 124, color: '#1d4ed8', label: 'The Big House' });

  // CRISLER CENTER — 3D Brick Pier Concourse, Precast Clerestory Pillars, Dark-Slate Ribbed Dome & 3D Glass Entry Pavilion!
  const crislerX = -42;
  const crislerZ = 328;
  const crislerGroup = new THREE.Group();
  crislerGroup.position.set(crislerX, 0, crislerZ);
  worldGroup.add(crislerGroup);

  const crislerInnerNavy = new THREE.Mesh(new THREE.CylinderGeometry(24.2, 24.8, 7.6, 32), sprayMat);
  crislerInnerNavy.position.y = 3.8;
  crislerGroup.add(crislerInnerNavy);

  for (let i = 0; i < 20; i++) {
    const ang = (i / 20) * Math.PI * 2;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 8.0, 2.2), collegiateBrickMat);
    pier.position.set(Math.cos(ang) * 24.4, 4.0, Math.sin(ang) * 24.4);
    pier.rotation.y = -ang;
    pier.castShadow = true;
    crislerGroup.add(pier);

    const upperFin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.2, 1.4), ARCH_MATS.precastWhite);
    upperFin.position.set(Math.cos(ang) * 20.8, 10.2, Math.sin(ang) * 20.8);
    upperFin.rotation.y = -ang;
    crislerGroup.add(upperFin);
  }

  const concourseRoof = new THREE.Mesh(new THREE.CylinderGeometry(25.2, 25.4, 0.7, 32), ARCH_MATS.limestoneLight);
  concourseRoof.position.y = 8.0;
  const crislerCollar = new THREE.Mesh(new THREE.CylinderGeometry(21.6, 21.8, 2.8, 36), ARCH_MATS.precastWhite);
  crislerCollar.position.y = 12.2;
  const crislerDome = new THREE.Mesh(
    new THREE.SphereGeometry(21.7, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    ARCH_MATS.slateRoof
  );
  crislerDome.scale.set(1, 0.42, 1);
  crislerDome.position.y = 13.5;
  crislerDome.castShadow = true;
  crislerDome.receiveShadow = true;
  const crislerCap = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.8, 0.9, 20),
    ARCH_MATS.precastWhite
  );
  crislerCap.position.y = 22.3;
  crislerGroup.add(concourseRoof, crislerCollar, crislerDome, crislerCap);

  const crislerLobby = build3DArchitecturalWing({
    w: 18, d: 7.5, h: 8.2,
    wallMat: collegiateBrickMat,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    baysX: 5, baysZ: 2, stories: 2,
    groundHeight: 0.4,
    roofType: 'flat_cornice',
  });
  crislerLobby.position.set(0, 0, -23.0);
  crislerGroup.add(crislerLobby);

  colliders.push({
    minX: crislerX - 23, maxX: crislerX + 23,
    minZ: crislerZ - 24, maxZ: crislerZ + 23,
    height: 22, label: 'Crisler Center',
  });
  mapBuildings.push({ x: crislerX, z: crislerZ, w: 46, d: 46, color: '#eab308', label: 'Crisler Center' });

  // 7B. SOUTH SIDE EXPANSION — UM GOLF COURSE, EISENHOWER & BRIARWOOD MALL, RESERVED I-94 CORRIDOR, ARB AIRPORT & COSTCO!
  // (1) UM Golf Course (South & Southwest across from The Big House)
  buildUmGolfCourseGrounds3D(worldGroup, makeLabelTexture, animated, props, registerCircleCollider);
  placeLandmark3D(buildUmGolfClubhouse3D(makeLabelTexture), {
    x: -260, z: 460, w: 28, d: 18, h: 12,
    label: 'UM Golf Course Clubhouse', minimapColor: '#15803d', brickPlaza: true,
  });

  // (2) Eisenhower Pkwy, Briarwood Mall Ring Road & Parking Lots, plus East Eisenhower / Boardwalk & Buhr Park!
  buildBriarwoodParkingAndRingRoad3D(worldGroup, makeLabelTexture, props, registerCircleCollider);
  placeLandmark3D(buildBriarwoodMall3D(makeLabelTexture), {
    x: -150, z: 710, w: 148, d: 54, h: 15,
    label: 'Briarwood Mall', minimapColor: '#0284c7', plazaPad: 3.5,
  });

  // East-of-Briarwood Paved Lots, Looped Access Drives, Medians & Light Poles
  buildEastEisenhowerGrounds3D(worldGroup, makeLabelTexture, props, animated, registerCircleCollider);

  // Revel & Roll (Colonial Lanes) — Bowling Alley & Arcade just east of Briarwood Mall
  placeLandmark3D(buildRevelAndRoll3D(makeLabelTexture, animated), {
    x: 56, z: 651, w: 46, d: 22, h: 11,
    label: 'Revel & Roll (Colonial Lanes)', minimapColor: '#ec4899', plazaPad: 2.2,
  });

  // Upgraded Kensington / Sheraton-style Hotel (exact preserved 44x22 footprint!)
  placeLandmark3D(buildEastEisenhowerHotel3D(makeLabelTexture, animated), {
    x: 60, z: 708, w: 44, d: 22, h: 21,
    label: 'The Kensington Hotel', minimapColor: '#64748b',
  });

  // Eisenhower / Boardwalk Mid-Rise Glass & Brick Office Cluster (3 buildings, preserving Boardwalk Tech Plaza footprint)
  placeLandmark3D(buildEisenhowerOfficeBuilding3D(makeLabelTexture, {
    w: 46, d: 24, h: 18.0, stories: 4,
    wallMat: ARCH_MATS.precastWhite,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    title: 'BOARDWALK TECH PLAZA',
    subText: 'EISENHOWER & BOARDWALK COMMERCE PARK',
    signFace: 'north',
    signBg: '#0f172a',
    signFg: '#38bdf8',
    accentColor: 0x0f172a,
  }), {
    x: 180, z: 685, w: 46, d: 24, h: 18,
    label: 'Boardwalk Tech Plaza', minimapColor: '#475569', plazaPad: 2.6,
  });

  placeLandmark3D(buildEisenhowerOfficeBuilding3D(makeLabelTexture, {
    w: 48, d: 20, h: 16.5, stories: 4,
    wallMat: collegiateBrickMat,
    trimMat: ARCH_MATS.limestoneLight,
    glassMat: ARCH_MATS.darkGlass,
    title: 'VICTORS WAY CORPORATE CTR',
    subText: 'STATE ST & EISENHOWER EXECUTIVE OFFICES',
    signFace: 'north',
    signBg: '#00274c',
    signFg: '#ffcb05',
    accentColor: 0x1e293b,
  }), {
    x: 60, z: 771, w: 48, d: 20, h: 17,
    label: 'Victors Way Corporate Ctr', minimapColor: '#7c2d12', plazaPad: 2.2,
  });

  placeLandmark3D(buildEisenhowerOfficeBuilding3D(makeLabelTexture, {
    w: 50, d: 20, h: 20.5, stories: 5,
    wallMat: ARCH_MATS.charcoalMetal,
    trimMat: ARCH_MATS.steelMullion,
    glassMat: ARCH_MATS.blueCurtainGlass,
    title: 'BOARDWALK COMMONS',
    subText: 'MID-RISE GLASS & BRICK OFFICE SUITES',
    signFace: 'north',
    signBg: '#0f172a',
    signFg: '#fde047',
    accentColor: 0x334155,
  }), {
    x: 180, z: 771, w: 50, d: 20, h: 21,
    label: 'Boardwalk Commons', minimapColor: '#334155', plazaPad: 2.2,
  });

  // Buhr Park (Northeast of Eisenhower/Boardwalk, bridging toward Burns Park via Packard / Stone School Rd)
  buildBuhrParkGrounds3D(worldGroup, makeLabelTexture, props, registerCircleCollider);
  placeLandmark3D(buildBuhrParkPavilion3D(makeLabelTexture, animated), {
    x: 284, z: 662, w: 34, d: 22, h: 11,
    label: 'Buhr Park Ice Arena & Pool', minimapColor: '#16a34a', plazaPad: 2.0,
  });

  // (3) Reserved Future Highway Corridor (I-94 / Ring Highway, Z = 822..928 — zero buildings or tall landmarks!)
  buildHighwayCorridorRightOfWay3D(worldGroup, makeLabelTexture, colliders);

  // (4) Ann Arbor Municipal Airport (ARB) — 700m Drivable Runway 06/24, Taxiways, Terminal, Control Tower, Hangars & Prop Planes!
  buildArbAirfieldRunwayAndTarmac3D(worldGroup, makeLabelTexture);
  mapBuildings.push({ x: 0, z: 1140, w: 670, d: 30, color: '#334155', label: 'ARB Runway 06/24' });

  placeLandmark3D(buildArbAirportTerminal3D(makeLabelTexture), {
    x: -27, z: 1054, w: 40, d: 17, h: 10,
    label: 'Ann Arbor Municipal Airport (ARB)', minimapColor: '#0284c7', plazaPad: 2.5,
  });

  placeLandmark3D(buildArbControlTower3D(makeLabelTexture, animated), {
    x: 8, z: 1054, w: 11, d: 11, h: 29,
    label: 'ARB Control Tower', minimapColor: '#38bdf8', plazaPad: 2.0,
  });

  placeLandmark3D(buildArbHangar3D(makeLabelTexture, {
    w: 40, d: 18, h: 10.5, title: 'SOLO AVIATION HANGAR', accentHex: 0x00274c,
  }), {
    x: -212, z: 1054, w: 40, d: 18, h: 10.5,
    label: 'Solo Aviation Hangar', minimapColor: '#64748b', plazaPad: 2.0,
  });

  placeLandmark3D(buildArbHangar3D(makeLabelTexture, {
    w: 36, d: 18, h: 10.0, title: 'MICHIGAN FLYERS • KARB', accentHex: 0x1d4ed8,
  }), {
    x: -152, z: 1054, w: 36, d: 18, h: 10.0,
    label: 'Michigan Flyers Hangar', minimapColor: '#64748b', plazaPad: 2.0,
  });

  placeLandmark3D(buildArbHangar3D(makeLabelTexture, {
    w: 34, d: 18, h: 11.0, title: 'ARB EXECUTIVE CHARTER', accentHex: 0x0f172a,
  }), {
    x: 66, z: 1054, w: 34, d: 18, h: 11.0,
    label: 'ARB Charter Hangar', minimapColor: '#64748b', plazaPad: 2.0,
  });

  // Static Parked Prop-Planes on ARB Tarmac Apron (clear of tarmac gates, Taxiway Alpha, and Runway 06/24)
  const parkedPlanes = [
    { x: -212, z: 1078, rotY: 0.12,  opts: { bodyHex: 0xf8fafc, accentHex: 0x00274c, stripeHex: 0xffcb05, twinEngine: false } },
    { x: -152, z: 1078, rotY: -0.14, opts: { bodyHex: 0xf8fafc, accentHex: 0x991b1b, stripeHex: 0xfacc15, twinEngine: false } },
    { x: 66,   z: 1078, rotY: -0.08, opts: { bodyHex: 0xe2e8f0, accentHex: 0x1e3a8a, stripeHex: 0x38bdf8, twinEngine: true } },
  ];
  for (const pp of parkedPlanes) {
    const planeMesh = buildParkedPropPlane3D(pp.opts);
    planeMesh.position.set(pp.x, 0.085, pp.z);
    planeMesh.rotation.y = pp.rotY;
    worldGroup.add(planeMesh);
    colliders.push({
      minX: pp.x - 5.2,
      maxX: pp.x + 5.2,
      minZ: pp.z - 4.0,
      maxZ: pp.z + 4.2,
      height: 4.2,
      label: 'Parked Prop Aircraft',
    });
  }

  // (5) Costco Wholesale Warehouse & Drive-Through Gas Station Island (771 Airport Blvd)
  buildCostcoParkingLot3D(worldGroup, props);
  placeLandmark3D(buildCostcoWarehouse3D(makeLabelTexture), {
    x: 286, z: 1012, w: 94, d: 54, h: 13,
    label: 'Costco Wholesale', minimapColor: '#dc2626', plazaPad: 3.0,
  });

  placeLandmark3D(buildCostcoGasStation3D(makeLabelTexture), {
    x: 164, z: 980, w: 24, d: 16, h: 7,
    label: 'Costco Gas Station', minimapColor: '#ef4444', plazaPad: 0, collide: false,
  });
  for (const pumpOffset of [-6.5, 0, 6.5]) {
    colliders.push({
      minX: 164 + pumpOffset - 0.85,
      maxX: 164 + pumpOffset + 0.85,
      minZ: 974.6,
      maxZ: 985.4,
      height: 6.2,
      label: 'Costco Fuel Island',
    });
  }

  // 8. NORTH CAMPUS — MULTI-BLOCK GERSTACKER GROVE QUAD, LURIE BELL TOWER, BEYSTER / EECS & SURROUNDING LANDMARKS!
  buildGerstackerGroveQuad3D({
    worldGroup,
    colliders,
    animated,
    makeSign: makeLabelTexture,
    addTree,
    props,
    registerCircleCollider,
  });

  // Focal Centerpiece of Gerstacker Grove
  placeLandmark3D(buildLurieTower3D(makeLabelTexture, animated), {
    x: 32, z: -460, w: 10.5, d: 12.0, h: 56,
    label: 'Lurie Bell Tower', minimapColor: '#facc15', plazaPad: 0,
  });

  // South / Southwest Edge Facing the Quad: Duderstadt Center ("The Dude") & Pierpont Commons
  const duderstadtWrap = new THREE.Group();
  const duderstadtInner = buildDuderstadt3D(makeLabelTexture);
  duderstadtInner.rotation.y = Math.PI;
  duderstadtWrap.add(duderstadtInner);
  placeLandmark3D(duderstadtWrap, {
    x: 6, z: -412, w: 38, d: 26, h: 21,
    label: 'Duderstadt Center', minimapColor: '#c2410c', plazaPad: 2.6,
  });

  placeLandmark3D(buildPierpontCommons3D(makeLabelTexture), {
    x: -56, z: -412, w: 34, d: 22, h: 15.5,
    label: 'Pierpont Commons', minimapColor: '#9a3412', plazaPad: 2.6, brickPlaza: true,
  });

  // West / Northwest Edge Facing the Quad: Stamps School of Art & Design + Taubman College of Architecture
  const stampsWrap = new THREE.Group();
  const stampsInner = buildStampsAndTaubman3D(makeLabelTexture);
  stampsInner.rotation.y = Math.PI / 2;
  stampsWrap.add(stampsInner);
  placeLandmark3D(stampsWrap, {
    x: -68, z: -492, w: 22, d: 42, h: 17,
    label: 'Stamps Art & Taubman Arch', minimapColor: '#64748b', plazaPad: 2.6,
  });
  registerCircleCollider(-55, -478, 0.65, 'Stamps Courtyard Sculpture', { height: 4.5, kind: 'statue' });

  // North / Northeast Edge Facing the Quad: Beyster (BBB / EECS procedural 3D mesh) & G.G. Brown MechE
  placeLandmark3D(buildBeysterEecs3D(makeLabelTexture), {
    x: 34, z: -538, w: 44, d: 26, h: 24,
    label: 'BBB / EECS Building', minimapColor: '#ea580c', plazaPad: 2.8,
  });
  colliders.push({
    minX: 12.5, maxX: 30.5, minZ: -561.0, maxZ: -551.0, height: 24, label: 'BBB / EECS North Wing',
  });
  colliders.push({
    minX: 39.7, maxX: 51.3, minZ: -525.0, maxZ: -520.2, height: 22, label: 'BBB / EECS Glass Atrium',
  });

  placeLandmark3D(buildGgBrownMechE3D(makeLabelTexture), {
    x: 110, z: -536, w: 42, d: 24, h: 20,
    label: 'G.G. Brown MechE', minimapColor: '#c2410c', plazaPad: 2.6,
  });

  // East Engineering Block (West of Huron Pkwy, between Beal Ave, Hubbard Rd & Hayward St): FXB Aerospace + Ford Robotics!
  add3DBuilding({
    x: 201, z: -536, w: 36, d: 22, h: 18.5,
    wallMat: ARCH_MATS.precastWhite,
    glassMat: ARCH_MATS.blueCurtainGlass,
    label: 'FXB Aerospace',
    signText: 'FXB AEROSPACE ENGINEERING',
    signFace: 'south',
    minimapColor: '#0369a1',
  });

  placeLandmark3D(buildFordRobotics3D(makeLabelTexture), {
    x: 266, z: -536, w: 32, d: 22, h: 21,
    label: 'Ford Robotics Bldg', minimapColor: '#0284c7',
  });

  // NCRC Research Complex (2800 Plymouth Rd — West of Huron Pkwy, sharing the Plymouth-Baxter-Huron Pkwy block with UMTRI!)
  placeLandmark3D(buildNcrcComplex3D(makeLabelTexture), {
    x: 320, z: -678, w: 42, d: 22, h: 18,
    label: 'NCRC Research Complex', minimapColor: '#0369a1',
  });

  // Coherently Outside Core Quad: NCRB (Block North of Bursley), Bursley Hall (Broadway Loop), Earl V. Moore Music & Pond
  placeLandmark3D(buildNcrbComplex3D(makeLabelTexture, { addTree, animated }), {
    x: -157.5, z: -650.0, w: 66.0, d: 100.0, h: 16.0,
    label: '', minimapColor: '#166534', plazaPad: 0, collide: false,
  });
  // Solid multi-volume NCRB building colliders (keeping outdoor basketball/tennis courts, rec turf, walkways & student lot walkable/drivable!)
  colliders.push(
    { minX: -185.5, maxX: -163.9, minZ: -688.0, maxZ: -662.0, height: 18.5, label: 'NCRB Gym & Fieldhouse Wing' },
    { minX: -164.1, maxX: -148.9, minZ: -686.6, maxZ: -661.0, height: 16.5, label: 'NCRB Glazed Entry & Cardio Atrium' },
    { minX: -148.9, maxX: -128.9, minZ: -687.2, maxZ: -662.8, height: 16.0, label: 'NCRB Natatorium & Pool Wing' }
  );
  // Crisp NCRB site-plan footprints on radar & [M] GPS map (main recreation center, outdoor basketball/tennis courts & rec turf)
  mapBuildings.push(
    { x: -157.2, z: -674.5, w: 56.6, d: 26.8, color: '#9a3412', label: 'NCRB Recreation Bldg' },
    { x: -172.7, z: -642.5, w: 29.0, d: 25.4, color: '#1d5b8c', label: '' },
    { x: -140.7, z: -642.5, w: 25.4, d: 25.4, color: '#15803d', label: '' }
  );

  placeLandmark3D(buildBursleyHall3D(makeLabelTexture), {
    x: -158, z: -542, w: 40, d: 24, h: 19,
    label: 'Bursley Hall', minimapColor: '#b45309',
  });

  placeLandmark3D(buildEarlVMooreMusic3D(makeLabelTexture), {
    x: -158, z: -442, w: 34, d: 15, h: 16,
    label: 'Moore School of Music', minimapColor: '#7c2d12', plazaPad: 2.4,
  });
  buildNorthCampusMusicPond3D(worldGroup);

  // Huron High School (2727 Fuller Rd — Authentic Multi-Wing Brick High School, Athletic Track/Field, Tennis Courts & Bus Loop)
  placeLandmark3D(buildHuronHighSchool3D(makeLabelTexture, { addTree, animated, registerCircleCollider }), {
    x: 201, z: -432.5, w: 50.6, d: 77.4, h: 14.5,
    label: 'Huron High School', minimapColor: '#166534', plazaPad: 0, collide: false,
  });
  // Solid building & bleacher colliders (keeping athletic track/turf field, tennis courts, plaza & bus loop walkable/drivable!)
  colliders.push(
    { minX: 177.7, maxX: 190.7, minZ: -442.6, maxZ: -421.2, height: 11.5, label: 'Huron High West Academic Wing' },
    { minX: 190.0, maxX: 209.6, minZ: -442.6, maxZ: -432.8, height: 11.5, label: 'Huron High Academic Spine' },
    { minX: 193.1, maxX: 206.5, minZ: -433.0, maxZ: -427.4, height: 10.5, label: 'Huron High Main Atrium' },
    { minX: 209.2, maxX: 224.4, minZ: -442.6, maxZ: -421.2, height: 15.5, label: 'Huron High Gym & Auditorium' },
    { minX: 185.5, maxX: 200.1, minZ: -470.1, maxZ: -466.5, height: 6.2,  label: 'Huron High Bleachers & Press Box' }
  );
  // Crisp campus site-plan footprints on radar & [M] GPS map (buildings, track/turf field, bleachers & tennis courts)
  mapBuildings.push(
    { x: 184.2, z: -431.9, w: 13.0, d: 21.4, color: '#9a3412', label: '' },
    { x: 199.8, z: -437.7, w: 19.6, d: 9.8,  color: '#9a3412', label: '' },
    { x: 199.8, z: -430.2, w: 13.4, d: 5.6,  color: '#14532d', label: '' },
    { x: 216.8, z: -431.9, w: 15.2, d: 21.4, color: '#7c2d12', label: '' },
    { x: 192.8, z: -455.3, w: 32.4, d: 20.0, color: '#a43e30', label: '' },
    { x: 192.8, z: -455.3, w: 26.8, d: 14.4, color: '#15803d', label: '' },
    { x: 192.8, z: -468.3, w: 14.6, d: 3.6,  color: '#64748b', label: '' },
    { x: 218.2, z: -457.3, w: 15.0, d: 24.4, color: '#23608f', label: '' }
  );

  // North of Huron Riverfront (West -> East): Mitchell Field, Huron Towers, Gallup Park
  const mitchellField = buildMitchellField3D(makeLabelTexture, {
    props,
    registerCircleCollider,
    originX: -38,
    originZ: -350.5,
  });
  mitchellField.position.set(-38, 0, -350.5);
  worldGroup.add(mitchellField);
  mapBuildings.push({ x: -38, z: -350.5, w: 84, d: 28, color: '#15803d', label: 'Mitchell Field' });

  placeLandmark3D(buildHuronTowers3D(makeLabelTexture), {
    x: 78, z: -351, w: 50, d: 16, h: 46,
    label: 'Huron Towers', minimapColor: '#e2e8f0',
  });

  const gallupPark = buildGallupPark3D(makeLabelTexture, addTree, {
    props,
    registerCircleCollider,
    originX: 168,
    originZ: -350.5,
  });
  gallupPark.position.set(168, 0, -350.5);
  worldGroup.add(gallupPark);
  mapBuildings.push({ x: 168, z: -350.5, w: 96, d: 28, color: '#166534', label: 'Gallup Park' });

  // 8B. NORTH CAMPUS & PLYMOUTH RD EXPANSION — MCITY, UMTRI, KELLOGG EYE CENTER, NORTHWOOD I–V & PLYMOUTH RD CORRIDOR!
  buildNorthCampusExpansion3D({
    worldGroup,
    placeLandmark3D,
    colliders,
    mapBuildings,
    props,
    animated,
    makeLabelTexture,
    addTree,
    registerCircleCollider,
  });

  // Paved commuter & event parking lot pads + batched white stall striping for ARB Airport, Crisler & North Campus
  buildAdditionalParkingLotPads3D(worldGroup);

  // 9. DECIDUOUS TREES (MICHIGAN OAKS & AUTUMN MAPLES — BATCHED VIA INSTANCEDMESH FOR 5 DRAW CALLS TOTAL!)

  const diagTrees = [
    [42, 22], [80, 22], [42, 92], [80, 92], [40, 58], [82, 58],
    [104, -46], [-15, 76], [104, 175], [-18, 175],
    [-148, -168], [-93, -161], [-36, -157], [-148, -242],
  ];
  for (const [tx, tz] of diagTrees) addTree(tx, tz, 1.15);

  // EXPANDED NICHOLS ARBORETUM ("THE ARB") — PEONY GARDEN, TRAILS, HILLS, AMPHITHEATER & FOREST!
  buildNicholsArboretumExpansion3D(worldGroup, makeLabelTexture, registerCircleCollider);

  for (let tx = 265; tx <= 418; tx += 22) {
    for (let tz = -225; tz <= 214; tz += 24) {
      if (Math.hypot(tx - 295, tz - 45) < 28) continue;   // Arb Overlook Gazebo
      if (Math.hypot(tx - 282, tz - (-72)) < 30) continue; // Peony Garden
      if (Math.hypot(tx - 348, tz - 122) < 32) continue;   // Dow Prairie & Amphitheater
      addTree(tx + ((tz % 7) - 3), tz + ((tx % 5) - 2), 1.25);
    }
  }

  // Arb Overlook Stone Pavilion at (298, 45)
  const gazebo = new THREE.Mesh(new THREE.CylinderGeometry(9.2, 9.6, 0.7, 8), ARCH_MATS.limestoneLight);
  gazebo.position.set(298, 0.35, 45);
  worldGroup.add(gazebo);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const colX = 298 + Math.cos(ang) * 7.8;
    const colZ = 45 + Math.sin(ang) * 7.8;
    const pCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 8), ARCH_MATS.limestoneLight);
    pCol.position.set(colX, 3.0, colZ);
    worldGroup.add(pCol);
    registerCircleCollider(colX, colZ, 0.40, 'Arb Gazebo Column', { height: 6.0, kind: 'pillar' });
  }
  const gazRoof = new THREE.Mesh(new THREE.ConeGeometry(10.8, 4.6, 8), ARCH_MATS.copperPatina);
  gazRoof.position.set(298, 7.8, 45);
  worldGroup.add(gazRoof);

  for (let tx = -260; tx <= 400; tx += 36) {
    if (Math.abs(tx - (-110)) < 22 || Math.abs(tx - 240) < 22) continue;
    const skipNorthBank = (tx > -68 && tx < 40) || (tx > 258 && tx < 328);
    if (!skipNorthBank) addTree(tx, RIVER_Z - 44, 1.1);
    const skipSouthBank = (tx > -46 && tx < 10) || (tx > 316 && tx < 340);
    if (!skipSouthBank) addTree(tx, RIVER_Z + 44, 1.1);
  }

  // Flush all deciduous trees into 1 trunk InstancedMesh + 4 canopy-color InstancedMeshes (636 meshes -> 5!)
  if (treeInstances.length > 0) {
    const unitTrunkGeo = new THREE.CylinderGeometry(0.32, 0.5, 3.8, 7);
    const unitCrownGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const trunkInst = new THREE.InstancedMesh(unitTrunkGeo, trunkMat, treeInstances.length);
    trunkInst.castShadow = false;
    trunkInst.receiveShadow = false;

    const canopyBuckets = canopyMats.map(() => []);
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();

    for (let i = 0; i < treeInstances.length; i++) {
      const t = treeInstances[i];
      pos.set(t.tx, t.baseY + 1.9 * t.scale, t.tz);
      scl.set(t.scale, t.scale, t.scale);
      mat4.compose(pos, quat, scl);
      trunkInst.setMatrixAt(i, mat4);

      const b = canopyBuckets[t.matIdx];
      b.push([t.tx, t.baseY + 5.1 * t.scale, t.tz, 2.55 * t.scale]);
      b.push([t.tx + 1.2 * t.scale, t.baseY + 4.4 * t.scale, t.tz + 0.7 * t.scale, 1.75 * t.scale]);
      b.push([t.tx - 1.1 * t.scale, t.baseY + 4.6 * t.scale, t.tz - 0.8 * t.scale, 1.65 * t.scale]);
    }
    if (trunkInst.instanceMatrix) trunkInst.instanceMatrix.needsUpdate = true;
    if (typeof trunkInst.computeBoundingSphere === 'function') trunkInst.computeBoundingSphere();
    else trunkInst.frustumCulled = false;
    worldGroup.add(trunkInst);

    for (let c = 0; c < canopyMats.length; c++) {
      const list = canopyBuckets[c];
      if (!list.length) continue;
      const inst = new THREE.InstancedMesh(unitCrownGeo, canopyMats[c], list.length);
      inst.castShadow = false;
      inst.receiveShadow = false;
      for (let k = 0; k < list.length; k++) {
        const [cx, cy, cz, cr] = list[k];
        pos.set(cx, cy, cz);
        scl.set(cr, cr, cr);
        mat4.compose(pos, quat, scl);
        inst.setMatrixAt(k, mat4);
      }
      if (inst.instanceMatrix) inst.instanceMatrix.needsUpdate = true;
      if (typeof inst.computeBoundingSphere === 'function') inst.computeBoundingSphere();
      else inst.frustumCulled = false;
      worldGroup.add(inst);
    }
  }

  // 10. 18 UNIQUE STUNT JUMP RAMPS ACROSS ANN ARBOR (With GTA Slow-Motion Cinematic Camera!)
  const rampMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.32, metalness: 0.45 });
  const chevronMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  function addStuntRamp(id, x, z, dirX, dirZ, label, boostVy = 18.8) {
    const group = new THREE.Group();
    const wedge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.85, 9.6), rampMat);
    wedge.rotation.x = -0.25;
    wedge.position.y = 0.72;
    group.add(wedge);
    for (const sx of [-3.5, 3.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.25, 9.6), sprayMat);
      rail.rotation.x = -0.25;
      rail.position.set(sx, 0.92, 0);
      group.add(rail);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.14, 0.7), chevronMat);
    strip.position.set(0, 1.88, 4.1);
    group.add(strip);

    const baseY = getSurfaceElevation(x, z);
    group.position.set(x, baseY, z);
    group.rotation.y = Math.atan2(dirX, dirZ);
    worldGroup.add(group);

    ramps.push({ id, x, z, radius: 5.5, dirX, dirZ, boostVy, label });
  }

  for (const [id, rx, rz, dirX, dirZ, label, boostVy] of STUNT_RAMP_SPECS) {
    addStuntRamp(id, rx, rz, dirX, dirZ, label, boostVy);
  }

  // 10B. HEAVY PROTECTIVE GRANITE/IRON PLAZA BOLLARDS (Solid Tier-1 Circle Colliders, Batched InstancedMesh!)
  const bollardCoords = [
    // The Diag pedestrian entrances & Block M plaza corners (clear of stunt_1 at 60,68 and missions)
    [35.5, 53.5], [35.5, 62.5], [84.5, 53.5], [84.5, 62.5],
    [55.5, 16.0], [64.5, 16.0], [55.5, 100.0], [64.5, 100.0],
    // State St / Michigan Union & Nickels Arcade sidewalk corners
    [-12.2, 69.0], [-12.2, 118.0], [12.2, 69.0], [12.2, 118.0],
    // North Campus Gerstacker Grove / Lurie Carillon Plaza perimeter bollards
    [22.0, -472.0], [42.0, -472.0], [22.0, -448.0], [42.0, -448.0],
    // Downtown Main St & Liberty/William promenade bollards
    [-207.8, -19.0], [-232.2, -19.0], [-207.8, 49.0], [-232.2, 49.0],
  ];
  const validBollards = [];
  for (const [bx, bz] of bollardCoords) {
    if (registerCircleCollider(bx, bz, 0.36, 'Granite Bollard', { height: 1.3, kind: 'bollard' })) {
      validBollards.push([bx, bz]);
    }
  }
  if (validBollards.length > 0) {
    const bolGeo = new THREE.CylinderGeometry(0.18, 0.22, 1.05, 8);
    const bolInst = new THREE.InstancedMesh(bolGeo, ARCH_MATS.graniteDark, validBollards.length);
    bolInst.castShadow = false;
    bolInst.receiveShadow = true;
    const bPos = new THREE.Vector3();
    const bQuat = new THREE.Quaternion();
    const bScl = new THREE.Vector3(1, 1, 1);
    const bMat = new THREE.Matrix4();
    for (let i = 0; i < validBollards.length; i++) {
      const [bx, bz] = validBollards[i];
      bPos.set(bx, 0.54, bz);
      bMat.compose(bPos, bQuat, bScl);
      bolInst.setMatrixAt(i, bMat);
    }
    if (bolInst.instanceMatrix) bolInst.instanceMatrix.needsUpdate = true;
    if (typeof bolInst.computeBoundingSphere === 'function') bolInst.computeBoundingSphere();
    else bolInst.frustumCulled = false;
    worldGroup.add(bolInst);
  }

  // 11. DESTRUCTIBLE STREETLIGHTS, FIRE HYDRANTS, TRASH CANS, MAILBOXES & TRAFFIC CONES/BARRELS
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff5a00, roughness: 0.55 });
  const barrelWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const hydrantMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.35 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.32 });
  const trashMat = new THREE.MeshStandardMaterial({ color: 0x14532d, metalness: 0.45, roughness: 0.5 });
  const trashLidMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.55, roughness: 0.45 });
  const uspsBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.45, roughness: 0.38 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5cc,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  // Shared lightweight geometries for knockable street furniture
  const sharedLampPoleGeo = new THREE.CylinderGeometry(0.14, 0.22, 6.8, 8);
  const sharedLampArmGeo = new THREE.BoxGeometry(1.7, 0.14, 0.14);
  const sharedLampFixGeo = new THREE.BoxGeometry(0.65, 0.16, 0.34);
  const sharedHydrantBodyGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.95, 8);
  const sharedHydrantCapGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const sharedConeGeo = new THREE.ConeGeometry(0.5, 1.3, 8);
  const sharedBarrelGeo = new THREE.CylinderGeometry(0.32, 0.36, 1.05, 10);
  const sharedBarrelStripeGeo = new THREE.CylinderGeometry(0.34, 0.35, 0.24, 10);
  const sharedTrashBodyGeo = new THREE.CylinderGeometry(0.30, 0.26, 0.92, 8);
  const sharedTrashLidGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.12, 8);
  const sharedMailboxBodyGeo = new THREE.BoxGeometry(0.56, 1.05, 0.52);
  const sharedMailboxTopGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.56, 8);

  function addProp(x, z, kind, baseY = SIDEWALK_HEIGHT) {
    const g = new THREE.Group();
    let radius = 0.45;
    let sfx = 'clang';
    let speedMult = 0.94;
    let height = 2.0;

    if (kind === 'lamp') {
      const pole = new THREE.Mesh(sharedLampPoleGeo, poleMat);
      pole.position.y = 3.4;
      g.add(pole);
      const arm = new THREE.Mesh(sharedLampArmGeo, poleMat);
      arm.position.set(-0.75, 6.75, 0);
      g.add(arm);
      const fixture = new THREE.Mesh(sharedLampFixGeo, bulbMat);
      fixture.position.set(-1.45, 6.66, 0);
      g.add(fixture);
      radius = 0.42;
      sfx = 'clang';
      speedMult = 0.90;
      height = 6.8;
    } else if (kind === 'hydrant') {
      const body = new THREE.Mesh(sharedHydrantBodyGeo, hydrantMat);
      body.position.y = 0.48;
      g.add(body);
      const cap = new THREE.Mesh(sharedHydrantCapGeo, hydrantMat);
      cap.position.y = 0.98;
      g.add(cap);
      radius = 0.38;
      sfx = 'clang';
      speedMult = 0.92;
      height = 1.2;
    } else if (kind === 'trashcan') {
      const body = new THREE.Mesh(sharedTrashBodyGeo, trashMat);
      body.position.y = 0.46;
      const lid = new THREE.Mesh(sharedTrashLidGeo, trashLidMat);
      lid.position.y = 0.95;
      g.add(body, lid);
      radius = 0.40;
      sfx = 'clang';
      speedMult = 0.94;
      height = 1.2;
    } else if (kind === 'mailbox') {
      const body = new THREE.Mesh(sharedMailboxBodyGeo, uspsBlueMat);
      body.position.y = 0.52;
      const top = new THREE.Mesh(sharedMailboxTopGeo, uspsBlueMat);
      top.rotation.z = Math.PI / 2;
      top.position.y = 1.04;
      g.add(body, top);
      radius = 0.42;
      sfx = 'clang';
      speedMult = 0.93;
      height = 1.4;
    } else if (kind === 'barrel') {
      const drum = new THREE.Mesh(sharedBarrelGeo, coneMat);
      drum.position.y = 0.52;
      const stripe = new THREE.Mesh(sharedBarrelStripeGeo, barrelWhiteMat);
      stripe.position.y = 0.62;
      g.add(drum, stripe);
      radius = 0.42;
      sfx = 'plastic';
      speedMult = 0.96;
      height = 1.2;
    } else {
      const cone = new THREE.Mesh(sharedConeGeo, coneMat);
      cone.position.y = 0.65;
      g.add(cone);
      radius = 0.45;
      sfx = 'plastic';
      speedMult = 0.97;
      height = 1.4;
    }
    g.position.set(x, baseY, z);
    worldGroup.add(g);
    registerKnockableProp({
      mesh: g,
      x, z, baseY,
      vx: 0, vy: 0, vz: 0,
      knocked: false,
      timer: 0,
      origX: x, origZ: z,
      origRotY: 0,
      kind,
      sfx,
      speedMult,
      radius,
      height,
    });
  }

  for (let z = -190; z <= 220; z += 36) {
    if (Math.abs(z - (-120)) < 14 || Math.abs(z - (-30)) < 14 || Math.abs(z - 60) < 14 || Math.abs(z - 145) < 14) continue;
    addProp(-211.0, z, 'lamp', SIDEWALK_HEIGHT);
    addProp(-9.0, z, 'lamp', SIDEWALK_HEIGHT);
    if (z % 72 === 0) addProp(-211.0, z + 9, 'hydrant', SIDEWALK_HEIGHT);
  }
  for (let i = 0; i < 12; i++) {
    addProp(-118 + (i % 4) * 3.5, 255 + Math.floor(i / 4) * 3.5, 'cone', 0);
  }

  // Striped Michigan orange-and-white traffic barrels on road shoulders / work zones (clear of lanes & parking stalls)
  const barrelSpots = [
    [-106, 254], [-102, 254], [-98, 254],
    [-162, 224], [-182, 224],
    [-207, 816], [-198, 816], [14, 816], [22, 816],
    [-102, -234], [-98, -234],
  ];
  for (const [bx, bz] of barrelSpots) {
    addProp(bx, bz, 'barrel', 0.04);
  }

  // Ann Arbor sidewalk trash/recycling cans & USPS blue collection mailboxes across campus, downtown & parks
  const trashCanSpots = [
    [11.8, 30, SIDEWALK_HEIGHT], [11.8, 76, SIDEWALK_HEIGHT], [-11.8, -14, SIDEWALK_HEIGHT],
    [-11.8, 30, SIDEWALK_HEIGHT], [-11.8, 122, SIDEWALK_HEIGHT],
    [-208.5, -62, SIDEWALK_HEIGHT], [-208.5, 28, SIDEWALK_HEIGHT], [-231.5, -4, SIDEWALK_HEIGHT],
    [-231.5, 88, SIDEWALK_HEIGHT], [-164, -208, SIDEWALK_HEIGHT], [-56, -208, SIDEWALK_HEIGHT],
    [152, 134, SIDEWALK_HEIGHT], [200, 134, SIDEWALK_HEIGHT], [154, 156, SIDEWALK_HEIGHT],
    [172, 323, 0.08], [188, 327, 0.08], [268, 686, 0.08], [336, 686, 0.08],
    [22, -444, 0.06], [42, -444, 0.06], [62, 46, 0.08], [58, 74, 0.08],
  ];
  for (const [tx, tz, by] of trashCanSpots) {
    addProp(tx, tz, 'trashcan', by);
  }

  const mailboxSpots = [
    [12.0, -18, SIDEWALK_HEIGHT], [-12.0, 44, SIDEWALK_HEIGHT],
    [-208.4, -44, SIDEWALK_HEIGHT], [-231.6, 26, SIDEWALK_HEIGHT],
    [-124, -208.4, SIDEWALK_HEIGHT], [134, 134.2, SIDEWALK_HEIGHT],
    [150, -391.5, SIDEWALK_HEIGHT], [-98, -391.5, SIDEWALK_HEIGHT],
  ];
  for (const [mx, mz, by] of mailboxSpots) {
    addProp(mx, mz, 'mailbox', by);
  }

  // Ensure every prop registered directly by district builders is also indexed in propGrid
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (!p._indexed) {
      if (p.radius === undefined) p.radius = 0.55;
      if (p.height === undefined) p.height = 3.5;
      if (p.origX === undefined) p.origX = p.x;
      if (p.origZ === undefined) p.origZ = p.z;
      if (p.origRotY === undefined) p.origRotY = p.mesh?.rotation?.y || 0;
      p._qStamp = 0;
      p._indexed = true;
      insertIntoGrid(propGrid, p, p.x, p.z, p.radius);
    }
  }

  return {
    worldGroup,
    colliders,
    circleColliders,
    circleGrid,
    propGrid,
    gridCellSize: GRID_CELL_SIZE,
    mapBuildings,
    props,
    ramps,
    trees,
    potholes: potholeSystem ? potholeSystem.potholes : [],
    potholePatches: potholeSystem ? potholeSystem.patches : [],
    forEachNearbyPothole(x, z, searchRadius, cb) {
      if (potholeSystem) potholeSystem.forEachNearbyPothole(x, z, searchRadius, cb);
    },
    setPotholeRainMode(isRain) {
      if (potholeSystem) potholeSystem.setRainMode(isRain);
    },
    registerCircleCollider,
    pruneCircleColliders,
    forEachNearbyCircleCollider(x, z, searchRadius, cb) {
      forEachNearbyInGrid(circleGrid, x, z, searchRadius, cb);
    },
    forEachNearbyProp(x, z, searchRadius, cb) {
      forEachNearbyInGrid(propGrid, x, z, searchRadius, cb);
    },
    getTrafficSignalState,
    getIntersectionControl,
    isStopSignNode,
    update(t, dt, nightFactor = 0.25, focusX = 0, focusZ = 0, quality = 'medium') {
      bulbMat.emissiveIntensity = 0.32 + nightFactor * 1.95;
      advanceTrafficSignals(dt);
      this._trafficClockStepped = true;
      for (const a of animated) a.update(t, dt, nightFactor, focusX, focusZ, quality);
      const groundDamp = Math.max(0, 1 - 5.5 * dt);
      for (const p of props) {
        if (!p.knocked) continue;
        p.timer += dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 26 * dt;
        const restY = Math.max(0.22, (p.baseY || 0) + 0.14);
        if (p.mesh.position.y > restY) {
          p.mesh.rotation.x += (p.rotSpeedX || 5) * dt;
          p.mesh.rotation.z += (p.rotSpeedZ || 4) * dt;
        } else {
          p.mesh.position.y = restY;
          p.vx *= groundDamp;
          p.vz *= groundDamp;
          p.vy = 0;
        }
        if (p.timer > 12) {
          p.knocked = false;
          p.timer = 0;
          p.vx = 0;
          p.vy = 0;
          p.vz = 0;
          p.mesh.position.set(p.origX, p.baseY, p.origZ);
          p.mesh.rotation.set(0, p.origRotY || 0, 0);
        }
      }
    },
  };
  }

  return {
    buildRoadsAndTerrain,
    buildLandmarksAndProps,
  };
}

export function buildAnnArborWorld(scene) {
  const builder = createAnnArborWorldBuilder(scene);
  builder.buildRoadsAndTerrain();
  return builder.buildLandmarksAndProps();
}
