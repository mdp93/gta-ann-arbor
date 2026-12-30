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

// Green parks, Nichols Arboretum, Campus Quads & Riverbanks where drifting autumn leaves thicken organically
const AUTUMN_LEAF_ZONES = [
  { x: 325,  z: -145, r: 155 }, // Nichols Arboretum
  { x: 60,   z: 58,   r: 95  }, // Central Campus Diag & Ingalls Mall
  { x: 26,   z: -482, r: 145 }, // North Campus Quad / Gerstacker Grove
  { x: 180,  z: 325,  r: 105 }, // Burns Park
  { x: 245,  z: 605,  r: 110 }, // Buhr Park
  { x: -135, z: 515,  r: 120 }, // UM Golf Course
  { x: 20,   z: -300, r: 110 }, // Huron River / Gallup Park corridor
];

const MAX_WEATHER_PARTICLES = 320;
const LEAF_PALETTE = [
  [1.00, 0.80, 0.02], // Michigan Maize Gold
  [0.92, 0.35, 0.05], // Burnt Maple Orange
  [0.86, 0.15, 0.15], // Autumn Crimson
  [0.96, 0.62, 0.04], // Amber Ochre
];

function makeWeatherSpriteTexture(kind) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  if (kind === 'rain') {
    // Crisp, sleek diagonal raindrop streak
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-0.14);
    const grad = ctx.createLinearGradient(0, -28, 0, 28);
    grad.addColorStop(0.0, 'rgba(186, 230, 253, 0.0)');
    grad.addColorStop(0.35, 'rgba(186, 230, 253, 0.65)');
    grad.addColorStop(0.82, 'rgba(240, 249, 255, 0.98)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-3.5, -28, 7, 56);
    ctx.restore();
  } else if (kind === 'snow') {
    // Soft glowing crystalline snowflake puff
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, 28);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.45, 'rgba(241, 245, 249, 0.85)');
    grad.addColorStop(0.82, 'rgba(219, 234, 254, 0.28)');
    grad.addColorStop(1.0, 'rgba(219, 234, 254, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Crisp autumn maple leaf silhouette (tinted per-particle via vertexColors)
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(0.35);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(14, -6);
    ctx.lineTo(24, 2);
    ctx.lineTo(10, 12);
    ctx.lineTo(12, 22);
    ctx.lineTo(0, 15);
    ctx.lineTo(-12, 22);
    ctx.lineTo(-10, 12);
    ctx.lineTo(-24, 2);
    ctx.lineTo(-14, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

    // Cached procedural point sprites (1 texture per precipitation type)
    this.sprites = {
      rain: makeWeatherSpriteTexture('rain'),
      snow: makeWeatherSpriteTexture('snow'),
      autumn: makeWeatherSpriteTexture('autumn'),
    };

    // Single lightweight THREE.Points buffer shared across rain, snow & autumn leaves (1 draw call!)
    this.maxParticles = MAX_WEATHER_PARTICLES;
    this.activeCount = 0;
    this.positions = new Float32Array(this.maxParticles * 3);
    this.colors = new Float32Array(this.maxParticles * 3);
    this.particles = [];

    for (let i = 0; i < this.maxParticles; i++) {
      this.particles.push({
        ox: (Math.random() - 0.5) * 90,
        oy: Math.random() * 30,
        oz: (Math.random() - 0.5) * 90,
        speed: 0.75 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
      this.colors[i * 3] = 1;
      this.colors[i * 3 + 1] = 1;
      this.colors[i * 3 + 2] = 1;
    }

    this.pointsGeo = new THREE.BufferGeometry();
    this.posAttr = new THREE.Float32BufferAttribute(this.positions, 3);
    this.colAttr = new THREE.Float32BufferAttribute(this.colors, 3);
    this.pointsGeo.setAttribute('position', this.posAttr);
    this.pointsGeo.setAttribute('color', this.colAttr);
    if (typeof this.pointsGeo.setDrawRange === 'function') {
      this.pointsGeo.setDrawRange(0, 0);
    }

    const PointsMatCtor = THREE.PointsMaterial || THREE.MeshBasicMaterial;
    this.pointsMat = new PointsMatCtor({
      size: 0.65,
      map: this.sprites.rain,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const PointsCtor = THREE.Points || THREE.Mesh;
    this.weatherPoints = new PointsCtor(this.pointsGeo, this.pointsMat);
    this.weatherPoints.visible = false;
    this.weatherPoints.frustumCulled = false;
    this.weatherGroup.add(this.weatherPoints);

    // Cache original terrain/foliage colors & road roughness so Winter Snow & Wet Rain toggle cleanly!
    this.cachedNatureMats = [];
    this.cachedRoadMats = [];
    this.indexWorldMaterials();

    this.activeSnowplows = [];
  }

  get currentMode() {
    return WEATHER_MODES[this.modeIdx];
  }

  _getAutumnParkFactor(x, z) {
    let best = 0.25;
    for (let i = 0; i < AUTUMN_LEAF_ZONES.length; i++) {
      const zone = AUTUMN_LEAF_ZONES[i];
      const d = Math.hypot(x - zone.x, z - zone.z);
      if (d < zone.r) {
        const proximity = 1 - d / zone.r;
        const score = 0.42 + proximity * 0.58;
        if (score > best) best = score;
      }
    }
    return best;
  }

  _configurePointsForMode(modeId) {
    if (modeId === 'clear') {
      this.weatherPoints.visible = false;
      this.activeCount = 0;
      if (typeof this.pointsGeo.setDrawRange === 'function') {
        this.pointsGeo.setDrawRange(0, 0);
      }
      return;
    }

    this.weatherPoints.visible = true;
    const cols = this.colors;

    if (modeId === 'rain') {
      this.activeCount = Math.min(this.maxParticles, 320);
      this.pointsMat.map = this.sprites.rain;
      this.pointsMat.size = 1.45;
      this.pointsMat.opacity = 0.72;
      for (let i = 0; i < this.maxParticles; i++) {
        const tint = 0.85 + (i % 5) * 0.035;
        cols[i * 3] = 0.72 * tint;
        cols[i * 3 + 1] = 0.90 * tint;
        cols[i * 3 + 2] = 1.0;
      }
    } else if (modeId === 'snow') {
      this.activeCount = Math.min(this.maxParticles, 290);
      this.pointsMat.map = this.sprites.snow;
      this.pointsMat.size = 0.62;
      this.pointsMat.opacity = 0.9;
      for (let i = 0; i < this.maxParticles; i++) {
        const frost = i % 3 === 0 ? 0.90 : 0.98;
        cols[i * 3] = frost;
        cols[i * 3 + 1] = Math.min(1, frost + 0.03);
        cols[i * 3 + 2] = 1.0;
      }
    } else if (modeId === 'autumn') {
      this.activeCount = Math.min(this.maxParticles, 150);
      this.pointsMat.map = this.sprites.autumn;
      this.pointsMat.size = 0.72;
      this.pointsMat.opacity = 0.92;
      for (let i = 0; i < this.maxParticles; i++) {
        const c = LEAF_PALETTE[i % LEAF_PALETTE.length];
        cols[i * 3] = c[0];
        cols[i * 3 + 1] = c[1];
        cols[i * 3 + 2] = c[2];
      }
    }

    this.pointsMat.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    if (typeof this.pointsGeo.setDrawRange === 'function') {
      this.pointsGeo.setDrawRange(0, this.activeCount);
    }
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

    this._configurePointsForMode(mode.id);

    // Update vehicle tire grip & automatic headlights
    this.vehicleMgr.weatherGrip = mode.grip;
    this.vehicleMgr.weatherMode = mode.id;
    this.vehicleMgr.headlightsForced = Boolean(
      mode.forceHeadlights || this.atmosphere.currentPreset.headlightsOn
    );

    // Re-apply base lighting preset first, then overlay weather fog/sky adjustments & river mist boost
    this.atmosphere.applyPreset(this.atmosphere.presetIdx);
    if (typeof this.atmosphere.setWeatherMistBoost === 'function') {
      const mistBoost = mode.id === 'rain' ? 0.12 : mode.id === 'snow' ? 0.06 : mode.id === 'autumn' ? 0.04 : 0;
      this.atmosphere.setWeatherMistBoost(mistBoost);
    }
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
    if (mode.id === 'clear' || !this.weatherPoints.visible) return;

    let count = this.activeCount;
    if (mode.id === 'autumn') {
      // Thicken gentle drifting autumn leaves near Nichols Arboretum, Diag, North Campus Quad & parks
      const parkFactor = this._getAutumnParkFactor(anchorX, anchorZ);
      count = Math.max(32, Math.min(this.maxParticles, Math.round(150 * parkFactor)));
      if (typeof this.pointsGeo.setDrawRange === 'function') {
        this.pointsGeo.setDrawRange(0, count);
      }
    }

    const pos = this.positions;
    const clk = this.clock;

    if (mode.id === 'rain') {
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        p.oy -= (30 + p.speed * 14) * dt;
        p.ox -= 4.4 * dt;
        if (p.oy < 0.2) {
          p.oy = 29 + Math.random() * 5;
          p.ox = (Math.random() - 0.5) * 86;
          p.oz = (Math.random() - 0.5) * 86;
        }
        const i3 = i * 3;
        pos[i3] = anchorX + p.ox;
        pos[i3 + 1] = p.oy;
        pos[i3 + 2] = anchorZ + p.oz;
      }
    } else if (mode.id === 'snow') {
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        p.oy -= (3.8 + p.speed * 3.4) * dt;
        p.ox += Math.sin(clk * 1.7 + p.phase) * 2.4 * dt;
        p.oz += (1.3 + Math.cos(clk * 1.2 + p.phase) * 0.9) * dt;
        if (p.oy < 0.15) {
          p.oy = 27 + Math.random() * 5;
          p.ox = (Math.random() - 0.5) * 92;
          p.oz = (Math.random() - 0.5) * 92;
        }
        const i3 = i * 3;
        pos[i3] = anchorX + p.ox;
        pos[i3 + 1] = p.oy;
        pos[i3 + 2] = anchorZ + p.oz;
      }
    } else if (mode.id === 'autumn') {
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        p.oy -= (1.6 + p.speed * 1.8) * dt;
        p.ox += Math.sin(clk * 1.45 + p.phase) * 2.6 * dt;
        p.oz += Math.cos(clk * 1.15 + p.phase) * 1.9 * dt;
        if (p.oy < 0.25) {
          p.oy = 21 + Math.random() * 6;
          p.ox = (Math.random() - 0.5) * 96;
          p.oz = (Math.random() - 0.5) * 96;
        }
        const i3 = i * 3;
        pos[i3] = anchorX + p.ox;
        pos[i3 + 1] = p.oy;
        pos[i3 + 2] = anchorZ + p.oz;
      }
    }

    this.posAttr.needsUpdate = true;
  }
}
