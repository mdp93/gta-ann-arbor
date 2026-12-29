import * as THREE from 'three';

export const WEATHER_MODES = [
  {
    id: 'clear',
    name: 'CLEAR MICHIGAN DAY',
    grip: 1.0,
    roadRoughness: 0.82,
    roadMetalness: 0.08,
    fogOverride: null,
    forceHeadlights: false,
  },
  {
    id: 'autumn',
    name: 'AUTUMN GAME-DAY',
    grip: 0.98,
    roadRoughness: 0.80,
    roadMetalness: 0.08,
    fogOverride: null,
    forceHeadlights: false,
  },
  {
    id: 'snow',
    name: 'ANN ARBOR WINTER BLIZZARD',
    grip: 0.72,
    roadRoughness: 0.66,
    roadMetalness: 0.14,
    fogOverride: { color: 0xdbeafe, density: 0.0023 },
    forceHeadlights: true,
  },
  {
    id: 'rain',
    name: 'NIGHT / SPRING RAINSTORM',
    grip: 0.84,
    roadRoughness: 0.14,
    roadMetalness: 0.58,
    fogOverride: { color: 0x334155, density: 0.0020 },
    forceHeadlights: true,
  },
];

export class WeatherController {
  constructor(scene, world, vehicleMgr, atmosphere) {
    this.scene = scene;
    this.world = world;
    this.vehicleMgr = vehicleMgr;
    this.atmosphere = atmosphere;

    this.modeIdx = 0;
    this.clock = 0;

    this.weatherGroup = new THREE.Group();
    scene.add(this.weatherGroup);

    // 1. Autumn Swirling Maple Leaves (Maize, Crimson & Burnt-Orange)
    this.leaves = [];
    this.leafGroup = new THREE.Group();
    this.leafGroup.visible = false;
    this.weatherGroup.add(this.leafGroup);

    const leafGeom = new THREE.PlaneGeometry(0.32, 0.24);
    const leafMats = [
      new THREE.MeshBasicMaterial({ color: 0xffcb05, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide }),
      new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide }),
    ];
    for (let i = 0; i < 180; i++) {
      const m = new THREE.Mesh(leafGeom, leafMats[i % leafMats.length]);
      this.leafGroup.add(m);
      this.leaves.push({
        mesh: m,
        ox: (Math.random() - 0.5) * 95,
        oy: Math.random() * 26,
        oz: (Math.random() - 0.5) * 95,
        fallSpeed: 2.4 + Math.random() * 2.2,
        swayPhase: Math.random() * 6.28,
        spinSpeed: 1.8 + Math.random() * 2.5,
      });
    }

    // 2. Ann Arbor Winter Blizzard Snowflakes
    this.snowflakes = [];
    this.snowGroup = new THREE.Group();
    this.snowGroup.visible = false;
    this.weatherGroup.add(this.snowGroup);

    const snowGeom = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const snowMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 280; i++) {
      const m = new THREE.Mesh(snowGeom, snowMat);
      this.snowGroup.add(m);
      this.snowflakes.push({
        mesh: m,
        ox: (Math.random() - 0.5) * 90,
        oy: Math.random() * 30,
        oz: (Math.random() - 0.5) * 90,
        fallSpeed: 5.5 + Math.random() * 4.5,
        driftPhase: Math.random() * 6.28,
      });
    }

    // 3. Rainstorm Diagonal Rain Streaks
    this.raindrops = [];
    this.rainGroup = new THREE.Group();
    this.rainGroup.visible = false;
    this.weatherGroup.add(this.rainGroup);

    const rainGeom = new THREE.BoxGeometry(0.035, 1.35, 0.035);
    const rainMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.62 });
    for (let i = 0; i < 260; i++) {
      const m = new THREE.Mesh(rainGeom, rainMat);
      m.rotation.z = 0.12;
      this.rainGroup.add(m);
      this.raindrops.push({
        mesh: m,
        ox: (Math.random() - 0.5) * 84,
        oy: Math.random() * 32,
        oz: (Math.random() - 0.5) * 84,
        fallSpeed: 32 + Math.random() * 12,
      });
    }

    // Cache original terrain/foliage colors & road roughness so Winter Snow & Wet Rain toggle cleanly!
    this.cachedNatureMats = [];
    this.cachedRoadMats = [];
    this.indexWorldMaterials();

    this.activeSnowplows = [];
  }

  get currentMode() {
    return WEATHER_MODES[this.modeIdx];
  }

  indexWorldMaterials() {
    const seenNature = new Set();
    const seenRoad = new Set();
    this.world.worldGroup.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m || !m.color) continue;
        // Road asphalt, parking lots, runway & tarmac PBR materials
        const isPbrAsphalt = m.userData && m.userData.pbrSurface === 'asphalt';
        if ((isPbrAsphalt || (m.map && m.roughness !== undefined && Math.abs(m.roughness - 0.82) < 0.03)) && !seenRoad.has(m)) {
          seenRoad.add(m);
          this.cachedRoadMats.push({ mat: m, origRough: m.roughness, origMetal: m.metalness || 0.08 });
        }
        // Grass & foliage materials (PBR grass surfaces + untextured foliage hues)
        const isPbrGrass = m.userData && m.userData.pbrSurface === 'grass';
        if (isPbrGrass && !seenNature.has(m)) {
          const hex = m.userData.origHex !== undefined ? m.userData.origHex : (m.color.getHex ? m.color.getHex() : 0x335d36);
          seenNature.add(m);
          this.cachedNatureMats.push({ mat: m, origHex: hex, isGroundGrass: true });
        } else if (!m.map && m.roughness !== undefined && m.roughness >= 0.8 && !seenNature.has(m)) {
          const hex = m.color.getHex ? m.color.getHex() : null;
          if (hex !== null && [0x335d36, 0x3b733c, 0x3f7545, 0x386c34, 0x8d8c38, 0x2b6830, 0x3b7d34, 0xc86a19, 0xa83226, 0x225429].includes(hex)) {
            seenNature.add(m);
            this.cachedNatureMats.push({ mat: m, origHex: hex, isGroundGrass: false });
          }
        }
      }
    });
  }

  cycleWeather() {
    this.modeIdx = (this.modeIdx + 1) % WEATHER_MODES.length;
    this.applyWeather();
    return this.currentMode.name;
  }

  setWeatherById(id) {
    const idx = WEATHER_MODES.findIndex((m) => m.id === id);
    if (idx !== -1) {
      this.modeIdx = idx;
      this.applyWeather();
    }
  }

  applyWeather() {
    const mode = this.currentMode;

    this.leafGroup.visible = mode.id === 'autumn';
    this.snowGroup.visible = mode.id === 'snow';
    this.rainGroup.visible = mode.id === 'rain';

    // Update vehicle tire grip & automatic headlights
    this.vehicleMgr.weatherGrip = mode.grip;
    this.vehicleMgr.weatherMode = mode.id;
    this.vehicleMgr.headlightsForced = Boolean(
      mode.forceHeadlights || this.atmosphere.currentPreset.headlightsOn
    );

    // Re-apply base lighting preset first, then overlay weather fog/sky adjustments
    this.atmosphere.applyPreset(this.atmosphere.presetIdx);
    if (mode.fogOverride && this.scene.fog) {
      this.scene.fog.color.setHex(mode.fogOverride.color);
      this.scene.fog.density = mode.fogOverride.density;
    }

    // Wet neon reflective streets in Rain, frosty streets in Snow, dry asphalt in Clear/Autumn
    for (const r of this.cachedRoadMats) {
      r.mat.roughness = mode.roadRoughness;
      r.mat.metalness = mode.roadMetalness;
    }

    // Reflective rain puddle glints inside deep Ann Arbor potholes during rainstorms
    if (this.world && typeof this.world.setPotholeRainMode === 'function') {
      this.world.setPotholeRainMode(mode.id === 'rain');
    }

    // Snow-blanketed Michigan grass & frost-dusted trees during Winter Blizzard!
    for (const n of this.cachedNatureMats) {
      if (mode.id === 'snow') {
        n.mat.color.setHex(
          n.isGroundGrass || n.origHex === 0x335d36 || n.origHex === 0x3b733c ? 0xe2e8f0 : 0xcbd5e1
        );
      } else if (mode.id === 'autumn') {
        // Richer golden-crimson foliage during Autumn Game-Day!
        if (!n.isGroundGrass && n.origHex === 0x2b6830) n.mat.color.setHex(0xd97706);
        else if (!n.isGroundGrass && n.origHex === 0x3b7d34) n.mat.color.setHex(0xb45309);
        else n.mat.color.setHex(n.origHex);
      } else {
        n.mat.color.setHex(n.origHex);
      }
    }

    // Spawn / Despawn City of Ann Arbor Municipal Snowplows!
    if (mode.id === 'snow') {
      if (this.activeSnowplows.length === 0) {
        const p1 = this.vehicleMgr.spawnVehicle('snowplow', 0, -40, 0, {
          aiFromNode: 'lib_state',
          aiToNode: 'wil_state',
          speed: 18,
        });
        const p2 = this.vehicleMgr.spawnVehicle('snowplow', -220, 10, 0, {
          aiFromNode: 'lib_main',
          aiToNode: 'wil_main',
          speed: 18,
        });
        this.activeSnowplows.push(p1, p2);
      }
    } else {
      for (let i = this.activeSnowplows.length - 1; i >= 0; i--) {
        const pl = this.activeSnowplows[i];
        if (!pl.isPlayerControlled) {
          this.vehicleMgr.removeVehicle(pl);
          this.activeSnowplows.splice(i, 1);
        }
      }
    }
  }

  update(dt, anchorX, anchorZ) {
    this.clock += dt;
    const mode = this.currentMode;

    if (mode.id === 'autumn') {
      for (const lf of this.leaves) {
        lf.oy -= lf.fallSpeed * dt;
        lf.ox += Math.sin(this.clock * 1.6 + lf.swayPhase) * 2.2 * dt;
        lf.oz += Math.cos(this.clock * 1.3 + lf.swayPhase) * 1.6 * dt;
        if (lf.oy < 0.2) {
          lf.oy = 25 + Math.random() * 4;
          lf.ox = (Math.random() - 0.5) * 95;
          lf.oz = (Math.random() - 0.5) * 95;
        }
        lf.mesh.position.set(anchorX + lf.ox, lf.oy, anchorZ + lf.oz);
        lf.mesh.rotation.set(
          this.clock * lf.spinSpeed,
          this.clock * lf.spinSpeed * 0.7,
          lf.swayPhase
        );
      }
    } else if (mode.id === 'snow') {
      for (const sf of this.snowflakes) {
        sf.oy -= sf.fallSpeed * dt;
        sf.ox += Math.sin(this.clock * 2.0 + sf.driftPhase) * 2.8 * dt;
        sf.oz += 1.8 * dt;
        if (sf.oy < 0.1) {
          sf.oy = 28 + Math.random() * 4;
          sf.ox = (Math.random() - 0.5) * 90;
          sf.oz = (Math.random() - 0.5) * 90;
        }
        sf.mesh.position.set(anchorX + sf.ox, sf.oy, anchorZ + sf.oz);
      }
    } else if (mode.id === 'rain') {
      for (const rd of this.raindrops) {
        rd.oy -= rd.fallSpeed * dt;
        rd.ox -= 4.2 * dt;
        if (rd.oy < 0.1) {
          rd.oy = 30 + Math.random() * 4;
          rd.ox = (Math.random() - 0.5) * 84;
          rd.oz = (Math.random() - 0.5) * 84;
        }
        rd.mesh.position.set(anchorX + rd.ox, rd.oy, anchorZ + rd.oz);
      }
    }
  }
}
