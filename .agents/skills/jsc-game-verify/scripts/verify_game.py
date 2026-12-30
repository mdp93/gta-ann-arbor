#!/usr/bin/env python3
"""Headless end-to-end verification suite for GTA: Ann Arbor using macOS WebKit JSC."""
import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
assert (ROOT / 'index.html').exists(), f'Expected repo root at {ROOT}'

JSC_PATH = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'

# 1. Verify index.html importmap JSON, version sync, DOM IDs & ES module import/export links
html = (ROOT / 'index.html').read_text()
m_main_ver = re.search(r'<script type="module" src="\./src/main\.js\?v=(\d+)"', html)
assert m_main_ver, 'Missing versioned ./src/main.js?v=<N> script tag in index.html'
ver_tag = f'?v={m_main_ver.group(1)}'
assert f'./styles.css{ver_tag}' in html, f'styles.css not synced to {ver_tag} in index.html'

m_imap = re.search(r'<script type="importmap">\s*(\{.*?\})\s*</script>', html, re.S)
assert m_imap, 'Missing importmap in index.html'
imap = json.loads(m_imap.group(1))['imports']

src_files = sorted(p.name for p in (ROOT / 'src').glob('*.js'))
for fname in src_files:
    if fname in ('main.js', 'photoTextures.js'):
        continue
    key = f'./src/{fname}'
    assert key in imap, f'{key} missing from index.html importmap!'
    assert imap[key].endswith(ver_tag), f'{key} not synced to {ver_tag}: {imap[key]}'

html_ids = set(re.findall(r'id="([^"]+)"', html))
main_src = (ROOT / 'src' / 'main.js').read_text()
main_ids = set(re.findall(r"getElementById\('([^']+)'\)", main_src))
missing_ids = main_ids - html_ids
assert not missing_ids, f'DOM IDs referenced in main.js missing from index.html: {missing_ids}'

exports_by_file = {}
for p in (ROOT / 'src').glob('*.js'):
    txt = p.read_text()
    exps = set(re.findall(r'export\s+(?:const|let|var|function|class)\s+([A-Za-z0-9_]+)', txt))
    for m in re.finditer(r'export\s*\{([^}]+)\}', txt):
        for part in m.group(1).split(','):
            part = part.strip()
            if ' as ' in part:
                exps.add(part.split(' as ')[1].strip())
            elif part:
                exps.add(part)
    exports_by_file[p.name] = exps

for p in sorted((ROOT / 'src').glob('*.js')):
    txt = p.read_text()
    for m in re.finditer(r"import\s*\{([^}]+)\}\s*from\s*['\"]([^'\"]+)['\"]", txt, re.S):
        names, target = m.groups()
        if target == 'three' or target.startswith('three/addons/'):
            continue
        tname = Path(target).name
        assert tname in exports_by_file, f'Missing file import in {p.name}: {target}'
        for part in names.split(','):
            part = part.strip()
            if not part:
                continue
            orig = part.split(' as ')[0].strip()
            assert orig in exports_by_file[tname], f'Broken import in {p.name}: {orig} not exported by {tname}'

print(f'HTML, ImportMap ({ver_tag}) & ES Link Audit OK: {len(imap)} mapped imports, {len(main_ids)} DOM IDs verified.')

# 2. Bundle all ES modules in dependency order for WebKit JSC execution
MODULES = [
    'audio.js',
    'worldData.js',
    'pbrTextures.js',
    'photoTextures.js',
    'architecture3D.js',
    'landmarks3D.js',
    'kerrytown3D.js',
    'stateStreet3D.js',
    'medicalAndArb3D.js',
    'northCampus3D.js',
    'northExpansion3D.js',
    'downtownAndAmtrak3D.js',
    'southSide3D.js',
    'burnsPark3D.js',
    'centralInfill3D.js',
    'huronRiver.js',
    'streetscape.js',
    'potholes.js',
    'environment.js',
    'parkingLots.js',
    'worldBuilder.js',
    'weather.js',
    'characterModel.js',
    'vehicles.js',
    'aircraft.js',
    'jetpack.js',
    'player.js',
    'pedestrians.js',
    'police.js',
    'missions.js',
    'collectibles.js',
    'shopsAndSafehouses.js',
    'sideHustles.js',
    'touchControls.js',
    'minimap.js',
]

THREE_MOCK = r"""
globalThis.window = globalThis;
globalThis.performance = { now: () => 1000 };
globalThis.document = {
  createElement(tag) {
    if (tag === 'canvas') {
      return {
        width: 256,
        height: 256,
        getContext() {
          return {
            fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
            globalAlpha: 1, lineJoin: '', shadowColor: '', shadowBlur: 0,
            fillRect() {}, strokeRect() {}, clearRect() {},
            beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {},
            quadraticCurveTo() {}, bezierCurveTo() {}, fill() {}, stroke() {}, clip() {},
            fillText() {}, strokeText() {}, setLineDash() {},
            save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
            measureText(t) { return { width: String(t).length * 8 }; },
            createLinearGradient() { return { addColorStop() {} }; },
            createRadialGradient() { return { addColorStop() {} }; },
          };
        }
      };
    }
    return { className: '', style: {}, classList: { add(){}, remove(){}, toggle(){} }, appendChild(){}, append(){} };
  }
};

class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  normalize() { const l = Math.hypot(this.x, this.y, this.z) || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
  clone() { return new Vec3(this.x, this.y, this.z); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
}

class Euler {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(e) { this.x = e.x; this.y = e.y; this.z = e.z; return this; }
}

class ColorMock {
  constructor(c = 0xffffff) { this.set(c); }
  set(c) {
    if (typeof c === 'number') this._hex = c;
    else if (typeof c === 'string' && c.startsWith('#')) this._hex = parseInt(c.slice(1), 16) || 0;
    else if (c && typeof c._hex === 'number') this._hex = c._hex;
    else this._hex = 0xffffff;
    return this;
  }
  setHex(h) { this._hex = h; return this; }
  getHex() { return this._hex; }
  clone() { return new ColorMock(this._hex); }
}

class Obj3D {
  constructor() {
    this.position = new Vec3();
    this.rotation = new Euler();
    this.scale = new Vec3(1, 1, 1);
    this.children = [];
    this.visible = true;
    this.userData = {};
    this.parent = null;
  }
  add(...objs) {
    for (const o of objs) {
      if (!o) continue;
      o.parent = this;
      this.children.push(o);
    }
    return this;
  }
  remove(...objs) {
    for (const o of objs) {
      const i = this.children.indexOf(o);
      if (i !== -1) { this.children.splice(i, 1); o.parent = null; }
    }
    return this;
  }
  lookAt() {}
  updateMatrixWorld() {}
  traverse(fn) {
    fn(this);
    for (const c of this.children) {
      if (c && c.traverse) c.traverse(fn);
    }
  }
  clone() {
    const c = new this.constructor(this.geometry, this.material);
    c.position.copy(this.position);
    c.rotation.copy(this.rotation);
    c.scale.copy(this.scale);
    for (const ch of this.children) c.add(ch.clone());
    return c;
  }
}

class Geom {
  constructor(...args) {
    this.args = args;
    this.attributes = { position: { count: 8, getX: () => 0, getY: () => 0, getZ: () => 0, setXYZ() {} } };
  }
  rotateX() { return this; }
  rotateY() { return this; }
  rotateZ() { return this; }
  translate() { return this; }
  computeVertexNormals() { return this; }
  setAttribute() { return this; }
  setDrawRange(start, count) { this.drawRange = { start, count }; }
  dispose() {}
}

class Mat {
  constructor(opts = {}) {
    Object.assign(this, opts);
    this.color = new ColorMock(opts.color !== undefined ? opts.color : 0xffffff);
    this.emissive = new ColorMock(opts.emissive !== undefined ? opts.emissive : 0x000000);
  }
  clone() {
    const m = new Mat(this);
    m.color = this.color.clone();
    m.emissive = this.emissive.clone();
    return m;
  }
  dispose() {}
}

class MeshMock extends Obj3D {
  constructor(g, m) {
    super();
    this.isMesh = true;
    this.geometry = g || new Geom();
    this.material = m || new Mat();
  }
}

class LightMock extends Obj3D {
  constructor(color = 0xffffff, intensity = 1) {
    super();
    this.color = new ColorMock(color);
    this.groundColor = new ColorMock(0x444444);
    this.intensity = intensity;
    this.target = new Obj3D();
    this.shadow = { mapSize: {}, camera: {} };
  }
}

globalThis.THREE = {
  DoubleSide: 2, BackSide: 1, FrontSide: 0, RepeatWrapping: 1000, ClampToEdgeWrapping: 1001, SRGBColorSpace: 'srgb',
  PCFSoftShadowMap: 2, ACESFilmicToneMapping: 4, AdditiveBlending: 2, HalfFloatType: 1016,
  WebGLRenderTarget: class { constructor(w=1,h=1,o={}){ this.width=w; this.height=h; this.options=o; } dispose(){} },
  Vector2: class { constructor(x=0,y=0){this.x=x;this.y=y;} set(x,y){this.x=x;this.y=y;return this;} },
  Vector3: Vec3,
  Color: ColorMock,
  Object3D: Obj3D,
  Group: class extends Obj3D {},
  Scene: class extends Obj3D {},
  Mesh: MeshMock,
  InstancedMesh: class extends MeshMock { setMatrixAt(){} },
  Matrix4: class { makeRotationY(){return this;} setPosition(){return this;} compose(){return this;} },
  Quaternion: class { setFromAxisAngle(){return this;} },
  FogExp2: class { constructor(c, d){ this.color = new ColorMock(c); this.density = d; } },
  PerspectiveCamera: class extends Obj3D { constructor(){ super(); this.fov = 60; this.up = new Vec3(0, 1, 0); } updateProjectionMatrix(){} },
  HemisphereLight: LightMock,
  DirectionalLight: LightMock,
  PointLight: LightMock,
  SpotLight: LightMock,
  BoxGeometry: Geom,
  PlaneGeometry: Geom,
  CylinderGeometry: Geom,
  ConeGeometry: Geom,
  SphereGeometry: Geom,
  RingGeometry: Geom,
  TorusGeometry: Geom,
  CircleGeometry: Geom,
  DodecahedronGeometry: Geom,
  IcosahedronGeometry: Geom,
  OctahedronGeometry: Geom,
  CapsuleGeometry: Geom,
  ExtrudeGeometry: Geom,
  ShapeGeometry: Geom,
  BufferGeometry: Geom,
  Float32BufferAttribute: class {},
  Shape: class { moveTo(){} lineTo(){} absarc(){} quadraticCurveTo(){} bezierCurveTo(){} closePath(){} },
  Path: class { moveTo(){} lineTo(){} absarc(){} closePath(){} },
  CanvasTexture: class { constructor(c){ this.image = c; this.repeat = { set(){} }; this.offset = { set(){} }; } clone(){ return new globalThis.THREE.CanvasTexture(this.image); } },
  MeshStandardMaterial: Mat,
  MeshPhysicalMaterial: Mat,
  MeshBasicMaterial: Mat,
  MeshLambertMaterial: Mat,
  PointsMaterial: Mat,
  Points: class extends MeshMock { constructor(g, m){ super(g, m); this.isPoints = true; } },
  SpriteMaterial: Mat,
  Sprite: class extends Obj3D { constructor(m){ super(); this.material = m; } },
};
"""


def transform_es_module(code: str, filename: str) -> str:
    code = re.sub(r"import\s+\*\s+as\s+THREE\s+from\s+['\"][^'\"]+['\"];?", '', code)
    aliases = []

    def repl_import(m):
        for part in m.group(1).split(','):
            part = part.strip()
            if ' as ' in part:
                orig, alias = [x.strip() for x in part.split(' as ', 1)]
                aliases.append((orig, alias))
        return ''

    code = re.sub(r"import\s*\{([^}]+)\}\s*from\s*['\"][^'\"]+['\"];?", repl_import, code, flags=re.S)

    lines = []
    exports = []
    for line in code.splitlines():
        m_exp = re.match(r'^(\s*)export\s+(const|let|var|function|class)\s+([A-Za-z0-9_]+)(.*)$', line)
        if m_exp:
            indent, kw, name, rest = m_exp.groups()
            exports.append(name)
            lines.append(f'{indent}{kw} {name}{rest}')
        else:
            lines.append(line)

    alias_lines = '\n'.join(f'  const {alias} = globalThis.__exports.{orig};' for orig, alias in aliases)
    assigns = '\n'.join(f'  globalThis.__exports.{n} = {n};' for n in exports)
    return (
        f'// === MODULE: {filename} ===\n'
        f'(() => {{\n  with (globalThis.__exports) {{\n{alias_lines}\n'
        + '\n'.join(lines)
        + f'\n{assigns}\n  }}\n}})();\n'
    )


core_parts = ['globalThis.__exports = {};\n', THREE_MOCK]
for mod in MODULES:
    src = (ROOT / 'src' / mod).read_text()
    core_parts.append(transform_es_module(src, mod))
core_bundle = '\n'.join(core_parts)

TEST_DRIVER = r"""
const E = globalThis.__exports;
function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x9ec5e6, 0.00115);
const renderer = { toneMappingExposure: 1.1 };
const hemi = new THREE.HemisphereLight(0xdbeafe, 0x4b5544, 0.95);
const sun = new THREE.DirectionalLight(0xffe4b5, 2.1);

const toasts = [];
const banners = [];
const showToast = (m, t) => toasts.push({ m, t });
const showBanner = (a, b, s) => banners.push({ a, b, s });

const audio = new E.SoundEngine();
const world = E.buildAnnArborWorld(scene);
const atmosphere = new E.AtmosphereController(scene, renderer, hemi, sun);
const vehicleMgr = new E.VehicleManager(scene, world, audio, showToast);
vehicleMgr.spawnInitialVehicles();

const player = new E.PlayerController(scene, world, vehicleMgr, audio, showToast);
const pedMgr = new E.PedestrianManager(scene, world, audio, showToast);
pedMgr.spawnAmbientCrowd();
const policeMgr = new E.PoliceManager(scene, vehicleMgr, pedMgr, audio, showToast);
const missionMgr = new E.MissionManager(scene, vehicleMgr, pedMgr, policeMgr, audio, {
  onToast: showToast,
  onBanner: showBanner,
});
const collectiblesMgr = new E.CollectiblesManager(scene, audio, {
  onToast: showToast,
  onBanner: showBanner,
});
const weather = new E.WeatherController(scene, world, vehicleMgr, atmosphere);
const shopsMgr = new E.ShopsAndSafehousesManager(
  scene, world, vehicleMgr, policeMgr, missionMgr, collectiblesMgr, audio,
  { onToast: showToast, onBanner: showBanner }
);

const radarCanvas = document.createElement('canvas');
const fullMapCanvas = document.createElement('canvas');
const minimap = new E.MinimapRenderer(radarCanvas, fullMapCanvas, world.mapBuildings);

print('World built: colliders=' + world.colliders.length + ', ramps=' + world.ramps.length + ', vehicles=' + vehicleMgr.vehicles.length);

// --- CHECK 1: 22 Unique Stunt Jumps clear of colliders & river ---
assert(world.ramps.length === 22, 'Expected 22 Unique Stunt Jumps, got ' + world.ramps.length);
const rampIds = new Set();
for (const r of world.ramps) {
  assert(r.id && !rampIds.has(r.id), 'Duplicate or missing ramp id: ' + r.id);
  rampIds.add(r.id);
  assert(!E.isInHuronRiver(r.x, r.z), 'Ramp in river water: ' + r.id);
  for (const c of world.colliders) {
    assert(!(r.x + 2.8 > c.minX && r.x - 2.8 < c.maxX && r.z + 2.8 > c.minZ && r.z - 2.8 < c.maxZ),
      `${r.id} overlaps collider '${c.label}'`);
  }
}
print('CHECK 1 PASSED: All ' + world.ramps.length + ' Unique Stunt Ramps clear of colliders & river.');

// --- CHECK 2: Venues & Safehouse Garage Carports clear of colliders & river ---
assert(E.VENUES.length === 11, 'Expected 11 venues, got ' + E.VENUES.length);
const safehouseCount = E.VENUES.filter((v) => v.kind === 'safehouse').length;
assert(safehouseCount === 6, 'Expected 6 safehouses, got ' + safehouseCount);
for (const v of E.VENUES) {
  assert(!E.isInHuronRiver(v.x, v.z), 'Venue in river water: ' + v.id);
  for (const c of world.colliders) {
    assert(!(v.x + 0.85 > c.minX && v.x - 0.85 < c.maxX && v.z + 0.85 > c.minZ && v.z - 0.85 < c.maxZ),
      `Venue ${v.id} inside collider '${c.label}'`);
  }
  if (v.garageSpot) {
    const gs = v.garageSpot;
    assert(!E.isInHuronRiver(gs.x, gs.z), 'Garage carport in river water: ' + v.id);
    for (const c of world.colliders) {
      assert(!(gs.x + 2.1 > c.minX && gs.x - 2.1 < c.maxX && gs.z + 3.2 > c.minZ && gs.z - 3.2 < c.maxZ),
        `GarageSpot of ${v.id} overlaps collider '${c.label}'`);
    }
  }
}
print('CHECK 2 PASSED: All 8 Venue markers and 2 Personal Garage carports clear of colliders & river.');

// --- CHECK 3: Weather & Seasons cycling ---
assert(weather.cachedNatureMats.length > 0 && weather.cachedRoadMats.length > 0, 'Expected WeatherController material caches');
const baseVehCount = vehicleMgr.vehicles.length;
const w1 = weather.cycleWeather();
assert(weather.currentMode.id === 'autumn', 'Expected autumn');
const w2 = weather.cycleWeather();
assert(weather.currentMode.id === 'snow' && weather.activeSnowplows.length === 2 && vehicleMgr.vehicles.length === baseVehCount + 2, 'Expected snow + 2 snowplows');
const w3 = weather.cycleWeather();
assert(weather.currentMode.id === 'rain' && weather.activeSnowplows.length === 0 && Math.abs(weather.cachedRoadMats[0].mat.roughness - 0.14) < 0.001, 'Expected rain wet roads');
const w4 = weather.cycleWeather();
assert(weather.currentMode.id === 'clear' && weather.cachedNatureMats[0].mat.color.getHex() === weather.cachedNatureMats[0].origHex, 'Expected restored clear materials');
print('CHECK 3 PASSED: All 4 Weather/Season modes verified (' + [w1, w2, w3, w4].join(' -> ') + ').');

// --- CHECK 4: Outfits, Customs & Stunt Physics ---
assert(E.PLAYER_OUTFITS.length === 6, 'Expected 6 M-Den outfits');
for (const out of E.PLAYER_OUTFITS) {
  player.applyOutfit(out.id);
  assert(player.equippedOutfit === out.id && player.mesh, 'Failed to equip outfit: ' + out.id);
}
player.applyOutfit('football');
const customCar = vehicleMgr.spawnVehicle('wolverine_gt', -74.0, 37.5, 0, { isParked: true });
const origBodyChildren = customCar.bodyGroup.children.length;
const origMaxHp = customCar.maxHp;
vehicleMgr.resprayVehicle(customCar, 0xffcb05);
vehicleMgr.setLicensePlate(customCar, 'GOBLUE');
vehicleMgr.applyWingedLivery(customCar);
vehicleMgr.applyTurboUpgrade(customCar);
vehicleMgr.applyHeavyArmorUpgrade(customCar);
assert(customCar.customColor === 0xffcb05 && customCar.hasWingedLivery && customCar.bodyGroup.children.length === origBodyChildren + 1, 'Customs visual mismatch');
assert(customCar.turboLevel === 1 && customCar.armorLevel === 1 && customCar.maxHp === origMaxHp * 2, 'Customs upgrade stats mismatch');

const ramp1 = world.ramps[0];
const stuntCar = vehicleMgr.spawnVehicle('wolverine_gt', ramp1.x, ramp1.z, Math.atan2(ramp1.dirX, ramp1.dirZ), {});
stuntCar.isPlayerControlled = true;
stuntCar.speed = 32;
player.inVehicle = stuntCar;
let launchedRamp = null, landedInfo = null;
const pState = {
  x: stuntCar.x, z: stuntCar.z, wantedLevel: 0, inVehicle: true, cash: player.cash,
  onRiverSplash: () => {},
  onStuntLaunch: (v, r) => { launchedRamp = r; },
  onStuntLand: (v, r, airTime) => { landedInfo = { r, airTime }; shopsMgr.recordStuntJump(r, airTime, player); },
};
const zeroInput = { forward: true, backward: false, left: false, right: false, sprint: false, jump: false };
vehicleMgr.update(0.02, zeroInput, pState, () => {});
assert(launchedRamp && launchedRamp.id === ramp1.id, 'Expected onStuntLaunch');
for (let step = 0; step < 90 && !landedInfo; step++) {
  pState.x = stuntCar.x; pState.z = stuntCar.z;
  vehicleMgr.update(0.03, zeroInput, pState, () => {});
}
assert(landedInfo && shopsMgr.completedStunts.has(ramp1.id), 'Expected stunt landing recorded');
assert(shopsMgr.stuntComboCount === 1 && shopsMgr.stuntComboTimer > 8, 'Expected Stunt Combo window opened');
const ramp2 = world.ramps.find((r) => r.id === 'stunt_19') || world.ramps[1];
const cashBeforeCombo = player.cash;
const comboRes = shopsMgr.recordStuntJump(ramp2, 1.15, player);
assert(comboRes && comboRes.comboCount === 2 && comboRes.comboBonus === 3000 && player.cash === cashBeforeCombo + 4500, 'Expected Stunt Combo x2 bonus');
print('CHECK 4 PASSED: 6 outfits, Maize n Spray upgrades, Unique Stunt Jump & Stunt Combo x2 verified.');

// --- CHECK 5: Persistent Save/Load & Garage Respawn ---
player.inVehicle = null;
stuntCar.isPlayerControlled = false;
player.cash = 25000; player.maxHealth = 125; player.health = 118; player.armor = 85; player.sprintMult = 1.15;
player.grantWeapon('pistol', 28);
shopsMgr.ownedSafehouses.add('tower_plaza_penthouse');
shopsMgr.ownedSafehouses.add('eisenhower_condo');
shopsMgr.ownedSafehouses.add('burns_park_bungalow');
shopsMgr.ownedSafehouses.add('broadway_luxury_loft');
const towerVenue = E.VENUES.find((v) => v.id === 'tower_plaza_penthouse');
assert(shopsMgr.storeVehicleInGarage(towerVenue, customCar) === true, 'Garage store failed');
missionMgr.completed.add('zingerman_run');
collectiblesMgr.collectedPackages.add('pkg_0');
shopsMgr.saveGame(player, true);

const player2 = new E.PlayerController(scene, world, vehicleMgr, audio, showToast);
const missionMgr2 = new E.MissionManager(scene, vehicleMgr, pedMgr, policeMgr, audio, { onToast: showToast, onBanner: showBanner });
const collectiblesMgr2 = new E.CollectiblesManager(scene, audio, { onToast: showToast, onBanner: showBanner });
const shopsMgr2 = new E.ShopsAndSafehousesManager(
  scene, world, vehicleMgr, policeMgr, missionMgr2, collectiblesMgr2, audio,
  { onToast: showToast, onBanner: showBanner }
);
assert(shopsMgr2.loadGame(player2) === true && player2.cash === 25000 && player2.equippedOutfit === 'football', 'Save/Load restore mismatch');
for (const shId of ['west_quad_dorm', 'tower_plaza_penthouse', 'eisenhower_condo', 'burns_park_bungalow', 'broadway_luxury_loft']) {
  assert(shopsMgr2.ownedSafehouses.has(shId), 'Missing persisted safehouse: ' + shId);
}
const shMapIcons = shopsMgr2.getMapIcons().filter((i) => i.kind === 'safehouse');
assert(shMapIcons.length === 6, 'Expected 6 safehouse map icons, got ' + shMapIcons.length);
assert(shMapIcons.filter((i) => i.owned && i.color === '#10b981').length === 5, 'Expected 5 owned emerald safehouse icons');
assert(shMapIcons.filter((i) => !i.owned && i.color === '#f59e0b').length === 1, 'Expected 1 unowned amber safehouse icon');
const respawnedCar = shopsMgr2.spawnedGarageInstances['tower_plaza_penthouse'];
assert(respawnedCar && respawnedCar.customColor === 0xffcb05 && respawnedCar.customPlate === 'GOBLUE' && respawnedCar.hasWingedLivery && respawnedCar.turboLevel === 1, 'Garage respawn mismatch');
const statsSnap2 = shopsMgr2.getStatsSnapshot();
assert(statsSnap2.stats.bestStuntCombo >= 2 && statsSnap2.achievements.some((a) => a.id === 'combo_king' && a.unlocked), 'Expected persisted lifetime stats & unlocked achievement');
print('CHECK 5 PASSED: Persistent Save/Load round-trip, Custom Plate, Stats & Garage respawn verified.');

// --- CHECK 6: POI Spatial Separation ---
const pois = [];
for (const r of world.ramps) pois.push({ kind: 'ramp', id: r.id, x: r.x, z: r.z, rad: 4.0 });
for (const v of E.VENUES) {
  pois.push({ kind: 'venue', id: v.id, x: v.x, z: v.z, rad: 2.0 });
  if (v.garageSpot) pois.push({ kind: 'carport', id: v.id + '_garage', x: v.garageSpot.x, z: v.garageSpot.z, rad: 3.2 });
}
for (const wp of collectiblesMgr.weaponNodes) pois.push({ kind: 'weapon', id: wp.id, x: wp.x, z: wp.z, rad: 1.5 });
for (const pk of collectiblesMgr.packageNodes) pois.push({ kind: 'package', id: pk.id, x: pk.x, z: pk.z, rad: 1.5 });
for (const m of E.MISSION_DEFS) pois.push({ kind: 'mission', id: m.id, x: m.startX, z: m.startZ, rad: 2.5 });
for (let i = 0; i < pois.length; i++) {
  for (let j = i + 1; j < pois.length; j++) {
    const a = pois[i], b = pois[j];
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    assert(d >= a.rad + b.rad, `POI overlap: ${a.kind}:${a.id} <-> ${b.kind}:${b.id}`);
  }
}
print('CHECK 6 PASSED: All ' + pois.length + ' interactive POIs cleanly separated.');

// --- CHECK 7: Zero Text Overlaps on Full-Screen GPS Map across Zooms & Filters ---
const mapState = {
  px: player2.x, pz: player2.z, heading: player2.heading,
  vehicles: vehicleMgr.vehicles, playerVehicle: null,
  markers: missionMgr2.getMapMarkers(), primaryTarget: null, gpsPath: [],
  venueIcons: shopsMgr2.getMapIcons(),
};
for (const filter of ['all', 'poi', 'landmarks', 'clean']) {
  minimap.setFilterMode(filter);
  for (const zTarget of [1.0, 1.8, 3.0]) {
    minimap.resetView();
    if (zTarget > 1.0) minimap.zoomAt(zTarget, 430, 300);
    const drawnTexts = [];
    const origFillText = minimap.fCtx.fillText;
    minimap.fCtx.fillText = function(txt, tx, ty) {
      const s = String(txt);
      if (s.length > 2) {
        const w = s.length * 6.2;
        drawnTexts.push({ s, x1: tx - w / 2, y1: ty - 6, x2: tx + w / 2, y2: ty + 6 });
      }
    };
    minimap.renderFullMap(mapState);
    minimap.fCtx.fillText = origFillText;
    if (filter !== 'clean') {
      const minExpected = zTarget === 1.0 ? 5 : 3;
      assert(drawnTexts.length >= minExpected, `Expected >=${minExpected} labels in ${filter}@${zTarget}x`);
    }
    for (let i = 0; i < drawnTexts.length; i++) {
      for (let j = i + 1; j < drawnTexts.length; j++) {
        const a = drawnTexts[i], b = drawnTexts[j];
        assert(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2,
          `MAP LABEL OVERLAP (${filter}@${zTarget}x): "${a.s}" <-> "${b.s}"`);
      }
    }
  }
}
minimap.resetView(); minimap.setFilterMode('all'); minimap.renderFullMap(mapState);
assert(minimap.hitTestFullMap(430, 300)?.title, 'Expected hitTestFullMap title');
print('CHECK 7 PASSED: Zero overlapping GPS Map labels across all zooms & filters.');

// --- CHECK 8: Citywide Traffic Distribution & 15s Anti-Gridlock Simulation ---
const sceneT = new THREE.Scene();
const vehMgrT = new E.VehicleManager(sceneT, world, audio, showToast);
vehMgrT.spawnInitialVehicles();
for (const pv of vehMgrT.vehicles) {
  assert(!E.isInHuronRiver(pv.x, pv.z), 'Vehicle in river: ' + pv.spec.name);
  if (pv.isParked) {
    for (const c of world.colliders) {
      assert(!(pv.x + 1.2 > c.minX && pv.x - 1.2 < c.maxX && pv.z + 1.2 > c.minZ && pv.z - 1.2 < c.maxZ),
        `Parked car at (${pv.x},${pv.z}) inside ${c.label}`);
    }
  }
}
const initAmbient = vehMgrT.vehicles.filter((v) => v.isAmbientTraffic);
assert(initAmbient.length >= 50, 'Expected >= 50 ambient cars');
const districtsWithTraffic = new Set(initAmbient.map((v) => E.getDistrictAt(v.x, v.z)));
assert(districtsWithTraffic.size >= 5, 'Expected traffic in >= 5 districts');
const simPlayer = { x: -220, z: 30, wantedLevel: 0, inVehicle: false, cash: 500 };
const emptyIn = { forward: false, backward: false, left: false, right: false, sprint: false, jump: false };
const initPosMap = new Map(initAmbient.map((v) => [v.uid, { x: v.x, z: v.z }]));
for (let step = 0; step < 300; step++) vehMgrT.update(0.05, emptyIn, simPlayer, () => {});
const postAmbient = vehMgrT.vehicles.filter((v) => v.isAmbientTraffic && !v.destroyed);
const movingRatio = postAmbient.filter((v) => v.speed > 7.5).length / Math.max(1, postAmbient.length);
const healthyFlowRatio = postAmbient.filter((v) => v.speed > 6.5 || Boolean(v.aiWaitReason) || v.aiStopState === 'approaching').length / Math.max(1, postAmbient.length);
const controlStoppedCount = postAmbient.filter((v) => v.aiWaitReason === 'signal' || v.aiWaitReason === 'stop_sign' || v.aiWaitReason === 'queue').length;
const nearDowntown = postAmbient.filter((v) => Math.hypot(v.x - (-220), v.z - 30) < 235).length;
const stuckTooLong = postAmbient.filter((v) => (v.aiControlWaitTimer || 0) > 15.5).length;
assert(
  movingRatio >= 0.48 && healthyFlowRatio >= 0.88 && nearDowntown >= 12 && stuckTooLong === 0,
  `Traffic check failed: movingRatio=${movingRatio.toFixed(3)}, healthyFlowRatio=${healthyFlowRatio.toFixed(3)}, nearDowntown=${nearDowntown}, stuckTooLong=${stuckTooLong}`
);
print(`CHECK 8 PASSED: Traffic smooth (${Math.round(movingRatio*100)}% moving, ${Math.round(healthyFlowRatio*100)}% healthy flow, ${controlStoppedCount} obeying signals/stops, ${nearDowntown} near Downtown, ${districtsWithTraffic.size} districts).`);

// --- CHECK 8B: South Side Expansion Invariants (Bounds, Highway Corridor, Drivable Runway, GPS Routing & Golf Drag) ---
assert(E.WORLD_BOUNDS.maxZ >= 1150, 'Expected expanded South Side WORLD_BOUNDS.maxZ >= 1150');
const hwy = E.HIGHWAY_CORRIDOR_BOUNDS;
for (const b of world.mapBuildings) {
  const bMinZ = b.z - b.d / 2;
  const bMaxZ = b.z + b.d / 2;
  assert(bMaxZ <= hwy.minZ || bMinZ >= hwy.maxZ, `Building '${b.label}' intrudes into Reserved Highway Corridor (${hwy.minZ}..${hwy.maxZ})`);
}
for (const c of world.colliders) {
  if (c.label.includes('Border')) continue;
  const overlapsRunway = (-345 < c.maxX && 345 > c.minX && 1126 < c.maxZ && 1154 > c.minZ);
  assert(!overlapsRunway, `Collider '${c.label}' obstructs ARB Runway 06/24!`);
}
assert(E.getOffroadSurfaceAt(-162, 472) === 'sand' && E.getOffroadSurfaceAt(-105, 495) === 'golf_turf', 'UM Golf Course off-road surface lookup mismatch');
for (const [destName, tx, tz] of [['Briarwood Mall', -150, 710], ['ARB Airport', -27, 1054], ['Costco Wholesale', 286, 1012], ['Burns Park', 180, 325], ['Baldwin & Granger', 365, 510], ['North Campus Quad / Beyster', 34, -538], ['Duderstadt & Pierpont', -24, -412], ['Bursley Hall', -158, -542], ['Ford Robotics', 292, -436]]) {
  const gps = E.computeGpsPath(10, 52, tx, tz);
  assert(gps.length >= 5, `Expected multi-node GPS route from Diag to ${destName}, got ${gps.length} pts`);
}
// Verify combined North Campus Quad / Gerstacker Grove has ZERO bisecting car roads and zero ambient peds inside colliders
for (const r of E.ROADS) {
  const na = E.NODES[r.a], nb = E.NODES[r.b];
  const rMinX = Math.min(na.x, nb.x), rMaxX = Math.max(na.x, nb.x);
  const rMinZ = Math.min(na.z, nb.z), rMaxZ = Math.max(na.z, nb.z);
  const bisectsQuad = (rMaxX > -95 && rMinX < 147 && rMaxZ > -569 && rMinZ < -396);
  assert(!bisectsQuad, `Road '${r.name}' (${r.a}->${r.b}) bisects the car-free North Campus Quad!`);
}
for (const p of pedMgr.peds) {
  for (const c of world.colliders) {
    assert(!(p.x > c.minX + 0.2 && p.x < c.maxX - 0.2 && p.z > c.minZ + 0.2 && p.z < c.maxZ - 0.2),
      `Ambient pedestrian at (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) spawned inside collider '${c.label}'`);
  }
}
print('CHECK 8B PASSED: South Side bounds, car-free North Campus Quad, clear I-94 corridor, obstacle-free 700m ARB Runway, Golf surfaces & GPS routing verified.');

// --- CHECK 8C: ARB Flyable Propeller Plane (Spawn Clearance, Takeoff, Campus Flight, Banking, Ceiling/Airspace, Landing & Exit) ---
const aircraftMgr = new E.AircraftManager(scene, world, vehicleMgr, audio, { onToast: showToast, onBanner: showBanner });
player.aircraftMgr = aircraftMgr;
const skyhawk = aircraftMgr.primaryPlane;
assert(skyhawk && !skyhawk.destroyed && !skyhawk.isAirborne, 'Expected parked Wolverine Skyhawk 172 at ARB');
assert(E.isOnArbAirfieldPavement(skyhawk.x, skyhawk.z) === 'runway', 'Expected Skyhawk spawned cleanly on ARB Runway 06 tarmac');
assert(!E.isInHuronRiver(skyhawk.x, skyhawk.z), 'Skyhawk must not spawn in river');
for (const c of world.colliders) {
  const hit = (skyhawk.x + 6.0 > c.minX && skyhawk.x - 6.0 < c.maxX && skyhawk.z + 4.5 > c.minZ && skyhawk.z - 4.5 < c.maxZ);
  assert(!hit, `Skyhawk spawn overlaps collider '${c.label}'`);
}

// Walk player up to plane and board via standard tryEnterOrExitVehicle() flow
player.x = skyhawk.x - 2.0;
player.z = skyhawk.z - 3.2;
player.y = E.getSurfaceElevation(player.x, player.z);
player.tryEnterOrExitVehicle(pedMgr, () => {});
assert(player.inAircraft === skyhawk && skyhawk.isPlayerControlled && !player.mesh.visible, 'Expected player to board Skyhawk seamlessly');

// Accelerate down Runway 06 with W, then pull back with S/Space above takeoff speed
const takeoffRollIn = { forward: true, backward: false, left: false, right: false, sprint: false, jump: false, keyW: true, keyS: false, arrowUp: false, arrowDown: false };
for (let step = 0; step < 85; step++) {
  aircraftMgr.update(0.04, takeoffRollIn, player, 0.85);
}
assert(!skyhawk.isAirborne && skyhawk.speed >= 33.0, 'Expected Skyhawk to reach takeoff speed on Runway 06, got ' + skyhawk.speed);

// Pull back to rotate and climb off Runway 06
const rotateIn = { forward: false, backward: true, left: false, right: false, sprint: false, jump: false, keyW: false, keyS: true, arrowUp: false, arrowDown: false };
for (let step = 0; step < 25; step++) {
  aircraftMgr.update(0.04, rotateIn, player, 0.85);
}
assert(skyhawk.isAirborne && skyhawk.y > 2.5, 'Expected smooth liftoff via S pull-back, y=' + skyhawk.y);

// Climb & bank left toward Central Campus & North Campus, then release turn to confirm auto-leveling!
const climbBankLeft = { forward: true, backward: false, left: true, right: false, sprint: false, jump: true, keyW: true, keyS: false, arrowUp: false, arrowDown: false };
const hBeforeBank = skyhawk.heading;
for (let step = 0; step < 50; step++) {
  aircraftMgr.update(0.04, climbBankLeft, player, 0.9);
}
assert(skyhawk.roll < -0.25 && skyhawk.heading > hBeforeBank + 0.35 && skyhawk.y > 28, 'Expected left bank + coordinated yaw climb');

// Release turn & pitch inputs -> verify automatic wing & pitch leveling over Central Campus / North Campus
skyhawk.x = 40; skyhawk.z = 55; skyhawk.y = 75; skyhawk.heading = Math.PI; // Flying north over The Diag toward Huron River & Lurie Tower
const handsOffCruise = { forward: false, backward: false, left: false, right: false, sprint: false, jump: false, keyW: false, keyS: false, arrowUp: false, arrowDown: false };
for (let step = 0; step < 160; step++) {
  aircraftMgr.update(0.05, handsOffCruise, player, 0.5);
}
assert(Math.abs(skyhawk.roll) < 0.04 && skyhawk.z < -360 && !skyhawk.destroyed, 'Expected auto-leveled cruise from Central Campus to North Campus');

// Verify police lose line of sight at high altitude (evade timer progresses when y > 40)
player.wantedLevel = 2;
const copTest = vehicleMgr.spawnVehicle('police', skyhawk.x + 12, skyhawk.z + 10, 0, { speed: 20 });
copTest.aiChase = true;
player.x = skyhawk.x; player.y = 72; player.z = skyhawk.z;
const polStatHigh = policeMgr.update(0.5, player, () => {});
assert(polStatHigh.flashingEvade === true, 'Expected ground AAPD to lose line of sight when flying high above city');
policeMgr.clearWanted(player, true);

// Verify soft altitude ceiling & airspace boundary turn-back warning
skyhawk.y = 166; skyhawk.x = E.WORLD_BOUNDS.maxX + 10; skyhawk.z = 50; skyhawk.heading = Math.PI / 2;
for (let step = 0; step < 30; step++) {
  aircraftMgr.update(0.04, climbBankLeft, player, 0.2);
}
assert(skyhawk.y <= 174.1 && skyhawk.boundaryWarning === true, 'Expected soft altitude ceiling & boundary warning');

// Line up on final approach to ARB Runway 06/24 and verify gentle touchdown returns cleanly to taxi mode
skyhawk.x = -120; skyhawk.z = 1140; skyhawk.y = 9.5; skyhawk.heading = Math.PI / 2;
skyhawk.roll = 0; skyhawk.pitch = -0.08; skyhawk.speed = 38; skyhawk.vy = -3.2; skyhawk.throttle = 0.28;
const approachIn = { forward: false, backward: true, left: false, right: false, sprint: false, jump: false, keyW: false, keyS: true, arrowUp: false, arrowDown: false };
for (let step = 0; step < 95 && skyhawk.isAirborne; step++) {
  aircraftMgr.update(0.04, approachIn, player, 0.2);
}
assert(!skyhawk.isAirborne && !skyhawk.destroyed && E.isOnArbAirfieldPavement(skyhawk.x, skyhawk.z) === 'runway', 'Expected smooth runway landing -> taxi transition');

// Brake to stop and exit aircraft back onto ARB tarmac
for (let step = 0; step < 45 && skyhawk.speed > 1.0; step++) {
  aircraftMgr.update(0.04, approachIn, player, 0.2);
}
player.tryEnterOrExitVehicle(pedMgr, () => {});
assert(player.inAircraft === null && !skyhawk.isPlayerControlled && player.mesh.visible, 'Expected clean exit from Skyhawk on runway');

// Verify mid-air parachute bailout & soft touchdown
aircraftMgr.boardAircraft(skyhawk, player);
skyhawk.isAirborne = true;
skyhawk.y = 45;
skyhawk.speed = 55;
player.tryEnterOrExitVehicle(pedMgr, () => {});
assert(player.inAircraft === null && player.isParachuting === true && player.parachuteMesh.visible, 'Expected steerable parachute deploy on mid-air exit');
for (let step = 0; step < 180 && player.isParachuting; step++) {
  player.update(0.05, handsOffCruise, 0, pedMgr, () => {});
}
assert(!player.isParachuting && player.health > 0 && player.y <= 0.5, 'Expected safe parachute landing with zero fall damage');

// Verify crash handling & automatic zero-soft-lock ARB Runway respawn
aircraftMgr.resetAircraftToAirport(skyhawk, true);
aircraftMgr.boardAircraft(skyhawk, player);
skyhawk.isAirborne = true;
skyhawk.x = 60; skyhawk.z = 708; skyhawk.y = 10; // Inside Kensington Hotel collider
aircraftMgr.update(0.04, takeoffRollIn, player, 0.2);
assert(skyhawk.destroyed === true && player.inAircraft === null && player.health === 0, 'Expected building crash to eject/waste without soft-lock');
for (let step = 0; step < 85; step++) {
  aircraftMgr.update(0.05, handsOffCruise, player, 0.2);
}
assert(!skyhawk.destroyed && E.isOnArbAirfieldPavement(skyhawk.x, skyhawk.z) === 'runway', 'Expected crashed Skyhawk to auto-respawn on ARB Runway 06');
player.health = 100;
print('CHECK 8C PASSED: ARB Prop Plane spawn, takeoff, banked flight over Central/North Campus, ceiling/airspace, landing, parachute & crash respawn verified.');

// CHECK 8D: Dynamic Time-of-Day Parking Lots (Clearance, Occupancy Scaling, Distance Culling & Interactive Promotion)
const parkingAvoid = [
  ...E.MISSION_DEFS.map((m) => ({ x: m.startX, z: m.startZ, r: 8.5 })),
  ...E.VENUES.map((v) => ({ x: v.x, z: v.z, r: 7.0 })),
  ...E.VENUES.filter((v) => v.garageSpot).map((v) => ({ x: v.garageSpot.x, z: v.garageSpot.z, r: 7.0 })),
  { x: -60, z: 668, r: 10 }, { x: -24, z: 710, r: 10 }, { x: -60, z: 752, r: 10 },
  { x: -240, z: 752, r: 10 }, { x: -276, z: 710, r: 10 }, { x: -240, z: 668, r: 10 },
  { x: 186, z: 998, r: 5.5 }, { x: 186, z: 1030, r: 5.5 }, { x: 212, z: 1014, r: 5.5 },
];
const testParking = new E.ParkingLotManager(scene, world, {
  initialDayPhase: 0.0, // Midday
  avoidPoints: parkingAvoid,
  existingVehicles: vehicleMgr.vehicles,
});
vehicleMgr.parkingLotMgr = testParking;
const middayStats = testParking.getStats();
assert(middayStats.totalLots >= 10 && middayStats.totalStalls >= 140, `Expected >=10 lots & >=140 stalls, got ${middayStats.totalLots} lots / ${middayStats.totalStalls} stalls`);
assert(middayStats.byLot.briarwood_mall.total >= 25, 'Expected >=25 stalls at Briarwood Mall');
assert(middayStats.byLot.costco_wholesale.total >= 20, 'Expected >=20 stalls at Costco Wholesale');
assert(middayStats.byLot.arb_airport.total >= 15, 'Expected >=15 stalls at ARB Airport');
assert(middayStats.byLot.revel_and_roll.total >= 10, 'Expected >=10 stalls at Revel & Roll');

// Verify ZERO parking stalls clip into any building collider, stunt ramp, light pole prop, or mission beacon
for (const s of testParking.allStalls) {
  for (const c of world.colliders) {
    assert(
      !(s.x + 1.0 > c.minX && s.x - 1.0 < c.maxX && s.z + 1.0 > c.minZ && s.z - 1.0 < c.maxZ),
      `Parked stall ${s.id} clips collider ${c.label}`
    );
  }
  for (const r of world.ramps) {
    assert(Math.hypot(s.x - r.x, s.z - r.z) >= 12.0, `Parked stall ${s.id} too close to stunt ramp ${r.id}`);
  }
  for (const p of world.props) {
    assert(Math.hypot(s.x - p.x, s.z - p.z) >= 2.5, `Parked stall ${s.id} clips prop at (${p.x},${p.z})`);
  }
  for (const m of E.MISSION_DEFS) {
    assert(Math.hypot(s.x - m.startX, s.z - m.startZ) >= 7.5, `Parked stall ${s.id} clips mission beacon ${m.id}`);
  }
}

// Verify time-of-day occupancy curves: Midday vs Evening vs Late Night
const occMidRetail = E.getLotOccupancy('retail', 0.0);
const occNightRetail = E.getLotOccupancy('retail', 0.68);
const occEveEnt = E.getLotOccupancy('entertainment', 0.36);
const occMidOffice = E.getLotOccupancy('office', 0.0);
const occEveOffice = E.getLotOccupancy('office', 0.36);
const occNightHotel = E.getLotOccupancy('hotel', 0.68);
const occNightAir = E.getLotOccupancy('airport', 0.68);
assert(occMidRetail >= 0.6 && occMidRetail <= 0.85, `Midday retail occupancy out of range: ${occMidRetail}`);
assert(occNightRetail >= 0.1 && occNightRetail <= 0.25, `Late-night retail occupancy out of range: ${occNightRetail}`);
assert(occEveEnt > 0.65 && occMidOffice > occEveOffice + 0.3, 'Expected evening entertainment surge and office taper');
assert(occNightHotel > 0.5 && occNightAir >= 0.25, 'Expected overnight hotel & ARB airport occupancy');

testParking.syncImmediate(0.68);
const nightStats = testParking.getStats();
assert(nightStats.byLot.briarwood_mall.occupied < middayStats.byLot.briarwood_mall.occupied, 'Briarwood should be sparser at late night than midday');
assert(nightStats.byLot.costco_wholesale.occupied < middayStats.byLot.costco_wholesale.occupied, 'Costco should be sparser at late night than midday');
testParking.syncImmediate(0.0);

// Verify O(1) distance culling: far from Briarwood -> culled; near Briarwood -> visible
testParking.update(0.1, 0, 0, 0.0, false, 1.0);
const briarLot = testParking.lots.find((l) => l.id === 'briarwood_mall');
assert(briarLot.group.visible === false, 'Expected Briarwood lot distance-culled when player is on Central Campus');
testParking.update(0.1, -150, 710, 0.0, false, 1.0);
assert(briarLot.group.visible === true, 'Expected Briarwood lot visible when player is at Briarwood Mall');

// Verify interactive promotion: [F] entry promotes a static Briarwood car into a real VehicleManager vehicle
const briarStall = briarLot.stalls.find((s) => s.occupied);
assert(briarStall, 'Expected an occupied stall at Briarwood Mall');
const hoverDesc = vehicleMgr.findNearestJackableVehicle(briarStall.x, briarStall.z, 6.5, { promote: false });
assert(hoverDesc && hoverDesc.isStaticParkingStall === true, 'Expected hover prompt descriptor without spawning');
const prevVehCount = vehicleMgr.vehicles.length;
const promotedCar = vehicleMgr.findNearestJackableVehicle(briarStall.x, briarStall.z, 6.5, { promote: true });
assert(promotedCar && !promotedCar.isStaticParkingStall && vehicleMgr.vehicles.length === prevVehCount + 1, 'Expected static stall to promote into real VehicleManager car');
assert(briarStall.occupied === false && briarStall.mesh.visible === false, 'Expected static stall mesh hidden after promotion');

// Verify bump promotion: driving into a static Costco car promotes it into a real physics vehicle
const costcoLot = testParking.lots.find((l) => l.id === 'costco_wholesale');
const costcoStall = costcoLot.stalls.find((s) => s.occupied);
assert(costcoStall, 'Expected an occupied stall at Costco');
promotedCar.x = costcoStall.x + 0.5;
promotedCar.z = costcoStall.z + 0.5;
promotedCar.speed = 15;
promotedCar.isPlayerControlled = true;
testParking.checkVehicleBumps(vehicleMgr.vehicles, vehicleMgr);
assert(costcoStall.occupied === false && testParking.promotedCount >= 2, 'Expected bumping a static Costco parked car to promote it');
promotedCar.isPlayerControlled = false;
vehicleMgr.parkingLotMgr = null;
print(`CHECK 8D PASSED: Dynamic Parking Lots verified (${middayStats.totalLots} lots, ${middayStats.totalStalls} stalls, ${middayStats.occupiedStalls} midday / ${nightStats.occupiedStalls} late-night, zero clipping, distance-culled & interactive).`);

// CHECK 8E: 2 Hidden Jetpacks (Clearance, Distance, Instant Equip, Flight, Ceiling/Bounds, Rooftops, Outfit Swap, Vehicle Detach & Drop)
assert(E.JETPACK_SPAWNS.length === 2, 'Expected exactly 2 hidden jetpacks, got ' + E.JETPACK_SPAWNS.length);
const jpDist = Math.hypot(
  E.JETPACK_SPAWNS[0].x - E.JETPACK_SPAWNS[1].x,
  E.JETPACK_SPAWNS[0].z - E.JETPACK_SPAWNS[1].z
);
assert(jpDist >= 1000, `Expected 2 hidden jetpacks far apart (>=1000m), got ${jpDist.toFixed(1)}m`);
const jetpackMgr = new E.JetpackManager(scene, world, audio, { onToast: showToast, onBanner: showBanner });
player.jetpackMgr = jetpackMgr;

function distPointToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

for (const sp of E.JETPACK_SPAWNS) {
  assert(
    sp.x > E.WORLD_BOUNDS.minX + 10 && sp.x < E.WORLD_BOUNDS.maxX - 10 &&
    sp.z > E.WORLD_BOUNDS.minZ + 10 && sp.z < E.WORLD_BOUNDS.maxZ - 10,
    `Jetpack spawn ${sp.id} outside WORLD_BOUNDS`
  );
  assert(!E.isInHuronRiver(sp.x, sp.z), `Jetpack spawn ${sp.id} in Huron River!`);
  for (const c of world.colliders) {
    assert(
      !(sp.x + 1.4 > c.minX && sp.x - 1.4 < c.maxX && sp.z + 1.4 > c.minZ && sp.z - 1.4 < c.maxZ),
      `Jetpack spawn ${sp.id} overlaps collider '${c.label}'`
    );
  }
  for (const r of E.ROADS) {
    const na = E.NODES[r.a], nb = E.NODES[r.b];
    const dRoad = distPointToSeg(sp.x, sp.z, na.x, na.z, nb.x, nb.z);
    assert(dRoad >= E.ROAD_WIDTH * 0.5 + E.SIDEWALK_WIDTH + 1.0, `Jetpack spawn ${sp.id} too close to road '${r.name}' (${dRoad.toFixed(1)}m)`);
  }
  for (const s of testParking.allStalls) {
    assert(Math.hypot(sp.x - s.x, sp.z - s.z) >= 4.0, `Jetpack spawn ${sp.id} overlaps parking stall ${s.id}`);
  }
  for (const p of pois) {
    assert(Math.hypot(sp.x - p.x, sp.z - p.z) >= p.rad + 2.5, `Jetpack spawn ${sp.id} overlaps POI ${p.kind}:${p.id}`);
  }
}

// Test instant equip on foot by walking into North Campus hidden jetpack
const jp0 = E.JETPACK_SPAWNS[0];
player.inVehicle = null;
player.inAircraft = null;
player.x = jp0.x + 0.6;
player.z = jp0.z + 0.4;
player.y = E.getSurfaceElevation(player.x, player.z);
player.vy = 0;
player.health = 100;
jetpackMgr.updateWorldPickups(0.05, player);
assert(player.hasJetpack === true && jetpackMgr.equipped === true && jetpackMgr.wornVisual.root.visible, 'Expected instant jetpack activation when running into pickup');

// Hold Space + Shift + W -> verify smooth climb, boost cruise, thruster flames & exhaust puffs
const jpThrustIn = { forward: true, backward: false, left: false, right: false, sprint: true, jump: true, attack: false };
const startZ = player.z;
for (let step = 0; step < 50; step++) {
  player.update(0.04, jpThrustIn, 0, pedMgr, () => {});
  jetpackMgr.updateWorldPickups(0.04, player);
}
assert(player.y > 18 && player.z > startZ + 25, `Expected jetpack climb & forward cruise, y=${player.y.toFixed(1)}, dz=${(player.z - startZ).toFixed(1)}`);
assert(jetpackMgr.wornVisual.flames.every((f) => f.pivot.visible), 'Expected thruster flames visible during thrust');
assert(jetpackMgr.puffPool.some((p) => p.active), 'Expected exhaust puffs spawning during thrust');

// Verify soft ceiling & world boundary clamp
player.y = 126;
player.x = E.WORLD_BOUNDS.maxX + 5;
for (let step = 0; step < 20; step++) {
  player.update(0.04, jpThrustIn, Math.PI / 2, pedMgr, () => {});
}
assert(player.y <= 128.01 && player.x <= E.WORLD_BOUNDS.maxX - 6.0, `Expected soft ceiling & world boundary clamp, y=${player.y}, x=${player.x}`);

// Verify gentle glide descent & zero fall damage on landing
player.x = 60; player.z = 58; player.y = 22; player.vy = 0;
const jpGlideIn = { forward: false, backward: false, left: false, right: false, sprint: false, jump: false, attack: false };
for (let step = 0; step < 120 && player.y > E.getSurfaceElevation(player.x, player.z) + 0.05; step++) {
  player.update(0.05, jpGlideIn, 0, pedMgr, () => {});
}
assert(player.y <= E.getSurfaceElevation(player.x, player.z) + 0.1 && player.health === 100, `Expected gentle zero-damage landing, y=${player.y}, hp=${player.health}`);

// Verify outfit swap preserves worn jetpack on new rig
player.applyOutfit('hoodie');
assert(jetpackMgr.wornVisual.root.parent === player.rig.spineGroup && player.rig.backpackGroup.visible === false, 'Expected jetpack to stay attached after outfit swap');

// Verify entering a vehicle cleanly detaches the jetpack
const nearCar = vehicleMgr.spawnVehicle('wolverine_gt', player.x + 2.5, player.z, 0, { isParked: true });
player.tryEnterOrExitVehicle(pedMgr, () => {});
assert(player.inVehicle === nearCar && player.hasJetpack === false && !jetpackMgr.equipped && jetpackMgr.droppedPickup, 'Expected vehicle entry to cleanly detach jetpack');
player.tryEnterOrExitVehicle(pedMgr, () => {});

// Verify walking into second hidden jetpack (ARB Airport Solo Hangar) & manual drop
const jp1 = E.JETPACK_SPAWNS[1];
player.x = jp1.x;
player.z = jp1.z;
player.y = E.getSurfaceElevation(player.x, player.z);
jetpackMgr.updateWorldPickups(0.05, player);
assert(player.hasJetpack === true, 'Expected second hidden jetpack at ARB Airport to equip immediately');
jetpackMgr.dropJetpack(player);
assert(player.hasJetpack === false && !jetpackMgr.equipped && jetpackMgr.droppedPickup, 'Expected manual drop to detach jetpack and leave pickup');
print(`CHECK 8E PASSED: 2 Hidden Jetpacks verified (${Math.round(jpDist)}m apart, clear of colliders/roads/river/POIs, instant equip, climb/cruise/glide, ceiling/bounds, outfit swap, vehicle detach & manual drop).`);

// --- CHECK 8F: 2-Tier Prop Collision System (Spatial-Grid Tree/Pole Colliders, Knockable Small Props & Safety Filter) ---
assert(Array.isArray(world.circleColliders) && world.circleColliders.length >= 250, `Expected >=250 solid circle colliders, got ${world.circleColliders?.length}`);
assert(world.gridCellSize === 20 && typeof world.forEachNearbyCircleCollider === 'function' && typeof world.forEachNearbyProp === 'function', 'Expected 20m spatial grid query helpers on world');

// Verify trunk-sized radii (never canopy width) and coverage across major parks/districts
const treeColliders = world.circleColliders.filter((c) => c.kind === 'tree');
assert(treeColliders.length >= 200, `Expected >=200 tree trunk colliders, got ${treeColliders.length}`);
for (const tc of treeColliders) {
  assert(tc.r >= 0.35 && tc.r <= 0.65, `Tree trunk collider radius out of bounds [0.35..0.65]: ${tc.r}`);
}
assert(treeColliders.some((c) => c.x > 130 && c.x < 230 && c.z > 250 && c.z < 400), 'Expected Burns Park tree colliders');
assert(treeColliders.some((c) => c.x > 250 && c.x < 430 && c.z > 625 && c.z < 795), 'Expected Buhr Park tree colliders');
assert(treeColliders.some((c) => c.x > 260 && c.x < 425 && c.z > -230 && c.z < 220), 'Expected Nichols Arboretum tree colliders');
assert(treeColliders.some((c) => c.x > -95 && c.x < 148 && c.z > -570 && c.z < -395), 'Expected North Campus Quad tree colliders');
assert(treeColliders.some((c) => c.x > -288 && c.x < -15 && c.z > 425 && c.z < 600), 'Expected UM Golf Course tree colliders');

// Verify Safety Filter rejects active road lanes and zero registered colliders block roads, ramps, parking bays, or beacons
assert(world.registerCircleCollider(0, 50, 0.5, 'Invalid Road Center Tree') === null, 'Safety filter must reject solid collider inside State St driving lane');
for (const c of world.circleColliders) {
  for (const r of E.ROADS) {
    const na = E.NODES[r.a], nb = E.NODES[r.b];
    const dRoad = distPointToSeg(c.x, c.z, na.x, na.z, nb.x, nb.z);
    assert(dRoad >= E.ROAD_WIDTH * 0.5 + c.r - 0.01, `Circle collider '${c.label}' at (${c.x.toFixed(1)},${c.z.toFixed(1)}) intrudes into road '${r.name}' (${dRoad.toFixed(2)}m)`);
  }
  for (const rmp of world.ramps) {
    assert(Math.hypot(c.x - rmp.x, c.z - rmp.z) >= 6.5, `Circle collider '${c.label}' blocks stunt ramp ${rmp.id}`);
  }
  for (const s of testParking.allStalls) {
    assert(Math.hypot(c.x - s.x, c.z - s.z) >= c.r + 1.5, `Circle collider '${c.label}' overlaps parking stall ${s.id}`);
  }
  for (const m of E.MISSION_DEFS) {
    assert(Math.hypot(c.x - m.startX, c.z - m.startZ) >= 4.0, `Circle collider '${c.label}' blocks mission beacon ${m.id}`);
  }
  for (const v of E.VENUES) {
    assert(Math.hypot(c.x - v.x, c.z - v.z) >= 3.5, `Circle collider '${c.label}' blocks venue ${v.id}`);
  }
}

// Verify all Tier-2 knockable prop categories exist (benches, trash cans, mailboxes, small fences, light posts, cones/barrels)
const propKinds = new Set(world.props.map((p) => p.kind));
for (const reqKind of ['bench', 'trashcan', 'mailbox', 'fence', 'lamp', 'cone', 'barrel']) {
  assert(propKinds.has(reqKind), `Expected knockable prop category '${reqKind}' in world.props`);
}

// Test Tier-1 on-foot collision: walking straight into a Diag tree trunk stops cleanly outside trunk radius
const testTree = treeColliders.find((c) => Math.hypot(c.x - 42, c.z - 22) < 2) || treeColliders[0];
player.inVehicle = null;
player.inAircraft = null;
player.hasJetpack = false;
player.x = testTree.x;
player.z = testTree.z - (testTree.r + 1.6);
player.y = E.getSurfaceElevation(player.x, player.z);
const walkIntoTreeIn = { forward: true, backward: false, left: false, right: false, sprint: false, jump: false, attack: false };
for (let step = 0; step < 30; step++) {
  player.update(0.04, walkIntoTreeIn, 0, pedMgr, () => {});
}
const distAfterWalk = Math.hypot(player.x - testTree.x, player.z - testTree.z);
assert(distAfterWalk >= testTree.r + 0.62, `Player passed through tree trunk! dist=${distAfterWalk.toFixed(2)}, min=${(testTree.r + 0.65).toFixed(2)}`);

// Test Tier-1 high-speed vehicle collision into tree trunk -> push-out, speed loss & camera shake
let trunkShakeCount = 0;
const treeTestCar = vehicleMgr.spawnVehicle('wolverine_gt', testTree.x, testTree.z - 5.2, 0, {});
treeTestCar.isPlayerControlled = true;
treeTestCar.speed = 36;
const trunkPState = {
  x: treeTestCar.x, z: treeTestCar.z, wantedLevel: 0, inVehicle: true, cash: 500,
  onCameraShake: () => { trunkShakeCount++; },
  onRiverSplash: () => {},
};
for (let step = 0; step < 12; step++) {
  trunkPState.x = treeTestCar.x; trunkPState.z = treeTestCar.z;
  vehicleMgr.update(0.03, walkIntoTreeIn, trunkPState, () => {});
}
const carTrunkDist = Math.hypot(treeTestCar.x - testTree.x, treeTestCar.z - testTree.z);
const carRad = Math.max(treeTestCar.spec.width, treeTestCar.spec.length * 0.72) * 0.5;
assert(carTrunkDist >= carRad + testTree.r - 0.05, `Vehicle clipped inside tree trunk! dist=${carTrunkDist.toFixed(2)}`);
assert(treeTestCar.speed < 25 && trunkShakeCount >= 1, `Expected speed loss & camera shake on tree impact, spd=${treeTestCar.speed.toFixed(1)}, shakes=${trunkShakeCount}`);
treeTestCar.isPlayerControlled = false;
vehicleMgr.removeVehicle(treeTestCar);

// Test Tier-2 knockable small prop: driving into a bench sends it tumbling with minor drag (no brick-wall)
const testBench = world.props.find((p) => p.kind === 'bench' && !p.knocked);
assert(testBench, 'Expected an unknocked bench prop');
const benchTestCar = vehicleMgr.spawnVehicle('wolverine_gt', testBench.x, testBench.z - 4.0, 0, {});
benchTestCar.isPlayerControlled = true;
benchTestCar.speed = 22;
const benchPState = { x: benchTestCar.x, z: benchTestCar.z, wantedLevel: 0, inVehicle: true, cash: 500, onCameraShake: () => {}, onRiverSplash: () => {} };
for (let step = 0; step < 12 && !testBench.knocked; step++) {
  vehicleMgr.update(0.03, walkIntoTreeIn, benchPState, () => {});
}
assert(testBench.knocked === true && Math.hypot(testBench.vx, testBench.vz) > 8 && testBench.vy > 4, 'Expected bench to knock loose with tumble velocity');
assert(benchTestCar.speed > 14, `Expected minor speed drag (no brick-wall) on bench knock, got speed=${benchTestCar.speed.toFixed(1)}`);
world.update(1.0, 0.1, 0.25, benchTestCar.x, benchTestCar.z, 'medium');
assert(Math.hypot(testBench.mesh.position.x - testBench.origX, testBench.mesh.position.z - testBench.origZ) > 0.5, 'Expected knocked bench mesh to move during world.update()');
benchTestCar.isPlayerControlled = false;
vehicleMgr.removeVehicle(benchTestCar);

// Verify zero ambient pedestrians overlap solid tree/pole colliders
for (const ped of pedMgr.peds) {
  world.forEachNearbyCircleCollider(ped.x, ped.z, 1.4, (c) => {
    const d = Math.hypot(ped.x - c.x, ped.z - c.z);
    assert(d >= c.r + 0.45, `Ambient ped at (${ped.x.toFixed(1)},${ped.z.toFixed(1)}) inside '${c.label}' (d=${d.toFixed(2)})`);
  });
}
print(`CHECK 8F PASSED: 2-Tier Prop Collisions verified (${world.circleColliders.length} solid circle colliders [${treeColliders.length} trees], ${world.props.length} knockable props across ${propKinds.size} categories, 20m spatial grid, zero road/ramp/bay/beacon overlap).`);

// --- CHECK 8G: North Campus & Plymouth Rd Expansion (Real-World Block Alignment, Mcity Drivability, NCRC+UMTRI, FXB+Robotics, Northwood I-V & Plymouth Strip) ---
assert(E.WORLD_BOUNDS.minZ <= -880 && E.WORLD_BOUNDS.maxX >= 720, `Expected expanded North WORLD_BOUNDS, got minZ=${E.WORLD_BOUNDS.minZ}, maxX=${E.WORLD_BOUNDS.maxX}`);
const expectedNorthLandmarks = [
  'Mcity Test Facility',
  'UMTRI',
  'Northwood I',
  'Northwood II',
  'Northwood III',
  'Northwood IV',
  'Northwood V',
  'Kroger',
  'Plymouth Green Crossings',
  'Plum Market',
  'CVS Pharmacy',
  'Lucky Kitchen & No Thai! Plaza',
  "Carson's American Bistro",
  'Rappourt',
  'Evergreen Restaurant',
  'Panera Bread',
  'DoubleTree by Hilton Ann Arbor North',
  'Red Roof Inn PLUS+',
  'Residence Inn Ann Arbor North',
  'Kellogg Eye Center',
  'Kellogg Eye Parking Deck',
  'Beekman on Broadway',
  'Beekman South Tower',
  'Information Entropy',
  'NCRB Recreation Bldg',
];
const mapLabels = new Set(world.mapBuildings.map((b) => b.label).filter(Boolean));
for (const reqLabel of expectedNorthLandmarks) {
  assert(mapLabels.has(reqLabel), `Missing North Campus expansion landmark in mapBuildings: '${reqLabel}'`);
}

// Verify West-of-Broadway (Kellogg Eye, Beekman Towers, Information Entropy) & NCRB (north of Bursley) real-world block alignment
const kelloggBldg = world.mapBuildings.find((b) => b.label === 'Kellogg Eye Center');
const beekmanNorth = world.mapBuildings.find((b) => b.label === 'Beekman on Broadway');
const beekmanSouth = world.mapBuildings.find((b) => b.label === 'Beekman South Tower');
const infoEntropy = world.mapBuildings.find((b) => b.label === 'Information Entropy');
const ncrbBldg = world.mapBuildings.find((b) => b.label === 'NCRB Recreation Bldg');
const bursleyBldg = world.mapBuildings.find((b) => b.label === 'Bursley Hall');
for (const wb of [kelloggBldg, beekmanNorth, beekmanSouth, infoEntropy]) {
  assert(wb && wb.x > -335 && wb.x < -205 && wb.z > -715 && wb.z < -380,
    `Expected ${wb?.label} on the block west of Broadway (-335..-205, -715..-380), got (${wb?.x}, ${wb?.z})`);
}
assert(ncrbBldg && bursleyBldg && ncrbBldg.x > -205 && ncrbBldg.x < -110 && ncrbBldg.z > -715 && ncrbBldg.z < -585 && ncrbBldg.z < bursleyBldg.z,
  `Expected NCRB directly north of Bursley Hall in (-205..-110, -715..-585), got (${ncrbBldg?.x}, ${ncrbBldg?.z})`);

// Verify new West-of-Broadway & NCRB colliders do not overlap ROADS/sidewalks, hidden packages, stunt ramps, Bursley, or School of Music
const newWestAndNcrbColliders = world.colliders.filter((c) =>
  c.label && (
    c.label === 'Information Entropy' ||
    c.label === 'Beekman on Broadway' ||
    c.label === 'Beekman South Tower' ||
    c.label === 'Kellogg Eye Center' ||
    c.label === 'Kellogg Eye Parking Deck' ||
    c.label.startsWith('NCRB ')
  )
);
assert(newWestAndNcrbColliders.length === 8, `Expected 8 solid West-of-Broadway & NCRB colliders, got ${newWestAndNcrbColliders.length}`);
const protectedExisting = world.colliders.filter((c) => c.label === 'Bursley Hall' || c.label === 'Moore School of Music');
assert(protectedExisting.length === 2, 'Expected Bursley Hall & Moore School of Music colliders preserved');
for (const nc of newWestAndNcrbColliders) {
  for (const ec of protectedExisting) {
    assert(nc.maxX <= ec.minX || nc.minX >= ec.maxX || nc.maxZ <= ec.minZ || nc.minZ >= ec.maxZ,
      `New collider '${nc.label}' overlaps existing '${ec.label}'`);
  }
  for (const r of E.ROADS) {
    const na = E.NODES[r.a], nb = E.NODES[r.b];
    const rMinX = Math.min(na.x, nb.x) - (E.ROAD_WIDTH * 0.5 + E.SIDEWALK_WIDTH);
    const rMaxX = Math.max(na.x, nb.x) + (E.ROAD_WIDTH * 0.5 + E.SIDEWALK_WIDTH);
    const rMinZ = Math.min(na.z, nb.z) - (E.ROAD_WIDTH * 0.5 + E.SIDEWALK_WIDTH);
    const rMaxZ = Math.max(na.z, nb.z) + (E.ROAD_WIDTH * 0.5 + E.SIDEWALK_WIDTH);
    if (Math.abs(na.x - nb.x) < 1) {
      assert(nc.maxX <= na.x - 13.4 || nc.minX >= na.x + 13.4 || nc.maxZ <= rMinZ || nc.minZ >= rMaxZ,
        `Collider '${nc.label}' intrudes into N-S road/sidewalk '${r.name}'`);
    } else {
      assert(nc.maxZ <= na.z - 13.4 || nc.minZ >= na.z + 13.4 || nc.maxX <= rMinX || nc.minX >= rMaxX,
        `Collider '${nc.label}' intrudes into E-W road/sidewalk '${r.name}'`);
    }
  }
  for (const pk of E.HIDDEN_PACKAGE_SPOTS) {
    assert(!(pk.x + 1.5 > nc.minX && pk.x - 1.5 < nc.maxX && pk.z + 1.5 > nc.minZ && pk.z - 1.5 < nc.maxZ),
      `Collider '${nc.label}' overlaps Hidden Package #${pk.id}`);
  }
}

// Verify real-world Ann Arbor block pairings & Northwood consolidation
const findMapBldg = (substr) => world.mapBuildings.find((b) => b.label && b.label.includes(substr));
const fxbBldg = findMapBldg('FXB Aerospace');
const robBldg = findMapBldg('Ford Robotics');
const ncrcBldg = findMapBldg('NCRC');
const umtriBldg = findMapBldg('UMTRI');
const mcityBldg = findMapBldg('Mcity Test Facility');
assert(fxbBldg && robBldg && fxbBldg.x > 162 && fxbBldg.x < 415 && robBldg.x > 162 && robBldg.x < 415 && fxbBldg.z > -585 && fxbBldg.z < -485 && robBldg.z > -585 && robBldg.z < -485,
  'Expected FXB and Ford Robotics in the same Hayward-Hubbard block west of Huron Pkwy');
assert(ncrcBldg && umtriBldg && ncrcBldg.x > 258 && ncrcBldg.x < 415 && umtriBldg.x > 258 && umtriBldg.x < 415 && ncrcBldg.z > -715 && ncrcBldg.z < -585 && umtriBldg.z > -715 && umtriBldg.z < -585,
  'Expected NCRC and UMTRI together in the shared Plymouth-Baxter-Huron Pkwy block');
assert(mcityBldg && mcityBldg.x > 415 && mcityBldg.z > -715 && mcityBldg.z < -585,
  'Expected Mcity east of Huron Pkwy between Plymouth Rd and Baxter Rd');
const northwoodBldgs = world.mapBuildings.filter((b) => b.label && b.label.startsWith('Northwood '));
assert(northwoodBldgs.length >= 5, `Expected Northwood I-V mapBuildings, got ${northwoodBldgs.length}`);
for (const nw of northwoodBldgs) {
  assert(nw.z > -715 && nw.x > -110 && nw.x < 415,
    `Expected ${nw.label} consolidated south of Plymouth Rd (-715), east of Murfin (-110), and west of Huron Pkwy (415), got (${nw.x}, ${nw.z})`);
}

// Verify multi-node GPS routing from The Diag to new North Campus & Plymouth Rd destinations
for (const [destName, tx, tz] of [
  ['Mcity Test Facility', 491, -649.5],
  ['UMTRI & NCRC', 356, -616],
  ['Kroger Plymouth Rd', 186, -804],
  ['DoubleTree Ann Arbor North', 630, -636],
  ['Northwood V Stone Rd', 354, -535],
  ['Kellogg Eye Center', -248, -454],
  ['Information Entropy (1115 Broadway)', -252, -666],
  ['NCRB Recreation Bldg', -157.5, -674],
]) {
  const gps = E.computeGpsPath(10, 52, tx, tz);
  assert(gps.length >= 5, `Expected multi-node GPS route to ${destName}, got ${gps.length}`);
}

// Verify drivable waypoints inside Mcity (gates, 4-lane highway loop, roundabout ring, mock RR crossing), DoubleTree portico & Northwood drives are 100% clear of blocking colliders
const drivableProbePoints = [
  ['Mcity West Gate', 431, -649.5],
  ['Mcity South Gate', 491, -599],
  ['Mcity East Gate', 551, -649.5],
  ['Mcity North Highway Straight', 491, -692.5],
  ['Mcity South Highway Straight', 491, -606.5],
  ['Mcity East Highway Straight', 543.5, -649.5],
  ['Mcity Roundabout Driving Ring', 491, -639.5],
  ['Mcity Mock Railroad Crossing', 521, -649.5],
  ['DoubleTree Porte-Cochere Drive-Under', 630, -651],
  ['Northwood IV Access Drive', 210, -668],
  ['Northwood V Stone Rd Loop', 354, -535],
  ['Kellogg Eye Canopy Patient Drop-Off', -243.5, -437.0],
  ['Beekman on Broadway Motor Court', -235.0, -568.0],
  ['Information Entropy Broadway Driveway', -223.5, -643.0],
  ['NCRB Outdoor Courts & Student Lot', -157.5, -615.0],
];
for (const [pName, px, pz] of drivableProbePoints) {
  for (const c of world.colliders) {
    assert(
      !(px + 1.2 > c.minX && px - 1.2 < c.maxX && pz + 1.2 > c.minZ && pz - 1.2 < c.maxZ),
      `Drivable probe '${pName}' (${px},${pz}) blocked by collider '${c.label}'`
    );
  }
}
print(`CHECK 8G PASSED: North Campus & Plymouth Rd Expansion verified (${expectedNorthLandmarks.length} landmarks incl. West-of-Broadway & NCRB, real-world block pairings, Mcity gates/loop/roundabout/RR crossing drivable, GPS routing active).`);

// --- CHECK 8H: Ann Arbor Potholes (Real-World Corridor Distribution, Rain Puddles, Suspension Physics & Audio) ---
assert(Array.isArray(world.potholes) && world.potholes.length >= 60, `Expected >=60 potholes across Ann Arbor, got ${world.potholes?.length}`);
assert(typeof world.forEachNearbyPothole === 'function', 'world.forEachNearbyPothole missing');
assert(typeof world.setPotholeRainMode === 'function', 'world.setPotholeRainMode missing');

const potholeByRoad = {};
for (const p of world.potholes) {
  potholeByRoad[p.roadName] = (potholeByRoad[p.roadName] || 0) + 1;
}
assert(potholeByRoad['Plymouth Rd'] >= 6, `Expected Plymouth Rd potholes, got ${potholeByRoad['Plymouth Rd'] || 0}`);
assert(potholeByRoad['S State St'] >= 6, `Expected S State St potholes, got ${potholeByRoad['S State St'] || 0}`);
assert((potholeByRoad['W Ellsworth Rd'] || 0) + (potholeByRoad['E Ellsworth Rd'] || 0) >= 6, 'Expected Ellsworth Rd potholes');
assert((potholeByRoad['E Stadium Blvd'] || 0) + (potholeByRoad['Packard St'] || 0) + (potholeByRoad['Hill St'] || 0) >= 6, 'Expected Washtenaw/Packard/Stadium corridor potholes');

// Verify rain mode toggle does not throw
world.setPotholeRainMode(true);
world.setPotholeRainMode(false);

// Verify vehicle physics: two-wheeler jolts harder than heavy bus, steering tug, camera shake, damage & toast cooldown
const deepHole = world.potholes.find((p) => p.depth >= 0.72);
assert(Boolean(deepHole), 'Expected at least one deep pothole (depth >= 0.72)');
const origPotholeToast = vehicleMgr.onToast;
const origPotholeThud = audio.playPotholeThud;
const potholeToasts = [];
let potholeThuds = 0;
vehicleMgr.onToast = (msg) => potholeToasts.push(msg);
audio.playPotholeThud = () => { potholeThuds++; };
vehicleMgr._lastPotholeToastAt = -99;

function probePotholeHit(typeId) {
  const v = vehicleMgr.spawnVehicle(typeId, deepHole.x - 0.35, deepHole.z - 0.4, 0);
  v.isPlayerControlled = true;
  v.speed = 46;
  const startHp = v.hp;
  const startHeading = v.heading;
  let shakes = 0;
  vehicleMgr.updatePlayerVehicle(v, 0.016, { forward: true }, { onCameraShake: () => { shakes++; } });
  const res = {
    dipVel: v.potholeDipVel,
    roll: Math.abs(v.bodyRoll),
    pitch: Math.abs(v.bodyPitch),
    headingDelta: Math.abs(v.heading - startHeading),
    dmg: startHp - v.hp,
    shakes,
  };
  vehicleMgr.removeVehicle(v);
  return res;
}

const scooterHit = probePotholeHit('scooter');
const busHit = probePotholeHit('blue_bus');
vehicleMgr.onToast = origPotholeToast;
audio.playPotholeThud = origPotholeThud;

assert(scooterHit.dipVel < busHit.dipVel, `Expected scooter dipVel (${scooterHit.dipVel}) sharper than bus (${busHit.dipVel})`);
assert(scooterHit.shakes >= 1 && scooterHit.headingDelta > 0 && scooterHit.dmg > 0, 'Expected shake, steering tug & heavy-hit wear on scooter');
assert(potholeThuds >= 2, `Expected pothole thud SFX calls, got ${potholeThuds}`);
assert(potholeToasts.length === 1 && potholeToasts[0].includes('POTHOLE'), `Expected 1 throttled pothole toast, got ${JSON.stringify(potholeToasts)}`);
print(`CHECK 8H PASSED: Ann Arbor Potholes verified (${world.potholes.length} potholes, ${world.potholePatches.length} cold-patches, Plymouth=${potholeByRoad['Plymouth Rd']}, S State=${potholeByRoad['S State St']}, Ellsworth=${(potholeByRoad['W Ellsworth Rd']||0)+(potholeByRoad['E Ellsworth Rd']||0)}, scooter jolt ${scooterHit.dipVel.toFixed(2)} vs bus ${busHit.dipVel.toFixed(2)}).`);

// --- CHECK 8I: Realistic NPC Pedestrians (Sidewalks + Crosswalks + Rare Jaywalker) & Traffic Law Compliance (Signals + STOP Signs + Crosswalk Yield + Cop Exemption) ---
assert(E.SIGNALIZED_NODES.size >= 30 && E.STOP_SIGN_NODES.size >= 35, `Expected signalized & STOP sign sets, got sig=${E.SIGNALIZED_NODES.size}, stop=${E.STOP_SIGN_NODES.size}`);
for (const nid of E.STOP_SIGN_NODES) {
  assert(!E.SIGNALIZED_NODES.has(nid), `Node ${nid} cannot be both signalized and STOP sign`);
}

// 1. Verify ZERO ambient civilians spawn inside active ROADS asphalt
const pedScene = new THREE.Scene();
const testPedMgr = new E.PedestrianManager(pedScene, world, audio, showToast);
testPedMgr.spawnAmbientCrowd();
for (const p of testPedMgr.peds) {
  if (p.role === 'civilian') {
    assert(!E.isPointOnRoadAsphalt(p.x, p.z, 0.0), `Civilian spawned on road asphalt at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
  }
}

// 2. Simulate pedestrian sidewalk & crosswalk walking (verify non-crossing civilians stay strictly off road asphalt, and crosswalk waiting obeys red lights!)
E.setTrafficSignalTime(0);
const testVehMgr = new E.VehicleManager(pedScene, world, audio, showToast);
testVehMgr.pedMgr = testPedMgr;
const pedSimPlayer = { x: 0, z: 20, y: 0, wantedLevel: 0, inVehicle: false, cash: 500 };

// Force a sidewalk pedestrian to approach lib_state (signalized) when NS is RED (so walkAxis 'ns' must wait at curb!)
const libStateNode = E.NODES.lib_state;
// Find a signal time where lib_state NS is RED
let redTimeNs = 0;
for (let t = 0; t < E.TRAFFIC_SIGNAL_TIMING.fullCycle; t += 0.5) {
  if (E.getTrafficSignalState('lib_state', 'ns', t).phase === 'red') {
    redTimeNs = t + 1.0;
    break;
  }
}
let greenTimeNs = 0;
for (let t = 0; t < E.TRAFFIC_SIGNAL_TIMING.fullCycle; t += 0.5) {
  const st = E.getTrafficSignalState('lib_state', 'ns', t);
  if (st.phase === 'green' && st.timeRemaining > 4.0) {
    greenTimeNs = t;
    break;
  }
}
E.setTrafficSignalTime(redTimeNs);

const cwPed = testPedMgr.spawnPed(libStateNode.x + 10.6, libStateNode.z + 12.2, { role: 'civilian', archetypeKind: 'um_student' });
cwPed.swFrom = 'wil_state';
cwPed.swTo = 'lib_state';
cwPed.swSide = 1; // East sidewalk walking North
testPedMgr.planIntersectionTransition(cwPed, 'wil_state', 'lib_state', 'hur_state');
assert(cwPed.crossing && cwPed.crossing.walkAxis === 'ns' && !cwPed.crossing.isJaywalk, 'Expected orthogonal NS crosswalk transition at lib_state');
// Step pedestrian to curb while signal is RED -> must wait at curb off asphalt!
for (let s = 0; s < 50; s++) {
  testPedMgr.update(0.05, pedSimPlayer, [], () => {});
}
assert(cwPed.crossing && cwPed.crossing.phase === 'wait', `Expected pedestrian to wait at RED crosswalk, got phase=${cwPed.crossing?.phase}`);
assert(!E.isPointOnRoadAsphalt(cwPed.x, cwPed.z, 0.0), `Waiting pedestrian stepped into road asphalt at (${cwPed.x.toFixed(1)}, ${cwPed.z.toFixed(1)})`);

// Flip signal to NS GREEN -> pedestrian steps into crosswalk and crosses straight across!
E.setTrafficSignalTime(greenTimeNs);
let sawCrossingInCrosswalk = false;
for (let s = 0; s < 140; s++) {
  testPedMgr.update(0.05, pedSimPlayer, [], () => {});
  if (cwPed.isCrossingStreet) {
    assert(E.isPointInCrosswalk(cwPed.x, cwPed.z, 1.0), `Crosswalk ped drifted outside crosswalk at (${cwPed.x.toFixed(1)}, ${cwPed.z.toFixed(1)})`);
    sawCrossingInCrosswalk = true;
  }
}
assert(sawCrossingInCrosswalk && !cwPed.crossing && !E.isPointOnRoadAsphalt(cwPed.x, cwPed.z, 0.0), 'Expected pedestrian to cross in crosswalk on GREEN and reach opposite sidewalk cleanly');

// Verify all non-fleeing, non-crossing ambient civilians stayed strictly off road asphalt during simulation
for (const p of testPedMgr.peds) {
  if (p.role === 'civilian' && p.fleeTimer <= 0 && !p.isCrossingStreet && !p.crossing) {
    assert(!E.isPointOnRoadAsphalt(p.x, p.z, 0.0), `Non-crossing civilian wandered onto road asphalt at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`);
  }
}

// Verify fleeing behavior still works cleanly when alerted
const fleePed = testPedMgr.peds.find((p) => p.role === 'civilian' && !p.dead);
const fleeStartX = fleePed.x, fleeStartZ = fleePed.z;
testPedMgr.alertNearbyPeds(fleePed.x + 1, fleePed.z + 1, 20);
assert(fleePed.fleeTimer > 5, 'Expected alertNearbyPeds to trigger fleeing');
for (let s = 0; s < 20; s++) testPedMgr.update(0.05, pedSimPlayer, [], () => {});
assert(Math.hypot(fleePed.x - fleeStartX, fleePed.z - fleeStartZ) > 5.0, 'Expected fleeing pedestrian to sprint away');

// 3. Vehicle Red Light Stop, Green Acceleration & Past-Stop-Line Clear
E.setTrafficSignalTime(redTimeNs);
const redCar = testVehMgr.spawnVehicle('student_car', libStateNode.x + 3.4, libStateNode.z + 36, Math.PI, { speed: 16 });
redCar.aiFromNode = 'wil_state';
redCar.aiToNode = 'lib_state';
redCar.laneChoice = 0;
redCar.hasDriver = true;
const farPlayer = { x: 400, z: 400, wantedLevel: 0, inVehicle: false, cash: 500 };
for (let s = 0; s < 80; s++) {
  testVehMgr.updateTrafficAi(redCar, 0.05, farPlayer);
}
const distRedNode = redCar.z - libStateNode.z;
assert(redCar.speed < 0.4 && distRedNode >= 11.2 && distRedNode <= 16.5 && redCar.aiWaitReason === 'signal',
  `Expected car to stop cleanly at RED stop line (speed=${redCar.speed.toFixed(2)}, dist=${distRedNode.toFixed(2)}, reason=${redCar.aiWaitReason})`);

// Turn light GREEN -> car accelerates cleanly through intersection
E.setTrafficSignalTime(greenTimeNs);
for (let s = 0; s < 65; s++) {
  testVehMgr.updateTrafficAi(redCar, 0.05, farPlayer);
}
assert(redCar.speed > 8.0 && redCar.z < libStateNode.z + 4.0,
  `Expected car to accelerate through GREEN light (speed=${redCar.speed.toFixed(2)}, z=${redCar.z.toFixed(1)})`);
testVehMgr.removeVehicle(redCar);

// Car already past stop line when light turns RED must finish clearing intersection!
E.setTrafficSignalTime(redTimeNs);
const clearCar = testVehMgr.spawnVehicle('student_car', libStateNode.x + 3.4, libStateNode.z + 9.0, Math.PI, { speed: 12 });
clearCar.aiFromNode = 'wil_state';
clearCar.aiToNode = 'lib_state';
clearCar.laneChoice = 0;
clearCar.hasDriver = true;
for (let s = 0; s < 35; s++) {
  testVehMgr.updateTrafficAi(clearCar, 0.05, farPlayer);
}
assert((clearCar.z < libStateNode.z - 2.0 || Math.abs(clearCar.x - libStateNode.x) > 8.0 || clearCar.aiFromNode === 'lib_state') && clearCar.speed > 6.0,
  `Expected car past stop line to finish clearing intersection (x=${clearCar.x.toFixed(1)}, z=${clearCar.z.toFixed(1)}, speed=${clearCar.speed.toFixed(2)})`);
testVehMgr.removeVehicle(clearCar);

// 4. Vehicle STOP Sign Complete Stop (0.8–1.4s) + Yield to Cross Traffic + Proceed
const stopNodeId = 'wil_div';
assert(E.isStopSignNode(stopNodeId), `Expected ${stopNodeId} to be a STOP sign node`);
const stopNode = E.NODES[stopNodeId];
const stopCar = testVehMgr.spawnVehicle('student_car', stopNode.x + 3.4, stopNode.z + 32, Math.PI, { speed: 15 });
stopCar.aiFromNode = 'sou_div';
stopCar.aiToNode = stopNodeId;
stopCar.laneChoice = 0;
stopCar.hasDriver = true;
let reachedFullStop = false;
let stoppedDurationObserved = 0;
for (let s = 0; s < 130; s++) {
  testVehMgr.updateTrafficAi(stopCar, 0.05, farPlayer);
  if (stopCar.aiStopState === 'stopped' && stopCar.speed < 0.5) {
    reachedFullStop = true;
    stoppedDurationObserved += 0.05;
  }
}
assert(reachedFullStop && stoppedDurationObserved >= 0.75,
  `Expected visible complete stop (~0.8-1.4s) at STOP sign (stopped=${reachedFullStop}, dur=${stoppedDurationObserved.toFixed(2)}s)`);
assert(stopCar.aiStopState === 'cleared' || stopCar.aiFromNode === stopNodeId,
  `Expected car to proceed after STOP sign pause (state=${stopCar.aiStopState}, from=${stopCar.aiFromNode})`);
testVehMgr.removeVehicle(stopCar);

// 5. Yield to Crosswalk Pedestrian on GREEN light
E.setTrafficSignalTime(greenTimeNs);
const yieldCar = testVehMgr.spawnVehicle('student_car', libStateNode.x + 3.4, libStateNode.z + 25, Math.PI, { speed: 13 });
yieldCar.aiFromNode = 'wil_state';
yieldCar.aiToNode = 'lib_state';
yieldCar.laneChoice = 0;
yieldCar.hasDriver = true;
const activeCwPed = { x: libStateNode.x + 3.4, z: libStateNode.z + 9.35, dead: false, isCrossingStreet: true };
testPedMgr.crossingPeds = [activeCwPed];
for (let s = 0; s < 65; s++) {
  testVehMgr.updateTrafficAi(yieldCar, 0.05, farPlayer);
}
assert(yieldCar.speed < 1.5 && yieldCar.aiWaitReason === 'crosswalk_ped',
  `Expected car to yield to crossing pedestrian (speed=${yieldCar.speed.toFixed(2)}, reason=${yieldCar.aiWaitReason})`);
testPedMgr.crossingPeds = [];
testVehMgr.removeVehicle(yieldCar);

// 6. Pursuing Police Cruiser ignores RED light
E.setTrafficSignalTime(redTimeNs);
const chaseCop = testVehMgr.spawnVehicle('police', libStateNode.x + 3.4, libStateNode.z + 32, Math.PI, { speed: 18 });
chaseCop.aiFromNode = 'wil_state';
chaseCop.aiToNode = 'lib_state';
chaseCop.laneChoice = 0;
chaseCop.hasDriver = true;
chaseCop.isPursuing = true;
for (let s = 0; s < 45; s++) {
  testVehMgr.updateTrafficAi(chaseCop, 0.05, farPlayer);
}
assert(chaseCop.speed > 10.0 && chaseCop.z < libStateNode.z + 8.0,
  `Expected pursuing police cruiser to ignore RED light (speed=${chaseCop.speed.toFixed(2)}, z=${chaseCop.z.toFixed(1)})`);
testVehMgr.removeVehicle(chaseCop);

print(`CHECK 8I PASSED: NPC Pedestrians (sidewalks, crosswalk waits, fleeing) & Traffic Law Compliance (RED stop/GREEN go, box clearing, STOP sign pause, crosswalk ped yield & police exemption) verified.`);

// --- CHECK 8J: Huron River Flowing Water, Natural Open Banks, Argo Canoe Livery, Swimming & Tubing ---
const argoMatches = world.mapBuildings.filter((b) => b.label === 'Argo Canoe Livery');
assert(argoMatches.length === 1, `Expected exactly 1 Argo Canoe Livery in mapBuildings, got ${argoMatches.length}`);
const argoBldg = argoMatches[0];
assert(
  argoBldg.x < -205 && argoBldg.z < -334 && argoBldg.z > -380,
  `Expected Argo Canoe Livery south of Wall/Bonisteel (-380) and west of Broadway (-205), got (${argoBldg.x}, ${argoBldg.z})`
);

// Verify Huron River Stunt Jump (stunt_5 at X=18, Z=-256 -> North Campus) corridor is 100% unobstructed across both banks & river
const stunt5 = world.ramps.find((r) => r.id === 'stunt_5');
assert(stunt5 && Math.abs(stunt5.x - 18) < 1 && stunt5.dirZ === -1, 'Expected stunt_5 Huron River Jump to North Campus at X=18');
for (let probeZ = -345; probeZ <= -248; probeZ += 3) {
  for (const c of world.colliders) {
    assert(
      !(18 + 3.5 > c.minX && 18 - 3.5 < c.maxX && probeZ + 1.0 > c.minZ && probeZ - 1.0 < c.maxZ),
      `Huron River Stunt Jump corridor blocked at (18, ${probeZ}) by collider '${c.label}'`
    );
  }
  for (const rb of E.HURON_RIVER_BOULDERS) {
    assert(Math.hypot(rb.x - 18, rb.z - probeZ) > 6.0, `River boulder obstructs stunt_5 corridor at (${rb.x}, ${rb.z})`);
  }
}

// Verify open walk-in riverbank access points have zero blocking barrier colliders
const openAccessCorridors = [
  ['Argo Launch Ramp', E.ARGO_LIVERY_POS.launchPadX, -338, -324],
  ['Broadway / Kellogg Landing', -184.0, -338, -324],
  ['Huron Towers North Bank Pull-Off', 96.0, -338, -324],
  ['Gallup Park Canoe Dock', 176.0, -338, -324],
  ['Hospital East Riverbank', 208.0, -276, -262],
  ['Nichols Arboretum River Beach', 316.0, -276, -262],
];
for (const [accName, ax, zMin, zMax] of openAccessCorridors) {
  for (let az = zMin; az <= zMax; az += 2) {
    for (const c of world.colliders) {
      assert(
        !(ax + 1.2 > c.minX && ax - 1.2 < c.maxX && az + 0.6 > c.minZ && az - 0.6 < c.maxZ),
        `Open river access '${accName}' blocked at (${ax}, ${az}) by collider '${c.label}'`
      );
    }
  }
}

// Verify world.update() animates Huron River water across time-of-day lighting while keeping ALL rocks, riffle patches & water plane 100% position-stationary!
assert(world.huronRiverEnv && world.huronRiverEnv.rockInst, 'Expected world.huronRiverEnv.rockInst');
const rockMatSnapshot = Array.from(world.huronRiverEnv.rockInst.instanceMatrix?.array || []);
const cascadePosSnapshot = world.huronRiverEnv.cascadeMeshes.map((m) => [m.position.x, m.position.y, m.position.z]);
const waterYSnapshot = world.huronRiverEnv.waterMesh.position.y;
world.update(2.5, 0.05, 0.0, 0, -300, 'medium');  // Midday
world.update(3.1, 0.05, 0.25, 0, -300, 'medium'); // Golden Hour
world.update(3.9, 0.05, 0.85, 0, -300, 'high');   // Twilight Neon
assert(
  world.huronRiverEnv.waterMesh.position.y === waterYSnapshot && E.getHuronRiverWaterLevel(9.7) === E.RIVER_WATER_Y,
  'Expected steady Huron River waterline so boulder intersections never bob or shift'
);
for (let i = 0; i < cascadePosSnapshot.length; i++) {
  const m = world.huronRiverEnv.cascadeMeshes[i];
  assert(
    m.position.x === cascadePosSnapshot[i][0] && m.position.y === cascadePosSnapshot[i][1] && m.position.z === cascadePosSnapshot[i][2],
    `Expected stationary cascade riffle mesh #${i}`
  );
}
const rockMatAfter = Array.from(world.huronRiverEnv.rockInst.instanceMatrix?.array || []);
for (let i = 0; i < rockMatSnapshot.length; i++) {
  assert(rockMatAfter[i] === rockMatSnapshot[i], `Expected rockInst matrix element #${i} to remain 100% stationary`);
}

// Test On-Foot Swimming: walk from Nichols Arboretum Beach north (-Z) into the Huron River (no instant respawn!)
const testRiverMgr = new E.HuronRiverManager(scene, world, audio, { onToast: showToast, onBanner: showBanner });
player.huronRiverMgr = testRiverMgr;
player.inVehicle = null;
player.inAircraft = null;
player.hasJetpack = false;
player.isParachuting = false;
player.isTubing = false;
player.isSwimming = false;
player.health = 100;
player.x = 314.0;
player.z = -263.5; // Dry upper Arb Beach bank
player.y = E.getSurfaceElevation(player.x, player.z);
const swimNorthIn = { forward: true, backward: false, left: false, right: false, sprint: false, jump: false, attack: false };
for (let step = 0; step < 35; step++) {
  player.update(0.05, swimNorthIn, Math.PI, pedMgr, () => {}); // cameraYaw = PI -> forward moves -Z (into river!)
}
assert(
  player.isSwimming === true && player.z < -274 && Math.abs(player.y - E.RIVER_WATER_Y) < 0.18 && player.waterRipples.root.visible,
  `Expected smooth transition into buoyant swimming at waterline, got isSwimming=${player.isSwimming}, z=${player.z.toFixed(1)}, y=${player.y.toFixed(2)}`
);

// Verify Huron River current pushes idle swimmers downstream (+X), boosts downriver swimming, and resists upriver (-X) swimming!
const swimIdleIn = { forward: false, backward: false, left: false, right: false, sprint: false, jump: false, attack: false };
player.x = 150.0; player.z = E.RIVER_Z; player.y = E.RIVER_WATER_Y;
for (let step = 0; step < 20; step++) { // 1.0s idle treading water
  player.update(0.05, swimIdleIn, 0, pedMgr, () => {});
}
const idleDriftDist = player.x - 150.0;
assert(idleDriftDist > 2.5, `Expected river current to push idle swimmer downstream (+X > 2.5m/s), got ${idleDriftDist.toFixed(2)}m`);

// Normal downriver swim (+X, cameraYaw = +PI/2)
player.x = 150.0; player.z = E.RIVER_Z;
for (let step = 0; step < 20; step++) {
  player.update(0.05, swimNorthIn, Math.PI / 2, pedMgr, () => {});
}
const downriverNormalDist = player.x - 150.0;

// Normal upriver swim (-X, cameraYaw = -PI/2) -> noticeable current resistance, still makes upstream headway
player.x = 150.0; player.z = E.RIVER_Z;
for (let step = 0; step < 20; step++) {
  player.update(0.05, swimNorthIn, -Math.PI / 2, pedMgr, () => {});
}
const upriverNormalDist = 150.0 - player.x;

// Sprint upriver swim (-X with Shift) -> stronger stroke powers upstream faster than normal swim
const swimSprintIn = { ...swimNorthIn, sprint: true };
player.x = 150.0; player.z = E.RIVER_Z;
for (let step = 0; step < 20; step++) {
  player.update(0.05, swimSprintIn, -Math.PI / 2, pedMgr, () => {});
}
const upriverSprintDist = 150.0 - player.x;
assert(
  downriverNormalDist > 7.8 && upriverNormalDist > 0.5 && upriverNormalDist < 2.6 && downriverNormalDist > upriverNormalDist * 3.5,
  `Expected strong downstream flow push (${downriverNormalDist.toFixed(2)}m/s) and upstream resistance (${upriverNormalDist.toFixed(2)}m/s)`
);
assert(
  upriverSprintDist > upriverNormalDist * 2.0,
  `Expected Shift sprint-swim upstream (${upriverSprintDist.toFixed(2)}m/s) faster than normal upstream swim (${upriverNormalDist.toFixed(2)}m/s)`
);

// Verify swimming freely PAST / UNDERNEATH both Broadway Bridge (X = -110) and Fuller Rd Bridge (X = +240)!
player.x = -126.0; player.z = E.RIVER_Z; player.y = E.RIVER_WATER_Y; player.isSwimming = true;
for (let step = 0; step < 80 && player.x < -92.0; step++) {
  player.update(0.05, swimNorthIn, Math.PI / 2, pedMgr, () => {}); // Swim downstream (+X) right under Broadway Bridge
  assert(
    player.isSwimming && Math.abs(player.y - E.RIVER_WATER_Y) < 0.12,
    `Swimmer snapped out of water under Broadway Bridge at x=${player.x.toFixed(1)}, y=${player.y.toFixed(2)}, isSwimming=${player.isSwimming}`
  );
}
assert(player.x >= -92.0, `Expected swimmer to pass freely underneath Broadway Bridge (-126 -> -92), stopped at x=${player.x.toFixed(1)}`);

player.x = 256.0; player.z = E.RIVER_Z; player.y = E.RIVER_WATER_Y; player.isSwimming = true;
for (let step = 0; step < 200 && player.x > 222.0; step++) {
  player.update(0.05, swimSprintIn, -Math.PI / 2, pedMgr, () => {}); // Swim upstream (-X) right under Fuller Rd Bridge
  assert(
    player.isSwimming && Math.abs(player.y - E.RIVER_WATER_Y) < 0.12,
    `Swimmer snapped out of water under Fuller Rd Bridge at x=${player.x.toFixed(1)}, y=${player.y.toFixed(2)}, isSwimming=${player.isSwimming}`
  );
}
assert(player.x <= 222.0, `Expected swimmer to pass freely upstream underneath Fuller Rd Bridge (256 -> 222), stopped at x=${player.x.toFixed(1)}`);

// Verify walking ON TOP of Broadway Bridge (y = 0.10) stays dry AND is still safely protected by bridge side guardrails!
player.isSwimming = false;
player.x = -110.0; player.z = E.RIVER_Z; player.y = E.getSurfaceElevation(-110.0, E.RIVER_Z);
for (let step = 0; step < 30; step++) {
  player.update(0.05, swimNorthIn, Math.PI / 2, pedMgr, () => {}); // Try walking East (+X) into Broadway Bridge parapet (-98.9)
}
assert(
  !player.isSwimming && player.y >= 0.08 && player.x < -99.2,
  `Expected player on top of Broadway Bridge to stay dry & blocked by bridge guardrail, got isSwimming=${player.isSwimming}, x=${player.x.toFixed(2)}, y=${player.y.toFixed(2)}`
);

// Swim back south (+Z) from mid-river onto Nichols Arboretum Beach -> effortlessly climb/wade back onto dry land!
player.x = 314.0; player.z = -282.0; player.y = E.RIVER_WATER_Y; player.isSwimming = true;
for (let step = 0; step < 65 && (player.isSwimming || player.z < -264.5); step++) {
  player.update(0.05, swimSprintIn, 0, pedMgr, () => {}); // cameraYaw = 0 -> forward moves +Z (toward Arb Beach!)
}
assert(
  player.isSwimming === false && player.z >= -270.5 && player.y > E.RIVER_WATER_Y + 0.35,
  `Expected effortless wade/climb out onto Arb Beach, got isSwimming=${player.isSwimming}, z=${player.z.toFixed(1)}, y=${player.y.toFixed(2)}`
);

// Verify vehicles driven into deep Huron River water still sink/splash and safely respawn player ashore
let vehicleSankCount = 0;
const riverCar = vehicleMgr.spawnVehicle('student_car', 96.0, -305.0, 0, {});
riverCar.isPlayerControlled = true;
riverCar.speed = 18;
player.inVehicle = riverCar;
player.x = riverCar.x; player.z = riverCar.z;
const sinkPState = {
  x: riverCar.x, z: riverCar.z, wantedLevel: 0, inVehicle: true, cash: player.cash,
  onRiverSplash: (v) => { vehicleSankCount++; player.handleRiverSplash(v); },
};
vehicleMgr.update(0.04, swimNorthIn, sinkPState, () => {});
assert(
  vehicleSankCount === 1 && player.inVehicle === null && !E.isInHuronRiver(player.x, player.z),
  'Expected vehicle driven into deep river water to sink and safely eject/respawn player ashore'
);

// Test Tubing Activity at Argo Canoe Livery: walk-up / [E] equip, downstream drift, left/right steering, boulder deflection & Argo->Arb Relaxation Bonus!
player.x = E.ARGO_LIVERY_POS.rackX;
player.z = E.ARGO_LIVERY_POS.rackZ;
player.y = E.getSurfaceElevation(player.x, player.z);
assert(testRiverMgr.isNearTubeRack(player.x, player.z, 6.8), 'Expected player at Argo Tube Rack to be within interaction range');
player.health = 62;
const cashBeforeFloat = player.cash;
assert(testRiverMgr.startTubing(player) === true && player.isTubing === true && player.innerTubeVisual.group.visible, 'Expected Argo inner tube equip');

const tubeStartX = player.x;
const floatIdleIn = { forward: false, backward: false, left: false, right: false, sprint: false, jump: false, attack: false };
for (let step = 0; step < 30; step++) {
  testRiverMgr.update(0.05, player, floatIdleIn);
  player.update(0.05, floatIdleIn, Math.PI / 2, pedMgr, () => {});
}
assert(player.x > tubeStartX + 9.0 && player.isTubing, `Expected Huron River current to carry inner tube downstream (+X), moved ${(player.x - tubeStartX).toFixed(1)}m`);

// Steer left (North -Z) and right (South +Z) while floating
const zBeforeLeft = player.z;
const steerLeftIn = { ...floatIdleIn, left: true };
for (let step = 0; step < 15; step++) {
  testRiverMgr.update(0.05, player, steerLeftIn);
}
assert(player.z < zBeforeLeft - 2.0, 'Expected left steering [A] to guide tube toward North Bank (-Z)');

// Float past Broadway Bridge & Fuller Bridge all the way past the Arb / Hospital takeout milestone -> verify Relaxation Bonus!
player.x = E.ARB_BEACH_TAKEOUT.triggerX - 4.0;
player.z = E.RIVER_Z;
for (let step = 0; step < 20; step++) {
  testRiverMgr.update(0.05, player, floatIdleIn);
}
assert(
  testRiverMgr.awardedArbBonus === true &&
  player.cash === cashBeforeFloat + E.ARB_BEACH_TAKEOUT.bonusCash &&
  player.health === player.maxHealth,
  `Expected Argo->Arb float relaxation bonus (+$${E.ARB_BEACH_TAKEOUT.bonusCash} & full HP), got cash=${player.cash}, hp=${player.health}`
);

// Steer right [D] onto Nichols Arboretum Beach -> automatic shore hop-out!
player.x = 316.0;
player.z = -274.5;
const steerRightIn = { ...floatIdleIn, right: true };
for (let step = 0; step < 25 && player.isTubing; step++) {
  testRiverMgr.update(0.05, player, steerRightIn);
  player.update(0.05, steerRightIn, Math.PI / 2, pedMgr, () => {});
}
assert(!player.isTubing && !testRiverMgr.active && !player.innerTubeVisual.group.visible, 'Expected steering onto Arb Beach to cleanly hop out of inner tube');
print('CHECK 8J PASSED: Huron River flowing water, natural open banks, Argo Canoe Livery (west of Broadway), swimming/wading & Argo-to-Arb tubing verified.');

"""

DOM_MOCK = r"""
const __domElements = {};
const __origCreate = globalThis.document.createElement.bind(globalThis.document);
function makeEl(id = '') {
  const listeners = {};
  return {
    id, textContent: '', innerHTML: '', className: '', disabled: false,
    width: 1720, height: 1200, children: [], parentNode: null, style: {}, dataset: {},
    classList: {
      _set: new Set(),
      add(...c) { c.forEach(x => this._set.add(x)); },
      remove(...c) { c.forEach(x => this._set.delete(x)); },
      toggle(c, force) {
        if (force === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); }
        else if (force) this._set.add(c); else this._set.delete(c);
      },
      contains(c) { return this._set.has(c); }
    },
    appendChild(ch) { ch.parentNode = this; this.children.push(ch); return ch; },
    removeChild(ch) { const i = this.children.indexOf(ch); if (i >= 0) this.children.splice(i, 1); ch.parentNode = null; },
    append(...chs) { chs.forEach(c => this.appendChild(c)); },
    get firstChild() { return this.children[0] || null; },
    addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    dispatchEvent(evObj) { (listeners[evObj.type] || []).forEach(fn => fn(evObj)); },
    click() { (listeners['click'] || []).forEach(fn => fn({ button: 0, target: { closest: () => null }, stopPropagation() {}, preventDefault() {} })); },
    querySelectorAll() { return []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 860, height: 600 }; },
    getContext(t) { return __origCreate('canvas').getContext(t); },
    requestPointerLock() {},
  };
}
globalThis.window.innerWidth = 1280;
globalThis.window.innerHeight = 800;
globalThis.window.devicePixelRatio = 2;
const __winListeners = {};
globalThis.window.addEventListener = (ev, fn) => { (__winListeners[ev] = __winListeners[ev] || []).push(fn); };
globalThis.window.dispatchKey = (type, code) => { (__winListeners[type] || []).forEach(fn => fn({ code, repeat: false })); };
globalThis.setTimeout = () => 1;
globalThis.clearTimeout = () => {};
let __intervalSeq = 1;
const __intervals = new Map();
globalThis.setInterval = (fn, ms) => { const id = __intervalSeq++; __intervals.set(id, { fn, ms }); return id; };
globalThis.clearInterval = (id) => { __intervals.delete(id); };
let __rafCb = null;
globalThis.requestAnimationFrame = (cb) => { __rafCb = cb; return 1; };
globalThis.document.getElementById = (id) => { if (!__domElements[id]) __domElements[id] = makeEl(id); return __domElements[id]; };
globalThis.document.querySelectorAll = (sel) => sel === '#wanted-row .star' ? [1,2,3,4,5].map(i => makeEl('star_' + i)) : [];
globalThis.document.createElement = (tag) => tag === 'canvas' ? __origCreate('canvas') : makeEl(tag);
globalThis.document.pointerLockElement = null;
globalThis.document.exitPointerLock = () => {};
globalThis.THREE.PCFShadowMap = 1;
globalThis.THREE.WebGLRenderer = class {
  constructor() {
    this.domElement = makeEl('webgl-canvas');
    this.shadowMap = {};
    this.capabilities = { isWebGL2: true, getMaxAnisotropy: () => 16 };
    this.info = { render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 } };
    this._dpr = 2;
  }
  setSize() {} setPixelRatio(r) { this._dpr = r; } getPixelRatio() { return this._dpr; } render() {}
};
globalThis.EffectComposer = class {
  constructor(r, rt) { this.renderer = r; this.renderTarget = rt; this.passes = []; }
  setPixelRatio() {} setSize() {} addPass(p) { this.passes.push(p); } render() {}
};
globalThis.RenderPass = class { constructor(s, c) { this.scene = s; this.camera = c; } };
globalThis.UnrealBloomPass = class {
  constructor(res, strength, radius, threshold) {
    this.resolution = res; this.strength = strength; this.radius = radius; this.threshold = threshold;
  }
  setSize(w, h) { this.resolution.set(w, h); }
};
globalThis.OutputPass = class {};
"""

main_clean = re.sub(r"import\s+\*\s+as\s+THREE\s+from\s+['\"][^'\"]+['\"];?", '', main_src)
main_clean = re.sub(r"import\s*\{([^}]+)\}\s*from\s*['\"][^'\"]+['\"];?", '', main_clean, flags=re.S)

MAIN_TEST = f"""
{DOM_MOCK}
with (globalThis.__exports) {{
{main_clean}
__rafCb(1016);
__domElements['start-btn'].click();
if (!__domElements['title-screen'].classList.contains('hidden')) throw new Error('start-btn did not hide title-screen');
if (__domElements['hud'].classList.contains('hidden')) throw new Error('start-btn did not show hud');
__rafCb(1033);
globalThis.window.dispatchKey('keydown', 'KeyM');
__domElements['map-zoom-in'].click();
__domElements['full-map-canvas'].dispatchEvent({{ type: 'mousemove', clientX: 430, clientY: 300 }});
__domElements['map-zoom-reset'].click();
globalThis.window.dispatchKey('keydown', 'KeyM');
globalThis.window.dispatchKey('keydown', 'KeyY');
globalThis.window.dispatchKey('keydown', 'KeyG');
__rafCb(1050);

// Verify boarding ARB plane via KeyE, flight HUD display, camera cycling & exiting via KeyF in main.js
player.x = -245;
player.z = 1136.5;
player.y = getSurfaceElevation(player.x, player.z);
globalThis.window.dispatchKey('keydown', 'KeyE');
globalThis.window.dispatchKey('keyup', 'KeyE');
if (!player.inAircraft) throw new Error('KeyE near ARB Skyhawk did not board aircraft');
globalThis.window.dispatchKey('keydown', 'KeyW');
__rafCb(1085);
if (__domElements['flight-hud'].classList.contains('hidden')) throw new Error('flight-hud did not appear while piloting');
globalThis.window.dispatchKey('keydown', 'KeyC');
__rafCb(1120);
globalThis.window.dispatchKey('keydown', 'KeyC');
__rafCb(1140);
globalThis.window.dispatchKey('keyup', 'KeyW');
player.inAircraft.speed = 0;
globalThis.window.dispatchKey('keydown', 'KeyF');
if (player.inAircraft) throw new Error('KeyF did not exit parked aircraft');
__rafCb(1170);

// Verify 3-tier Graphics Quality (Medium default -> High -> Low -> Medium), half-res bloom, DPR/anisotropy caps & KeyO toggle
if (!window.__gtaGraphics || window.__gtaGraphics.getQuality() !== 'medium' || !window.__gtaGraphics.isBloomActive()) {{
  throw new Error('Expected default medium quality with half-res bloom active, got ' + window.__gtaGraphics?.getQuality());
}}
if (window.__gtaGraphics.getPixelRatio() > 1.25) {{
  throw new Error('Expected pixel ratio capped <= 1.25, got ' + window.__gtaGraphics.getPixelRatio());
}}
if (window.__gtaGraphics.getAnisotropy() > 4) {{
  throw new Error('Expected anisotropy capped <= 4, got ' + window.__gtaGraphics.getAnisotropy());
}}
const medBloomRes = window.__gtaGraphics.getBloomResolution();
const medShadowRes = window.__gtaGraphics.getShadowMapSize();
if (!(medShadowRes === 1536 || medShadowRes === 1024)) {{
  throw new Error('Expected 1024 or 1536 shadow map on medium quality, got ' + medShadowRes);
}}
const middayBloom = atmosphere.getBloomParams();
atmosphere.applyPreset(2); // TWILIGHT NEON
__rafCb(1185);
const nightBloom = window.__gtaGraphics.getBloomParams();
if (!(nightBloom.strength > middayBloom.strength && nightBloom.threshold <= middayBloom.threshold)) {{
  throw new Error('Expected higher bloom strength & lower threshold at twilight/night');
}}
// KeyO: medium -> high (full bloom, 2048 shadows)
globalThis.window.dispatchKey('keydown', 'KeyO');
__rafCb(1200);
const highBloomRes = window.__gtaGraphics.getBloomResolution();
if (window.__gtaGraphics.getQuality() !== 'high' || !window.__gtaGraphics.isBloomActive() || window.__gtaGraphics.getShadowMapSize() !== 2048) {{
  throw new Error('KeyO did not switch to high quality (2048 shadows + full bloom)');
}}
if (!(highBloomRes.x > medBloomRes.x && highBloomRes.y > medBloomRes.y)) {{
  throw new Error('Expected medium bloom resolution to be half of high bloom resolution');
}}
// KeyO: high -> low (no bloom, 1024 shadows, 1.0 DPR, reduced anisotropy)
globalThis.window.dispatchKey('keydown', 'KeyO');
__rafCb(1215);
if (
  window.__gtaGraphics.getQuality() !== 'low'
  || window.__gtaGraphics.isBloomActive()
  || window.__gtaGraphics.getShadowMapSize() !== 1024
  || window.__gtaGraphics.getPixelRatio() > 1.0
  || window.__gtaGraphics.getAnisotropy() > 2
) {{
  throw new Error('KeyO did not switch cleanly to low quality (no bloom, 1024 shadows, 1.0 DPR, <=2 anisotropy)');
}}
// KeyO: low -> medium
globalThis.window.dispatchKey('keydown', 'KeyO');
__rafCb(1230);
if (window.__gtaGraphics.getQuality() !== 'medium' || !window.__gtaGraphics.isBloomActive()) {{
  throw new Error('KeyO did not cycle back to medium quality');
}}

// Verify Photo Mode ([P]): freezes simulation, hides HUD, unlocks free-orbit camera, restores cleanly on Esc/[P]
const pxBeforePhoto = player.x;
globalThis.window.dispatchKey('keydown', 'KeyP');
if (!window.__gtaPhotoMode?.isActive()) throw new Error('KeyP did not activate Photo Mode');
if (!__domElements['hud'].classList.contains('hidden')) throw new Error('Photo Mode did not hide HUD');
if (__domElements['photo-mode-hint'].classList.contains('hidden')) throw new Error('Photo Mode did not show exit hint');
const photoBeforeTarget = window.__gtaPhotoMode.getTarget();
globalThis.window.dispatchKey('keydown', 'KeyW');
__rafCb(1250);
__rafCb(1280);
globalThis.window.dispatchKey('keyup', 'KeyW');
const photoAfterTarget = window.__gtaPhotoMode.getTarget();
if (Math.hypot(photoAfterTarget.x - photoBeforeTarget.x, photoAfterTarget.z - photoBeforeTarget.z) < 0.05) {{
  throw new Error('Photo Mode WASD free-orbit camera did not move');
}}
if (player.x !== pxBeforePhoto) throw new Error('Photo Mode did not freeze simulation');
globalThis.window.dispatchKey('keydown', 'Escape');
if (window.__gtaPhotoMode?.isActive()) throw new Error('Escape did not exit Photo Mode');
if (__domElements['hud'].classList.contains('hidden')) throw new Error('Exiting Photo Mode did not restore HUD');
if (!__domElements['photo-mode-hint'].classList.contains('hidden')) throw new Error('Exiting Photo Mode did not hide exit hint');

// Verify [N] mute toggle + clickable HUD speaker icon
const muteBefore = audio.muted;
globalThis.window.dispatchKey('keydown', 'KeyN');
if (audio.muted === muteBefore) throw new Error('KeyN did not toggle audio mute');
__domElements['audio-mute-btn'].click();
if (audio.muted !== muteBefore) throw new Error('audio-mute-btn click did not toggle audio mute back');

// Verify [M] Stats & Achievements tab toggle
globalThis.window.dispatchKey('keydown', 'KeyM');
__domElements['map-stats-tab-btn'].click();
if (__domElements['map-stats-panel'].classList.contains('hidden')) throw new Error('Stats tab button did not reveal stats panel');
if (!__domElements['map-canvas-wrap'].classList.contains('hidden')) throw new Error('Stats tab did not hide map canvas wrap');
globalThis.window.dispatchKey('keydown', 'KeyM');

// Verify Safehouse Fast Travel, Custom License Plates, Drift Smoke, Smooth Headlights & Weather Points + River Mist
shopsMgr.ownedSafehouses.add('burns_park_bungalow');
const burnsDest = VENUES.find((v) => v.id === 'burns_park_bungalow');
player.cash = Math.max(player.cash, 500);
if (!shopsMgr.canFastTravel(player, burnsDest.id)) throw new Error('Expected canFastTravel true for owned safehouse');
if (!shopsMgr.executeFastTravelTeleport(player, burnsDest)) throw new Error('executeFastTravelTeleport failed');
if (Math.hypot(player.x - burnsDest.x, player.z - burnsDest.z) > 4.0 || isInHuronRiver(player.x, player.z)) {{
  throw new Error('Fast travel teleport landed off-target or in river');
}}
const plateTestCar = vehicleMgr.spawnVehicle('wolverine_gt', 10, 10, 0, {{ isParked: true }});
const setPlate = vehicleMgr.setLicensePlate(plateTestCar, 'goblue!');
if (setPlate !== 'GOBLUE' || plateTestCar.customPlate !== 'GOBLUE') throw new Error('Custom license plate failed: ' + setPlate);
vehicleMgr.emitDriftSmoke(plateTestCar, 1.0);
if (vehicleMgr.particles.length < 2) throw new Error('Drift tire smoke did not emit rear-wheel puffs');
vehicleMgr.setHeadlightTarget(1.0);
const hlBefore = vehicleMgr.headlightLevel;
vehicleMgr.update(0.15, {{ forward: false, backward: false, left: false, right: false, sprint: false, jump: false }}, {{ x: 10, z: 10, wantedLevel: 0, inVehicle: false, cash: 500 }}, () => {{}});
if (!(vehicleMgr.headlightLevel > hlBefore && vehicleMgr.headlightLevel < 1.0)) {{
  throw new Error('Expected smooth headlight fade transition, got ' + vehicleMgr.headlightLevel);
}}
if (!weather.weatherPoints || !weather.weatherPoints.isPoints) throw new Error('Expected single THREE.Points weather buffer');
if (!atmosphere.riverMist) throw new Error('Expected Huron River mist layer in AtmosphereController');
atmosphere.dayPhase = 0.84;
atmosphere._updateRiverMist(0.05);
if (!atmosphere.riverMist.visible || atmosphere.riverMistMat.opacity < 0.15) throw new Error('Expected visible morning mist over Huron River');

// Verify hidden jetpack instant equip, HUD display, KeySpace flight & KeyJ / KeyE drop in main.js
const jpSpot = JETPACK_SPAWNS[0];
player.x = jpSpot.x;
player.z = jpSpot.z;
player.y = getSurfaceElevation(player.x, player.z);
__rafCb(1320);
if (!player.hasJetpack) throw new Error('Walking into hidden jetpack in main.js did not equip immediately');
if (!shopsMgr.stats.jetpacksFoundIds.includes(jpSpot.id)) throw new Error('Hidden jetpack discovery not recorded in lifetime stats');
if (__domElements['flight-hud'].classList.contains('hidden')) throw new Error('flight-hud did not appear while wearing jetpack');
globalThis.window.dispatchKey('keydown', 'Space');
__rafCb(1360);
__rafCb(1400);
globalThis.window.dispatchKey('keyup', 'Space');
if (!(player.y > getSurfaceElevation(player.x, player.z) + 0.2)) throw new Error('Holding Space with jetpack in main.js did not lift off');
globalThis.window.dispatchKey('keydown', 'KeyJ');
globalThis.window.dispatchKey('keyup', 'KeyJ');
if (player.hasJetpack) throw new Error('KeyJ did not drop equipped jetpack in main.js');
__rafCb(1440);
if (!__domElements['flight-hud'].classList.contains('hidden')) throw new Error('flight-hud did not hide after dropping jetpack');

// Verify KeyE inner-tube launch & hop-out at Argo Canoe Livery in main.js
player.x = ARGO_LIVERY_POS.rackX;
player.z = ARGO_LIVERY_POS.rackZ;
player.y = getSurfaceElevation(player.x, player.z);
__rafCb(1470);
if (!__domElements['action-prompt'].innerHTML.includes('Argo Canoe Livery')) {{
  throw new Error('Expected Argo Canoe Livery inner tube HUD prompt when standing at tube rack');
}}
globalThis.window.dispatchKey('keydown', 'KeyE');
globalThis.window.dispatchKey('keyup', 'KeyE');
if (!player.isTubing) throw new Error('KeyE at Argo Tube Rack did not start tubing in main.js');
__rafCb(1505);
globalThis.window.dispatchKey('keydown', 'KeyE');
globalThis.window.dispatchKey('keyup', 'KeyE');
if (player.isTubing) throw new Error('KeyE while tubing did not hop out in main.js');

// Verify decoupled WebAudio radio lookahead scheduler (setInterval + audioCtx.currentTime, clean pause/resume on OFF & mute)
let __mockAudioNow = 10.0;
let __scheduledOscStarts = [];
globalThis.window.AudioContext = class {{
  constructor() {{ this.state = 'running'; this.sampleRate = 44100; this.destination = {{}}; }}
  get currentTime() {{ return __mockAudioNow; }}
  resume() {{ this.state = 'running'; }}
  createGain() {{
    return {{
      gain: {{ value: 1, setValueAtTime(){{}}, setTargetAtTime(){{}}, linearRampToValueAtTime(){{}}, exponentialRampToValueAtTime(){{}}, cancelScheduledValues(){{}} }},
      connect() {{}}, disconnect() {{}},
    }};
  }}
  createBiquadFilter() {{ return {{ type: '', frequency: {{ value: 0, setTargetAtTime(){{}} }}, Q: {{ value: 1 }}, connect() {{}} }}; }}
  createOscillator() {{
    return {{
      type: 'sine',
      frequency: {{ value: 0, setValueAtTime(){{}}, setTargetAtTime(){{}}, exponentialRampToValueAtTime(){{}} }},
      connect() {{}}, disconnect() {{}},
      start(t) {{ if (t !== undefined) __scheduledOscStarts.push(t); }},
      stop() {{}},
    }};
  }}
  createBuffer(ch, len) {{ return {{ getChannelData() {{ return new Float32Array(len); }} }}; }}
  createBufferSource() {{ return {{ buffer: null, connect() {{}}, disconnect() {{}}, start() {{}}, stop() {{}} }}; }}
}};
const testAudio = new SoundEngine();
testAudio.init();
testAudio.update(0.016, true, 0.4, 1.0);
if (!testAudio.isRadioSchedulerActive()) throw new Error('Expected decoupled radio scheduler active when inside vehicle');
const countAfterStart = __scheduledOscStarts.length;
__mockAudioNow += 0.35;
for (const entry of __intervals.values()) entry.fn();
if (__scheduledOscStarts.length <= countAfterStart) {{
  throw new Error('Expected lookahead timer to schedule radio notes independently of animate()');
}}
// Mute cleanly pauses scheduler, unmute resumes
testAudio.setMuted(true);
if (testAudio.isRadioSchedulerActive()) throw new Error('Expected radio scheduler paused when muted');
testAudio.setMuted(false);
if (!testAudio.isRadioSchedulerActive()) throw new Error('Expected radio scheduler resumed when unmuted');
// Cycle to RADIO OFF pauses scheduler cleanly
while (!testAudio.getCurrentStationInfo().off) testAudio.cycleRadioStation();
if (testAudio.isRadioSchedulerActive()) throw new Error('Expected radio scheduler paused on RADIO OFF');
testAudio.cycleRadioStation();
if (!testAudio.isRadioSchedulerActive()) throw new Error('Expected radio scheduler resumed leaving RADIO OFF');
testAudio.update(0.016, false, 0, 1.0);
if (testAudio.isRadioSchedulerActive()) throw new Error('Expected radio scheduler stopped after exiting vehicle');
// Verify jetpack thruster loop & equip/drop SFX + 2-tier prop/trunk impact SFX execute cleanly on WebAudio
testAudio.playJetpackEquip();
testAudio.update(0.016, false, 0, 1.0, null, {{ active: true, thrust: 0.9, boost: 1.0, airborne: true }});
testAudio.playJetpackDrop();
testAudio.update(0.016, false, 0, 1.0, null, null);
testAudio.playTrunkThud(0.85);
testAudio.playPropKnock('wood', 0.7);
testAudio.playPropKnock('clang', 0.65);
testAudio.playPropKnock('plastic', 0.5);
testAudio.playWaterSplash(0.75);
testAudio.playSwimStroke(true);
testAudio.update(0.016, false, 0, 1.0, null, null, {{ proximity: 0.9, inWater: true, isTubing: true, swimSpeedRatio: 0.8, rapidsFactor: 0.7 }}, {{ burtonProximity: 0.85, stadiumProximity: 0.75 }});
testAudio.playBurtonCarillonChime(0.9, 1.0);
testAudio.setPhotoModePaused(true);
testAudio.setPhotoModePaused(false);
testAudio.update(0.016, false, 0, 1.0, null, null, null, null);

// Verify contact shadows exist on player, vehicles, and aircraft & fade when airborne
if (!player.rig?.contactShadow) throw new Error('Missing player contact shadow');
if (!vehicleMgr.vehicles.every((v) => Boolean(v.contactShadow))) throw new Error('Missing contact shadow on one or more vehicles');
if (!aircraftMgr.primaryPlane?.rig?.contactShadow) throw new Error('Missing contact shadow on ARB Skyhawk');
}}

print('CHECK 9 PASSED: main.js launch, HUD transition, M/Y/G/P 3-tier Graphics, Half-Res Bloom, Decoupled Audio Scheduler, Contact Shadows, and ARB Aircraft flow verified.');
print('ALL JSC VERIFICATION CHECKS PASSED!');
"""

with tempfile.TemporaryDirectory() as tmpdir:
    tmp = Path(tmpdir)
    suite_path = tmp / 'verify_suite.js'
    main_path = tmp / 'verify_main.js'
    suite_path.write_text(core_bundle + '\n' + TEST_DRIVER)
    main_path.write_text(core_bundle + '\n' + MAIN_TEST)

    r1 = subprocess.run([JSC_PATH, str(suite_path)], capture_output=True, text=True)
    print(r1.stdout, end='')
    if r1.returncode != 0:
        print('JSC SUITE STDERR:\n', r1.stderr)
        raise SystemExit(r1.returncode)

    r2 = subprocess.run([JSC_PATH, str(main_path)], capture_output=True, text=True)
    print(r2.stdout, end='')
    if r2.returncode != 0:
        print('JSC MAIN STDERR:\n', r2.stderr)
        raise SystemExit(r2.returncode)
