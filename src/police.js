import * as THREE from 'three';
import { MAIZE_N_SPRAY, NODES, findNearestNode } from './worldData.js';

// Heat thresholds required to reach each Wanted Star (1..5)
const STAR_HEAT_THRESHOLDS = [0, 1.0, 2.6, 4.8, 7.5, 10.5];

const WANTED_LABELS = [
  '',
  '★1 DPSS & AAPD PATROL ALERT',
  '★★2 AAPD CRUISERS IN PURSUIT',
  '★★★3 WASHTENAW MANHUNT ACTIVE',
  '★★★★4 SWAT UNITS DEPLOYED',
  '★★★★★5 COUNTY LOCKDOWN + HELICOPTER!',
];

export class PoliceManager {
  constructor(scene, vehicleMgr, pedMgr, audio, onToast) {
    this.scene = scene;
    this.vehicleMgr = vehicleMgr;
    this.pedMgr = pedMgr;
    this.audio = audio;
    this.onToast = onToast;

    this.crimeHeat = 0;
    this.lastCrimeClock = 0;
    this.starUpCooldown = 0;
    this.copRamCooldown = 0;

    this.evadeTimer = 0;
    this.bustedProgress = 0;
    this.spawnCheckTimer = 0;
    this.sprayCooldown = 0;
    this.lockWantedMin = 0;
    this.roadblockCooldown = 0;
    this.roadblockVehicles = [];
    this.spikeStrips = [];

    // 5-Star AAPD Police Helicopter with sweeping spotlight
    this.heli = this.buildHelicopter();
    this.heli.group.visible = false;
    scene.add(this.heli.group);
    this.heliAngle = 0;
  }

  buildSpikeStripMesh(x, z, heading) {
    const group = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.14, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55, metalness: 0.3 })
    );
    base.position.y = 0.08;
    group.add(base);

    const spikeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
    for (let i = -4.5; i <= 4.5; i += 0.9) {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 4), spikeMat);
      s.position.set(i, 0.22, 0);
      group.add(s);
    }
    group.position.set(x, 0, z);
    group.rotation.y = heading;
    this.scene.add(group);
    return group;
  }

  clearRoadblocks() {
    for (const st of this.spikeStrips) {
      this.scene.remove(st.mesh);
    }
    this.spikeStrips = [];
    for (const v of this.roadblockVehicles) {
      if (v && !v.isPlayerControlled && !v.destroyed) {
        this.vehicleMgr.removeVehicle(v);
      }
    }
    this.roadblockVehicles = [];
  }

  deployRoadblock(player) {
    if (this.roadblockVehicles.length >= 2) return;
    let bestNode = null;
    let bestScore = Infinity;
    for (const n of Object.values(NODES)) {
      const d = Math.hypot(n.x - player.x, n.z - player.z);
      if (d > 68 && d < 145) {
        const score = Math.abs(d - 95) + Math.random() * 20;
        if (score < bestScore) {
          bestScore = score;
          bestNode = n;
        }
      }
    }
    if (!bestNode) return;
    const heading = Math.atan2(player.x - bestNode.x, player.z - bestNode.z);
    const perpX = Math.cos(heading);
    const perpZ = -Math.sin(heading);

    // Park 2 police cruisers flanking the road with a spike strip across the middle
    const leftCop = this.vehicleMgr.spawnVehicle(
      player.wantedLevel >= 4 ? 'swat' : 'police',
      bestNode.x - perpX * 5.8,
      bestNode.z - perpZ * 5.8,
      heading + Math.PI / 2,
      { isParked: true }
    );
    const rightCop = this.vehicleMgr.spawnVehicle(
      'police',
      bestNode.x + perpX * 5.8,
      bestNode.z + perpZ * 5.8,
      heading - Math.PI / 2,
      { isParked: true }
    );
    if (leftCop) {
      leftCop.isRoadblock = true;
      this.roadblockVehicles.push(leftCop);
    }
    if (rightCop) {
      rightCop.isRoadblock = true;
      this.roadblockVehicles.push(rightCop);
    }

    const stripMesh = this.buildSpikeStripMesh(bestNode.x, bestNode.z, heading);
    this.spikeStrips.push({
      x: bestNode.x,
      z: bestNode.z,
      radius: 5.8,
      triggered: false,
      mesh: stripMesh,
    });
    this.onToast('AAPD ROADBLOCK & SPIKE STRIPS deployed ahead!', 'police');
  }

  buildHelicopter() {
    const group = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 5.4), darkMat);
    group.add(body);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 5.2), whiteMat);
    tail.position.set(0, 0.3, -4.8);
    group.add(tail);

    const rotor = new THREE.Mesh(
      new THREE.BoxGeometry(11.5, 0.12, 0.55),
      new THREE.MeshBasicMaterial({ color: 0x94a3b8 })
    );
    rotor.position.y = 1.45;
    group.add(rotor);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(9.5, 36, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cone.position.y = -18;
    group.add(cone);

    return { group, rotor };
  }

  // Returns true if an AAPD cruiser or foot officer is close enough to directly witness a crime
  hasPoliceWitness(x, z, radius = 42, y = 0) {
    if (y > 24) return false;
    for (const v of this.vehicleMgr.vehicles) {
      if (v.isPolice && !v.destroyed && !v.isPlayerControlled) {
        if (Math.hypot(v.x - x, v.z - z) < radius) return true;
      }
    }
    for (const p of this.pedMgr.peds) {
      if (p.role === 'cop' && !p.dead) {
        if (Math.hypot(p.x - x, p.z - z) < radius) return true;
      }
    }
    return false;
  }

  // Deterministic star setter for scripted heist alarms in missions
  setWantedLevel(player, targetStars, reason) {
    const prev = player.wantedLevel;
    const clamped = Math.min(5, Math.max(prev, targetStars));
    player.wantedLevel = clamped;
    this.crimeHeat = Math.max(this.crimeHeat, STAR_HEAT_THRESHOLDS[clamped]);
    this.evadeTimer = 0;
    if (clamped > prev) {
      this.audio.playWantedUp();
      this.onToast(`${reason} — ${WANTED_LABELS[clamped]}`, 'police');
    }
  }

  /**
   * Classic GTA Heat & Witness crime reporting:
   * - Minor crimes out of sight of police build underlying heat gradually instead of triggering instant stars.
   * - Minor crimes cap at lower star ceilings (e.g. carjacking civilian cars maxes at ★1; civilian chaos at ★★2-★★★3),
   *   whereas ★★★★4-★★★★★5 require fighting police directly or scripted heist alarms.
   */
  reportCrime(player, heatAmount, reason, opts = {}) {
    const {
      maxStars = 2,
      isAgainstPolice = false,
      isRammingCop = false,
    } = opts;

    if (isRammingCop) {
      if (this.copRamCooldown > 0) return;
      this.copRamCooldown = 4.0;
    }

    const witnessed = isAgainstPolice || this.hasPoliceWitness(player.x, player.z, 42, player.y || 0);
    // Unwitnessed minor crimes generate much less immediate police heat (requires a spree before 911 dispatches AAPD!)
    const effectiveHeat = witnessed ? Math.max(heatAmount, 1.0) : heatAmount;

    // Respect crime star ceiling (e.g. stealing civilian cars when already at ★1+ doesn't stack extra stars)
    const ceilingHeat = STAR_HEAT_THRESHOLDS[Math.min(5, maxStars)] + 0.35;
    if (!isAgainstPolice && this.crimeHeat >= ceilingHeat) {
      return;
    }

    this.crimeHeat = isAgainstPolice
      ? Math.min(12, this.crimeHeat + effectiveHeat)
      : Math.min(ceilingHeat, this.crimeHeat + effectiveHeat);

    this.lastCrimeClock = 0;
    if (player.wantedLevel > 0 && witnessed) {
      this.evadeTimer = 0;
    }

    // Determine target star level from accumulated heat
    let computedStars = 0;
    for (let s = 5; s >= 1; s--) {
      if (this.crimeHeat >= STAR_HEAT_THRESHOLDS[s]) {
        computedStars = s;
        break;
      }
    }
    computedStars = Math.min(computedStars, isAgainstPolice ? 5 : maxStars);

    const prev = player.wantedLevel;
    if (computedStars > prev) {
      // Prevent multi-star instant spikes from rapid physics ticks unless directly attacking police
      if (this.starUpCooldown > 0 && !isAgainstPolice && prev > 0) {
        return;
      }
      const nextStar = isAgainstPolice ? computedStars : Math.min(computedStars, prev + 1);
      player.wantedLevel = nextStar;
      this.starUpCooldown = 2.4;
      this.evadeTimer = 0;
      this.audio.playWantedUp();
      this.onToast(`${reason} — ${WANTED_LABELS[player.wantedLevel]}`, 'police');
    }
  }

  clearWanted(player, silent = false) {
    player.wantedLevel = 0;
    this.crimeHeat = 0;
    this.evadeTimer = 0;
    this.bustedProgress = 0;
    this.heli.group.visible = false;
    this.clearRoadblocks();

    for (const v of this.vehicleMgr.vehicles) {
      if (v.isPolice && !v.isPlayerControlled) {
        v.aiChase = false;
        v.isPursuing = false;
      }
    }
    for (const p of this.pedMgr.peds) {
      if (p.role === 'cop' && !p.dead) {
        p.dead = true;
        p.deadTimer = 9.5;
      }
    }
    if (!silent) {
      this.onToast('WANTED LEVEL CLEARED — AAPD called off search.');
    }
  }

  update(dt, player, onBusted) {
    this.sprayCooldown = Math.max(0, this.sprayCooldown - dt);
    this.starUpCooldown = Math.max(0, this.starUpCooldown - dt);
    this.copRamCooldown = Math.max(0, this.copRamCooldown - dt);
    this.lastCrimeClock += dt;

    // Cool down minor unwitnessed heat naturally when not actively wanted!
    if (player.wantedLevel === 0 && this.crimeHeat > 0 && this.lastCrimeClock > 4) {
      this.crimeHeat = Math.max(0, this.crimeHeat - 0.10 * dt);
    }

    if (this.lockWantedMin > 0 && player.wantedLevel < this.lockWantedMin) {
      player.wantedLevel = this.lockWantedMin;
    }

    // Check Maize 'n' Spray Garage
    if (player.inVehicle && this.sprayCooldown <= 0) {
      const v = player.inVehicle;
      const dSpray = Math.hypot(v.x - MAIZE_N_SPRAY.x, v.z - MAIZE_N_SPRAY.z);
      if (dSpray < 6.8 && Math.abs(v.speed) < 24) {
        const needsRepair = v.hp < v.maxHp;
        const needsClear = player.wantedLevel > 0 && this.lockWantedMin === 0;
        if (needsRepair || needsClear) {
          if (v.isPolice) {
            this.sprayCooldown = 2.5;
            this.onToast("Maize 'n' Spray won't touch a hot AAPD cruiser!", 'police');
          } else if (player.cash >= MAIZE_N_SPRAY.cost || needsClear) {
            this.sprayCooldown = 4.0;
            if (player.cash >= MAIZE_N_SPRAY.cost) player.cash -= MAIZE_N_SPRAY.cost;
            v.hp = v.maxHp;
            this.clearWanted(player, true);
            this.audio.playCash();
            for (let k = 0; k < 12; k++) {
              this.vehicleMgr.emitSmoke(
                v.x + (Math.random() - 0.5) * 3,
                1.2 + Math.random(),
                v.z + (Math.random() - 0.5) * 3,
                k % 2 === 0 ? 0xffcb05 : 0x38bdf8,
                1.3,
                0.75
              );
            }
            this.onToast("MAIZE 'N' SPRAY: Ride repaired & stars cleared!", 'cash');
          }
        }
      }
    }

    if (player.wantedLevel <= 0) {
      this.heli.group.visible = false;
      this.audio.setSirenIntensity(0);
      return { flashingEvade: false, evadeProgress: 0, spikeActive: false };
    }

    // 3+ Stars: Deploy roadblocks & spike strips periodically
    this.roadblockCooldown = Math.max(0, this.roadblockCooldown - dt);
    if (player.wantedLevel >= 3 && this.roadblockCooldown <= 0 && this.spikeStrips.length < 1) {
      this.roadblockCooldown = 22;
      this.deployRoadblock(player);
    }

    // Check spike strip hits (ground vehicles only)
    let spikeActive = false;
    if (player.inVehicle && !player.inAircraft) {
      const pv = player.inVehicle;
      if ((pv.puncturedTimer || 0) > 0) spikeActive = true;
      for (const st of this.spikeStrips) {
        const d = Math.hypot(pv.x - st.x, pv.z - st.z);
        if (!st.triggered && d < st.radius && Math.abs(pv.speed) > 4) {
          st.triggered = true;
          pv.puncturedTimer = 10.0;
          pv.speed *= 0.55;
          spikeActive = true;
          this.onToast('TIRES PUNCTURED BY SPIKE STRIP! Handling degraded.', 'police');
          for (let k = 0; k < 8; k++) {
            this.vehicleMgr.emitSmoke(
              pv.x + (Math.random() - 0.5) * 2.2,
              0.4,
              pv.z + (Math.random() - 0.5) * 2.2,
              0xfef08a,
              0.8,
              0.4
            );
          }
        }
      }
    }

    this.spawnCheckTimer -= dt;
    const desiredCops = Math.min(5, player.wantedLevel);

    const activeCops = this.vehicleMgr.vehicles.filter(
      (v) => v.isPolice && !v.destroyed && !v.isPlayerControlled
    );

    let closestCopDist = Infinity;
    const altitudeLoss = (player.y || 0) * 2.35;
    for (const c of activeCops) {
      c.aiChase = true;
      c.isPursuing = true;
      const d = Math.hypot(c.x - player.x, c.z - player.z, altitudeLoss);
      if (d < closestCopDist) closestCopDist = d;
    }

    if (this.spawnCheckTimer <= 0) {
      this.spawnCheckTimer = 2.2;

      for (const c of activeCops) {
        if (Math.hypot(c.x - player.x, c.z - player.z) > 230) {
          this.vehicleMgr.removeVehicle(c);
          break;
        }
      }

      if (activeCops.length < desiredCops) {
        let bestNode = null;
        let bestScore = Infinity;
        for (const n of Object.values(NODES)) {
          const d = Math.hypot(n.x - player.x, n.z - player.z);
          if (d > 75 && d < 175) {
            const score = Math.abs(d - 108) + Math.random() * 25;
            if (score < bestScore) {
              bestScore = score;
              bestNode = n;
            }
          }
        }
        if (!bestNode) bestNode = NODES[findNearestNode(player.x + 95, player.z)];
        const type = player.wantedLevel >= 4 && Math.random() < 0.5 ? 'swat' : 'police';
        const heading = Math.atan2(player.x - bestNode.x, player.z - bestNode.z);
        const cop = this.vehicleMgr.spawnVehicle(type, bestNode.x, bestNode.z, heading, {
          speed: 30,
        });
        cop.aiChase = true;
        cop.isPursuing = true;

        if (player.wantedLevel >= 3 && this.pedMgr.peds.filter((p) => p.role === 'cop' && !p.dead).length < 3) {
          this.pedMgr.spawnPed(bestNode.x + 3, bestNode.z + 3, { role: 'cop' });
        }
      }
    }

    // 5-Star Police Helicopter
    if (player.wantedLevel >= 5) {
      this.heli.group.visible = true;
      this.heliAngle += dt * 0.85;
      this.heli.rotor.rotation.y += dt * 26;
      const hx = player.x + Math.cos(this.heliAngle) * 18;
      const hz = player.z + Math.sin(this.heliAngle) * 18;
      const hy = Math.max(36, Math.min(168, (player.y || 0) + 12));
      this.heli.group.position.set(hx, hy, hz);
      this.heli.group.rotation.y = -this.heliAngle;
      closestCopDist = Math.min(closestCopDist, 32);
    } else {
      this.heli.group.visible = false;
    }

    const sirenVol = closestCopDist < 120 ? Math.max(0, 1 - closestCopDist / 120) : 0;
    this.audio.setSirenIntensity(sirenVol);

    // Fairer GTA-style Evade Timer when out of cop sight (> 78 units)
    let flashingEvade = false;
    let evadeProgress = 0;
    if (closestCopDist > 78 && player.wantedLevel < 5 && this.lockWantedMin === 0) {
      this.evadeTimer += dt;
      flashingEvade = true;
      const needed = 7.5 + player.wantedLevel * 2.8;
      evadeProgress = Math.min(1, this.evadeTimer / needed);
      if (this.evadeTimer >= needed) {
        this.clearWanted(player, false);
        return { flashingEvade: false, evadeProgress: 0, spikeActive: false };
      }
    } else {
      this.evadeTimer = Math.max(0, this.evadeTimer - dt * 0.5);
    }

    const activeRide = player.inAircraft || player.inVehicle;
    const playerSpeed = activeRide ? Math.abs(activeRide.speed) : 0;
    if (closestCopDist < 7.2 && playerSpeed < 4.5 && (player.y || 0) < 3.8) {
      this.bustedProgress += dt;
      if (this.bustedProgress > 2.8) {
        this.bustedProgress = 0;
        onBusted();
      }
    } else {
      this.bustedProgress = Math.max(0, this.bustedProgress - dt * 1.2);
    }

    return { flashingEvade, evadeProgress, spikeActive };
  }
}
