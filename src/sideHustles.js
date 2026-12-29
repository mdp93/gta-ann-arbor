import * as THREE from 'three';
import { computeGpsPath, getSurfaceElevation } from './worldData.js';

// Campus & downtown stops for Rideshare / Taxi
export const RIDESHARE_STOPS = [
  { id: 'union', name: 'Michigan Union', x: -12, z: 104 },
  { id: 'duderstadt', name: 'North Campus Quad / Duderstadt', x: -94, z: -391 },
  { id: 'kerrytown', name: 'Kerrytown Market', x: -99, z: -209 },
  { id: 'amtrak', name: 'Amtrak Station', x: -221, z: -231 },
  { id: 'main_st', name: 'Main Street', x: -209, z: -19 },
  { id: 'state_lib', name: 'State St / Liberty', x: 11, z: -19 },
  { id: 'south_u', name: 'South University Ave', x: 131, z: 156 },
  { id: 'stadium', name: 'The Big House', x: -209, z: 251 },
];

// Food Delivery pickup spots (Zingerman's Deli & Fleetwood Diner)
export const DELIVERY_PICKUPS = [
  { id: 'zingermans', name: "Zingerman's Deli", x: -159.5, z: -188.5, beaconX: -146, beaconZ: -206 },
  { id: 'fleetwood', name: 'Fleetwood Diner', x: -287.5, z: -3.5, beaconX: -289, beaconZ: -18 },
];

// Food Delivery drop-off destinations
export const DELIVERY_DROPOFFS = [
  { id: 'diag', name: 'The Diag / Angell Hall', x: 11, z: 60 },
  { id: 'ross', name: 'Ross School of Business', x: 131, z: 156 },
  { id: 'hospital', name: 'University Hospital', x: 119, z: -231 },
  { id: 'bursley', name: 'Bursley Hall (North Campus)', x: -194, z: -535 },
  { id: 'huron_towers', name: 'Huron Towers', x: 163, z: -369 },
  { id: 'tower_plaza', name: 'Tower Plaza', x: -99, z: 71 },
  { id: 'yost', name: 'Yost Ice Arena', x: 11, z: 251 },
];

// Fixed Blue Bus loop of campus bus bay stops
export const BLUE_BUS_STOPS = [
  { id: 'central', name: 'Central Campus / Diag', x: 11, z: -19 },
  { id: 'hospital', name: 'UM Hospital Bay', x: 119, z: -231 },
  { id: 'duderstadt', name: 'North Campus Quad / Beal', x: 173, z: -468 },
  { id: 'pierpont', name: 'Pierpont Commons / Bonisteel', x: -85, z: -369 },
];

// Start beacons placed in the world (soft distinct colors vs bright gold story missions)
const START_BEACON_DEFS = [
  { id: 'delivery_zingermans', kind: 'delivery', label: "DELIVERY: ZINGERMAN'S", shortLabel: 'D', color: 0xfb923c, x: -146, z: -206, pickupIdx: 0 },
  { id: 'delivery_fleetwood', kind: 'delivery', label: 'DELIVERY: FLEETWOOD', shortLabel: 'D', color: 0xfb923c, x: -289, z: -18, pickupIdx: 1 },
  { id: 'bus_central', kind: 'bus', label: 'BLUE BUS ROUTE (CENTRAL)', shortLabel: 'B', color: 0x60a5fa, x: 17, z: -19, stopIdx: 0 },
  { id: 'bus_north', kind: 'bus', label: 'BLUE BUS ROUTE (NORTH)', shortLabel: 'B', color: 0x60a5fa, x: 173, z: -454, stopIdx: 2 },
];

function createHustleBeacon(color = 0x38bdf8, radius = 4.2) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.72, radius, 28),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.22;
  group.add(ring);

  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, 11, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  pillar.position.y = 5.5;
  group.add(pillar);

  return group;
}

function createPassengerMarker() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 1.35, 10),
    new THREE.MeshStandardMaterial({ color: 0xffcb05, roughness: 0.5 })
  );
  body.position.y = 0.75;
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.6 })
  );
  head.position.y = 1.65;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.45, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  group.add(body, head, ring);
  return group;
}

export class SideHustleManager {
  constructor(scene, vehicleMgr, missionMgr, audio, callbacks) {
    this.scene = scene;
    this.vehicleMgr = vehicleMgr;
    this.missionMgr = missionMgr;
    this.audio = audio;
    this.cb = callbacks || {};

    this.active = null; // { kind: 'rideshare'|'delivery'|'bus', ... }
    this.gpsPath = [];

    // Persistent stats
    this.stats = {
      totalCompleted: 0,
      totalEarnings: 0,
      bestRideshareStreak: 0,
      bestBusLoops: 0,
      rideshareCompleted: 0,
      deliveryCompleted: 0,
      busStopsCompleted: 0,
    };

    // Start beacons in world
    this.startBeaconGroup = new THREE.Group();
    this.startBeacons = [];
    for (const def of START_BEACON_DEFS) {
      const mesh = createHustleBeacon(def.color, 3.6);
      const y = getSurfaceElevation(def.x, def.z);
      mesh.position.set(def.x, y, def.z);
      this.startBeaconGroup.add(mesh);
      this.startBeacons.push({ def, mesh });
    }
    this.scene.add(this.startBeaconGroup);

    // Active objective beacon
    this.objectiveBeacon = createHustleBeacon(0x38bdf8, 5.0);
    this.objectiveBeacon.visible = false;
    this.scene.add(this.objectiveBeacon);

    // Waiting student NPC mesh for rideshare pickup
    this.passengerMesh = createPassengerMarker();
    this.passengerMesh.visible = false;
    this.scene.add(this.passengerMesh);

    this.clock = 0;
  }

  getSaveData() {
    return { ...this.stats };
  }

  loadSaveData(data) {
    if (!data || typeof data !== 'object') return;
    for (const key of Object.keys(this.stats)) {
      if (typeof data[key] === 'number' && Number.isFinite(data[key])) {
        this.stats[key] = data[key];
      }
    }
  }

  isStoryMissionActive() {
    return Boolean(this.missionMgr && this.missionMgr.active);
  }

  isPassengerVehicle(veh) {
    if (!veh) return false;
    const id = veh.typeId || veh.type?.id || '';
    return id !== 'bus' && id !== 'bike' && id !== 'snowplow';
  }

  isBusVehicle(veh) {
    if (!veh) return false;
    const id = veh.typeId || veh.type?.id || '';
    return id === 'bus';
  }

  getNearbyStartBeacon(player) {
    if (this.active || this.isStoryMissionActive()) return null;
    for (const { def } of this.startBeacons) {
      if (Math.hypot(player.x - def.x, player.z - def.z) < 6.0) {
        return def;
      }
    }
    return null;
  }

  // Triggered by [V] keybind
  toggleOrStart(player) {
    if (this.isStoryMissionActive()) {
      this.cb.onToast?.('FINISH ACTIVE MISSION FIRST!', 'warn');
      return false;
    }

    if (this.active) {
      // If active, [V] cancels or notifies to use [X]
      this.cancel('SIDE HUSTLE ENDED');
      return true;
    }

    // 1. Check nearby start beacon first (Delivery or Blue Bus)
    const nearby = this.getNearbyStartBeacon(player);
    if (nearby) {
      if (nearby.kind === 'delivery') {
        return this.startDelivery(player, nearby.pickupIdx);
      }
      if (nearby.kind === 'bus') {
        return this.startBlueBus(player, nearby.stopIdx, true);
      }
    }

    // 2. If driving a bus -> start Blue Bus Route
    if (player.inVehicle && this.isBusVehicle(player.inVehicle)) {
      return this.startBlueBus(player, 0, false);
    }

    // 3. If driving a passenger vehicle -> start Rideshare / Taxi
    if (player.inVehicle && this.isPassengerVehicle(player.inVehicle)) {
      return this.startRideshare(player);
    }

    this.cb.onToast?.('GET IN A CAR FOR RIDESHARE, BUS FOR ROUTE, OR VISIT A HUSTLE BEACON', 'info');
    return false;
  }

  cancel(reason = 'SIDE HUSTLE CANCELLED') {
    if (!this.active) return;
    this.active = null;
    this.gpsPath = [];
    this.objectiveBeacon.visible = false;
    this.passengerMesh.visible = false;
    this.audio?.playFail?.();
    this.cb.onToast?.(reason, 'warn');
  }

  // --- 1. RIDESHARE / TAXI ---
  startRideshare(player, streak = 0) {
    if (this.isStoryMissionActive()) return false;

    const pickup = RIDESHARE_STOPS[Math.floor(Math.random() * RIDESHARE_STOPS.length)];
    this.active = {
      kind: 'rideshare',
      phase: 'pickup', // 'pickup' | 'dropoff'
      pickup,
      dropoff: null,
      timer: 55,
      maxTimer: 55,
      streak,
      crashes: 0,
      lastVehHp: player.inVehicle ? player.inVehicle.hp : 100,
      objective: `Pick up student at ${pickup.name}`,
      targetPos: { x: pickup.x, z: pickup.z },
      label: 'RIDESHARE / TAXI',
    };

    this.updateObjectiveVisuals(player, 0x38bdf8);
    this.passengerMesh.visible = true;
    this.passengerMesh.position.set(pickup.x, getSurfaceElevation(pickup.x, pickup.z), pickup.z);
    this.audio?.playClick?.();
    this.cb.onToast?.(`RIDESHARE: PICK UP AT ${pickup.name.toUpperCase()}`, 'info');
    return true;
  }

  // --- 2. FOOD DELIVERY ---
  startDelivery(player, pickupIdx = 0) {
    if (this.isStoryMissionActive()) return false;

    const pickup = DELIVERY_PICKUPS[pickupIdx] || DELIVERY_PICKUPS[0];
    const dropoff = DELIVERY_DROPOFFS[Math.floor(Math.random() * DELIVERY_DROPOFFS.length)];
    const dist = Math.hypot(dropoff.x - player.x, dropoff.z - player.z);
    const timeLimit = Math.max(45, Math.min(95, Math.round(dist * 0.2 + 30)));

    this.active = {
      kind: 'delivery',
      phase: 'dropoff',
      pickup,
      dropoff,
      timer: timeLimit,
      maxTimer: timeLimit,
      integrity: 100,
      lastVehHp: player.inVehicle ? player.inVehicle.hp : 100,
      objective: `Deliver ${pickup.name} order to ${dropoff.name}`,
      targetPos: { x: dropoff.x, z: dropoff.z },
      label: `DELIVERY: ${pickup.name.toUpperCase()}`,
    };

    this.passengerMesh.visible = false;
    this.updateObjectiveVisuals(player, 0xf97316);
    this.audio?.playHustlePickup?.();
    this.cb.onToast?.(`ORDER READY! DELIVER TO ${dropoff.name.toUpperCase()}`, 'info');
    return true;
  }

  // --- 3. BLUE BUS ROUTE ---
  startBlueBus(player, startStopIdx = 0, spawnBusIfNeeded = false) {
    if (this.isStoryMissionActive()) return false;

    if (spawnBusIfNeeded && (!player.inVehicle || !this.isBusVehicle(player.inVehicle))) {
      const stop = BLUE_BUS_STOPS[startStopIdx] || BLUE_BUS_STOPS[0];
      const bus = this.vehicleMgr.spawnVehicle('bus', stop.x, stop.z + 6, 0, {
        isParked: false,
        persistent: true,
      });
      if (bus) {
        if (player.inVehicle) {
          player.inVehicle.isPlayerControlled = false;
        }
        player.inVehicle = bus;
        bus.isPlayerControlled = true;
        player.mesh.visible = false;
        player.x = bus.x;
        player.z = bus.z;
      }
    }

    const nextIdx = (startStopIdx + 1) % BLUE_BUS_STOPS.length;
    const nextStop = BLUE_BUS_STOPS[nextIdx];
    this.active = {
      kind: 'bus',
      stopIdx: nextIdx,
      stopsCompleted: 0,
      loopsCompleted: 0,
      boardProgress: 0, // seconds stopped inside beacon (need 2.2s)
      boardRequired: 2.2,
      timer: 65,
      maxTimer: 65,
      objective: `Drive to ${nextStop.name} (${nextIdx + 1}/${BLUE_BUS_STOPS.length})`,
      targetPos: { x: nextStop.x, z: nextStop.z },
      label: 'BLUE BUS ROUTE',
    };

    this.passengerMesh.visible = false;
    this.updateObjectiveVisuals(player, 0x3b82f6);
    this.audio?.playHustlePickup?.();
    this.cb.onToast?.(`BLUE BUS ROUTE STARTED • NEXT: ${nextStop.name.toUpperCase()}`, 'info');
    return true;
  }

  updateObjectiveVisuals(player, colorHex) {
    if (!this.active || !this.active.targetPos) {
      this.objectiveBeacon.visible = false;
      this.gpsPath = [];
      return;
    }
    const { x, z } = this.active.targetPos;
    this.objectiveBeacon.visible = true;
    this.objectiveBeacon.position.set(x, getSurfaceElevation(x, z), z);
    this.objectiveBeacon.traverse((child) => {
      if (child.material && child.material.color) {
        child.material.color.setHex(colorHex);
      }
    });
    this.gpsPath = computeGpsPath(player.x, player.z, x, z);
  }

  update(dt, player) {
    this.clock += dt;

    // Show/hide start beacons when free-roaming
    const showStart = !this.active && !this.isStoryMissionActive();
    this.startBeaconGroup.visible = showStart;
    if (showStart) {
      for (const { mesh } of this.startBeacons) {
        mesh.rotation.y = this.clock * 1.4;
      }
    }

    // Cancel automatically if a story mission starts
    if (this.active && this.isStoryMissionActive()) {
      this.cancel('SIDE HUSTLE PAUSED FOR MISSION');
      return;
    }

    if (!this.active) return;

    const a = this.active;
    this.objectiveBeacon.rotation.y = this.clock * 1.8;
    if (this.passengerMesh.visible) {
      this.passengerMesh.rotation.y = this.clock * 2.2;
    }

    // Refresh GPS route periodically
    if (a.targetPos && Math.random() < 0.08) {
      this.gpsPath = computeGpsPath(player.x, player.z, a.targetPos.x, a.targetPos.z);
    }

    // Track collisions via vehicle HP delta
    if (player.inVehicle) {
      const hp = player.inVehicle.hp;
      if (typeof a.lastVehHp === 'number' && hp < a.lastVehHp - 0.5) {
        const dmg = a.lastVehHp - hp;
        if (a.kind === 'rideshare' && a.phase === 'dropoff') {
          a.crashes += 1;
        } else if (a.kind === 'delivery') {
          a.integrity = Math.max(0, a.integrity - Math.round(dmg * 1.8 + 6));
        }
      }
      a.lastVehHp = hp;
    }

    // Countdown timer
    a.timer -= dt;
    if (a.timer <= 0) {
      this.cancel(
        a.kind === 'delivery'
          ? 'ORDER COLD — DELIVERY TIMED OUT!'
          : a.kind === 'bus'
          ? 'BEHIND SCHEDULE — ROUTE ENDED!'
          : 'FARE CANCELLED — OUT OF TIME!'
      );
      return;
    }

    const dist = Math.hypot(player.x - a.targetPos.x, player.z - a.targetPos.z);

    if (a.kind === 'rideshare') {
      if (a.phase === 'pickup' && dist < 7.5 && player.inVehicle) {
        // Pick up student, assign random dropoff
        let dropoff = RIDESHARE_STOPS[Math.floor(Math.random() * RIDESHARE_STOPS.length)];
        if (dropoff.id === a.pickup.id) {
          dropoff = RIDESHARE_STOPS[(RIDESHARE_STOPS.indexOf(dropoff) + 1) % RIDESHARE_STOPS.length];
        }
        const tripDist = Math.hypot(dropoff.x - player.x, dropoff.z - player.z);
        const timeLimit = Math.max(40, Math.min(90, Math.round(tripDist * 0.19 + 25)));
        a.phase = 'dropoff';
        a.dropoff = dropoff;
        a.timer = timeLimit;
        a.maxTimer = timeLimit;
        a.crashes = 0;
        a.lastVehHp = player.inVehicle.hp;
        a.objective = `Drop off student at ${dropoff.name}`;
        a.targetPos = { x: dropoff.x, z: dropoff.z };
        this.passengerMesh.visible = false;
        this.updateObjectiveVisuals(player, 0x22c55e);
        this.audio?.playHustlePickup?.();
        this.cb.onToast?.(`PASSENGER BOARDED! DRIVE TO ${dropoff.name.toUpperCase()}`, 'info');
      } else if (a.phase === 'dropoff' && dist < 8.0 && player.inVehicle) {
        // Complete fare!
        const baseFare = 180;
        const speedBonus = Math.round(Math.max(0, a.timer) * 4);
        const cleanBonus = a.crashes === 0 ? 120 : 0;
        const newStreak = a.streak + 1;
        const streakBonus = newStreak > 1 ? newStreak * 75 : 0;
        const totalPay = baseFare + speedBonus + cleanBonus + streakBonus;

        player.cash += totalPay;
        this.stats.totalCompleted += 1;
        this.stats.rideshareCompleted += 1;
        this.stats.totalEarnings += totalPay;
        if (newStreak > this.stats.bestRideshareStreak) {
          this.stats.bestRideshareStreak = newStreak;
        }

        this.audio?.playHustleDropoff?.();
        if (newStreak > 1) {
          this.audio?.playHustleStreak?.();
        }
        this.cb.onBanner?.(
          newStreak > 1 ? `FARE COMPLETE! (${newStreak}x STREAK)` : 'FARE COMPLETE!',
          `+$${totalPay} (TIP $${speedBonus + cleanBonus}${streakBonus ? ` • STREAK $${streakBonus}` : ''})`,
          'gold',
          2.6
        );
        this.cb.onSave?.();
        // Chain next fare automatically
        this.startRideshare(player, newStreak);
      }
    } else if (a.kind === 'delivery') {
      if (dist < 8.0) {
        const basePay = 220;
        const tipBonus = Math.round((a.integrity / 100) * 180 + Math.max(0, a.timer) * 2.5);
        const totalPay = basePay + tipBonus;

        player.cash += totalPay;
        this.stats.totalCompleted += 1;
        this.stats.deliveryCompleted += 1;
        this.stats.totalEarnings += totalPay;

        this.audio?.playHustleDropoff?.();
        this.cb.onBanner?.(
          'DELIVERY COMPLETE!',
          `+$${totalPay} • INTEGRITY ${Math.round(a.integrity)}%`,
          'gold',
          2.6
        );
        this.cb.onSave?.();
        this.active = null;
        this.gpsPath = [];
        this.objectiveBeacon.visible = false;
      }
    } else if (a.kind === 'bus') {
      const speed = player.inVehicle ? Math.abs(player.inVehicle.speed) : 99;
      if (dist < 8.5 && player.inVehicle && this.isBusVehicle(player.inVehicle) && speed < 4.5) {
        a.boardProgress += dt;
        if (a.boardProgress >= a.boardRequired) {
          // Stop completed!
          a.stopsCompleted += 1;
          const onTimeBonus = a.timer > 15 ? 90 : 0;
          const stopPay = 140 + onTimeBonus;
          let loopBonus = 0;
          if (a.stopsCompleted % BLUE_BUS_STOPS.length === 0) {
            a.loopsCompleted += 1;
            loopBonus = 300;
            if (a.loopsCompleted > this.stats.bestBusLoops) {
              this.stats.bestBusLoops = a.loopsCompleted;
            }
          }
          const totalPay = stopPay + loopBonus;
          player.cash += totalPay;
          this.stats.totalCompleted += 1;
          this.stats.busStopsCompleted += 1;
          this.stats.totalEarnings += totalPay;

          this.audio?.playHustleDropoff?.();
          if (loopBonus > 0) {
            this.audio?.playHustleStreak?.();
            this.cb.onBanner?.(
              `BUS LOOP ${a.loopsCompleted} COMPLETE!`,
              `+$${totalPay} (STOP $${stopPay} • LOOP BONUS $${loopBonus})`,
              'gold',
              2.8
            );
          } else {
            this.cb.onToast?.(`BOARDED PASSENGERS! +$${totalPay}${onTimeBonus ? ' (ON TIME)' : ''}`, 'cash');
          }
          this.cb.onSave?.();

          // Advance to next stop
          const nextIdx = (a.stopIdx + 1) % BLUE_BUS_STOPS.length;
          const nextStop = BLUE_BUS_STOPS[nextIdx];
          a.stopIdx = nextIdx;
          a.boardProgress = 0;
          a.timer = 65;
          a.maxTimer = 65;
          a.objective = `Drive to ${nextStop.name} (${nextIdx + 1}/${BLUE_BUS_STOPS.length})`;
          a.targetPos = { x: nextStop.x, z: nextStop.z };
          this.updateObjectiveVisuals(player, 0x3b82f6);
        }
      } else {
        a.boardProgress = Math.max(0, a.boardProgress - dt * 0.5);
      }
    }
  }

  getHudState() {
    if (!this.active) return null;
    const a = this.active;
    let extra = '';
    if (a.kind === 'rideshare') {
      extra = a.streak > 0 ? `STREAK: ${a.streak}x • CRASHES: ${a.crashes}` : `CRASHES: ${a.crashes}`;
    } else if (a.kind === 'delivery') {
      extra = `INTEGRITY: ${Math.round(a.integrity)}%`;
    } else if (a.kind === 'bus') {
      const pct = Math.min(100, Math.round((a.boardProgress / a.boardRequired) * 100));
      extra = `STOP ${a.stopIdx + 1}/${BLUE_BUS_STOPS.length} • LOOPS: ${a.loopsCompleted}${pct > 0 ? ` • BOARDING ${pct}%` : ''}`;
    }
    return {
      label: a.label,
      objective: a.objective,
      timer: Math.max(0, a.timer),
      extra,
      kind: a.kind,
    };
  }

  getMapMarkers() {
    const markers = [];
    if (this.active && this.active.targetPos) {
      markers.push({
        x: this.active.targetPos.x,
        z: this.active.targetPos.z,
        color: this.active.kind === 'delivery' ? '#fb923c' : this.active.kind === 'bus' ? '#60a5fa' : '#38bdf8',
        title: this.active.label,
        shortLabel: this.active.kind === 'delivery' ? 'D' : this.active.kind === 'bus' ? 'B' : 'T',
        isSideHustle: true,
        markerType: 'side_hustle',
      });
      return markers;
    }

    if (!this.isStoryMissionActive()) {
      for (const def of START_BEACON_DEFS) {
        markers.push({
          x: def.x,
          z: def.z,
          color: `#${def.color.toString(16).padStart(6, '0')}`,
          title: def.label,
          shortLabel: def.shortLabel,
          isSideHustle: true,
          markerType: 'side_hustle',
        });
      }
    }
    return markers;
  }
}
