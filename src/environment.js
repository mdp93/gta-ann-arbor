import * as THREE from 'three';
import { WORLD_BOUNDS, RIVER_Z, RIVER_HALF_WIDTH, RIVER_WATER_Y } from './worldData.js';

export const LIGHTING_PRESETS = [
  {
    name: 'GOLDEN HOUR',
    skyTop: '#1d4ed8',
    skyMid: '#60a5fa',
    skyHorizon: '#fed7aa',
    fogColor: 0x9ec5e6,
    fogDensity: 0.00115,
    sunColor: 0xffe4b5,
    sunIntensity: 2.1,
    sunPos: [140, 115, 95],
    hemiSky: 0xdbeafe,
    hemiGround: 0x4b5544,
    hemiIntensity: 0.95,
    exposure: 1.12,
    headlightsOn: false,
  },
  {
    name: 'CLEAR MIDDAY',
    skyTop: '#1e40af',
    skyMid: '#3b82f6',
    skyHorizon: '#dbeafe',
    fogColor: 0xb4d4f2,
    fogDensity: 0.00095,
    sunColor: 0xfffbeb,
    sunIntensity: 2.25,
    sunPos: [95, 220, 80],
    hemiSky: 0xeff6ff,
    hemiGround: 0x44563f,
    hemiIntensity: 1.05,
    exposure: 1.08,
    headlightsOn: false,
  },
  {
    name: 'TWILIGHT NEON',
    skyTop: '#090d1e',
    skyMid: '#1e2952',
    skyHorizon: '#c2410c',
    fogColor: 0x1e2948,
    fogDensity: 0.00125,
    sunColor: 0xfb923c,
    sunIntensity: 1.15,
    sunPos: [175, 52, 110],
    hemiSky: 0x7c8ea8,
    hemiGround: 0x223044,
    hemiIntensity: 0.72,
    exposure: 1.22,
    headlightsOn: true,
  },
];

// Full day-night cycle keyframes (phase in 0..1)
// 0.00 = Clear Midday (12:00 PM), 0.36 = Golden Hour (6:30 PM), 0.68 = Twilight Neon / Night (10:30 PM), 1.00 = Clear Midday
const CYCLE_KEYFRAMES = [
  { phase: 0.0, presetIdx: 1, nightFactor: 0.0 },
  { phase: 0.36, presetIdx: 0, nightFactor: 0.15 },
  { phase: 0.68, presetIdx: 2, nightFactor: 1.0 },
  { phase: 1.0, presetIdx: 1, nightFactor: 0.0 },
];

function lerpColorHex(hexA, hexB, t) {
  const ar = (hexA >> 16) & 0xff;
  const ag = (hexA >> 8) & 0xff;
  const ab = hexA & 0xff;
  const br = (hexB >> 16) & 0xff;
  const bg = (hexB >> 8) & 0xff;
  const bb = hexB & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const b = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | b;
}

function lerpCssColor(cssA, cssB, t) {
  const a = parseInt(cssA.replace('#', ''), 16);
  const b = parseInt(cssB.replace('#', ''), 16);
  const out = lerpColorHex(a, b, t);
  return '#' + out.toString(16).padStart(6, '0');
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function drawSkyCanvas(canvas, preset) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, preset.skyTop);
  grad.addColorStop(0.46, preset.skyMid);
  grad.addColorStop(0.76, preset.skyHorizon);
  grad.addColorStop(1.0, '#2c353d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Soft atmospheric cloud wisps
  const sx = w / 512;
  const sy = h / 512;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let i = 0; i < 22; i++) {
    const cx = (((i * 97) % 480) + 16) * sx;
    const cy = (110 + ((i * 53) % 130)) * sy;
    const rw = (42 + (i % 5) * 24) * sx;
    const rh = (7 + (i % 3) * 5) * sy;
    ctx.beginPath();
    if (ctx.ellipse) {
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(cx, cy, rh, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

function makeSkyTexture(preset, size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  drawSkyCanvas(canvas, preset);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Bake a procedural studio + sky reflection environment map so car clearcoat paint, chrome, and glass reflect realistically!
export function buildPbrEnvironment(renderer) {
  if (!THREE.PMREMGenerator) return null;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();

  // Sky hemisphere dome inside reflection scene
  const domeTex = makeSkyTexture(LIGHTING_PRESETS[0]);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(60, 24, 16),
    new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide })
  );
  envScene.add(dome);

  // Bright studio horizon reflection panels for crisp automotive specular highlights
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xfff7ed });
  const warmMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const coolMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd });

  const sunCard = new THREE.Mesh(new THREE.PlaneGeometry(26, 12), warmMat);
  sunCard.position.set(35, 22, 25);
  sunCard.lookAt(0, 0, 0);
  envScene.add(sunCard);

  const skyCard = new THREE.Mesh(new THREE.PlaneGeometry(36, 10), stripMat);
  skyCard.position.set(-32, 28, -20);
  skyCard.lookAt(0, 0, 0);
  envScene.add(skyCard);

  const fillCard = new THREE.Mesh(new THREE.PlaneGeometry(32, 14), coolMat);
  fillCard.position.set(0, 18, -38);
  fillCard.lookAt(0, 0, 0);
  envScene.add(fillCard);

  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  return rt.texture;
}

// --- Shared Lightweight Contact Shadow Decal System ---
// One shared unit plane geometry + 3 lazily cached 128x128 radial soft-alpha textures
// ground every vehicle, aircraft, player, and NPC onto sidewalks, asphalt, and grass
// with zero extra shadow passes.
let _contactShadowGeo = null;
const _contactShadowTexCache = {};

function getContactShadowGeometry() {
  if (!_contactShadowGeo) {
    _contactShadowGeo = new THREE.PlaneGeometry(1, 1);
    _contactShadowGeo.rotateX(-Math.PI / 2);
  }
  return _contactShadowGeo;
}

function getContactShadowTexture(shape = 'character') {
  if (_contactShadowTexCache[shape]) return _contactShadowTexCache[shape];

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  if (shape === 'vehicle') {
    // Soft under-chassis rounded-footprint ambient occlusion (full coverage along wheelbase & fenders)
    const drawSoftBlob = (cx, cy, rx, ry, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rx, ry);
      const grad = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1);
      grad.addColorStop(0.0, `rgba(4, 7, 14, ${alpha})`);
      grad.addColorStop(0.45, `rgba(4, 7, 14, ${alpha * 0.78})`);
      grad.addColorStop(0.76, `rgba(6, 10, 18, ${alpha * 0.28})`);
      grad.addColorStop(1.0, 'rgba(6, 10, 18, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawSoftBlob(64, 64, 54, 58, 0.84);
    drawSoftBlob(64, 40, 44, 32, 0.54);
    drawSoftBlob(64, 88, 44, 32, 0.54);
  } else if (shape === 'aircraft') {
    // Soft cross-silhouette contact shadow (wings + fuselage + horizontal stabilizer)
    const drawEllip = (cx, cy, rx, ry, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rx, ry);
      const grad = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
      grad.addColorStop(0.0, `rgba(4, 7, 14, ${alpha})`);
      grad.addColorStop(0.55, `rgba(4, 7, 14, ${alpha * 0.62})`);
      grad.addColorStop(1.0, 'rgba(6, 10, 18, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawEllip(64, 64, 17, 52, 0.68); // Fuselage
    drawEllip(64, 56, 58, 17, 0.60); // High wing
    drawEllip(64, 106, 26, 10, 0.44); // Tailplane
  } else {
    // Soft circular/oval radial gradient under character feet
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0.0, 'rgba(4, 7, 14, 0.88)');
    grad.addColorStop(0.42, 'rgba(4, 7, 14, 0.64)');
    grad.addColorStop(0.72, 'rgba(6, 10, 18, 0.24)');
    grad.addColorStop(1.0, 'rgba(6, 10, 18, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  _contactShadowTexCache[shape] = tex;
  return tex;
}

export function createContactShadowMesh({
  width = 1.0,
  length = 1.0,
  baseOpacity = 0.52,
  shape = 'character',
  yOffset = 0.036,
} = {}) {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(shape),
    transparent: true,
    opacity: baseOpacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(getContactShadowGeometry(), mat);
  mesh.scale.set(width, 1, length);
  mesh.position.y = yOffset;
  mesh.renderOrder = 2;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.userData.contactShadow = {
    baseWidth: width,
    baseLength: length,
    baseOpacity,
    yOffset,
  };
  return mesh;
}

export function updateContactShadow(shadowMesh, agl = 0, {
  maxHeight = 11.0,
  spreadRate = 0.045,
  scaleYInv = 1.0,
  forceHidden = false,
  opacityScale = 1.0,
} = {}) {
  if (!shadowMesh || !shadowMesh.userData?.contactShadow) return;
  const cfg = shadowMesh.userData.contactShadow;
  if (forceHidden) {
    shadowMesh.visible = false;
    return;
  }
  const clampedAgl = Math.max(0, agl);
  const linearFade = Math.max(0, 1 - clampedAgl / Math.max(0.5, maxHeight));
  const fade = linearFade * linearFade;
  if (fade <= 0.015) {
    shadowMesh.visible = false;
    return;
  }
  shadowMesh.visible = true;
  shadowMesh.position.y = (-clampedAgl * scaleYInv) + cfg.yOffset;
  const spread = 1 + Math.min(0.65, clampedAgl * spreadRate);
  shadowMesh.scale.set(cfg.baseWidth * spread, 1, cfg.baseLength * spread);
  shadowMesh.material.opacity = cfg.baseOpacity * fade * opacityScale;
}

// Configure directional sun shadow frustum, texel resolution & anti-acne biases
// Supports 3-tier quality ('low' | 'medium' | 'high') as well as legacy { highQuality } flag.
export function configureSunShadows(sunLight, { quality = null, highQuality = true } = {}) {
  if (!sunLight || !sunLight.shadow) return;
  const tier = quality === 'low' || quality === 'medium' || quality === 'high'
    ? quality
    : (highQuality ? 'high' : 'low');

  const mapRes = tier === 'high' ? 2048 : tier === 'medium' ? 1536 : 1024;
  const halfExtent = tier === 'high' ? 124 : tier === 'medium' ? 104 : 84;
  sunLight.shadow.mapSize.width = mapRes;
  sunLight.shadow.mapSize.height = mapRes;
  sunLight.shadow.bias = tier === 'low' ? -0.00045 : -0.00035;
  sunLight.shadow.normalBias = tier === 'low' ? 0.032 : tier === 'medium' ? 0.04 : 0.045;
  sunLight.shadow.radius = tier === 'high' ? 2.4 : tier === 'medium' ? 1.6 : 1.0;

  const cam = sunLight.shadow.camera;
  cam.near = 25;
  cam.far = 440;
  cam.left = -halfExtent;
  cam.right = halfExtent;
  cam.top = halfExtent;
  cam.bottom = -halfExtent;
  if (typeof cam.updateProjectionMatrix === 'function') {
    cam.updateProjectionMatrix();
  }
  if (sunLight.shadow.map && typeof sunLight.shadow.map.dispose === 'function') {
    sunLight.shadow.map.dispose();
    sunLight.shadow.map = null;
  }
}

export class AtmosphereController {
  constructor(scene, renderer, hemiLight, sunLight) {
    this.scene = scene;
    this.renderer = renderer;
    this.hemiLight = hemiLight;
    this.sunLight = sunLight;
    this.presetIdx = 0;

    // Dynamic day/night cycle state (~200s per full cycle, starts at Golden Hour)
    this.autoCycle = true;
    this.cycleDuration = 200;
    this.dayPhase = 0.36; // Golden Hour start
    this.nightFactor = 0.15;
    this.timeLabel = '06:30 PM';
    this._skyRefreshTimer = 0;
    this._lastSkyPhase = -1;
    this.onNightChange = null;

    // Sky Dome Mesh that follows the camera XZ (reuses 1 offscreen canvas — zero GPU texture reallocation churn!)
    this._skyCanvas = document.createElement('canvas');
    this._skyCanvas.width = 256;
    this._skyCanvas.height = 256;
    drawSkyCanvas(this._skyCanvas, LIGHTING_PRESETS[0]);
    const skyTex = new THREE.CanvasTexture(this._skyCanvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    this.skyMat = new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(1250, 28, 18), this.skyMat);
    scene.add(this.skyDome);

    // Subtle low-lying morning/twilight mist layer drifting over the Huron River (1 lightweight plane, zero z-fighting)
    this.weatherMistBoost = 0;
    this.riverMistTex = this._makeRiverMistTexture();
    this.riverMistMat = new THREE.MeshBasicMaterial({
      map: this.riverMistTex,
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const riverSpanX = (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) + 80;
    const riverMidX = (WORLD_BOUNDS.minX + WORLD_BOUNDS.maxX) * 0.5;
    this.riverMist = new THREE.Mesh(
      new THREE.PlaneGeometry(riverSpanX, RIVER_HALF_WIDTH * 2.8),
      this.riverMistMat
    );
    this.riverMist.rotation.x = -Math.PI / 2;
    this.riverMist.position.set(riverMidX, RIVER_WATER_Y + 1.32, RIVER_Z);
    this.riverMist.renderOrder = 4;
    scene.add(this.riverMist);

    this._baseFogDensity = LIGHTING_PRESETS[0].fogDensity;
    this._baseHemiIntensity = LIGHTING_PRESETS[0].hemiIntensity;
    this._sunDir = new THREE.Vector3();
    this._sunRight = new THREE.Vector3();
    this._sunUp = new THREE.Vector3();
    this._worldUp = new THREE.Vector3(0, 1, 0);
    this.applyPreset(0);
  }

  // Subtle bloom parameters automatically tuned by time-of-day (lower at midday, richer at twilight/night)
  getBloomParams() {
    const nf = Math.max(0, Math.min(1, this.nightFactor || 0));
    return {
      strength: lerp(0.25, 0.36, nf),
      threshold: lerp(0.95, 0.91, nf),
      radius: lerp(0.32, 0.45, nf),
    };
  }

  _makeRiverMistTexture() {
    const w = 256;
    const h = 128;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    // Feathered river-width alpha envelope so mist fades cleanly toward north & south banks
    const vGrad = ctx.createLinearGradient(0, 0, 0, h);
    vGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
    vGrad.addColorStop(0.22, 'rgba(255, 255, 255, 0.52)');
    vGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)');
    vGrad.addColorStop(0.78, 'rgba(255, 255, 255, 0.52)');
    vGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, w, h);

    // Layered soft horizontal mist ribbons for organic drift
    for (let i = 0; i < 16; i++) {
      const cx = ((i * 53) % w);
      const cy = 24 + ((i * 31) % (h - 48));
      const rx = 28 + (i % 4) * 14;
      const ry = 8 + (i % 3) * 5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.16)' : 'rgba(226, 232, 240, 0.12)';
      ctx.beginPath();
      if (ctx.ellipse) {
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, ry, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping || THREE.RepeatWrapping;
    tex.repeat.set(9, 1);
    return tex;
  }

  setWeatherMistBoost(boost = 0) {
    this.weatherMistBoost = Math.max(0, Math.min(0.18, boost));
    this._updateRiverMist(0);
  }

  // Smooth 0..1 dusk/dawn headlight fade curve derived from day-night nightFactor
  getHeadlightBlend() {
    const nf = Math.max(0, Math.min(1, this.nightFactor || 0));
    const t = Math.max(0, Math.min(1, (nf - 0.12) / 0.48));
    return t * t * (3 - 2 * t);
  }

  _updateRiverMist(dt = 0) {
    if (!this.riverMist || !this.riverMistMat) return;
    const p = ((this.dayPhase % 1) + 1) % 1;
    // Morning/dawn mist peaks around dayPhase 0.84 (~8:00 AM), twilight mist peaks around 0.48 (~11:30 PM / dusk-twilight)
    const morningBell = Math.exp(-Math.pow((p - 0.84) / 0.13, 2));
    const twilightBell = Math.exp(-Math.pow((p - 0.46) / 0.17, 2));
    const baseOpacity = 0.02 + morningBell * 0.22 + twilightBell * 0.17 + this.weatherMistBoost;
    const opacity = Math.max(0, Math.min(0.32, baseOpacity));

    // Blend cool silver-blue morning tint with soft warm-twilight dusk tint
    const tintHex = morningBell >= twilightBell
      ? lerpColorHex(0xcbd5e1, 0xbfdbfe, Math.min(1, morningBell))
      : lerpColorHex(0xfde68a, 0x94a3b8, Math.max(0, Math.min(1, (p - 0.34) / 0.34)));

    this.riverMistMat.color.setHex(tintHex);
    this.riverMistMat.opacity = opacity;
    this.riverMist.visible = opacity > 0.015;

    if (dt > 0 && this.riverMistTex?.offset) {
      this.riverMistTex.offset.x = ((this.riverMistTex.offset.x || 0) + dt * 0.008) % 1;
    }
  }

  get currentPreset() {
    return LIGHTING_PRESETS[this.presetIdx];
  }

  cyclePreset() {
    this.presetIdx = (this.presetIdx + 1) % LIGHTING_PRESETS.length;
    const kf = CYCLE_KEYFRAMES.find((k) => k.presetIdx === this.presetIdx);
    if (kf) this.dayPhase = kf.phase;
    this.applyPreset(this.presetIdx);
    this._lastSkyPhase = this.dayPhase;
    return this.currentPreset.name;
  }

  toggleAutoCycle() {
    this.autoCycle = !this.autoCycle;
    return this.autoCycle;
  }

  _updateTimeLabel() {
    // Map dayPhase 0..1 to 12:00 PM -> 12:00 AM -> 12:00 PM
    const hours24 = (12 + this.dayPhase * 24) % 24;
    const h = Math.floor(hours24);
    const m = Math.floor((hours24 - h) * 60);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    this.timeLabel = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
  }

  _sampleCycle(phase) {
    const p = ((phase % 1) + 1) % 1;
    let a = CYCLE_KEYFRAMES[0];
    let b = CYCLE_KEYFRAMES[1];
    for (let i = 0; i < CYCLE_KEYFRAMES.length - 1; i++) {
      if (p >= CYCLE_KEYFRAMES[i].phase && p <= CYCLE_KEYFRAMES[i + 1].phase) {
        a = CYCLE_KEYFRAMES[i];
        b = CYCLE_KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, b.phase - a.phase);
    const rawT = (p - a.phase) / span;
    const t = rawT * rawT * (3 - 2 * rawT); // smoothstep

    const pa = LIGHTING_PRESETS[a.presetIdx];
    const pb = LIGHTING_PRESETS[b.presetIdx];
    const nightFactor = lerp(a.nightFactor, b.nightFactor, t);

    return {
      name: t < 0.5 ? pa.name : pb.name,
      presetIdx: t < 0.5 ? a.presetIdx : b.presetIdx,
      skyTop: lerpCssColor(pa.skyTop, pb.skyTop, t),
      skyMid: lerpCssColor(pa.skyMid, pb.skyMid, t),
      skyHorizon: lerpCssColor(pa.skyHorizon, pb.skyHorizon, t),
      fogColor: lerpColorHex(pa.fogColor, pb.fogColor, t),
      fogDensity: lerp(pa.fogDensity, pb.fogDensity, t),
      sunColor: lerpColorHex(pa.sunColor, pb.sunColor, t),
      sunIntensity: lerp(pa.sunIntensity, pb.sunIntensity, t),
      sunPos: [
        lerp(pa.sunPos[0], pb.sunPos[0], t),
        lerp(pa.sunPos[1], pb.sunPos[1], t),
        lerp(pa.sunPos[2], pb.sunPos[2], t),
      ],
      hemiSky: lerpColorHex(pa.hemiSky, pb.hemiSky, t),
      hemiGround: lerpColorHex(pa.hemiGround, pb.hemiGround, t),
      hemiIntensity: lerp(pa.hemiIntensity, pb.hemiIntensity, t),
      exposure: lerp(pa.exposure, pb.exposure, t),
      headlightsOn: nightFactor >= 0.45,
      nightFactor,
    };
  }

  _applySampledState(s, updateSkyTexture) {
    if (updateSkyTexture && this._skyCanvas && this.skyMat.map) {
      drawSkyCanvas(this._skyCanvas, s);
      this.skyMat.map.needsUpdate = true;
    }

    this._baseFogDensity = s.fogDensity;
    this._baseHemiIntensity = s.hemiIntensity;
    if (this.scene.fog) {
      this.scene.fog.color.setHex(s.fogColor);
      this.scene.fog.density = s.fogDensity;
    }

    this.sunLight.color.setHex(s.sunColor);
    this.sunLight.intensity = s.sunIntensity;
    this.sunPosOffset = s.sunPos;

    this.hemiLight.color.setHex(s.hemiSky);
    this.hemiLight.groundColor.setHex(s.hemiGround);
    this.hemiLight.intensity = s.hemiIntensity;

    this.renderer.toneMappingExposure = s.exposure;
    this.nightFactor = s.nightFactor;
    this.presetIdx = s.presetIdx;
    this._updateTimeLabel();
    this._updateRiverMist(0);
  }

  applyPreset(idx) {
    const p = LIGHTING_PRESETS[idx];
    const kf = CYCLE_KEYFRAMES.find((k) => k.presetIdx === idx);
    this.nightFactor = kf ? kf.nightFactor : p.headlightsOn ? 1.0 : 0.0;
    this._applySampledState({ ...p, presetIdx: idx, nightFactor: this.nightFactor }, true);
  }

  update(px, pz, dt = 0, py = 0, focusX = px, focusZ = pz) {
    if (this.autoCycle && dt > 0) {
      this.dayPhase = (this.dayPhase + dt / this.cycleDuration) % 1;
      const sampled = this._sampleCycle(this.dayPhase);
      this._skyRefreshTimer += dt;
      const refreshSky = this._skyRefreshTimer >= 1.5 || Math.abs(this.dayPhase - this._lastSkyPhase) > 0.025;
      if (refreshSky) {
        this._skyRefreshTimer = 0;
        this._lastSkyPhase = this.dayPhase;
      }
      this._applySampledState(sampled, refreshSky);
    }
    this._updateRiverMist(dt);

    // Thin horizon haze slightly at high flight altitude so the skyline, river & night lights stay crisp
    const altFactor = Math.max(0, Math.min(1, (py - 16) / 115));
    if (this.scene.fog && this._baseFogDensity) {
      this.scene.fog.density = this._baseFogDensity * (1 - 0.42 * altFactor);
    }
    if (this._baseHemiIntensity !== undefined) {
      this.hemiLight.intensity = this._baseHemiIntensity + altFactor * this.nightFactor * 0.22;
    }

    this.skyDome.position.set(px, py * 0.35, pz);

    // Center shadow frustum around player + forward camera target, snapped to shadow-map texels
    // to eliminate shadow-edge shimmer/crawling while moving across Ann Arbor.
    const [ox, oy, oz] = this.sunPosOffset;
    const rawTargetX = px * 0.72 + focusX * 0.28;
    const rawTargetZ = pz * 0.72 + focusZ * 0.28;
    const targetY = Math.min(Math.max(0, py * 0.35), 36);

    let snappedX = rawTargetX;
    let snappedZ = rawTargetZ;
    const shadowCam = this.sunLight.shadow?.camera;
    const mapW = this.sunLight.shadow?.mapSize?.width || 2048;
    if (shadowCam && typeof shadowCam.right === 'number' && typeof shadowCam.left === 'number' && mapW > 0) {
      const texelSize = (shadowCam.right - shadowCam.left) / mapW;
      if (texelSize > 0.0001) {
        const sunLen = Math.hypot(ox, oy, oz) || 1;
        this._sunDir.set(ox / sunLen, oy / sunLen, oz / sunLen);
        // Build light-space right/up basis without allocating per frame
        const rx = this._worldUp.y * this._sunDir.z - this._worldUp.z * this._sunDir.y;
        const ry = this._worldUp.z * this._sunDir.x - this._worldUp.x * this._sunDir.z;
        const rz = this._worldUp.x * this._sunDir.y - this._worldUp.y * this._sunDir.x;
        const rLen = Math.hypot(rx, ry, rz) || 1;
        this._sunRight.set(rx / rLen, ry / rLen, rz / rLen);
        this._sunUp.set(
          this._sunDir.y * this._sunRight.z - this._sunDir.z * this._sunRight.y,
          this._sunDir.z * this._sunRight.x - this._sunDir.x * this._sunRight.z,
          this._sunDir.x * this._sunRight.y - this._sunDir.y * this._sunRight.x
        );

        const projR = rawTargetX * this._sunRight.x + targetY * this._sunRight.y + rawTargetZ * this._sunRight.z;
        const projU = rawTargetX * this._sunUp.x + targetY * this._sunUp.y + rawTargetZ * this._sunUp.z;
        const projD = rawTargetX * this._sunDir.x + targetY * this._sunDir.y + rawTargetZ * this._sunDir.z;

        const snapR = Math.round(projR / texelSize) * texelSize;
        const snapU = Math.round(projU / texelSize) * texelSize;

        snappedX = this._sunRight.x * snapR + this._sunUp.x * snapU + this._sunDir.x * projD;
        snappedZ = this._sunRight.z * snapR + this._sunUp.z * snapU + this._sunDir.z * projD;
      }
    }

    this.sunLight.position.set(snappedX + ox, Math.max(oy, targetY + oy * 0.92), snappedZ + oz);
    this.sunLight.target.position.set(snappedX, targetY, snappedZ);
    this.sunLight.target.updateMatrixWorld();
  }
}
