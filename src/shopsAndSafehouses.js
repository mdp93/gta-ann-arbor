import * as THREE from 'three';
import { getSurfaceElevation, isInHuronRiver, MAIZE_N_SPRAY } from './worldData.js';
import { ARCH_MATS } from './architecture3D.js';
import { PLAYER_OUTFITS } from './player.js';

export const SAVE_STORAGE_KEY = 'gta_ann_arbor_save_v1';
export const STATS_STORAGE_KEY = 'gta_ann_arbor_stats_v1';
export const FAST_TRAVEL_FEE = 50;
export const LICENSE_PLATE_PRESETS = ['GOBLUE', 'A2LIFE', 'HAIL', 'VICTORS', 'MDIAG', 'BIGHSE'];

export const CUSTOM_PAINTS = [
  { id: 'maize',   name: 'MICHIGAN MAIZE GOLD',    hex: 0xffcb05, cost: 350 },
  { id: 'um_blue', name: 'WOLVERINE MIDNIGHT BLUE',hex: 0x00274c, cost: 350 },
  { id: 'emerald', name: 'KERRYTOWN EMERALD',      hex: 0x059669, cost: 350 },
  { id: 'crimson', name: 'STATE THEATRE CRIMSON',  hex: 0xdc2626, cost: 350 },
  { id: 'cyber',   name: 'HURON NEON VIOLET',      hex: 0x7c3aed, cost: 350 },
  { id: 'stealth', name: 'MATTE OBSIDIAN BLACK',   hex: 0x111827, cost: 350 },
  { id: 'ice',     name: 'ARCTIC PEARL WHITE',     hex: 0xf8fafc, cost: 350 },
];

export const VENUES = [
  // 1. FOOD & BUFF SPOTS
  {
    id: 'zingermans_shop',
    kind: 'food',
    name: "Zingerman's Delicatessen",
    subtitle: '422 DETROIT ST • HAND-SLICED REUBENS & BAKEHOUSE',
    x: -159.5,
    z: -188.5,
    color: 0x22c55e,
    mapLabel: 'Z',
    items: [
      { id: 'reuben_28', name: "#28 Reuben's Reuben", desc: 'Corned beef, Swiss & Russian dressing — Restores Full HP', cost: 35, action: 'heal_full' },
      { id: 'georgia_reuben', name: 'Georgia Reuben Feast', desc: 'Restores Full HP + permanently boosts Max Health to 125 HP!', cost: 95, action: 'max_hp_125' },
      { id: 'magic_brownie', name: 'Bakehouse Espresso & Brownie', desc: 'Full HP + permanently boosts On-Foot Sprint Speed +15%!', cost: 140, action: 'sprint_buff' },
    ],
  },
  {
    id: 'fleetwood_shop',
    kind: 'food',
    name: 'The Fleetwood Diner',
    subtitle: '300 S ASHLEY ST • OPEN 24 HOURS SINCE 1949',
    x: -287.5,
    z: -3.5,
    color: 0x38bdf8,
    mapLabel: 'F',
    items: [
      { id: 'hippie_hash', name: 'Legendary Hippie Hash', desc: 'Hash browns, grilled veggies & feta — Restores Full HP', cost: 25, action: 'heal_full' },
      { id: 'diner_combo', name: 'Late-Night Double Stack & Vest', desc: 'Restores Full HP + +60 Body Armor', cost: 145, action: 'heal_and_armor' },
    ],
  },
  {
    id: 'pizzahouse_shop',
    kind: 'food',
    name: 'Pizza House South U',
    subtitle: '618 CHURCH / SOUTH U • CHIPATIS & DEEP DISH',
    x: 168.0,
    z: 163.5,
    color: 0xf97316,
    mapLabel: 'P',
    items: [
      { id: 'chipati', name: 'Famous Chicken Chipati', desc: 'Warm pita pocket & house dressing — Restores Full HP', cost: 30, action: 'heal_full' },
      { id: 'sicilian_feast', name: 'Sicilian Deep-Dish Tailgate', desc: 'Full HP + boosts Max Health Cap to 125 HP!', cost: 95, action: 'max_hp_125' },
    ],
  },

  // 2. M-DEN OUTFITS & CAMPUS GEAR FLAGSHIP
  {
    id: 'mden_shop',
    kind: 'outfits',
    name: 'The M-Den Flagship Store',
    subtitle: 'S STATE ST • OFFICIAL WOLVERINE APPAREL & TACTICAL GEAR',
    x: -13.8,
    z: -98.5,
    color: 0xffcb05,
    mapLabel: 'M',
  },

  // 3. MAIZE 'N' SPRAY CUSTOM AUTO SHOP
  {
    id: 'maize_customs',
    kind: 'garage',
    name: "Maize 'n' Spray Customs",
    subtitle: 'S MAIN & HOOVER • CLEARCOAT RESPRAY, LIVERY, TURBO & ARMOR',
    x: MAIZE_N_SPRAY.x,
    z: MAIZE_N_SPRAY.z,
    color: 0x38bdf8,
    vehicleAccess: true,
  },

  // 4. SAFEHOUSES & PERSONAL GARAGES (Persistent localStorage Save!)
  {
    id: 'west_quad_dorm',
    kind: 'safehouse',
    name: 'West Quad Starter Suite',
    subtitle: 'CENTRAL CAMPUS SAFEHOUSE • REST, WARDROBE & SAVE GAME',
    x: -76.0,
    z: 122.0,
    cost: 0,
    ownedByDefault: true,
    color: 0x10b981,
    garageSpot: null,
  },
  {
    id: 'huron_towers_penthouse',
    kind: 'safehouse',
    name: 'Huron Towers River Penthouse',
    subtitle: 'BONISTEEL RIVERFRONT • 14TH-FLOOR SUITE + PERSONAL GARAGE',
    x: 82.5,
    z: -362.5,
    cost: 6000,
    ownedByDefault: false,
    color: 0x10b981,
    garageSpot: { x: 45.5, z: -353.0, heading: 0 },
  },
  {
    id: 'tower_plaza_penthouse',
    kind: 'safehouse',
    name: 'Tower Plaza 26F Sky Penthouse',
    subtitle: '555 E WILLIAM ST • SKYLINE PENTHOUSE + PERSONAL DOWNTOWN GARAGE',
    x: -60.0,
    z: 24.0,
    cost: 12000,
    ownedByDefault: false,
    color: 0x10b981,
    garageSpot: { x: -74.0, z: 37.5, heading: Math.PI },
  },
  {
    id: 'eisenhower_condo',
    kind: 'safehouse',
    name: 'Eisenhower / Briarwood Condo',
    subtitle: 'BOARDWALK CORRIDOR • SOUTH SIDE CONDO + PERSONAL GARAGE',
    x: 144.0,
    z: 685.0,
    cost: 4500,
    ownedByDefault: false,
    color: 0x10b981,
    garageSpot: { x: 144.0, z: 672.0, heading: 0 },
  },
  {
    id: 'burns_park_bungalow',
    kind: 'safehouse',
    name: 'Burns Park Bungalow',
    subtitle: 'WELLS ST • CLASSIC CRAFTSMAN SAFEHOUSE + DRIVEWAY CARPORT',
    x: 75.0,
    z: 306.0,
    cost: 8500,
    ownedByDefault: false,
    color: 0x10b981,
    garageSpot: { x: 75.0, z: 295.0, heading: 0 },
  },
  {
    id: 'broadway_luxury_loft',
    kind: 'safehouse',
    name: 'Broadway Luxury Loft',
    subtitle: '1100 BROADWAY • BEEKMAN HIGH-RISE LOFT + PERSONAL GARAGE',
    x: -248.0,
    z: -521.0,
    cost: 15000,
    ownedByDefault: false,
    color: 0x10b981,
    garageSpot: { x: -248.0, z: -508.0, heading: Math.PI / 2 },
  },
];

function getStorage() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) return localStorage;
  } catch {
    // Fallback for sandboxed/headless environments
  }
  if (!globalThis.__gtaMemStore) {
    const map = new Map();
    globalThis.__gtaMemStore = {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
    };
  }
  return globalThis.__gtaMemStore;
}

export class ShopsAndSafehousesManager {
  constructor(scene, world, vehicleMgr, policeMgr, missionMgr, collectiblesMgr, audio, callbacks) {
    this.scene = scene;
    this.world = world;
    this.vehicleMgr = vehicleMgr;
    this.policeMgr = policeMgr;
    this.missionMgr = missionMgr;
    this.collectiblesMgr = collectiblesMgr;
    this.audio = audio;
    this.cb = callbacks; // { onToast, onBanner }

    this.group = new THREE.Group();
    scene.add(this.group);

    this.ownedSafehouses = new Set(
      VENUES.filter((v) => v.ownedByDefault).map((v) => v.id)
    );
    // Saved custom vehicles keyed by safehouse id: { typeId, customColor, hasWingedLivery, turboLevel, armorLevel }
    this.savedGarageCars = {};
    this.spawnedGarageInstances = {};
    this.completedStunts = new Set();
    // Chainable Stunt Combo state (10-second window after landing a ramp to hit another ramp!)
    this.stuntComboCount = 0;
    this.stuntComboTimer = 0;
    this.stuntComboLastRampId = null;
    this.stuntComboWindow = 10.0;

    this.markerNodes = [];
    this.clock = 0;

    this.modalOpen = false;
    this.activeVenue = null;

    // Lifetime Stats & Achievements (persisted separately in STATS_STORAGE_KEY for 100% save compatibility)
    this.stats = this.loadStats();
    this._currentChaseSec = 0;
    this._lastObservedCash = null;
    this._statsDirty = false;
    this._statsSaveTimer = 0;
    this._airtimeTrackedLive = false;

    this.buildWorldMarkersAndGarages();
  }

  buildWorldMarkersAndGarages() {
    const carportRoofMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.4, metalness: 0.5 });

    for (const v of VENUES) {
      if (v.id === 'maize_customs') {
        // Maize 'n' Spray already has its 3D blue ring pad in worldBuilder.js
        this.markerNodes.push({ venue: v, ring: null, icon: null });
        continue;
      }

      const baseY = getSurfaceElevation(v.x, v.z);
      const root = new THREE.Group();
      root.position.set(v.x, baseY, v.z);

      const isUnownedHome = v.kind === 'safehouse' && !this.ownedSafehouses.has(v.id);
      const ringColor = isUnownedHome ? 0xf59e0b : v.color;

      const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.75, 26), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      root.add(ring);

      const aura = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.55, 2.5, 18, 1, true),
        new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      aura.position.y = 1.25;
      root.add(aura);

      // Floating 3D Shop / Safehouse Emblem
      const icon = new THREE.Group();
      icon.position.y = 1.35;
      if (v.kind === 'safehouse') {
        // 3D House / Penthouse Prism Icon
        const houseBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.52, 0.68),
          new THREE.MeshStandardMaterial({ color: ringColor, roughness: 0.3, metalness: 0.4 })
        );
        const houseRoof = new THREE.Mesh(
          new THREE.ConeGeometry(0.62, 0.46, 4),
          new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.3, metalness: 0.5 })
        );
        houseRoof.rotation.y = Math.PI / 4;
        houseRoof.position.y = 0.48;
        icon.add(houseBase, houseRoof);
      } else if (v.kind === 'outfits') {
        // 3D Golden Block-M Jersey Torso Crest
        const shirt = new THREE.Mesh(
          new THREE.BoxGeometry(0.66, 0.72, 0.28),
          new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.35 })
        );
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.2, 0.31),
          new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.3 })
        );
        icon.add(shirt, trim);
      } else {
        // 3D Warm Deli / Diner Platter Token
        const token = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 0.22, 16),
          new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.3, metalness: 0.4 })
        );
        token.rotation.x = Math.PI / 2;
        icon.add(token);
      }
      root.add(icon);
      this.group.add(root);

      this.markerNodes.push({ venue: v, root, ringMat, auraMat: aura.material, icon });

      // Build 3D Covered Personal Safehouse Garage Carport if this safehouse has a garageSpot!
      if (v.garageSpot) {
        const gs = v.garageSpot;
        const gy = getSurfaceElevation(gs.x, gs.z);
        const carport = new THREE.Group();
        carport.position.set(gs.x, gy, gs.z);
        carport.rotation.y = gs.heading;

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(4.4, 0.08, 6.8),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
        );
        pad.position.y = 0.04;
        carport.add(pad);

        const border = new THREE.Mesh(
          new THREE.RingGeometry(2.1, 2.35, 4),
          new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide })
        );
        border.rotation.x = -Math.PI / 2;
        border.rotation.z = Math.PI / 4;
        border.position.y = 0.09;
        carport.add(border);

        for (const px of [-2.0, 2.0]) {
          for (const pz of [-2.9, 2.9]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.2, 8), ARCH_MATS.steelMullion);
            post.position.set(px, 1.6, pz);
            carport.add(post);
          }
        }
        const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 7.2), carportRoofMat);
        roof.position.y = 3.25;
        roof.castShadow = true;
        carport.add(roof);

        this.group.add(carport);
      }
    }
  }

  refreshSafehouseMarkerColors() {
    for (const mn of this.markerNodes) {
      if (mn.venue.kind !== 'safehouse' || !mn.ringMat) continue;
      const owned = this.ownedSafehouses.has(mn.venue.id);
      const hex = owned ? 0x10b981 : 0xf59e0b;
      mn.ringMat.color.setHex(hex);
      mn.auraMat.color.setHex(hex);
    }
  }

  getNearbyVenue(player) {
    for (const v of VENUES) {
      const dist = Math.hypot(player.x - v.x, player.z - v.z);
      if (v.vehicleAccess) {
        if (player.inVehicle && dist < 7.2 && Math.abs(player.inVehicle.speed) < 18) {
          return v;
        }
      } else {
        if (!player.inVehicle && dist < 4.2) {
          return v;
        }
      }
      // Also allow opening an owned Safehouse menu when parked right on its Personal Garage pad!
      if (v.garageSpot && this.ownedSafehouses.has(v.id)) {
        const gDist = Math.hypot(player.x - v.garageSpot.x, player.z - v.garageSpot.z);
        if (gDist < 4.8 && (!player.inVehicle || Math.abs(player.inVehicle.speed) < 12)) {
          return v;
        }
      }
    }
    return null;
  }

  update(dt) {
    this.clock += dt;
    for (const mn of this.markerNodes) {
      if (!mn.icon) continue;
      mn.icon.rotation.y = this.clock * 2.1;
      mn.icon.position.y = 1.32 + Math.sin(this.clock * 3.2) * 0.14;
    }

    // Tick down active Stunt Combo window (pauses while airborne on the next stunt jump!)
    if (this.stuntComboTimer > 0) {
      const playerCar = this.vehicleMgr?.vehicles?.find((v) => v.isPlayerControlled);
      const airborneStunt = Boolean(playerCar && playerCar.activeStuntRamp && playerCar.y > 0.15);
      if (!airborneStunt) {
        this.stuntComboTimer = Math.max(0, this.stuntComboTimer - dt);
        if (this.stuntComboTimer === 0) {
          this.stuntComboCount = 0;
          this.stuntComboLastRampId = null;
        }
      }
    }
  }

  // --- LIFETIME STATS & ACHIEVEMENTS (persisted alongside SAVE_STORAGE_KEY) ---
  _defaultStats() {
    return {
      topSpeedMph: 0,
      totalAirtimeSec: 0,
      bestStuntCombo: 0,
      missionsCleared: 0,
      packagesFound: 0,
      stuntsFound: 0,
      jetpacksFoundIds: [],
      longestPoliceChaseSec: 0,
      totalCashEarned: 0,
    };
  }

  loadStats() {
    const base = this._defaultStats();
    const raw = getStorage().getItem(STATS_STORAGE_KEY);
    if (!raw) return base;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      return {
        topSpeedMph: Math.max(0, Number(parsed.topSpeedMph) || 0),
        totalAirtimeSec: Math.max(0, Number(parsed.totalAirtimeSec) || 0),
        bestStuntCombo: Math.max(0, Number(parsed.bestStuntCombo) || 0),
        missionsCleared: Math.max(0, Number(parsed.missionsCleared) || 0),
        packagesFound: Math.max(0, Number(parsed.packagesFound) || 0),
        stuntsFound: Math.max(0, Number(parsed.stuntsFound) || 0),
        jetpacksFoundIds: Array.isArray(parsed.jetpacksFoundIds)
          ? Array.from(new Set(parsed.jetpacksFoundIds.map(String)))
          : [],
        longestPoliceChaseSec: Math.max(0, Number(parsed.longestPoliceChaseSec) || 0),
        totalCashEarned: Math.max(0, Number(parsed.totalCashEarned) || 0),
      };
    } catch {
      return base;
    }
  }

  saveStats() {
    this._statsDirty = false;
    this._statsSaveTimer = 0;
    try {
      getStorage().setItem(STATS_STORAGE_KEY, JSON.stringify(this.stats));
    } catch {
      // ignore storage errors
    }
  }

  recordJetpackFound(spawnId) {
    if (!spawnId) return;
    const id = String(spawnId);
    if (!this.stats.jetpacksFoundIds.includes(id)) {
      this.stats.jetpacksFoundIds.push(id);
      this.saveStats();
    }
  }

  recordStatsFrame(dt, player) {
    if (!player || dt <= 0) return;
    const s = this.stats;

    // 1. Top speed (MPH) & vehicle airtime
    if (player.inVehicle && !player.inVehicle.destroyed) {
      const mph = Math.round(Math.abs(player.inVehicle.speed) * 1.45);
      if (mph > s.topSpeedMph) {
        s.topSpeedMph = mph;
        this._statsDirty = true;
      }
      if (player.inVehicle.y > 0.35) {
        s.totalAirtimeSec += dt;
        this._airtimeTrackedLive = true;
        this._statsDirty = true;
      }
    }

    // 2. Longest continuous police chase (wanted level >= 1)
    if (player.wantedLevel >= 1) {
      this._currentChaseSec += dt;
      if (this._currentChaseSec > s.longestPoliceChaseSec) {
        s.longestPoliceChaseSec = this._currentChaseSec;
        this._statsDirty = true;
      }
    } else {
      this._currentChaseSec = 0;
    }

    // 3. Cumulative cash earned (positive cash deltas only)
    const curCash = Math.floor(player.cash || 0);
    if (this._lastObservedCash === null) {
      this._lastObservedCash = curCash;
    } else if (curCash > this._lastObservedCash) {
      s.totalCashEarned += curCash - this._lastObservedCash;
      this._lastObservedCash = curCash;
      this._statsDirty = true;
    } else if (curCash < this._lastObservedCash) {
      this._lastObservedCash = curCash;
    }

    // 4. Sync campaign & collectible high-water marks
    const missionsNow = this.missionMgr?.completed?.size || 0;
    const pkgsNow = this.collectiblesMgr?.collectedPackages?.size || 0;
    const stuntsNow = this.completedStunts.size;
    if (missionsNow > s.missionsCleared) {
      s.missionsCleared = missionsNow;
      this._statsDirty = true;
    }
    if (pkgsNow > s.packagesFound) {
      s.packagesFound = pkgsNow;
      this._statsDirty = true;
    }
    if (stuntsNow > s.stuntsFound) {
      s.stuntsFound = stuntsNow;
      this._statsDirty = true;
    }

    if (this._statsDirty) {
      this._statsSaveTimer += dt;
      if (this._statsSaveTimer >= 5.0) {
        this.saveStats();
      }
    }
  }

  getStatsSnapshot({ totalMissions = 30, totalJetpacks = 2 } = {}) {
    const s = this.stats;
    const missionsCleared = Math.max(s.missionsCleared, this.missionMgr?.completed?.size || 0);
    const packagesFound = Math.max(s.packagesFound, this.collectiblesMgr?.collectedPackages?.size || 0);
    const stuntsFound = Math.max(s.stuntsFound, this.completedStunts.size);
    const jetpacksFound = s.jetpacksFoundIds.length;
    const totalPackages = this.collectiblesMgr?.totalPackages || 38;
    const totalStunts = this.world?.ramps?.length || 22;
    const ownedCount = this.ownedSafehouses.size;

    const achievements = [
      {
        id: 'speed_demon',
        icon: '🏎️',
        title: 'Washtenaw Velocity',
        desc: 'Hit 100+ MPH in any vehicle',
        unlocked: s.topSpeedMph >= 100,
        progress: `${Math.min(100, Math.round(s.topSpeedMph))}/100 MPH`,
      },
      {
        id: 'air_michigan',
        icon: '🚀',
        title: 'Air Michigan',
        desc: 'Log 10+ seconds of total vehicle airtime',
        unlocked: s.totalAirtimeSec >= 10,
        progress: `${Math.min(10, s.totalAirtimeSec).toFixed(1)}/10s`,
      },
      {
        id: 'combo_king',
        icon: '🔥',
        title: 'Combo Chainer',
        desc: 'Land a 2x+ Stunt Combo chain',
        unlocked: s.bestStuntCombo >= 2,
        progress: `Best x${s.bestStuntCombo}`,
      },
      {
        id: 'campus_legend',
        icon: '🎓',
        title: 'Campus Legend',
        desc: 'Clear 5+ Ann Arbor story missions',
        unlocked: missionsCleared >= 5,
        progress: `${Math.min(5, missionsCleared)}/5`,
      },
      {
        id: 'a2_master',
        icon: '🏆',
        title: 'Hail to the Victors',
        desc: `Clear all ${totalMissions} story missions`,
        unlocked: missionsCleared >= totalMissions,
        progress: `${missionsCleared}/${totalMissions}`,
      },
      {
        id: 'package_hunter',
        icon: '📦',
        title: 'Kerrytown Collector',
        desc: 'Discover 10+ Hidden Packages',
        unlocked: packagesFound >= 10,
        progress: `${Math.min(10, packagesFound)}/10`,
      },
      {
        id: 'stunt_daredevil',
        icon: '🏁',
        title: 'Huron Daredevil',
        desc: 'Land 5+ Unique Stunt Jumps',
        unlocked: stuntsFound >= 5,
        progress: `${Math.min(5, stuntsFound)}/5`,
      },
      {
        id: 'rocketeer',
        icon: '🛸',
        title: 'Skunkworks Rocketeer',
        desc: 'Find a secret Ann Arbor Jetpack',
        unlocked: jetpacksFound >= 1,
        progress: `${jetpacksFound}/${totalJetpacks}`,
      },
      {
        id: 'most_wanted',
        icon: '🚨',
        title: 'AAPD Public Enemy',
        desc: 'Survive a 45s+ police chase',
        unlocked: s.longestPoliceChaseSec >= 45,
        progress: `${Math.min(45, Math.round(s.longestPoliceChaseSec))}/45s`,
      },
      {
        id: 'real_estate',
        icon: '🏠',
        title: 'Ann Arbor Mogul',
        desc: 'Own 2+ safehouses & earn $10,000+',
        unlocked: ownedCount >= 2 && s.totalCashEarned >= 10000,
        progress: `$${Math.min(10000, Math.round(s.totalCashEarned)).toLocaleString()}/$10k`,
      },
    ];

    return {
      stats: {
        topSpeedMph: Math.round(s.topSpeedMph),
        totalAirtimeSec: Number(s.totalAirtimeSec.toFixed(1)),
        bestStuntCombo: s.bestStuntCombo,
        missionsCleared,
        packagesFound,
        stuntsFound,
        jetpacksFound,
        longestPoliceChaseSec: Math.round(s.longestPoliceChaseSec),
        totalCashEarned: Math.round(s.totalCashEarned),
        ownedSafehouses: ownedCount,
      },
      totals: {
        missions: totalMissions,
        packages: totalPackages,
        stunts: totalStunts,
        jetpacks: totalJetpacks,
        safehouses: VENUES.filter((v) => v.kind === 'safehouse').length,
      },
      achievements,
    };
  }

  // --- SAFEHOUSE FAST TRAVEL ($50 TAXI) ---
  getOwnedSafehouses(excludeId = null) {
    return VENUES.filter(
      (v) => v.kind === 'safehouse' && this.ownedSafehouses.has(v.id) && v.id !== excludeId
    );
  }

  getSafehouseSpawnPoint(venue) {
    if (!venue) return null;
    const isClear = (x, z) => {
      if (isInHuronRiver(x, z)) return false;
      for (const c of this.world?.colliders || []) {
        if (x + 0.7 > c.minX && x - 0.7 < c.maxX && z + 0.7 > c.minZ && z - 0.7 < c.maxZ) {
          return false;
        }
      }
      return true;
    };
    let sx = venue.x;
    let sz = venue.z;
    if (!isClear(sx, sz)) {
      const offsets = [[2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2], [2.2, 2.2], [-2.2, -2.2]];
      for (const [ox, oz] of offsets) {
        if (isClear(venue.x + ox, venue.z + oz)) {
          sx = venue.x + ox;
          sz = venue.z + oz;
          break;
        }
      }
    }
    return {
      x: sx,
      y: getSurfaceElevation(sx, sz),
      z: sz,
    };
  }

  canFastTravel(player, destId) {
    if (!player || !destId) return false;
    const dest = VENUES.find((v) => v.id === destId && v.kind === 'safehouse');
    if (!dest || !this.ownedSafehouses.has(dest.id)) return false;
    return player.cash >= FAST_TRAVEL_FEE;
  }

  executeFastTravelTeleport(player, destVenue) {
    const pt = this.getSafehouseSpawnPoint(destVenue);
    if (!pt || !player) return false;

    if (player.inVehicle) {
      player.inVehicle.isPlayerControlled = false;
      player.inVehicle.speed = 0;
      player.inVehicle = null;
      player.mesh.visible = true;
    }
    if (player.inAircraft) {
      player.inAircraft.isPlayerControlled = false;
      player.inAircraft = null;
      player.mesh.visible = true;
    }
    if (player.isParachuting && typeof player.stopParachute === 'function') {
      player.stopParachute();
    }
    player.isSwimming = false;
    player.isWading = false;
    player.isTubing = false;
    player.x = pt.x;
    player.y = pt.y;
    player.z = pt.z;
    player.vy = 0;
    player.knockbackVx = 0;
    player.knockbackVz = 0;
    if (typeof player.setVehicleGrace === 'function') {
      player.setVehicleGrace(1.6, null);
    }
    if (player.mesh?.position) {
      player.mesh.position.set(pt.x, pt.y, pt.z);
    }
    return true;
  }

  // --- PERSISTENT LOCALSTORAGE SAVE & LOAD ---
  hasSavedGame() {
    const raw = getStorage().getItem(SAVE_STORAGE_KEY);
    return Boolean(raw);
  }

  saveGame(player, silent = false) {
    const payload = {
      version: 1,
      savedAt: Date.now(),
      cash: Math.floor(player.cash),
      health: Math.round(player.health),
      maxHealth: player.maxHealth || 100,
      armor: Math.round(player.armor),
      sprintMult: player.sprintMult || 1.0,
      equippedOutfit: player.equippedOutfit || 'varsity',
      unlockedOutfits: Array.from(player.unlockedOutfits || ['varsity']),
      weaponIndex: player.weaponIndex,
      weapons: player.weapons.map((w) => ({
        id: w.id,
        unlocked: Boolean(w.unlocked),
        ammo: w.ammo || 0,
      })),
      completedMissions: Array.from(this.missionMgr.completed),
      collectedPackages: Array.from(this.collectiblesMgr.collectedPackages),
      completedStunts: Array.from(this.completedStunts),
      ownedSafehouses: Array.from(this.ownedSafehouses),
      savedGarageCars: this.savedGarageCars,
      sideHustles: this.sideHustleMgr ? this.sideHustleMgr.getSaveData() : undefined,
    };

    getStorage().setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
    this.saveStats();
    if (!silent) {
      this.audio.playCash();
      this.cb.onToast('GAME SAVED TO SAFEHOUSE!', 'cash');
    }
    return payload;
  }

  loadGame(player) {
    const raw = getStorage().getItem(SAVE_STORAGE_KEY);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object') return false;

      if (typeof data.cash === 'number') player.cash = data.cash;
      if (typeof data.maxHealth === 'number') player.maxHealth = data.maxHealth;
      if (typeof data.health === 'number') player.health = Math.min(player.maxHealth, Math.max(25, data.health));
      if (typeof data.armor === 'number') player.armor = data.armor;
      if (typeof data.sprintMult === 'number') player.sprintMult = data.sprintMult;

      if (Array.isArray(data.unlockedOutfits)) {
        player.unlockedOutfits = new Set(['varsity', ...data.unlockedOutfits]);
      }
      if (data.equippedOutfit) {
        player.applyOutfit(data.equippedOutfit);
      }

      if (Array.isArray(data.weapons)) {
        for (const sw of data.weapons) {
          const target = player.weapons.find((w) => w.id === sw.id);
          if (target) {
            target.unlocked = sw.id === 'fists' ? true : Boolean(sw.unlocked);
            if (!target.infinite && typeof sw.ammo === 'number') {
              target.ammo = sw.ammo;
            }
          }
        }
        if (typeof data.weaponIndex === 'number' && player.weapons[data.weaponIndex]?.unlocked) {
          player.weaponIndex = data.weaponIndex;
        } else {
          player.weaponIndex = 0;
        }
        player.syncWeaponVisual();
      }

      if (Array.isArray(data.completedMissions)) {
        this.missionMgr.completed = new Set(data.completedMissions);
        this.missionMgr.rebuildStartBeacons();
      }

      if (Array.isArray(data.collectedPackages)) {
        this.collectiblesMgr.collectedPackages = new Set(data.collectedPackages);
        for (const pk of this.collectiblesMgr.packageNodes) {
          if (this.collectiblesMgr.collectedPackages.has(pk.id) && !pk.collected) {
            pk.collected = true;
            this.collectiblesMgr.group.remove(pk.root);
          }
        }
      }

      if (Array.isArray(data.completedStunts)) {
        this.completedStunts = new Set(data.completedStunts);
      }

      if (Array.isArray(data.ownedSafehouses)) {
        this.ownedSafehouses = new Set(['west_quad_dorm', ...data.ownedSafehouses]);
        this.refreshSafehouseMarkerColors();
      }

      if (data.savedGarageCars && typeof data.savedGarageCars === 'object') {
        this.savedGarageCars = data.savedGarageCars;
        this.respawnSavedGarageVehicles();
      }

      if (data.sideHustles && this.sideHustleMgr) {
        this.sideHustleMgr.loadSaveData(data.sideHustles);
      }

      // Sync loaded progress into lifetime stats without double-counting saved cash as new earnings
      this._lastObservedCash = Math.floor(player.cash || 0);
      this.stats.missionsCleared = Math.max(this.stats.missionsCleared, this.missionMgr.completed.size);
      this.stats.packagesFound = Math.max(this.stats.packagesFound, this.collectiblesMgr.collectedPackages.size);
      this.stats.stuntsFound = Math.max(this.stats.stuntsFound, this.completedStunts.size);
      this.saveStats();

      return true;
    } catch (err) {
      console.warn('Failed to load save:', err);
      return false;
    }
  }

  resetSavedGame() {
    getStorage().removeItem(SAVE_STORAGE_KEY);
    this.cb.onToast('Saved progress cleared — refresh for a fresh start.');
  }

  storeVehicleInGarage(safehouseVenue, vehicle) {
    if (!safehouseVenue?.garageSpot || !vehicle) return false;
    if (vehicle.isPolice) {
      this.cb.onToast('Cannot register stolen AAPD police cruisers in your condo garage!', 'police');
      return false;
    }
    const specData = {
      typeId: vehicle.typeId,
      name: vehicle.spec.name,
      customColor: vehicle.customColor ?? vehicle.spec.color,
      customPlate: vehicle.customPlate || null,
      hasWingedLivery: Boolean(vehicle.hasWingedLivery),
      turboLevel: vehicle.turboLevel || 0,
      armorLevel: vehicle.armorLevel || 0,
    };
    this.savedGarageCars[safehouseVenue.id] = specData;

    // Snap parked vehicle neatly onto the carport pad & mark persistent
    vehicle.persistent = true;
    this.spawnedGarageInstances[safehouseVenue.id] = vehicle;
    return true;
  }

  respawnSavedGarageVehicles() {
    for (const v of VENUES) {
      if (!v.garageSpot || !this.ownedSafehouses.has(v.id)) continue;
      const saved = this.savedGarageCars[v.id];
      if (!saved) continue;

      const old = this.spawnedGarageInstances[v.id];
      if (old && !old.isPlayerControlled) {
        this.vehicleMgr.removeVehicle(old);
      }

      const gs = v.garageSpot;
      const car = this.vehicleMgr.spawnVehicle(saved.typeId, gs.x, gs.z, gs.heading, {
        isParked: true,
        persistent: true,
        color: saved.customColor,
      });
      if (saved.customColor !== undefined) {
        this.vehicleMgr.resprayVehicle(car, saved.customColor);
      }
      if (saved.customPlate && typeof this.vehicleMgr.setLicensePlate === 'function') {
        this.vehicleMgr.setLicensePlate(car, saved.customPlate);
      }
      if (saved.hasWingedLivery) {
        this.vehicleMgr.applyWingedLivery(car);
      }
      if (saved.turboLevel) {
        this.vehicleMgr.applyTurboUpgrade(car);
      }
      if (saved.armorLevel) {
        this.vehicleMgr.applyHeavyArmorUpgrade(car);
      }
      this.spawnedGarageInstances[v.id] = car;
    }
  }

  // Record a landed Unique Stunt Jump & handle chainable Stunt Combos!
  recordStuntJump(ramp, airTime, player) {
    if (!ramp || airTime < 0.68) return null;

    // Chain combo if landing a different ramp before the 10-second combo window expires
    if (this.stuntComboTimer > 0 && ramp.id && ramp.id !== this.stuntComboLastRampId) {
      this.stuntComboCount = Math.min(8, this.stuntComboCount + 1);
    } else {
      this.stuntComboCount = 1;
    }
    this.stuntComboLastRampId = ramp.id || null;
    this.stuntComboTimer = this.stuntComboWindow;

    const isCombo = this.stuntComboCount >= 2;
    const comboBonus = isCombo ? this.stuntComboCount * 1500 : 0;
    const isNew = ramp.id && !this.completedStunts.has(ramp.id);

    // Update lifetime stunt stats (if airtime wasn't already accumulated live frame-by-frame, add it now)
    if (this.stuntComboCount > this.stats.bestStuntCombo) {
      this.stats.bestStuntCombo = this.stuntComboCount;
      this._statsDirty = true;
    }
    if (!this._airtimeTrackedLive && airTime > 0) {
      this.stats.totalAirtimeSec += airTime;
      this._statsDirty = true;
    }
    this._airtimeTrackedLive = false;

    if (isNew) {
      this.completedStunts.add(ramp.id);
      const count = this.completedStunts.size;
      const total = this.world.ramps.length;
      const baseBonus = count === total ? 15000 : 1500;
      const totalAward = baseBonus + comboBonus;
      player.cash += totalAward;
      this.audio.playMissionPassed();

      if (isCombo) {
        this.cb.onBanner(
          count === total
            ? `ALL ${total} UNIQUE STUNTS!`
            : `STUNT COMBO x${this.stuntComboCount}! +$${comboBonus.toLocaleString()}`,
          `UNIQUE STUNT ${count} OF ${total} (+$${baseBonus.toLocaleString()}) • ${ramp.label.toUpperCase()}`,
          'gold',
          3.6
        );
        this.cb.onToast(
          `STUNT COMBO x${this.stuntComboCount}! +$${totalAward.toLocaleString()}`,
          'cash'
        );
      } else {
        this.cb.onBanner(
          count === total ? `ALL ${total} UNIQUE STUNTS!` : `UNIQUE STUNT ${count} OF ${total}!`,
          `+$${baseBonus.toLocaleString()} • ${ramp.label.toUpperCase()}`,
          'gold',
          3.4
        );
      }
      this.saveGame(player, true);
    } else if (isCombo) {
      player.cash += comboBonus;
      this.audio.playMissionPassed();
      this.cb.onBanner(
        `STUNT COMBO x${this.stuntComboCount}! +$${comboBonus.toLocaleString()}`,
        `${ramp.label.toUpperCase()} • HIT ANOTHER RAMP IN ${Math.round(this.stuntComboWindow)}S!`,
        'gold',
        3.0
      );
      this.cb.onToast(`STUNT COMBO x${this.stuntComboCount}! +$${comboBonus.toLocaleString()}`, 'cash');
    } else {
      const bonus = Math.round(airTime * 240);
      player.cash += bonus;
      this.audio.playCash();
      this.cb.onToast(`STUNT LANDED (${ramp.label}) +$${bonus}`, 'cash');
    }

    this.stats.stuntsFound = Math.max(this.stats.stuntsFound, this.completedStunts.size);
    this.saveStats();

    return {
      comboCount: this.stuntComboCount,
      comboTimer: this.stuntComboTimer,
      comboBonus,
    };
  }

  // Map icons for Full-Screen GPS Map [M]
  getMapIcons() {
    return VENUES.filter((v) => v.id !== 'maize_customs').map((v) => ({
      id: v.id,
      x: v.x,
      z: v.z,
      kind: v.kind,
      owned: v.kind === 'safehouse' ? this.ownedSafehouses.has(v.id) : true,
      color: v.kind === 'safehouse'
        ? (this.ownedSafehouses.has(v.id) ? '#10b981' : '#f59e0b')
        : v.kind === 'outfits' ? '#ffcb05' : '#38bdf8',
      label: v.name,
    }));
  }
}
