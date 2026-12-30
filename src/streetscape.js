import * as THREE from 'three';
import {
  ROAD_WIDTH,
  SIDEWALK_WIDTH,
  SIDEWALK_HEIGHT,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  NODES,
  ROADS,
  ADJACENCY,
  INTERSECTION_INFO_CACHE,
  getIntersectionInfo,
} from './worldData.js';
import { makeLabelTexture } from './worldBuilder.js';
import { createBatchedBoxInstances } from './architecture3D.js';
import {
  applyPbrTextureSettings,
  buildNormalCanvasFromBumpCanvas,
  createTiledPbrMaterial,
  getOverlayPbrDetailMaps,
  getSurfaceBaseCanvases,
  tileCanvasOnto,
} from './pbrTextures.js';

// High-resolution procedural canvas texture for Ann Arbor streets with full lane information:
// - Double solid yellow centerline
// - Multi-lane white dashed dividers ('4lane')
// - Ann Arbor emerald-green protected bike lanes with white bicycle & arrow stencils ('bike_ave')
// - Left-turn / through / right-turn white lane arrows approaching intersections
// - Solid white stop bars, bus transit boxes, manhole covers & storm drain grates
const roadLaneTexCache = new Map();

function createRoadLaneTexture(road, segLen) {
  const style = road.laneStyle || '2lane';
  const speedLimit = road.speedLimit || 25;
  const hasBusBox = Boolean(road.hasBusBox);
  const vTiles = Math.max(2, Math.min(8, Math.round(segLen / 16)));
  const cacheKey = `${style}_${speedLimit}_${hasBusBox ? 1 : 0}_${vTiles}`;
  if (roadLaneTexCache.has(cacheKey)) {
    return roadLaneTexCache.get(cacheKey);
  }

  const W = 512;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Rich Tiled PBR Asphalt Base + Aggregate Grain + Dual Tire-Wear Polish Tracks
  const { albedo: asphaltBase } = getSurfaceBaseCanvases('asphalt');
  if (!tileCanvasOnto(ctx, asphaltBase, W, H, 1, vTiles)) {
    ctx.fillStyle = '#252932';
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 2200; i++) {
      const x = (i * 97) % W;
      const y = (i * 179) % H;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Subtle lighter/darker wheel wear tracks inside travel lanes
  const wearCenters = [115, 195, 317, 397];
  for (const wx of wearCenters) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    ctx.fillRect(wx - 16, 0, 32, H);
  }

  // Concrete gutter strip right along left & right curbs
  ctx.fillStyle = '#525864';
  ctx.fillRect(0, 0, 14, H);
  ctx.fillRect(W - 14, 0, 14, H);

  // Storm drain grates along curb gutters
  ctx.fillStyle = '#14171d';
  for (const gy of [210, 520, 820]) {
    ctx.fillRect(4, gy, 11, 24);
    ctx.fillRect(W - 15, gy + 40, 11, 24);
  }

  // Round iron manhole covers
  for (const my of [340, 710]) {
    ctx.fillStyle = '#383d47';
    ctx.beginPath();
    ctx.arc(236, my, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1c1f26';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 2. Ann Arbor Protected Emerald-Green Bike Lanes ('bike_ave')
  if (style === 'bike_ave') {
    const bikeW = 58;
    // Left side bike lane (x = 16..74) & Right side bike lane (x = W-74..W-16)
    ctx.fillStyle = '#166534'; // Authentic Ann Arbor green bike lane paint
    ctx.fillRect(16, 36, bikeW, H - 72);
    ctx.fillRect(W - 16 - bikeW, 36, bikeW, H - 72);

    // Dashed green conflict-zone near intersection approaches
    ctx.fillStyle = '#252932';
    for (const yZone of [40, 68, H - 88, H - 60]) {
      ctx.fillRect(16, yZone, bikeW, 14);
      ctx.fillRect(W - 16 - bikeW, yZone, bikeW, 14);
    }

    // Crisp white buffered bike lane lines
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(15, 32, 4, H - 64);
    ctx.fillRect(74, 32, 5, H - 64);
    ctx.fillRect(79, 32, 3, H - 64); // double buffer stripe!

    ctx.fillRect(W - 19, 32, 4, H - 64);
    ctx.fillRect(W - 79, 32, 5, H - 64);
    ctx.fillRect(W - 82, 32, 3, H - 64);

    // Painted White Bicycle Stencils + Directional Arrows in both bike lanes!
    const drawBikeStencil = (cx, cy, flip) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (flip) ctx.rotate(Math.PI);
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 3;
      // Two bicycle wheels
      ctx.beginPath();
      ctx.arc(0, 13, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -13, 7, 0, Math.PI * 2);
      ctx.stroke();
      // Frame diamond
      ctx.beginPath();
      ctx.moveTo(0, 13);
      ctx.lineTo(-5, 0);
      ctx.lineTo(0, -13);
      ctx.moveTo(-5, 0);
      ctx.lineTo(6, -3);
      ctx.stroke();
      // Directional chevron arrow ahead of bike (up = -Y on right lane, flipped on left lane)
      ctx.beginPath();
      ctx.moveTo(0, -36);
      ctx.lineTo(-9, -24);
      ctx.lineTo(9, -24);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    for (const sy of [230, 520, 800]) {
      // Right-hand side of road (x = W - 45) travels toward -Y (top of texture = end B)
      drawBikeStencil(W - 45, sy, false);
      // Left-hand side of road (x = 45) travels toward +Y (bottom of texture = end A)
      drawBikeStencil(45, sy, true);
    }
  } else {
    // Standard crisp white outer shoulder fog lines
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(18, 28, 5, H - 56);
    ctx.fillRect(W - 23, 28, 5, H - 56);
  }

  // 3. Multi-Lane Dashed White Lane Dividers ('4lane')
  if (style === '4lane') {
    ctx.fillStyle = '#f1f5f9';
    for (let y = 55; y < H - 65; y += 54) {
      ctx.fillRect(136, y, 5, 28);
      ctx.fillRect(W - 141, y, 5, 28);
    }
  }

  // 4. Double Solid Yellow Center Divider Line (with dashed center turn-pocket near intersections!)
  ctx.fillStyle = '#facc15';
  const cx = W / 2;
  ctx.fillRect(cx - 7, 30, 5, H - 60);
  ctx.fillRect(cx + 2, 30, 5, H - 60);

  // 5. Realistic Painted White Lane Directional Arrows & Speed Stencils Approaching Intersections!
  const drawLaneArrow = (ax, ay, flip, kind = 'straight_turn') => {
    ctx.save();
    ctx.translate(ax, ay);
    if (flip) ctx.rotate(Math.PI);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';

    // Main vertical arrow shaft + head pointing -Y (forward toward intersection ahead)
    ctx.fillRect(-3.5, -18, 7, 38);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(-11, -16);
    ctx.lineTo(11, -16);
    ctx.closePath();
    ctx.fill();

    if (kind === 'left_and_straight') {
      // Curved left-turn branch (-X)
      ctx.fillRect(-16, -4, 14, 6);
      ctx.beginPath();
      ctx.moveTo(-25, -1);
      ctx.lineTo(-14, -10);
      ctx.lineTo(-14, 8);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'right_and_straight') {
      // Curved right-turn branch (+X)
      ctx.fillRect(3, -4, 13, 6);
      ctx.beginPath();
      ctx.moveTo(25, -1);
      ctx.lineTo(14, -10);
      ctx.lineTo(14, 8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  if (style === '4lane') {
    // Top approach (right side of road x > 256 approaching end B at y ~ 115)
    drawLaneArrow(cx + 58, 125, false, 'left_and_straight');
    drawLaneArrow(cx + 175, 125, false, 'right_and_straight');
    // Bottom approach (left side of road x < 256 approaching end A at y ~ H - 125)
    drawLaneArrow(cx - 58, H - 125, true, 'left_and_straight');
    drawLaneArrow(cx - 175, H - 125, true, 'right_and_straight');
  } else if (style === 'bike_ave') {
    drawLaneArrow(cx + 82, 125, false, 'left_and_straight');
    drawLaneArrow(cx - 82, H - 125, true, 'left_and_straight');
  } else {
    drawLaneArrow(cx + 105, 130, false, 'straight');
    drawLaneArrow(cx - 105, H - 130, true, 'straight');

    // Speed limit pavement stencil mid-block ("25")
    ctx.save();
    ctx.fillStyle = 'rgba(241, 245, 249, 0.78)';
    ctx.font = '900 32px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(road.speedLimit || 25), cx + 108, H * 0.5);
    ctx.translate(cx - 108, H * 0.5);
    ctx.rotate(Math.PI);
    ctx.fillText(String(road.speedLimit || 25), 0, 0);
    ctx.restore();
  }

  // 6. UM Transit "BUS STOP" Curb Box (on campus transit corridors)
  if (road.hasBusBox) {
    const bx = W - 86;
    const by = 430;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(bx, by, 66, 150);
    ctx.save();
    ctx.translate(bx + 33, by + 75);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 20px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUS', 0, -10);
    ctx.fillText('STOP', 0, 16);
    ctx.restore();
  }

  // 7. Thick White Stop Bars right before intersection crosswalks!
  // Right-hand oncoming traffic stops at top (y = 26) for end B; left-hand stops at bottom (y = H - 40) for end A
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx + 8, 22, W - cx - 26, 15);
  ctx.fillRect(18, H - 37, cx - 26, 15);

  const tex = applyPbrTextureSettings(new THREE.CanvasTexture(canvas), {
    repeatX: 1,
    repeatY: 1,
    srgb: true,
    wrap: false,
  });
  const res = { tex, vTiles };
  roadLaneTexCache.set(cacheKey, res);
  return res;
}

// Crisp 512x512 PBR concrete sidewalk + brick tree-lawn paver ribbon texture set (albedo + normal + roughness)
function createSidewalkPbrCanvases() {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  const bump = document.createElement('canvas');
  const rough = document.createElement('canvas');
  canvas.width = bump.width = rough.width = W;
  canvas.height = bump.height = rough.height = H;
  const ctx = canvas.getContext('2d');
  const bCtx = bump.getContext('2d');
  const rCtx = rough.getContext('2d');

  // Tile PBR concrete base across concrete slab surface
  const { albedo: concBase, rough: concRough } = getSurfaceBaseCanvases('concrete');
  if (!tileCanvasOnto(ctx, concBase, W, H, 1, 1)) {
    ctx.fillStyle = '#c4c7ce';
    ctx.fillRect(0, 0, W, H);
  }
  bCtx.fillStyle = '#d4d4d4';
  bCtx.fillRect(0, 0, W, H);
  if (!tileCanvasOnto(rCtx, concRough, W, H, 1, 1)) {
    rCtx.fillStyle = '#dcdcdc';
    rCtx.fillRect(0, 0, W, H);
  }

  // Concrete Curb edge on street side (left strip x = 0..48)
  ctx.fillStyle = 'rgba(222, 226, 234, 0.72)';
  ctx.fillRect(0, 0, 44, H);
  ctx.fillStyle = '#7e8592';
  ctx.fillRect(44, 0, 5, H);
  bCtx.fillStyle = '#e4e4e4';
  bCtx.fillRect(0, 0, 44, H);
  bCtx.fillStyle = '#505050';
  bCtx.fillRect(44, 0, 5, H);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, 44, H);

  // Ann Arbor Red-Brick Boulevard Tree-Lawn Paver Strip (x = 49..156)
  ctx.fillStyle = '#8c3f2f';
  ctx.fillRect(49, 0, 107, H);
  bCtx.fillStyle = '#cccccc';
  bCtx.fillRect(49, 0, 107, H);
  rCtx.fillStyle = '#cfcfcf';
  rCtx.fillRect(49, 0, 107, H);

  const brickH = 16;
  const brickW = 36;
  for (let r = 0; r < H / brickH; r++) {
    const y = r * brickH;
    const off = (r % 2) * (brickW / 2);
    for (let x = 49 - brickW; x < 156; x += brickW) {
      const bx = Math.max(49, x + off);
      const bw = Math.min(156, x + off + brickW) - bx;
      if (bw > 3) {
        const shade = ((r * 17 + x * 7) % 5) - 2;
        if (shade !== 0) {
          ctx.fillStyle = shade > 0 ? 'rgba(255,232,210,0.08)' : 'rgba(20,8,4,0.11)';
          ctx.fillRect(bx + 2, y + 2, bw - 3, brickH - 3);
        }
        ctx.fillStyle = '#5e2519';
        ctx.fillRect(bx, y, 2, brickH);
        bCtx.fillStyle = '#484848';
        bCtx.fillRect(bx, y, 2, brickH);
        rCtx.fillStyle = '#f5f5f5';
        rCtx.fillRect(bx, y, 2, brickH);
      }
    }
    ctx.fillStyle = '#5e2519';
    ctx.fillRect(49, y, 107, 2);
    bCtx.fillStyle = '#484848';
    bCtx.fillRect(49, y, 107, 2);
    rCtx.fillStyle = '#f5f5f5';
    rCtx.fillRect(49, y, 107, 2);
  }

  // Sidewalk Concrete Expansion Control Joints (crisp beveled grooves)
  for (let y = 0; y < H; y += 128) {
    ctx.fillStyle = 'rgba(92, 98, 110, 0.72)';
    ctx.fillRect(0, y, W, 4);
    bCtx.fillStyle = '#464646';
    bCtx.fillRect(0, y, W, 4);
    rCtx.fillStyle = '#f6f6f6';
    rCtx.fillRect(0, y, W, 4);
  }
  ctx.fillStyle = 'rgba(92, 98, 110, 0.65)';
  ctx.fillRect(332, 0, 3, H);
  bCtx.fillStyle = '#525252';
  bCtx.fillRect(332, 0, 3, H);
  rCtx.fillStyle = '#f4f4f4';
  rCtx.fillRect(332, 0, 3, H);

  // Subtle aggregate speckle
  for (let i = 0; i < 1400; i++) {
    const gx = (i * 127) % W;
    const gy = (i * 223) % H;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    bCtx.fillRect(gx, gy, 2, 2);
  }

  const normal = buildNormalCanvasFromBumpCanvas(bump, 2.4);
  return { albedo: canvas, normal, rough };
}

// Street Name Blade Texture (Authentic Ann Arbor Reflective Green & White Municipal Sign)
function makeStreetBladeTexture(streetName) {
  return makeLabelTexture(streetName.toUpperCase(), {
    bg: '#0c5c34',
    fg: '#ffffff',
    border: '#e2e8f0',
    width: 512,
    height: 112,
    fontSize: streetName.length > 16 ? 34 : 42,
  });
}

// Red Octagonal STOP Sign Texture
function makeStopSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const drawOct = (r, fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = 128 + Math.cos(a) * r;
      const y = 128 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  };

  drawOct(122, '#ffffff');
  drawOct(112, '#dc2626');

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 72px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('STOP', 128, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const SIGNALIZED_NODES = new Set([
  'hur_ash', 'lib_ash', 'wil_ash', 'sta_ash',
  'lib_main', 'wil_main', 'hur_main', 'sou_main', 'hoo_main', 'sta_main',
  'hur_div', 'lib_div',
  'hur_state', 'lib_state', 'wil_state', 'sou_state', 'hoo_state', 'sta_state',
  'hur_eastu', 'dep_med', 'sou_eastu',
  'bon_duf', 'bon_beal', 'bon_div', 'bon_glen', 'hub_div', 'hub_beal', 'bax_hur', 'ply_duf', 'ply_div', 'ply_beal', 'ply_nix', 'ply_hur', 'ply_grn',
  'eis_main', 'eis_briar', 'eis_state', 'eis_ind', 'eis_stone',
  'bri_se', 'ell_state', 'ell_air',
]);

// Non-signalized multi-way intersections (3-way T & 4-way) receive STOP signs and STOP-sign AI logic
export const STOP_SIGN_NODES = new Set();
for (const nodeId of Object.keys(NODES)) {
  if (SIGNALIZED_NODES.has(nodeId)) continue;
  const edges = ADJACENCY[nodeId] || [];
  if (edges.length >= 3) {
    STOP_SIGN_NODES.add(nodeId);
  }
}

// Lightweight global traffic signal clock + 4 staggered phase groups (green-wave coordination along Ann Arbor corridors!)
export const TRAFFIC_SIGNAL_TIMING = {
  green: 7.5,
  yellow: 1.8,
  allRed: 0.5,
  halfCycle: 9.8,
  fullCycle: 19.6,
};

let trafficSignalClock = 0;
const SIGNAL_GROUP_COUNT = 4;
let signalGroupMaterials = null;

function getSignalPhaseGroup(nodeId) {
  const n = NODES[nodeId];
  if (!n) return 0;
  const gx = Math.round(n.x / 95);
  const gz = Math.round(n.z / 95);
  return ((gx + gz) % SIGNAL_GROUP_COUNT + SIGNAL_GROUP_COUNT) % SIGNAL_GROUP_COUNT;
}

function evaluatePhaseForOffset(phaseOffset, axis, timeSec) {
  const { green, yellow, halfCycle, fullCycle } = TRAFFIC_SIGNAL_TIMING;
  const raw = (timeSec + phaseOffset) % fullCycle;
  const t = raw < 0 ? raw + fullCycle : raw;

  // First half-cycle: NS green -> NS yellow -> all-red; Second half-cycle: EW green -> EW yellow -> all-red
  const isNS = axis === 'ns';
  if (isNS) {
    if (t < green) return { phase: 'green', timeRemaining: green - t, cycleTime: t };
    if (t < green + yellow) return { phase: 'yellow', timeRemaining: green + yellow - t, cycleTime: t };
    return { phase: 'red', timeRemaining: fullCycle - t, cycleTime: t };
  }
  if (t < halfCycle) return { phase: 'red', timeRemaining: halfCycle - t, cycleTime: t };
  const te = t - halfCycle;
  if (te < green) return { phase: 'green', timeRemaining: green - te, cycleTime: t };
  if (te < green + yellow) return { phase: 'yellow', timeRemaining: green + yellow - te, cycleTime: t };
  return { phase: 'red', timeRemaining: fullCycle - t, cycleTime: t };
}

export function getTrafficSignalTime() {
  return trafficSignalClock;
}

export function setTrafficSignalTime(timeSec) {
  trafficSignalClock = Math.max(0, Number(timeSec) || 0);
  syncSignalLampMaterials(trafficSignalClock);
}

export function advanceTrafficSignals(dt) {
  if (dt > 0) {
    trafficSignalClock += dt;
  }
  syncSignalLampMaterials(trafficSignalClock);
}

function syncSignalLampMaterials(timeSec) {
  if (!signalGroupMaterials) return;
  const { fullCycle } = TRAFFIC_SIGNAL_TIMING;
  for (let g = 0; g < SIGNAL_GROUP_COUNT; g++) {
    const offset = (g / SIGNAL_GROUP_COUNT) * fullCycle;
    const ns = evaluatePhaseForOffset(offset, 'ns', timeSec).phase;
    const ew = evaluatePhaseForOffset(offset, 'ew', timeSec).phase;
    const m = signalGroupMaterials[g];
    m.nsR.color.setHex(ns === 'red' ? 0xff1744 : 0x3b0b14);
    m.nsY.color.setHex(ns === 'yellow' ? 0xfbbf24 : 0x3d2a07);
    m.nsG.color.setHex(ns === 'green' ? 0x22c55e : 0x09331a);
    m.ewR.color.setHex(ew === 'red' ? 0xff1744 : 0x3b0b14);
    m.ewY.color.setHex(ew === 'yellow' ? 0xfbbf24 : 0x3d2a07);
    m.ewG.color.setHex(ew === 'green' ? 0x22c55e : 0x09331a);
  }
}

export function isStopSignNode(nodeId) {
  return STOP_SIGN_NODES.has(nodeId);
}

// Query live traffic light phase ('green' | 'yellow' | 'red') for a node & travel axis ('ns' | 'ew')
export function getTrafficSignalState(nodeId, axis = 'ns', timeSec = trafficSignalClock) {
  if (!SIGNALIZED_NODES.has(nodeId)) {
    return { isSignalized: false, phase: 'green', timeRemaining: 99, cycleTime: 0 };
  }
  const info = INTERSECTION_INFO_CACHE[nodeId];
  // Single-axis signalized mid-block connectors (e.g. eis_briar) stay green along their only axis
  if (info) {
    const hasNS = info.branches.north || info.branches.south;
    const hasEW = info.branches.east || info.branches.west;
    if (!hasNS || !hasEW) {
      return { isSignalized: true, phase: 'green', timeRemaining: 99, cycleTime: 0 };
    }
  }
  const group = getSignalPhaseGroup(nodeId);
  const offset = (group / SIGNAL_GROUP_COUNT) * TRAFFIC_SIGNAL_TIMING.fullCycle;
  const res = evaluatePhaseForOffset(offset, axis === 'ew' ? 'ew' : 'ns', timeSec);
  return {
    isSignalized: true,
    phase: res.phase,
    timeRemaining: res.timeRemaining,
    cycleTime: res.cycleTime,
    group,
  };
}

// Unified O(1) intersection control query used by NPC vehicle AI
export function getIntersectionControl(nodeId, axis = 'ns', timeSec = trafficSignalClock) {
  if (SIGNALIZED_NODES.has(nodeId)) {
    const st = getTrafficSignalState(nodeId, axis, timeSec);
    return { type: 'signal', phase: st.phase, timeRemaining: st.timeRemaining };
  }
  if (STOP_SIGN_NODES.has(nodeId)) {
    return { type: 'stop', phase: 'stop', timeRemaining: 0 };
  }
  return { type: 'none', phase: 'green', timeRemaining: 99 };
}

// Pedestrian crosswalk signal: walking along 'ns' (crossing an EW street) has WALK when NS traffic is green!
export function getPedestrianWalkSignal(nodeId, walkAxis = 'ns', timeSec = trafficSignalClock) {
  if (!SIGNALIZED_NODES.has(nodeId)) return 'walk';
  const st = getTrafficSignalState(nodeId, walkAxis, timeSec);
  return st.phase === 'green' && st.timeRemaining > 1.2 ? 'walk' : 'wait';
}

export function buildRealisticStreetsAndSigns(worldGroup, colliders, props = [], registerCircleCollider = null) {
  const halfRoad = ROAD_WIDTH / 2; // 8.0
  const swW = SIDEWALK_WIDTH;      // 5.4
  const swH = SIDEWALK_HEIGHT;     // 0.24

  const baseAsphaltMat = createTiledPbrMaterial('asphalt', {
    width: ROAD_WIDTH + 0.3,
    depth: ROAD_WIDTH + 0.3,
    tileMeters: 10,
    roughness: 0.82,
    metalness: 0.08,
    normalScale: 0.65,
  });
  const swPbrCanvases = createSidewalkPbrCanvases();
  const swMatCache = new Map();
  const getSidewalkTopMat = (repY) => {
    // Quantize sidewalk repeat into compact power-friendly buckets to minimize duplicate CanvasTextures
    const raw = Math.max(1, Math.round(repY));
    const qy = raw <= 2 ? raw : raw <= 4 ? 4 : raw <= 7 ? 6 : raw <= 10 ? 9 : raw <= 14 ? 12 : 16;
    if (swMatCache.has(qy)) return swMatCache.get(qy);
    const map = applyPbrTextureSettings(new THREE.CanvasTexture(swPbrCanvases.albedo), { repeatX: 1, repeatY: qy, srgb: true });
    const normalMap = applyPbrTextureSettings(new THREE.CanvasTexture(swPbrCanvases.normal), { repeatX: 1, repeatY: qy, srgb: false });
    const roughnessMap = applyPbrTextureSettings(new THREE.CanvasTexture(swPbrCanvases.rough), { repeatX: 1, repeatY: qy, srgb: false });
    const m = new THREE.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(0.62, 0.62),
      roughnessMap,
      roughness: 0.88,
      metalness: 0.04,
    });
    m.userData = { pbrSurface: 'concrete' };
    swMatCache.set(qy, m);
    return m;
  };
  const cornerConcreteMat = createTiledPbrMaterial('concrete', {
    width: swW,
    depth: swW,
    tileMeters: 5.4,
    tintHex: 0xf4f5f7,
    roughness: 0.88,
    metalness: 0.04,
    normalScale: 0.6,
  });
  const curbFaceMat = createTiledPbrMaterial('concrete', {
    width: 6,
    depth: 1,
    tileMeters: 6,
    tintHex: 0x9aa1ad,
    roughness: 0.92,
    metalness: 0.04,
    normalScale: 0.5,
  });
  const tactileAdaMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72 });
  const crosswalkWhiteMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.9, metalness: 0.0 });
  const postSteelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });
  const flangeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.7 });
  const bridgeSteelMat = new THREE.MeshStandardMaterial({ color: 0x335374, roughness: 0.38, metalness: 0.72 });
  const bridgeConcreteMat = createTiledPbrMaterial('concrete', {
    width: 16,
    depth: 48,
    tileMeters: 8,
    tintHex: 0xd0d4dc,
    roughness: 0.88,
    metalness: 0.04,
    normalScale: 0.55,
  });
  const stopSignMat = new THREE.MeshBasicMaterial({ map: makeStopSignTexture(), transparent: true, side: THREE.DoubleSide });

  const registerSignProp = (mesh, x, z, baseY, origRotY = 0, speedMult = 0.92) => {
    props.push({
      mesh,
      x,
      z,
      baseY,
      vx: 0,
      vy: 0,
      vz: 0,
      rotSpeedX: 5.5 + Math.random() * 2.5,
      rotSpeedZ: 4.0 + Math.random() * 2.5,
      knocked: false,
      timer: 0,
      origX: x,
      origZ: z,
      origRotY,
      kind: 'sign',
      sfx: 'clang',
      speedMult,
      radius: 0.45,
      heavy: false,
    });
  };

  const addPoleFlange = (group, rTop = 0.16, rBot = 0.21, h = 0.12) => {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 8), flangeMat);
    flange.position.y = h / 2;
    group.add(flange);
  };

  const bladeTexCache = new Map();
  const getBladeMat = (name) => {
    if (!bladeTexCache.has(name)) {
      bladeTexCache.set(name, new THREE.MeshBasicMaterial({ map: makeStreetBladeTexture(name) }));
    }
    return bladeTexCache.get(name);
  };

  // Batched citywide InstancedMesh collectors for crosswalk stripes & ADA yellow curb pads
  const crosswalkBoxes = [];
  const adaBoxes = [];

  // 1. INTERSECTIONS: Asphalt Box, Raised Corner Sidewalks, ADA Tactile Ramps, Branch-Accurate Crosswalks & Street Name Signs!
  for (const [nodeId, node] of Object.entries(NODES)) {
    const { ewName, nsName, branches } = getIntersectionInfo(nodeId);

    // Asphalt intersection box
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 0.3, ROAD_WIDTH + 0.3), baseAsphaltMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(node.x, 0.105, node.z);
    pad.receiveShadow = true;
    worldGroup.add(pad);

    // 4 Raised Corner Sidewalk Plazas (5.4 x 5.4 x 0.24) with distinct darker curb edges
    const cOff = halfRoad + swW / 2; // 10.7
    const cornerMats = [curbFaceMat, curbFaceMat, cornerConcreteMat, curbFaceMat, curbFaceMat, curbFaceMat];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(swW, swH, swW), cornerMats);
        corner.position.set(node.x + sx * cOff, swH / 2, node.z + sz * cOff);
        corner.receiveShadow = true;
        worldGroup.add(corner);

        // Bright Yellow ADA Tactile Curb-Cut Ramps facing active crosswalks (batched!)
        if ((sz < 0 && branches.north) || (sz > 0 && branches.south)) {
          adaBoxes.push({
            x: node.x + sx * (halfRoad + 0.65),
            y: swH + 0.01,
            z: node.z + sz * (halfRoad + 1.1),
            w: 1.1,
            h: 0.03,
            d: 1.5,
          });
        }
        if ((sx < 0 && branches.west) || (sx > 0 && branches.east)) {
          adaBoxes.push({
            x: node.x + sx * (halfRoad + 1.1),
            y: swH + 0.01,
            z: node.z + sz * (halfRoad + 0.65),
            w: 1.5,
            h: 0.03,
            d: 1.1,
          });
        }
      }
    }

    // Fill continuous raised sidewalk across unbroken T-intersection sides (e.g., State St fronting The Diag!)
    if (!branches.east) {
      const fillE = new THREE.Mesh(new THREE.BoxGeometry(swW, swH, ROAD_WIDTH), cornerConcreteMat);
      fillE.position.set(node.x + cOff, swH / 2, node.z);
      fillE.receiveShadow = true;
      worldGroup.add(fillE);
    }
    if (!branches.west) {
      const fillW = new THREE.Mesh(new THREE.BoxGeometry(swW, swH, ROAD_WIDTH), cornerConcreteMat);
      fillW.position.set(node.x - cOff, swH / 2, node.z);
      fillW.receiveShadow = true;
      worldGroup.add(fillW);
    }
    if (!branches.north) {
      const fillN = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH, swH, swW), cornerConcreteMat);
      fillN.position.set(node.x, swH / 2, node.z - cOff);
      fillN.receiveShadow = true;
      worldGroup.add(fillN);
    }
    if (!branches.south) {
      const fillS = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH, swH, swW), cornerConcreteMat);
      fillS.position.set(node.x, swH / 2, node.z + cOff);
      fillS.receiveShadow = true;
      worldGroup.add(fillS);
    }

    // Continental Ladder Crosswalks ONLY across active incoming road branches (batched into 1 InstancedMesh!)
    const drawCrosswalk = (dirX, dirZ) => {
      const horizCross = dirZ !== 0; // Crosses a North/South branch horizontally
      const baseX = node.x + dirX * (halfRoad + 1.35);
      const baseZ = node.z + dirZ * (halfRoad + 1.35);
      for (let s = -6.0; s <= 6.0; s += 2.0) {
        crosswalkBoxes.push({
          x: baseX + (horizCross ? s : 0),
          y: 0.118,
          z: baseZ + (horizCross ? 0 : s),
          w: horizCross ? 0.95 : 2.5,
          h: 0.014,
          d: horizCross ? 2.5 : 0.95,
        });
      }
    };
    if (branches.north) drawCrosswalk(0, -1);
    if (branches.south) drawCrosswalk(0, 1);
    if (branches.east)  drawCrosswalk(1, 0);
    if (branches.west)  drawCrosswalk(-1, 0);

    // AUTHENTIC ANN ARBOR GREEN STREET-NAME BLADE SIGNS AT EVERY INTERSECTION CORNER!
    const signGroup = new THREE.Group();
    const sx = node.x - (halfRoad + 1.15);
    const sz = node.z - (halfRoad + 1.15);
    signGroup.position.set(sx, swH, sz);
    addPoleFlange(signGroup, 0.16, 0.22, 0.12);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.9, 8), postSteelMat);
    pole.position.y = 1.95;
    signGroup.add(pole);

    if (ewName) {
      const ewMat = getBladeMat(ewName);
      const ewBox = new THREE.Mesh(
        new THREE.BoxGeometry(3.4, 0.68, 0.1),
        [postSteelMat, postSteelMat, postSteelMat, postSteelMat, ewMat, ewMat]
      );
      ewBox.position.set(0.85, 3.85, 0);
      signGroup.add(ewBox);
    }
    if (nsName) {
      const nsMat = getBladeMat(nsName);
      const nsBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.68, 3.4),
        [nsMat, nsMat, postSteelMat, postSteelMat, postSteelMat, postSteelMat]
      );
      nsBox.position.set(0, 3.16, 0.85);
      signGroup.add(nsBox);
    }
    worldGroup.add(signGroup);
    registerSignProp(signGroup, sx, sz, swH, 0, 0.91);

    // Opposite SE corner gets a second matching street sign post on major intersections for 360° readability!
    if (SIGNALIZED_NODES.has(nodeId)) {
      const cloneSign = signGroup.clone();
      const cx2 = node.x + (halfRoad + 1.15);
      const cz2 = node.z + (halfRoad + 1.15);
      cloneSign.position.set(cx2, swH, cz2);
      cloneSign.rotation.y = Math.PI;
      worldGroup.add(cloneSign);
      registerSignProp(cloneSign, cx2, cz2, swH, Math.PI, 0.91);
    } else if (STOP_SIGN_NODES.has(nodeId)) {
      // Non-signalized multi-way intersections get crisp Red Octagonal STOP Signs at the corners!
      for (const [cx, cz, rot] of [
        [halfRoad + 0.95, halfRoad + 2.8, 0],
        [-(halfRoad + 0.95), -(halfRoad + 2.8), Math.PI],
      ]) {
        const sp = new THREE.Group();
        const px = node.x + cx;
        const pz = node.z + cz;
        sp.position.set(px, swH, pz);
        sp.rotation.y = rot;
        addPoleFlange(sp, 0.13, 0.18, 0.1);
        const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.7, 6), postSteelMat);
        sPole.position.y = 1.35;
        sp.add(sPole);
        const oct = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), stopSignMat);
        oct.position.set(0, 2.55, 0.06);
        sp.add(oct);
        worldGroup.add(sp);
        registerSignProp(sp, px, pz, swH, rot, 0.93);
      }
    }
  }

  // 2. CANTILEVERED TRAFFIC SIGNAL GANTRIES AT MAJOR SIGNALIZED INTERSECTIONS (Live Phase-Synced Lamps!)
  signalGroupMaterials = Array.from({ length: SIGNAL_GROUP_COUNT }, () => ({
    nsR: new THREE.MeshBasicMaterial({ color: 0xff1744 }),
    nsY: new THREE.MeshBasicMaterial({ color: 0x3d2a07 }),
    nsG: new THREE.MeshBasicMaterial({ color: 0x09331a }),
    ewR: new THREE.MeshBasicMaterial({ color: 0x3b0b14 }),
    ewY: new THREE.MeshBasicMaterial({ color: 0x3d2a07 }),
    ewG: new THREE.MeshBasicMaterial({ color: 0x22c55e }),
  }));
  syncSignalLampMaterials(trafficSignalClock);

  for (const nid of [
    'hur_ash', 'lib_ash',
    'lib_main', 'wil_main', 'hur_main', 'sou_main', 'hoo_main',
    'lib_state', 'wil_state', 'sou_state', 'hur_state', 'hoo_state',
    'sou_eastu', 'bon_beal',
    'eis_main', 'eis_state', 'ell_state',
  ]) {
    const n = NODES[nid];
    if (!n) continue;
    const { ewName } = getIntersectionInfo(nid);
    const sigMats = signalGroupMaterials[getSignalPhaseGroup(nid)];
    const g = new THREE.Group();
    const gx = n.x + halfRoad + 1.6;
    const gz = n.z - (halfRoad + 1.6);
    g.position.set(gx, swH, gz);
    addPoleFlange(g, 0.34, 0.44, 0.2);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 6.8, 10), postSteelMat);
    mast.position.y = 3.4;
    g.add(mast);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.18, 0.18), postSteelMat);
    arm.position.set(-4.6, 6.4, 0);
    g.add(arm);

    // Overhead illuminated street-name placard mounted right on the traffic mast arm (just like real Ann Arbor!)
    if (ewName) {
      const armMat = getBladeMat(ewName);
      const armSign = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 0.78, 0.12),
        [postSteelMat, postSteelMat, postSteelMat, postSteelMat, armMat, armMat]
      );
      armSign.position.set(-4.8, 6.45, 0.15);
      g.add(armSign);
    }

    // NS-facing overhead traffic signal heads (two-sided lamps visible from both North & South approaches)
    for (const ax of [-2.4, -7.4]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.25, 0.38), postSteelMat);
      box.position.set(ax, 5.85, 0);
      g.add(box);
      for (const faceZ of [0.2, -0.2]) {
        const lR = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), sigMats.nsR);
        lR.position.set(ax, 6.21, faceZ);
        g.add(lR);
        const lY = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), sigMats.nsY);
        lY.position.set(ax, 5.85, faceZ);
        g.add(lY);
        const lG = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), sigMats.nsG);
        lG.position.set(ax, 5.49, faceZ);
        g.add(lG);
      }
    }

    // EW-facing mast-side signal head (visible to East & West approaches)
    const ewBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.25, 0.48), postSteelMat);
    ewBox.position.set(0, 5.35, 0.55);
    g.add(ewBox);
    for (const faceX of [-0.2, 0.2]) {
      const eR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), sigMats.ewR);
      eR.position.set(faceX, 5.71, 0.55);
      g.add(eR);
      const eY = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), sigMats.ewY);
      eY.position.set(faceX, 5.35, 0.55);
      g.add(eY);
      const eG = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), sigMats.ewG);
      eG.position.set(faceX, 4.99, 0.55);
      g.add(eG);
    }
    worldGroup.add(g);
    // Register heavy signal mast as a solid Tier-1 circle collider (fallback to heavy prop if no registry)
    if (registerCircleCollider) {
      registerCircleCollider(gx, gz, 0.48, 'Traffic Signal Mast', { height: 7.0, kind: 'pole' });
    } else {
      props.push({
        mesh: g,
        x: gx,
        z: gz,
        baseY: swH,
        origX: gx,
        origZ: gz,
        origRotY: 0,
        knocked: false,
        heavy: true,
        radius: 0.48,
        kind: 'signal_mast',
      });
    }
  }

  // Emit batched crosswalk stripes & ADA tactile pads (turns ~2,200 draw calls into 2!)
  const crosswalkInst = createBatchedBoxInstances(crosswalkBoxes, crosswalkWhiteMat, { castShadow: false, receiveShadow: false });
  if (crosswalkInst) worldGroup.add(crosswalkInst);
  const adaInst = createBatchedBoxInstances(adaBoxes, tactileAdaMat, { castShadow: false, receiveShadow: false });
  if (adaInst) worldGroup.add(adaInst);

  // 3. ROAD SEGMENTS WITH FULL LANE TEXTURES + WIDE RAISED 3D SIDEWALKS + SPEED LIMIT SIGNS!
  const speed25Tex = makeLabelTexture('25', {
    bg: '#f8fafc', fg: '#0f172a', border: '#0f172a', width: 192, height: 256, fontSize: 92, subText: 'MPH',
  });
  const speed35Tex = makeLabelTexture('35', {
    bg: '#f8fafc', fg: '#0f172a', border: '#0f172a', width: 192, height: 256, fontSize: 92, subText: 'MPH',
  });
  const speed25Mat = new THREE.MeshStandardMaterial({ map: speed25Tex, roughness: 0.72, metalness: 0.05 });
  const speed35Mat = new THREE.MeshStandardMaterial({ map: speed35Tex, roughness: 0.72, metalness: 0.05 });
  const roadSegMatCache = new Map();

  for (const r of ROADS) {
    const na = NODES[r.a];
    const nb = NODES[r.b];
    const dx = nb.x - na.x;
    const dz = nb.z - na.z;
    const len = Math.hypot(dx, dz);
    const cx = (na.x + nb.x) / 2;
    const cz = (na.z + nb.z) / 2;
    const horiz = Math.abs(dx) > Math.abs(dz);
    // Stop cleanly right behind intersection crosswalks!
    const segLen = Math.max(2, len - ROAD_WIDTH - 4.8);

    // Cached high-res lane-marked PBR road surface material (reused across identical road styles/lengths!)
    const { tex: laneTex, vTiles } = createRoadLaneTexture(r, segLen);
    const segMatKey = `${r.laneStyle || '2lane'}_${r.speedLimit || 25}_${r.hasBusBox ? 1 : 0}_${vTiles}`;
    let segMat = roadSegMatCache.get(segMatKey);
    if (!segMat) {
      const { normalMap: roadNormalMap, roughnessMap: roadRoughMap } = getOverlayPbrDetailMaps('asphalt', {
        width: 512,
        height: 1024,
        tilesX: 1,
        tilesY: vTiles,
      });
      segMat = new THREE.MeshStandardMaterial({
        map: laneTex,
        normalMap: roadNormalMap,
        normalScale: new THREE.Vector2(0.65, 0.65),
        roughnessMap: roadRoughMap,
        roughness: 0.82,
        metalness: 0.08,
      });
      segMat.userData = { pbrSurface: 'asphalt' };
      roadSegMatCache.set(segMatKey, segMat);
    }

    // Always PlaneGeometry(ROAD_WIDTH, segLen) rotated so U = across road width, V = along road length!
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, segLen), segMat);
    asphalt.rotation.order = 'YXZ';
    // Heading from A to B:
    // PlaneGeometry local +Y rotated by rotation.x = -PI/2 points along -Z (North)!
    // So if road goes A -> B along -Z (dz < 0), rotY = 0; along +Z (dz > 0), rotY = PI;
    // along +X (dx > 0), rotY = -PI/2; along -X (dx < 0), rotY = +PI/2!
    let rotY = 0;
    if (horiz) rotY = dx > 0 ? -Math.PI / 2 : Math.PI / 2;
    else rotY = dz > 0 ? Math.PI : 0;

    asphalt.rotation.y = rotY;
    asphalt.rotation.x = -Math.PI / 2;
    asphalt.position.set(cx, r.isBridge ? 0.16 : 0.11, cz);
    asphalt.receiveShadow = true;
    worldGroup.add(asphalt);

    // Fill connector asphalt apron under crosswalk zone (world-space tiled PBR asphalt)
    const connW = horiz ? len - ROAD_WIDTH : ROAD_WIDTH;
    const connD = horiz ? ROAD_WIDTH : len - ROAD_WIDTH;
    const fullAsphaltMat = createTiledPbrMaterial('asphalt', {
      width: connW,
      depth: connD,
      tileMeters: 10,
      roughness: 0.82,
      metalness: 0.08,
      normalScale: 0.65,
    });
    const fullAsphalt = new THREE.Mesh(
      new THREE.PlaneGeometry(connW, connD),
      fullAsphaltMat
    );
    fullAsphalt.rotation.x = -Math.PI / 2;
    fullAsphalt.position.set(cx, r.isBridge ? 0.15 : 0.102, cz);
    fullAsphalt.receiveShadow = true;
    worldGroup.add(fullAsphalt);

    // Wide Raised 3D Concrete & Brick-Ribbon Sidewalks on BOTH sides of every road!
    if (!r.isBridge) {
      const swSegLen = Math.max(1, len - ROAD_WIDTH - swW * 2);
      const swTopMat = getSidewalkTopMat(Math.max(1, Math.round(swSegLen / 10)));

      for (const side of [-1, 1]) {
        const offset = side * (halfRoad + swW / 2);
        const swMesh = new THREE.Mesh(
          new THREE.BoxGeometry(swW, swH, swSegLen),
          [curbFaceMat, curbFaceMat, swTopMat, curbFaceMat, curbFaceMat, curbFaceMat]
        );
        if (horiz) {
          swMesh.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          swMesh.position.set(cx, swH / 2, cz + offset);
        } else {
          swMesh.rotation.y = side > 0 ? 0 : Math.PI;
          swMesh.position.set(cx + offset, swH / 2, cz);
        }
        swMesh.receiveShadow = true;
        worldGroup.add(swMesh);
      }

      // Roadside Speed Limit Sign mid-block on major thoroughfares
      if (segLen > 55) {
        const spSign = new THREE.Group();
        const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.8, 6), postSteelMat);
        sPole.position.y = 1.4;
        spSign.add(sPole);
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.25, 0.06),
          (r.speedLimit || 25) >= 35 ? speed35Mat : speed25Mat
        );
        plate.position.y = 2.55;
        spSign.add(plate);

        if (horiz) {
          spSign.position.set(cx, swH, cz + halfRoad + 1.0);
          spSign.rotation.y = Math.PI / 2;
        } else {
          spSign.position.set(cx + halfRoad + 1.0, swH, cz);
        }
        addPoleFlange(spSign, 0.12, 0.16, 0.1);
        worldGroup.add(spSign);
        registerSignProp(spSign, spSign.position.x, spSign.position.z, swH, spSign.rotation.y, 0.94);
      }
    } else {
      // Steel Arch Huron River Bridges with Raised Pedestrian Sidewalk Decks Inside Steel Guardrails!
      // Slimmed under-deck girder depth gives full headroom for swimmers & tubers floating underneath!
      const bridgeLen = RIVER_HALF_WIDTH * 2 + 20;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 8.4, 0.44, bridgeLen), bridgeConcreteMat);
      deck.position.set(cx, -0.07, RIVER_Z);
      worldGroup.add(deck);

      // Raised bridge pedestrian walkways on left & right
      for (const side of [-1, 1]) {
        const bWalk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, bridgeLen), cornerConcreteMat);
        bWalk.position.set(cx + side * (halfRoad + 1.45), 0.22, RIVER_Z);
        worldGroup.add(bWalk);

        const gx = cx + side * (halfRoad + 3.1);
        const barrier = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, bridgeLen), bridgeConcreteMat);
        barrier.position.set(gx, 0.75, RIVER_Z);
        worldGroup.add(barrier);

        colliders.push({
          minX: gx - 0.75,
          maxX: gx + 0.75,
          minZ: RIVER_Z - bridgeLen / 2,
          maxZ: RIVER_Z + bridgeLen / 2,
          minY: -0.10,
          height: 3.2,
          label: r.name,
        });

        for (let k = -3; k <= 3; k++) {
          const postH = 8.4 - (k * k) * 0.6;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, postH, 0.55), bridgeSteelMat);
          post.position.set(gx, postH / 2 + 1.15, RIVER_Z + k * 10.5);
          worldGroup.add(post);
        }
        const archTop = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, bridgeLen * 0.8), bridgeSteelMat);
        archTop.position.set(gx, 9.3, RIVER_Z);
        worldGroup.add(archTop);
      }

      for (const pz of [RIVER_Z - 17.5, RIVER_Z + 17.5]) {
        for (const px of [cx - 5.2, cx + 5.2]) {
          const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 2.5, 12), bridgeConcreteMat);
          pier.position.set(px, -1.45, pz);
          worldGroup.add(pier);
        }
      }

      const signTex = makeLabelTexture(r.name.toUpperCase(), {
        bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', fontSize: 38,
        subText: cx < 0 ? '↑ NORTH CAMPUS   •   KERRYTOWN ↓' : '↑ NORTH CAMPUS / EECS   •   MEDICAL CAMPUS ↓',
      });
      const overhead = new THREE.Mesh(
        new THREE.BoxGeometry(ROAD_WIDTH + 5.8, 2.4, 0.5),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      overhead.position.set(cx, 8.5, RIVER_Z);
      worldGroup.add(overhead);
    }
  }

  // 4. ICONIC UM MAIZE-AND-BLUE CAMPUS WAYFINDING MONOLITH SIGNS & HIGHWAY DIRECTIONAL SIGNS!
  const umNavyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.45, metalness: 0.25 });
  const umMaizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.38, metalness: 0.3 });

  function addCampusMonolithSign(x, z, rotY, title, subText) {
    const g = new THREE.Group();
    g.position.set(x, swH, z);
    g.rotation.y = rotY;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 0.85), cornerConcreteMat);
    plinth.position.y = 0.22;
    g.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.2, 0.55), umNavyMat);
    body.position.y = 2.0;
    body.castShadow = true;
    g.add(body);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.35, 0.65), umMaizeMat);
    cap.position.y = 3.72;
    g.add(cap);

    const tex = makeLabelTexture(`M  ${title}`, {
      bg: '#00274c', fg: '#ffcb05', border: '#ffcb05', width: 512, height: 256, fontSize: 42, subText,
    });
    const faceMat = new THREE.MeshBasicMaterial({ map: tex });
    for (const side of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 1.8), faceMat);
      plate.position.set(0, 2.35, side * 0.29);
      if (side < 0) plate.rotation.y = Math.PI;
      g.add(plate);
    }
    worldGroup.add(g);
    if (registerCircleCollider) {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      for (const lx of [-0.95, 0.95]) {
        registerCircleCollider(x + lx * cosR, z - lx * sinR, 0.48, `UM Monolith (${title})`, {
          height: 4.0,
          kind: 'monument',
        });
      }
    }
  }

  addCampusMonolithSign(12.2, 34, -Math.PI / 2, 'CENTRAL CAMPUS', 'THE DIAG • ANGELL • KELSEY MUSEUM');
  addCampusMonolithSign(-12.2, 86, Math.PI / 2, 'MICHIGAN UNION', "REGENTS' CUBE • STATE ST");
  addCampusMonolithSign(12.2, 126, -Math.PI / 2, 'UMMA ART MUSEUM', 'ALUMNI MEMORIAL HALL • SOUTH U');
  addCampusMonolithSign(13.5, 158, 0, 'LAW QUADRANGLE', 'HUTCHINS • COOK LEGAL RESEARCH');
  addCampusMonolithSign(-120, 253, Math.PI, 'MICHIGAN STADIUM', 'THE BIG HOUSE • NORTH TUNNEL →');
  addCampusMonolithSign(72, -392, 0, 'NORTH CAMPUS QUAD', 'GERSTACKER GROVE • LURIE TOWER • EECS');
  addCampusMonolithSign(149.4, -498, Math.PI / 2, 'GERSTACKER GROVE', 'BEYSTER EECS • G.G. BROWN • WAVE FIELD');
  addCampusMonolithSign(12.2, -108, -Math.PI / 2, 'NORTH QUAD & RACKHAM', 'INGALLS MALL • GRADUATE LIBRARY');
  addCampusMonolithSign(134, -133, Math.PI, 'MICHIGAN MEDICINE', 'MOTT CHILDREN • CVC • ROGEL CANCER');
  addCampusMonolithSign(253, -72, -Math.PI / 2, 'NICHOLS ARBORETUM', 'PEONY GARDEN • HURON RIVER TRAILS');
  addCampusMonolithSign(38, -368, 0, 'HURON TOWERS', 'BONISTEEL BLVD • RIVERFRONT APARTMENTS');

  // Green Roadside District Guide Signs
  function addDistrictGuideSign(x, z, rotY, line1, line2) {
    const g = new THREE.Group();
    g.position.set(x, swH, z);
    g.rotation.y = rotY;
    for (const px of [-1.4, 1.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.6, 6), postSteelMat);
      post.position.set(px, 1.8, 0);
      g.add(post);
    }
    const gTex = makeLabelTexture(line1, {
      bg: '#0c5c34', fg: '#ffffff', border: '#ffffff', width: 512, height: 160, fontSize: 38, subText: line2,
    });
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.45, 0.12),
      new THREE.MeshBasicMaterial({ map: gTex })
    );
    board.position.y = 3.25;
    g.add(board);
    worldGroup.add(g);
    registerSignProp(g, x, z, swH, rotY, 0.88);
  }

  addDistrictGuideSign(-208, -15, -Math.PI / 2, 'DOWNTOWN MAIN ST', 'FIRST NATIONAL • SHINOLA • ASHLEY ST');
  addDistrictGuideSign(-148, -234, 0, 'AMTRAK STATION (ARB)', '325 DEPOT ST • WOLVERINE LINE');
  addDistrictGuideSign(-12.2, -45, Math.PI / 2, 'STATE ST THEATERS', 'STATE THEATRE • MICHIGAN THEATER • M-DEN');
  addDistrictGuideSign(-98, -207, 0, 'KERRYTOWN MARKET', "FARMERS MARKET • ZINGERMAN'S • BRAUN CT");
  addDistrictGuideSign(-52, -234, 0, 'HISTORIC DEPOT ST', 'THE GANDY DANCER • RIVERFRONT TRAIL');
  addDistrictGuideSign(-222, -366.8, Math.PI, '← ARGO CANOE LIVERY', 'HURON RIVER TUBING • KAYAK LAUNCH');
  addDistrictGuideSign(-98, -238, 0, '↑ BROADWAY BRIDGE', 'TO NORTH CAMPUS & LURIE TOWER');
  addDistrictGuideSign(228, -238, 0, '↑ FULLER RD BRIDGE', 'TO NORTH CAMPUS & BEYSTER EECS');
  addDistrictGuideSign(-12, 226, Math.PI / 2, '↓ STADIUM DISTRICT', 'THE BIG HOUSE • CRISLER • MAIZE N SPRAY');
  addDistrictGuideSign(138, 157.4, 0, 'SOUTH UNIVERSITY (SOUTH U)', "CHARLEY'S • PIZZA HOUSE • BROWN JUG • RENDEZVOUS");
  addDistrictGuideSign(138, 252.4, 0, 'BURNS PARK NEIGHBORHOOD', 'BALLFIELD • WELLS ST • GRANGER AVE • BALDWIN');
  addDistrictGuideSign(-12, 436, Math.PI / 2, '↓ UM GOLF & BRIARWOOD', 'EISENHOWER PKWY • MALL RING ROAD');
  addDistrictGuideSign(-12, 788, Math.PI / 2, '↓ AIRPORT & COSTCO', 'S STATE OVERPASS → ARB RUNWAY & COSTCO');
}
