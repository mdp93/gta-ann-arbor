// Single source of truth for Ann Arbor geography, road lane specs, sidewalks, districts, and GPS routing.

export const WORLD_BOUNDS = {
  minX: -365,
  maxX: 725,
  minZ: -890,
  maxZ: 1180,
};

// Reserved east-west right-of-way south of Briarwood Mall for future I-94 / M-14 / US-23 Ring Highway
// (Keep free of permanent buildings and tall landmarks)
export const HIGHWAY_CORRIDOR_BOUNDS = {
  minX: -365,
  maxX: 725,
  minZ: 822,
  maxZ: 928,
};

// UM Golf Course sculpted sand bunkers & shallow water hazards for off-road surface drag & spray
export const UM_GOLF_SAND_ZONES = [
  { x: -162, z: 472, rx: 12.5, rz: 7.5 },
  { x: -112, z: 512, rx: 13.0, rz: 8.0 },
  { x: -62,  z: 468, rx: 11.5, rz: 7.0 },
  { x: -88,  z: 564, rx: 14.0, rz: 8.0 },
  { x: -172, z: 558, rx: 12.5, rz: 7.5 },
  { x: -262, z: 556, rx: 11.5, rz: 7.0 },
];

export const UM_GOLF_WATER_ZONES = [
  { x: -140, z: 516, rx: 13.0, rz: 8.5 },
  { x: -50,  z: 534, rx: 12.0, rz: 8.0 },
];

// Mcity specialized test surface strips (brick/cobblestone urban street & unpaved gravel test strip)
export const MCITY_BRICK_ZONE = { minX: 465.0, maxX: 478.4, minZ: -654.5, maxZ: -644.5 };
export const MCITY_GRAVEL_ZONE = { minX: 455.0, maxX: 465.0, minZ: -636.5, maxZ: -612.0 };

export const RIVER_Z = -300;
export const RIVER_HALF_WIDTH = 33; // Z = -333 to -267
export const RIVER_WATER_Y = -1.45;
export const RIVER_BED_DEEP_Y = -2.45;

// Real-world Argo Canoe Livery position on the North Bank below Wall/Bonisteel Blvd, west of Broadway
export const ARGO_LIVERY_POS = {
  x: -248.0,
  z: -352.0,
  rackX: -234.5,
  rackZ: -340.5,
  launchPadX: -230.0,
  launchPadZ: -334.2,
  waterLaunchX: -227.5,
  waterLaunchZ: -319.5,
};

// Downstream Nichols Arboretum / Hospital river takeout & float-bonus milestone
export const ARB_BEACH_TAKEOUT = {
  x: 318.0,
  z: -268.0,
  triggerX: 268.0,
  bonusCash: 350,
};

// Walkable low wooden riverside docks, stairs & sloped boat/tube launch ramps
export const RIVER_DOCK_ZONES = [
  // Argo Canoe Livery upper boardwalk & stairs stepping down to water dock
  { id: 'argo_stairs', minX: -253.5, maxX: -235.5, minZ: -343.5, maxZ: -335.2, z0: -343.5, y0: 0.08, z1: -335.2, y1: -1.14 },
  // Argo Canoe Livery waterside timber dock (0.31m above water surface — easy climb-out!)
  { id: 'argo_dock', minX: -252.5, maxX: -235.5, minZ: -335.2, maxZ: -326.8, y: -1.14 },
  // Argo Canoe Livery sloped timber & pebble launch ramp right into the Huron River
  { id: 'argo_ramp', minX: -235.5, maxX: -224.5, minZ: -338.0, maxZ: -323.5, z0: -338.0, y0: 0.06, z1: -323.5, y1: -1.85 },
  // Broadway / Kellogg North Bank timber wading dock
  { id: 'kellogg_dock', minX: -188.5, maxX: -179.5, minZ: -334.6, maxZ: -327.6, y: -1.15 },
  // Huron Towers North Bank riverside dock
  { id: 'huron_towers_dock', minX: 91.5, maxX: 100.5, minZ: -334.6, maxZ: -327.5, y: -1.15 },
  // Gallup Park Canoe Livery waterside dock step
  { id: 'gallup_dock', minX: 170.5, maxX: 181.5, minZ: -335.5, maxZ: -327.6, y: -1.15 },
  // Nichols Arboretum Beach wooden takeout dock
  { id: 'arb_dock', minX: 322.5, maxX: 333.5, minZ: -272.6, maxZ: -264.5, y: -1.14 },
];

export const ROAD_WIDTH = 16;          // Asphalt width (-8.0 to +8.0 from centerline)
export const SIDEWALK_WIDTH = 5.4;     // Wide walkable sidewalk on each side (8.0 to 13.4 from centerline)
export const SIDEWALK_HEIGHT = 0.24;   // Raised concrete curb height

// Planar intersection nodes
export const NODES = {
  // Far North — Traverwood Dr / Commonwealth Blvd / Green Ct Loop (Z = -855)
  trv_duf:   { id: 'trv_duf',   x: -205, z: -855 },
  trv_div:   { id: 'trv_div',   x: -110, z: -855 },
  trv_nix:   { id: 'trv_nix',   x: 258,  z: -855 },
  trv_hur:   { id: 'trv_hur',   x: 415,  z: -855 },
  trv_grn:   { id: 'trv_grn',   x: 565,  z: -855 },
  trv_us23:  { id: 'trv_us23',  x: 695,  z: -855 },

  // Plymouth Rd — 4-Lane Northern Boundary of UM North Campus (Z = -715)
  ply_wal:   { id: 'ply_wal',   x: -335, z: -715 },
  ply_duf:   { id: 'ply_duf',   x: -205, z: -715 },
  ply_div:   { id: 'ply_div',   x: -110, z: -715 },
  ply_beal:  { id: 'ply_beal',  x: 162,  z: -715 },
  ply_nix:   { id: 'ply_nix',   x: 258,  z: -715 },
  ply_hur:   { id: 'ply_hur',   x: 415,  z: -715 },
  ply_grn:   { id: 'ply_grn',   x: 565,  z: -715 },
  ply_us23:  { id: 'ply_us23',  x: 695,  z: -715 },

  // North Campus — Hubbard Rd & Baxter Rd Spine (Z = -585, framing Northwood I–IV, NCRC+UMTRI & Mcity!)
  hub_duf:   { id: 'hub_duf',   x: -205, z: -585 },
  hub_div:   { id: 'hub_div',   x: -110, z: -585 },
  hub_beal:  { id: 'hub_beal',  x: 162,  z: -585 },
  hub_mci:   { id: 'hub_mci',   x: 258,  z: -585 },
  bax_hur:   { id: 'bax_hur',   x: 415,  z: -585 },
  bax_grn:   { id: 'bax_grn',   x: 565,  z: -585 },
  bax_us23:  { id: 'bax_us23',  x: 695,  z: -585 },

  // North Campus — Duffield Loop (West, Z = -485) & Hayward St (East, Z = -485)
  // No bisecting car road between Murfin (-110) and Beal (162) — forms the combined North Campus Quad!
  hay_duf:   { id: 'hay_duf',   x: -205, z: -485 },
  hay_div:   { id: 'hay_div',   x: -110, z: -485 },
  hay_beal:  { id: 'hay_beal',  x: 162,  z: -485 },
  hay_glen:  { id: 'hay_glen',  x: 240,  z: -485 },
  hay_hur:   { id: 'hay_hur',   x: 415,  z: -485 },

  // North Campus — Wall St, Bonisteel Blvd & Fuller Ct (Z = -380)
  bon_wal:   { id: 'bon_wal',   x: -335, z: -380 },
  bon_duf:   { id: 'bon_duf',   x: -205, z: -380 },
  bon_div:   { id: 'bon_div',   x: -110, z: -380 },
  bon_beal:  { id: 'bon_beal',  x: 162,  z: -380 },
  bon_glen:  { id: 'bon_glen',  x: 240,  z: -380 },
  bon_hur:   { id: 'bon_hur',   x: 415,  z: -380 },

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

  // Hoover Ave / Hill St (Z = 240)
  hoo_ash:   { id: 'hoo_ash',   x: -300, z: 240 },
  hoo_main:  { id: 'hoo_main',  x: -220, z: 240 },
  hoo_div:   { id: 'hoo_div',   x: -110, z: 240 },
  hoo_state: { id: 'hoo_state', x: 0,    z: 240 },
  hoo_eastu: { id: 'hoo_eastu', x: 120,  z: 240 },
  hoo_glen:  { id: 'hoo_glen',  x: 240,  z: 240 },
  hoo_bald:  { id: 'hoo_bald',  x: 365,  z: 240 },

  // Burns Park Neighborhood - Wells St (Z = 325, east & west gates of Burns Park)
  wel_state: { id: 'wel_state', x: 0,    z: 325 },
  wel_eastu: { id: 'wel_eastu', x: 120,  z: 325 },
  wel_pack:  { id: 'wel_pack',  x: 240,  z: 325 },
  wel_bald:  { id: 'wel_bald',  x: 365,  z: 325 },

  // Stadium Blvd (Z = 410)
  sta_ash:   { id: 'sta_ash',   x: -300, z: 410 },
  sta_main:  { id: 'sta_main',  x: -220, z: 410 },
  sta_state: { id: 'sta_state', x: 0,    z: 410 },
  sta_ind:   { id: 'sta_ind',   x: 120,  z: 410 },
  sta_stone: { id: 'sta_stone', x: 240,  z: 410 },
  sta_bald:  { id: 'sta_bald',  x: 365,  z: 410 },

  // Lower Burns Park - Granger Ave (Z = 510)
  gra_state: { id: 'gra_state', x: 0,    z: 510 },
  gra_ind:   { id: 'gra_ind',   x: 120,  z: 510 },
  gra_stone: { id: 'gra_stone', x: 240,  z: 510 },
  gra_bald:  { id: 'gra_bald',  x: 365,  z: 510 },

  // South Side - W & E Eisenhower Pkwy (Z = 615)
  eis_ash:   { id: 'eis_ash',   x: -300, z: 615 },
  eis_main:  { id: 'eis_main',  x: -220, z: 615 },
  eis_briar: { id: 'eis_briar', x: -95,  z: 615 },
  eis_state: { id: 'eis_state', x: 0,    z: 615 },
  eis_ind:   { id: 'eis_ind',   x: 120,  z: 615 },
  eis_stone: { id: 'eis_stone', x: 240,  z: 615 },
  eis_platt: { id: 'eis_platt', x: 365,  z: 615 },

  // South Side - Boardwalk Loop (Z = 738, linking Briarwood East Ring Road -> Kensington/Boardwalk -> Buhr Park & Packard/Stone School)
  bwk_state: { id: 'bwk_state', x: 0,    z: 738 },
  bwk_ind:   { id: 'bwk_ind',   x: 120,  z: 738 },
  bwk_stone: { id: 'bwk_stone', x: 240,  z: 738 },

  // South Side - Briarwood Circle South & Victors Way (Z = 805, north of I-94 Corridor)
  bri_sw:    { id: 'bri_sw',    x: -300, z: 805 },
  bri_smid:  { id: 'bri_smid',  x: -95,  z: 805 },
  bri_se:    { id: 'bri_se',    x: 0,    z: 805 },
  vic_ind:   { id: 'vic_ind',   x: 120,  z: 805 },
  vic_stone: { id: 'vic_stone', x: 240,  z: 805 },
  vic_platt: { id: 'vic_platt', x: 365,  z: 805 },

  // South Side - W & E Ellsworth Rd (Z = 945, south of Reserved I-94 Corridor)
  ell_ash:   { id: 'ell_ash',   x: -300, z: 945 },
  ell_main:  { id: 'ell_main',  x: -160, z: 945 },
  ell_state: { id: 'ell_state', x: 0,    z: 945 },
  ell_air:   { id: 'ell_air',   x: 120,  z: 945 },
  ell_stone: { id: 'ell_stone', x: 240,  z: 945 },
  ell_platt: { id: 'ell_platt', x: 365,  z: 945 },

  // South Side - Airport Dr (Z = 1025) & Airport Blvd / Costco Loop (Z = 1075)
  air_west:  { id: 'air_west',  x: -300, z: 1025 },
  air_term:  { id: 'air_term',  x: -160, z: 1025 },
  air_state: { id: 'air_state', x: 0,    z: 1025 },
  cos_sw:    { id: 'cos_sw',    x: 120,  z: 1075 },
  cos_se:    { id: 'cos_se',    x: 365,  z: 1075 },
};

// laneStyle:
// - '4lane'     : Double yellow centerline + dashed white multi-lane dividers + turn arrow stencils + stop bars
// - 'bike_ave'  : Double yellow / center turn pocket + Ann Arbor emerald-green protected bike lanes + bike stencils
// - '2lane'     : Double yellow centerline + white shoulder fog lines + 25 MPH / turn arrow stencils
export const ROADS = [
  // East-West: Traverwood Dr / Commonwealth Blvd / Green Ct (North Plymouth Access Loop)
  { a: 'trv_duf',   b: 'trv_div',   name: 'Upland Green Dr',      laneStyle: '2lane',    speedLimit: 25 },
  { a: 'trv_div',   b: 'trv_nix',   name: 'Commonwealth Blvd',    laneStyle: '2lane',    speedLimit: 30 },
  { a: 'trv_nix',   b: 'trv_hur',   name: 'Traverwood Dr',        laneStyle: '2lane',    speedLimit: 30 },
  { a: 'trv_hur',   b: 'trv_grn',   name: 'Green Ct',             laneStyle: '2lane',    speedLimit: 30 },
  { a: 'trv_grn',   b: 'trv_us23',  name: 'Green Ct E',           laneStyle: '2lane',    speedLimit: 30 },

  // East-West: Plymouth Rd (4-Lane Commercial, Grocery, Dining & Hotel Corridor!)
  { a: 'ply_wal',   b: 'ply_duf',   name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_duf',   b: 'ply_div',   name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35, hasBusBox: true },
  { a: 'ply_div',   b: 'ply_beal',  name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_beal',  b: 'ply_nix',   name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_nix',   b: 'ply_hur',   name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 35, hasBusBox: true },
  { a: 'ply_hur',   b: 'ply_grn',   name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 40 },
  { a: 'ply_grn',   b: 'ply_us23',  name: 'Plymouth Rd',          laneStyle: '4lane',    speedLimit: 40 },

  // East-West: Hubbard Rd & Baxter Rd (Northwood I–IV, NCRC+UMTRI & Mcity Spine!)
  { a: 'hub_duf',   b: 'hub_div',   name: 'Duffield / Cram Dr',   laneStyle: '2lane',    speedLimit: 25, hasBusBox: true },
  { a: 'hub_div',   b: 'hub_beal',  name: 'Hubbard Rd',           laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
  { a: 'hub_beal',  b: 'hub_mci',   name: 'Hubbard Rd',           laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hub_mci',   b: 'bax_hur',   name: 'Baxter Rd',            laneStyle: '2lane',    speedLimit: 25 },
  { a: 'bax_hur',   b: 'bax_grn',   name: 'Baxter Rd',            laneStyle: '2lane',    speedLimit: 30 },
  { a: 'bax_grn',   b: 'bax_us23',  name: 'Baxter / Earhart Dr',  laneStyle: '2lane',    speedLimit: 30 },

  // East-West: Duffield St (West) & Hayward St (East — stops at Beal Ave so Quad stays car-free!)
  { a: 'hay_duf',   b: 'hay_div',   name: 'Duffield St',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hay_beal',  b: 'hay_glen',  name: 'Hayward St',           laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hay_glen',  b: 'hay_hur',   name: 'Hayward / Hubbard S',  laneStyle: '2lane',    speedLimit: 25 },

  // East-West: Wall St, Bonisteel Blvd & Fuller Ct (Kellogg Eye, School of Music & Huron Towers!)
  { a: 'bon_wal',   b: 'bon_duf',   name: 'Wall St',              laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'bon_duf',   b: 'bon_div',   name: 'Wall St',              laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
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
  { a: 'sou_eastu', b: 'sou_glen',  name: 'South University Ave', laneStyle: 'bike_ave', speedLimit: 25 },

  // East-West: Hoover Ave / Hill St / Cambridge Rd
  { a: 'hoo_ash',   b: 'hoo_main',  name: 'W Hoover Ave',         laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hoo_main',  b: 'hoo_div',   name: 'E Hoover Ave',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hoo_div',   b: 'hoo_state', name: 'E Hoover Ave',         laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hoo_state', b: 'hoo_eastu', name: 'Hill St',              laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hoo_eastu', b: 'hoo_glen',  name: 'Hill St',              laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hoo_glen',  b: 'hoo_bald',  name: 'Cambridge Rd',         laneStyle: '2lane',    speedLimit: 25 },

  // East-West: Wells St (Burns Park Residential Streets flanking Burns Park!)
  { a: 'wel_state', b: 'wel_eastu', name: 'Wells St',             laneStyle: '2lane',    speedLimit: 25 },
  { a: 'wel_pack',  b: 'wel_bald',  name: 'Wells St',             laneStyle: '2lane',    speedLimit: 25 },

  // East-West: Stadium Blvd
  { a: 'sta_ash',   b: 'sta_main',  name: 'W Stadium Blvd',       laneStyle: '4lane',    speedLimit: 35 },
  { a: 'sta_main',  b: 'sta_state', name: 'E Stadium Blvd',       laneStyle: '4lane',    speedLimit: 35 },
  { a: 'sta_state', b: 'sta_ind',   name: 'E Stadium Blvd',       laneStyle: '4lane',    speedLimit: 35 },
  { a: 'sta_ind',   b: 'sta_stone', name: 'E Stadium Blvd',       laneStyle: '4lane',    speedLimit: 35 },
  { a: 'sta_stone', b: 'sta_bald',  name: 'E Stadium Blvd',       laneStyle: '2lane',    speedLimit: 30 },

  // East-West: Granger Ave (Lower Burns Park Tree-Lined Residential Corridor)
  { a: 'gra_state', b: 'gra_ind',   name: 'Granger Ave',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'gra_ind',   b: 'gra_stone', name: 'Granger Ave',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'gra_stone', b: 'gra_bald',  name: 'Granger Ave',          laneStyle: '2lane',    speedLimit: 25 },

  // East-West: W & E Eisenhower Pkwy (Major South Side 4-Lane Arterial!)
  { a: 'eis_ash',   b: 'eis_main',  name: 'W Eisenhower Pkwy',    laneStyle: '4lane',    speedLimit: 40 },
  { a: 'eis_main',  b: 'eis_briar', name: 'W Eisenhower Pkwy',    laneStyle: '4lane',    speedLimit: 40, hasBusBox: true },
  { a: 'eis_briar', b: 'eis_state', name: 'W Eisenhower Pkwy',    laneStyle: '4lane',    speedLimit: 40 },
  { a: 'eis_state', b: 'eis_ind',   name: 'E Eisenhower Pkwy',    laneStyle: '4lane',    speedLimit: 40, hasBusBox: true },
  { a: 'eis_ind',   b: 'eis_stone', name: 'E Eisenhower Pkwy',    laneStyle: '4lane',    speedLimit: 40 },
  { a: 'eis_stone', b: 'eis_platt', name: 'E Eisenhower Pkwy',    laneStyle: '4lane',    speedLimit: 40 },

  // East-West: Boardwalk Loop (Linking Briarwood Mall East Gate -> Kensington/Boardwalk Cluster -> Buhr Park)
  { a: 'bwk_state', b: 'bwk_ind',   name: 'Boardwalk Loop',       laneStyle: '2lane',    speedLimit: 30 },
  { a: 'bwk_ind',   b: 'bwk_stone', name: 'Boardwalk Loop',       laneStyle: '2lane',    speedLimit: 30 },

  // East-West: Briarwood Circle South & Victors Way
  { a: 'bri_sw',    b: 'bri_smid',  name: 'Briarwood Cir',        laneStyle: '4lane',    speedLimit: 35 },
  { a: 'bri_smid',  b: 'bri_se',    name: 'Briarwood Cir',        laneStyle: '4lane',    speedLimit: 35, hasBusBox: true },
  { a: 'bri_se',    b: 'vic_ind',   name: 'Victors Way',          laneStyle: '4lane',    speedLimit: 35 },
  { a: 'vic_ind',   b: 'vic_stone', name: 'Victors Way',          laneStyle: '2lane',    speedLimit: 30 },
  { a: 'vic_stone', b: 'vic_platt', name: 'Hilton Blvd',          laneStyle: '2lane',    speedLimit: 30 },

  // East-West: W & E Ellsworth Rd (South of Reserved I-94 Highway Corridor)
  { a: 'ell_ash',   b: 'ell_main',  name: 'W Ellsworth Rd',       laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ell_main',  b: 'ell_state', name: 'W Ellsworth Rd',       laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ell_state', b: 'ell_air',   name: 'E Ellsworth Rd',       laneStyle: '4lane',    speedLimit: 40 },
  { a: 'ell_air',   b: 'ell_stone', name: 'E Ellsworth Rd',       laneStyle: '4lane',    speedLimit: 40 },
  { a: 'ell_stone', b: 'ell_platt', name: 'E Ellsworth Rd',       laneStyle: '4lane',    speedLimit: 35 },

  // East-West: Airport Dr & Airport Blvd (ARB Terminal & Costco Wholesale Access)
  { a: 'air_west',  b: 'air_term',  name: 'Airport Dr',           laneStyle: '2lane',    speedLimit: 30 },
  { a: 'air_term',  b: 'air_state', name: 'Airport Dr',           laneStyle: '4lane',    speedLimit: 30 },
  { a: 'cos_sw',    b: 'cos_se',    name: 'Airport Blvd',         laneStyle: '4lane',    speedLimit: 35 },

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

  // North-South: Maiden Ln (West Broadway Loop), Upland / Broadway St (NCRB, Bursley & Lower Town) & Murfin Ave / Division St
  { a: 'ply_wal',   b: 'bon_wal',   name: 'Maiden Ln',            laneStyle: '2lane',    speedLimit: 25 },
  { a: 'trv_duf',   b: 'ply_duf',   name: 'Upland Dr',            laneStyle: '2lane',    speedLimit: 25 },
  { a: 'ply_duf',   b: 'hub_duf',   name: 'Broadway St',          laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'hub_duf',   b: 'hay_duf',   name: 'Broadway St',          laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'hay_duf',   b: 'bon_duf',   name: 'Broadway St',          laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'trv_div',   b: 'ply_div',   name: 'Murfin / Upland E',    laneStyle: '2lane',    speedLimit: 30 },
  { a: 'ply_div',   b: 'hub_div',   name: 'Murfin Ave',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hub_div',   b: 'hay_div',   name: 'Murfin Ave',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hay_div',   b: 'bon_div',   name: 'Murfin Ave',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'dep_div',   b: 'hur_div',   name: 'N Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hur_div',   b: 'lib_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_div',   b: 'wil_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'wil_div',   b: 'sou_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_div',   b: 'hoo_div',   name: 'S Division St',        laneStyle: 'bike_ave', speedLimit: 25 },

  // North-South: Bishop St / Beal Ave (Northwood I-II / IV Divider & East Perimeter of North Campus Quad)
  { a: 'ply_beal',  b: 'hub_beal',  name: 'Bishop St',            laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hub_beal',  b: 'hay_beal',  name: 'Beal Ave',             laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
  { a: 'hay_beal',  b: 'bon_beal',  name: 'Beal Ave',             laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },

  // North-South: State St (UM Signature Bike & Transit Corridor!)
  { a: 'dep_state', b: 'hur_state', name: 'N State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hur_state', b: 'lib_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'lib_state', b: 'wil_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25, hasBusBox: true },
  { a: 'wil_state', b: 'sou_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_state', b: 'hoo_state', name: 'S State St',           laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'hoo_state', b: 'wel_state', name: 'S State St',           laneStyle: '4lane',    speedLimit: 30 },
  { a: 'wel_state', b: 'sta_state', name: 'S State St',           laneStyle: '4lane',    speedLimit: 30 },

  // North-South: East Medical Center Dr / Zina Pitcher / East University Ave
  { a: 'dep_med',   b: 'hur_eastu', name: 'E Medical Center Dr',  laneStyle: '4lane',    speedLimit: 25, hasBusBox: true },
  { a: 'hur_eastu', b: 'nu_eastu',  name: 'Zina Pitcher Pl',      laneStyle: '2lane',    speedLimit: 25 },
  { a: 'nu_eastu',  b: 'sou_eastu', name: 'East University Ave',  laneStyle: 'bike_ave', speedLimit: 25 },
  { a: 'sou_eastu', b: 'hoo_eastu', name: 'East University Ave',  laneStyle: '2lane',    speedLimit: 25 },

  // North-South: Nixon Rd (terminating at Plymouth Rd!), McIntyre Dr (stopping at Hubbard Rd!), Fuller Rd, Huron Pkwy & Green Rd
  { a: 'trv_nix',   b: 'ply_nix',   name: 'Nixon Rd',             laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_nix',   b: 'hub_mci',   name: 'McIntyre Dr',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'hay_glen',  b: 'bon_glen',  name: 'Fuller Rd',            laneStyle: '4lane',    speedLimit: 35 },
  { a: 'trv_hur',   b: 'ply_hur',   name: 'Huron Pkwy',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_hur',   b: 'bax_hur',   name: 'Huron Pkwy',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'bax_hur',   b: 'hay_hur',   name: 'Huron Pkwy',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'hay_hur',   b: 'bon_hur',   name: 'Huron Pkwy',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'trv_grn',   b: 'ply_grn',   name: 'Green Rd',             laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ply_grn',   b: 'bax_grn',   name: 'Green Rd',             laneStyle: '4lane',    speedLimit: 35 },
  { a: 'trv_us23',  b: 'ply_us23',  name: 'Earhart Rd',           laneStyle: '2lane',    speedLimit: 35 },
  { a: 'ply_us23',  b: 'bax_us23',  name: 'Earhart Rd',           laneStyle: '2lane',    speedLimit: 35 },
  { a: 'dep_glen',  b: 'hur_glen',  name: 'Glen Ave',             laneStyle: '4lane',    speedLimit: 30 },
  { a: 'hur_glen',  b: 'nu_glen',   name: 'Observatory St',       laneStyle: '2lane',    speedLimit: 25 },
  { a: 'nu_glen',   b: 'sou_glen',  name: 'Observatory St',       laneStyle: '2lane',    speedLimit: 25 },
  { a: 'sou_glen',  b: 'hoo_glen',  name: 'Observatory St',       laneStyle: '2lane',    speedLimit: 25 },

  // North-South: South Side Extensions (Ann Arbor-Saline, S Main, S State, Industrial, Stone School, Platt & Airport)
  { a: 'sta_ash',   b: 'eis_ash',   name: 'Ann Arbor-Saline Rd',  laneStyle: '4lane',    speedLimit: 35 },
  { a: 'eis_ash',   b: 'bri_sw',    name: 'Briarwood Cir W',      laneStyle: '4lane',    speedLimit: 35 },
  { a: 'bri_sw',    b: 'ell_ash',   name: 'Lohr Rd Overpass',     laneStyle: '4lane',    speedLimit: 40 },
  { a: 'ell_ash',   b: 'air_west',  name: 'Lohr Rd',              laneStyle: '2lane',    speedLimit: 30 },
  { a: 'ell_main',  b: 'air_term',  name: 'Airport Dr W',         laneStyle: '2lane',    speedLimit: 30 },
  { a: 'sta_main',  b: 'eis_main',  name: 'S Main St',            laneStyle: '4lane',    speedLimit: 35 },
  { a: 'sta_state', b: 'gra_state', name: 'S State St',           laneStyle: '4lane',    speedLimit: 35, hasBusBox: true },
  { a: 'gra_state', b: 'eis_state', name: 'S State St',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'eis_state', b: 'bwk_state', name: 'S State St',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'bwk_state', b: 'bri_se',    name: 'S State St',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'bri_se',    b: 'ell_state', name: 'S State St Overpass',  laneStyle: '4lane',    speedLimit: 40 },
  { a: 'ell_state', b: 'air_state', name: 'S State Rd',           laneStyle: '4lane',    speedLimit: 35 },
  { a: 'hoo_eastu', b: 'wel_eastu', name: 'Lincoln Ave',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'wel_eastu', b: 'sta_ind',   name: 'Lincoln Ave',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'sta_ind',   b: 'gra_ind',   name: 'S Industrial Hwy',     laneStyle: '2lane',    speedLimit: 30 },
  { a: 'gra_ind',   b: 'eis_ind',   name: 'S Industrial Hwy',     laneStyle: '2lane',    speedLimit: 30 },
  { a: 'eis_ind',   b: 'bwk_ind',   name: 'Boardwalk Dr',         laneStyle: '2lane',    speedLimit: 30 },
  { a: 'bwk_ind',   b: 'vic_ind',   name: 'Boardwalk Dr',         laneStyle: '2lane',    speedLimit: 30 },
  { a: 'ell_air',   b: 'cos_sw',    name: 'Airport Blvd',         laneStyle: '4lane',    speedLimit: 35 },
  { a: 'hoo_glen',  b: 'wel_pack',  name: 'Packard St',           laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'wel_pack',  b: 'sta_stone', name: 'Packard St',           laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'sta_stone', b: 'gra_stone', name: 'Packard / Stone School', laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'gra_stone', b: 'eis_stone', name: 'Packard / Stone School', laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'eis_stone', b: 'bwk_stone', name: 'Stone School Rd',      laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'bwk_stone', b: 'vic_stone', name: 'Stone School Rd',      laneStyle: 'bike_ave', speedLimit: 30 },
  { a: 'vic_stone', b: 'ell_stone', name: 'Stone School Overpass',laneStyle: '4lane',    speedLimit: 35 },
  { a: 'hoo_bald',  b: 'wel_bald',  name: 'Baldwin Ave',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'wel_bald',  b: 'sta_bald',  name: 'Baldwin Ave',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'sta_bald',  b: 'gra_bald',  name: 'Baldwin Ave',          laneStyle: '2lane',    speedLimit: 25 },
  { a: 'gra_bald',  b: 'eis_platt', name: 'Baldwin / Platt Rd',   laneStyle: '2lane',    speedLimit: 30 },
  { a: 'eis_platt', b: 'vic_platt', name: 'Platt Rd',             laneStyle: '4lane',    speedLimit: 35 },
  { a: 'ell_platt', b: 'cos_se',    name: 'Platt Rd S',           laneStyle: '4lane',    speedLimit: 35 },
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

// Precomputed axis-aligned road rects & per-node branch lookup for fast O(1)/microsecond pedestrian & traffic queries
export const ROAD_RECTS = ROADS.map((r) => {
  const na = NODES[r.a];
  const nb = NODES[r.b];
  const isNS = Math.abs(na.x - nb.x) < 1;
  return {
    road: r,
    a: r.a,
    b: r.b,
    name: r.name,
    isNS,
    isBridge: Boolean(r.isBridge),
    axisCoord: isNS ? na.x : na.z,
    minX: Math.min(na.x, nb.x),
    maxX: Math.max(na.x, nb.x),
    minZ: Math.min(na.z, nb.z),
    maxZ: Math.max(na.z, nb.z),
    len: Math.hypot(nb.x - na.x, nb.z - na.z),
  };
});

export const INTERSECTION_INFO_CACHE = {};
for (const nodeId of Object.keys(NODES)) {
  INTERSECTION_INFO_CACHE[nodeId] = getIntersectionInfo(nodeId);
}

// Returns true if (x, z) falls inside any active road asphalt carriageway (including intersection boxes)
export function isPointOnRoadAsphalt(x, z, margin = 0) {
  const hw = ROAD_WIDTH * 0.5 + margin;
  for (let i = 0; i < ROAD_RECTS.length; i++) {
    const r = ROAD_RECTS[i];
    if (r.isNS) {
      if (Math.abs(x - r.axisCoord) <= hw && z >= r.minZ - hw && z <= r.maxZ + hw) {
        return true;
      }
    } else if (Math.abs(z - r.axisCoord) <= hw && x >= r.minX - hw && x <= r.maxX + hw) {
      return true;
    }
  }
  return false;
}

// Returns true if (x, z) lies inside a painted intersection crosswalk strip (between curb ramps)
export function isPointInCrosswalk(x, z, pad = 0.85) {
  const halfRoad = ROAD_WIDTH * 0.5; // 8.0
  const cwMin = halfRoad - pad;
  const cwMax = halfRoad + 2.85 + pad;
  const span = halfRoad + 1.4;
  for (const [nodeId, node] of Object.entries(NODES)) {
    const dx = x - node.x;
    const dz = z - node.z;
    if (Math.abs(dx) > cwMax || Math.abs(dz) > cwMax) continue;
    const info = INTERSECTION_INFO_CACHE[nodeId];
    if (!info) continue;
    const b = info.branches;
    // Crossing N/S branches (crosswalk runs horizontally at z = node.z +/- 9.35)
    if (b.north && dz <= -cwMin && dz >= -cwMax && Math.abs(dx) <= span) return true;
    if (b.south && dz >= cwMin && dz <= cwMax && Math.abs(dx) <= span) return true;
    // Crossing E/W branches (crosswalk runs vertically at x = node.x +/- 9.35)
    if (b.west && dx <= -cwMin && dx >= -cwMax && Math.abs(dz) <= span) return true;
    if (b.east && dx >= cwMin && dx <= cwMax && Math.abs(dz) <= span) return true;
  }
  return false;
}

// Push a point off active road asphalt onto the nearest raised sidewalk edge (returns { x, z, moved })
export function pushPointOffRoadAsphalt(x, z, targetOffset = 9.8) {
  let px = x;
  let pz = z;
  let moved = false;
  const hw = ROAD_WIDTH * 0.5 + 0.25;
  for (let pass = 0; pass < 3; pass++) {
    let hit = false;
    for (let i = 0; i < ROAD_RECTS.length; i++) {
      const r = ROAD_RECTS[i];
      if (r.isNS) {
        const dx = px - r.axisCoord;
        if (Math.abs(dx) <= hw && pz >= r.minZ - hw && pz <= r.maxZ + hw) {
          const sign = dx >= 0 ? 1 : -1;
          px = r.axisCoord + sign * targetOffset;
          hit = true;
          moved = true;
        }
      } else {
        const dz = pz - r.axisCoord;
        if (Math.abs(dz) <= hw && px >= r.minX - hw && px <= r.maxX + hw) {
          const sign = dz >= 0 ? 1 : -1;
          pz = r.axisCoord + sign * targetOffset;
          hit = true;
          moved = true;
        }
      }
    }
    if (!hit) break;
  }
  return { x: px, z: pz, moved };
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
  { name: 'PLYMOUTH RD COMMERCIAL CORRIDOR',     minX: -365, maxX: 415, minZ: -890, maxZ: -710 },
  { name: 'PLYMOUTH GREEN & NORTH HOTELS',       minX: 415,  maxX: 725, minZ: -890, maxZ: -710 },
  { name: 'DOUBLETREE & GREEN RD GATEWAY',       minX: 565,  maxX: 725, minZ: -710, maxZ: -575 },
  { name: 'MCITY AUTONOMOUS TEST FACILITY',      minX: 415,  maxX: 565, minZ: -710, maxZ: -575 },
  { name: 'NCRC & UMTRI RESEARCH COMPLEX',       minX: 258,  maxX: 415, minZ: -710, maxZ: -575 },
  { name: 'NORTHWOOD I–IV COMMUNITY HOUSING',    minX: -110, maxX: 258, minZ: -710, maxZ: -580 },
  { name: 'NORTHWOOD V — STONE RD TOWNHOMES',    minX: 295,  maxX: 420, minZ: -580, maxZ: -385 },
  { name: 'EAST ENGINEERING — FXB & ROBOTICS',   minX: 165,  maxX: 295, minZ: -580, maxZ: -480 },
  { name: 'MITCHELL FIELD RIVERFRONT',           minX: -102, maxX: 35,  minZ: -372, maxZ: -335 },
  { name: 'HURON TOWERS RIVERFRONT',             minX: 35,   maxX: 118, minZ: -372, maxZ: -335 },
  { name: 'GALLUP PARK & RIVER TRAILS',          minX: 118,  maxX: 230, minZ: -372, maxZ: -335 },
  { name: 'NORTH CAMPUS — GERSTACKER GROVE',     minX: -115, maxX: 168, minZ: -595, maxZ: -375 },
  { name: 'LOWER TOWN — BROADWAY & WALL ST',     minX: -365, maxX: -205,minZ: -715, maxZ: -335 },
  { name: 'NORTH CAMPUS — NCRB & BURSLEY',       minX: -205, maxX: -115,minZ: -715, maxZ: -485 },
  { name: 'NORTH CAMPUS — BURSLEY & MUSIC',      minX: -365, maxX: 725, minZ: -710, maxZ: -335 },
  { name: 'HURON RIVER VALLEY',                  minX: -365, maxX: 725, minZ: -335, maxZ: -265 },
  { name: "KERRYTOWN & ZINGERMAN'S",             minX: -280, maxX: 10,  minZ: -265, maxZ: -135 },
  { name: 'INGALLS MALL — NORTH QUAD & RACKHAM', minX: 5,    maxX: 108, minZ: -125, maxZ: -45 },
  { name: 'MICHIGAN MEDICINE MEDICAL CENTER',    minX: 10,   maxX: 252, minZ: -265, maxZ: -45 },
  { name: 'DOWNTOWN — MAIN & ASHLEY ST',         minX: -365, maxX: -125,minZ: -135, maxZ: 240 },
  { name: 'STATE STREET & NICKELS',              minX: -145, maxX: 5,   minZ: -135, maxZ: 155 },
  { name: 'CENTRAL CAMPUS — THE DIAG',           minX: 5,    maxX: 112, minZ: -45,  maxZ: 145 },
  { name: 'SOUTH UNIVERSITY (SOUTH U)',          minX: 112,  maxX: 250, minZ: 68,   maxZ: 238 },
  { name: 'SOUTH UNIVERSITY & LAW QUAD',         minX: 5,    maxX: 112, minZ: 145,  maxZ: 238 },
  { name: 'NICHOLS ARBORETUM (THE ARB)',         minX: 250,  maxX: 725, minZ: -265, maxZ: 238 },
  { name: 'STADIUM DISTRICT — BIG HOUSE',        minX: -280, maxX: 8,   minZ: 240,  maxZ: 424 },
  { name: 'UM GOLF COURSE & CLUBHOUSE',          minX: -365, maxX: 15,  minZ: 424,  maxZ: 605 },
  { name: 'BURNS PARK NEIGHBORHOOD',             minX: 8,    maxX: 725, minZ: 238,  maxZ: 605 },
  { name: 'BUHR PARK & PACKARD CORRIDOR',        minX: 240,  maxX: 725, minZ: 605,  maxZ: 822 },
  { name: 'EISENHOWER & BOARDWALK DISTRICT',     minX: 8,    maxX: 240, minZ: 605,  maxZ: 822 },
  { name: 'EISENHOWER & BRIARWOOD MALL',         minX: -365, maxX: 8,   minZ: 605,  maxZ: 822 },
  { name: 'I-94 RING HIGHWAY CORRIDOR',          minX: -365, maxX: 725, minZ: 822,  maxZ: 928 },
  { name: 'COSTCO WHOLESALE & AIRPORT BLVD',     minX: 112,  maxX: 725, minZ: 928,  maxZ: 1090 },
  { name: 'ANN ARBOR MUNICIPAL AIRPORT (ARB)',   minX: -365, maxX: 725, minZ: 928,  maxZ: 1185 },
];

export function getOffroadSurfaceAt(x, z) {
  // Fast check for Mcity specialized road surface test strips (gravel & brick/cobblestone)
  if (x >= 454 && x <= 480 && z >= -656 && z <= -611) {
    if (
      x >= MCITY_GRAVEL_ZONE.minX && x <= MCITY_GRAVEL_ZONE.maxX &&
      z >= MCITY_GRAVEL_ZONE.minZ && z <= MCITY_GRAVEL_ZONE.maxZ
    ) {
      return 'gravel';
    }
    if (
      x >= MCITY_BRICK_ZONE.minX && x <= MCITY_BRICK_ZONE.maxX &&
      z >= MCITY_BRICK_ZONE.minZ && z <= MCITY_BRICK_ZONE.maxZ
    ) {
      return 'cobble';
    }
  }
  if (z < 424 || z > 602 || x < -290 || x > -13) return 'normal';
  for (const b of UM_GOLF_SAND_ZONES) {
    const nx = (x - b.x) / b.rx;
    const nz = (z - b.z) / b.rz;
    if (nx * nx + nz * nz <= 1.0) return 'sand';
  }
  for (const w of UM_GOLF_WATER_ZONES) {
    const nx = (x - w.x) / w.rx;
    const nz = (z - w.z) / w.rz;
    if (nx * nx + nz * nz <= 1.0) return 'water_hazard';
  }
  // Main Championship Fairways east of S Main St (-206..-14)
  if (x >= -206.5 && x <= -13.5 && z >= 424 && z <= 601) return 'golf_turf';
  // Southwest Nine Fairway south of Clubhouse parking lot (-286..-234, z = 526..601)
  if (x >= -286.5 && x <= -233.5 && z >= 526 && z <= 601) return 'golf_turf';
  return 'normal';
}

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

export function getRiverDockElevation(x, z) {
  if (z < RIVER_Z - RIVER_HALF_WIDTH - 14 || z > RIVER_Z + RIVER_HALF_WIDTH + 10) return null;
  for (let i = 0; i < RIVER_DOCK_ZONES.length; i++) {
    const d = RIVER_DOCK_ZONES[i];
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      if (d.y !== undefined) return d.y;
      const span = (d.z1 - d.z0) || 1;
      const t = Math.max(0, Math.min(1, (z - d.z0) / span));
      return d.y0 + (d.y1 - d.y0) * t;
    }
  }
  return null;
}

export function getHuronRiverBedElevation(x, z) {
  const dockY = getRiverDockElevation(x, z);
  if (dockY !== null) return dockY;

  const distFromCenter = Math.abs(z - RIVER_Z);
  if (distFromCenter >= 34.5) return null;

  // Natural sloped grassy & pebble riverbank from z = +/-34.5 (y = +0.04) down to shoreline z = +/-28.4 (y = -1.45)
  if (distFromCenter >= 28.4) {
    const t = (34.5 - distFromCenter) / (34.5 - 28.4);
    return 0.04 + (RIVER_WATER_Y - 0.04) * t;
  }
  // Shallow wading pebble/sand shelf from +/-28.4 (y = -1.45) down to main channel +/-23.8 (y = -2.45)
  if (distFromCenter >= 23.8) {
    const t = (28.4 - distFromCenter) / (28.4 - 23.8);
    return RIVER_WATER_Y + (RIVER_BED_DEEP_Y - RIVER_WATER_Y) * t;
  }
  return RIVER_BED_DEEP_Y;
}

export function getHuronRiverDepth(x, z, waterY = RIVER_WATER_Y, refY = RIVER_WATER_Y) {
  // Only treat bridge deck as dry ground when entity is up on/above the bridge deck (y >= -0.28),
  // allowing swimmers & tubers at water level (y = -1.45) to pass freely underneath bridges!
  if (refY >= -0.28 && isOverBridgeDeck(x, z)) return 0;
  const bedY = getHuronRiverBedElevation(x, z);
  if (bedY === null) return 0;
  return Math.max(0, waterY - bedY);
}

export function isSwimmableHuronRiver(x, z, waterY = RIVER_WATER_Y, refY = RIVER_WATER_Y) {
  return getHuronRiverDepth(x, z, waterY, refY) >= 0.48;
}

// Compute exact ground / raised-sidewalk / sloped-riverbank height at (x, z)
export function getSurfaceElevation(x, z, refY = 0) {
  if (!isOverBridgeDeck(x, z) || refY < -0.28) {
    const riverBedY = getHuronRiverBedElevation(x, z);
    if (riverBedY !== null) return riverBedY;
  }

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
