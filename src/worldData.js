// Single source of truth for Ann Arbor geography, road lane specs, sidewalks, districts, and GPS routing.

export const WORLD_BOUNDS = {
  minX: -365,
  maxX: 435,
  minZ: -620,
  maxZ: 470,
};

export const RIVER_Z = -300;
export const RIVER_HALF_WIDTH = 33; // Z = -333 to -267

export const ROAD_WIDTH = 16;          // Asphalt width (-8.0 to +8.0 from centerline)
export const SIDEWALK_WIDTH = 5.4;     // Wide walkable sidewalk on each side (8.0 to 13.4 from centerline)
export const SIDEWALK_HEIGHT = 0.24;   // Raised concrete curb height

// Planar intersection nodes
export const NODES = {
  // North Campus - Plymouth / Baxter Rd (Z = -565)
  ply_div:   { id: 'ply_div',   x: -110, z: -565 },
  ply_beal:  { id: 'ply_beal',  x: 65,   z: -565 },
  ply_glen:  { id: 'ply_glen',  x: 240,  z: -565 },
  ply_hur:   { id: 'ply_hur',   x: 345,  z: -565 },

  // North Campus - Hayward St (Z = -480)
  hay_div:   { id: 'hay_div',   x: -110, z: -480 },
  hay_beal:  { id: 'hay_beal',  x: 65,   z: -480 },
  hay_glen:  { id: 'hay_glen',  x: 240,  z: -480 },
  hay_hur:   { id: 'hay_hur',   x: 345,  z: -480 },

  // North Campus - Bonisteel Blvd & Fuller Ct (Z = -380)
  bon_div:   { id: 'bon_div',   x: -110, z: -380 },
  bon_beal:  { id: 'bon_beal',  x: 65,   z: -380 },
  bon_glen:  { id: 'bon_glen',  x: 240,  z: -380 },
  bon_hur:   { id: 'bon_hur',   x: 345,  z: -380 },

  // Kerrytown & Medical Center North - Depot / Fuller Rd (Z = -220)
  dep_ash:   { id: 'dep_ash',   x: -300, z: -220 },
  dep_main:  { id: 'dep_main',  x: -220, z: -220 },
  dep_div:   { id: 'dep_div',   x: -110, z: -220 },
  dep_state: { id: 'dep_state', x: 0,    z: -220 },
  dep_med:   { id: 'dep_med',   x: 120,  z: -220 },
  dep_glen:  { id: 'dep_glen',  x: 240,  z: -220 },

  // Huron St (Z = -120)
  hur_ash:   { id: 'hur_ash',   x: -300, z: -120 },
  hur_main:  { id: 'hur_main',  x: -220, z: -120 },
  hur_div:   { id: 'hur_div',   x: -110, z: -120 },
  hur_state: { id: 'hur_state', x: 0,    z: -120 },
  hur_eastu: { id: 'hur_eastu', x: 120,  z: -120 },
  hur_glen:  { id: 'hur_glen',  x: 240,  z: -120 },

  // Liberty St / North University Ave (Z = -30)
  lib_ash:   { id: 'lib_ash',   x: -300, z: -30 },
  lib_main:  { id: 'lib_main',  x: -220, z: -30 },
  lib_div:   { id: 'lib_div',   x: -110, z: -30 },
  lib_state: { id: 'lib_state', x: 0,    z: -30 },
  nu_eastu:  { id: 'nu_eastu',  x: 120,  z: -30 },
  nu_glen:   { id: 'nu_glen',   x: 240,  z: -30 },

  // William St (Z = 60, stops at State St / The Diag)
  wil_ash:   { id: 'wil_ash',   x: -300, z: 60 },
  wil_main:  { id: 'wil_main',  x: -220, z: 60 },
  wil_div:   { id: 'wil_div',   x: -110, z: 60 },
  wil_state: { id: 'wil_state', x: 0,    z: 60 },

  // South University / Packard (Z = 145)
  sou_ash:   { id: 'sou_ash',   x: -300, z: 145 },
  sou_main:  { id: 'sou_main',  x: -220, z: 145 },
  sou_div:   { id: 'sou_div',   x: -110, z: 145 },
  sou_state: { id: 'sou_state', x: 0,    z: 145 },
  sou_eastu: { id: 'sou_eastu', x: 120,  z: 145 },
  sou_glen:  { id: 'sou_glen',  x: 240,  z: 145 },

  // Hoover Ave (Z = 240)
  hoo_ash:   { id: 'hoo_ash',   x: -300, z: 240 },
  hoo_main:  { id: 'hoo_main',  x: -220, z: 240 },
  hoo_div:   { id: 'hoo_div',   x: -110, z: 240 },
  hoo_state: { id: 'hoo_state', x: 0,    z: 240 },
  hoo_eastu: { id: 'hoo_eastu', x: 120,  z: 240 },
  hoo_glen:  { id: 'hoo_glen',  x: 240,  z: 240 },

  // Stadium Blvd (Z = 410)
  sta_ash:   { id: 'sta_ash',   x: -300, z: 410 },
  sta_main:  { id: 'sta_main',  x: -220, z: 410 },
  sta_state: { id: 'sta_state', x: 0,    z: 410 },
};

// laneStyle:
// - '4lane'     : Double yellow centerline + dashed white multi-lane dividers + turn arrow stencils + stop bars
// - 'bike_ave'  : Double yellow / center turn pocket + Ann Arbor emerald-green protected bike lanes + bike stencils
// - '2lane'     : Double yellow centerline + white shoulder fog lines + 25 MPH / turn arrow stencils
export const ROADS = [
  // East-West: Plymouth / Baxter Rd (Expanded North Campus!)
  { a: 'ply_div',   b: 'ply_beal',  name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35, hasBusBox: true },
  { a: 'ply_beal',  b: 'ply_glen',  name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_glen',  b: 'ply_hur',   name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35 },

  // East-West: Hayward St & Hubbard Rd
  { a: 'hay_div',   b: 'hay_beal',  name: 'Hayward St',           laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hay_beal',  b: 'hay_glen',  name: 'Hayward St',           laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hay_glen',  b: 'hay_hur',   name: 'Hubbard Rd',           laneStyle: '2lane',    speedLimit: 25 },

  // East-West: Bonisteel Blvd & Fuller Ct (Huron Towers!)
  { a: 'bon_div',   b: 'bon_beal',  name: 'Bonisteel Blvd',       laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
  { a: 'bon_beal',  b: 'bon_glen',  name: 'Bonisteel Blvd',       laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
  { a: 'bon_glen',  b: 'bon_hur',   name: 'Fuller Ct',            laneStyle: '2lane',    speedLimit: 25 },

  // Huron River Bridges
  { a: 'bon_div',   b: 'dep_div',   name: 'Broadway Bridge',      laneStyle: '4lane',    speedLimit: 35, isBridge: true },
  { a: 'bon_glen',  b: 'dep_glen',  name: 'Fuller Rd Bridge',     laneStyle: '4lane',    speedLimit: 35, isBridge: true },

  // East-West: Depot / Kingsley / Fuller Rd
  { a: 'dep_ash',   b: 'dep_main',  name: 'W Kingsley St',        laneStyle: '2lane',    speedLimit: 25 },
  { a: 'dep_main',  b: 'dep_div',   name: 'E Kingsley St',        laneStyle: '2lane',    speedLimit: 25 },
  { a: 'dep_div',   b: 'dep_state', name: 'Depot St',             laneStyle: '2lane',    speedLimit: 30 },
  { a: 'dep_state', b: 'dep_med',   name: 'Fuller Rd',            laneStyle: '4lane',    speedLimit: 35 },
  { a: 'dep_med',   b: 'dep_glen',  name: 'Fuller Rd',            laneStyle: '4lane',    speedLimit: 35, hasBusBox: true },

  // East-West: Huron St (4-lane major downtown/medical arterial)
  { a: 'hur_ash',   b: 'hur_main',  name: 'W Huron St',           laneStyle: '4lane',    speedLimit: 30 },
  { a: 'hur_main',  b: 'hur_div',   name: 'E Huron St',           laneStyle: '4lane',    speedLimit: 30 },
  { a: 'hur_div',   b: 'hur_state', name: 'E Huron St',           laneStyle: '4lane',    speedLimit: 30 },
  { a: 'hur_state', b: 'hur_eastu', name: 'E Huron St',           laneStyle: '4lane',    speedLimit: 30, hasBusBox: true },
  { a: 'hur_eastu', b: 'hur_glen',  name: 'E Huron St',           laneStyle: '4lane',    speedLimit: 30 },

  // East-West: Liberty & North University
  { a: 'lib_ash',   b: 'lib_main',  name: 'W Liberty St',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_main',  b: 'lib_div',   name: 'E Liberty St',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_div',   b: 'lib_state', name: 'E Liberty St',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_state', b: 'nu_eastu',  name: 'North University Ave', laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
  { a: 'nu_eastu',  b: 'nu_glen',   name: 'North University Ave', laneStyle: '2lane',    speedLimit: 25 },

  // East-West: William St (Protected A2 Green Bikeway!)
  { a: 'wil_ash',   b: 'wil_main',  name: 'W William St',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'wil_main',  b: 'wil_div',   name: 'E William St',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'wil_div',   b: 'wil_state', name: 'E William St',         laneStyle: 'bike_ave', speedLimit: 25 },

  // East-West: South University / Packard / Washtenaw
  { a: 'sou_ash',   b: 'sou_main',  name: 'W Madison St',         laneStyle: '2lane',    speedLimit: 25 },
  { a: 'sou_main',  b: 'sou_div',   name: 'Packard St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_div',   b: 'sou_state', name: 'E Madison St',         laneStyle: '2lane',    speedLimit: 25 },
  { a: 'sou_state', b: 'sou_eastu', name: 'South University Ave', laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_eastu', b: 'sou_glen',  name: 'Washtenaw Ave',        laneStyle: '4lane',    speedLimit: 35 },

  // East-West: Hoover Ave / Hill St
  { a: 'hoo_ash',   b: 'hoo_main',  name: 'W Hoover Ave',         laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hoo_main',  b: 'hoo_div',   name: 'E Hoover Ave',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hoo_div',   b: 'hoo_state', name: 'E Hoover Ave',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hoo_state', b: 'hoo_eastu', name: 'Hill St',              laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hoo_eastu', b: 'hoo_glen',  name: 'Hill St',              laneStyle: '2lane',    speedLimit: 25 },

  // East-West: Stadium Blvd
  { a: 'sta_ash',   b: 'sta_main',  name: 'W Stadium Blvd',       laneStyle: '4lane',    speedLimit: 35 },
  { a: 'sta_main',  b: 'sta_state', name: 'E Stadium Blvd',       laneStyle: '4lane',    speedLimit: 35 },

  // North-South: Ashley St (West Downtown Ann Arbor Strip!)
  { a: 'dep_ash',   b: 'hur_ash',   name: 'N Ashley St',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hur_ash',   b: 'lib_ash',   name: 'S Ashley St',          laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_ash',   b: 'wil_ash',   name: 'S Ashley St',          laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'wil_ash',   b: 'sou_ash',   name: 'S Ashley St',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'sou_ash',   b: 'hoo_ash',   name: 'S Ashley St',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hoo_ash',   b: 'sta_ash',   name: 'S Ashley St',          laneStyle: '2lane',    speedLimit: 30 },

  // North-South: Main St
  { a: 'dep_main',  b: 'hur_main',  name: 'N Main St',            laneStyle: '4lane',    speedLimit: 30 },
  { a: 'hur_main',  b: 'lib_main',  name: 'S Main St',            laneStyle: '4lane',    speedLimit: 25 },
  { a: 'lib_main',  b: 'wil_main',  name: 'S Main St',            laneStyle: '4lane',    speedLimit: 25 },
  { a: 'wil_main',  b: 'sou_main',  name: 'S Main St',            laneStyle: '4lane',    speedLimit: 25 },
  { a: 'sou_main',  b: 'hoo_main',  name: 'S Main St',            laneStyle: '4lane',    speedLimit: 30 },
  { a: 'hoo_main',  b: 'sta_main',  name: 'S Main St',            laneStyle: '4lane',    speedLimit: 35 },

  // North-South: Division / Murfin (Protected Bikeway in Downtown & North Campus!)
  { a: 'ply_div',   b: 'hay_div',   name: 'Murfin Ave',           laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hay_div',   b: 'bon_div',   name: 'Murfin Ave',           laneStyle: '2lane',    speedLimit: 25 },
  { a: 'dep_div',   b: 'hur_div',   name: 'N Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hur_div',   b: 'lib_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_div',   b: 'wil_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'wil_div',   b: 'sou_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_div',   b: 'hoo_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },

  // North-South: Beal Ave (North Campus)
  { a: 'ply_beal',  b: 'hay_beal',  name: 'Beal Ave',             laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hay_beal',  b: 'bon_beal',  name: 'Beal Ave',             laneStyle: '2lane',    speedLimit: 25 },

  // North-South: State St (UM Signature Bike & Transit Corridor!)
  { a: 'dep_state', b: 'hur_state', name: 'N State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hur_state', b: 'lib_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_state', b: 'wil_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
  { a: 'wil_state', b: 'sou_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_state', b: 'hoo_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hoo_state', b: 'sta_state', name: 'S State St',           laneStyle: '4lane',    speedLimit: 30 },

  // North-South: East Medical Center Dr / Zina Pitcher / East University Ave
  { a: 'dep_med',   b: 'hur_eastu', name: 'E Medical Center Dr',  laneStyle: '4lane',    speedLimit: 25, hasBusBox: true },
  { a: 'hur_eastu', b: 'nu_eastu',  name: 'Zina Pitcher Pl',      laneStyle: '2lane',    speedLimit: 25 },
  { a: 'nu_eastu',  b: 'sou_eastu', name: 'East University Ave',  laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_eastu', b: 'hoo_eastu', name: 'East University Ave',  laneStyle: '2lane',    speedLimit: 25 },

  // North-South: Glen / Observatory / Huron Pkwy
  { a: 'ply_glen',  b: 'hay_glen',  name: 'Nixon Rd',             laneStyle: '4lane',    speedLimit: 35 },
  { a: 'hay_glen',  b: 'bon_glen',  name: 'Fuller Rd',            laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_hur',   b: 'hay_hur',   name: 'Huron Pkwy',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'hay_hur',   b: 'bon_hur',   name: 'Huron Pkwy',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'dep_glen',  b: 'hur_glen',  name: 'Glen Ave',             laneStyle: '4lane',    speedLimit: 30 },
  { a: 'hur_glen',  b: 'nu_glen',   name: 'Observatory St',       laneStyle: '2lane',    speedLimit: 25 },
  { a: 'nu_glen',   b: 'sou_glen',  name: 'Observatory St',       laneStyle: '2lane',    speedLimit: 25 },
  { a: 'sou_glen',  b: 'hoo_glen',  name: 'Observatory St',       laneStyle: '2lane',    speedLimit: 25 },
];

export const ADJACENCY = {};
for (const id of Object.keys(NODES)) {
  ADJACENCY[id] = [];
}
for (const r of ROADS) {
  const na = NODES[r.a];
  const nb = NODES[r.b];
  const dist = Math.hypot(nb.x - na.x, nb.z - na.z);
  ADJACENCY[r.a].push({ to: r.b, dist, road: r });
  ADJACENCY[r.b].push({ to: r.a, dist, road: r });
}

// Compute street names and active branch directions at any intersection node for street signs & crosswalks
export function getIntersectionInfo(nodeId) {
  const node = NODES[nodeId];
  const edges = ADJACENCY[nodeId] || [];
  let ewName = '';
  let nsName = '';
  const branches = { north: false, south: false, east: false, west: false };

  for (const e of edges) {
    const other = NODES[e.to];
    const dx = other.x - node.x;
    const dz = other.z - node.z;
    if (Math.abs(dx) > Math.abs(dz)) {
      ewName = ewName || e.road.name;
      if (dx > 0) branches.east = true;
      else branches.west = true;
    } else {
      nsName = nsName || e.road.name;
      if (dz > 0) branches.south = true;
      else branches.north = true;
    }
  }
  return { ewName, nsName, branches };
}

export const MAIZE_N_SPRAY = {
  x: -172,
  z: 205,
  cost: 200,
  label: "Maize 'n' Spray",
};

export const BIG_HOUSE = {
  x: -135,
  z: 325,
  rx: 60,
  rz: 66,
  tunnelHalfWidth: 13,
};

export const DIAG_CENTER = { x: 60, z: 58 };

export const DISTRICTS = [
  { name: 'HURON TOWERS & FULLER COURT',       minX: 250,  maxX: 435, minZ: -440, maxZ: -335 },
  { name: 'NORTH CAMPUS — LURIE, EECS & ROBO', minX: -180, maxX: 435, minZ: -625, maxZ: -335 },
  { name: 'HURON RIVER VALLEY',                minX: -320, maxX: 435, minZ: -335, maxZ: -265 },
  { name: "KERRYTOWN & ZINGERMAN'S",           minX: -280, maxX: 10,  minZ: -265, maxZ: -135 },
  { name: 'INGALLS MALL — NORTH QUAD & RACKHAM',minX: 5,   maxX: 108, minZ: -125, maxZ: -45 },
  { name: 'MICHIGAN MEDICINE MEDICAL CENTER',  minX: 10,   maxX: 252, minZ: -265, maxZ: -45 },
  { name: 'DOWNTOWN — MAIN & ASHLEY ST',       minX: -365, maxX: -125,minZ: -135, maxZ: 240 },
  { name: 'STATE STREET & NICKELS',            minX: -145, maxX: 5,   minZ: -135, maxZ: 155 },
  { name: 'CENTRAL CAMPUS — THE DIAG',         minX: 5,    maxX: 135, minZ: -45,  maxZ: 145 },
  { name: 'SOUTH UNIVERSITY & LAW QUAD',       minX: 5,    maxX: 250, minZ: 145,  maxZ: 255 },
  { name: 'NICHOLS ARBORETUM (THE ARB)',       minX: 250,  maxX: 435, minZ: -265, maxZ: 265 },
  { name: 'STADIUM DISTRICT — BIG HOUSE',      minX: -280, maxX: 40,  minZ: 240,  maxZ: 470 },
];

export function getDistrictAt(x, z) {
  for (const d of DISTRICTS) {
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d.name;
    }
  }
  return 'ANN ARBOR — WASHTENAW';
}

export function isOverBridgeDeck(x, z) {
  if (z < RIVER_Z - RIVER_HALF_WIDTH - 4 || z > RIVER_Z + RIVER_HALF_WIDTH + 4) return false;
  return Math.abs(x - (-110)) < 12.0 || Math.abs(x - 240) < 12.0;
}

export function isInHuronRiver(x, z) {
  if (z < RIVER_Z - RIVER_HALF_WIDTH + 2 || z > RIVER_Z + RIVER_HALF_WIDTH - 2) return false;
  if (isOverBridgeDeck(x, z)) return false;
  return true;
}

// Compute exact ground / raised-sidewalk height at (x, z) so pedestrians & player walk up on the raised sidewalks!
export function getSurfaceElevation(x, z) {
  if (isInHuronRiver(x, z)) return -1.2;

  const halfAsphalt = ROAD_WIDTH * 0.5;                // 8.0
  const outerSidewalk = halfAsphalt + SIDEWALK_WIDTH;  // 13.4

  let onAsphalt = false;
  let onSidewalk = false;

  for (const r of ROADS) {
    const na = NODES[r.a];
    const nb = NODES[r.b];
    const minX = Math.min(na.x, nb.x);
    const maxX = Math.max(na.x, nb.x);
    const minZ = Math.min(na.z, nb.z);
    const maxZ = Math.max(na.z, nb.z);

    if (Math.abs(na.x - nb.x) < 1) {
      // North-South road
      const dx = Math.abs(x - na.x);
      if (dx <= halfAsphalt && z >= minZ - halfAsphalt && z <= maxZ + halfAsphalt) {
        onAsphalt = true;
      } else if (dx <= outerSidewalk && z >= minZ - outerSidewalk && z <= maxZ + outerSidewalk) {
        onSidewalk = true;
      }
    } else {
      // East-West road
      const dz = Math.abs(z - na.z);
      if (dz <= halfAsphalt && x >= minX - halfAsphalt && x <= maxX + halfAsphalt) {
        onAsphalt = true;
      } else if (dz <= outerSidewalk && x >= minX - outerSidewalk && x <= maxX + outerSidewalk) {
        onSidewalk = true;
      }
    }
  }

  if (onAsphalt) return 0.1;
  if (onSidewalk) return SIDEWALK_HEIGHT;
  return 0.04;
}

export function findNearestNode(x, z) {
  let bestId = null;
  let bestD = Infinity;
  for (const [id, n] of Object.entries(NODES)) {
    const d = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
    if (d < bestD) {
      bestD = d;
      bestId = id;
    }
  }
  return bestId;
}

export function computeGpsPath(sx, sz, tx, tz) {
  const startId = findNearestNode(sx, sz);
  const endId = findNearestNode(tx, tz);
  if (!startId || !endId) return [{ x: sx, z: sz }, { x: tx, z: tz }];
  if (startId === endId) return [{ x: sx, z: sz }, { x: tx, z: tz }];

  const dist = {};
  const prev = {};
  const visited = new Set();
  for (const id of Object.keys(NODES)) dist[id] = Infinity;
  dist[startId] = 0;

  while (true) {
    let u = null;
    let best = Infinity;
    for (const id of Object.keys(NODES)) {
      if (!visited.has(id) && dist[id] < best) {
        best = dist[id];
        u = id;
      }
    }
    if (!u || u === endId) break;
    visited.add(u);
    for (const edge of ADJACENCY[u]) {
      const alt = dist[u] + edge.dist;
      if (alt < dist[edge.to]) {
        dist[edge.to] = alt;
        prev[edge.to] = u;
      }
    }
  }

  const pts = [{ x: sx, z: sz }];
  const chain = [];
  let cur = endId;
  while (cur) {
    chain.push(NODES[cur]);
    if (cur === startId) break;
    cur = prev[cur];
  }
  chain.reverse();
  for (const n of chain) pts.push({ x: n.x, z: n.z });
  pts.push({ x: tx, z: tz });
  return pts;
}
