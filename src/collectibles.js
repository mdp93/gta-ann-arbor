import * as THREE from 'three';
import { getSurfaceElevation } from './worldData.js';
import { WEAPONS } from './player.js';

// 22 Citywide Hidden Weapon Stashes (Respawn after 45s like classic GTA III / Vice City!)
export const WEAPON_SPAWNS = [
  // Yost Hockey Stick (Melee)
  { weaponId: 'stick',    x: 14.8,   z: 66.0,   location: 'Angell Hall Steps' },
  { weaponId: 'stick',    x: -55.0,  z: 214.0,  location: 'Yost Ice Arena Plaza' },
  { weaponId: 'stick',    x: -158.0, z: -522.0, location: 'Bursley Hall Courtyard' },

  // 9mm Pistol
  { weaponId: 'pistol',   x: -74.5,  z: -88.0,  location: 'Downtown Graffiti Alley' },
  { weaponId: 'pistol',   x: -137.0, z: -255.2, location: 'Amtrak Station Boarding Platform' },
  { weaponId: 'pistol',   x: -270.5, z: -14.0,  location: 'Fleetwood / Main St Alley' },
  { weaponId: 'pistol',   x: 28.0,   z: -74.0,  location: 'North Quad Courtyard' },
  { weaponId: 'pistol',   x: -292.0, z: -342.0, location: 'Argo West Huron River Trail' },

  // Sawed-Off Shotgun
  { weaponId: 'shotgun',  x: -270.5, z: 18.0,   location: '8 Ball Saloon Back Alley' },
  { weaponId: 'shotgun',  x: -246.0, z: -343.8, location: 'Argo Canoe Livery Dock' },
  { weaponId: 'shotgun',  x: -155.0, z: 205.0,  location: "Behind Maize 'n' Spray" },
  { weaponId: 'shotgun',  x: -313.5, z: -438.5, location: 'Kellogg Eye Parking Deck Edge' },

  // Rapid SMG
  { weaponId: 'smg',      x: -57.0,  z: 15.0,   location: 'Nickels Arcade West Courtyard' },
  { weaponId: 'smg',      x: -152.5, z: -189.5, location: "Zingerman's Courtyard Tent" },
  { weaponId: 'smg',      x: 155.0,  z: 127.5,  location: "Behind Rick's American Cafe" },
  { weaponId: 'smg',      x: -154.5, z: -630.5, location: 'NCRB Outdoor Courts Corner' },

  // Assault Carbine (M4)
  { weaponId: 'rifle',    x: 78.0,   z: -339.5, location: 'Huron Towers Riverfront Pool' },
  { weaponId: 'rifle',    x: 56.0,   z: 182.0,  location: 'Michigan Law Quad Cloister' },
  { weaponId: 'rifle',    x: 253.0,  z: -519.5, location: 'Ford Robotics Test Pad' },
  { weaponId: 'rifle',    x: -269.5, z: -538.0, location: 'Beekman South Tower Rear Alcove' },

  // Rocket Launcher
  { weaponId: 'launcher', x: -135.0, z: 276.0,  location: 'Big House North Tunnel' },
  { weaponId: 'launcher', x: 302.0,  z: 45.0,   location: 'The Arb Overlook Gazebo' },
];

// 38 Classic GTA III / Vice City Hidden Packages tucked in obscure alleys, courtyards & quiet map edges across Ann Arbor!
export const HIDDEN_PACKAGE_SPOTS = [
  { id: 1,  x: -261.5, z: -354.0, hint: 'Behind Argo Canoe Livery West Corner' },
  { id: 2,  x: -159.0, z: -96.0,  hint: 'Pretzel Bell / Justice Center Back Alley' },
  { id: 3,  x: -352.0, z: -75.0,  hint: 'West Alley Behind The Earle' },
  { id: 4,  x: -162.5, z: 15.0,   hint: 'Jolly Pumpkin & AADL Back Alley' },
  { id: 5,  x: -162.0, z: 86.0,   hint: 'Shinola & The Ark Alley Corner' },
  { id: 6,  x: -349.5, z: 102.0,  hint: 'Behind Washtenaw Dairy' },
  { id: 7,  x: -35.0,  z: 15.0,   hint: 'Nickels Arcade Glass Galleria' },
  { id: 8,  x: -37.0,  z: -58.0,  hint: 'State & Michigan Theater Passage' },
  { id: 9,  x: -54.0,  z: 102.0,  hint: 'Michigan Union / West Quad Courtyard' },
  { id: 10, x: 86.0,   z: 56.0,   hint: 'Behind Randall Lab Alcove' },
  { id: 11, x: 39.0,   z: 114.0,  hint: 'UMMA / Hatcher Library Narrow Gap' },
  { id: 12, x: 89.5,   z: -62.0,  hint: 'Rear of Hill Auditorium' },
  { id: 13, x: -54.0,  z: -158.0, hint: 'Braun Court & Kerrytown Courtyard' },
  { id: 14, x: -52.0,  z: -258.5, hint: 'Amtrak Tracks West of Gandy Dancer' },
  { id: 15, x: 203.5,  z: -75.0,  hint: 'Couzens Hall / Nursing Rear Passage' },
  { id: 16, x: 342.0,  z: -72.0,  hint: 'Deep Nichols Arboretum Trail' },
  { id: 17, x: 365.0,  z: -259.0, hint: 'East Huron River Bank Edge' },
  { id: 18, x: -42.0,  z: 357.0,  hint: 'Rear of Crisler Center' },
  { id: 19, x: 290.0,  z: -678.0, hint: 'Behind NCRC Research Complex' },
  { id: 20, x: -84.5,  z: -520.0, hint: 'Stamps Studio North Courtyard Edge' },
  // Underserved Expansion Areas (North Campus Expansion, Huron High, Burns Park / South U, South Side)
  { id: 21, x: 473.4,  z: -663.2, hint: 'Behind Mcity Urban Cafe Truss Facade' },
  { id: 22, x: 356.0,  z: -629.0, hint: 'UMTRI Rear Loading Bay Alcove' },
  { id: 23, x: 210.0,  z: -650.0, hint: 'Northwood IV Wooded Courtyard' },
  { id: 24, x: 186.0,  z: -826.0, hint: 'Behind Kroger Loading Dock' },
  { id: 25, x: -157.5, z: -778.0, hint: 'Behind Lucky Kitchen & No Thai! Plaza' },
  { id: 26, x: 661.0,  z: -636.0, hint: 'DoubleTree Courtyard Corner' },
  { id: 27, x: 156.0,  z: 373.5,  hint: 'Behind Burns Park Warming House' },
  { id: 28, x: 205.0,  z: 187.0,  hint: 'South U Rendezvous Rear Alley' },
  { id: 29, x: 192.8,  z: -472.5, hint: 'Behind Huron High Bleachers & Press Box' },
  { id: 30, x: -135.0, z: 529.0,  hint: 'UM Golf Course Far Green Bunker' },
  { id: 31, x: 336.0,  z: 1020.0, hint: 'Behind Costco Wholesale Loading Dock' },
  { id: 32, x: -152.0, z: 1042.5, hint: 'Behind ARB Michigan Flyers Hangar' },
  // West of Broadway, NCRB & Argo / Huron Riverfront
  { id: 33, x: -314.5, z: -466.0, hint: 'Behind Kellogg Eye Parking Deck NW Corner' },
  { id: 34, x: -252.0, z: -679.0, hint: 'Behind Information Entropy Rear Alcove' },
  { id: 35, x: -269.5, z: -598.0, hint: 'Beekman on Broadway Rear Podium Courtyard' },
  { id: 36, x: -176.0, z: -692.5, hint: 'Behind NCRB Rear Gym & Fieldhouse Wing' },
  { id: 37, x: -220.5, z: -337.5, hint: 'Argo Canoe Livery East Dock Boulders' },
  { id: 38, x: -176.5, z: -337.5, hint: 'Broadway River Landing Bank Boulders' },
];

// Build a detailed floating 3D miniature weapon mesh inside a glowing color-coded GTA pickup halo!
function buildWeaponPickupMesh(weaponId, glowHex) {
  const root = new THREE.Group();

  const glowMat = new THREE.MeshBasicMaterial({ color: glowHex, side: THREE.DoubleSide });
  const auraMat = new THREE.MeshBasicMaterial({
    color: glowHex,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.82 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.88 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.28, metalness: 0.78 });

  // Ground neon ring + soft glowing cylinder aura
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.96, 24), glowMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  root.add(ring);

  const aura = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.65, 16, 1, true), auraMat);
  aura.position.y = 0.85;
  root.add(aura);

  // Rotating floating 3D weapon icon pivot
  const spin = new THREE.Group();
  spin.position.y = 1.05;
  root.add(spin);

  if (weaponId === 'stick') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 8), woodMat);
    shaft.rotation.z = 0.65;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.05), metalMat);
    blade.position.set(-0.55, -0.52, 0);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.145, 0.055), goldMat);
    tape.position.set(-0.56, -0.52, 0);
    spin.add(shaft, blade, tape);
  } else if (weaponId === 'pistol') {
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.1), chromeMat);
    slide.position.set(0.06, 0.08, 0);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 0.09), metalMat);
    grip.position.set(-0.14, -0.1, 0);
    grip.rotation.z = 0.24;
    spin.add(slide, grip);
  } else if (weaponId === 'shotgun') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.1), woodMat);
    stock.position.set(-0.38, -0.06, 0);
    stock.rotation.z = 0.18;
    const barrels = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.1, 0.13), metalMat);
    barrels.position.set(0.2, 0.04, 0);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.14), woodMat);
    pump.position.set(0.16, -0.04, 0);
    spin.add(stock, barrels, pump);
  } else if (weaponId === 'smg') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.11), metalMat);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.08), goldMat);
    mag.position.set(0.06, -0.22, 0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 8), chromeMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.44, 0.03, 0);
    spin.add(body, mag, barrel);
  } else if (weaponId === 'rifle') {
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.18, 0.1), metalMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.55, 8), metalMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.62, 0.04, 0);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.09), metalMat);
    stock.position.set(-0.54, -0.02, 0);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.08), chromeMat);
    mag.position.set(0.1, -0.2, 0);
    mag.rotation.z = -0.22;
    const scope = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.09), goldMat);
    scope.position.set(0.02, 0.14, 0);
    spin.add(receiver, barrel, stock, mag, scope);
  } else {
    // Rocket Launcher
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.15, 1.35, 12),
      new THREE.MeshStandardMaterial({ color: 0x00274c, roughness: 0.38, metalness: 0.45 })
    );
    tube.rotation.z = Math.PI / 2;
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.22, 12), goldMat);
    bell.rotation.z = Math.PI / 2;
    bell.position.x = -0.72;
    const warhead = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.32, 10),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
    );
    warhead.rotation.z = -Math.PI / 2;
    warhead.position.x = 0.82;
    spin.add(tube, bell, warhead);
  }

  return { root, spin };
}

// Build a GTA III / Vice City Hidden Package (Jade-Emerald & Maize-Gold Contraband Idol Parcel!)
function buildHiddenPackageMesh() {
  const root = new THREE.Group();

  const emeraldRingMat = new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x059669,
    emissive: 0x065f46,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.55,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffcb05,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.2,
    metalness: 0.88,
  });

  const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.82, 22), emeraldRingMat);
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.08;
  root.add(baseRing);

  const spin = new THREE.Group();
  spin.position.y = 0.95;
  root.add(spin);

  // Sculpted Jade Idol / Contraband Parcel wrapped in Golden Straps + Block 'M' Medallion Crown!
  const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.48), jadeMat);
  parcel.castShadow = true;
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.59, 0.1), goldMat);
  const strap2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.59, 0.51), goldMat);
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), goldMat);
  crown.position.y = 0.46;
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.03, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  spin.add(parcel, strap1, strap2, crown, halo);

  return { root, spin };
}

export class CollectiblesManager {
  constructor(scene, audio, callbacks) {
    this.scene = scene;
    this.audio = audio;
    this.cb = callbacks; // { onToast, onBanner }

    this.group = new THREE.Group();
    scene.add(this.group);

    this.weaponNodes = [];
    this.packageNodes = [];
    this.collectedPackages = new Set();
    this.totalPackages = HIDDEN_PACKAGE_SPOTS.length;
    this.clock = 0;

    this.initSpawns();
  }

  initSpawns() {
    const weaponById = Object.fromEntries(WEAPONS.map((w) => [w.id, w]));

    for (const sp of WEAPON_SPAWNS) {
      const spec = weaponById[sp.weaponId];
      if (!spec) continue;
      const { root, spin } = buildWeaponPickupMesh(sp.weaponId, spec.color || 0xffcb05);
      const baseY = getSurfaceElevation(sp.x, sp.z);
      root.position.set(sp.x, baseY, sp.z);
      this.group.add(root);
      this.weaponNodes.push({
        ...sp,
        spec,
        root,
        spin,
        baseY,
        respawnTimer: 0,
        phase: Math.random() * Math.PI * 2,
      });
    }

    for (const pk of HIDDEN_PACKAGE_SPOTS) {
      const { root, spin } = buildHiddenPackageMesh();
      const baseY = getSurfaceElevation(pk.x, pk.z);
      root.position.set(pk.x, baseY, pk.z);
      this.group.add(root);
      this.packageNodes.push({
        ...pk,
        root,
        spin,
        baseY,
        collected: false,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, player) {
    this.clock += dt;

    // 1. Update & Check Citywide Hidden Weapon Pickups
    for (const wn of this.weaponNodes) {
      if (wn.respawnTimer > 0) {
        wn.respawnTimer -= dt;
        if (wn.respawnTimer <= 0) {
          wn.root.visible = true;
        }
        continue;
      }

      wn.spin.rotation.y = this.clock * 2.2 + wn.phase;
      wn.spin.position.y = 1.02 + Math.sin(this.clock * 3.4 + wn.phase) * 0.14;

      // Collectible on foot (classic GTA pickup behavior!)
      if (!player.inVehicle && !player.inAircraft && (player.y || 0) < 4.5 && Math.hypot(player.x - wn.x, player.z - wn.z) < 2.5) {
        const res = player.grantWeapon(wn.weaponId);
        if (res) {
          wn.root.visible = false;
          wn.respawnTimer = 45; // Respawns after 45s
          this.audio.playCash();
          if (res.wasNew) {
            const ammoNote = res.added > 0 ? ` (+${res.added} AMMO)` : '';
            this.cb.onToast(`NEW WEAPON: ${res.weapon.name}${ammoNote}!`, 'cash');
          } else if (res.added > 0) {
            this.cb.onToast(`${res.weapon.name} +${res.added} AMMO`, 'cash');
          } else {
            this.cb.onToast(`Equipped ${res.weapon.name}`);
          }
        }
      }
    }

    // 2. Update & Check GTA III / Vice City Hidden Packages!
    for (const pk of this.packageNodes) {
      if (pk.collected) continue;

      pk.spin.rotation.y = -this.clock * 2.6 + pk.phase;
      pk.spin.position.y = 0.94 + Math.sin(this.clock * 4.0 + pk.phase) * 0.15;

      if (!player.inVehicle && !player.inAircraft && (player.y || 0) < 4.5 && Math.hypot(player.x - pk.x, player.z - pk.z) < 2.5) {
        pk.collected = true;
        this.collectedPackages.add(pk.id);
        this.group.remove(pk.root);

        const count = this.collectedPackages.size;
        const baseGift = 750;
        player.cash += baseGift;
        player.armor = Math.min(100, player.armor + 25);

        // Classic GTA Milestone Bonuses every 5 Hidden Packages!
        if (count === this.totalPackages) {
          player.cash += 20000;
          player.health = 100;
          player.armor = 100;
          for (const w of WEAPONS) {
            if (w.id !== 'fists') player.grantWeapon(w.id, w.infinite ? 0 : w.pickupAmmo * 3, false);
          }
          this.audio.playMissionPassed();
          this.cb.onBanner(
            `ALL ${this.totalPackages} HIDDEN PACKAGES!`,
            '+$20,750 JACKPOT • FULL ARSENAL UNLOCKED!',
            'gold',
            4.2
          );
        } else if (count % 5 === 0) {
          const milestoneCash = count * 500;
          player.cash += milestoneCash;
          player.health = 100;
          player.armor = 100;
          if (count === 10) {
            player.grantWeapon('shotgun', 24, false);
            player.grantWeapon('smg', 120, false);
          } else if (count === 15) {
            player.grantWeapon('rifle', 120, false);
          } else if (count === 20) {
            player.grantWeapon('launcher', 6, false);
          } else if (count >= 25) {
            player.grantWeapon('rifle', 150, false);
            player.grantWeapon('launcher', 4, false);
          }
          this.audio.playMissionPassed();
          this.cb.onBanner(
            `HIDDEN PACKAGE ${count} OF ${this.totalPackages}!`,
            `MILESTONE BONUS +$${(baseGift + milestoneCash).toLocaleString()} & ARMOR!`,
            'gold',
            3.2
          );
        } else {
          this.audio.playCash();
          this.cb.onBanner(
            `HIDDEN PACKAGE ${count} OF ${this.totalPackages}`,
            `+$${baseGift} CASH GIFT • ${pk.hint.toUpperCase()}`,
            'gold',
            2.3
          );
        }
        this.cb.onToast(`Hidden Package ${count}/${this.totalPackages} (+$${baseGift})`, 'cash');
      }
    }
  }
}
