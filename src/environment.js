import * as THREE from 'three';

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
    fogColor: 0x1a223d,
    fogDensity: 0.0014,
    sunColor: 0xfb923c,
    sunIntensity: 1.05,
    sunPos: [175, 48, 110],
    hemiSky: 0x64748b,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.65,
    exposure: 1.18,
    headlightsOn: true,
  },
];

function makeSkyTexture(preset) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, preset.skyTop);
  grad.addColorStop(0.46, preset.skyMid);
  grad.addColorStop(0.76, preset.skyHorizon);
  grad.addColorStop(1.0, '#2c353d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft atmospheric cloud wisps
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let i = 0; i < 22; i++) {
    const cx = ((i * 97) % 480) + 16;
    const cy = 110 + ((i * 53) % 130);
    const rw = 42 + (i % 5) * 24;
    const rh = 7 + (i % 3) * 5;
    ctx.beginPath();
    if (ctx.ellipse) {
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
    } else {
      ctx.arc(cx, cy, rh, 0, Math.PI * 2);
    }
    ctx.fill();
  }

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

export class AtmosphereController {
  constructor(scene, renderer, hemiLight, sunLight) {
    this.scene = scene;
    this.renderer = renderer;
    this.hemiLight = hemiLight;
    this.sunLight = sunLight;
    this.presetIdx = 0;

    // Sky Dome Mesh that follows the camera XZ
    this.skyMat = new THREE.MeshBasicMaterial({
      map: makeSkyTexture(LIGHTING_PRESETS[0]),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(590, 28, 18), this.skyMat);
    scene.add(this.skyDome);

    this.applyPreset(0);
  }

  get currentPreset() {
    return LIGHTING_PRESETS[this.presetIdx];
  }

  cyclePreset() {
    this.presetIdx = (this.presetIdx + 1) % LIGHTING_PRESETS.length;
    this.applyPreset(this.presetIdx);
    return this.currentPreset.name;
  }

  applyPreset(idx) {
    const p = LIGHTING_PRESETS[idx];
    this.skyMat.map = makeSkyTexture(p);
    this.skyMat.needsUpdate = true;

    if (this.scene.fog) {
      this.scene.fog.color.setHex(p.fogColor);
      this.scene.fog.density = p.fogDensity;
    }

    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.sunPosOffset = p.sunPos;

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    this.renderer.toneMappingExposure = p.exposure;
  }

  update(px, pz) {
    this.skyDome.position.set(px, 0, pz);
    const [ox, oy, oz] = this.sunPosOffset;
    this.sunLight.position.set(px + ox, oy, pz + oz);
    this.sunLight.target.position.set(px, 0, pz);
    this.sunLight.target.updateMatrixWorld();
  }
}
