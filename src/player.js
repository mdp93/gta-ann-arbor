import * as THREE from 'three';
import {
  RIVER_Z,
  RIVER_HALF_WIDTH,
  RIVER_WATER_Y,
  isInHuronRiver,
  isOverBridgeDeck,
  getSurfaceElevation,
  getHuronRiverDepth,
} from './worldData.js';
import { updateContactShadow } from './environment.js';
import {
  buildRealisticCharacter,
  animateCharacterRig,
  applyMotorcycleRiderPose,
  applySwimmingPose,
  applyTubingPose,
  resetCharacterPose,
} from './characterModel.js';
import {
  HURON_RIVER_BOULDERS,
  HURON_BRIDGE_PIERS,
  INNER_TUBE_PALETTE,
  buildInnerTubeMesh,
  buildWaterRippleRingsMesh,
  getHuronRiverWaterLevel,
  getHuronRiverCurrentVx,
} from './huronRiver.js';

// Classic GTA Arsenal: Player starts UNARMED (Fists only)!
// All melee weapons and firearms must be discovered & picked up around Ann Arbor!
export const WEAPONS = [
  { id: 'fists',    name: 'FISTS',             range: 3.4, cooldown: 0.34, damage: 28,  infinite: true,  unlocked: true,  pickupAmmo: 0,  color: 0x94a3b8 },
  { id: 'stick',    name: 'YOST HOCKEY STICK', range: 4.5, cooldown: 0.40, damage: 58,  infinite: true,  unlocked: false, pickupAmmo: 0,  color: 0xffcb05 },
  { id: 'pistol',   name: '9MM PISTOL',        range: 46,  cooldown: 0.30, damage: 36,  infinite: false, unlocked: false, ammo: 0, pickupAmmo: 36, pellets: 1, spread: 0.015, speed: 96,  projColor: 0xfef08a, color: 0x22c55e },
  { id: 'shotgun',  name: 'SAWED-OFF SHOTGUN', range: 28,  cooldown: 0.72, damage: 26,  infinite: false, unlocked: false, ammo: 0, pickupAmmo: 16, pellets: 5, spread: 0.14,  speed: 88,  projColor: 0xfb923c, color: 0xf97316 },
  { id: 'smg',      name: 'RAPID SMG',         range: 48,  cooldown: 0.10, damage: 22,  infinite: false, unlocked: false, ammo: 0, pickupAmmo: 90, pellets: 1, spread: 0.045, speed: 98,  projColor: 0x38bdf8, color: 0x38bdf8 },
  { id: 'rifle',    name: 'ASSAULT CARBINE',   range: 72,  cooldown: 0.13, damage: 34,  infinite: false, unlocked: false, ammo: 0, pickupAmmo: 75, pellets: 1, spread: 0.012, speed: 120, projColor: 0xc084fc, color: 0xa855f7 },
  { id: 'launcher', name: 'ROCKET LAUNCHER',   range: 68,  cooldown: 0.95, damage: 210, infinite: false, unlocked: false, ammo: 0, pickupAmmo: 6,  pellets: 1, spread: 0,     speed: 64,  projColor: 0xff4d00, explosive: true, color: 0xef4444 },
];

export const PLAYER_OUTFITS = [
  {
    id: 'varsity',
    name: 'VARSITY LETTERMAN',
    cost: 0,
    desc: 'Classic UM Navy & Maize sleeves with baseball cap',
    rigOpts: {
      archetype: 'player', shirtColor: 0x00274c, sleeveColor: 0xfef08a, trimColor: 0xffcb05,
      pantsColor: 0x1e293b, shoeColor: 0xf8fafc, hairStyle: 'cap', hasBackpack: true, backpackColor: 0x111827, heightScale: 1.03,
    },
  },
  {
    id: 'football',
    name: 'BIG HOUSE WINGED UNIFORM',
    cost: 850,
    desc: 'Michigan #1 Jersey, Maize Pants & 3D Winged Football Helmet',
    rigOpts: {
      archetype: 'varsity', shirtColor: 0x00274c, sleeveColor: 0x00274c, trimColor: 0xffcb05,
      pantsColor: 0xffcb05, shoeColor: 0x00274c, hairStyle: 'winged_helmet', hasBackpack: false, heightScale: 1.05, buildScale: 1.08,
    },
  },
  {
    id: 'hockey',
    name: 'YOST CHAMPIONSHIP SWEATER',
    cost: 750,
    desc: 'Maize Michigan Ice Hockey Sweater & Winter Beanie',
    rigOpts: {
      archetype: 'um_student', shirtColor: 0xffcb05, sleeveColor: 0xffcb05, trimColor: 0x00274c,
      pantsColor: 0x0f172a, shoeColor: 0xf8fafc, hairStyle: 'beanie', hasBackpack: false, heightScale: 1.04, buildScale: 1.05,
    },
  },
  {
    id: 'hoodie',
    name: "GREY BLOCK 'M' HOODIE",
    cost: 400,
    desc: 'Heather-gray Diag student hoodie, headphones & backpack',
    rigOpts: {
      archetype: 'um_student', shirtColor: 0x9ca3af, sleeveColor: 0x9ca3af, trimColor: 0x00274c,
      pantsColor: 0x1e3a5f, shoeColor: 0xf8fafc, hairStyle: 'short', hasHeadphones: true, hasBackpack: true, backpackColor: 0x00274c, heightScale: 1.03,
    },
  },
  {
    id: 'doctor',
    name: 'MICHIGAN MEDICINE SURGEON',
    cost: 1100,
    desc: 'White Chief Surgeon lab coat over scrubs & eyeglasses',
    rigOpts: {
      archetype: 'medic', shirtColor: 0xf8fafc, sleeveColor: 0xf8fafc, trimColor: 0x38bdf8,
      pantsColor: 0x0284c7, shoeColor: 0xf8fafc, hairStyle: 'short', hasGlasses: true, hasBackpack: false, heightScale: 1.03,
    },
  },
  {
    id: 'tuxedo',
    name: 'MICHIGAN THEATER TUXEDO',
    cost: 2200,
    desc: 'Midnight black-tie gala blazer, crisp dress shirt & gold trim',
    rigOpts: {
      archetype: 'professor', shirtColor: 0x090d16, sleeveColor: 0x090d16, trimColor: 0xffcb05,
      pantsColor: 0x090d16, shoeColor: 0x111827, hairStyle: 'short', hasSunglasses: true, hasGlasses: false, hasBackpack: false, heightScale: 1.04,
    },
  },
];

export function buildCharacterMesh(opts = {}) {
  return buildRealisticCharacter(opts);
}

function buildParachuteCanopyMesh() {
  const g = new THREE.Group();
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.55, side: THREE.DoubleSide });
  const maizeMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.5, side: THREE.DoubleSide });
  const cordMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });

  // Segmented Maize & Blue ram-air parachute wing above player's shoulders
  for (let cell = -2; cell <= 2; cell++) {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.22, 1.55),
      Math.abs(cell) % 2 === 0 ? maizeMat : navyMat
    );
    const archY = 3.55 - cell * cell * 0.08;
    seg.position.set(cell * 0.74, archY, 0);
    seg.rotation.z = -cell * 0.11;
    g.add(seg);
  }

  for (const sx of [-1.35, -0.55, 0.55, 1.35]) {
    for (const sz of [-0.52, 0.52]) {
      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.25, 5), cordMat);
      riser.position.set(sx * 0.58, 2.38, sz * 0.55);
      riser.rotation.z = -sx * 0.24;
      riser.rotation.x = sz * 0.18;
      g.add(riser);
    }
  }

  g.visible = false;
  return g;
}

export class PlayerController {
  constructor(scene, world, vehicleMgr, audio, onToast) {
    this.scene = scene;
    this.world = world;
    this.vehicleMgr = vehicleMgr;
    this.audio = audio;
    this.onToast = onToast;

    // Playable Wolverine protagonist in UM Navy & Maize Varsity Letterman Jacket!
    this.rig = buildRealisticCharacter({
      archetype: 'player',
      shirtColor: 0x00274c,
      sleeveColor: 0xfef08a,
      trimColor: 0xffcb05,
      pantsColor: 0x1e293b,
      shoeColor: 0xf8fafc,
      hairStyle: 'cap',
      hasBackpack: true,
      backpackColor: 0x111827,
      heightScale: 1.03,
    });
    this.mesh = this.rig.group;

    // Spawn on the wide East Sidewalk of S State St overlooking Angell Hall, Nickels Arcade & Burton Tower!
    this.x = 10.8;
    this.z = 52;
    this.y = getSurfaceElevation(this.x, this.z);
    this.vy = 0;
    this.heading = Math.PI;
    this.mesh.position.set(this.x, this.y, this.z);
    scene.add(this.mesh);

    this.health = 100;
    this.maxHealth = 100;
    this.sprintMult = 1.0;
    this.armor = 50;
    this.cash = 500;
    this.wantedLevel = 0;
    this.wantedCooldown = 0;
    this.equippedOutfit = 'varsity';
    this.unlockedOutfits = new Set(['varsity']);

    this.inVehicle = null;
    this.inAircraft = null;
    this.aircraftMgr = null;
    this.jetpackMgr = null;
    this.huronRiverMgr = null;
    this.hasJetpack = false;
    this.jetpackAirborne = false;
    this.isParachuting = false;
    this.parachuteSpeed = 0;
    this.parachuteMesh = buildParachuteCanopyMesh();
    this.mesh.add(this.parachuteMesh);

    // Huron River swimming, wading & inner-tube floating state
    this.isSwimming = false;
    this.isWading = false;
    this.isTubing = false;
    this.swimCycle = 0;
    this.currentSwimSpeed = 0;
    this.swimStrokeSfxTimer = 0;
    this.activeTubePalette = INNER_TUBE_PALETTE[0];
    this.innerTubeVisual = buildInnerTubeMesh(this.activeTubePalette);
    this.innerTubeVisual.group.visible = false;
    this.mesh.add(this.innerTubeVisual.group);
    this.waterRipples = buildWaterRippleRingsMesh();
    scene.add(this.waterRipples.root);

    this.weaponIndex = 0;
    this.weapons = WEAPONS.map((w) => ({ ...w }));
    this.attackTimer = 0;
    this.walkCycle = 0;
    this.idleClock = 0;

    // On-foot vehicle impact physics & safety grace timers
    this.knockbackVx = 0;
    this.knockbackVz = 0;
    this.hitInvulnTimer = 0;
    this.vehicleGraceTimer = 0;
    this.lastExitedVehicle = null;

    this.projectiles = [];
    this.projGroup = new THREE.Group();
    scene.add(this.projGroup);
  }

  get currentWeapon() {
    return this.weapons[this.weaponIndex];
  }

  applyOutfit(outfitId) {
    const found = PLAYER_OUTFITS.find((o) => o.id === outfitId) || PLAYER_OUTFITS[0];
    this.equippedOutfit = found.id;
    this.unlockedOutfits.add(found.id);

    const wasVisible = this.mesh ? this.mesh.visible : true;
    if (this.mesh) {
      this.scene.remove(this.mesh);
    }
    this.rig = buildRealisticCharacter({ ...found.rigOpts, isPlayer: true });
    this.mesh = this.rig.group;
    this.mesh.visible = wasVisible;
    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.rotation.y = this.heading;
    if (this.parachuteMesh) {
      this.mesh.add(this.parachuteMesh);
    }
    if (this.innerTubeVisual?.group) {
      this.mesh.add(this.innerTubeVisual.group);
      this.innerTubeVisual.group.visible = Boolean(this.isTubing);
    }
    this.scene.add(this.mesh);
    if (this.hasJetpack && this.jetpackMgr) {
      this.jetpackMgr.syncPlayerOutfit(this);
    }
    this.syncWeaponVisual();
  }

  equipInnerTubeVisual(palette = INNER_TUBE_PALETTE[0]) {
    this.activeTubePalette = palette;
    if (this.innerTubeVisual) {
      this.innerTubeVisual.mainMat.color.setHex(palette.main);
      this.innerTubeVisual.accentMat.color.setHex(palette.accent);
      if (this.innerTubeVisual.group.parent !== this.mesh) {
        this.mesh.add(this.innerTubeVisual.group);
      }
      this.innerTubeVisual.group.position.set(0, 0.04, 0);
      this.innerTubeVisual.group.visible = true;
    }
    if (this.rig?.weaponProp) this.rig.weaponProp.visible = false;
    if (this.rig?.contactShadow) this.rig.contactShadow.visible = false;
  }

  clearInnerTubeVisual() {
    if (this.innerTubeVisual?.group) {
      this.innerTubeVisual.group.visible = false;
      this.innerTubeVisual.group.rotation.set(0, 0, 0);
    }
    resetCharacterPose(this.rig);
    this.syncWeaponVisual();
    if (this.rig?.contactShadow && !this.isSwimming) {
      this.rig.contactShadow.visible = true;
    }
  }

  _updateWaterRipples(waterY, active, intensity = 1.0) {
    if (!this.waterRipples) return;
    if (!active) {
      this.waterRipples.root.visible = false;
      return;
    }
    this.waterRipples.root.visible = true;
    this.waterRipples.root.position.set(this.x, waterY + 0.026, this.z);
    const rate = 0.72 + intensity * 0.65;
    for (const r of this.waterRipples.rings) {
      const p = (this.idleClock * rate + r.phase) % 1;
      const sc = 0.68 + p * (1.25 + intensity * 0.55);
      r.mesh.scale.set(sc, sc, 1);
      r.mat.opacity = (1 - p) * (0.28 + intensity * 0.22);
    }
  }

  _resolveRiverBoulderCollisions(pr = 0.68) {
    for (let i = 0; i < HURON_RIVER_BOULDERS.length; i++) {
      const rb = HURON_RIVER_BOULDERS[i];
      const minD = Math.max(rb.rx, rb.rz) * 0.84 + pr;
      const dx = this.x - rb.x;
      const dz = this.z - rb.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        this.x = rb.x + (dx / d) * minD;
        this.z = rb.z + (dz / d) * minD;
      }
    }
    for (let i = 0; i < HURON_BRIDGE_PIERS.length; i++) {
      const bp = HURON_BRIDGE_PIERS[i];
      const minD = bp.r + pr;
      const dx = this.x - bp.x;
      const dz = this.z - bp.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        this.x = bp.x + (dx / d) * minD;
        this.z = bp.z + (dz / d) * minD;
      }
    }
  }

  syncWeaponVisual() {
    const w = this.currentWeapon;
    const vis = this.rig.weaponVisuals;
    if (w.id === 'fists') {
      this.rig.weaponProp.visible = false;
    } else {
      this.rig.weaponProp.visible = true;
      vis.hockeyGroup.visible = w.id === 'stick';
      if (vis.pistolGroup) vis.pistolGroup.visible = w.id === 'pistol';
      if (vis.shotgunGroup) vis.shotgunGroup.visible = w.id === 'shotgun';
      vis.smgBody.visible = w.id === 'smg';
      vis.smgMag.visible = w.id === 'smg';
      if (vis.rifleGroup) vis.rifleGroup.visible = w.id === 'rifle';
      vis.launcherTube.visible = w.id === 'launcher';
    }
  }

  grantWeapon(weaponId, bonusAmmo = null, autoEquipIfUnarmed = true) {
    const idx = this.weapons.findIndex((w) => w.id === weaponId);
    if (idx === -1) return null;
    const w = this.weapons[idx];
    const wasNew = !w.unlocked;
    w.unlocked = true;
    let added = 0;
    if (!w.infinite) {
      added = bonusAmmo !== null ? bonusAmmo : w.pickupAmmo;
      w.ammo += added;
    }
    if (autoEquipIfUnarmed && (wasNew || this.weaponIndex === 0)) {
      this.weaponIndex = idx;
      this.syncWeaponVisual();
    }
    return { weapon: w, wasNew, added };
  }

  selectWeaponSlot(slotIdx) {
    if (slotIdx < 0 || slotIdx >= this.weapons.length) return;
    const target = this.weapons[slotIdx];
    if (!target.unlocked) {
      this.onToast(`${target.name} not found yet — search Ann Arbor alleys & landmarks!`);
      return;
    }
    if (!target.infinite && target.ammo <= 0) {
      this.onToast(`${target.name} is out of ammo!`);
      return;
    }
    this.weaponIndex = slotIdx;
    this.syncWeaponVisual();
    this.audio.playClick();
  }

  cycleWeapon(dir = 1) {
    if (dir === 0) {
      if (!this.currentWeapon.unlocked) this.weaponIndex = 0;
      this.syncWeaponVisual();
      this.audio.playClick();
      return;
    }
    const len = this.weapons.length;
    for (let step = 1; step <= len; step++) {
      const candidate = (this.weaponIndex + dir * step + len * 4) % len;
      const w = this.weapons[candidate];
      if (w.unlocked && (w.infinite || w.ammo > 0)) {
        this.weaponIndex = candidate;
        this.syncWeaponVisual();
        this.audio.playClick();
        return;
      }
    }
  }

  takeDamage(amount) {
    if (this.health <= 0) return;
    if (this.armor > 0) {
      const absorbed = Math.min(this.armor, amount * 0.7);
      this.armor -= absorbed;
      amount -= absorbed;
    }
    this.health = Math.max(0, this.health - amount);
  }

  setVehicleGrace(seconds = 1.6, exitedVehicle = null) {
    this.vehicleGraceTimer = Math.max(this.vehicleGraceTimer, seconds);
    this.lastExitedVehicle = exitedVehicle;
    if (!exitedVehicle) {
      this.hitInvulnTimer = Math.max(this.hitInvulnTimer, seconds);
    }
  }

  applyVehicleImpact({ pushX = 0, pushZ = 0, knockVx = 0, knockVz = 0, damage = 0, hitInvuln = 0.8 } = {}) {
    if (this.inVehicle || this.inAircraft) return false;
    this.x += pushX;
    this.z += pushZ;

    const pr = 0.75;
    for (const c of this.world.colliders) {
      if (this.y > c.height || (c.minY !== undefined && this.y + 0.30 < c.minY)) continue;
      const cx = Math.max(c.minX, Math.min(this.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(this.z, c.maxZ));
      const dx = this.x - cx;
      const dz = this.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < pr * pr) {
        const d = Math.sqrt(dSq) || 0.001;
        this.x = cx + (dx / d) * pr;
        this.z = cz + (dz / d) * pr;
      }
    }
    this.resolvePropCollisions(0.65);

    if (knockVx !== 0 || knockVz !== 0) {
      this.knockbackVx = knockVx;
      this.knockbackVz = knockVz;
    }

    let dealtDamage = false;
    if (damage > 0 && this.hitInvulnTimer <= 0) {
      this.takeDamage(damage);
      this.hitInvulnTimer = hitInvuln;
      this.vy = Math.max(this.vy, 3.8);
      dealtDamage = true;
    }

    this.mesh.position.set(this.x, this.y, this.z);
    return dealtDamage;
  }

  resolvePropCollisions(pr = 0.65) {
    // 1. Solid Tier-1 circle colliders (tree trunks, heavy poles, statues, bollards) — smooth radial push-out
    if (this.world?.forEachNearbyCircleCollider) {
      this.world.forEachNearbyCircleCollider(this.x, this.z, pr + 1.1, (c) => {
        if (this.y > (c.height ?? 7.5) || (c.minY !== undefined && this.y + 0.30 < c.minY)) return;
        const minD = pr + c.r;
        const dx = this.x - c.x;
        const dz = this.z - c.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          if (dSq < 1e-6) {
            this.x = c.x - Math.sin(this.heading) * (minD + 0.02);
            this.z = c.z - Math.cos(this.heading) * (minD + 0.02);
          } else {
            const d = Math.sqrt(dSq);
            this.x = c.x + (dx / d) * minD;
            this.z = c.z + (dz / d) * minD;
          }
        }
      });
    }

    // 2. Tier-2 knockable small props (benches, trash cans, mailboxes, light posts, fences, cones) — gentle slide without snagging
    if (this.world?.forEachNearbyProp) {
      this.world.forEachNearbyProp(this.x, this.z, pr + 1.2, (p) => {
        if (p.knocked) return;
        if (this.y > (p.height ?? 3.2) || (p.baseY !== undefined && this.y + 0.55 < p.baseY)) return;
        const effR = Math.min(0.75, Math.max(0.26, (p.radius || 0.45) * 0.82));
        const minD = pr + effR;
        const dx = this.x - p.x;
        const dz = this.z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          if (dSq < 1e-6) {
            this.x = p.x - Math.sin(this.heading) * (minD + 0.02);
            this.z = p.z - Math.cos(this.heading) * (minD + 0.02);
          } else {
            const d = Math.sqrt(dSq);
            const push = (minD - d) * 0.92;
            this.x += (dx / d) * push;
            this.z += (dz / d) * push;
          }
        }
      });
    }
  }

  startParachute(heading = this.heading, forwardSpeed = 10) {
    this.isParachuting = true;
    this.heading = heading;
    this.parachuteSpeed = Math.max(5, Math.min(18, forwardSpeed));
    this.vy = 1.8;
    if (this.parachuteMesh) {
      this.parachuteMesh.visible = true;
      this.parachuteMesh.rotation.set(0, 0, 0);
    }
  }

  stopParachute() {
    this.isParachuting = false;
    this.parachuteSpeed = 0;
    if (this.parachuteMesh) {
      this.parachuteMesh.visible = false;
      this.parachuteMesh.rotation.set(0, 0, 0);
    }
  }

  tryEnterOrExitVehicle(pedMgr, onCrime) {
    if (this.isTubing && this.huronRiverMgr) {
      this.huronRiverMgr.stopTubing(this);
      return;
    }

    if (this.inAircraft && this.aircraftMgr) {
      this.aircraftMgr.exitOrBailoutAircraft(this);
      return;
    }

    if (this.inVehicle) {
      const v = this.inVehicle;
      v.isPlayerControlled = false;
      v.hasDriver = false;
      v.isParked = true;

      const sideX = -Math.cos(v.heading) * (v.spec.width * 0.5 + 1.3);
      const sideZ = Math.sin(v.heading) * (v.spec.width * 0.5 + 1.3);
      this.x = v.x + sideX;
      this.z = v.z + sideZ;
      this.resolvePropCollisions(0.65);
      this.y = Math.max(getSurfaceElevation(this.x, this.z), v.y);
      this.heading = v.heading;
      this.inVehicle = null;
      this.knockbackVx = 0;
      this.knockbackVz = 0;
      this.setVehicleGrace(1.35, v);
      if (this.mesh.parent !== this.scene) {
        this.scene.add(this.mesh);
      }
      if (this.rig?.contactShadow) this.rig.contactShadow.visible = true;
      resetCharacterPose(this.rig);
      this.mesh.visible = true;
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.set(0, this.heading, 0);
      this.syncWeaponVisual();
      this.audio.playDoor();
      return;
    }

    const nearPlane = this.aircraftMgr
      ? this.aircraftMgr.findNearestBoardableAircraft(this.x, this.z, 7.8)
      : null;
    const target = this.vehicleMgr.findNearestJackableVehicle(this.x, this.z, 6.5, { promote: true });
    if (nearPlane) {
      const dPlane = Math.hypot(nearPlane.x - this.x, nearPlane.z - this.z);
      const dCar = target ? Math.hypot(target.x - this.x, target.z - this.z) : Infinity;
      if (dPlane <= dCar + 2.5) {
        if (this.hasJetpack && this.jetpackMgr) {
          this.jetpackMgr.dropJetpack(this, { dropPickup: true, silent: false, reason: 'vehicle' });
        }
        this.aircraftMgr.boardAircraft(nearPlane, this);
        return;
      }
    }
    if (!target) return;

    if (this.hasJetpack && this.jetpackMgr) {
      this.jetpackMgr.dropJetpack(this, { dropPickup: true, silent: false, reason: 'vehicle' });
    }
    if (this.isSwimming || this.isWading) {
      this.isSwimming = false;
      this.isWading = false;
      this.currentSwimSpeed = 0;
      this._updateWaterRipples(RIVER_WATER_Y, false);
      resetCharacterPose(this.rig);
    }

    if (target.hasDriver) {
      const ejectX = target.x - Math.cos(target.heading) * (target.spec.width * 0.5 + 1.4);
      const ejectZ = target.z + Math.sin(target.heading) * (target.spec.width * 0.5 + 1.4);

      if (target.typeId === 'bicycle' && this.vehicleMgr.detachBicycleRider) {
        this.vehicleMgr.detachBicycleRider(target);
      } else if (target.typeId === 'scooter' && this.vehicleMgr.detachScooterRider) {
        this.vehicleMgr.detachScooterRider(target);
      }

      if (pedMgr) {
        const wasCop = target.isPolice;
        pedMgr.spawnEjectedDriver(ejectX, ejectZ, wasCop);
      }

      if (target.isPolice) {
        onCrime(1.6, 'HIJACKED AAPD INTERCEPTOR!', { isAgainstPolice: true, maxStars: 2 });
      } else {
        this.onToast(`Carjacked ${target.spec.name}!`);
        // In real GTA, carjacking a civilian car only triggers ★1 immediately if witnessed by police nearby
        // (or after a multi-carjacking spree within a short window)!
        onCrime(0.36, 'GRAND THEFT AUTO REPORTED!', { maxStars: 1 });
      }
    } else {
      this.onToast(`Entered ${target.spec.name}`);
    }

    target.isPlayerControlled = true;
    target.isParked = false;
    target.hasDriver = true;
    target.aiChase = false;
    target.isPursuing = false;
    target.aiFlee = false;

    this.inVehicle = target;
    this.knockbackVx = 0;
    this.knockbackVz = 0;
    if (target.typeId === 'scooter' || target.typeId === 'bicycle') {
      // Keep player visible & seated on open two-wheelers
      if (target.bodyGroup) {
        target.bodyGroup.add(this.mesh);
        this.mesh.position.set(0, target.typeId === 'scooter' ? 0.14 : 0.08, target.typeId === 'scooter' ? -0.26 : -0.30);
        this.mesh.rotation.set(0, 0, 0);
      }
      if (this.rig?.contactShadow) this.rig.contactShadow.visible = false;
      if (this.rig?.weaponProp) this.rig.weaponProp.visible = false;
      applyMotorcycleRiderPose(this.rig, target.steerSmooth || 0, target.bodyRoll || 0);
      this.mesh.visible = true;
    } else {
      this.mesh.visible = false;
    }
    this.audio.playDoor();
  }

  handleRiverSplash(v) {
    if (this.inVehicle === v) {
      v.isPlayerControlled = false;
      this.inVehicle = null;
      if (this.mesh.parent !== this.scene) {
        this.scene.add(this.mesh);
      }
      if (this.rig?.contactShadow) this.rig.contactShadow.visible = true;
      resetCharacterPose(this.rig);
      this.syncWeaponVisual();
      this.mesh.visible = true;
    }
    this.isSwimming = false;
    this.isWading = false;
    this.isTubing = false;
    this._updateWaterRipples(RIVER_WATER_Y, false);
    this.audio?.playWaterSplash?.(0.95);
    this.vehicleMgr.removeVehicle(v);
    this.z = this.z < RIVER_Z ? RIVER_Z - RIVER_HALF_WIDTH - 5 : RIVER_Z + RIVER_HALF_WIDTH + 5;
    const pr = 0.9;
    for (const c of this.world.colliders) {
      if (this.x + pr > c.minX && this.x - pr < c.maxX && this.z + pr > c.minZ && this.z - pr < c.maxZ) {
        this.z = this.z < RIVER_Z ? c.minZ - pr - 0.3 : c.maxZ + pr + 0.3;
      }
    }
    this.y = getSurfaceElevation(this.x, this.z);
    this.vy = 0;
    this.mesh.position.set(this.x, this.y, this.z);
    this.onToast('Sank ride in the Huron River! Swam ashore.', 'police');
  }

  fireOrSwing(pedMgr, onCrime) {
    if (this.inVehicle || this.isSwimming || this.isTubing || this.attackTimer > 0) return;
    const w = this.currentWeapon;
    if (!w.infinite && w.ammo <= 0) {
      const fallbackIdx = this.weapons[1]?.unlocked ? 1 : 0;
      this.weaponIndex = fallbackIdx;
      this.syncWeaponVisual();
      this.onToast(`${w.name} out of ammo! Switched to ${this.currentWeapon.name}.`);
      return;
    }

    this.attackTimer = w.cooldown;
    if (!w.infinite) w.ammo--;

    const fx = Math.sin(this.heading);
    const fz = Math.cos(this.heading);

    this.rig.armR.rotation.x = -1.55;
    this.rig.elbowR.rotation.x = -0.35;

    if (w.id === 'fists' || w.id === 'stick') {
      this.audio.playSwing();
      if (pedMgr) {
        pedMgr.checkMeleeHit(this.x, this.z, fx, fz, w.range, w.damage, onCrime);
      }
      for (const v of this.vehicleMgr.vehicles) {
        if (v.destroyed) continue;
        const dx = v.x - this.x;
        const dz = v.z - this.z;
        const dist = Math.hypot(dx, dz);
        if (dist < w.range + 2.2 && (dx * fx + dz * fz) > 0) {
          this.vehicleMgr.damageVehicle(v, w.damage * 0.65, true, onCrime);
          this.audio.playCrash(0.3);
        }
      }
    } else {
      this.audio.playShot(Boolean(w.explosive));
      const pellets = w.pellets || 1;
      const spread = w.spread || 0;
      const spd = w.speed || (w.explosive ? 64 : 96);
      const size = w.explosive ? 0.42 : w.id === 'shotgun' ? 0.16 : 0.2;
      const color = w.projColor || 0xffcb05;

      for (let p = 0; p < pellets; p++) {
        const angleJitter = pellets > 1
          ? ((p / (pellets - 1)) - 0.5) * spread * 2 + (Math.random() - 0.5) * 0.03
          : (Math.random() - 0.5) * spread;
        const ang = this.heading + angleJitter;
        const pfx = Math.sin(ang);
        const pfz = Math.cos(ang);

        const pMesh = new THREE.Mesh(
          new THREE.SphereGeometry(size, 6, 6),
          new THREE.MeshBasicMaterial({ color })
        );
        pMesh.position.set(this.x + fx * 1.1, this.y + 1.35, this.z + fz * 1.1);
        this.projGroup.add(pMesh);
        this.projectiles.push({
          mesh: pMesh,
          x: pMesh.position.x,
          y: pMesh.position.y,
          z: pMesh.position.z,
          vx: pfx * spd,
          vz: pfz * spd,
          distLeft: w.range,
          damage: w.damage,
          explosive: Boolean(w.explosive),
        });
      }
    }
  }

  update(dt, input, cameraYaw, pedMgr, onCrime) {
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.hitInvulnTimer = Math.max(0, this.hitInvulnTimer - dt);
    if (this.vehicleGraceTimer > 0) {
      this.vehicleGraceTimer = Math.max(0, this.vehicleGraceTimer - dt);
      if (this.vehicleGraceTimer <= 0) {
        this.lastExitedVehicle = null;
      }
    }
    this.idleClock += dt;

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const step = Math.hypot(p.vx, p.vz) * dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.distLeft -= step;
      p.mesh.position.set(p.x, p.y, p.z);

      let hit = p.distLeft <= 0;

      if (!hit) {
        for (const v of this.vehicleMgr.vehicles) {
          if (v === this.inVehicle) continue;
          if (Math.abs(p.x - v.x) < v.spec.length * 0.55 && Math.abs(p.z - v.z) < v.spec.length * 0.55) {
            this.vehicleMgr.damageVehicle(v, p.damage, true, onCrime);
            hit = true;
            break;
          }
        }
      }

      if (!hit && pedMgr && pedMgr.checkProjectileHit(p.x, p.z, p.explosive ? 6.5 : 1.4, p.damage, onCrime)) {
        hit = true;
      }

      if (!hit) {
        for (const c of this.world.colliders) {
          if (p.x >= c.minX && p.x <= c.maxX && p.z >= c.minZ && p.z <= c.maxZ) {
            hit = true;
            break;
          }
        }
      }

      if (!hit && this.world?.forEachNearbyCircleCollider) {
        this.world.forEachNearbyCircleCollider(p.x, p.z, 1.0, (c) => {
          if (p.y > (c.height ?? 7.5)) return;
          const dx = p.x - c.x;
          const dz = p.z - c.z;
          const hitR = c.r + 0.15;
          if (dx * dx + dz * dz <= hitR * hitR) {
            hit = true;
            return true;
          }
        });
      }

      if (hit) {
        if (p.explosive) {
          this.audio.playExplosion();
          for (let k = 0; k < 10; k++) {
            this.vehicleMgr.emitSmoke(
              p.x + (Math.random() - 0.5) * 4,
              1.1 + Math.random() * 2,
              p.z + (Math.random() - 0.5) * 4,
              k % 2 === 0 ? 0xff5500 : 0xfacc15,
              1.5,
              0.7
            );
          }
          for (const v of this.vehicleMgr.vehicles) {
            if (v === this.inVehicle) continue;
            if (Math.hypot(v.x - p.x, v.z - p.z) < 9.5) {
              this.vehicleMgr.damageVehicle(v, p.damage, true, onCrime);
            }
          }
          if (pedMgr) pedMgr.checkProjectileHit(p.x, p.z, 8.5, p.damage, onCrime);
        }
        this.projGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    if (this.inAircraft) {
      this.x = this.inAircraft.x;
      this.y = this.inAircraft.y;
      this.z = this.inAircraft.z;
      this.heading = this.inAircraft.heading;
      return;
    }

    if (this.inVehicle) {
      if (this.inVehicle.destroyed) {
        this.takeDamage(28);
        this.tryEnterOrExitVehicle(pedMgr, onCrime);
        return;
      }
      this.x = this.inVehicle.x;
      this.y = this.inVehicle.y;
      this.z = this.inVehicle.z;
      this.heading = this.inVehicle.heading;
      if (this.inVehicle.typeId === 'scooter' || this.inVehicle.typeId === 'bicycle') {
        if (this.inVehicle.bodyGroup && this.mesh.parent !== this.inVehicle.bodyGroup) {
          this.inVehicle.bodyGroup.add(this.mesh);
          this.mesh.position.set(0, this.inVehicle.typeId === 'scooter' ? 0.14 : 0.08, this.inVehicle.typeId === 'scooter' ? -0.26 : -0.30);
          this.mesh.rotation.set(0, 0, 0);
        }
        if (this.rig?.contactShadow) this.rig.contactShadow.visible = false;
        if (this.rig?.weaponProp) this.rig.weaponProp.visible = false;
        this.mesh.visible = true;
        applyMotorcycleRiderPose(this.rig, this.inVehicle.steerSmooth || 0, this.inVehicle.bodyRoll || 0);
      }
      return;
    }

    if (this.isParachuting) {
      const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
      const flare = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
      this.heading += turn * 1.45 * dt;
      this.parachuteSpeed = Math.max(4.0, Math.min(18.5, this.parachuteSpeed + flare * 8.0 * dt));
      this.vy = Math.max(input.backward ? -4.8 : -6.8, this.vy - 12.0 * dt);

      this.x += Math.sin(this.heading) * this.parachuteSpeed * dt;
      this.z += Math.cos(this.heading) * this.parachuteSpeed * dt;
      this.y += this.vy * dt;

      if (this.parachuteMesh) {
        this.parachuteMesh.rotation.z = -turn * 0.24;
      }

      const paraWaterY = getHuronRiverWaterLevel(this.idleClock);
      const paraRiverDepth = getHuronRiverDepth(this.x, this.z, paraWaterY, this.y);
      const paraGroundY = paraRiverDepth >= 0.50 ? paraWaterY : getSurfaceElevation(this.x, this.z, this.y);
      if (this.y <= paraGroundY + 0.08) {
        this.stopParachute();
        this.y = paraGroundY;
        this.vy = 0;
        if (paraRiverDepth >= 0.50) {
          this.isSwimming = true;
          this.audio?.playWaterSplash?.(0.75);
        } else {
          this.audio.playCurbThump(0.45);
        }
      }

      animateCharacterRig(this.rig, {
        walkCycle: this.idleClock * 2.0,
        speed: 0,
        isSprinting: false,
        isArmed: false,
        weaponId: 'fists',
        attackOverride: false,
        idleTime: this.idleClock,
      });
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.heading;
      if (this.rig?.contactShadow) {
        const aglPara = Math.max(0, this.y - paraGroundY);
        updateContactShadow(this.rig.contactShadow, aglPara, {
          maxHeight: 16.0,
          spreadRate: 0.04,
          scaleYInv: 1 / (this.mesh.scale.y || 1),
        });
      }
      return;
    }

    if (this.hasJetpack && this.jetpackMgr) {
      this._updateWaterRipples(RIVER_WATER_Y, false);
      this.jetpackMgr.updateFlight(dt, this, input, cameraYaw, pedMgr, onCrime);
      return;
    }

    // Active Huron River Inner-Tube Floating Pose & Ripple Rings
    const waterY = getHuronRiverWaterLevel(this.idleClock);
    if (this.isTubing) {
      const steer = this.huronRiverMgr ? this.huronRiverMgr.steerSmooth : 0;
      applyTubingPose(this.rig, { steerSmooth: steer, bobTime: this.idleClock });
      if (this.innerTubeVisual?.group) {
        this.innerTubeVisual.group.visible = true;
        this.innerTubeVisual.group.rotation.z = -steer * 0.14 + Math.sin(this.idleClock * 2.3) * 0.05;
        this.innerTubeVisual.group.rotation.x = Math.cos(this.idleClock * 2.0) * 0.05;
      }
      if (this.rig?.contactShadow) this.rig.contactShadow.visible = false;
      if (this.rig?.weaponProp) this.rig.weaponProp.visible = false;
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.heading;
      this._updateWaterRipples(waterY, true, 0.85 + Math.abs(steer) * 0.45);
      return;
    }

    const moveForward = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    const moveRight = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    // Check Huron River depth before movement to smoothly enter/continue swimming mode!
    const preRiverDepth = getHuronRiverDepth(this.x, this.z, waterY, this.y);
    const wasSwimming = this.isSwimming;
    const shouldSwim = wasSwimming
      ? (preRiverDepth >= 0.42 && this.y <= waterY + 0.55)
      : (preRiverDepth >= 0.50 && this.y <= waterY + 0.25);

    if (shouldSwim) {
      if (!wasSwimming) {
        this.isSwimming = true;
        this.isWading = false;
        this.audio?.playWaterSplash?.(this.vy < -3.0 ? 0.78 : 0.45);
        this.vy = 0;
      }

      // Downstream Huron River current (+X East): pushes idle & downriver swimmers, resists upriver (-X) strokes!
      const currentVx = getHuronRiverCurrentVx(this.x, this.z);
      let strokeSpeed = 0;
      let strokeVx = 0;
      let strokeVz = 0;
      if (moveForward !== 0 || moveRight !== 0) {
        const inputAngle = Math.atan2(moveRight, moveForward);
        this.heading = cameraYaw - inputAngle;
        strokeSpeed = (input.sprint ? 8.8 : 5.4) * (this.sprintMult || 1.0);
        strokeVx = Math.sin(this.heading) * strokeSpeed;
        strokeVz = Math.cos(this.heading) * strokeSpeed;

        // Hydrodynamic resistance when swimming upstream (-X) against the current, flow boost when swimming downstream (+X)
        if (strokeVx < 0) {
          strokeVx *= 0.84;
        } else if (strokeVx > 0) {
          strokeVx *= 1.06;
        }

        const upstreamEffort = strokeVx < -0.5 ? 1.15 : 1.0;
        this.swimCycle += dt * (input.sprint ? 9.8 : 6.0) * upstreamEffort;

        this.swimStrokeSfxTimer -= dt;
        if (this.swimStrokeSfxTimer <= 0) {
          this.audio?.playSwimStroke?.(Boolean(input.sprint));
          this.swimStrokeSfxTimer = input.sprint ? 0.29 : 0.44;
        }
      } else {
        this.swimCycle += dt * 2.4;
      }

      const netSwimVx = strokeVx + currentVx;
      const netSwimVz = strokeVz;
      this.x += netSwimVx * dt;
      this.z += netSwimVz * dt;
      this.currentSwimSpeed = Math.hypot(netSwimVx, netSwimVz);

      // Apply residual knockback if any
      if (Math.abs(this.knockbackVx) > 0.05 || Math.abs(this.knockbackVz) > 0.05) {
        this.x += this.knockbackVx * dt;
        this.z += this.knockbackVz * dt;
        const kbDamp = Math.max(0, 1 - 7.5 * dt);
        this.knockbackVx *= kbDamp;
        this.knockbackVz *= kbDamp;
      }

      const prSwim = 0.72;
      for (const c of this.world.colliders) {
        if (this.y > c.height || (c.minY !== undefined && this.y + 0.30 < c.minY)) continue;
        const cx = Math.max(c.minX, Math.min(this.x, c.maxX));
        const cz = Math.max(c.minZ, Math.min(this.z, c.maxZ));
        const dx = this.x - cx;
        const dz = this.z - cz;
        const dSq = dx * dx + dz * dz;
        if (dSq < prSwim * prSwim) {
          const d = Math.sqrt(dSq) || 0.001;
          this.x = cx + (dx / d) * prSwim;
          this.z = cz + (dz / d) * prSwim;
        }
      }
      this.resolvePropCollisions(0.65);
      this._resolveRiverBoulderCollisions(0.68);

      // Effortless climb/wade out onto any sloped bank, beach, launch ramp, or low wooden dock!
      const postRiverDepth = getHuronRiverDepth(this.x, this.z, waterY, this.y);
      if (postRiverDepth < 0.42) {
        this.isSwimming = false;
        this.isWading = postRiverDepth > 0.06;
        this.currentSwimSpeed = 0;
        this.y = getSurfaceElevation(this.x, this.z, this.y);
        this.vy = input.jump ? 5.5 : 0;
        resetCharacterPose(this.rig);
        this.syncWeaponVisual();
        if (this.rig?.contactShadow) this.rig.contactShadow.visible = true;
      } else {
        this.y += (waterY - this.y) * Math.min(1, 14 * dt);
        if (this.rig?.weaponProp) this.rig.weaponProp.visible = false;
        if (this.rig?.contactShadow) this.rig.contactShadow.visible = false;
        applySwimmingPose(this.rig, {
          swimCycle: this.swimCycle,
          speed: strokeSpeed,
          isFast: Boolean(input.sprint && strokeSpeed > 0),
          idleTime: this.idleClock,
        });
        this._updateWaterRipples(waterY, true, strokeSpeed > 0 ? (input.sprint ? 1.35 : 0.95) : 0.55);
        this.mesh.position.set(this.x, this.y, this.z);
        this.mesh.rotation.y = this.heading;
        return;
      }
    } else if (wasSwimming) {
      this.isSwimming = false;
      this.currentSwimSpeed = 0;
      resetCharacterPose(this.rig);
      this.syncWeaponVisual();
      if (this.rig?.contactShadow) this.rig.contactShadow.visible = true;
    }

    let currentSpeed = 0;
    const preWading = preRiverDepth > 0.06 && this.y <= waterY + 0.18;
    const wadeDrag = preWading ? 0.84 : 1.0;
    if (moveForward !== 0 || moveRight !== 0) {
      const inputAngle = Math.atan2(moveRight, moveForward);
      this.heading = cameraYaw - inputAngle;

      currentSpeed = (input.sprint ? 17.5 : 10.5) * (this.sprintMult || 1.0) * wadeDrag;
      this.x += Math.sin(this.heading) * currentSpeed * dt;
      this.z += Math.cos(this.heading) * currentSpeed * dt;
      this.walkCycle += dt * (input.sprint ? 15.5 : 9.8) * wadeDrag;
    }
    if (preWading && preRiverDepth > 0.16) {
      this.x += getHuronRiverCurrentVx(this.x, this.z) * 0.20 * dt;
    }

    if (Math.abs(this.knockbackVx) > 0.05 || Math.abs(this.knockbackVz) > 0.05) {
      this.x += this.knockbackVx * dt;
      this.z += this.knockbackVz * dt;
      const kbDamp = Math.max(0, 1 - 6.5 * dt);
      this.knockbackVx *= kbDamp;
      this.knockbackVz *= kbDamp;
    } else {
      this.knockbackVx = 0;
      this.knockbackVz = 0;
    }

    const pr = 0.75;
    for (const c of this.world.colliders) {
      if (this.y > c.height || (c.minY !== undefined && this.y + 0.30 < c.minY)) continue;
      const cx = Math.max(c.minX, Math.min(this.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(this.z, c.maxZ));
      const dx = this.x - cx;
      const dz = this.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < pr * pr) {
        const d = Math.sqrt(dSq) || 0.001;
        this.x = cx + (dx / d) * pr;
        this.z = cz + (dz / d) * pr;
      }
    }
    this.resolvePropCollisions(0.65);

    const groundY = getSurfaceElevation(this.x, this.z, this.y);
    const postDepth = getHuronRiverDepth(this.x, this.z, waterY, this.y);

    // Smooth instant transition if walking/jumping from bank into swimmable river depth this frame!
    if (postDepth >= 0.50 && this.y <= waterY + 0.28 && this.vy <= 0.5) {
      this.isSwimming = true;
      this.isWading = false;
      this.audio?.playWaterSplash?.(this.vy < -3.0 ? 0.78 : 0.45);
      this.vy = 0;
      this.y = waterY;
      if (this.rig?.weaponProp) this.rig.weaponProp.visible = false;
      if (this.rig?.contactShadow) this.rig.contactShadow.visible = false;
      applySwimmingPose(this.rig, {
        swimCycle: this.swimCycle,
        speed: currentSpeed * 0.6,
        isFast: Boolean(input.sprint && currentSpeed > 0),
        idleTime: this.idleClock,
      });
      this._updateWaterRipples(waterY, true, 0.95);
      this.mesh.position.set(this.x, this.y, this.z);
      this.mesh.rotation.y = this.heading;
      return;
    }

    if (input.jump && this.y <= groundY + 0.06) {
      this.vy = 11.5;
      this.audio.playJump();
    }

    if (this.y > groundY || this.vy > 0) {
      const wasUnderBridge = this.y < -0.32 && isOverBridgeDeck(this.x, this.z);
      this.y += this.vy * dt;
      this.vy -= 30 * dt;
      if (wasUnderBridge && this.y > -0.42) {
        this.y = -0.42;
        if (this.vy > 0) this.vy = 0;
      }
      if (postDepth >= 0.50 && this.y <= waterY + 0.12 && this.vy < 0) {
        // Plunged from a jump or bridge into deep Huron River water -> zero fall damage, enter swim!
        this.isSwimming = true;
        this.isWading = false;
        this.y = waterY;
        this.audio?.playWaterSplash?.(Math.min(1.0, 0.5 + Math.abs(this.vy) * 0.04));
        this.vy = 0;
        if (this.rig?.weaponProp) this.rig.weaponProp.visible = false;
        if (this.rig?.contactShadow) this.rig.contactShadow.visible = false;
        applySwimmingPose(this.rig, {
          swimCycle: this.swimCycle,
          speed: currentSpeed * 0.5,
          isFast: Boolean(input.sprint),
          idleTime: this.idleClock,
        });
        this._updateWaterRipples(waterY, true, 1.15);
        this.mesh.position.set(this.x, this.y, this.z);
        this.mesh.rotation.y = this.heading;
        return;
      }
      if (this.y <= groundY) {
        this.y = groundY;
        this.vy = 0;
      }
    } else {
      this.y += (groundY - this.y) * Math.min(1, 18 * dt);
    }

    this.isWading = postDepth > 0.06 && this.y <= waterY + 0.18;
    this._updateWaterRipples(waterY, this.isWading, currentSpeed > 0 ? 0.72 : 0.35);

    if (input.attack) {
      this.fireOrSwing(pedMgr, onCrime);
    }

    const w = this.currentWeapon;
    const isGun = w.id !== 'fists' && w.id !== 'stick';
    animateCharacterRig(this.rig, {
      walkCycle: this.walkCycle,
      speed: currentSpeed,
      isSprinting: Boolean(input.sprint && currentSpeed > 0),
      isArmed: isGun,
      weaponId: w.id,
      attackOverride: this.attackTimer > 0,
      idleTime: this.idleClock,
    });

    this.mesh.position.set(this.x, this.y, this.z);
    this.mesh.rotation.y = this.heading;
    if (this.rig?.contactShadow) {
      const agl = Math.max(0, this.y - groundY);
      updateContactShadow(this.rig.contactShadow, agl, {
        maxHeight: 7.5,
        spreadRate: 0.06,
        scaleYInv: 1 / (this.mesh.scale.y || 1),
      });
    }
  }
}
