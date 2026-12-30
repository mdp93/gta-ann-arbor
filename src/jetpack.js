import * as THREE from 'three';
import {
  WORLD_BOUNDS,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  RIVER_WATER_Y,
  isInHuronRiver,
  getSurfaceElevation,
} from './worldData.js';
import { updateContactShadow } from './environment.js';
import { animateCharacterRig } from './characterModel.js';

// 2 genuinely hidden, tucked-away jetpack locations far apart across Ann Arbor (~1.59 km apart).
// Deliberately omitted from radar/GPS markers so discovering them feels like a classic GTA secret!
export const JETPACK_SPAWNS = [
  {
    id: 'north_campus_robotics',
    x: 290.0,
    z: -556.5,
    location: 'Behind Ford Robotics Bldg (North Campus)',
    codename: 'UM ROBOTICS PROTOTYPE JP-01',
  },
  {
    id: 'arb_solo_hangar',
    x: -241.5,
    z: 1054.0,
    location: 'Behind Solo Aviation Hangar (ARB Airport)',
    codename: 'ARB SKUNKWORKS JETPACK JP-02',
  },
];

// Flight physics constants
const SOFT_CEILING_Y = 116.0;
const HARD_CEILING_Y = 128.0;
const WORLD_MARGIN = 6.5;
const PICKUP_RADIUS = 2.25;
const PICKUP_RESPAWN_SEC = 55.0;
const DROP_REACQUIRE_GRACE = 2.0;

/**
 * Builds a recognizable procedural 3D Jetpack mesh:
 * - Dual brushed-titanium cylindrical thruster tanks with dome caps & UM navy/maize stripes
 * - Central matte-gunmetal chassis spine plate, pressure manifold & pulsing status LED
 * - Dual shoulder harnesses, chest clasp & side grip handles
 * - Flared rocket nozzles + dual inner/outer HDR-bright thruster flame cones (bloom-ready)
 */
export function buildJetpackMesh({ includeHarness = true, includeFlames = true } = {}) {
  const root = new THREE.Group();

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.86,
  });
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x00274c,
    roughness: 0.36,
    metalness: 0.48,
  });
  const maizeMat = new THREE.MeshStandardMaterial({
    color: 0xffcb05,
    roughness: 0.28,
    metalness: 0.65,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.34,
    metalness: 0.88,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.78,
    metalness: 0.14,
  });
  const statusLedMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.1,
  });

  // Central chassis spine block & pressure cross-manifold
  const corePlate = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.12), gunmetalMat);
  corePlate.position.set(0, 0.02, 0.03);
  root.add(corePlate);

  const upperManifold = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.30, 8), nozzleMat);
  upperManifold.rotation.z = Math.PI / 2;
  upperManifold.position.set(0, 0.19, -0.02);
  root.add(upperManifold);

  const lowerManifold = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8), maizeMat);
  lowerManifold.rotation.z = Math.PI / 2;
  lowerManifold.position.set(0, -0.10, -0.02);
  root.add(lowerManifold);

  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.03), statusLedMat);
  statusLed.position.set(0, 0.10, -0.045);
  root.add(statusLed);

  // Upper stabilization fins / intake vents
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.14), navyMat);
    fin.position.set(sx * 0.23, 0.14, -0.04);
    fin.rotation.z = -sx * 0.18;
    root.add(fin);
  }

  // Dual metallic thruster tanks + flared bell nozzles + bloom flame cones
  const flames = [];
  const nozzleGlowMats = [];

  for (const sx of [-1, 1]) {
    const tx = sx * 0.145;

    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.46, 14), titaniumMat);
    tank.position.set(tx, 0.02, -0.03);
    root.add(tank);

    const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8), navyMat);
    topCap.scale.set(1, 0.72, 1);
    topCap.position.set(tx, 0.25, -0.03);
    root.add(topCap);

    const botCap = new THREE.Mesh(new THREE.SphereGeometry(0.084, 10, 8), gunmetalMat);
    botCap.scale.set(1, 0.55, 1);
    botCap.position.set(tx, -0.20, -0.03);
    root.add(botCap);

    // Signature UM Maize & Navy thruster collar bands
    const bandTop = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.055, 14), maizeMat);
    bandTop.position.set(tx, 0.13, -0.03);
    const bandMid = new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.091, 0.06, 14), navyMat);
    bandMid.position.set(tx, -0.02, -0.03);
    root.add(bandTop, bandMid);

    // Flared thruster bell nozzle angled slightly outward
    const nozzleGroup = new THREE.Group();
    nozzleGroup.position.set(tx, -0.24, -0.03);
    nozzleGroup.rotation.z = sx * 0.10;
    nozzleGroup.rotation.x = 0.08;
    root.add(nozzleGroup);

    const nozzleBell = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.086, 0.14, 12), nozzleMat);
    nozzleBell.position.y = -0.05;
    nozzleGroup.add(nozzleBell);

    const nozzleRimMat = new THREE.MeshStandardMaterial({
      color: 0xff9a3c,
      emissive: 0xff6b00,
      emissiveIntensity: 0.25,
      roughness: 0.3,
      metalness: 0.5,
    });
    nozzleGlowMats.push(nozzleRimMat);
    const nozzleInner = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.025, 10), nozzleRimMat);
    nozzleInner.position.y = -0.115;
    nozzleGroup.add(nozzleInner);

    if (includeFlames) {
      const flamePivot = new THREE.Group();
      flamePivot.position.set(0, -0.12, 0);
      nozzleGroup.add(flamePivot);

      const outerFlameMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.72, 10), outerFlameMat);
      outerCone.rotation.x = Math.PI;
      outerCone.position.y = -0.36;

      const midFlameMat = new THREE.MeshBasicMaterial({
        color: 0xff9f1c,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const midCone = new THREE.Mesh(new THREE.ConeGeometry(0.066, 0.52, 10), midFlameMat);
      midCone.rotation.x = Math.PI;
      midCone.position.y = -0.26;

      const coreFlameMat = new THREE.MeshBasicMaterial({
        color: 0xfffbeb,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const coreCone = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.32, 8), coreFlameMat);
      coreCone.rotation.x = Math.PI;
      coreCone.position.y = -0.16;

      flamePivot.add(outerCone, midCone, coreCone);
      flamePivot.visible = false;
      flames.push({
        pivot: flamePivot,
        outerMat: outerFlameMat,
        midMat: midFlameMat,
        coreMat: coreFlameMat,
      });
    }
  }

  // Shoulder harnesses, waist belt & pilot throttle grips
  if (includeHarness) {
    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.36, 0.26), strapMat);
      strap.position.set(sx * 0.135, 0.08, 0.17);
      root.add(strap);

      const handleArm = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.042, 0.24), gunmetalMat);
      handleArm.position.set(sx * 0.22, -0.09, 0.14);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.10, 8), maizeMat);
      grip.position.set(sx * 0.22, -0.09, 0.27);
      root.add(handleArm, grip);
    }
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, 0.03), maizeMat);
    buckle.position.set(0, -0.02, 0.29);
    root.add(buckle);
  }

  return {
    root,
    flames,
    nozzleGlowMats,
    statusLedMat,
  };
}

/**
 * Builds a subtle secret-pickup pedestal with pulsing rim ring and floating 3D jetpack.
 */
function buildJetpackPickupNodeMesh() {
  const root = new THREE.Group();

  const rimMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0xffcb05,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.86, 26), rimMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.07;
  root.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 24), innerRingMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.08;
  root.add(innerRing);

  const rimTorus = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.028, 8, 24),
    rimMat
  );
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.12;
  root.add(rimTorus);

  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 1.55, 16, 1, true), auraMat);
  aura.position.y = 0.84;
  root.add(aura);

  const spin = new THREE.Group();
  spin.position.y = 1.12;
  const jpModel = buildJetpackMesh({ includeHarness: true, includeFlames: false });
  jpModel.root.scale.set(1.25, 1.25, 1.25);
  spin.add(jpModel.root);
  root.add(spin);

  return {
    root,
    spin,
    rimMat,
    innerRingMat,
    auraMat,
    rimTorus,
    statusLedMat: jpModel.statusLedMat,
  };
}

/**
 * Computes safe supporting surface elevation (terrain or building rooftop) beneath the player.
 */
function getJetpackSupportElevation(x, z, curY, colliders) {
  let supportY = getSurfaceElevation(x, z);
  const footPad = 0.35;
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (c.label && c.label.includes('Border')) continue;
    if (
      x >= c.minX - footPad &&
      x <= c.maxX + footPad &&
      z >= c.minZ - footPad &&
      z <= c.maxZ + footPad &&
      curY >= c.height - 1.25
    ) {
      if (c.height > supportY) {
        supportY = c.height;
      }
    }
  }
  return supportY;
}

/**
 * Finds a safe grounded drop spot clear of water and solid building walls.
 */
function resolveSafeDropSpot(x, z, world) {
  let dx = Math.max(WORLD_BOUNDS.minX + WORLD_MARGIN, Math.min(WORLD_BOUNDS.maxX - WORLD_MARGIN, x));
  let dz = Math.max(WORLD_BOUNDS.minZ + WORLD_MARGIN, Math.min(WORLD_BOUNDS.maxZ - WORLD_MARGIN, z));

  if (isInHuronRiver(dx, dz)) {
    dz = dz < RIVER_Z ? RIVER_Z - RIVER_HALF_WIDTH - 4.0 : RIVER_Z + RIVER_HALF_WIDTH + 4.0;
  }

  const pr = 1.1;
  for (let pass = 0; pass < 2; pass++) {
    for (const c of world.colliders) {
      const cx = Math.max(c.minX, Math.min(dx, c.maxX));
      const cz = Math.max(c.minZ, Math.min(dz, c.maxZ));
      const ox = dx - cx;
      const oz = dz - cz;
      const dSq = ox * ox + oz * oz;
      if (dSq < pr * pr) {
        if (dSq < 1e-6) {
          // Inside collider: push to closest horizontal edge
          const dMinX = Math.abs(dx - c.minX);
          const dMaxX = Math.abs(c.maxX - dx);
          const dMinZ = Math.abs(dz - c.minZ);
          const dMaxZ = Math.abs(c.maxZ - dz);
          const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
          if (m === dMinX) dx = c.minX - pr;
          else if (m === dMaxX) dx = c.maxX + pr;
          else if (m === dMinZ) dz = c.minZ - pr;
          else dz = c.maxZ + pr;
        } else {
          const d = Math.sqrt(dSq);
          dx = cx + (ox / d) * pr;
          dz = cz + (oz / d) * pr;
        }
      }
    }
  }

  return { x: dx, z: dz, y: getSurfaceElevation(dx, dz) };
}

export class JetpackManager {
  constructor(scene, world, audio, callbacks = {}) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.cb = callbacks; // { onToast, onBanner }

    this.group = new THREE.Group();
    scene.add(this.group);

    this.fxGroup = new THREE.Group();
    scene.add(this.fxGroup);

    this.clock = 0;
    this.pickups = [];
    this.droppedPickup = null;
    this.missionPickup = null;
    this.discoveredSpawns = new Set();

    // Active wearable jetpack rig & flight dynamics state
    this.wornVisual = buildJetpackMesh({ includeHarness: true, includeFlames: true });
    this.wornVisual.root.visible = false;
    this.equipped = false;
    this.vx = 0;
    this.vz = 0;
    this.thrustLevel = 0;
    this.boostLevel = 0;
    this.isAirborne = false;
    this.tiltPitch = 0;
    this.tiltRoll = 0;
    this.altitudeAGL = 0;
    this.horizontalSpeed = 0;
    this.ceilingWarning = false;
    this.boundaryWarning = false;

    // Pooled lightweight exhaust puffs (zero runtime geometry allocation)
    this.puffPool = [];
    this.puffCursor = 0;
    this.puffEmitAccum = 0;
    this._initPuffPool();
    this._initWorldPickups();
  }

  _initPuffPool() {
    const geo = new THREE.SphereGeometry(0.18, 6, 6);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xe0f2fe : 0xfde68a,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.fxGroup.add(mesh);
      this.puffPool.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.45,
        vx: 0,
        vy: 0,
        vz: 0,
        baseScale: 0.6,
      });
    }
  }

  _spawnExhaustPuff(x, y, z, vx, vy, vz, boosted = false) {
    const p = this.puffPool[this.puffCursor];
    this.puffCursor = (this.puffCursor + 1) % this.puffPool.length;
    p.active = true;
    p.age = 0;
    p.life = boosted ? 0.42 : 0.34;
    p.vx = vx + (Math.random() - 0.5) * 1.4;
    p.vy = vy - 4.5 - Math.random() * 2.5;
    p.vz = vz + (Math.random() - 0.5) * 1.4;
    p.baseScale = boosted ? 0.85 : 0.62;
    p.mat.color.setHex(boosted ? 0xbae6fd : 0xfef3c7);
    p.mat.opacity = boosted ? 0.52 : 0.38;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.set(p.baseScale, p.baseScale, p.baseScale);
    p.mesh.visible = true;
  }

  _updatePuffs(dt) {
    for (let i = 0; i < this.puffPool.length; i++) {
      const p = this.puffPool[i];
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vx *= Math.max(0, 1 - 2.6 * dt);
      p.vy *= Math.max(0, 1 - 1.8 * dt);
      p.vz *= Math.max(0, 1 - 2.6 * dt);
      const sc = p.baseScale * (1 + t * 2.2);
      p.mesh.scale.set(sc, sc, sc);
      p.mat.opacity = (1 - t) * (1 - t) * 0.44;
    }
  }

  _initWorldPickups() {
    for (const sp of JETPACK_SPAWNS) {
      const visual = buildJetpackPickupNodeMesh();
      const baseY = getSurfaceElevation(sp.x, sp.z);
      visual.root.position.set(sp.x, baseY, sp.z);
      this.group.add(visual.root);
      this.pickups.push({
        ...sp,
        baseY,
        visual,
        respawnTimer: 0,
        pickupCooldown: 0,
        isDropped: false,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  _attachToPlayerRig(player) {
    if (!player?.rig?.spineGroup) return;
    if (this.wornVisual.root.parent && this.wornVisual.root.parent !== player.rig.spineGroup) {
      this.wornVisual.root.parent.remove(this.wornVisual.root);
    }
    // Position cleanly on back of spineGroup where backpack sits
    this.wornVisual.root.position.set(0, 0.41, -0.23);
    this.wornVisual.root.rotation.set(0, 0, 0);
    this.wornVisual.root.scale.set(1.0, 1.0, 1.0);
    this.wornVisual.root.visible = true;
    player.rig.spineGroup.add(this.wornVisual.root);

    // Hide student backpack while jetpack is worn so straps/packs never clip
    if (player.rig.backpackGroup) {
      player.rig.backpackGroup.visible = false;
    }
  }

  _detachFromPlayerRig(player) {
    if (this.wornVisual.root.parent) {
      this.wornVisual.root.parent.remove(this.wornVisual.root);
    }
    this.wornVisual.root.visible = false;
    for (const f of this.wornVisual.flames) {
      f.pivot.visible = false;
    }
    if (player?.rig?.backpackGroup) {
      player.rig.backpackGroup.visible = true;
    }
  }

  /**
   * Re-attaches worn jetpack mesh after the player swaps outfits at M-Den.
   */
  syncPlayerOutfit(player) {
    if (this.equipped && player.hasJetpack) {
      this._attachToPlayerRig(player);
    }
  }

  equipJetpack(player, sourceNode = null) {
    if (!player || player.inVehicle || player.inAircraft || this.equipped) return false;
    if (player.isParachuting) {
      player.stopParachute();
    }

    this.equipped = true;
    this.vx = 0;
    this.vz = 0;
    this.thrustLevel = 0.25;
    this.boostLevel = 0;
    this.isAirborne = false;
    this.tiltPitch = 0;
    this.tiltRoll = 0;
    this.ceilingWarning = false;
    this.boundaryWarning = false;

    player.hasJetpack = true;
    player.jetpackAirborne = false;
    this._attachToPlayerRig(player);

    // Clear the picked-up node (respawn fixed spawns later; remove dropped or mission temporary node)
    if (sourceNode) {
      if (sourceNode.isDropped) {
        this.group.remove(sourceNode.visual.root);
        this.droppedPickup = null;
      } else if (sourceNode.isMissionPickup) {
        this.clearMissionPickup();
      } else {
        sourceNode.visual.root.visible = false;
        sourceNode.respawnTimer = PICKUP_RESPAWN_SEC;
        if (sourceNode.id) {
          this.discoveredSpawns.add(sourceNode.id);
          this.cb.onJetpackDiscovered?.(sourceNode.id);
        }
      }
    }

    if (this.audio?.playJetpackEquip) {
      this.audio.playJetpackEquip();
    } else if (this.audio?.playCash) {
      this.audio.playCash();
    }

    this.cb.onToast?.('JETPACK EQUIPPED! [Space] Thrust • [Shift] Boost • [J/E] Drop', 'cash');
    this.cb.onBanner?.(
      'JETPACK EQUIPPED!',
      '[SPACE] THRUST • [SHIFT] BOOST • [E / J] DROP',
      'gold',
      2.6
    );
    return true;
  }

  dropJetpack(player, { dropPickup = true, silent = false, reason = 'manual' } = {}) {
    if (!this.equipped && !player?.hasJetpack) return false;

    this.equipped = false;
    this.thrustLevel = 0;
    this.boostLevel = 0;
    this.isAirborne = false;
    this.horizontalSpeed = 0;
    this.ceilingWarning = false;
    this.boundaryWarning = false;

    if (player) {
      player.hasJetpack = false;
      player.jetpackAirborne = false;
      // Preserve gentle residual drop velocity without harsh slamming
      player.vy = Math.max(-4.5, Math.min(2.5, player.vy || 0));
      this._detachFromPlayerRig(player);
    }

    if (dropPickup && player) {
      // Remove any previous temporary dropped jetpack so only 1 dropped unit exists
      if (this.droppedPickup) {
        this.group.remove(this.droppedPickup.visual.root);
        this.droppedPickup = null;
      }
      const sideOffset = reason === 'vehicle' ? 2.4 : 1.35;
      const dropRawX = player.x - Math.sin(player.heading || 0) * sideOffset;
      const dropRawZ = player.z - Math.cos(player.heading || 0) * sideOffset;
      const safe = resolveSafeDropSpot(dropRawX, dropRawZ, this.world);
      const visual = buildJetpackPickupNodeMesh();
      visual.root.position.set(safe.x, safe.y, safe.z);
      this.group.add(visual.root);
      this.droppedPickup = {
        id: 'dropped_jetpack',
        x: safe.x,
        z: safe.z,
        baseY: safe.y,
        visual,
        respawnTimer: 0,
        pickupCooldown: DROP_REACQUIRE_GRACE,
        isDropped: true,
        phase: 0,
      };
    }

    if (!silent) {
      if (this.audio?.playJetpackDrop) {
        this.audio.playJetpackDrop();
      } else if (this.audio?.playClick) {
        this.audio.playClick();
      }
      if (reason === 'vehicle') {
        this.cb.onToast?.('Jetpack detached & left nearby.');
      } else {
        this.cb.onToast?.('Jetpack dropped. Walk over it to re-equip!');
      }
    }

    return true;
  }

  /**
   * Spawns a temporary mission-owned jetpack pickup so aerial missions can never soft-lock.
   */
  spawnMissionPickup(x, z, { id = 'mission_jetpack', label = 'Mission Jetpack' } = {}) {
    this.clearMissionPickup();
    const safe = resolveSafeDropSpot(x, z, this.world);
    const visual = buildJetpackPickupNodeMesh();
    visual.root.position.set(safe.x, safe.y, safe.z);
    this.group.add(visual.root);
    this.missionPickup = {
      id,
      label,
      x: safe.x,
      z: safe.z,
      baseY: safe.y,
      visual,
      respawnTimer: 0,
      pickupCooldown: 0,
      isDropped: false,
      isMissionPickup: true,
      phase: 0,
    };
    return this.missionPickup;
  }

  /**
   * Removes any active temporary mission jetpack pickup (called on mission complete/fail/cancel).
   */
  clearMissionPickup() {
    if (!this.missionPickup) return;
    const root = this.missionPickup.visual?.root;
    if (root) {
      this.group.remove(root);
      root.traverse?.((child) => {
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
    this.missionPickup = null;
  }

  /**
   * Animates hidden pickups, checks instant on-foot pickup triggers, and updates exhaust FX.
   */
  updateWorldPickups(dt, player) {
    this.clock += dt;
    this._updatePuffs(dt);

    const canPickUp = Boolean(
      player &&
      !player.inVehicle &&
      !player.inAircraft &&
      !player.isParachuting &&
      !player.hasJetpack &&
      !this.equipped &&
      player.health > 0
    );

    const nodes = [...this.pickups];
    if (this.droppedPickup) nodes.push(this.droppedPickup);
    if (this.missionPickup) nodes.push(this.missionPickup);

    for (const node of nodes) {
      if (node.pickupCooldown > 0) {
        node.pickupCooldown = Math.max(0, node.pickupCooldown - dt);
      }

      if (node.respawnTimer > 0) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.respawnTimer = 0;
          node.visual.root.visible = true;
        }
        continue;
      }

      // Subtle GTA secret pickup animation: gentle float, slow spin, soft pulsing rim light
      const pulse = 0.5 + 0.5 * Math.sin(this.clock * 3.4 + node.phase);
      node.visual.spin.rotation.y = this.clock * 1.45 + node.phase;
      node.visual.spin.position.y = 1.08 + Math.sin(this.clock * 2.8 + node.phase) * 0.12;
      node.visual.rimMat.opacity = 0.48 + pulse * 0.36;
      node.visual.innerRingMat.opacity = 0.34 + (1 - pulse) * 0.34;
      node.visual.auraMat.opacity = 0.08 + pulse * 0.09;
      node.visual.rimTorus.scale.set(0.96 + pulse * 0.08, 0.96 + pulse * 0.08, 1);
      if (node.visual.statusLedMat) {
        node.visual.statusLedMat.emissiveIntensity = 0.9 + pulse * 1.2;
      }

      if (canPickUp && node.pickupCooldown <= 0) {
        const horizDist = Math.hypot(player.x - node.x, player.z - node.z);
        const vertDist = Math.abs((player.y || 0) - node.baseY);
        if (horizDist < PICKUP_RADIUS && vertDist < 3.2) {
          this.equipJetpack(player, node);
          break;
        }
      }
    }
  }

  /**
   * Drives jetpack flight & ground-hover physics when equipped on the player.
   * Called from PlayerController.update() while player.hasJetpack is true.
   */
  updateFlight(dt, player, input, cameraYaw, pedMgr, onCrime) {
    if (!this.equipped || !player) return;

    const moveForward = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveRight = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const hasMove = moveForward !== 0 || moveRight !== 0;
    const thrustHeld = Boolean(input.jump);
    const boostHeld = Boolean(input.sprint);

    // 1. Vertical thrust / smooth glide descent + soft ceiling
    const preSupportY = getJetpackSupportElevation(player.x, player.z, player.y, this.world.colliders);
    const onSupportBefore = player.y <= preSupportY + 0.08;

    this.ceilingWarning = player.y >= SOFT_CEILING_Y - 2.0;

    if (thrustHeld) {
      const targetClimb = boostHeld ? 18.5 : 14.5;
      const climbAccel = boostHeld ? 42.0 : 34.0;
      if (player.y < SOFT_CEILING_Y) {
        player.vy += (targetClimb - player.vy) * Math.min(1, 4.2 * dt);
        player.vy = Math.min(targetClimb, player.vy + climbAccel * 0.25 * dt);
      } else {
        // Soft altitude ceiling taper — smooth cushion instead of a hard stop
        const overRatio = Math.min(1, (player.y - SOFT_CEILING_Y) / Math.max(1, HARD_CEILING_Y - SOFT_CEILING_Y));
        const softTargetVy = (1 - overRatio) * 3.0 - overRatio * 4.5;
        player.vy += (softTargetVy - player.vy) * Math.min(1, 5.0 * dt);
      }
    } else if (!onSupportBefore || player.vy > 0.05) {
      // Gentle controlled downward glide (no harsh fall damage!)
      const glideMaxDown = boostHeld ? -9.2 : -6.8;
      player.vy = Math.max(glideMaxDown, player.vy - 15.5 * dt);
    } else {
      player.vy = 0;
    }

    // 2. Camera-relative horizontal control
    const airborneNow = !onSupportBefore || thrustHeld || player.y > preSupportY + 0.14;
    let desiredVx = 0;
    let desiredVz = 0;
    let targetMoveHeading = player.heading;

    if (hasMove) {
      const inputAngle = Math.atan2(moveRight, moveForward);
      targetMoveHeading = cameraYaw - inputAngle;
      const maxHoriz = airborneNow
        ? (boostHeld ? 38.0 : 24.5)
        : (boostHeld ? 18.0 : 11.2) * (player.sprintMult || 1.0);
      desiredVx = Math.sin(targetMoveHeading) * maxHoriz;
      desiredVz = Math.cos(targetMoveHeading) * maxHoriz;
    }

    const horizAccel = airborneNow ? (hasMove ? 5.2 : 2.6) : (hasMove ? 14.0 : 12.0);
    const blend = Math.min(1, horizAccel * dt);
    this.vx += (desiredVx - this.vx) * blend;
    this.vz += (desiredVz - this.vz) * blend;

    // Knockback integration if bumped low to ground
    if (Math.abs(player.knockbackVx) > 0.05 || Math.abs(player.knockbackVz) > 0.05) {
      this.vx += player.knockbackVx * Math.min(1, 4 * dt);
      this.vz += player.knockbackVz * Math.min(1, 4 * dt);
      const kbDamp = Math.max(0, 1 - 6.5 * dt);
      player.knockbackVx *= kbDamp;
      player.knockbackVz *= kbDamp;
    } else {
      player.knockbackVx = 0;
      player.knockbackVz = 0;
    }

    // Smooth yaw turn toward flight movement direction (or toward camera when hovering)
    const desiredHeading = hasMove ? targetMoveHeading : (airborneNow ? cameraYaw : player.heading);
    let hDiff = desiredHeading - player.heading;
    while (hDiff > Math.PI) hDiff -= Math.PI * 2;
    while (hDiff < -Math.PI) hDiff += Math.PI * 2;
    const turnRate = hasMove ? (airborneNow ? 7.5 : 14.0) : 2.2;
    player.heading += hDiff * Math.min(1, turnRate * dt);

    // 3. Integrate position + world bounds + collider push-out + rooftop/ground touchdown
    player.x += this.vx * dt;
    player.z += this.vz * dt;
    player.y += player.vy * dt;

    if (player.y > HARD_CEILING_Y) {
      player.y = HARD_CEILING_Y;
      if (player.vy > 0) player.vy = 0;
    }

    // World boundary clamp
    const minX = WORLD_BOUNDS.minX + WORLD_MARGIN;
    const maxX = WORLD_BOUNDS.maxX - WORLD_MARGIN;
    const minZ = WORLD_BOUNDS.minZ + WORLD_MARGIN;
    const maxZ = WORLD_BOUNDS.maxZ - WORLD_MARGIN;
    this.boundaryWarning = (
      player.x <= minX + 10 || player.x >= maxX - 10 ||
      player.z <= minZ + 10 || player.z >= maxZ - 10
    );
    if (player.x < minX) { player.x = minX; if (this.vx < 0) this.vx *= -0.15; }
    if (player.x > maxX) { player.x = maxX; if (this.vx > 0) this.vx *= -0.15; }
    if (player.z < minZ) { player.z = minZ; if (this.vz < 0) this.vz *= -0.15; }
    if (player.z > maxZ) { player.z = maxZ; if (this.vz > 0) this.vz *= -0.15; }

    // Safe horizontal collision push-out against buildings below player altitude
    const pr = 0.78;
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (player.y >= c.height - 0.45) continue;
      const cx = Math.max(c.minX, Math.min(player.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(player.z, c.maxZ));
      const dx = player.x - cx;
      const dz = player.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < pr * pr) {
        if (dSq < 1e-6) {
          const dMinX = Math.abs(player.x - c.minX);
          const dMaxX = Math.abs(c.maxX - player.x);
          const dMinZ = Math.abs(player.z - c.minZ);
          const dMaxZ = Math.abs(c.maxZ - player.z);
          const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
          if (m === dMinX) { player.x = c.minX - pr; this.vx = Math.min(0, this.vx); }
          else if (m === dMaxX) { player.x = c.maxX + pr; this.vx = Math.max(0, this.vx); }
          else if (m === dMinZ) { player.z = c.minZ - pr; this.vz = Math.min(0, this.vz); }
          else { player.z = c.maxZ + pr; this.vz = Math.max(0, this.vz); }
        } else {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const nz = dz / d;
          player.x = cx + nx * pr;
          player.z = cz + nz * pr;
          const vn = this.vx * nx + this.vz * nz;
          if (vn < 0) {
            this.vx -= vn * nx;
            this.vz -= vn * nz;
          }
        }
      }
    }

    // Horizontal push-out against solid tree trunks & heavy poles below jetpack altitude
    if (this.world?.forEachNearbyCircleCollider) {
      this.world.forEachNearbyCircleCollider(player.x, player.z, pr + 1.1, (c) => {
        if (player.y >= (c.height ?? 7.5) - 0.35) return;
        const minD = pr + c.r;
        const dx = player.x - c.x;
        const dz = player.z - c.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          const d = Math.sqrt(dSq) || 0.001;
          const nx = dx / d;
          const nz = dz / d;
          player.x = c.x + nx * minD;
          player.z = c.z + nz * minD;
          const vn = this.vx * nx + this.vz * nz;
          if (vn < 0) {
            this.vx -= vn * nx;
            this.vz -= vn * nz;
          }
        }
      });
    }

    // Re-evaluate support surface (terrain or building rooftop) & handle Huron River safety
    const supportY = getJetpackSupportElevation(player.x, player.z, player.y, this.world.colliders);
    if (player.y <= supportY) {
      if (this.isAirborne && player.vy < -2.6 && this.audio?.playCurbThump) {
        this.audio.playCurbThump(0.32);
      }
      player.y = supportY;
      player.vy = 0;
    }

    // Allow flying freely over the Huron River, hovering safely above the water surface without sinking
    if (player.y <= RIVER_WATER_Y + 0.35 && isInHuronRiver(player.x, player.z)) {
      player.y = Math.max(player.y, RIVER_WATER_Y + 0.40);
      player.vy = Math.max(0, player.vy);
    }

    this.altitudeAGL = Math.max(0, player.y - getSurfaceElevation(player.x, player.z));
    this.horizontalSpeed = Math.hypot(this.vx, this.vz);
    this.isAirborne = (player.y > supportY + 0.12) || thrustHeld;
    player.jetpackAirborne = this.isAirborne;

    // 4. Thrust & visual flame/exhaust feedback
    const targetThrust = thrustHeld
      ? (boostHeld ? 1.0 : 0.78)
      : (this.isAirborne ? (hasMove ? 0.36 : 0.22) : 0.0);
    this.thrustLevel += (targetThrust - this.thrustLevel) * Math.min(1, 10.5 * dt);
    this.boostLevel += ((thrustHeld && boostHeld ? 1 : 0) - this.boostLevel) * Math.min(1, 8.0 * dt);

    this._updateThrusterVisuals(dt, player);

    // 5. Character pose & rig animation
    if (this.isAirborne) {
      // Lean smoothly into horizontal flight velocity
      const fx = Math.sin(player.heading);
      const fz = Math.cos(player.heading);
      const rx = Math.cos(player.heading);
      const rz = -Math.sin(player.heading);
      const forwardVel = this.vx * fx + this.vz * fz;
      const rightVel = this.vx * rx + this.vz * rz;

      const targetPitch = Math.max(-0.18, Math.min(0.42, forwardVel * 0.014));
      const targetRoll = Math.max(-0.28, Math.min(0.28, -rightVel * 0.012));
      this.tiltPitch += (targetPitch - this.tiltPitch) * Math.min(1, 7.5 * dt);
      this.tiltRoll += (targetRoll - this.tiltRoll) * Math.min(1, 7.5 * dt);

      const hoverBob = Math.sin(this.clock * 5.2) * 0.035;
      const rig = player.rig;
      if (rig) {
        rig.bodyRoot.position.y = 0.06 + hoverBob;
        rig.bodyRoot.position.x = 0;
        if (rig.pelvisGroup) {
          rig.pelvisGroup.rotation.set(this.tiltPitch * 0.55, 0, this.tiltRoll * 0.4);
        }
        rig.spineGroup.rotation.set(this.tiltPitch, 0, this.tiltRoll);
        rig.headGroup.rotation.set(-this.tiltPitch * 0.65, 0, -this.tiltRoll * 0.35);

        // Relaxed airborne trailing legs with slight knee bend
        const legTrail = 0.14 + this.tiltPitch * 0.55;
        rig.legL.rotation.set(legTrail + Math.sin(this.clock * 4.0) * 0.05, 0, -0.05);
        rig.legR.rotation.set(legTrail - Math.sin(this.clock * 4.0) * 0.05, 0, 0.05);
        rig.kneeL.rotation.set(0.28 + this.thrustLevel * 0.12, 0, 0);
        rig.kneeR.rotation.set(0.24 + this.thrustLevel * 0.12, 0, 0);
        if (rig.ankleL) rig.ankleL.rotation.set(0.18, 0, 0);
        if (rig.ankleR) rig.ankleR.rotation.set(0.18, 0, 0);

        // Hands gripping the jetpack side throttle sticks
        rig.armL.rotation.set(-0.42, 0, -0.18);
        rig.elbowL.rotation.set(-0.56, 0, 0);
        rig.armR.rotation.set(-0.42, 0, 0.18);
        rig.elbowR.rotation.set(-0.56, 0, 0);
      }
    } else {
      this.tiltPitch *= Math.max(0, 1 - 10 * dt);
      this.tiltRoll *= Math.max(0, 1 - 10 * dt);
      if (this.horizontalSpeed > 0.25) {
        player.walkCycle += dt * (boostHeld ? 15.5 : 9.8);
      }
      if (input.attack) {
        player.fireOrSwing(pedMgr, onCrime);
      }
      const w = player.currentWeapon;
      const isGun = w.id !== 'fists' && w.id !== 'stick';
      animateCharacterRig(player.rig, {
        walkCycle: player.walkCycle,
        speed: this.horizontalSpeed,
        isSprinting: Boolean(boostHeld && this.horizontalSpeed > 0.5),
        isArmed: isGun,
        weaponId: w.id,
        attackOverride: player.attackTimer > 0,
        idleTime: player.idleClock,
      });
    }

    player.mesh.position.set(player.x, player.y, player.z);
    player.mesh.rotation.y = player.heading;

    if (player.rig?.contactShadow) {
      const groundY = getSurfaceElevation(player.x, player.z);
      const agl = Math.max(0, player.y - groundY);
      updateContactShadow(player.rig.contactShadow, agl, {
        maxHeight: 22.0,
        spreadRate: 0.045,
        scaleYInv: 1 / (player.mesh.scale.y || 1),
      });
    }
  }

  _updateThrusterVisuals(dt, player) {
    const thr = this.thrustLevel;
    const activeFlames = thr > 0.04;
    const flicker = 0.86 + Math.sin(this.clock * 46.0) * 0.11 + Math.cos(this.clock * 73.0) * 0.08;

    for (let i = 0; i < this.wornVisual.flames.length; i++) {
      const f = this.wornVisual.flames[i];
      f.pivot.visible = activeFlames;
      if (activeFlames) {
        const lenScale = (0.35 + thr * 1.45 + this.boostLevel * 0.55) * flicker;
        const radScale = (0.65 + thr * 0.55 + this.boostLevel * 0.22) * (0.94 + Math.sin(this.clock * 38 + i) * 0.06);
        f.pivot.scale.set(radScale, lenScale, radScale);
        f.outerMat.opacity = Math.min(0.95, 0.35 + thr * 0.52 + this.boostLevel * 0.15);
        f.midMat.opacity = Math.min(0.98, 0.45 + thr * 0.5);
        f.coreMat.opacity = Math.min(1.0, 0.55 + thr * 0.45);
        // Shift outer glow toward electric cyan on boost, warm amber-cyan on cruise
        f.outerMat.color.setHex(this.boostLevel > 0.4 ? 0x7dd3fc : 0x38bdf8);
      }
    }

    for (const mat of this.wornVisual.nozzleGlowMats) {
      mat.emissiveIntensity = 0.2 + thr * 2.1 + this.boostLevel * 0.9;
    }
    if (this.wornVisual.statusLedMat) {
      this.wornVisual.statusLedMat.emissiveIntensity = 0.9 + thr * 1.6;
      this.wornVisual.statusLedMat.emissive.setHex(this.boostLevel > 0.4 ? 0xffcb05 : 0x38bdf8);
    }

    // Emit lightweight exhaust puffs below both nozzles when thrusting
    if (thr > 0.28) {
      this.puffEmitAccum += dt * (18 + thr * 28 + this.boostLevel * 18);
      const sinH = Math.sin(player.heading);
      const cosH = Math.cos(player.heading);
      // Local right = (cosH, -sinH), local forward = (sinH, cosH)
      while (this.puffEmitAccum >= 1.0) {
        this.puffEmitAccum -= 1.0;
        const side = (this.puffCursor % 2 === 0) ? -0.16 : 0.16;
        const backOff = -0.34;
        const px = player.x + sinH * backOff + cosH * side;
        const pz = player.z + cosH * backOff - sinH * side;
        const py = player.y + 0.96;
        this._spawnExhaustPuff(px, py, pz, this.vx * 0.22, player.vy * 0.15, this.vz * 0.22, this.boostLevel > 0.4);
      }
    } else {
      this.puffEmitAccum = 0;
    }
  }

  getAudioState() {
    if (!this.equipped) return null;
    return {
      active: true,
      thrust: this.thrustLevel,
      boost: this.boostLevel,
      airborne: this.isAirborne,
    };
  }

  getTelemetry(player) {
    if (!this.equipped || !player) return null;
    const knots = Math.round(this.horizontalSpeed * 1.94384);
    const altitudeFt = Math.max(0, Math.round(this.altitudeAGL * 3.28084));
    const thrustPct = Math.round(Math.max(0, Math.min(1, this.thrustLevel)) * 100);
    const hpPct = Math.round(Math.max(0, Math.min(100, (player.health / (player.maxHealth || 100)) * 100)));

    let phaseLabel = 'READY';
    if (this.boostLevel > 0.4) phaseLabel = 'BOOST';
    else if (this.thrustLevel > 0.55) phaseLabel = 'ASCEND';
    else if (this.isAirborne) phaseLabel = 'GLIDE';

    let warningText = '';
    if (this.boundaryWarning) warningText = 'CITY AIRSPACE LIMIT';
    else if (this.ceilingWarning) warningText = 'ALTITUDE CEILING';

    return {
      name: 'EXPERIMENTAL JETPACK',
      phaseLabel,
      warningText,
      knots,
      altitudeFt,
      thrustPct,
      hpPct,
      isAirborne: this.isAirborne,
    };
  }
}
