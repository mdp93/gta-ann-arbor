import * as THREE from 'three';
import {
  computeGpsPath,
  BIG_HOUSE,
  MAIZE_N_SPRAY,
  UM_GOLF_SAND_ZONES,
  ARGO_LIVERY_POS,
  ARB_BEACH_TAKEOUT,
  RIVER_Z,
  getOffroadSurfaceAt,
  getSurfaceElevation,
} from './worldData.js';
import { ARB_PLANE_SPAWN, isOnArbAirfieldPavement } from './aircraft.js';

export const MISSION_CATEGORY_COLORS = {
  campus: '#ffcb05',     // Maize Gold
  heist: '#f97316',      // Amber / Orange
  south_side: '#06b6d4', // Cyan / Teal
  rivalry: '#ef4444',    // Crimson / Red
};

export const MISSION_CATEGORIES = {
  campus: { label: 'Campus Chain', color: MISSION_CATEGORY_COLORS.campus },
  heist: { label: 'Downtown / Heist Chain', color: MISSION_CATEGORY_COLORS.heist },
  south_side: { label: 'South Side Chain', color: MISSION_CATEGORY_COLORS.south_side },
  rivalry: { label: 'Rivalry & Finale', color: MISSION_CATEGORY_COLORS.rivalry },
};

export const MISSION_DEFS = [
  // --- Act 1 / Campus Chain ---
  {
    id: 'blue_bus_run',
    shortLabel: 'M',
    title: 'Grand Theft Blue Bus',
    category: 'campus',
    order: 1,
    requires: [],
    startX: -76,
    startZ: -392,
    reward: 3200,
  },
  {
    id: 'buckeye_infiltrators',
    shortLabel: 'I',
    title: 'Undercover Buckeyes on Campus',
    category: 'campus',
    order: 2,
    requires: ['blue_bus_run'],
    startX: 48,
    startZ: 74,
    reward: 3800,
  },
  {
    id: 'eecs_extraction',
    shortLabel: 'E',
    title: 'Autograder Blackout',
    category: 'campus',
    order: 3,
    requires: ['buckeye_infiltrators'],
    startX: 60,
    startZ: 58,
    reward: 4000,
  },
  {
    id: 'north_campus_delivery',
    shortLabel: 'N',
    title: 'North Campus Midnight Drop',
    category: 'campus',
    order: 4,
    requires: ['eecs_extraction'],
    startX: -98,
    startZ: -571,
    reward: 3500,
  },
  {
    id: 'recital_sabotage',
    shortLabel: 'O',
    title: 'Recital Sabotage',
    category: 'campus',
    order: 5,
    requires: ['north_campus_delivery'],
    startX: -158,
    startZ: -456,
    reward: 4200,
  },
  {
    id: 'quad_chaos',
    shortLabel: 'Q',
    title: 'Quad Chaos',
    category: 'campus',
    order: 6,
    requires: ['recital_sabotage'],
    startX: 18,
    startZ: -445,
    reward: 4800,
  },
  {
    id: 'rooftop_sky_run',
    shortLabel: 'Y',
    title: 'Rooftop Sky Run',
    category: 'campus',
    order: 7,
    requires: ['quad_chaos'],
    startX: 54,
    startZ: 24,
    reward: 6200,
  },
  {
    id: 'mcity_autonomous_hijack',
    shortLabel: 'H',
    title: 'Autonomous Hijack',
    category: 'campus',
    order: 8,
    requires: ['rooftop_sky_run'],
    startX: 476,
    startZ: -594.5,
    reward: 5600,
  },
  {
    id: 'plymouth_takeout_dash',
    shortLabel: 'F',
    title: 'Plymouth Rd Takeout Dash',
    category: 'campus',
    order: 9,
    requires: ['mcity_autonomous_hijack'],
    startX: -158,
    startZ: -750,
    reward: 4800,
  },
  {
    id: 'doubletree_valet_sting',
    shortLabel: 'W',
    title: 'DoubleTree Valet Sting',
    category: 'campus',
    order: 10,
    requires: ['plymouth_takeout_dash'],
    startX: 630,
    startZ: -662,
    reward: 5800,
  },
  {
    id: 'ncrb_court_takedown',
    shortLabel: 'N',
    title: 'NCRB Court Takedown',
    category: 'campus',
    order: 11,
    requires: ['doubletree_valet_sting'],
    startX: -156.1,
    startZ: -656.5,
    reward: 5400,
  },
  {
    id: 'argo_rapid_escape',
    shortLabel: 'A',
    title: 'Argo Rapid Escape',
    category: 'campus',
    order: 12,
    requires: ['ncrb_court_takedown'],
    startX: -230,
    startZ: -344.5,
    reward: 5500,
  },
  {
    id: 'kellogg_stat_delivery',
    shortLabel: 'K',
    title: 'Kellogg Stat Delivery',
    category: 'campus',
    order: 13,
    requires: ['argo_rapid_escape'],
    startX: -243.5,
    startZ: -436,
    reward: 5600,
  },

  // --- Act 2 / Downtown & Heist Chain ---
  {
    id: 'zingermans_heist',
    shortLabel: 'Z',
    title: "The Zingerman's Reuben Heist",
    category: 'heist',
    order: 1,
    requires: [],
    startX: -92,
    startZ: -206,
    reward: 2000,
  },
  {
    id: 'state_street_getaway',
    shortLabel: 'G',
    title: 'State Street Getaway',
    category: 'heist',
    order: 2,
    requires: ['zingermans_heist'],
    startX: 14,
    startZ: -16,
    reward: 4200,
  },
  {
    id: 'michigan_theater_heist',
    shortLabel: 'T',
    title: 'Night Heist at Michigan Theater',
    category: 'heist',
    order: 3,
    requires: ['state_street_getaway'],
    startX: -80,
    startZ: -64,
    reward: 4800,
  },
  {
    id: 'south_u_night_run',
    shortLabel: 'U',
    title: 'South U Late-Night Run',
    category: 'heist',
    order: 4,
    requires: ['michigan_theater_heist'],
    startX: 132,
    startZ: 159,
    reward: 4600,
  },
  {
    id: 'broadway_midnight_pickup',
    shortLabel: 'B',
    title: 'Broadway Midnight Pickup',
    category: 'heist',
    order: 5,
    requires: ['south_u_night_run'],
    startX: -225,
    startZ: -643,
    reward: 5200,
  },

  // --- Act 2B / South Side Chain ---
  {
    id: 'briarwood_drift',
    shortLabel: 'D',
    title: 'Briarwood Drift & Dash',
    category: 'south_side',
    order: 1,
    requires: [],
    startX: -150,
    startZ: 634,
    reward: 4200,
  },
  {
    id: 'bowling_takedown',
    shortLabel: 'X',
    title: 'Bowling Alley Takedown',
    category: 'south_side',
    order: 2,
    requires: ['briarwood_drift'],
    startX: 22,
    startZ: 654,
    reward: 4400,
  },
  {
    id: 'costco_run',
    shortLabel: 'C',
    title: 'Costco Run Gone Wrong',
    category: 'south_side',
    order: 3,
    requires: ['bowling_takedown'],
    startX: 184,
    startZ: 980,
    reward: 4600,
  },
  {
    id: 'sand_trap_sabotage',
    shortLabel: 'L',
    title: 'Sand Trap Sabotage',
    category: 'south_side',
    order: 4,
    requires: ['costco_run'],
    startX: -240,
    startZ: 502,
    reward: 4400,
  },
  {
    id: 'clubhouse_cup_run',
    shortLabel: 'K',
    title: 'Clubhouse Cup Sprint',
    category: 'south_side',
    order: 5,
    requires: ['sand_trap_sabotage'],
    startX: -250,
    startZ: 478,
    reward: 4800,
  },
  {
    id: 'buhr_stunt_run',
    shortLabel: 'J',
    title: 'Buhr Park Sled-Hill Stunt Run',
    category: 'south_side',
    order: 6,
    requires: ['clubhouse_cup_run'],
    startX: 255,
    startZ: 662,
    reward: 4600,
  },
  {
    id: 'burns_park_getaway',
    shortLabel: 'P',
    title: 'Burns Park Getaway',
    category: 'south_side',
    order: 7,
    requires: ['buhr_stunt_run'],
    startX: 180,
    startZ: 325,
    reward: 4800,
  },
  {
    id: 'penthouse_express',
    shortLabel: 'V',
    title: 'Penthouse Express',
    category: 'south_side',
    order: 8,
    requires: ['burns_park_getaway'],
    startX: 32,
    startZ: 696,
    reward: 5200,
  },
  {
    id: 'aerial_recon_a2',
    shortLabel: 'A',
    title: 'Aerial Recon: Over Ann Arbor',
    category: 'south_side',
    order: 9,
    requires: ['penthouse_express'],
    startX: -222,
    startZ: 1122,
    reward: 6500,
  },

  // --- Act 3 / Rivalry & Finale ---
  {
    id: 'buckeye_sabotage',
    shortLabel: 'B',
    title: 'Buckeye Sabotage',
    category: 'rivalry',
    order: 1,
    requires: ['zingermans_heist', 'blue_bus_run'],
    startX: -12,
    startZ: 104,
    reward: 2800,
  },
  {
    id: 'arboretum_street_race',
    shortLabel: 'R',
    title: 'Arboretum Street Race',
    category: 'rivalry',
    order: 2,
    requires: ['buckeye_sabotage'],
    startX: 254,
    startZ: -30,
    reward: 5000,
  },
  {
    id: 'big_house_finale',
    shortLabel: 'S',
    title: 'Turf War at The Big House',
    category: 'rivalry',
    order: 3,
    requires: ['north_campus_delivery', 'michigan_theater_heist', 'arboretum_street_race'],
    startX: -56,
    startZ: -44,
    reward: 7500,
  },
];

function createBeaconMesh(color = 0xffcb05, radius = 4.2) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.76, radius, 28),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.2;
  group.add(ring);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.85, radius * 0.85, 16, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  pillar.position.y = 8;
  group.add(pillar);

  return group;
}

function createAerialRingMesh(color = 0x38bdf8, radius = 14) {
  const group = new THREE.Group();
  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.9, 12, 36),
    new THREE.MeshBasicMaterial({ color })
  );
  group.add(outer);

  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.84, 0.35, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xffcb05,
      transparent: true,
      opacity: 0.85,
    })
  );
  group.add(inner);

  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.88, 28),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  group.add(halo);

  return group;
}

function createDronePartMesh() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  core.position.y = 0.95;
  group.add(core);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.14, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xffcb05 })
  );
  frame.position.y = 0.95;
  group.add(frame);

  const cross = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.14, 1.15),
    new THREE.MeshBasicMaterial({ color: 0xffcb05 })
  );
  cross.position.y = 0.95;
  group.add(cross);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 1.05, 20),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
  group.add(ring);

  group.userData.spinParts = [core, frame, cross];
  return group;
}

function createDuffelBagMesh() {
  const group = new THREE.Group();
  const bag = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.7, 0.65),
    new THREE.MeshBasicMaterial({ color: 0xdc2626 })
  );
  bag.position.y = 0.85;
  group.add(bag);

  const strap = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.2, 0.7),
    new THREE.MeshBasicMaterial({ color: 0xffcb05 })
  );
  strap.position.y = 0.85;
  group.add(strap);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.15, 22),
    new THREE.MeshBasicMaterial({ color: 0xffcb05, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.14;
  group.add(ring);

  group.userData.spinParts = [bag, strap];
  return group;
}

function createGolfFlagCheckpointMesh() {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 5.2, 10),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  pole.position.y = 2.6;
  group.add(pole);

  const flagPivot = new THREE.Group();
  flagPivot.position.set(0, 4.65, 0);
  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.95, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xffcb05 })
  );
  pennant.position.x = 0.85;
  flagPivot.add(pennant);
  group.add(flagPivot);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.4, 28),
    new THREE.MeshBasicMaterial({ color: 0x06b6d4, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.24;
  group.add(ring);

  group.userData.flagPivot = flagPivot;
  group.userData.ring = ring;
  return group;
}

function createAutonomousLidarRig() {
  const rig = new THREE.Group();
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.7 });
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Low-profile roof sensor rack bar
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.52), rackMat);
  rack.position.y = 0.04;
  rig.add(rack);

  // Spinning Velodyne-style LiDAR puck assembly
  const spinner = new THREE.Group();
  spinner.position.y = 0.24;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 14), rackMat);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.22, 16), headMat);
  head.position.y = 0.16;
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.208, 0.07, 16), lensMat);
  lens.position.y = 0.16;
  const emitter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.08), new THREE.MeshBasicMaterial({ color: 0xffcb05 }));
  emitter.position.y = 0.29;
  const scanRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 22), scanMat);
  scanRing.rotation.x = -Math.PI / 2;
  scanRing.position.y = 0.15;
  spinner.add(base, head, lens, emitter, scanRing);
  rig.add(spinner);

  rig.userData.spinner = spinner;
  return rig;
}

export class MissionManager {
  constructor(scene, vehicleMgr, pedMgr, policeMgr, audio, callbacks, atmosphere = null) {
    this.scene = scene;
    this.vehicleMgr = vehicleMgr;
    this.pedMgr = pedMgr;
    this.policeMgr = policeMgr;
    this.audio = audio;
    this.cb = callbacks; // { onToast, onBanner }
    this.atmosphere = atmosphere;
    this._savedAtmo = null;

    this.completed = new Set();
    this.replayMissionId = 'big_house_finale';
    this.active = null; // Current running mission state
    this.beaconGroup = new THREE.Group();
    scene.add(this.beaconGroup);

    this.startBeacons = [];
    this.objectiveBeacon = createBeaconMesh(0xe879f9, 5.2);
    this.objectiveBeacon.visible = false;
    scene.add(this.objectiveBeacon);

    this.briefcaseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.85, 0.45),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    this.briefcaseMesh.visible = false;
    scene.add(this.briefcaseMesh);

    this.gpsTimer = 0;
    this.gpsPath = [];

    this.rebuildStartBeacons();
  }

  isAllCompleted() {
    return MISSION_DEFS.every((def) => this.completed.has(def.id));
  }

  isMissionUnlocked(def) {
    if (this.isAllCompleted()) return true;
    const reqs = Array.isArray(def.requires) ? def.requires : [];
    return reqs.every((reqId) => this.completed.has(reqId));
  }

  getUnlockedUncompleted() {
    return MISSION_DEFS.filter((def) => !this.completed.has(def.id) && this.isMissionUnlocked(def));
  }

  getCompletedMissions() {
    return MISSION_DEFS.filter((def) => this.completed.has(def.id));
  }

  setReplayMission(missionId) {
    const def = MISSION_DEFS.find((d) => d.id === missionId);
    if (!def || !this.completed.has(missionId)) return false;
    this.replayMissionId = missionId;
    this.rebuildStartBeacons();
    this.cb.onToast?.(`Replay beacon set: ${def.title} — check your map [M]`, 'cash');
    return true;
  }

  rebuildStartBeacons() {
    while (this.beaconGroup.children.length) {
      this.beaconGroup.remove(this.beaconGroup.children[0]);
    }
    this.startBeacons = [];

    if (this.active) return;

    // Once all story missions are completed, keep only one replayable beacon active
    // in the world/radar (players can switch which completed mission to replay on the [M] map).
    if (this.isAllCompleted()) {
      const replayDef = MISSION_DEFS.find((d) => d.id === this.replayMissionId) || MISSION_DEFS[MISSION_DEFS.length - 1];
      if (replayDef) {
        const cat = MISSION_CATEGORIES[replayDef.category];
        const colorHex = cat ? parseInt(cat.color.slice(1), 16) : 0xffcb05;
        const mesh = createBeaconMesh(colorHex, 4.0);
        mesh.position.set(replayDef.startX, 0, replayDef.startZ);
        this.beaconGroup.add(mesh);
        this.startBeacons.push({ def: replayDef, mesh, isReplay: true });
      }
      return;
    }

    const available = this.getUnlockedUncompleted();
    for (const def of available) {
      const cat = MISSION_CATEGORIES[def.category];
      const colorHex = cat ? parseInt(cat.color.slice(1), 16) : 0xffcb05;
      const mesh = createBeaconMesh(colorHex, 4.0);
      mesh.position.set(def.startX, 0, def.startZ);
      this.beaconGroup.add(mesh);
      this.startBeacons.push({ def, mesh, isReplay: false });
    }
  }

  _restoreAtmosphere() {
    if (!this.atmosphere || !this._savedAtmo) return;
    this.atmosphere.autoCycle = this._savedAtmo.autoCycle;
    this.atmosphere.dayPhase = this._savedAtmo.dayPhase;
    this.atmosphere.applyPreset(this._savedAtmo.presetIdx);
    this._savedAtmo = null;
  }

  cleanupMissionEntities() {
    this.policeMgr.lockWantedMin = 0;
    this._restoreAtmosphere();
    this.objectiveBeacon.visible = false;
    this.briefcaseMesh.visible = false;
    this.gpsPath = [];

    if (!this.active) return;

    this.active.jetpackMgr?.clearMissionPickup?.();

    // Cleanly exit Huron River inner tube / water on complete, fail, or cancel
    if (this.active.def.id === 'argo_rapid_escape' && this.active.playerRef) {
      const p = this.active.playerRef;
      const riverMgr = this.active.huronRiverMgr || p.huronRiverMgr || null;
      if (p.isTubing && riverMgr) {
        riverMgr.stopTubing(p, { toShore: true, silent: true });
      }
      if (p.isSwimming || Math.abs(p.z - RIVER_Z) < 28.5) {
        const nearArb = p.x >= ARB_BEACH_TAKEOUT.triggerX - 20;
        if (nearArb) {
          p.x = ARB_BEACH_TAKEOUT.x;
          p.z = ARB_BEACH_TAKEOUT.z + 4.0;
        } else {
          p.x = -230.0;
          p.z = -344.5;
        }
        p.isSwimming = false;
        p.isWading = false;
        p.isTubing = false;
        p.clearInnerTubeVisual?.();
        p.y = getSurfaceElevation(p.x, p.z);
        p.vy = 0;
        p.mesh?.position.set(p.x, p.y, p.z);
      }
    }

    for (const v of this.active.spawnedVehicles || []) {
      v.isMissionVehicle = false;
      v.isMissionTarget = false;
      v.persistent = false;
      if (!v.isPlayerControlled) {
        this.vehicleMgr.removeVehicle(v);
      }
    }
    for (const p of this.active.spawnedPeds || []) {
      const idx = this.pedMgr.peds.indexOf(p);
      if (idx !== -1) {
        this.pedMgr.group.remove(p.mesh);
        this.pedMgr.peds.splice(idx, 1);
      }
    }
    for (const prop of this.active.spawnedProps || []) {
      this.scene.remove(prop);
      prop.traverse?.((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            for (const mat of child.material) mat.dispose?.();
          } else {
            child.material.dispose?.();
          }
        }
      });
    }
  }

  failMission(reason) {
    if (!this.active) return;
    const title = this.active.def.title;
    this.cleanupMissionEntities();
    this.active = null;
    this.rebuildStartBeacons();
    this.audio.playFail();
    this.cb.onBanner('MISSION FAILED', `${title} — ${reason}`, 'danger');
  }

  completeMission(player, bonusCash = 0, bonusLabel = '') {
    if (!this.active) return;
    const def = this.active.def;
    const wasAlreadyDone = this.completed.has(def.id);
    const previouslyUnlocked = new Set(this.getUnlockedUncompleted().map((d) => d.id));
    const totalReward = def.reward + bonusCash;

    this.completed.add(def.id);
    player.cash += totalReward;

    // Bonus ammo restock for any firearms the player has already discovered!
    for (const w of player.weapons) {
      if (w.unlocked && !w.infinite) {
        w.ammo += w.pickupAmmo;
      }
    }
    player.health = 100;
    player.armor = 100;

    this.cleanupMissionEntities();
    this.active = null;
    this.policeMgr.clearWanted(player, true);
    this.rebuildStartBeacons();
    this.audio.playMissionPassed();

    const allDone = this.isAllCompleted();
    const bonusSuffix = bonusCash > 0 ? ` (${bonusLabel || `+$${bonusCash.toLocaleString()} Bonus`})` : '';
    this.cb.onBanner(
      allDone ? 'KING OF ANN ARBOR!' : 'MISSION PASSED!',
      `+$${totalReward.toLocaleString()}${bonusSuffix} • ${def.title.toUpperCase()}`,
      'gold'
    );

    if (!wasAlreadyDone) {
      if (allDone) {
        this.cb.onToast?.('All story missions complete! Toggle Completed on [M] map to replay any mission.', 'cash');
      } else {
        const newlyUnlocked = this.getUnlockedUncompleted().filter((d) => !previouslyUnlocked.has(d.id));
        for (const nextDef of newlyUnlocked) {
          this.cb.onToast?.(`New mission available: ${nextDef.title} — check your map`, 'cash');
        }
      }
    }
  }

  startMission(def, player) {
    this.active = {
      def,
      stage: 0,
      objective: '',
      timer: null,
      progress: null,
      targetPos: null,
      spawnedVehicles: [],
      spawnedPeds: [],
      spawnedProps: [],
    };
    this.rebuildStartBeacons();
    this.audio.playCash();
    this.cb.onBanner(def.title.toUpperCase(), 'GO BLUE OR GO HOME', 'gold', 2.1);

    if (def.id === 'zingermans_heist') {
      const van = this.vehicleMgr.spawnVehicle('deli_van', -165, -196, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 300,
      });
      this.active.van = van;
      this.active.spawnedVehicles.push(van);

      const g1 = this.pedMgr.spawnPed(-160, -193, { role: 'rival', missionTag: def.id });
      const g2 = this.pedMgr.spawnPed(-170, -193, { role: 'rival', missionTag: def.id });
      this.active.spawnedPeds.push(g1, g2);

      this.active.timer = 115;
      this.active.objective = "Hijack the armored Zingerman's Reuben Van in Kerrytown!";
      this.active.targetPos = { x: van.x, z: van.z };
    } else if (def.id === 'buckeye_sabotage') {
      const spawns = [
        { x: 0, z: -20, h: 0 },
        { x: -110, z: -25, h: 0 },
        { x: 120, z: 30, h: 0 },
      ];
      this.active.rivals = [];
      for (const s of spawns) {
        const rv = this.vehicleMgr.spawnVehicle('buckeye_car', s.x, s.z, s.h, {
          isMissionTarget: true,
          maxHp: 135,
          speed: 30,
        });
        rv.aiFlee = true;
        this.active.rivals.push(rv);
        this.active.spawnedVehicles.push(rv);
      }
      this.active.timer = 135;
      this.active.objective = 'Chase down and WRECK all 3 Scarlet Rival GTs (0 / 3)!';
      this.active.progress = 0;
    } else if (def.id === 'blue_bus_run') {
      // Ensure a fresh UM Blue Bus is right near Pierpont Commons on Bonisteel Blvd
      const bus = this.vehicleMgr.spawnVehicle('blue_bus', -55, -385, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
      });
      this.active.spawnedVehicles.push(bus);
      this.active.stops = [
        { x: 142, z: -386, label: 'North Campus Quad / Beal Stop' },
        { x: 114, z: -120, label: 'Michigan Medicine / Huron Stop' },
        { x: 6,   z: 58,   label: 'Central Campus Diag Stop' },
      ];
      this.active.stopIdx = 0;
      this.active.timer = 125;
      this.active.objective = 'Get behind the wheel of ANY UM Blue Bus!';
      this.active.targetPos = { x: bus.x, z: bus.z };
    } else if (def.id === 'eecs_extraction') {
      const bx = 38;
      const bz = -514;
      this.briefcaseMesh.position.set(bx, 0.9, bz);
      this.briefcaseMesh.visible = true;
      this.active.briefcasePos = { x: bx, z: bz };

      for (const [ox, oz] of [[-5, -3], [5, -3], [-4, 4], [5, 4]]) {
        const g = this.pedMgr.spawnPed(bx + ox, bz + oz, { role: 'rival', missionTag: def.id });
        this.active.spawnedPeds.push(g);
      }
      // Park a fast getaway Wolverine GT on Beal Ave at the East Quad Gate!
      const gt = this.vehicleMgr.spawnVehicle('wolverine_gt', 155, -496, 0, {
        isParked: true,
        isMissionVehicle: true,
      });
      this.active.spawnedVehicles.push(gt);
      this.active.objective = 'Cross the Huron River to North Campus Quad EECS & grab the Autograder Server!';
      this.active.targetPos = { x: bx, z: bz };
    } else if (def.id === 'big_house_finale') {
      // Park the armored VIP Limo right on the 50-yard line of Michigan Stadium!
      const limo = this.vehicleMgr.spawnVehicle('vip_limo', BIG_HOUSE.x, BIG_HOUSE.z, Math.PI, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 380,
      });
      this.active.limo = limo;
      this.active.spawnedVehicles.push(limo);

      for (const [ox, oz] of [[-8, -7], [8, -7], [-8, 7], [8, 7], [0, -11]]) {
        const g = this.pedMgr.spawnPed(BIG_HOUSE.x + ox, BIG_HOUSE.z + oz, {
          role: 'rival',
          missionTag: def.id,
        });
        this.active.spawnedPeds.push(g);
      }
      this.active.objective = 'Storm The Big House 50-yard line via Hoover Tunnel & hijack the VIP Limo!';
      this.active.targetPos = { x: BIG_HOUSE.x, z: BIG_HOUSE.z };
    } else if (def.id === 'north_campus_delivery') {
      const van = this.vehicleMgr.spawnVehicle('deli_van', -94, -585, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 260,
      });
      this.active.van = van;
      this.active.spawnedVehicles.push(van);
      this.active.stops = [
        { x: 162, z: -585, label: 'Hubbard & Beal (EECS / Northwood)' },
        { x: 240, z: -485, label: 'Hayward St (FXB & Ford Robotics)' },
        { x: 162, z: -380, label: 'Bonisteel & Beal (Quad South)' },
      ];
      this.active.stopIdx = 0;
      this.active.timer = 115;
      this.active.progress = 0;
      this.active.objective = 'Hop into the Midnight Delivery Van on Hubbard Rd!';
      this.active.targetPos = { x: van.x, z: van.z };
    } else if (def.id === 'state_street_getaway') {
      const gt = this.vehicleMgr.spawnVehicle('wolverine_gt', 0, -14, 0, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 280,
      });
      this.active.gt = gt;
      this.active.spawnedVehicles.push(gt);
      for (const [ox, oz] of [[-5, -14], [5, -14]]) {
        const g = this.pedMgr.spawnPed(ox, oz, { role: 'rival', missionTag: def.id });
        this.active.spawnedPeds.push(g);
      }
      this.active.timer = 140;
      this.active.objective = 'Hijack the getaway Wolverine GT on State Street!';
      this.active.targetPos = { x: gt.x, z: gt.z };
    } else if (def.id === 'arboretum_street_race') {
      const racer = this.vehicleMgr.spawnVehicle('wolverine_gt', 240, -18, Math.PI, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 260,
      });
      this.active.spawnedVehicles.push(racer);
      const rival = this.vehicleMgr.spawnVehicle('buckeye_car', 240, -45, Math.PI, {
        isMissionTarget: false,
        maxHp: 180,
        speed: 32,
      });
      rival.aiFlee = true;
      this.active.spawnedVehicles.push(rival);
      this.active.checkpoints = [
        { x: 240, z: -120, label: 'Observatory & E Huron' },
        { x: 240, z: -220, label: 'Glen & Fuller Rd' },
        { x: 120, z: -220, label: 'Fuller & E Medical Center' },
        { x: 120, z: -30,  label: 'North Univ & East Univ' },
        { x: 240, z: 145,  label: 'Observatory & Washtenaw' },
        { x: 240, z: 240,  label: 'Arb Hill St Finish' },
      ];
      this.active.cpIdx = 0;
      this.active.timer = 120;
      this.active.progress = 0;
      this.active.objective = 'Get in a car and hit Checkpoint 1: Observatory & E Huron!';
      this.active.targetPos = this.active.checkpoints[0];
    } else if (def.id === 'michigan_theater_heist') {
      // Shift and lock atmosphere to Twilight Neon for heist atmosphere
      if (this.atmosphere) {
        this._savedAtmo = {
          autoCycle: this.atmosphere.autoCycle,
          dayPhase: this.atmosphere.dayPhase,
          presetIdx: this.atmosphere.presetIdx,
        };
        this.atmosphere.autoCycle = false;
        this.atmosphere.applyPreset(2); // TWILIGHT NEON
      }
      const lootX = -76;
      const lootZ = -64;
      this.briefcaseMesh.position.set(lootX, 0.9, lootZ);
      this.briefcaseMesh.visible = true;
      this.active.lootPos = { x: lootX, z: lootZ };
      this.active.dropPos = { x: -120, z: -120 };

      for (const [ox, oz] of [[0, -5], [-4, 4]]) {
        const g = this.pedMgr.spawnPed(lootX + ox, lootZ + oz, { role: 'rival', missionTag: def.id });
        this.active.spawnedPeds.push(g);
      }
      this.active.timer = 135;
      this.active.progress = 0;
      this.active.objective = 'Infiltrate the Michigan Theater side alley and grab the vault reel!';
      this.active.targetPos = this.active.lootPos;
    } else if (def.id === 'buckeye_infiltrators') {
      const hotspots = [
        { x: 62, z: 96, label: 'Hatcher Steps' },
        { x: 35, z: 58, label: 'Angell Hall' },
        { x: 64, z: 16, label: 'North Diag' },
        { x: 20, z: 108, label: 'South Diag' },
      ];
      this.active.suspects = [];
      for (const spot of hotspots) {
        const ped = this.pedMgr.spawnPed(spot.x, spot.z, { role: 'student', missionTag: def.id });
        // Subtle scarlet/gray tell attached to each undercover infiltrator
        const tell = new THREE.Mesh(
          new THREE.RingGeometry(0.45, 0.68, 16),
          new THREE.MeshBasicMaterial({ color: 0xcc0000, side: THREE.DoubleSide })
        );
        tell.rotation.x = -Math.PI / 2;
        tell.position.y = 0.16;
        ped.mesh.add(tell);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.14, 0.36),
          new THREE.MeshBasicMaterial({ color: 0xbb0000 })
        );
        cap.position.y = 1.88;
        ped.mesh.add(cap);

        this.active.spawnedPeds.push(ped);
        this.active.suspects.push({
          ped,
          label: spot.label,
          spotted: false,
          neutralized: false,
        });
      }
      this.active.timer = 150;
      this.active.progress = 0;
      this.active.objective = 'Search Central Campus & intercept all 4 undercover Buckeyes (0 / 4)!';
      this.active.targetPos = { x: hotspots[0].x, z: hotspots[0].z };
    } else if (def.id === 'briarwood_drift') {
      const driftCar = this.vehicleMgr.spawnVehicle('wolverine_gt', -140, 636, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 280,
      });
      this.active.driftCar = driftCar;
      this.active.spawnedVehicles.push(driftCar);

      // 2 fast clockwise laps around the Briarwood Mall ring road (clear of mall building, poles & islands)
      const lapPoints = [
        { x: -60,  z: 668, label: 'NE Ring Road Sweeper' },
        { x: -24,  z: 710, label: 'East Anchor Apex' },
        { x: -60,  z: 752, label: 'SE Lot Hairpin' },
        { x: -240, z: 752, label: 'SW Von Maur Curve' },
        { x: -276, z: 710, label: 'West Anchor Straight' },
        { x: -240, z: 668, label: 'NW Ring Road Exit' },
      ];
      this.active.checkpoints = [
        ...lapPoints.map((p) => ({ ...p, lap: 1 })),
        ...lapPoints.map((p) => ({ ...p, lap: 2 })),
      ];
      this.active.cpIdx = 0;
      this.active.ambushTriggered = false;
      this.active.dropPos = { x: 120, z: 615 };
      this.active.timer = 125;
      this.active.progress = 0;
      this.active.objective = 'Hop in the drift Wolverine GT & hit NE Ring Road Sweeper (Lap 1/2)!';
      this.active.targetPos = { x: driftCar.x, z: driftCar.z };
    } else if (def.id === 'costco_run') {
      const van = this.vehicleMgr.spawnVehicle('deli_van', 306, 1048, -Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 320,
      });
      this.active.van = van;
      this.active.spawnedVehicles.push(van);

      for (const [gx, gz] of [[298, 1048], [314, 1048]]) {
        const g = this.pedMgr.spawnPed(gx, gz, { role: 'rival', missionTag: def.id });
        this.active.spawnedPeds.push(g);
      }
      this.active.dropPos = { x: 0, z: 60 };
      this.active.timer = 165;
      this.active.progress = 100;
      this.active.objective = 'Steal the tailgate supply van at the Costco loading dock!';
      this.active.targetPos = { x: van.x, z: van.z };
    } else if (def.id === 'sand_trap_sabotage') {
      const getaway = this.vehicleMgr.spawnVehicle('wolverine_gt', -258, 502, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 260,
      });
      this.active.spawnedVehicles.push(getaway);

      const rivalCar = this.vehicleMgr.spawnVehicle('buckeye_car', -120, 488, -Math.PI / 2, {
        isMissionTarget: false,
        maxHp: 180,
        speed: 24,
      });
      rivalCar.aiFlee = true;
      this.active.spawnedVehicles.push(rivalCar);

      const trapLabels = [
        'NW Fairway Bunker',
        'Center Pond Bunker',
        'East Ridge Bunker',
        'South Green Trap',
        'West Dogleg Sand Trap',
      ];
      const targets = UM_GOLF_SAND_ZONES.slice(0, 5).map((z, idx) => ({
        x: z.x,
        z: z.z,
        label: trapLabels[idx] || `Sand Trap ${idx + 1}`,
        collected: false,
      }));
      this.active.cases = [];
      for (const tgt of targets) {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(1.15, 0.85, 0.48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        mesh.position.set(tgt.x, 1.0, tgt.z);
        this.scene.add(mesh);
        this.active.spawnedProps.push(mesh);
        this.active.cases.push({ ...tgt, mesh });

        const guard = this.pedMgr.spawnPed(tgt.x + 3.2, tgt.z + 2.4, {
          role: 'rival',
          missionTag: def.id,
        });
        this.active.spawnedPeds.push(guard);
      }
      this.active.timer = 115;
      this.active.progress = 0;
      this.active.objective = 'Race across UM Golf Course & seize 5 Buckeye briefcases (0 / 5)!';
      this.active.targetPos = { x: targets[0].x, z: targets[0].z };
    } else if (def.id === 'south_u_night_run') {
      // Shift and lock atmosphere to Twilight Neon for the late-night South U run
      if (this.atmosphere) {
        this._savedAtmo = {
          autoCycle: this.atmosphere.autoCycle,
          dayPhase: this.atmosphere.dayPhase,
          presetIdx: this.atmosphere.presetIdx,
        };
        this.atmosphere.autoCycle = false;
        this.atmosphere.applyPreset(2); // TWILIGHT NEON
      }
      const van = this.vehicleMgr.spawnVehicle('deli_van', 142, 151.5, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 280,
      });
      this.active.van = van;
      this.active.spawnedVehicles.push(van);
      this.active.stops = [
        { x: 142, z: 153, label: "Good Time Charley's" },
        { x: 205, z: 153, label: 'Rendezvous Hookah Lounge' },
        { x: 158, z: 232, label: 'Landmark South U Podium' },
      ];
      this.active.stopIdx = 0;
      this.active.heatTriggered = false;
      this.active.timer = 125;
      this.active.progress = 0;
      this.active.objective = "Hop into the late-night delivery van outside Good Time Charley's!";
      this.active.targetPos = { x: van.x, z: van.z };
    } else if (def.id === 'burns_park_getaway') {
      const getaway = this.vehicleMgr.spawnVehicle('wolverine_gt', 168, 325, -Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 280,
      });
      this.active.getaway = getaway;
      this.active.spawnedVehicles.push(getaway);
      this.active.dropPos = { x: -110, z: 240 };
      this.active.timer = 115;
      this.active.progress = 100;
      this.active.objective = 'Escape Burns Park with the Wolverine GT to the Hoover & Main safehouse!';
      this.active.targetPos = { x: getaway.x, z: getaway.z };
      this.policeMgr.setWantedLevel(player, 3, 'BURNS PARK RAID — 3 STARS');
      this.cb.onToast('AAPD is swarming Burns Park! Weave through the grid & reach Hoover & Main!');
    } else if (def.id === 'aerial_recon_a2') {
      const plane = player.aircraftMgr?.primaryPlane;
      if (plane && plane.destroyed) {
        player.aircraftMgr.resetAircraftToAirport(plane, true);
      }
      const ringSpecs = [
        { x: BIG_HOUSE.x, y: 62, z: BIG_HOUSE.z, label: 'The Big House' },
        { x: -200,        y: 82, z: 20,          label: 'Main Street High-Rises' },
        { x: 42,          y: 86, z: 72,          label: 'Law Quad & Burton Tower' },
        { x: 32,          y: 82, z: -460,        label: 'Lurie Bell Tower & Quad' },
      ];
      this.active.aerialRings = [];
      for (let i = 0; i < ringSpecs.length; i++) {
        const spec = ringSpecs[i];
        const ring = createAerialRingMesh(i === 0 ? 0xffcb05 : 0x38bdf8, 14.5);
        ring.position.set(spec.x, spec.y, spec.z);
        // Orient ring perpendicular to incoming flight vector for clean visual targeting
        if (i === 0) {
          ring.lookAt(ARB_PLANE_SPAWN.x, spec.y, ARB_PLANE_SPAWN.z);
        } else {
          const prev = ringSpecs[i - 1];
          ring.lookAt(prev.x, spec.y, prev.z);
        }
        ring.visible = i === 0;
        this.scene.add(ring);
        this.active.spawnedProps.push(ring);
        this.active.aerialRings.push({ ...spec, mesh: ring, cleared: false });
      }
      this.active.ringIdx = 0;
      this.active.timer = 210;
      this.active.progress = 0;
      this.active.runwayTarget = { x: 0, z: 1140 };
      this.active.objective = 'Board the Wolverine Skyhawk 172 on ARB Runway 06!';
      this.active.targetPos = plane
        ? { x: plane.x, z: plane.z }
        : { x: ARB_PLANE_SPAWN.x, z: ARB_PLANE_SPAWN.z };
    } else if (def.id === 'bowling_takedown') {
      // Rival Buckeye crew & getaway coupe in the Revel & Roll (Colonial Lanes) south drive aisle
      const rivalCar = this.vehicleMgr.spawnVehicle('buckeye_car', 68, 668.5, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 240,
      });
      this.active.rivalCar = rivalCar;
      this.active.spawnedVehicles.push(rivalCar);

      const bagPos = { x: 48, z: 668.5 };
      const bagMesh = createDuffelBagMesh();
      bagMesh.position.set(bagPos.x, 0, bagPos.z);
      this.scene.add(bagMesh);
      this.active.spawnedProps.push(bagMesh);
      this.active.bagPos = bagPos;
      this.active.bagMesh = bagMesh;

      const crewSpots = [
        { x: 45, z: 668.5 },
        { x: 54, z: 669.5 },
        { x: 61, z: 668.5 },
      ];
      this.active.crew = [];
      for (const sp of crewSpots) {
        const g = this.pedMgr.spawnPed(sp.x, sp.z, { role: 'rival', missionTag: def.id });
        this.active.spawnedPeds.push(g);
        this.active.crew.push(g);
      }

      // Drop-off down W Eisenhower Pkwy past Briarwood Mall
      this.active.dropPos = { x: -288, z: 615 };
      this.active.timer = 140;
      this.active.progress = 0;
      this.active.objective = 'Take down the rival Buckeye crew in the Revel & Roll lot (0 / 3)!';
      this.active.targetPos = { x: bagPos.x, z: bagPos.z };
      this.cb.onToast('Rival Buckeye crew spotted outside Revel & Roll! Neutralize them and grab the duffel bag!');
    } else if (def.id === 'buhr_stunt_run') {
      const stuntCar = this.vehicleMgr.spawnVehicle('wolverine_gt', 258, 672, 0, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 290,
      });
      this.active.stuntCar = stuntCar;
      this.active.spawnedVehicles.push(stuntCar);

      this.active.checkpoints = [
        { x: 262,   z: 738, y: 0,   label: 'Buhr Park West Trail' },
        { x: 302.5, z: 760, y: 3.9, label: 'Buhr Park Sled Hill Crest' },
        { x: 332,   z: 688, y: 0,   label: 'Buhr Park East Promenade' },
        { x: 240,   z: 615, y: 0,   label: 'Eisenhower & Packard Gate' },
        { x: 240,   z: 510, y: 0,   label: 'Packard & Granger Ave' },
        { x: 365,   z: 510, y: 0,   label: 'Granger & Baldwin Hairpin' },
        { x: 365,   z: 325, y: 0,   label: 'Baldwin & Wells Sweeper' },
        { x: 240,   z: 325, y: 0,   label: 'Burns Park East Gate' },
        { x: 240,   z: 240, y: 0,   label: 'Cambridge & Hill Finish' },
      ];
      this.active.cpIdx = 0;
      this.active.timer = 100;
      this.active.progress = 0;
      this.active.objective = 'Hop in the stunt Wolverine GT at Buhr Park!';
      this.active.targetPos = { x: stuntCar.x, z: stuntCar.z };
    } else if (def.id === 'penthouse_express') {
      // VIP sports car parked under The Kensington Hotel north porte-cochère valet loop
      const vipCar = this.vehicleMgr.spawnVehicle('wolverine_gt', 60, 693.5, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 300,
      });
      this.vehicleMgr.resprayVehicle(vipCar, 0xf8fafc);
      this.vehicleMgr.applyTurboUpgrade(vipCar);
      this.active.vipCar = vipCar;
      this.active.spawnedVehicles.push(vipCar);

      for (const [gx, gz] of [[50, 693.5], [70, 693.5]]) {
        const g = this.pedMgr.spawnPed(gx, gz, { role: 'rival', missionTag: def.id });
        this.active.spawnedPeds.push(g);
      }

      // Updated Huron Towers Personal Garage Spot from src/shopsAndSafehouses.js
      this.active.dropPos = { x: 45.5, z: -353.0 };
      this.active.timer = 185;
      this.active.progress = 100;
      this.active.objective = 'Steal the VIP sports car from The Kensington Hotel valet loop!';
      this.active.targetPos = { x: vipCar.x, z: vipCar.z };
    } else if (def.id === 'recital_sabotage') {
      // Fleeing suspect looping around Earl V. Moore School of Music pond & Bursley Hall (updated coordinates!)
      const thief = this.pedMgr.spawnPed(-130, -428, {
        role: 'civilian',
        archetypeKind: 'jogger',
        missionTag: def.id,
      });
      thief.baseSpeed = 6.6;
      thief.quadWaypoints = [
        { x: -130, z: -428 },
        { x: -130, z: -396 },
        { x: -186, z: -396 },
        { x: -186, z: -442 },
        { x: -192, z: -485 },
        { x: -192, z: -536 },
        { x: -158, z: -568 },
        { x: -124, z: -536 },
        { x: -124, z: -485 },
      ];
      thief.quadWpIdx = 1;
      thief.quadWpDir = 1;

      // Visual gold trophy & pulsing indicator ring on the fleeing thief
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.82, 18),
        new THREE.MeshBasicMaterial({ color: 0xffcb05, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.16;
      thief.mesh.add(ring);

      const trophy = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.55, 0.25),
        new THREE.MeshBasicMaterial({ color: 0xffcb05 })
      );
      trophy.position.set(0.35, 1.15, 0.28);
      thief.mesh.add(trophy);

      this.active.thief = thief;
      this.active.spawnedPeds.push(thief);

      const accomplice = this.pedMgr.spawnPed(-132, -438, { role: 'rival', missionTag: def.id });
      this.active.spawnedPeds.push(accomplice);

      this.active.returnPos = { x: -158, z: -456 };
      this.active.timer = 110;
      this.active.progress = 0;
      this.active.objective = 'Intercept the fleeing thief around the Music Pond & Bursley Hall!';
      this.active.targetPos = { x: thief.x, z: thief.z };
      this.cb.onToast('A rival stole the recital score & trophy! Chase them down around the pond & Bursley!');
    } else if (def.id === 'quad_chaos') {
      // Scattered robotics/drone parts across car-free Gerstacker Grove Quad (clear of colliders & pond!)
      const partSpots = [
        { x: -16,  z: -498, label: 'Sand Volleyball Courts' },
        { x: -16,  z: -483, label: 'Grove Pergola Swings' },
        { x: 52.5, z: -454, label: 'East Lurie Pergola Swing' },
        { x: -53,  z: -476, label: 'Stamps Courtyard Walkway' },
        { x: 38,   z: -514, label: 'Beyster EECS Walkway' },
        { x: 78,   z: -434, label: 'Reflection Pond Boardwalk' },
      ];
      this.active.parts = [];
      for (const sp of partSpots) {
        const mesh = createDronePartMesh();
        mesh.position.set(sp.x, 0, sp.z);
        this.scene.add(mesh);
        this.active.spawnedProps.push(mesh);
        this.active.parts.push({ ...sp, mesh, collected: false });
      }

      // Light campus security patrol on the walkways
      for (const [sx, sz] of [[6, -480], [56, -486]]) {
        const sec = this.pedMgr.spawnPed(sx, sz, { role: 'cop', missionTag: def.id });
        this.active.spawnedPeds.push(sec);
      }

      this.active.heatTriggered = false;
      this.active.timer = 95;
      this.active.progress = 0;
      this.active.objective = `Collect all scattered drone parts on Gerstacker Grove (0 / ${partSpots.length})!`;
      this.active.targetPos = { x: partSpots[0].x, z: partSpots[0].z };
      this.cb.onToast('Lab drone exploded over Gerstacker Grove! Recover all 6 parts & dodge campus security!');
    } else if (def.id === 'clubhouse_cup_run') {
      // Spawn a sporty Clubhouse Course Runner in the Clubhouse parking lot center aisle (clear of stalls!)
      const runner = this.vehicleMgr.spawnVehicle('wolverine_gt', -252, 502, 0, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 280,
      });
      this.vehicleMgr.resprayVehicle(runner, 0x15803d);
      this.active.runner = runner;
      this.active.spawnedVehicles.push(runner);

      this.active.checkpoints = [
        { x: -256, z: 536, label: 'Hole 10 Tee & West Cart Path' },
        { x: -258, z: 582, label: 'Hole 10 Putting Green' },
        { x: -176, z: 582, label: 'Hole 1 Tee & South Fairway' },
        { x: -162, z: 472, label: 'Hole 1 NW Sand Bunker' },
        { x: -166, z: 444, label: 'Hole 1 Putting Green' },
        { x: -112, z: 512, label: 'Hole 2 Center Pond Bunker' },
        { x: -104, z: 580, label: 'Hole 2 Putting Green' },
        { x: -44,  z: 444, label: 'Hole 3 East Ridge Green' },
        { x: -260, z: 437, label: 'Clubhouse Practice Green Finish' },
      ];
      const flagMesh = createGolfFlagCheckpointMesh();
      flagMesh.position.set(this.active.checkpoints[0].x, 0, this.active.checkpoints[0].z);
      this.scene.add(flagMesh);
      this.active.spawnedProps.push(flagMesh);
      this.active.flagMesh = flagMesh;

      this.active.cpIdx = 0;
      this.active.waterPenaltyCd = 0;
      this.active.waterHits = 0;
      this.active.timer = 105;
      this.active.progress = 0;
      this.active.objective = `Hit Flagstick 1/${this.active.checkpoints.length}: ${this.active.checkpoints[0].label} (Avoid ponds!)`;
      this.active.targetPos = { x: this.active.checkpoints[0].x, z: this.active.checkpoints[0].z };
      this.cb.onToast('Clubhouse Cup Sprint! Grab the emerald GT or sprint all 9 course flagsticks — stay out of the ponds!');
    } else if (def.id === 'rooftop_sky_run') {
      this.active.jetpackMgr = player.jetpackMgr || null;
      this.active.jetpackPos = { x: 64, z: 24 };
      this.active.landingPad = { x: 54, z: 24, label: 'The Diag Finish Pad' };

      const ringSpecs = [
        { x: 28,   y: 70, z: -58, label: 'Burton Memorial Tower Spire' },
        { x: -74,  y: 68, z: 20,  label: 'Tower Plaza & Main St Skyline' },
        { x: -135, y: 48, z: 325, label: 'Michigan Stadium Rim' },
        { x: 50,   y: 38, z: 188, label: 'Law Quad Gothic Courtyard' },
        { x: 158,  y: 60, z: 211, label: 'Landmark South U Sky-Terrace' },
        { x: 62,   y: 46, z: 115, label: 'Hatcher Library Overlook' },
      ];
      this.active.aerialRings = [];
      for (let i = 0; i < ringSpecs.length; i++) {
        const spec = ringSpecs[i];
        const ring = createAerialRingMesh(i === 0 ? 0xffcb05 : 0x38bdf8, 8.5);
        ring.position.set(spec.x, spec.y, spec.z);
        if (i === 0) {
          ring.lookAt(def.startX, spec.y, def.startZ);
        } else {
          const prev = ringSpecs[i - 1];
          ring.lookAt(prev.x, spec.y, prev.z);
        }
        ring.visible = false;
        this.scene.add(ring);
        this.active.spawnedProps.push(ring);
        this.active.aerialRings.push({ ...spec, mesh: ring, cleared: false });
      }
      this.active.ringIdx = 0;
      this.active.timer = 150;
      this.active.progress = 0;

      if (player.hasJetpack) {
        this.active.stage = 1;
        this.active.aerialRings[0].mesh.visible = true;
        this.active.objective = `Fly through Beacon 1/${ringSpecs.length}: ${ringSpecs[0].label} (ALT ${Math.round(ringSpecs[0].y * 3.28)} FT)`;
        this.active.targetPos = { x: ringSpecs[0].x, z: ringSpecs[0].z };
        this.cb.onToast('Jetpack online! Blast off through all 6 Ann Arbor skyline beacons!');
      } else {
        this.active.stage = 0;
        this.active.jetpackMgr?.spawnMissionPickup?.(this.active.jetpackPos.x, this.active.jetpackPos.z, {
          id: 'rooftop_sky_run_jetpack',
          label: 'Central Campus Prototype Jetpack',
        });
        this.active.objective = 'Equip the prototype jetpack on The Diag Plaza!';
        this.active.targetPos = { x: this.active.jetpackPos.x, z: this.active.jetpackPos.z };
        this.cb.onToast('Grab the prototype jetpack on The Diag Plaza, then soar over Ann Arbor!');
      }
    } else if (def.id === 'mcity_autonomous_hijack') {
      // Prototype white autonomous test SUV inside Mcity South Main Gate with spinning roof LiDAR puck
      const suv = this.vehicleMgr.spawnVehicle('student_car', 491, -624, Math.PI, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 300,
        color: 0xf8fafc,
        variant: 'crossover',
        label: 'MCITY AUTONOMOUS SUV',
      });
      const lidarRig = createAutonomousLidarRig();
      lidarRig.position.set(0, 1.56, -0.18);
      if (suv.bodyGroup) {
        suv.bodyGroup.add(lidarRig);
      } else {
        suv.mesh.add(lidarRig);
      }
      this.active.suv = suv;
      this.active.lidarSpinner = lidarRig.userData.spinner;
      this.active.spawnedVehicles.push(suv);

      // Rival Mcity security/test engineers near the staging lane
      for (const [gx, gz] of [[484, -626], [498, -626]]) {
        const g = this.pedMgr.spawnPed(gx, gz, { role: 'rival', missionTag: def.id });
        this.active.spawnedPeds.push(g);
      }

      // Fast Mcity track lap: Mini Roundabout -> Mock Railroad Crossing -> Fake Highway Curve -> West Gate
      this.active.checkpoints = [
        { x: 491,   z: -660,   label: 'Mcity Mini Roundabout' },
        { x: 521,   z: -649.5, label: 'Mcity Mock Railroad Crossing' },
        { x: 543.5, z: -686,   label: 'Mcity Fake Highway Curve' },
        { x: 442,   z: -649.5, label: 'Mcity West Gate Exit' },
      ];
      this.active.cpIdx = 0;
      this.active.umtriPoint = { x: 356, z: -594.5, label: 'UMTRI Research Complex (Baxter Rd)' };
      this.active.dropPos = { x: 45.5, z: -353.0, label: 'Huron Towers Research Garage' };
      this.active.timer = 155;
      this.active.progress = 0;
      this.active.objective = 'Enter Mcity & steal the prototype Autonomous Test SUV!';
      this.active.targetPos = { x: suv.x, z: suv.z };
      this.cb.onToast('Head through the Mcity South Gate and hijack the white LiDAR test SUV!');
    } else if (def.id === 'plymouth_takeout_dash') {
      // Zippy orange takeout hatchback in the Lucky Kitchen & No Thai! front parking apron
      const car = this.vehicleMgr.spawnVehicle('student_car', -146, -750, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 240,
        color: 0xea580c,
        variant: 'hatch',
        label: 'TAKEOUT EXPRESS HATCH',
      });
      this.active.car = car;
      this.active.spawnedVehicles.push(car);

      // Multi-stop run past Kroger & weaving through wooded Northwood I–V apartment courtyards
      this.active.stops = [
        { x: 186, z: -780.5, label: 'Kroger Traver Village Curbside' },
        { x: 354, z: -535,   label: 'Northwood V Wooded Townhomes (Stone Rd)' },
        { x: 210, z: -668,   label: 'Northwood IV Courtyard (McIntyre Dr)' },
        { x: 82,  z: -638,   label: 'Northwood II Courtyard (Cram Place)' },
        { x: -31, z: -638,   label: 'Northwood III Courtyard (Murfin Ave)' },
      ];
      this.active.stopIdx = 0;
      this.active.timer = 145;
      this.active.progress = 0;
      this.active.objective = 'Hop into the Takeout Express Hatch at Lucky Kitchen & No Thai!';
      this.active.targetPos = { x: car.x, z: car.z };
      this.cb.onToast('Hot Pad Thai & General Tso loaded! Keep collisions light for a bigger tip bonus!');
    } else if (def.id === 'doubletree_valet_sting') {
      // Fast getaway GT staged at the west end of the DoubleTree front valet loop
      const getaway = this.vehicleMgr.spawnVehicle('wolverine_gt', 612, -662, Math.PI, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 280,
      });
      this.active.getaway = getaway;
      this.active.spawnedVehicles.push(getaway);

      // Fleeing rival courier circling the DoubleTree front valet apron with glowing briefcase
      const courier = this.pedMgr.spawnPed(648, -662, {
        role: 'civilian',
        archetypeKind: 'jogger',
        missionTag: def.id,
      });
      courier.baseSpeed = 5.8;
      courier.quadWaypoints = [
        { x: 648, z: -662 },
        { x: 652, z: -674 },
        { x: 608, z: -674 },
        { x: 608, z: -654 },
        { x: 648, z: -654 },
      ];
      courier.quadWpIdx = 1;
      courier.quadWpDir = 1;

      const courierRing = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.85, 18),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
      );
      courierRing.rotation.x = -Math.PI / 2;
      courierRing.position.y = 0.16;
      courier.mesh.add(courierRing);

      const caseProp = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.34, 0.16),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      caseProp.position.set(0.36, 0.95, 0.16);
      courier.mesh.add(caseProp);

      this.active.courier = courier;
      this.active.spawnedPeds.push(courier);

      // Rival valet guard backing up the courier
      const guard = this.pedMgr.spawnPed(644, -658, { role: 'rival', missionTag: def.id });
      this.active.spawnedPeds.push(guard);

      // Safe drop-off at the west end of Plymouth Rd (off Upland/Murfin apron)
      this.active.dropPos = { x: -194, z: -742, label: 'West Plymouth Rd Safe Drop' };
      this.active.timer = 140;
      this.active.progress = 0;
      this.active.objective = 'Intercept the rival courier at the DoubleTree valet loop & grab the briefcase!';
      this.active.targetPos = { x: courier.x, z: courier.z };
      this.cb.onToast('Rival courier spotted under the DoubleTree canopy! Grab their briefcase & run west down Plymouth Rd!');
    } else if (def.id === 'broadway_midnight_pickup') {
      // Shift and lock atmosphere to Twilight Neon for midnight Lower Town atmosphere
      if (this.atmosphere) {
        this._savedAtmo = {
          autoCycle: this.atmosphere.autoCycle,
          dayPhase: this.atmosphere.dayPhase,
          presetIdx: this.atmosphere.presetIdx,
        };
        this.atmosphere.autoCycle = false;
        this.atmosphere.applyPreset(2); // TWILIGHT NEON
      }

      // Glowing pickup parcel by Information Entropy front steps / south apron (clear of building & parked stalls)
      const pickupPos = { x: -236, z: -652 };
      this.briefcaseMesh.position.set(pickupPos.x, 0.9, pickupPos.z);
      this.briefcaseMesh.visible = true;
      this.active.pickupPos = pickupPos;

      // Stage a sleek getaway GT in the open south drive aisle facing Broadway St
      const getaway = this.vehicleMgr.spawnVehicle('wolverine_gt', -234, -640, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 280,
      });
      this.active.getaway = getaway;
      this.active.spawnedVehicles.push(getaway);

      // Beekman on Broadway luxury high-rise lobby entrance (north side of central motor court)
      this.active.dropPos = { x: -244, z: -580, label: 'Beekman on Broadway Lobby' };
      this.active.timer = 150;
      this.active.progress = 0;
      this.active.objective = 'Grab the midnight pickup outside Information Entropy!';
      this.active.targetPos = { x: pickupPos.x, z: pickupPos.z };
      this.cb.onToast('Grab the midnight pickup outside Information Entropy — expect AAPD heat on Broadway!');
    } else if (def.id === 'ncrb_court_takedown') {
      // Lead Buckeye gear runner looping across NCRB basketball/tennis courts & around Bursley Hall
      const runner = this.pedMgr.spawnPed(-172.5, -642.5, {
        role: 'civilian',
        archetypeKind: 'jogger',
        missionTag: def.id,
      });
      runner.baseSpeed = 6.1;
      runner.quadWaypoints = [
        { x: -178.0, z: -642.5 }, // NCRB Outdoor Basketball Court
        { x: -165.0, z: -642.5 }, // NCRB Outdoor Tennis Court
        { x: -156.1, z: -642.5 }, // East Court Gate / Central Spine
        { x: -156.1, z: -615.0 }, // NCRB Student Lot Crosswalk
        { x: -156.1, z: -574.0 }, // North of Bursley Hall
        { x: -184.0, z: -562.0 }, // West Bursley Lawn
        { x: -184.0, z: -522.0 }, // SW Bursley Corner
        { x: -132.0, z: -522.0 }, // SE Bursley Corner
        { x: -132.0, z: -562.0 }, // East Bursley Lawn
        { x: -156.1, z: -598.0 }, // Back across Duffield / Cram Dr
        { x: -156.1, z: -656.5 }, // NCRB South Entry Promenade
        { x: -172.5, z: -655.2 }, // North Court Gate
      ];
      runner.quadWpIdx = 1;
      runner.quadWpDir = 1;

      const runnerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.85, 18),
        new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
      );
      runnerRing.rotation.x = -Math.PI / 2;
      runnerRing.position.y = 0.16;
      runner.mesh.add(runnerRing);

      const gearPack = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.36, 0.24),
        new THREE.MeshBasicMaterial({ color: 0xffcb05 })
      );
      gearPack.position.set(0.34, 1.0, 0.22);
      runner.mesh.add(gearPack);

      this.active.runner = runner;
      this.active.spawnedPeds.push(runner);

      // Two Buckeye court escorts on the basketball & tennis courts
      const escort1 = this.pedMgr.spawnPed(-176.5, -648.0, { role: 'rival', missionTag: def.id });
      const escort2 = this.pedMgr.spawnPed(-164.5, -636.0, { role: 'rival', missionTag: def.id });
      this.active.spawnedPeds.push(escort1, escort2);
      this.active.crew = [runner, escort1, escort2];

      const bagMesh = createDuffelBagMesh();
      bagMesh.visible = false;
      this.scene.add(bagMesh);
      this.active.spawnedProps.push(bagMesh);
      this.active.bagMesh = bagMesh;
      this.active.gearPos = null;

      this.active.returnPos = { x: -156.1, z: -656.5, label: 'NCRB Lobby Entrance' };
      this.active.timer = 135;
      this.active.progress = 0;
      this.active.objective = 'Intercept the rival Buckeye crew across the NCRB courts & Bursley (0 / 3)!';
      this.active.targetPos = { x: runner.x, z: runner.z };
      this.cb.onToast('A rival Buckeye crew raided the NCRB lockers! Chase them across the courts & Bursley!');
    } else if (def.id === 'argo_rapid_escape') {
      const riverMgr = player.huronRiverMgr || null;
      this.active.huronRiverMgr = riverMgr;
      this.active.playerRef = player;
      this.active.launchPos = { x: ARGO_LIVERY_POS.launchPadX, z: ARGO_LIVERY_POS.launchPadZ };
      this.active.takeoutPos = { x: ARB_BEACH_TAKEOUT.x, z: ARB_BEACH_TAKEOUT.z, label: 'Nichols Arboretum Takeout Beach' };
      this.active.timer = 95;
      this.active.progress = 0;

      // Trigger a light 1-star wanted level on start
      this.policeMgr.setWantedLevel(player, 1, 'ARGO RIVER ESCAPE — 1 STAR');

      if (player.isTubing) {
        if (riverMgr) riverMgr.awardedArbBonus = true;
        this.active.stage = 1;
        this.active.objective = 'Float downstream past the bridges & Arb to Nichols Arboretum Takeout Beach!';
        this.active.targetPos = { x: this.active.takeoutPos.x, z: this.active.takeoutPos.z };
        this.cb.onToast('AAPD spotted you at Argo! Paddle [W/Shift] & steer [A/D] past the bridges to Arb Beach!');
      } else {
        this.active.stage = 0;
        this.active.objective = 'Hop into a Huron River inner tube at the Argo Canoe Livery launch ramp [E]!';
        this.active.targetPos = { x: this.active.launchPos.x, z: this.active.launchPos.z };
        this.cb.onToast('Light AAPD heat at Argo! Ditch the road and hop into an inner tube at the launch ramp [E]!');
      }
    } else if (def.id === 'kellogg_stat_delivery') {
      // Stage a crisp clinical white STAT medical courier sports coupe under the Kellogg patient drop-off canopy
      const courierCar = this.vehicleMgr.spawnVehicle('wolverine_gt', -254.0, -436.5, Math.PI / 2, {
        isParked: true,
        isMissionVehicle: true,
        maxHp: 300,
        label: 'UM STAT COURIER GT',
      });
      this.vehicleMgr.resprayVehicle(courierCar, 0xf8fafc);
      this.vehicleMgr.applyTurboUpgrade(courierCar);
      this.active.courierCar = courierCar;
      this.active.spawnedVehicles.push(courierCar);

      // Michigan Medicine (University Hospital) North Entrance drop-off apron facing Fuller Rd
      this.active.dropPos = { x: 165.0, z: -196.0, label: 'Michigan Medicine (UH) Entrance' };
      this.active.timer = 65;
      this.active.progress = 100;
      this.active.objective = 'Hop into the UM STAT Courier GT under the Kellogg Eye Center canopy!';
      this.active.targetPos = { x: courierCar.x, z: courierCar.z };
      this.cb.onToast('STAT medical cargo loaded at Kellogg Eye Center! Cross the Huron River to UH — drive clean for a cash bonus!');
    }
  }

  update(dt, player) {
    // Rotate glowing beacons
    const t = performance.now() * 0.002;
    for (const b of this.startBeacons) {
      b.mesh.rotation.y = t;
    }
    this.objectiveBeacon.rotation.y = -t * 1.4;
    if (this.briefcaseMesh.visible) {
      this.briefcaseMesh.rotation.y = t * 2.2;
      this.briefcaseMesh.position.y = 0.9 + Math.sin(t * 2.5) * 0.2;
    }

    // Check entering a mission start beacon during Free Roam (ground only, never mid-flight)
    if (!this.active) {
      if (player.inAircraft || player.isParachuting || (player.y || 0) > 5.5) return;
      for (const b of this.startBeacons) {
        const dist = Math.hypot(player.x - b.def.startX, player.z - b.def.startZ);
        if (dist < 4.6 && (!player.inVehicle || Math.abs(player.inVehicle.speed) < 18)) {
          this.startMission(b.def, player);
          break;
        }
      }
      return;
    }

    // Active Mission Logic
    const m = this.active;
    if (m.timer !== null) {
      m.timer -= dt;
      if (m.timer <= 0) {
        this.failMission('Out of time!');
        return;
      }
    }

    // Mission 1: Zingerman's Reuben Heist
    if (m.def.id === 'zingermans_heist') {
      if (m.van.destroyed) {
        this.failMission('The Reuben Van was destroyed!');
        return;
      }
      if (m.stage === 0) {
        m.targetPos = { x: m.van.x, z: m.van.z };
        if (player.inVehicle === m.van) {
          m.stage = 1;
          this.policeMgr.setWantedLevel(player, 2, "ZINGERMAN'S HEIST ALARM");
        }
      } else if (m.stage === 1) {
        if (player.inVehicle !== m.van) {
          m.objective = "Get back inside the Zingerman's Reuben Van!";
          m.targetPos = { x: m.van.x, z: m.van.z };
        } else if (player.wantedLevel > 0) {
          m.objective = "Lose AAPD pursuit or visit Maize 'n' Spray (Main & Hoover)!";
          m.targetPos = { x: MAIZE_N_SPRAY.x, z: MAIZE_N_SPRAY.z };
        } else {
          m.stage = 2;
        }
      } else if (m.stage === 2) {
        const drop = { x: 56, z: 168 };
        m.objective = 'Deliver the Reubens behind the Michigan Law Quad!';
        m.targetPos = drop;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(drop.x, 0, drop.z);
        if (player.inVehicle === m.van && Math.hypot(player.x - drop.x, player.z - drop.z) < 6.5) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 2: Buckeye Sabotage
    else if (m.def.id === 'buckeye_sabotage') {
      const alive = m.rivals.filter((rv) => !rv.destroyed);
      const wrecked = m.rivals.length - alive.length;
      m.progress = (wrecked / m.rivals.length) * 100;
      m.objective = `WRECK all 3 fleeing Scarlet Rival GTs (${wrecked} / 3)!`;

      if (alive.length === 0) {
        this.completeMission(player);
        return;
      }
      // Point GPS to nearest surviving rival car
      alive.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
      m.targetPos = { x: alive[0].x, z: alive[0].z };
      this.objectiveBeacon.visible = false;
    }

    // Mission 3: Grand Theft Blue Bus
    else if (m.def.id === 'blue_bus_run') {
      const drivingBus = player.inVehicle && player.inVehicle.typeId === 'blue_bus';
      if (!drivingBus) {
        m.objective = 'Hijack or hop into ANY UM Blue Bus!';
        const anyBus = this.vehicleMgr.vehicles.find((v) => v.typeId === 'blue_bus' && !v.destroyed);
        if (anyBus) m.targetPos = { x: anyBus.x, z: anyBus.z };
        this.objectiveBeacon.visible = false;
      } else {
        if (m.stage === 0) {
          m.stage = 1;
          this.policeMgr.setWantedLevel(player, 2, 'STOLEN UM TRANSIT BUS');
          // Spawn waiting CS student passenger at Stop 1
          const s0 = m.stops[0];
          m.passenger = this.pedMgr.spawnPed(s0.x + 2.5, s0.z + 2.5, { role: 'hacker', missionTag: m.def.id });
          m.spawnedPeds.push(m.passenger);
        }
        const curStop = m.stops[m.stopIdx];
        m.objective = `Pick up stranded EECS students at ${curStop.label} (${m.stopIdx + 1}/3)!`;
        m.targetPos = curStop;
        m.progress = (m.stopIdx / m.stops.length) * 100;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(curStop.x, 0, curStop.z);

        if (Math.hypot(player.x - curStop.x, player.z - curStop.z) < 8.5 && Math.abs(player.inVehicle.speed) < 22) {
          this.audio.playDoor();
          this.cb.onToast(`Boarded students at ${curStop.label}!`);
          if (m.passenger) {
            this.pedMgr.group.remove(m.passenger.mesh);
            const idx = this.pedMgr.peds.indexOf(m.passenger);
            if (idx !== -1) this.pedMgr.peds.splice(idx, 1);
            m.passenger = null;
          }
          m.stopIdx++;
          if (m.stopIdx >= m.stops.length) {
            this.completeMission(player);
            return;
          } else {
            const nxt = m.stops[m.stopIdx];
            m.passenger = this.pedMgr.spawnPed(nxt.x + 2.5, nxt.z + 2.5, { role: 'hacker', missionTag: m.def.id });
            m.spawnedPeds.push(m.passenger);
          }
        }
      }
    }

    // Mission 4: Autograder Blackout (EECS Extraction)
    else if (m.def.id === 'eecs_extraction') {
      if (m.stage === 0) {
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.briefcasePos.x, 0, m.briefcasePos.z);
        if (Math.hypot(player.x - m.briefcasePos.x, player.z - m.briefcasePos.z) < 4.5) {
          m.stage = 1;
          this.briefcaseMesh.visible = false;
          this.policeMgr.setWantedLevel(player, 3, 'EECS SERVER BREACH — 3 STARS');
          this.audio.playCash();
          this.cb.onToast('Encrypted Autograder Server acquired! Escape to South U!');
        }
      } else if (m.stage === 1) {
        const drop = { x: 134, z: 114 };
        m.objective = "Escape across the Huron River & drop the server behind Rick's Cafe!";
        m.targetPos = drop;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(drop.x, 0, drop.z);
        if (Math.hypot(player.x - drop.x, player.z - drop.z) < 6.8) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 5: Turf War at The Big House (Finale)
    else if (m.def.id === 'big_house_finale') {
      if (m.limo.destroyed) {
        this.failMission('The Stadium VIP Limo blew up!');
        return;
      }
      if (m.stage === 0) {
        m.targetPos = { x: m.limo.x, z: m.limo.z };
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.limo.x, 0, m.limo.z);
        if (player.inVehicle === m.limo) {
          m.stage = 1;
          this.policeMgr.setWantedLevel(player, 4, 'STADIUM HEIST — SWAT DEPLOYED');
          this.policeMgr.lockWantedMin = 3;
          this.cb.onToast('Break out through the Stadium Tunnel & race to The Arb Overlook!');
        }
      } else if (m.stage === 1) {
        const arb = { x: 292, z: 45 };
        if (player.inVehicle !== m.limo) {
          m.objective = 'Get back inside the Stadium VIP Limo!';
          m.targetPos = { x: m.limo.x, z: m.limo.z };
        } else {
          m.objective = 'Survive SWAT pursuit & escape with the VIP Limo to The Arb Overlook!';
          m.targetPos = arb;
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(arb.x, 0, arb.z);
          if (Math.hypot(player.x - arb.x, player.z - arb.z) < 9.0) {
            this.completeMission(player);
            return;
          }
        }
      }
    }

    // Mission 6: North Campus Midnight Drop
    else if (m.def.id === 'north_campus_delivery') {
      if (m.van.destroyed) {
        this.failMission('The Midnight Delivery Van was destroyed!');
        return;
      }
      if (player.inVehicle !== m.van) {
        m.objective = 'Get inside the Midnight Delivery Van!';
        m.targetPos = { x: m.van.x, z: m.van.z };
        this.objectiveBeacon.visible = false;
      } else {
        const curStop = m.stops[m.stopIdx];
        m.objective = `Deliver late-night order to ${curStop.label} (${m.stopIdx + 1}/${m.stops.length})!`;
        m.targetPos = curStop;
        m.progress = (m.stopIdx / m.stops.length) * 100;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(curStop.x, 0, curStop.z);

        if (Math.hypot(player.x - curStop.x, player.z - curStop.z) < 8.5) {
          this.audio.playCash();
          this.cb.onToast(`Delivered at ${curStop.label}!`);
          m.stopIdx++;
          if (m.stopIdx >= m.stops.length) {
            this.completeMission(player);
            return;
          }
        }
      }
    }

    // Mission 7: State Street Getaway
    else if (m.def.id === 'state_street_getaway') {
      if (m.gt.destroyed) {
        this.failMission('The getaway Wolverine GT was destroyed!');
        return;
      }
      if (m.stage === 0) {
        m.targetPos = { x: m.gt.x, z: m.gt.z };
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.gt.x, 0, m.gt.z);
        if (player.inVehicle === m.gt) {
          m.stage = 1;
          this.policeMgr.setWantedLevel(player, 3, 'STATE STREET GETAWAY — 3 STARS');
          this.cb.onToast('Lose the heat or respray at Maize \'n\' Spray!');
        }
      } else if (m.stage === 1) {
        if (player.inVehicle !== m.gt) {
          m.objective = 'Get back inside the getaway Wolverine GT!';
          m.targetPos = { x: m.gt.x, z: m.gt.z };
        } else if (player.wantedLevel > 0) {
          m.objective = "Shake AAPD pursuit or visit Maize 'n' Spray (Main & Hoover)!";
          m.targetPos = { x: MAIZE_N_SPRAY.x, z: MAIZE_N_SPRAY.z };
        } else {
          m.stage = 2;
        }
      } else if (m.stage === 2) {
        const drop = { x: 0, z: 410 };
        m.objective = 'Deliver the clean GT to State St & Stadium Blvd!';
        m.targetPos = drop;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(drop.x, 0, drop.z);
        if (player.inVehicle === m.gt && Math.hypot(player.x - drop.x, player.z - drop.z) < 8.5) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 8: Arboretum Street Race
    else if (m.def.id === 'arboretum_street_race') {
      const cp = m.checkpoints[m.cpIdx];
      m.targetPos = cp;
      m.progress = (m.cpIdx / m.checkpoints.length) * 100;
      m.objective = `Checkpoint ${m.cpIdx + 1}/${m.checkpoints.length}: ${cp.label}`;
      this.objectiveBeacon.visible = true;
      this.objectiveBeacon.position.set(cp.x, 0, cp.z);

      if (Math.hypot(player.x - cp.x, player.z - cp.z) < 10.0) {
        this.audio.playCash();
        this.cb.onToast(`Checkpoint ${m.cpIdx + 1}/${m.checkpoints.length}: ${cp.label}`);
        m.cpIdx++;
        if (m.cpIdx >= m.checkpoints.length) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 9: Night Heist at Michigan Theater
    else if (m.def.id === 'michigan_theater_heist') {
      if (m.stage === 0) {
        m.targetPos = m.lootPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.lootPos.x, 0, m.lootPos.z);
        if (Math.hypot(player.x - m.lootPos.x, player.z - m.lootPos.z) < 4.5) {
          m.stage = 1;
          m.progress = 50;
          this.briefcaseMesh.visible = false;
          this.policeMgr.setWantedLevel(player, 3, 'MICHIGAN THEATER HEIST — 3 STARS');
          this.audio.playCash();
          this.cb.onToast('Vault reel grabbed! Lose the heat & reach the safehouse drop!');
        }
      } else if (m.stage === 1) {
        m.targetPos = m.dropPos;
        m.objective = 'Escape AAPD pursuit and reach the safehouse drop-off near Huron & Main!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
        if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 7.5) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 10: Undercover Buckeyes on Campus
    else if (m.def.id === 'buckeye_infiltrators') {
      const remaining = m.suspects.filter((s) => !s.neutralized);
      for (const s of remaining) {
        const p = s.ped;
        const dist = Math.hypot(player.x - p.x, player.z - p.z);
        if (p.alive === false || p.hp <= 0 || dist < 3.6) {
          s.neutralized = true;
          const idx = this.pedMgr.peds.indexOf(p);
          if (idx !== -1) {
            this.pedMgr.group.remove(p.mesh);
            this.pedMgr.peds.splice(idx, 1);
          }
          this.audio.playCash();
          this.cb.onToast(`Intercepted undercover Buckeye near ${s.label}!`);
          continue;
        }
        if (!s.spotted && dist < 16) {
          s.spotted = true;
          p.role = 'rival';
          p.state = 'flee';
          this.cb.onToast(`Spotted a Buckeye infiltrator near ${s.label}! Stop them!`);
        }
      }

      const stillLeft = m.suspects.filter((s) => !s.neutralized);
      const cleared = m.suspects.length - stillLeft.length;
      m.progress = (cleared / m.suspects.length) * 100;
      m.objective = `Intercept all undercover Buckeyes on Campus (${cleared} / ${m.suspects.length})!`;

      if (stillLeft.length === 0) {
        this.completeMission(player);
        return;
      }

      stillLeft.sort(
        (a, b) =>
          Math.hypot(a.ped.x - player.x, a.ped.z - player.z) -
          Math.hypot(b.ped.x - player.x, b.ped.z - player.z)
      );
      const nearest = stillLeft[0].ped;
      m.targetPos = { x: nearest.x, z: nearest.z };
      this.objectiveBeacon.visible = true;
      this.objectiveBeacon.position.set(nearest.x, 0, nearest.z);
    }

    // Mission 11: Briarwood Drift & Dash (South Side Chain #1)
    else if (m.def.id === 'briarwood_drift') {
      if (m.driftCar.destroyed) {
        this.failMission('Your drift car was wrecked!');
        return;
      }
      if (m.stage === 0) {
        m.targetPos = { x: m.driftCar.x, z: m.driftCar.z };
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.driftCar.x, 0, m.driftCar.z);
        if (player.inVehicle === m.driftCar) {
          m.stage = 1;
          this.cb.onToast('Hit the Briarwood ring road checkpoints — 2 laps!');
        }
      } else if (m.stage === 1) {
        const cp = m.checkpoints[m.cpIdx];
        m.targetPos = cp;
        m.progress = (m.cpIdx / m.checkpoints.length) * 100;
        m.objective = `Lap ${cp.lap}/2 • CP ${m.cpIdx + 1}/${m.checkpoints.length}: ${cp.label}`;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(cp.x, 0, cp.z);

        if (Math.hypot(player.x - cp.x, player.z - cp.z) < 11.5) {
          this.audio.playCash();
          m.cpIdx++;
          if (m.cpIdx >= m.checkpoints.length) {
            m.stage = 2;
            m.progress = 100;
            this.cb.onToast('Circuit clear! Escape east down Eisenhower Pkwy!');
          } else {
            const nxt = m.checkpoints[m.cpIdx];
            if (nxt.lap === 2 && !m.ambushTriggered) {
              m.ambushTriggered = true;
              this.policeMgr.setWantedLevel(player, 2, 'BRIARWOOD DRIFT AMBUSH — 2 STARS');
              this.cb.onToast('Final lap! AAPD ambush on the ring road!');
            } else {
              this.cb.onToast(`Checkpoint ${m.cpIdx}/${m.checkpoints.length} cleared!`);
            }
          }
        }
      } else if (m.stage === 2) {
        m.targetPos = m.dropPos;
        m.objective = 'Escape AAPD pursuit to the drop-off on E Eisenhower Pkwy!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
        if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 10.0) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 12: Costco Run Gone Wrong (South Side Chain #2)
    else if (m.def.id === 'costco_run') {
      if (m.van.destroyed) {
        this.failMission('The tailgate supply van was destroyed!');
        return;
      }
      const integrityPct = Math.max(0, Math.min(100, Math.round((m.van.hp / m.van.maxHp) * 100)));
      m.progress = integrityPct;
      if (m.stage === 0) {
        m.targetPos = { x: m.van.x, z: m.van.z };
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.van.x, 0, m.van.z);
        if (player.inVehicle === m.van) {
          m.stage = 1;
          this.policeMgr.setWantedLevel(player, 2, 'COSTCO TAILGATE HEIST — 2 STARS');
          this.cb.onToast('Supplies loaded! Haul the van north to Central Campus!');
        }
      } else if (m.stage === 1) {
        if (player.inVehicle !== m.van) {
          m.objective = `Get back in the Costco delivery van! (Cargo: ${integrityPct}%)`;
          m.targetPos = { x: m.van.x, z: m.van.z };
          this.objectiveBeacon.visible = false;
        } else {
          m.objective = `Deliver supplies to State & William (Cargo Integrity: ${integrityPct}%)`;
          m.targetPos = m.dropPos;
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
          if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 9.5) {
            const bonus = integrityPct >= 80 ? 1000 : integrityPct >= 50 ? 500 : 0;
            const bonusLabel = bonus > 0 ? `+$${bonus.toLocaleString()} Cargo Bonus (${integrityPct}%)` : '';
            this.completeMission(player, bonus, bonusLabel);
            return;
          }
        }
      }
    }

    // Mission 13: Sand Trap Sabotage (South Side Chain #4)
    else if (m.def.id === 'sand_trap_sabotage') {
      for (const c of m.cases) {
        if (c.collected) continue;
        c.mesh.rotation.y = t * 2.4;
        c.mesh.position.y = 1.0 + Math.sin(t * 2.8 + c.x) * 0.22;
        if (Math.hypot(player.x - c.x, player.z - c.z) < 6.5) {
          c.collected = true;
          c.mesh.visible = false;
          this.audio.playCash();
          this.cb.onToast(`Recovered Buckeye briefcase at ${c.label}!`);
        }
      }
      const left = m.cases.filter((c) => !c.collected);
      const got = m.cases.length - left.length;
      m.progress = (got / m.cases.length) * 100;
      m.objective = `Weave across UM Golf Course & grab all briefcases (${got} / ${m.cases.length})!`;

      if (left.length === 0) {
        this.completeMission(player);
        return;
      }
      left.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
      m.targetPos = { x: left[0].x, z: left[0].z };
      this.objectiveBeacon.visible = true;
      this.objectiveBeacon.position.set(left[0].x, 0, left[0].z);
    }

    // Mission 14: South U Late-Night Run (Heist Chain #4)
    else if (m.def.id === 'south_u_night_run') {
      if (m.van.destroyed) {
        this.failMission('The late-night delivery van was destroyed!');
        return;
      }
      if (player.inVehicle !== m.van) {
        m.objective = "Get inside the late-night delivery van outside Good Time Charley's!";
        m.targetPos = { x: m.van.x, z: m.van.z };
        this.objectiveBeacon.visible = false;
      } else {
        const curStop = m.stops[m.stopIdx];
        m.objective = `Hit ${curStop.label} before closing (${m.stopIdx + 1}/${m.stops.length})!`;
        m.targetPos = curStop;
        m.progress = (m.stopIdx / m.stops.length) * 100;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(curStop.x, 0, curStop.z);

        if (Math.hypot(player.x - curStop.x, player.z - curStop.z) < 9.0) {
          this.audio.playCash();
          this.cb.onToast(`Stop cleared: ${curStop.label}!`);
          m.stopIdx++;
          if (m.stopIdx === m.stops.length - 1 && !m.heatTriggered) {
            m.heatTriggered = true;
            this.policeMgr.setWantedLevel(player, 2, 'SOUTH U NOISE COMPLAINT — 2 STARS');
            this.cb.onToast('Final leg! Outrun AAPD to the Landmark South U podium!');
          }
          if (m.stopIdx >= m.stops.length) {
            this.completeMission(player);
            return;
          }
        }
      }
    }

    // Mission 15: Burns Park Getaway (South Side Chain #4)
    else if (m.def.id === 'burns_park_getaway') {
      if (m.getaway.destroyed) {
        this.failMission('Your getaway car was wrecked!');
        return;
      }
      const integrityPct = Math.max(0, Math.min(100, Math.round((m.getaway.hp / m.getaway.maxHp) * 100)));
      m.progress = integrityPct;
      if (player.inVehicle !== m.getaway) {
        m.objective = `Hop into the getaway Wolverine GT in Burns Park! (HP: ${integrityPct}%)`;
        m.targetPos = { x: m.getaway.x, z: m.getaway.z };
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.getaway.x, 0, m.getaway.z);
      } else {
        m.objective = `Evade AAPD through Burns Park to Hoover & Main! (HP: ${integrityPct}%)`;
        m.targetPos = m.dropPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
        if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 10.0) {
          const bonus = integrityPct >= 80 ? 1000 : integrityPct >= 50 ? 500 : 0;
          const bonusLabel = bonus > 0 ? `+$${bonus.toLocaleString()} Clean Getaway Bonus (${integrityPct}%)` : '';
          this.completeMission(player, bonus, bonusLabel);
          return;
        }
      }
    }

    // Mission 16: Aerial Recon: Over Ann Arbor (South Side Chain #5)
    else if (m.def.id === 'aerial_recon_a2') {
      const plane = player.inAircraft || player.aircraftMgr?.primaryPlane;
      if (m.stage >= 1 && (!plane || plane.destroyed)) {
        this.failMission('The Skyhawk crashed!');
        return;
      }

      // Gently pulse active aerial ring
      for (let i = 0; i < m.aerialRings.length; i++) {
        const ring = m.aerialRings[i];
        ring.mesh.visible = m.stage === 1 && i === m.ringIdx;
        if (ring.mesh.visible) {
          const pulse = 1 + Math.sin(t * 2.6) * 0.04;
          ring.mesh.scale.set(pulse, pulse, pulse);
        }
      }

      if (m.stage === 0) {
        this.objectiveBeacon.visible = false;
        const targetPlane = player.aircraftMgr?.primaryPlane;
        if (targetPlane) {
          m.targetPos = { x: targetPlane.x, z: targetPlane.z };
        }
        if (player.inAircraft) {
          m.stage = 1;
          m.progress = 0;
          this.cb.onToast('Take off East on Runway 06 & fly through all 4 skyline rings!');
        }
      } else if (m.stage === 1) {
        const curRing = m.aerialRings[m.ringIdx];
        m.targetPos = { x: curRing.x, z: curRing.z };
        m.progress = (m.ringIdx / m.aerialRings.length) * 80;
        m.objective = `Fly through Ring ${m.ringIdx + 1}/${m.aerialRings.length}: ${curRing.label} (ALT ${Math.round(curRing.y * 3.28)} FT)`;
        this.objectiveBeacon.visible = false;

        if (player.inAircraft) {
          const horiz = Math.hypot(player.inAircraft.x - curRing.x, player.inAircraft.z - curRing.z);
          const vert = Math.abs(player.inAircraft.y - curRing.y);
          const dist3d = Math.hypot(horiz, vert);
          if (dist3d < 28 || (horiz < 24 && vert < 20)) {
            curRing.cleared = true;
            curRing.mesh.visible = false;
            this.audio.playCash();
            m.ringIdx++;
            if (m.ringIdx >= m.aerialRings.length) {
              m.stage = 2;
              m.progress = 85;
              this.cb.onToast('All skyline rings cleared! Return & land cleanly on ARB Runway 06/24!');
            } else {
              this.cb.onToast(`Ring ${m.ringIdx}/${m.aerialRings.length} cleared! Next: ${m.aerialRings[m.ringIdx].label}`);
            }
          }
        } else {
          m.objective = `Re-board the Skyhawk to reach ${curRing.label}!`;
        }
      } else if (m.stage === 2) {
        m.targetPos = m.runwayTarget;
        m.objective = 'Return to ARB Airport & land cleanly on Runway 06/24!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.runwayTarget.x, 0, m.runwayTarget.z);
        if (player.inAircraft) {
          const p = player.inAircraft;
          const onRunway = !p.isAirborne && isOnArbAirfieldPavement(p.x, p.z) === 'runway';
          if (onRunway && Math.abs(p.speed) < 12) {
            const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100)));
            const bonus = hpPct >= 80 ? 1500 : 0;
            const bonusLabel = bonus > 0 ? `+$${bonus.toLocaleString()} Smooth Landing Bonus` : '';
            this.completeMission(player, bonus, bonusLabel);
            return;
          }
        }
      }
    }

    // Mission 17: Bowling Alley Takedown (South Side Chain #2)
    else if (m.def.id === 'bowling_takedown') {
      if (m.bagMesh && m.bagMesh.visible) {
        for (const sp of m.bagMesh.userData.spinParts || []) {
          sp.rotation.y = t * 2.2;
          sp.position.y = 0.85 + Math.sin(t * 2.6) * 0.16;
        }
      }
      if (m.stage === 0) {
        const aliveCrew = m.crew.filter((p) => !p.dead && p.hp > 0);
        const down = m.crew.length - aliveCrew.length;
        m.progress = (down / m.crew.length) * 45;
        m.objective = `Take down the rival Buckeye crew in the Revel & Roll lot (${down} / ${m.crew.length})!`;
        if (aliveCrew.length === 0) {
          m.stage = 1;
          m.progress = 50;
          m.objective = 'Grab the Buckeye duffel bag in the Revel & Roll lot!';
          m.targetPos = m.bagPos;
          this.gpsTimer = 0;
          this.cb.onToast('Crew neutralized! Grab the duffel bag before AAPD rolls up!');
        } else {
          aliveCrew.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
          m.targetPos = { x: aliveCrew[0].x, z: aliveCrew[0].z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(aliveCrew[0].x, 0, aliveCrew[0].z);
        }
      } else if (m.stage === 1) {
        m.objective = 'Grab the Buckeye duffel bag in the Revel & Roll lot!';
        m.targetPos = m.bagPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.bagPos.x, 0, m.bagPos.z);
        if (Math.hypot(player.x - m.bagPos.x, player.z - m.bagPos.z) < 4.8) {
          m.stage = 2;
          m.progress = 75;
          m.objective = 'Escape AAPD pursuit down Eisenhower Pkwy to the drop-off!';
          m.targetPos = m.dropPos;
          this.gpsTimer = 0;
          if (m.bagMesh) m.bagMesh.visible = false;
          this.audio.playCash();
          this.policeMgr.setWantedLevel(player, 2, 'REVEL & ROLL TAKEDOWN — 2 STARS');
          this.cb.onToast('Duffel bag secured! Blast west down Eisenhower Pkwy to the drop-off!');
        }
      } else if (m.stage === 2) {
        m.objective = 'Escape AAPD pursuit down Eisenhower Pkwy to the drop-off!';
        m.targetPos = m.dropPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
        if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 10.0) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 18: Buhr Park Sled-Hill Stunt Run (South Side Chain #5)
    else if (m.def.id === 'buhr_stunt_run') {
      if (m.stuntCar && m.stuntCar.destroyed) {
        this.failMission('Your stunt car was wrecked!');
        return;
      }
      if (m.stage === 0) {
        m.targetPos = { x: m.stuntCar.x, z: m.stuntCar.z };
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.stuntCar.x, 0, m.stuntCar.z);
        if (player.inVehicle) {
          m.stage = 1;
          const cp0 = m.checkpoints[0];
          m.targetPos = { x: cp0.x, z: cp0.z };
          m.objective = `Checkpoint 1/${m.checkpoints.length}: ${cp0.label}`;
          this.gpsTimer = 0;
          this.cb.onToast('Charge across Buhr Park, crest the Sled Hill & tear north through Burns Park!');
        }
      } else if (m.stage === 1) {
        const cp = m.checkpoints[m.cpIdx];
        m.targetPos = { x: cp.x, z: cp.z };
        m.progress = (m.cpIdx / m.checkpoints.length) * 100;
        m.objective = `Checkpoint ${m.cpIdx + 1}/${m.checkpoints.length}: ${cp.label}`;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(cp.x, cp.y || 0, cp.z);

        if (player.inVehicle && Math.hypot(player.x - cp.x, player.z - cp.z) < 11.5) {
          this.audio.playCash();
          m.cpIdx++;
          if (m.cpIdx >= m.checkpoints.length) {
            const timeBonus = m.timer >= 30 ? 800 : m.timer >= 15 ? 400 : 0;
            const bonusLabel = timeBonus > 0 ? `+$${timeBonus.toLocaleString()} Speed Run Bonus` : '';
            this.completeMission(player, timeBonus, bonusLabel);
            return;
          }
          const nxt = m.checkpoints[m.cpIdx];
          this.cb.onToast(`Checkpoint ${m.cpIdx}/${m.checkpoints.length} cleared! Next: ${nxt.label}`);
        } else if (!player.inVehicle) {
          m.objective = `Get back in a vehicle to hit ${cp.label}!`;
        }
      }
    }

    // Mission 19: Penthouse Express (South Side Chain #7 — South Side -> North Campus)
    else if (m.def.id === 'penthouse_express') {
      if (m.vipCar.destroyed) {
        this.failMission('The VIP sports car was wrecked!');
        return;
      }
      const integrityPct = Math.max(0, Math.min(100, Math.round((m.vipCar.hp / m.vipCar.maxHp) * 100)));
      m.progress = integrityPct;
      if (m.stage === 0) {
        m.targetPos = { x: m.vipCar.x, z: m.vipCar.z };
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.vipCar.x, 0, m.vipCar.z);
        if (player.inVehicle === m.vipCar) {
          m.stage = 1;
          m.objective = `Deliver VIP GT to Huron Towers Garage (Integrity: ${integrityPct}%)`;
          m.targetPos = m.dropPos;
          this.gpsTimer = 0;
          this.policeMgr.setWantedLevel(player, 2, 'KENSINGTON VIP CARJACK — 2 STARS');
          this.cb.onToast('VIP GT stolen! Keep it clean & deliver it to the Huron Towers Garage on North Campus!');
        }
      } else if (m.stage === 1) {
        if (player.inVehicle !== m.vipCar) {
          m.objective = `Get back inside the VIP sports car! (Integrity: ${integrityPct}%)`;
          m.targetPos = { x: m.vipCar.x, z: m.vipCar.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.vipCar.x, 0, m.vipCar.z);
        } else {
          m.objective = `Deliver VIP GT to Huron Towers Garage (Integrity: ${integrityPct}%)`;
          m.targetPos = m.dropPos;
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
          if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 8.5) {
            const bonus = integrityPct >= 90 ? 1800 : integrityPct >= 75 ? 1000 : integrityPct >= 50 ? 500 : 0;
            const bonusLabel = bonus > 0 ? `+$${bonus.toLocaleString()} Clean Delivery Bonus (${integrityPct}%)` : '';
            this.completeMission(player, bonus, bonusLabel);
            return;
          }
        }
      }
    }

    // Mission 20: Recital Sabotage (Campus Chain #5 — North Campus)
    else if (m.def.id === 'recital_sabotage') {
      if (m.stage === 0) {
        const thief = m.thief;
        const dist = Math.hypot(player.x - thief.x, player.z - thief.z);
        if (thief.dead || thief.hp <= 0 || dist < 4.2) {
          const idx = this.pedMgr.peds.indexOf(thief);
          if (idx !== -1) {
            this.pedMgr.group.remove(thief.mesh);
            this.pedMgr.peds.splice(idx, 1);
          }
          m.stage = 1;
          m.progress = 55;
          m.objective = 'Return the stolen sheet music & trophy to the School of Music entrance!';
          m.targetPos = m.returnPos;
          this.gpsTimer = 0;
          this.audio.playCash();
          this.cb.onToast('Stolen score & trophy recovered! Return to Earl V. Moore School of Music!');
        } else {
          m.progress = Math.max(0, Math.min(45, Math.round((1 - Math.min(1, dist / 90)) * 45)));
          m.objective = 'Intercept the fleeing thief around the Music Pond & Bursley Hall!';
          m.targetPos = { x: thief.x, z: thief.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(thief.x, 0, thief.z);
        }
      } else if (m.stage === 1) {
        m.objective = 'Return the stolen sheet music & trophy to the School of Music entrance!';
        m.targetPos = m.returnPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.returnPos.x, 0, m.returnPos.z);
        if (Math.hypot(player.x - m.returnPos.x, player.z - m.returnPos.z) < 6.5) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 21: Quad Chaos (Campus Chain #6 — North Campus Quad / Gerstacker Grove)
    else if (m.def.id === 'quad_chaos') {
      for (const part of m.parts) {
        if (part.collected) continue;
        for (const sp of part.mesh.userData.spinParts || []) {
          sp.rotation.y = t * 2.5;
          sp.position.y = 0.95 + Math.sin(t * 2.8 + part.x) * 0.18;
        }
        if (Math.hypot(player.x - part.x, player.z - part.z) < 4.8) {
          part.collected = true;
          part.mesh.visible = false;
          this.audio.playCash();
          this.cb.onToast(`Recovered drone part near ${part.label}!`);
          if (!m.heatTriggered) {
            m.heatTriggered = true;
            this.policeMgr.setWantedLevel(player, 1, 'QUAD SECURITY ALERT — 1 STAR');
          }
        }
      }
      const left = m.parts.filter((p) => !p.collected);
      const got = m.parts.length - left.length;
      m.progress = (got / m.parts.length) * 100;
      m.objective = `Collect scattered drone parts on Gerstacker Grove (${got} / ${m.parts.length})!`;

      if (left.length === 0) {
        this.completeMission(player);
        return;
      }
      left.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
      m.targetPos = { x: left[0].x, z: left[0].z };
      this.objectiveBeacon.visible = true;
      this.objectiveBeacon.position.set(left[0].x, 0, left[0].z);
    }

    // Mission 22: Clubhouse Cup Sprint (South Side Chain #5 — UM Golf Course)
    else if (m.def.id === 'clubhouse_cup_run') {
      if (m.waterPenaltyCd > 0) {
        m.waterPenaltyCd = Math.max(0, m.waterPenaltyCd - dt);
      }
      // Penalize splashing into either UM Golf Course water hazard pond
      if (getOffroadSurfaceAt(player.x, player.z) === 'water_hazard' && m.waterPenaltyCd <= 0) {
        m.waterPenaltyCd = 3.5;
        m.waterHits++;
        m.timer = Math.max(0.1, m.timer - 4.0);
        this.audio.playCurbThump?.(0.5);
        this.cb.onToast('WATER HAZARD! -4s penalty — steer clear of the golf ponds!', 'danger');
      }

      const cp = m.checkpoints[m.cpIdx];
      m.targetPos = { x: cp.x, z: cp.z };
      m.progress = (m.cpIdx / m.checkpoints.length) * 100;
      m.objective = `Flagstick ${m.cpIdx + 1}/${m.checkpoints.length}: ${cp.label} (Avoid ponds!)`;
      this.objectiveBeacon.visible = true;
      this.objectiveBeacon.position.set(cp.x, 0, cp.z);

      if (m.flagMesh) {
        m.flagMesh.position.set(cp.x, 0, cp.z);
        if (m.flagMesh.userData.flagPivot) {
          m.flagMesh.userData.flagPivot.rotation.y = t * 2.2;
        }
        if (m.flagMesh.userData.ring) {
          const pulse = 1 + Math.sin(t * 3.2) * 0.08;
          m.flagMesh.userData.ring.scale.set(pulse, pulse, 1);
        }
      }

      if (Math.hypot(player.x - cp.x, player.z - cp.z) < 9.5) {
        this.audio.playCash();
        m.cpIdx++;
        if (m.cpIdx >= m.checkpoints.length) {
          const speedBonus = m.timer >= 35 ? 1400 : m.timer >= 20 ? 700 : m.timer >= 10 ? 350 : 0;
          const dryTag = m.waterHits === 0 ? ' • Clean Card' : '';
          const bonusLabel = speedBonus > 0
            ? `+$${speedBonus.toLocaleString()} Speed Bonus${dryTag}`
            : (m.waterHits === 0 ? 'Clean Card' : '');
          this.completeMission(player, speedBonus, bonusLabel);
          return;
        }
        const nxt = m.checkpoints[m.cpIdx];
        this.cb.onToast(`Flagstick ${m.cpIdx}/${m.checkpoints.length} cleared! Next: ${nxt.label}`);
      }
    }

    // Mission 23: Rooftop Sky Run (Campus Chain #7 — Central Campus Jetpack Aerial)
    else if (m.def.id === 'rooftop_sky_run') {
      const jpMgr = m.jetpackMgr || player.jetpackMgr || null;

      // Animate & show only the currently active skyline ring
      for (let i = 0; i < m.aerialRings.length; i++) {
        const ring = m.aerialRings[i];
        ring.mesh.visible = m.stage === 1 && player.hasJetpack && i === m.ringIdx;
        if (ring.mesh.visible) {
          const pulse = 1 + Math.sin(t * 2.8) * 0.05;
          ring.mesh.scale.set(pulse, pulse, pulse);
        }
      }

      if (m.stage === 0) {
        if (player.hasJetpack) {
          m.stage = 1;
          m.progress = 0;
          this.objectiveBeacon.visible = false;
          const r0 = m.aerialRings[0];
          m.targetPos = { x: r0.x, z: r0.z };
          m.objective = `Fly through Beacon 1/${m.aerialRings.length}: ${r0.label} (ALT ${Math.round(r0.y * 3.28)} FT)`;
          this.cb.onToast('Airborne! Hold [Space] to climb & [Shift] to boost through all 6 skyline beacons!');
        } else {
          // Guarantee zero soft-lock if pickup was missing
          if (jpMgr && !jpMgr.missionPickup && !jpMgr.droppedPickup) {
            jpMgr.spawnMissionPickup(m.jetpackPos.x, m.jetpackPos.z, {
              id: 'rooftop_sky_run_jetpack',
              label: 'Central Campus Prototype Jetpack',
            });
          }
          const pickup = jpMgr?.missionPickup || jpMgr?.droppedPickup || m.jetpackPos;
          m.targetPos = { x: pickup.x, z: pickup.z };
          m.objective = 'Equip the prototype jetpack on The Diag Plaza!';
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(pickup.x, 0, pickup.z);
        }
      } else if (m.stage === 1) {
        if (!player.hasJetpack) {
          if (jpMgr && !jpMgr.droppedPickup && !jpMgr.missionPickup) {
            jpMgr.spawnMissionPickup(m.jetpackPos.x, m.jetpackPos.z, {
              id: 'rooftop_sky_run_jetpack',
              label: 'Central Campus Prototype Jetpack',
            });
          }
          const pickup = jpMgr?.droppedPickup || jpMgr?.missionPickup || m.jetpackPos;
          m.targetPos = { x: pickup.x, z: pickup.z };
          m.objective = 'Re-equip your jetpack to continue the Rooftop Sky Run!';
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(pickup.x, 0, pickup.z);
        } else {
          const curRing = m.aerialRings[m.ringIdx];
          m.targetPos = { x: curRing.x, z: curRing.z };
          m.progress = (m.ringIdx / m.aerialRings.length) * 85;
          m.objective = `Beacon ${m.ringIdx + 1}/${m.aerialRings.length}: ${curRing.label} (ALT ${Math.round(curRing.y * 3.28)} FT)`;
          this.objectiveBeacon.visible = false;

          const horiz = Math.hypot(player.x - curRing.x, player.z - curRing.z);
          const vert = Math.abs((player.y || 0) - curRing.y);
          const dist3d = Math.hypot(horiz, vert);
          if (dist3d < 11.5 || (horiz < 10.0 && vert < 9.0)) {
            curRing.cleared = true;
            curRing.mesh.visible = false;
            this.audio.playCash();
            m.ringIdx++;
            if (m.ringIdx >= m.aerialRings.length) {
              m.stage = 2;
              m.progress = 90;
              this.cb.onToast('All 6 skyline beacons cleared! Touch down safely on The Diag finish pad!');
            } else {
              const nxt = m.aerialRings[m.ringIdx];
              this.cb.onToast(`Beacon ${m.ringIdx}/${m.aerialRings.length} cleared! Next: ${nxt.label}`);
            }
          }
        }
      } else if (m.stage === 2) {
        const pad = m.landingPad;
        m.targetPos = { x: pad.x, z: pad.z };
        m.objective = 'Land safely on The Diag Finish Pad!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(pad.x, 0, pad.z);

        const horiz = Math.hypot(player.x - pad.x, player.z - pad.z);
        const groundY = getSurfaceElevation(player.x, player.z);
        const safelyGrounded = !player.inVehicle && !player.inAircraft && !player.jetpackAirborne && (player.y || 0) <= groundY + 1.25;
        if (horiz < 7.5 && safelyGrounded) {
          const speedBonus = m.timer >= 60 ? 1500 : m.timer >= 35 ? 750 : 0;
          const bonusLabel = speedBonus > 0 ? `+$${speedBonus.toLocaleString()} Sky Ace Bonus` : '';
          this.completeMission(player, speedBonus, bonusLabel);
          return;
        }
      }
    }

    // Mission 24: Autonomous Hijack (Campus Chain #8 — Mcity & UMTRI)
    else if (m.def.id === 'mcity_autonomous_hijack') {
      if (m.suv.destroyed) {
        this.failMission('The prototype Autonomous Test SUV was destroyed!');
        return;
      }
      if (m.lidarSpinner) {
        m.lidarSpinner.rotation.y = t * 9.5;
      }
      const integrityPct = Math.max(0, Math.min(100, Math.round((m.suv.hp / m.suv.maxHp) * 100)));

      if (m.stage === 0) {
        m.targetPos = { x: m.suv.x, z: m.suv.z };
        m.objective = 'Enter Mcity & steal the prototype Autonomous Test SUV!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.suv.x, 0, m.suv.z);
        if (player.inVehicle === m.suv) {
          m.stage = 1;
          const cp0 = m.checkpoints[0];
          m.targetPos = { x: cp0.x, z: cp0.z };
          m.objective = `Mcity Lap 1/${m.checkpoints.length}: ${cp0.label}`;
          this.gpsTimer = 0;
          this.cb.onToast('LiDAR online! Tear through Mcity: Roundabout, Mock Railroad & Highway Curve!');
        }
      } else if (m.stage === 1) {
        if (player.inVehicle !== m.suv) {
          m.objective = 'Get back inside the Mcity Autonomous Test SUV!';
          m.targetPos = { x: m.suv.x, z: m.suv.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.suv.x, 0, m.suv.z);
        } else {
          const cp = m.checkpoints[m.cpIdx];
          m.targetPos = { x: cp.x, z: cp.z };
          m.progress = (m.cpIdx / (m.checkpoints.length + 2)) * 100;
          m.objective = `Mcity Lap ${m.cpIdx + 1}/${m.checkpoints.length}: ${cp.label}`;
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(cp.x, 0, cp.z);

          if (Math.hypot(player.x - cp.x, player.z - cp.z) < 11.5) {
            this.audio.playCash();
            m.cpIdx++;
            if (m.cpIdx >= m.checkpoints.length) {
              m.stage = 2;
              m.progress = 70;
              this.policeMgr.setWantedLevel(player, 2, 'MCITY PROTOTYPE THEFT — 2 STARS');
              m.targetPos = m.umtriPoint;
              this.gpsTimer = 0;
              this.cb.onToast('Mcity telemetry tripped! Blast past UMTRI on Baxter Rd & shake the 2-star pursuit!');
            } else {
              const nxt = m.checkpoints[m.cpIdx];
              this.cb.onToast(`Mcity CP ${m.cpIdx}/${m.checkpoints.length} cleared! Next: ${nxt.label}`);
            }
          }
        }
      } else if (m.stage === 2) {
        if (player.inVehicle !== m.suv) {
          m.objective = 'Get back inside the Mcity Autonomous Test SUV!';
          m.targetPos = { x: m.suv.x, z: m.suv.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.suv.x, 0, m.suv.z);
        } else {
          m.targetPos = m.umtriPoint;
          m.progress = 75;
          m.objective = 'Escape west past UMTRI (2901 Baxter Rd) with the prototype SUV!';
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.umtriPoint.x, 0, m.umtriPoint.z);
          if (Math.hypot(player.x - m.umtriPoint.x, player.z - m.umtriPoint.z) < 14.0) {
            m.stage = 3;
            m.progress = 85;
            this.audio.playCash();
            this.gpsTimer = 0;
            this.cb.onToast('Past UMTRI! Lose the 2-star wanted level & deliver the SUV to Huron Towers Garage!');
          }
        }
      } else if (m.stage === 3) {
        if (player.inVehicle !== m.suv) {
          m.objective = 'Get back inside the Mcity Autonomous Test SUV!';
          m.targetPos = { x: m.suv.x, z: m.suv.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.suv.x, 0, m.suv.z);
        } else if (player.wantedLevel > 0) {
          m.objective = "Shake AAPD 2-star pursuit before delivering to Huron Towers Garage!";
          m.targetPos = { x: m.dropPos.x, z: m.dropPos.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
        } else {
          m.objective = `Deliver the clean Mcity SUV to ${m.dropPos.label} (Chassis: ${integrityPct}%)`;
          m.targetPos = { x: m.dropPos.x, z: m.dropPos.z };
          m.progress = 95;
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
          if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 9.0) {
            const bonus = integrityPct >= 85 ? 1200 : integrityPct >= 65 ? 600 : 0;
            const bonusLabel = bonus > 0 ? `+$${bonus.toLocaleString()} Pristine LiDAR Bonus (${integrityPct}%)` : '';
            this.completeMission(player, bonus, bonusLabel);
            return;
          }
        }
      }
    }

    // Mission 25: Plymouth Rd Takeout Dash (Campus Chain #9 — Plymouth Rd & Northwood I–V)
    else if (m.def.id === 'plymouth_takeout_dash') {
      if (m.car.destroyed) {
        this.failMission('The Takeout Express hatchback was wrecked!');
        return;
      }
      const foodIntegrity = Math.max(0, Math.min(100, Math.round((m.car.hp / m.car.maxHp) * 100)));

      if (m.stage === 0) {
        m.targetPos = { x: m.car.x, z: m.car.z };
        m.objective = 'Hop into the Takeout Express Hatch at Lucky Kitchen & No Thai!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.car.x, 0, m.car.z);
        if (player.inVehicle === m.car) {
          m.stage = 1;
          const s0 = m.stops[0];
          m.targetPos = { x: s0.x, z: s0.z };
          this.gpsTimer = 0;
          this.cb.onToast(`Delivery 1/${m.stops.length}: Head east to ${s0.label}!`);
        }
      } else if (m.stage === 1) {
        if (player.inVehicle !== m.car) {
          m.objective = `Get back in the Takeout Express Hatch! (Food Integrity: ${foodIntegrity}%)`;
          m.targetPos = { x: m.car.x, z: m.car.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.car.x, 0, m.car.z);
        } else {
          const curStop = m.stops[m.stopIdx];
          m.targetPos = { x: curStop.x, z: curStop.z };
          m.progress = (m.stopIdx / m.stops.length) * 100;
          m.objective = `Stop ${m.stopIdx + 1}/${m.stops.length}: ${curStop.label} (Food: ${foodIntegrity}%)`;
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(curStop.x, 0, curStop.z);

          if (Math.hypot(player.x - curStop.x, player.z - curStop.z) < 9.5) {
            this.audio.playCash();
            this.cb.onToast(`Delivered takeout at ${curStop.label}!`);
            m.stopIdx++;
            this.gpsTimer = 0;
            if (m.stopIdx >= m.stops.length) {
              const tipBonus = foodIntegrity >= 90 ? 1200 : foodIntegrity >= 75 ? 700 : foodIntegrity >= 55 ? 350 : 0;
              const bonusLabel = tipBonus > 0 ? `+$${tipBonus.toLocaleString()} Food Integrity Tip (${foodIntegrity}%)` : '';
              this.completeMission(player, tipBonus, bonusLabel);
              return;
            }
          }
        }
      }
    }

    // Mission 26: DoubleTree Valet Sting (Campus Chain #10 — DoubleTree & Westbound Plymouth Rd)
    else if (m.def.id === 'doubletree_valet_sting') {
      if (m.stage === 0) {
        const courier = m.courier;
        const dist = Math.hypot(player.x - courier.x, player.z - courier.z);
        if (courier.dead || courier.hp <= 0 || dist < 4.4) {
          const idx = this.pedMgr.peds.indexOf(courier);
          if (idx !== -1) {
            this.pedMgr.group.remove(courier.mesh);
            this.pedMgr.peds.splice(idx, 1);
          }
          m.stage = 1;
          m.progress = 50;
          m.targetPos = m.dropPos;
          this.gpsTimer = 0;
          this.audio.playCash();
          this.policeMgr.setWantedLevel(player, 3, 'DOUBLETREE VALET STING — 3 STARS');
          this.cb.onToast('Briefcase seized! Race west down Plymouth Rd — dodge potholes & AAPD!');
        } else {
          m.progress = Math.max(0, Math.min(45, Math.round((1 - Math.min(1, dist / 65)) * 45)));
          m.objective = 'Intercept the rival courier at the DoubleTree valet loop & grab the briefcase!';
          m.targetPos = { x: courier.x, z: courier.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(courier.x, 0, courier.z);
        }
      } else if (m.stage === 1) {
        m.objective = `Race west down Plymouth Rd to ${m.dropPos.label} (Dodge potholes & AAPD!)`;
        m.targetPos = m.dropPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
        if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 9.5) {
          const speedBonus = m.timer >= 45 ? 1000 : m.timer >= 20 ? 500 : 0;
          const bonusLabel = speedBonus > 0 ? `+$${speedBonus.toLocaleString()} Plymouth Express Bonus` : '';
          this.completeMission(player, speedBonus, bonusLabel);
          return;
        }
      }
    }

    // Mission 27: Broadway Midnight Pickup (Heist Chain #5 — Information Entropy -> Beekman on Broadway)
    else if (m.def.id === 'broadway_midnight_pickup') {
      if (m.stage === 0) {
        m.targetPos = m.pickupPos;
        m.objective = 'Grab the midnight pickup outside Information Entropy!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.pickupPos.x, 0, m.pickupPos.z);
        if (Math.hypot(player.x - m.pickupPos.x, player.z - m.pickupPos.z) < 4.5) {
          m.stage = 1;
          m.progress = 35;
          this.briefcaseMesh.visible = false;
          this.audio.playCash();
          this.policeMgr.setWantedLevel(player, 2, 'BROADWAY MIDNIGHT PICKUP — 2 STARS');
          this.gpsTimer = 0;
          this.cb.onToast('Pickup secured! Weave through Broadway & Wall St to shake the 2-star heat!');
        }
      } else if (m.stage === 1) {
        if (player.wantedLevel > 0) {
          m.progress = 55;
          m.objective = 'Weave through Broadway & Wall St to shake AAPD 2-star heat!';
          m.targetPos = { x: m.dropPos.x, z: m.dropPos.z };
          this.objectiveBeacon.visible = false;
        } else {
          m.stage = 2;
          m.progress = 75;
          this.gpsTimer = 0;
          this.cb.onToast('Heat lost! Deliver the package to the Beekman on Broadway luxury lobby!');
        }
      } else if (m.stage === 2) {
        if (player.wantedLevel > 0) {
          m.stage = 1;
        } else {
          m.objective = `Deliver the midnight pickup to ${m.dropPos.label}!`;
          m.targetPos = { x: m.dropPos.x, z: m.dropPos.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
          if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 7.5) {
            const speedBonus = m.timer >= 55 ? 800 : m.timer >= 25 ? 400 : 0;
            const bonusLabel = speedBonus > 0 ? `+$${speedBonus.toLocaleString()} Smooth Drop Bonus` : '';
            this.completeMission(player, speedBonus, bonusLabel);
            return;
          }
        }
      }
    }

    // Mission 28: NCRB Court Takedown (Campus Chain #11 — NCRB Outdoor Courts & Bursley)
    else if (m.def.id === 'ncrb_court_takedown') {
      if (m.bagMesh && m.bagMesh.visible) {
        for (const sp of m.bagMesh.userData.spinParts || []) {
          sp.rotation.y = t * 2.2;
          sp.position.y = 0.85 + Math.sin(t * 2.6) * 0.16;
        }
      }
      if (m.stage === 0) {
        // Allow close-range tackle interception of the fleeing runner on foot or by vehicle
        for (const member of m.crew) {
          if (member.dead || member.hp <= 0) continue;
          const dist = Math.hypot(player.x - member.x, player.z - member.z);
          if (member === m.runner && dist < 3.8) {
            member.dead = true;
            member.hp = 0;
            const idx = this.pedMgr.peds.indexOf(member);
            if (idx !== -1) {
              this.pedMgr.group.remove(member.mesh);
              this.pedMgr.peds.splice(idx, 1);
            }
            this.audio.playCash();
            this.cb.onToast('Tackled the Buckeye gear runner!');
          }
        }

        const aliveCrew = m.crew.filter((p) => !p.dead && p.hp > 0);
        const down = m.crew.length - aliveCrew.length;
        m.progress = (down / m.crew.length) * 55;
        m.objective = `Intercept the rival Buckeye crew across NCRB courts & Bursley (${down} / ${m.crew.length})!`;

        if (aliveCrew.length === 0) {
          m.gearPos = { x: m.runner.x, z: m.runner.z };
          if (Math.hypot(player.x - m.gearPos.x, player.z - m.gearPos.z) < 5.0) {
            m.stage = 2;
            m.progress = 75;
            this.audio.playCash();
            this.gpsTimer = 0;
            this.cb.onToast('Stolen gear recovered! Return it to the NCRB lobby entrance!');
          } else {
            m.stage = 1;
            m.progress = 60;
            if (m.bagMesh) {
              m.bagMesh.position.set(m.gearPos.x, 0, m.gearPos.z);
              m.bagMesh.visible = true;
            }
            this.gpsTimer = 0;
            this.cb.onToast('Crew neutralized! Recover the dropped gear bag!');
          }
        } else {
          aliveCrew.sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
          m.targetPos = { x: aliveCrew[0].x, z: aliveCrew[0].z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(aliveCrew[0].x, 0, aliveCrew[0].z);
        }
      } else if (m.stage === 1) {
        m.objective = 'Recover the stolen NCRB gear bag!';
        m.targetPos = m.gearPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.gearPos.x, 0, m.gearPos.z);
        if (Math.hypot(player.x - m.gearPos.x, player.z - m.gearPos.z) < 4.8) {
          m.stage = 2;
          m.progress = 75;
          if (m.bagMesh) m.bagMesh.visible = false;
          this.audio.playCash();
          this.gpsTimer = 0;
          this.cb.onToast('Stolen gear secured! Return it to the NCRB lobby entrance!');
        }
      } else if (m.stage === 2) {
        m.objective = `Return the stolen gear to the ${m.returnPos.label}!`;
        m.targetPos = m.returnPos;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.returnPos.x, 0, m.returnPos.z);
        if (Math.hypot(player.x - m.returnPos.x, player.z - m.returnPos.z) < 6.8) {
          this.completeMission(player);
          return;
        }
      }
    }

    // Mission 29: Argo Rapid Escape (Campus Chain #12 — Huron River Inner-Tube Escape)
    else if (m.def.id === 'argo_rapid_escape') {
      const riverMgr = m.huronRiverMgr || player.huronRiverMgr || null;
      if (m.stage === 0) {
        m.targetPos = m.launchPos;
        m.objective = player.inVehicle
          ? 'Exit your vehicle and hop into an inner tube at the Argo launch ramp [E]!'
          : 'Hop into a Huron River inner tube at the Argo Canoe Livery launch ramp [E]!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(
          m.launchPos.x,
          getSurfaceElevation(m.launchPos.x, m.launchPos.z),
          m.launchPos.z
        );
        if (player.isTubing) {
          if (riverMgr) riverMgr.awardedArbBonus = true;
          m.stage = 1;
          m.progress = 5;
          this.audio.playCash();
          this.cb.onToast('Launched into the Huron River! Dodge boulders & float past the bridges to Arb Beach!');
        }
      } else if (m.stage === 1) {
        if (riverMgr) riverMgr.awardedArbBonus = true;
        const startX = ARGO_LIVERY_POS.waterLaunchX;
        const endX = m.takeoutPos.x;
        const pct = Math.max(0, Math.min(99, Math.round(((player.x - startX) / (endX - startX)) * 100)));
        m.progress = pct;
        m.targetPos = m.takeoutPos;
        m.objective = player.isTubing
          ? `Float downstream past the bridges to Nichols Arboretum Takeout Beach (${pct}%)!`
          : `Reach Nichols Arboretum Takeout Beach before time runs out (${pct}%)!`;
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(
          m.takeoutPos.x,
          getSurfaceElevation(m.takeoutPos.x, m.takeoutPos.z),
          m.takeoutPos.z
        );

        const distBeach = Math.hypot(player.x - m.takeoutPos.x, player.z - m.takeoutPos.z);
        const reachedTakeout =
          (player.x >= m.takeoutPos.x - 16 && distBeach < 28) ||
          (player.x >= m.takeoutPos.x - 6 && Math.abs(player.z - RIVER_Z) < 42);
        if (reachedTakeout) {
          const speedBonus = m.timer >= 25 ? 1000 : m.timer >= 12 ? 500 : 0;
          const bonusLabel = speedBonus > 0 ? `+$${speedBonus.toLocaleString()} Rapid Current Bonus` : '';
          this.completeMission(player, speedBonus, bonusLabel);
          return;
        }
      }
    }

    // Mission 30: Kellogg Stat Delivery (Campus Chain #13 — Kellogg Eye Center -> Michigan Medicine UH)
    else if (m.def.id === 'kellogg_stat_delivery') {
      if (m.courierCar.destroyed) {
        this.failMission('The UM STAT Courier vehicle was wrecked!');
        return;
      }
      const integrityPct = Math.max(0, Math.min(100, Math.round((m.courierCar.hp / m.courierCar.maxHp) * 100)));
      m.progress = integrityPct;

      if (m.stage === 0) {
        m.targetPos = { x: m.courierCar.x, z: m.courierCar.z };
        m.objective = 'Hop into the UM STAT Courier GT under the Kellogg Eye Center canopy!';
        this.objectiveBeacon.visible = true;
        this.objectiveBeacon.position.set(m.courierCar.x, 0, m.courierCar.z);
        if (player.inVehicle === m.courierCar) {
          m.stage = 1;
          m.targetPos = m.dropPos;
          this.gpsTimer = 0;
          this.audio.playCash();
          this.cb.onToast('STAT run live! Cross Broadway Bridge to Michigan Medicine (UH) — keep the car clean!');
        }
      } else if (m.stage === 1) {
        if (player.inVehicle !== m.courierCar) {
          m.objective = `Get back inside the UM STAT Courier GT! (Integrity: ${integrityPct}%)`;
          m.targetPos = { x: m.courierCar.x, z: m.courierCar.z };
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.courierCar.x, 0, m.courierCar.z);
        } else {
          m.objective = `Rush STAT cargo to ${m.dropPos.label} (Integrity: ${integrityPct}%)`;
          m.targetPos = m.dropPos;
          this.objectiveBeacon.visible = true;
          this.objectiveBeacon.position.set(m.dropPos.x, 0, m.dropPos.z);
          if (Math.hypot(player.x - m.dropPos.x, player.z - m.dropPos.z) < 9.5) {
            const bonus = integrityPct >= 95 ? 1800 : integrityPct >= 80 ? 1000 : integrityPct >= 60 ? 500 : 0;
            const bonusLabel = bonus > 0 ? `+$${bonus.toLocaleString()} Clean-Driving STAT Bonus (${integrityPct}%)` : '';
            this.completeMission(player, bonus, bonusLabel);
            return;
          }
        }
      }
    }

    // Recompute GPS path along Ann Arbor roads every 0.35s (skip road routing during aerial/golf-course/Mcity-track/river sprints)
    if (
      (m.def.id === 'aerial_recon_a2' && m.stage >= 1) ||
      (m.def.id === 'rooftop_sky_run' && m.stage >= 1) ||
      (m.def.id === 'mcity_autonomous_hijack' && m.stage === 1) ||
      (m.def.id === 'argo_rapid_escape' && m.stage >= 1) ||
      m.def.id === 'clubhouse_cup_run'
    ) {
      this.gpsPath = [];
    } else {
      this.gpsTimer -= dt;
      if (this.gpsTimer <= 0 && m.targetPos) {
        this.gpsTimer = 0.35;
        this.gpsPath = computeGpsPath(player.x, player.z, m.targetPos.x, m.targetPos.z);
      }
    }
  }

  getMapMarkers() {
    if (this.active) {
      if (this.active.def.id === 'buckeye_infiltrators' && this.active.suspects) {
        return this.active.suspects
          .filter((s) => !s.neutralized)
          .map((s) => ({
            x: s.ped.x,
            z: s.ped.z,
            color: s.spotted ? '#ef4444' : '#f97316',
            shortLabel: '!',
            title: s.spotted ? `Fleeing Buckeye (${s.label})` : `Suspect (${s.label})`,
            markerType: 'objective',
            missionId: this.active.def.id,
          }));
      }
      if (this.active.def.id === 'sand_trap_sabotage' && this.active.cases) {
        return this.active.cases
          .filter((c) => !c.collected)
          .map((c) => ({
            x: c.x,
            z: c.z,
            color: '#38bdf8',
            shortLabel: '!',
            title: `Briefcase (${c.label})`,
            markerType: 'objective',
            missionId: this.active.def.id,
          }));
      }
      if (this.active.def.id === 'quad_chaos' && this.active.parts) {
        return this.active.parts
          .filter((p) => !p.collected)
          .map((p) => ({
            x: p.x,
            z: p.z,
            color: '#38bdf8',
            shortLabel: '!',
            title: `Drone Part (${p.label})`,
            markerType: 'objective',
            missionId: this.active.def.id,
          }));
      }
      if (this.active.def.id === 'bowling_takedown' && this.active.stage === 0 && this.active.crew) {
        const alive = this.active.crew.filter((p) => !p.dead && p.hp > 0);
        if (alive.length) {
          return alive.map((p) => ({
            x: p.x,
            z: p.z,
            color: '#ef4444',
            shortLabel: '!',
            title: 'Rival Buckeye Crew',
            markerType: 'objective',
            missionId: this.active.def.id,
          }));
        }
      }
      if (this.active.def.id === 'recital_sabotage' && this.active.stage === 0 && this.active.thief) {
        return [
          {
            x: this.active.thief.x,
            z: this.active.thief.z,
            color: '#ef4444',
            shortLabel: '!',
            title: 'Fleeing Recital Thief',
            markerType: 'objective',
            missionId: this.active.def.id,
          },
        ];
      }
      if (this.active.def.id === 'doubletree_valet_sting' && this.active.stage === 0 && this.active.courier) {
        return [
          {
            x: this.active.courier.x,
            z: this.active.courier.z,
            color: '#ef4444',
            shortLabel: '!',
            title: 'Rival Courier (DoubleTree Valet)',
            markerType: 'objective',
            missionId: this.active.def.id,
          },
        ];
      }
      if (this.active.def.id === 'ncrb_court_takedown' && this.active.stage === 0 && this.active.crew) {
        const alive = this.active.crew.filter((p) => !p.dead && p.hp > 0);
        if (alive.length) {
          return alive.map((p) => ({
            x: p.x,
            z: p.z,
            color: p === this.active.runner ? '#ffcb05' : '#ef4444',
            shortLabel: '!',
            title: p === this.active.runner ? 'Buckeye Gear Runner' : 'Rival Buckeye Crew',
            markerType: 'objective',
            missionId: this.active.def.id,
          }));
        }
      }
      if (this.active.def.id === 'argo_rapid_escape' && this.active.targetPos) {
        return [
          {
            x: this.active.targetPos.x,
            z: this.active.targetPos.z,
            color: '#06b6d4',
            shortLabel: '!',
            title: this.active.stage === 0 ? 'Argo Tube Launch Ramp' : 'Nichols Arboretum Takeout Beach',
            markerType: 'objective',
            missionId: this.active.def.id,
          },
        ];
      }
      if (this.active.def.id === 'mcity_autonomous_hijack' && this.active.stage === 1 && this.active.checkpoints) {
        const cp = this.active.checkpoints[this.active.cpIdx];
        if (cp) {
          return [
            {
              x: cp.x,
              z: cp.z,
              color: '#ffcb05',
              shortLabel: String(this.active.cpIdx + 1),
              title: `Mcity CP ${this.active.cpIdx + 1}/${this.active.checkpoints.length}: ${cp.label}`,
              markerType: 'objective',
              missionId: this.active.def.id,
            },
          ];
        }
      }
      if (this.active.def.id === 'plymouth_takeout_dash' && this.active.stage === 1 && this.active.stops) {
        const stop = this.active.stops[this.active.stopIdx];
        if (stop) {
          return [
            {
              x: stop.x,
              z: stop.z,
              color: '#ffcb05',
              shortLabel: String(this.active.stopIdx + 1),
              title: `Delivery ${this.active.stopIdx + 1}/${this.active.stops.length}: ${stop.label}`,
              markerType: 'objective',
              missionId: this.active.def.id,
            },
          ];
        }
      }
      if (this.active.def.id === 'clubhouse_cup_run' && this.active.checkpoints) {
        const cp = this.active.checkpoints[this.active.cpIdx];
        if (cp) {
          return [
            {
              x: cp.x,
              z: cp.z,
              color: '#06b6d4',
              shortLabel: String(this.active.cpIdx + 1),
              title: `Flagstick ${this.active.cpIdx + 1}/${this.active.checkpoints.length}: ${cp.label}`,
              markerType: 'objective',
              missionId: this.active.def.id,
            },
          ];
        }
      }
      if (this.active.def.id === 'rooftop_sky_run' && this.active.targetPos) {
        const isRing = this.active.stage === 1 && this.active.aerialRings?.[this.active.ringIdx];
        const ring = isRing ? this.active.aerialRings[this.active.ringIdx] : null;
        return [
          {
            x: this.active.targetPos.x,
            z: this.active.targetPos.z,
            color: this.active.stage === 0 ? '#38bdf8' : '#ffcb05',
            shortLabel: ring ? String(this.active.ringIdx + 1) : '!',
            title: ring
              ? `Sky Beacon ${this.active.ringIdx + 1}/${this.active.aerialRings.length}: ${ring.label}`
              : this.active.stage === 0
                ? 'Prototype Jetpack Pickup'
                : 'The Diag Finish Pad',
            markerType: 'objective',
            missionId: this.active.def.id,
          },
        ];
      }
      if (!this.active.targetPos) return [];
      return [
        {
          x: this.active.targetPos.x,
          z: this.active.targetPos.z,
          color: '#e879f9',
          shortLabel: '!',
          title: this.active.def.title,
          markerType: 'objective',
          missionId: this.active.def.id,
        },
      ];
    }
    return this.startBeacons.map((b) => {
      const cat = MISSION_CATEGORIES[b.def.category];
      return {
        x: b.def.startX,
        z: b.def.startZ,
        color: cat ? cat.color : '#ffcb05',
        shortLabel: b.def.shortLabel,
        title: b.isReplay ? `[REPLAY] ${b.def.title}` : `[${b.def.shortLabel}] ${b.def.title}`,
        markerType: 'story',
        missionId: b.def.id,
        category: b.def.category,
        categoryLabel: cat ? cat.label : 'Story Mission',
        order: b.def.order,
        isReplay: Boolean(b.isReplay),
      };
    });
  }

  getCompletedMapMarkers() {
    const activeReplayId = this.isAllCompleted() && !this.active ? this.replayMissionId : null;
    return MISSION_DEFS
      .filter((def) => this.completed.has(def.id) && def.id !== activeReplayId)
      .map((def) => {
        const cat = MISSION_CATEGORIES[def.category];
        return {
          x: def.startX,
          z: def.startZ,
          color: '#64748b',
          shortLabel: '✓',
          title: `${def.title} (Completed)`,
          markerType: 'completed',
          isCompleted: true,
          missionId: def.id,
          category: def.category,
          categoryLabel: cat ? cat.label : 'Story Mission',
          order: def.order,
        };
      });
  }
}
