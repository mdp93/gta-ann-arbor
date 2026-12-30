import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  WORLD_BOUNDS,
  BIG_HOUSE,
  RIVER_Z,
  RIVER_HALF_WIDTH,
  RIVER_WATER_Y,
  ARGO_LIVERY_POS,
  getDistrictAt,
  getSurfaceElevation,
  computeGpsPath,
} from './worldData.js';
import { configurePbrAnisotropy, getPbrAnisotropy } from './pbrTextures.js';
import { createAnnArborWorldBuilder } from './worldBuilder.js';
import { buildPbrEnvironment, AtmosphereController, configureSunShadows } from './environment.js';
import { WeatherController } from './weather.js';
import { MinimapRenderer } from './minimap.js';
import { VehicleManager, VEHICLE_TYPES, sanitizeLicensePlateText } from './vehicles.js';
import { ParkingLotManager } from './parkingLots.js';
import { AircraftManager, getAircraftGroundElevation } from './aircraft.js';
import { JetpackManager, JETPACK_SPAWNS } from './jetpack.js';
import { HuronRiverManager } from './huronRiver.js';
import { PlayerController, PLAYER_OUTFITS } from './player.js';
import { PedestrianManager } from './pedestrians.js';
import { PoliceManager } from './police.js';
import { MissionManager, MISSION_DEFS } from './missions.js';
import { CollectiblesManager } from './collectibles.js';
import {
  ShopsAndSafehousesManager,
  CUSTOM_PAINTS,
  VENUES,
  FAST_TRAVEL_FEE,
  LICENSE_PLATE_PRESETS,
} from './shopsAndSafehouses.js';
import { SideHustleManager } from './sideHustles.js';
import { TouchControls } from './touchControls.js';
import { SoundEngine } from './audio.js';

// --- DOM Elements ---
const container = document.getElementById('game-container');
const titleScreen = document.getElementById('title-screen');
const titleReadyPanel = document.getElementById('title-ready-panel');
const loadingDock = document.getElementById('loading-dock');
const loadingStatusEl = document.getElementById('loading-status');
const loadingPercentEl = document.getElementById('loading-percent');
const loadingBarFillEl = document.getElementById('loading-bar-fill');
const loadingTipEl = document.getElementById('loading-tip');
const startBtn = document.getElementById('start-btn');
const newGameBtn = document.getElementById('new-game-btn');
const hud = document.getElementById('hud');
const mapModal = document.getElementById('map-modal');
const closeMapBtn = document.getElementById('close-map-btn');
const shopModal = document.getElementById('shop-modal');
const shopBadgeEl = document.getElementById('shop-badge');
const shopTitleEl = document.getElementById('shop-title');
const shopSubtitleEl = document.getElementById('shop-subtitle');
const shopCashPillEl = document.getElementById('shop-cash-pill');
const shopItemsListEl = document.getElementById('shop-items-list');
const closeShopBtn = document.getElementById('close-shop-btn');

const missionPanel = document.getElementById('mission-panel');
const missionTitleEl = document.getElementById('mission-title');
const missionObjEl = document.getElementById('mission-objective');
const missionTimerEl = document.getElementById('mission-timer');
const missionProgWrap = document.getElementById('mission-progress-wrap');
const missionProgBar = document.getElementById('mission-progress-bar');
const freeRoamHint = document.getElementById('free-roam-hint');

const radioBanner = document.getElementById('radio-banner');
const respawnFade = document.getElementById('respawn-fade');
const actionPrompt = document.getElementById('action-prompt');
const starEls = Array.from(document.querySelectorAll('#wanted-row .star'));
const cashDisplay = document.getElementById('cash-display');
const armorBar = document.getElementById('armor-bar');
const healthBar = document.getElementById('health-bar');
const weaponNameEl = document.getElementById('weapon-name');
const weaponAmmoEl = document.getElementById('weapon-ammo');
const campaignTracker = document.getElementById('campaign-tracker');
const packagesTracker = document.getElementById('packages-tracker');
const stuntsTracker = document.getElementById('stunts-tracker');

const centerBanner = document.getElementById('center-banner');
const bannerMain = document.getElementById('banner-main');
const bannerSub = document.getElementById('banner-sub');
const crosshair = document.getElementById('crosshair');

const radarCanvas = document.getElementById('radar-canvas');
const fullMapCanvas = document.getElementById('full-map-canvas');
const mapCanvasWrap = document.getElementById('map-canvas-wrap');
const mapFooterBar = document.getElementById('map-footer-bar');
const mapStatsPanel = document.getElementById('map-stats-panel');
const mapStatsTabBtn = document.getElementById('map-stats-tab-btn');
const mapSafehousesPanel = document.getElementById('map-safehouses-panel');
const mapSafehousesTabBtn = document.getElementById('map-safehouses-tab-btn');
const mapFilterGroup = document.getElementById('map-filter-group');
const mapLayerGroup = document.getElementById('map-layer-group');
const mapZoomInBtn = document.getElementById('map-zoom-in');
const mapZoomOutBtn = document.getElementById('map-zoom-out');
const mapZoomResetBtn = document.getElementById('map-zoom-reset');
const mapHoverBadgeEl = document.getElementById('map-hover-badge');
const mapHoverTitleEl = document.getElementById('map-hover-title');
const mapHoverDetailEl = document.getElementById('map-hover-detail');
const gpsDistEl = document.getElementById('gps-distance');

const districtPopup = document.getElementById('district-popup');
const vehicleHud = document.getElementById('vehicle-hud');
const vehicleNameEl = document.getElementById('vehicle-name');
const speedValEl = document.getElementById('speed-value');
const vehHpBar = document.getElementById('veh-hp-bar');
const vehNosBar = document.getElementById('veh-nos-bar');
const flightHud = document.getElementById('flight-hud');
const flightNameEl = document.getElementById('flight-name');
const flightPhaseEl = document.getElementById('flight-phase');
const flightWarningEl = document.getElementById('flight-warning');
const flightSpeedEl = document.getElementById('flight-speed');
const flightAltEl = document.getElementById('flight-alt');
const flightThrBar = document.getElementById('flight-thr-bar');
const flightHpBar = document.getElementById('flight-hp-bar');
const flightHintEl = document.getElementById('flight-hint');
const toastFeed = document.getElementById('toast-feed');
const audioMuteBtn = document.getElementById('audio-mute-btn');
const gfxQualityBtn = document.getElementById('gfx-quality-btn');
const photoModeHint = document.getElementById('photo-mode-hint');

// Sync subtle version badge with ?v= query parameter on main.js script tag (never flash a stale hardcoded version)
(function syncVersionBadge() {
  const mainScript = typeof document.querySelector === 'function'
    ? document.querySelector('script[src*="./src/main.js"]')
    : null;
  let ver = '';
  if (mainScript) {
    try {
      const url = new URL(mainScript.src, window.location.href);
      ver = url.searchParams.get('v') || '';
    } catch {
      ver = '';
    }
  }
  const label = ver ? `v${ver}` : '';
  for (const id of ['title-version', 'hud-version']) {
    const el = document.getElementById(id);
    if (el) el.textContent = label;
  }
})();

// --- GTA III / Vice City Loading Progress & Rotating Ann Arbor Tips ---
const LOADING_TIPS = [
  'Press [M] for the full Ann Arbor GPS map — zoom, pan & filter landmarks.',
  'Check behind the hangars at ARB Airport and Ford Robotics for hidden surprises.',
  'Lose the AAPD by breaking line of sight or rolling into Maize \'n\' Spray.',
  'Board the Wolverine Skyhawk 172 on ARB Runway 06/24 to fly over The Big House.',
  'Press [G] at Zingerman\'s, M-Den, or your safehouses to gear up, customize & save.',
  'Press [V] anywhere for repeatable Ann Arbor side hustles and fast cash.',
  'Press [R] inside any ride to cycle custom Ann Arbor radio stations.',
  'Press [T] for Golden Hour, Midday, or Twilight Neon — [Y] cycles Michigan weather.',
  'Visit Argo Canoe Livery west of Broadway to swim or grab an inner tube down the Huron River to The Arb!',
];

let loadingTipIdx = 0;
let loadingTipInterval = null;
let loadingTipSwapTimeout = null;

function setLoadingProgress(pct, label) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)));
  if (loadingStatusEl && label) loadingStatusEl.textContent = label;
  if (loadingPercentEl) loadingPercentEl.textContent = `${clamped}%`;
  if (loadingBarFillEl) loadingBarFillEl.style.width = `${clamped}%`;
}

function startLoadingTips() {
  if (!loadingTipEl || loadingTipInterval) return;
  loadingTipEl.textContent = LOADING_TIPS[0];
  loadingTipInterval = setInterval(() => {
    loadingTipIdx = (loadingTipIdx + 1) % LOADING_TIPS.length;
    loadingTipEl.classList.add('is-fading');
    if (loadingTipSwapTimeout) clearTimeout(loadingTipSwapTimeout);
    loadingTipSwapTimeout = setTimeout(() => {
      loadingTipEl.textContent = LOADING_TIPS[loadingTipIdx];
      loadingTipEl.classList.remove('is-fading');
    }, 260);
  }, 3200);
}

function stopLoadingTips() {
  if (loadingTipInterval) {
    clearInterval(loadingTipInterval);
    loadingTipInterval = null;
  }
  if (loadingTipSwapTimeout) {
    clearTimeout(loadingTipSwapTimeout);
    loadingTipSwapTimeout = null;
  }
}

// --- UI Helpers ---
function showToast(msg, type = 'normal') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  toastFeed.appendChild(el);
  while (toastFeed.children.length > 4) {
    toastFeed.removeChild(toastFeed.firstChild);
  }
  setTimeout(() => {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 3600);
}

let bannerTimeout = null;
function showBanner(mainText, subText, style = 'gold', durationSec = 3.2) {
  bannerMain.textContent = mainText;
  bannerSub.textContent = subText;
  bannerMain.className = style === 'danger' ? 'danger' : style === 'busted' ? 'busted' : '';
  centerBanner.classList.remove('hidden');
  if (bannerTimeout) clearTimeout(bannerTimeout);
  bannerTimeout = setTimeout(() => {
    centerBanner.classList.add('hidden');
  }, durationSec * 1000);
}

let radioTimeout = null;
let radioFadeTimeout = null;
function clearRadioTimers() {
  if (radioTimeout) {
    clearTimeout(radioTimeout);
    radioTimeout = null;
  }
  if (radioFadeTimeout) {
    clearTimeout(radioFadeTimeout);
    radioFadeTimeout = null;
  }
}

function flashTopPill(text) {
  clearRadioTimers();
  radioBanner.classList.remove('radio-station', 'radio-off', 'radio-fading');
  radioBanner.textContent = text;
  radioBanner.classList.remove('hidden');
  radioTimeout = setTimeout(() => radioBanner.classList.add('hidden'), 2400);
}

function showRadioStationBadge(stationInfo) {
  if (!stationInfo) return;
  clearRadioTimers();
  radioBanner.classList.remove('hidden', 'radio-fading', 'radio-off', 'radio-station');
  radioBanner.textContent = '';

  const icon = document.createElement('span');
  icon.className = 'radio-badge-icon';
  icon.textContent = stationInfo.off ? '🔇' : '📻';

  const textWrap = document.createElement('span');
  textWrap.className = 'radio-badge-text';

  const mainEl = document.createElement('span');
  mainEl.className = 'radio-badge-main';
  mainEl.textContent = stationInfo.title;

  const subEl = document.createElement('span');
  subEl.className = 'radio-badge-sub';
  subEl.textContent = stationInfo.subtitle;

  textWrap.appendChild(mainEl);
  textWrap.appendChild(subEl);
  radioBanner.appendChild(icon);
  radioBanner.appendChild(textWrap);

  // Trigger clean pop-in animation on consecutive station switches
  void radioBanner.offsetWidth;
  radioBanner.classList.add('radio-station');
  if (stationInfo.off) radioBanner.classList.add('radio-off');

  radioFadeTimeout = setTimeout(() => {
    radioBanner.classList.add('radio-fading');
  }, 1900);
  radioTimeout = setTimeout(() => {
    radioBanner.classList.add('hidden');
    radioBanner.classList.remove('radio-fading');
  }, 2180);
}

// --- Three.js Modern PBR Scene & 3-Tier Graphics Quality Pipeline (Low / Medium / High) ---
const GFX_QUALITY_STORAGE_KEY = 'gta_a2_gfx_quality';
const GFX_QUALITY_ORDER = ['low', 'medium', 'high'];
const GFX_PRESETS = {
  low: {
    id: 'low',
    label: 'LOW',
    shortLabel: 'LOW',
    dprCap: 1.0,
    bloom: false,
    bloomScale: 0,
    shadowRes: 1024,
    maxAniso: 2,
    shadowEveryNFrames: 2,
    toast: '⚡ GRAPHICS: LOW (NO BLOOM • 1024 SHADOWS • 1.0x DPR)',
  },
  medium: {
    id: 'medium',
    label: 'MEDIUM',
    shortLabel: 'MED',
    dprCap: 1.25,
    bloom: true,
    bloomScale: 0.5,
    shadowRes: 1536,
    maxAniso: 4,
    shadowEveryNFrames: 1,
    toast: '⚖️ GRAPHICS: MEDIUM (HALF-RES BLOOM • 1536 SHADOWS)',
  },
  high: {
    id: 'high',
    label: 'HIGH',
    shortLabel: 'HIGH',
    dprCap: 1.25,
    bloom: true,
    bloomScale: 1.0,
    shadowRes: 2048,
    maxAniso: 4,
    shadowEveryNFrames: 1,
    toast: '✨ GRAPHICS: HIGH (FULL BLOOM • 2048 SHADOWS)',
  },
};

function normalizeGraphicsQuality(mode) {
  if (mode === 'low' || mode === 'performance') return 'low';
  if (mode === 'high') return 'high';
  return 'medium';
}

function detectDefaultGraphicsQuality() {
  try {
    const saved = window.localStorage?.getItem(GFX_QUALITY_STORAGE_KEY);
    if (saved === 'low' || saved === 'medium' || saved === 'high' || saved === 'performance') {
      return normalizeGraphicsQuality(saved);
    }
  } catch {
    // ignore storage access issues
  }
  const coarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const smallViewport = Math.min(window.innerWidth || 1280, window.innerHeight || 800) < 640;
  const lowCores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2;
  return (coarsePointer && smallViewport) || lowCores ? 'low' : 'medium';
}

let graphicsQuality = detectDefaultGraphicsQuality();
let activeGfxPreset = GFX_PRESETS[graphicsQuality];
let postProcessingEnabled = activeGfxPreset.bloom;
let renderFrameCount = 0;

let renderer = null;
let initialDpr = 1;
let scene = null;
let camera = null;
let hemiLight = null;
let sunLight = null;
let atmosphere = null;
let composer = null;
let bloomPass = null;
let audio = null;
let worldBuilder = null;
let world = null;
let minimap = null;
let vehicleMgr = null;
let parkingLotMgr = null;
let aircraftMgr = null;
let jetpackMgr = null;
let huronRiverMgr = null;
let player = null;
let pedMgr = null;
let policeMgr = null;
let missionMgr = null;
let collectiblesMgr = null;
let weather = null;
let shopsMgr = null;
let sideHustleMgr = null;
let touchControls = null;
let startupReady = false;

function syncRendererAndComposerSize(w, h, preset) {
  if (!renderer) return;
  const safeW = Math.max(1, w || 1280);
  const safeH = Math.max(1, h || 800);
  const targetDpr = Math.min(window.devicePixelRatio || 1, preset.dprCap);
  renderer.setPixelRatio(targetDpr);
  renderer.setSize(safeW, safeH);
  if (composer) {
    if (typeof composer.setPixelRatio === 'function') composer.setPixelRatio(targetDpr);
    composer.setSize(safeW, safeH);
  }
  if (bloomPass && preset.bloom) {
    const scale = preset.bloomScale || 0.5;
    const bw = Math.max(1, Math.floor(safeW * targetDpr * scale));
    const bh = Math.max(1, Math.floor(safeH * targetDpr * scale));
    if (typeof bloomPass.setSize === 'function') {
      bloomPass.setSize(bw, bh);
    }
    if (bloomPass.resolution) {
      bloomPass.resolution.set(bw, bh);
    }
  }
}

function updateGfxQualityPill() {
  if (gfxQualityBtn) {
    gfxQualityBtn.textContent = `GFX: ${activeGfxPreset.shortLabel}`;
    gfxQualityBtn.dataset.quality = graphicsQuality;
  }
}
updateGfxQualityPill();

function setGraphicsQuality(mode, persist = true) {
  graphicsQuality = normalizeGraphicsQuality(mode);
  activeGfxPreset = GFX_PRESETS[graphicsQuality];
  postProcessingEnabled = Boolean(activeGfxPreset.bloom && composer && bloomPass);

  if (renderer) {
    renderer.shadowMap.type = graphicsQuality === 'low' && THREE.PCFShadowMap !== undefined
      ? THREE.PCFShadowMap
      : THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = activeGfxPreset.shadowEveryNFrames <= 1;
    renderer.shadowMap.needsUpdate = true;

    configurePbrAnisotropy(renderer, activeGfxPreset.maxAniso);
  }
  if (sunLight) configureSunShadows(sunLight, { quality: graphicsQuality });
  syncRendererAndComposerSize(window.innerWidth, window.innerHeight, activeGfxPreset);
  const cullScale = graphicsQuality === 'low' ? 0.78 : graphicsQuality === 'high' ? 1.15 : 0.95;
  if (vehicleMgr) vehicleMgr.cullScale = cullScale;
  if (parkingLotMgr) parkingLotMgr.cullScale = cullScale;
  if (pedMgr) pedMgr.cullScale = cullScale;
  updateGfxQualityPill();

  if (persist) {
    try {
      window.localStorage?.setItem(GFX_QUALITY_STORAGE_KEY, graphicsQuality);
    } catch {
      // ignore storage errors
    }
  }
  return graphicsQuality;
}

function cycleGraphicsQuality() {
  const idx = GFX_QUALITY_ORDER.indexOf(graphicsQuality);
  const nextMode = GFX_QUALITY_ORDER[(idx + 1) % GFX_QUALITY_ORDER.length];
  setGraphicsQuality(nextMode, true);
  audio?.playClick();
  flashTopPill(activeGfxPreset.toast);
  return nextMode;
}

if (gfxQualityBtn) {
  gfxQualityBtn.addEventListener('click', (e) => {
    e?.stopPropagation?.();
    cycleGraphicsQuality();
  });
}

// --- Persistent Audio Mute Toggle ([N] & HUD Speaker Pill) ---
const AUDIO_MUTE_STORAGE_KEY = 'gta_a2_audio_muted';
function loadSavedAudioMuted() {
  try {
    return window.localStorage?.getItem(AUDIO_MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

let savedAudioMuted = loadSavedAudioMuted();

function updateAudioMuteButton(muted) {
  if (!audioMuteBtn) return;
  audioMuteBtn.textContent = muted ? '🔇' : '🔊';
  audioMuteBtn.classList.toggle('is-muted', Boolean(muted));
  audioMuteBtn.title = muted ? 'Unmute Audio [N]' : 'Mute Audio [N]';
}
updateAudioMuteButton(savedAudioMuted);

function setAudioMuted(muted, persist = true, showFeedback = false) {
  const next = Boolean(muted);
  savedAudioMuted = next;
  audio?.setMuted(next);
  updateAudioMuteButton(next);
  if (persist) {
    try {
      window.localStorage?.setItem(AUDIO_MUTE_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // ignore storage issues
    }
  }
  if (showFeedback) {
    flashTopPill(next ? '🔇 AUDIO MUTED [N]' : '🔊 AUDIO UNMUTED [N]');
  }
  return next;
}

function toggleAudioMute(persist = true) {
  const cur = audio ? audio.muted : savedAudioMuted;
  return setAudioMuted(!cur, persist, true);
}

if (audioMuteBtn) {
  audioMuteBtn.addEventListener('click', (e) => {
    e?.stopPropagation?.();
    toggleAudioMute(true);
  });
}

function renderScene() {
  if (!renderer || !scene || !camera) return;
  renderFrameCount++;
  if (renderer.info && typeof renderer.info.reset === 'function') {
    renderer.info.reset();
  }
  if (!renderer.shadowMap.autoUpdate) {
    renderer.shadowMap.needsUpdate = (renderFrameCount % activeGfxPreset.shadowEveryNFrames) === 0;
  }
  if (postProcessingEnabled && composer && bloomPass) {
    const bp = atmosphere.getBloomParams();
    bloomPass.strength = bp.strength;
    bloomPass.threshold = bp.threshold;
    bloomPass.radius = bp.radius;
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

window.addEventListener('resize', () => {
  if (!camera) return;
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  syncRendererAndComposerSize(w, h, activeGfxPreset);
});

const onCrime = (heat, reason, opts) => policeMgr?.reportCrime(player, heat, reason, opts);

// --- Input & Camera Modes ---
const input = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  attack: false,
  lookLeft: false,
  lookRight: false,
  lookBack: false,
  keyW: false,
  keyS: false,
  arrowUp: false,
  arrowDown: false,
  pitchDown: false,
};

const CAMERA_MODES = ['DYNAMIC CHASE CAM', 'LOW ACTION CAM', 'HOOD DRIVER CAM'];
let cameraModeIdx = 0;
let vehLookOffset = 0;
let mouseOrbitHoldTimer = 0;

let gameStarted = false;
let mapOpen = false;
let mapStatsOpen = false;
let mapSafehousesOpen = false;
let safehouseWaypoint = null;
let shopOpen = false;
let shopStatsView = false;
let activeShopVenue = null;
let photoMode = false;
const photoTarget = new THREE.Vector3();
const photoTargetGoal = new THREE.Vector3();
let photoYaw = 0;
let photoYawGoal = 0;
let photoPitch = 0.28;
let photoPitchGoal = 0.28;
let photoDist = 14;
let photoDistGoal = 14;
let photoDragActive = false;
let photoDragLastX = 0;
let photoDragLastY = 0;
let photoTouchId = null;
let photoSavedCam = null;
let activeStuntCam = null;
let lastMissionCount = 0;
let lastPackageCount = 0;
let respawnLockTimer = 0;
let cameraYaw = 0;
let cameraPitch = 0.32;
let camYawTarget = 0;
let camPitchTarget = 0.32;
let onFootFreeLookTimer = 0;
let lookDragActive = false;
let lookDragButton = -1;
let lookDragMoved = false;
let lookDragLastX = 0;
let lookDragLastY = 0;
let lastDistrict = '';
let districtFadeTimer = 4;

const ON_FOOT_PITCH_MIN = 0.12;
const ON_FOOT_PITCH_MAX = 0.78;

function applyFreeLookDelta(dx, dy, yawSens = 0.0042, pitchSens = 0.0028) {
  camYawTarget -= dx * yawSens;
  camPitchTarget = Math.max(ON_FOOT_PITCH_MIN, Math.min(ON_FOOT_PITCH_MAX, camPitchTarget + dy * pitchSens));
  onFootFreeLookTimer = 3.0;
}

function releaseCameraLook() {
  lookDragActive = false;
  lookDragButton = -1;
  lookDragMoved = false;
  input.attack = false;
  if (document.pointerLockElement) {
    document.exitPointerLock?.();
  }
}

function clearMovementInputs() {
  input.forward = input.backward = input.left = input.right = false;
  input.keyW = input.keyS = input.arrowUp = input.arrowDown = input.pitchDown = false;
  input.sprint = input.jump = input.attack = false;
  input.lookLeft = input.lookRight = input.lookBack = false;
}

function enterPhotoMode() {
  if (!gameStarted || mapOpen || shopOpen || photoMode || !camera || !player) return false;
  photoMode = true;
  releaseCameraLook();
  clearMovementInputs();
  audio?.setPhotoModePaused?.(true);

  photoSavedCam = {
    pos: camera.position.clone(),
    look: camCurrentLook.clone(),
    fov: camera.fov,
    up: camera.up ? camera.up.clone() : new THREE.Vector3(0, 1, 0),
  };

  const anchor = player.inAircraft || player.inVehicle || player;
  const anchorY = (anchor.y || 0) + (player.inAircraft ? 1.8 : player.inVehicle ? 1.5 : 1.6);
  photoTarget.set(anchor.x, anchorY, anchor.z);
  photoTargetGoal.copy(photoTarget);

  const dx = camera.position.x - photoTarget.x;
  const dy = camera.position.y - photoTarget.y;
  const dz = camera.position.z - photoTarget.z;
  const horiz = Math.max(0.5, Math.hypot(dx, dz));
  photoDist = Math.max(3.5, Math.min(85, Math.hypot(dx, dy, dz)));
  photoDistGoal = photoDist;
  photoYaw = Math.atan2(dx, dz);
  photoYawGoal = photoYaw;
  photoPitch = Math.max(-0.22, Math.min(1.28, Math.atan2(dy, horiz)));
  photoPitchGoal = photoPitch;

  hud?.classList.add('hidden');
  toastFeed?.classList.add('hidden');
  photoModeHint?.classList.remove('hidden');
  touchControls?.sync({ visible: false, inVehicle: false, hasActiveTask: false, hasJetpack: false });
  return true;
}

function exitPhotoMode() {
  if (!photoMode) return false;
  photoMode = false;
  photoDragActive = false;
  photoTouchId = null;
  clearMovementInputs();
  releaseCameraLook();

  if (photoSavedCam && camera) {
    camera.position.copy(photoSavedCam.pos);
    camCurrentPos.copy(photoSavedCam.pos);
    camCurrentLook.copy(photoSavedCam.look);
    camera.fov = photoSavedCam.fov;
    if (camera.up && photoSavedCam.up) camera.up.copy(photoSavedCam.up);
    camera.updateProjectionMatrix();
    camera.lookAt(camCurrentLook);
  }
  photoSavedCam = null;

  photoModeHint?.classList.add('hidden');
  hud?.classList.remove('hidden');
  toastFeed?.classList.remove('hidden');
  touchControls?.sync({
    visible: gameStarted && !mapOpen && !shopOpen,
    inVehicle: Boolean(player?.inVehicle || player?.inAircraft),
    hasActiveTask: Boolean(missionMgr?.active || sideHustleMgr?.active || player?.isTubing),
    hasJetpack: Boolean(player?.hasJetpack),
  });
  audio?.setPhotoModePaused?.(false);
  return true;
}

function togglePhotoMode() {
  return photoMode ? exitPhotoMode() : enterPhotoMode();
}

function updatePhotoModeCamera(dt) {
  const speed = Math.max(14, photoDist * 1.35) * (input.sprint ? 2.1 : 1.0);
  const fwd = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
  const strafe = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const vert = (input.jump || input.lookRight ? 1 : 0) - (input.pitchDown || input.lookLeft ? 1 : 0);

  if (fwd !== 0 || strafe !== 0 || vert !== 0) {
    // Camera looks from (sin(photoYaw), cos(photoYaw)) toward photoTarget, so forward is (-sin, -cos)
    const fx = -Math.sin(photoYawGoal);
    const fz = -Math.cos(photoYawGoal);
    const rx = Math.cos(photoYawGoal);
    const rz = -Math.sin(photoYawGoal);
    photoTargetGoal.x += (fx * fwd + rx * strafe) * speed * dt;
    photoTargetGoal.z += (fz * fwd + rz * strafe) * speed * dt;
    photoTargetGoal.y += vert * speed * 0.65 * dt;

    photoTargetGoal.x = Math.max(WORLD_BOUNDS.minX + 10, Math.min(WORLD_BOUNDS.maxX - 10, photoTargetGoal.x));
    photoTargetGoal.z = Math.max(WORLD_BOUNDS.minZ + 10, Math.min(WORLD_BOUNDS.maxZ - 10, photoTargetGoal.z));
    const groundY = getSurfaceElevation(photoTargetGoal.x, photoTargetGoal.z);
    photoTargetGoal.y = Math.max(groundY + 0.6, Math.min(185, photoTargetGoal.y));
  }

  const smooth = Math.min(1, 12 * dt);
  photoTarget.x += (photoTargetGoal.x - photoTarget.x) * smooth;
  photoTarget.y += (photoTargetGoal.y - photoTarget.y) * smooth;
  photoTarget.z += (photoTargetGoal.z - photoTarget.z) * smooth;
  photoYaw += (photoYawGoal - photoYaw) * smooth;
  photoPitch += (photoPitchGoal - photoPitch) * smooth;
  photoDist += (photoDistGoal - photoDist) * smooth;

  const cosP = Math.cos(photoPitch);
  const cx = photoTarget.x + Math.sin(photoYaw) * cosP * photoDist;
  const cz = photoTarget.z + Math.cos(photoYaw) * cosP * photoDist;
  const rawCy = photoTarget.y + Math.sin(photoPitch) * photoDist;
  const floorY = Math.max(
    getSurfaceElevation(cx, cz),
    Math.abs(cz - RIVER_Z) < RIVER_HALF_WIDTH + 2 ? RIVER_WATER_Y + 0.25 : -10
  );
  const cy = Math.max(floorY + 0.65, rawCy);

  if (camera.up) camera.up.set(0, 1, 0);
  camera.position.set(cx, cy, cz);
  camera.lookAt(photoTarget);
  atmosphere.update(cx, cz, 0, cy, photoTarget.x, photoTarget.z);
}

if (photoModeHint) {
  photoModeHint.addEventListener('click', (e) => {
    e?.stopPropagation?.();
    if (photoMode) exitPhotoMode();
  });
}

function renderStatsPanel(targetEl, { inShop = false } = {}) {
  if (!targetEl || !shopsMgr) return;
  const snap = shopsMgr.getStatsSnapshot({
    totalMissions: MISSION_DEFS.length,
    totalJetpacks: JETPACK_SPAWNS.length,
  });
  const s = snap.stats;
  const t = snap.totals;
  const unlockedCount = snap.achievements.filter((a) => a.unlocked).length;

  targetEl.innerHTML = '';
  targetEl.classList.toggle('in-shop', inShop);

  const kpiHeader = document.createElement('div');
  kpiHeader.className = 'stats-section-title';
  kpiHeader.textContent = 'LIFETIME ANN ARBOR STATS';
  targetEl.appendChild(kpiHeader);

  const kpiGrid = document.createElement('div');
  kpiGrid.className = 'stats-kpi-grid';
  const kpis = [
    ['TOP SPEED', `${s.topSpeedMph} MPH`],
    ['TOTAL AIRTIME', `${s.totalAirtimeSec.toFixed(1)}s`],
    ['BEST STUNT COMBO', s.bestStuntCombo > 0 ? `x${s.bestStuntCombo}` : '—'],
    ['MISSIONS CLEARED', `${s.missionsCleared} / ${t.missions}`],
    ['HIDDEN PACKAGES', `${s.packagesFound} / ${t.packages}`],
    ['UNIQUE STUNTS', `${s.stuntsFound} / ${t.stunts}`],
    ['JETPACKS FOUND', `${s.jetpacksFound} / ${t.jetpacks}`],
    ['LONGEST CHASE', `${s.longestPoliceChaseSec}s`],
    ['TOTAL CASH EARNED', `$${s.totalCashEarned.toLocaleString()}`],
  ];
  for (const [label, val] of kpis) {
    const card = document.createElement('div');
    card.className = 'stat-kpi-card';
    const lEl = document.createElement('div');
    lEl.className = 'stat-kpi-label';
    lEl.textContent = label;
    const vEl = document.createElement('div');
    vEl.className = 'stat-kpi-val';
    vEl.textContent = val;
    card.append(lEl, vEl);
    kpiGrid.appendChild(card);
  }
  targetEl.appendChild(kpiGrid);

  const achHeader = document.createElement('div');
  achHeader.className = 'stats-section-title';
  achHeader.textContent = `ACHIEVEMENTS (${unlockedCount} / ${snap.achievements.length})`;
  targetEl.appendChild(achHeader);

  const achGrid = document.createElement('div');
  achGrid.className = 'achievements-grid';
  for (const a of snap.achievements) {
    const card = document.createElement('div');
    card.className = `achievement-card${a.unlocked ? ' unlocked' : ''}`;
    const icon = document.createElement('span');
    icon.className = 'achievement-icon';
    icon.textContent = a.icon;
    const body = document.createElement('div');
    body.className = 'achievement-body';
    const title = document.createElement('div');
    title.className = 'achievement-title';
    title.textContent = a.title;
    const desc = document.createElement('div');
    desc.className = 'achievement-desc';
    desc.textContent = a.desc;
    body.append(title, desc);
    const badge = document.createElement('span');
    badge.className = 'achievement-badge';
    badge.textContent = a.unlocked ? 'UNLOCKED' : a.progress;
    card.append(icon, body, badge);
    achGrid.appendChild(card);
  }
  targetEl.appendChild(achGrid);
}

function closeShopModal() {
  shopOpen = false;
  shopStatsView = false;
  activeShopVenue = null;
  shopModal.classList.add('hidden');
}

function renderShopModal() {
  const venue = activeShopVenue;
  if (!venue) return;

  shopTitleEl.textContent = venue.name.toUpperCase();
  shopSubtitleEl.textContent = venue.subtitle;
  shopCashPillEl.textContent = `$${Math.floor(player.cash).toLocaleString()}`;
  shopItemsListEl.innerHTML = '';

  const addRow = (title, desc, btnLabel, onClick, { disabled = false, styleClass = '', swatchHex = null } = {}) => {
    const row = document.createElement('div');
    row.className = 'shop-item-row';

    const info = document.createElement('div');
    info.className = 'shop-item-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'shop-item-title';
    if (swatchHex !== null) {
      const sw = document.createElement('span');
      sw.className = 'shop-color-swatch';
      sw.style.background = `#${swatchHex.toString(16).padStart(6, '0')}`;
      titleEl.appendChild(sw);
    }
    const textSpan = document.createElement('span');
    textSpan.textContent = title;
    titleEl.appendChild(textSpan);

    const descEl = document.createElement('div');
    descEl.className = 'shop-item-desc';
    descEl.textContent = desc;

    info.append(titleEl, descEl);

    const btn = document.createElement('button');
    btn.className = `shop-action-btn ${styleClass}`.trim();
    btn.textContent = btnLabel;
    btn.disabled = disabled;
    btn.addEventListener('click', () => {
      onClick();
      shopsMgr.saveGame(player, true);
      renderShopModal();
    });

    row.append(info, btn);
    shopItemsListEl.appendChild(row);
  };

  if (venue.kind === 'food') {
    shopBadgeEl.textContent = 'ANN ARBOR DINING & HEALTH';
    for (const item of venue.items) {
      const alreadyMaxed =
        (item.action === 'max_hp_125' && player.maxHealth >= 125 && player.health >= player.maxHealth) ||
        (item.action === 'sprint_buff' && player.sprintMult >= 1.14 && player.health >= player.maxHealth);
      const canAfford = player.cash >= item.cost;

      addRow(
        item.name,
        item.desc,
        alreadyMaxed ? 'ACTIVE' : `BUY $${item.cost}`,
        () => {
          player.cash -= item.cost;
          if (item.action === 'max_hp_125') player.maxHealth = 125;
          if (item.action === 'sprint_buff') player.sprintMult = 1.15;
          if (item.action === 'heal_and_armor') player.armor = Math.min(100, player.armor + 60);
          player.health = player.maxHealth;
          audio.playCash();
          showToast(`Ordered ${item.name}! Health restored.`, 'cash');
        },
        { disabled: !canAfford || alreadyMaxed, styleClass: alreadyMaxed ? 'owned' : '' }
      );
    }
  } else if (venue.kind === 'outfits') {
    shopBadgeEl.textContent = 'WOLVERINE WARDROBE & TACTICAL';
    for (const out of PLAYER_OUTFITS) {
      const owned = player.unlockedOutfits.has(out.id);
      const equipped = player.equippedOutfit === out.id;
      const canAfford = player.cash >= out.cost;
      const label = equipped ? 'EQUIPPED' : owned ? 'WEAR' : `BUY $${out.cost}`;

      addRow(
        out.name,
        out.desc,
        label,
        () => {
          if (!owned) player.cash -= out.cost;
          player.applyOutfit(out.id);
          audio.playCash();
          showToast(`Wearing ${out.name}!`, 'cash');
        },
        { disabled: equipped || (!owned && !canAfford), styleClass: owned ? 'owned' : '' }
      );
    }

    // Body Armor & Universal Ammo Refill at M-Den Backroom Counter!
    addRow(
      'Campus Kevlar Body Armor',
      'Fills your Armor bar to 100%',
      player.armor >= 100 ? 'FULL' : 'BUY $250',
      () => {
        player.cash -= 250;
        player.armor = 100;
        audio.playCash();
        showToast('Body Armor restored to 100%!', 'cash');
      },
      { disabled: player.armor >= 100 || player.cash < 250 }
    );

    const anyGunUnlocked = player.weapons.some((w) => w.unlocked && !w.infinite);
    addRow(
      'Smuggler Ammo Resupply Crate',
      anyGunUnlocked ? 'Adds a full ammo pack to every firearm you have discovered' : 'Discover a firearm in Ann Arbor first!',
      'BUY $400',
      () => {
        player.cash -= 400;
        for (const w of player.weapons) {
          if (w.unlocked && !w.infinite) w.ammo += w.pickupAmmo;
        }
        audio.playCash();
        showToast('Restocked ammo for all unlocked firearms!', 'cash');
      },
      { disabled: !anyGunUnlocked || player.cash < 400 }
    );
  } else if (venue.kind === 'garage') {
    shopBadgeEl.textContent = 'CUSTOM PERFORMANCE & PAINT SHOP';
    const v = player.inVehicle;
    if (!v || v.isPolice) {
      addRow(
        'Bring a Civilian or Custom Ride',
        v?.isPolice ? "Maize 'n' Spray won't customize stolen AAPD police units!" : 'Drive a vehicle onto the blue Maize n Spray pad to customize it.',
        'UNAVAILABLE',
        () => {},
        { disabled: true }
      );
      return;
    }

    const needsFix = v.hp < v.maxHp || player.wantedLevel > 0;
    addRow(
      'Full Repair & Clear Wanted Stars',
      `Restores ${v.spec.name} integrity to 100% and drops AAPD pursuit`,
      needsFix ? 'REPAIR $200' : 'PRISTINE',
      () => {
        player.cash -= 200;
        v.hp = v.maxHp;
        policeMgr.clearWanted(player, true);
        audio.playCash();
        showToast('Ride repaired & Wanted Stars cleared!', 'cash');
      },
      { disabled: !needsFix || player.cash < 200 }
    );

    addRow(
      'Michigan Winged-Helmet Racing Livery',
      'Adds 3D Maize & Blue winged hood flares and roof racing spine',
      v.hasWingedLivery ? 'INSTALLED' : 'INSTALL $600',
      () => {
        player.cash -= 600;
        vehicleMgr.applyWingedLivery(v);
        audio.playCash();
        showToast('Installed Winged-Helmet Racing Livery!', 'cash');
      },
      { disabled: v.hasWingedLivery || player.cash < 600, styleClass: v.hasWingedLivery ? 'owned' : '' }
    );

    addRow(
      'Stage-2 Twin-Turbo & Super-NOS',
      '+18% Top Speed, +25% Acceleration & 2x faster Nitro recharge',
      v.turboLevel ? 'INSTALLED' : 'INSTALL $1,500',
      () => {
        player.cash -= 1500;
        vehicleMgr.applyTurboUpgrade(v);
        audio.playCash();
        showToast('Installed Stage-2 Twin-Turbo & Super-NOS!', 'cash');
      },
      { disabled: Boolean(v.turboLevel) || player.cash < 1500, styleClass: v.turboLevel ? 'owned' : '' }
    );

    addRow(
      'Heavy Reinforced Chassis Armor',
      'Doubles vehicle durability (2.0x Max HP) and repairs body',
      v.armorLevel ? 'INSTALLED' : 'INSTALL $1,200',
      () => {
        player.cash -= 1200;
        vehicleMgr.applyHeavyArmorUpgrade(v);
        audio.playCash();
        showToast('Installed Reinforced Chassis Armor!', 'cash');
      },
      { disabled: Boolean(v.armorLevel) || player.cash < 1200, styleClass: v.armorLevel ? 'owned' : '' }
    );

    // Custom Michigan License Plate ($150) — presets + short custom text!
    if (v.plateMesh) {
      const plateCost = 150;
      const plateRow = document.createElement('div');
      plateRow.className = 'shop-item-row plate-editor-row';

      const plateInfo = document.createElement('div');
      plateInfo.className = 'shop-item-info';
      const plateTitle = document.createElement('div');
      plateTitle.className = 'shop-item-title';
      plateTitle.textContent = `Custom Michigan License Plate (Current: ${v.customPlate || 'A2 • UM'})`;
      const plateDesc = document.createElement('div');
      plateDesc.className = 'shop-item-desc';
      plateDesc.textContent = 'Pick a Wolverine preset or enter up to 8 characters rendered on your rear plate ($150)';
      plateInfo.append(plateTitle, plateDesc);

      const controls = document.createElement('div');
      controls.className = 'plate-controls-wrap';

      const applyPlate = (rawText) => {
        const clean = sanitizeLicensePlateText(rawText);
        if (v.customPlate === clean) return;
        if (player.cash < plateCost) {
          showToast(`Need $${plateCost} for custom Michigan plates!`, 'police');
          return;
        }
        player.cash -= plateCost;
        vehicleMgr.setLicensePlate(v, clean);
        audio.playCash();
        showToast(`Mounted custom plate [${clean}]!`, 'cash');
        shopsMgr.saveGame(player, true);
        renderShopModal();
      };

      for (const preset of LICENSE_PLATE_PRESETS) {
        const pBtn = document.createElement('button');
        pBtn.type = 'button';
        pBtn.className = `plate-preset-btn${v.customPlate === preset ? ' active' : ''}`;
        pBtn.textContent = preset;
        pBtn.disabled = v.customPlate === preset || player.cash < plateCost;
        pBtn.addEventListener('click', () => applyPlate(preset));
        controls.appendChild(pBtn);
      }

      const inputGroup = document.createElement('div');
      inputGroup.className = 'plate-input-group';
      const plateInput = document.createElement('input');
      plateInput.type = 'text';
      plateInput.className = 'plate-text-input';
      plateInput.maxLength = 8;
      plateInput.placeholder = 'CUSTOM';
      plateInput.value = v.customPlate || '';
      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = 'shop-action-btn';
      applyBtn.textContent = `PLATE $${plateCost}`;
      applyBtn.disabled = player.cash < plateCost;
      applyBtn.addEventListener('click', () => applyPlate(plateInput.value));
      plateInput.addEventListener('keydown', (ev) => {
        if (ev.code === 'Enter') {
          ev.preventDefault();
          applyPlate(plateInput.value);
        }
      });
      inputGroup.append(plateInput, applyBtn);
      controls.appendChild(inputGroup);

      plateRow.append(plateInfo, controls);
      shopItemsListEl.appendChild(plateRow);
    }

    for (const paint of CUSTOM_PAINTS) {
      const sameColor = v.customColor === paint.hex;
      addRow(
        `Metallic Clearcoat: ${paint.name}`,
        'Factory-baked high-gloss clearcoat respray (also clears Wanted Level)',
        sameColor ? 'APPLIED' : `SPRAY $${paint.cost}`,
        () => {
          player.cash -= paint.cost;
          vehicleMgr.resprayVehicle(v, paint.hex);
          policeMgr.clearWanted(player, true);
          audio.playCash();
          showToast(`Resprayed in ${paint.name}!`, 'cash');
        },
        { disabled: sameColor || player.cash < paint.cost, swatchHex: paint.hex, styleClass: sameColor ? 'owned' : '' }
      );
    }
  } else if (venue.kind === 'safehouse') {
    const owned = shopsMgr.ownedSafehouses.has(venue.id);
    shopBadgeEl.textContent = owned ? 'OWNED SAFEHOUSE & GARAGE' : 'ANN ARBOR REAL ESTATE FOR SALE';

    if (!owned) {
      addRow(
        `Purchase ${venue.name}`,
        'Unlocks permanent safehouse suite, free health/armor rest, fast travel, wardrobe & personal persistent car garage!',
        `BUY $${venue.cost.toLocaleString()}`,
        () => {
          player.cash -= venue.cost;
          shopsMgr.ownedSafehouses.add(venue.id);
          shopsMgr.refreshSafehouseMarkerColors();
          audio.playMissionPassed();
          showBanner('PROPERTY ACQUIRED!', venue.name.toUpperCase(), 'gold', 3.0);
        },
        { disabled: player.cash < venue.cost }
      );
      return;
    }

    if (shopStatsView) {
      shopBadgeEl.textContent = 'SAFEHOUSE STATS & ACHIEVEMENTS';
      addRow(
        'Return to Safehouse Menu',
        'Rest, fast travel, garage & save controls',
        '← BACK',
        () => {
          shopStatsView = false;
          audio.playClick();
        },
        { styleClass: 'owned' }
      );
      const statsWrap = document.createElement('div');
      statsWrap.className = 'stats-panel in-shop';
      renderStatsPanel(statsWrap, { inShop: true });
      shopItemsListEl.appendChild(statsWrap);
      return;
    }

    addRow(
      'Rest & Recover in Suite',
      'Restores Full Health & 100% Body Armor',
      'REST (FREE)',
      () => {
        player.health = player.maxHealth;
        player.armor = 100;
        audio.playCash();
        showToast('Rested at Safehouse — Health & Armor full!', 'cash');
      },
      { styleClass: 'owned' }
    );

    // Fast Travel Taxi ($50) between owned safehouses
    const fastTravelTargets = shopsMgr.getOwnedSafehouses(venue.id);
    const ftDivider = document.createElement('div');
    ftDivider.className = 'shop-section-divider';
    ftDivider.textContent = `FAST TRAVEL TAXI ($${FAST_TRAVEL_FEE})`;
    shopItemsListEl.appendChild(ftDivider);

    if (fastTravelTargets.length === 0) {
      addRow(
        'Safehouse Fast Travel Locked',
        'Purchase another Ann Arbor safehouse (marked amber on [M] Map) to unlock instant $50 taxi rides between properties',
        'BUY MORE',
        () => {},
        { disabled: true }
      );
    } else {
      for (const dest of fastTravelTargets) {
        const distM = Math.round(Math.hypot(dest.x - venue.x, dest.z - venue.z));
        const canAfford = player.cash >= FAST_TRAVEL_FEE;
        addRow(
          `Taxi to ${dest.name}`,
          `${dest.subtitle.split('•')[0].trim()} • ${distM}m away — drops you cleanly at the front apron`,
          `TAXI $${FAST_TRAVEL_FEE}`,
          () => {
            if (!shopsMgr.canFastTravel(player, dest.id)) return;
            player.cash -= FAST_TRAVEL_FEE;
            audio.playCash();
            audio.playDoor();
            closeShopModal();
            runRespawnFade(() => {
              shopsMgr.executeFastTravelTeleport(player, dest);
              shopsMgr.saveGame(player, true);
              showToast(`Fast traveled to ${dest.name} (-$${FAST_TRAVEL_FEE})!`, 'cash');
            }, { delayMs: 0, fadeMs: 360, holdMs: 220 });
          },
          { disabled: !canAfford }
        );
      }
    }

    const utilDivider = document.createElement('div');
    utilDivider.className = 'shop-section-divider';
    utilDivider.textContent = 'GARAGE, STATS & SAVE DATA';
    shopItemsListEl.appendChild(utilDivider);

    addRow(
      'Stats & Achievements',
      'Inspect lifetime top speed, airtime, stunt combos, collectibles & unlocked Ann Arbor achievements',
      'VIEW STATS',
      () => {
        shopStatsView = true;
        audio.playClick();
      },
      { styleClass: 'owned' }
    );

    if (venue.garageSpot) {
      const candidateCar = player.inVehicle || vehicleMgr.findNearestJackableVehicle(player.x, player.z, 18);
      const savedInfo = shopsMgr.savedGarageCars[venue.id];
      addRow(
        'Store Current / Nearby Vehicle in Personal Garage',
        candidateCar
          ? `Park & permanently save ${candidateCar.spec.name} (including custom paint, livery & turbo) in this garage`
          : 'Park any vehicle near your safehouse or carport to store it!',
        candidateCar ? 'STORE RIDE' : 'NO CAR NEARBY',
        () => {
          if (shopsMgr.storeVehicleInGarage(venue, candidateCar)) {
            audio.playCash();
            showToast(`Saved ${candidateCar.spec.name} in ${venue.name} Garage!`, 'cash');
          }
        },
        { disabled: !candidateCar || candidateCar.isPolice }
      );

      if (savedInfo) {
        addRow(
          `Summon Saved Garage Ride: ${savedInfo.name}`,
          'Delivers a fresh copy of your saved custom vehicle to the carport outside',
          'SPAWN CAR',
          () => {
            shopsMgr.respawnSavedGarageVehicles();
            audio.playDoor();
            showToast(`${savedInfo.name} waiting in your carport!`, 'cash');
          },
          { styleClass: 'owned' }
        );
      }
    }

    addRow(
      'Save Progress to Browser (localStorage)',
      'Saves cash, weapons, outfits, missions, hidden packages, stunts & garage vehicles',
      'SAVE GAME',
      () => {
        shopsMgr.saveGame(player, false);
      },
      { styleClass: 'owned' }
    );

    addRow(
      'Erase Saved Browser Data',
      'Clears localStorage save slot if you want to start fresh next reload',
      'CLEAR SAVE',
      () => {
        shopsMgr.resetSavedGame();
      },
      { styleClass: 'danger-btn' }
    );
  }
}

function tryOpenNearbyVenue() {
  if (!gameStarted || mapOpen || photoMode) return;
  if (shopOpen) {
    closeShopModal();
    return;
  }
  if (player.isTubing && huronRiverMgr) {
    huronRiverMgr.stopTubing(player);
    return;
  }
  const venue = shopsMgr.getNearbyVenue(player);
  if (!venue) {
    if (!player.inVehicle && !player.inAircraft && huronRiverMgr?.isNearTubeRack(player.x, player.z, 6.8)) {
      huronRiverMgr.startTubing(player);
      return;
    }
    showToast('Stand or park in a glowing Shop, Safehouse, Argo Tube Rack, or Maize n Spray ring to interact [G].');
    return;
  }
  activeShopVenue = venue;
  shopOpen = true;
  releaseCameraLook();
  renderShopModal();
  shopModal.classList.remove('hidden');
  audio.playClick();
}

function refreshFullMap() {
  if (!mapOpen) return;
  mapZoomResetBtn.textContent = `${Math.round(minimap.zoom * 100)}%`;
  minimap.renderFullMap(collectMapState());
}

function setMapTab(tab) {
  mapStatsOpen = tab === 'stats';
  mapSafehousesOpen = tab === 'safehouses';
  const showMap = tab === 'map';

  mapCanvasWrap?.classList.toggle('hidden', !showMap);
  mapFooterBar?.classList.toggle('hidden', !showMap);
  mapStatsPanel?.classList.toggle('hidden', !mapStatsOpen);
  mapSafehousesPanel?.classList.toggle('hidden', !mapSafehousesOpen);

  if (mapStatsTabBtn) {
    mapStatsTabBtn.classList.toggle('active', mapStatsOpen);
    mapStatsTabBtn.textContent = mapStatsOpen ? 'BACK TO MAP' : 'STATS & ACHIEVEMENTS';
  }
  if (mapSafehousesTabBtn) {
    mapSafehousesTabBtn.classList.toggle('active', mapSafehousesOpen);
    mapSafehousesTabBtn.textContent = mapSafehousesOpen ? 'BACK TO MAP' : 'SAFEHOUSES';
  }

  if (mapStatsOpen) {
    renderStatsPanel(mapStatsPanel, { inShop: false });
  } else if (mapSafehousesOpen) {
    renderSafehousesPanel();
  } else if (mapOpen) {
    refreshFullMap();
  }
}

function setMapStatsTab(open) {
  setMapTab(open ? 'stats' : 'map');
}

function focusSafehouseOnMap(venue) {
  safehouseWaypoint = { x: venue.x, z: venue.z, id: venue.id, name: venue.name };
  setMapTab('map');
  minimap.focusWorldPoint(venue.x, venue.z, 2.6);
  refreshFullMap();
  showToast(`GPS waypoint set: ${venue.name}`, 'info');
}

function renderSafehousesPanel() {
  if (!mapSafehousesPanel) return;
  mapSafehousesPanel.innerHTML = '';

  const safehouses = VENUES.filter((v) => v.kind === 'safehouse');
  const ownedCount = safehouses.filter((v) => shopsMgr.ownedSafehouses.has(v.id)).length;

  const header = document.createElement('div');
  header.className = 'safehouses-header-row';
  const title = document.createElement('div');
  title.className = 'stats-section-title';
  title.textContent = `ANN ARBOR SAFEHOUSES (${ownedCount} / ${safehouses.length} OWNED)`;
  header.appendChild(title);
  if (safehouseWaypoint) {
    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'map-pill';
    clearBtn.textContent = 'CLEAR WAYPOINT';
    clearBtn.addEventListener('click', () => {
      safehouseWaypoint = null;
      audio?.playClick();
      renderSafehousesPanel();
    });
    header.appendChild(clearBtn);
  }
  mapSafehousesPanel.appendChild(header);

  const grid = document.createElement('div');
  grid.className = 'safehouses-grid';

  for (const v of safehouses) {
    const owned = shopsMgr.ownedSafehouses.has(v.id);
    const distM = Math.round(Math.hypot(v.x - player.x, v.z - player.z));
    const savedCar = shopsMgr.savedGarageCars?.[v.id] || null;
    const savedCarName = savedCar
      ? VEHICLE_TYPES[savedCar.typeId]?.name || savedCar.typeId
      : null;

    const card = document.createElement('div');
    card.className = `safehouse-card${owned ? ' is-owned' : ''}`;
    card.addEventListener('click', () => {
      audio?.playClick();
      focusSafehouseOnMap(v);
    });

    const top = document.createElement('div');
    top.className = 'safehouse-card-top';

    const nameWrap = document.createElement('div');
    const nameEl = document.createElement('div');
    nameEl.className = 'safehouse-name';
    nameEl.textContent = v.name;
    const subEl = document.createElement('div');
    subEl.className = 'safehouse-subtitle';
    subEl.textContent = v.subtitle || '';
    nameWrap.appendChild(nameEl);
    nameWrap.appendChild(subEl);

    const badge = document.createElement('span');
    badge.className = `safehouse-badge ${owned ? 'owned' : 'for-sale'}`;
    badge.textContent = owned ? 'OWNED' : `FOR SALE — $${v.cost.toLocaleString()}`;

    top.appendChild(nameWrap);
    top.appendChild(badge);
    card.appendChild(top);

    const meta = document.createElement('div');
    meta.className = 'safehouse-meta';

    const distTag = document.createElement('span');
    distTag.className = 'safehouse-meta-tag';
    distTag.textContent = `${distM}m away`;
    meta.appendChild(distTag);

    const garageTag = document.createElement('span');
    garageTag.className = `safehouse-meta-tag${savedCarName ? ' has-car' : ''}`;
    if (!v.garageSpot) {
      garageTag.textContent = 'No Garage';
    } else if (savedCarName) {
      garageTag.textContent = `Garage: ${savedCarName}`;
    } else {
      garageTag.textContent = 'Personal Garage (Empty)';
    }
    meta.appendChild(garageTag);
    card.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'safehouse-actions';

    if (owned) {
      const ftBtn = document.createElement('button');
      ftBtn.type = 'button';
      ftBtn.className = 'safehouse-action-btn fast-travel';
      ftBtn.textContent = `FAST TRAVEL ($${FAST_TRAVEL_FEE})`;
      ftBtn.disabled = player.cash < FAST_TRAVEL_FEE;
      ftBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!shopsMgr.canFastTravel(player, v.id)) {
          showToast(`Need $${FAST_TRAVEL_FEE} to fast travel!`, 'warn');
          return;
        }
        player.cash -= FAST_TRAVEL_FEE;
        audio.playCash();
        audio.playDoor();
        mapOpen = false;
        setMapTab('map');
        mapModal.classList.add('hidden');
        runRespawnFade(() => {
          shopsMgr.executeFastTravelTeleport(player, v);
          shopsMgr.saveGame(player, true);
          showToast(`Fast traveled to ${v.name} (-$${FAST_TRAVEL_FEE})!`, 'cash');
        }, { delayMs: 0, fadeMs: 360, holdMs: 220 });
      });
      actions.appendChild(ftBtn);
    } else {
      const wpBtn = document.createElement('button');
      wpBtn.type = 'button';
      wpBtn.className = 'safehouse-action-btn waypoint';
      wpBtn.textContent = 'SET WAYPOINT';
      wpBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        audio?.playClick();
        focusSafehouseOnMap(v);
      });
      actions.appendChild(wpBtn);
    }

    const focusBtn = document.createElement('button');
    focusBtn.type = 'button';
    focusBtn.className = 'safehouse-action-btn';
    focusBtn.textContent = 'VIEW ON MAP';
    focusBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      audio?.playClick();
      focusSafehouseOnMap(v);
    });
    actions.appendChild(focusBtn);

    card.appendChild(actions);
    grid.appendChild(card);
  }

  mapSafehousesPanel.appendChild(grid);
}

if (mapStatsTabBtn) {
  mapStatsTabBtn.addEventListener('click', () => {
    audio?.playClick();
    setMapTab(mapStatsOpen ? 'map' : 'stats');
  });
}

if (mapSafehousesTabBtn) {
  mapSafehousesTabBtn.addEventListener('click', () => {
    audio?.playClick();
    setMapTab(mapSafehousesOpen ? 'map' : 'safehouses');
  });
}

function toggleFullMap() {
  if (!gameStarted || photoMode) return;
  if (shopOpen) closeShopModal();
  mapOpen = !mapOpen;
  mapModal.classList.toggle('hidden', !mapOpen);
  if (mapOpen) {
    setMapStatsTab(false);
    releaseCameraLook();
    refreshFullMap();
  } else {
    setMapStatsTab(false);
  }
}

function getCanvasLogicalPos(e) {
  const rect = fullMapCanvas.getBoundingClientRect();
  const w = rect.width || minimap.viewW;
  const h = rect.height || minimap.viewH;
  return {
    x: (e.clientX - rect.left) * (minimap.viewW / w),
    y: (e.clientY - rect.top) * (minimap.viewH / h),
    scaleX: minimap.viewW / w,
    scaleY: minimap.viewH / h,
  };
}

let mapDragging = false;
let mapDragMoved = false;
let mapDragLastX = 0;
let mapDragLastY = 0;

fullMapCanvas.addEventListener('wheel', (e) => {
  if (!mapOpen) return;
  e.preventDefault();
  const pos = getCanvasLogicalPos(e);
  minimap.zoomAt(e.deltaY < 0 ? 1.22 : 1 / 1.22, pos.x, pos.y);
  refreshFullMap();
}, { passive: false });

fullMapCanvas.addEventListener('mousedown', (e) => {
  if (!mapOpen || e.button !== 0) return;
  mapDragging = true;
  mapDragMoved = false;
  mapDragLastX = e.clientX;
  mapDragLastY = e.clientY;
});

window.addEventListener('mouseup', () => {
  mapDragging = false;
});

fullMapCanvas.addEventListener('click', (e) => {
  if (!mapOpen || mapDragMoved) return;
  if (!missionMgr.isAllCompleted() || missionMgr.active) return;
  const pos = getCanvasLogicalPos(e);
  const hit = minimap.hitTestFullMap(pos.x, pos.y);
  if (hit && hit.isCompleted && hit.missionId) {
    if (missionMgr.setReplayMission(hit.missionId)) {
      audio.playClick();
      refreshFullMap();
    }
  }
});

fullMapCanvas.addEventListener('mousemove', (e) => {
  if (!mapOpen) return;
  const pos = getCanvasLogicalPos(e);
  if (mapDragging) {
    const dx = (e.clientX - mapDragLastX) * pos.scaleX;
    const dy = (e.clientY - mapDragLastY) * pos.scaleY;
    if (Math.hypot(dx, dy) > 2) mapDragMoved = true;
    mapDragLastX = e.clientX;
    mapDragLastY = e.clientY;
    minimap.panByPixels(dx, dy);
    refreshFullMap();
    return;
  }
  const hit = minimap.hitTestFullMap(pos.x, pos.y);
  if (hit) {
    mapHoverBadgeEl.textContent = hit.badge;
    mapHoverBadgeEl.style.background = hit.color || '#ffcb05';
    mapHoverBadgeEl.style.color = '#020617';
    mapHoverTitleEl.textContent = hit.title;
    mapHoverDetailEl.textContent = hit.detail ? `— ${hit.detail}` : '';
  }
  const prevBldg = minimap.hoveredItem?.bldg || null;
  const nextBldg = hit?.bldg || null;
  minimap.hoveredItem = hit;
  if (prevBldg !== nextBldg) {
    refreshFullMap();
  }
});

mapFilterGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  minimap.setFilterMode(btn.dataset.filter);
  for (const ch of mapFilterGroup.querySelectorAll('.map-pill')) {
    ch.classList.toggle('active', ch === btn);
  }
  audio.playClick();
  refreshFullMap();
});

mapLayerGroup.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-layer]');
  if (!btn) return;
  const willActivate = !btn.classList.contains('active');
  btn.classList.toggle('active', willActivate);
  minimap.setLayerVisible(btn.dataset.layer, willActivate);
  audio.playClick();
  refreshFullMap();
});

mapZoomInBtn.addEventListener('click', () => {
  minimap.zoomAt(1.32);
  audio.playClick();
  refreshFullMap();
});

mapZoomOutBtn.addEventListener('click', () => {
  minimap.zoomAt(1 / 1.32);
  audio.playClick();
  refreshFullMap();
});

mapZoomResetBtn.addEventListener('click', () => {
  minimap.resetView();
  audio.playClick();
  refreshFullMap();
});

window.addEventListener('keydown', (e) => {
  if (shopOpen) {
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (e.code === 'Escape') closeShopModal();
      return;
    }
    if (e.code === 'Escape' || e.code === 'KeyG') closeShopModal();
    return;
  }
  if (e.repeat && ['KeyF', 'Enter', 'KeyR', 'KeyQ', 'KeyE', 'KeyM', 'KeyH', 'KeyC', 'KeyT', 'KeyY', 'KeyG', 'KeyP', 'KeyO', 'KeyN'].includes(e.code)) return;

  if (photoMode) {
    if (e.code === 'KeyP' || e.code === 'Escape') {
      exitPhotoMode();
      return;
    }
    if (e.code === 'KeyN') {
      toggleAudioMute(true);
      return;
    }
    if (e.code === 'KeyW' || e.code === 'ArrowUp') { input.forward = true; input.keyW = e.code === 'KeyW'; input.arrowUp = e.code === 'ArrowUp'; }
    else if (e.code === 'KeyS' || e.code === 'ArrowDown') { input.backward = true; input.keyS = e.code === 'KeyS'; input.arrowDown = e.code === 'ArrowDown'; }
    else if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
    else if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = true;
    else if (e.code === 'Space') input.jump = true;
    else if (e.code === 'KeyE') input.lookRight = true;
    else if (e.code === 'KeyQ') input.lookLeft = true;
    else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'KeyZ') input.pitchDown = true;
    return;
  }

  switch (e.code) {
    case 'KeyW':
      input.forward = true;
      input.keyW = true;
      break;
    case 'ArrowUp':
      input.forward = true;
      input.arrowUp = true;
      break;
    case 'KeyS':
      input.backward = true;
      input.keyS = true;
      break;
    case 'ArrowDown':
      input.backward = true;
      input.arrowDown = true;
      break;
    case 'ControlLeft':
    case 'ControlRight':
    case 'KeyZ':
      input.pitchDown = true;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = true;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = true;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.sprint = true;
      break;
    case 'Space':
      input.jump = true;
      break;
    case 'KeyJ':
      if (gameStarted && !mapOpen && !player.inVehicle && !player.inAircraft && player.hasJetpack) {
        if (!e.repeat) jetpackMgr.dropJetpack(player);
      } else {
        input.attack = true;
      }
      break;
    case 'KeyF':
    case 'Enter':
      if (gameStarted && !mapOpen && respawnLockTimer <= 0) {
        if (player.isTubing && huronRiverMgr) {
          huronRiverMgr.stopTubing(player);
          break;
        }
        input.lookLeft = false;
        input.lookRight = false;
        input.lookBack = false;
        player.tryEnterOrExitVehicle(pedMgr, onCrime);
        if (player.inVehicle || player.inAircraft) {
          releaseCameraLook();
          camYawTarget = cameraYaw;
          camPitchTarget = cameraPitch;
          showRadioStationBadge(audio.getCurrentStationInfo());
        } else if (huronRiverMgr?.isNearTubeRack(player.x, player.z, 5.5)) {
          huronRiverMgr.startTubing(player);
        }
      }
      break;
    case 'KeyQ':
      if (gameStarted && !mapOpen) {
        if (player.inVehicle || player.inAircraft) {
          input.lookLeft = true;
        } else {
          player.cycleWeapon(-1);
        }
      }
      break;
    case 'KeyE':
      if (gameStarted && !mapOpen) {
        if (player.inVehicle || player.inAircraft) {
          input.lookRight = true;
        } else if (player.isTubing && huronRiverMgr) {
          huronRiverMgr.stopTubing(player);
        } else if (
          respawnLockTimer <= 0 &&
          huronRiverMgr?.isNearTubeRack(player.x, player.z, 6.8)
        ) {
          huronRiverMgr.startTubing(player);
          if (player.isTubing) {
            flashTopPill('🛟 HURON RIVER TUBING');
          }
        } else if (
          respawnLockTimer <= 0 &&
          aircraftMgr.findNearestBoardableAircraft(player.x, player.z, 7.8)
        ) {
          input.lookLeft = false;
          input.lookRight = false;
          input.lookBack = false;
          player.tryEnterOrExitVehicle(pedMgr, onCrime);
          if (player.inAircraft) {
            releaseCameraLook();
            camYawTarget = cameraYaw;
            camPitchTarget = cameraPitch;
            flashTopPill(`✈ ${player.inAircraft.name}`);
          }
        } else if (player.hasJetpack) {
          jetpackMgr.dropJetpack(player);
        } else {
          player.cycleWeapon(1);
        }
      }
      break;
    case 'KeyB':
      if (gameStarted && !mapOpen && (player.inVehicle || player.inAircraft)) {
        input.lookBack = true;
      }
      break;
    case 'Digit1':
    case 'Digit2':
    case 'Digit3':
    case 'Digit4':
    case 'Digit5':
    case 'Digit6':
    case 'Digit7':
      if (gameStarted && !mapOpen) {
        player.selectWeaponSlot(Number(e.code.replace('Digit', '')) - 1);
      }
      break;
    case 'KeyR':
      if (gameStarted && (player.inVehicle || player.inAircraft)) {
        audio.cycleRadioStation();
        showRadioStationBadge(audio.getCurrentStationInfo());
      }
      break;
    case 'KeyC':
      if (gameStarted && !mapOpen) {
        cameraModeIdx = (cameraModeIdx + 1) % CAMERA_MODES.length;
        audio.playClick();
        flashTopPill(`🎥 ${CAMERA_MODES[cameraModeIdx]}`);
      }
      break;
    case 'KeyT':
      if (gameStarted && !mapOpen) {
        const modeName = atmosphere.cyclePreset();
        parkingLotMgr.syncImmediate(atmosphere.dayPhase);
        weather.applyWeather();
        audio.playClick();
        flashTopPill(`☀️ LIGHTING: ${modeName}`);
      }
      break;
    case 'KeyP':
      if (gameStarted && !mapOpen) {
        togglePhotoMode();
      }
      break;
    case 'KeyO':
      if (gameStarted && !mapOpen) {
        cycleGraphicsQuality();
      }
      break;
    case 'KeyN':
      if (gameStarted) {
        toggleAudioMute(true);
      }
      break;
    case 'KeyY':
      if (gameStarted && !mapOpen) {
        const wName = weather.cycleWeather();
        audio.playClick();
        flashTopPill(`🌦️ WEATHER: ${wName}`);
      }
      break;
    case 'KeyG':
      if (gameStarted && !mapOpen) {
        tryOpenNearbyVenue();
      }
      break;
    case 'KeyV':
      if (gameStarted && !mapOpen && !shopOpen) {
        sideHustleMgr.toggleOrStart(player);
      }
      break;
    case 'KeyX':
      if (gameStarted && !mapOpen && !shopOpen) {
        if (player.isTubing && huronRiverMgr) {
          huronRiverMgr.stopTubing(player);
        } else if (sideHustleMgr.active) {
          sideHustleMgr.cancel('SIDE HUSTLE CANCELLED');
        }
      }
      break;
    case 'Escape':
      if (mapOpen) toggleFullMap();
      break;
    case 'KeyH':
      if (gameStarted && player.inVehicle) {
        audio.playHorn(player.inVehicle.isPolice);
      }
      break;
    case 'KeyM':
      toggleFullMap();
      break;
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'KeyW':
      input.keyW = false;
      input.forward = Boolean(input.arrowUp);
      break;
    case 'ArrowUp':
      input.arrowUp = false;
      input.forward = Boolean(input.keyW);
      break;
    case 'KeyS':
      input.keyS = false;
      input.backward = Boolean(input.arrowDown);
      break;
    case 'ArrowDown':
      input.arrowDown = false;
      input.backward = Boolean(input.keyS);
      break;
    case 'ControlLeft':
    case 'ControlRight':
    case 'KeyZ':
      input.pitchDown = false;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = false;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = false;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.sprint = false;
      break;
    case 'Space':
      input.jump = false;
      break;
    case 'KeyJ':
      input.attack = false;
      break;
    case 'KeyQ':
      input.lookLeft = false;
      break;
    case 'KeyE':
      input.lookRight = false;
      break;
    case 'KeyB':
      input.lookBack = false;
      break;
  }
});

window.addEventListener('blur', () => {
  releaseCameraLook();
  input.forward = input.backward = input.left = input.right = false;
  input.keyW = input.keyS = input.arrowUp = input.arrowDown = input.pitchDown = false;
  input.sprint = input.jump = input.attack = false;
  input.lookLeft = input.lookRight = input.lookBack = false;
});

function bindRendererPointerAndTouchEvents() {
  touchControls = new TouchControls({
    input,
    lookSurface: renderer.domElement,
    actions: {
      onLookDelta: (dx, dy) => {
        if (!gameStarted || mapOpen || shopOpen || player.inVehicle || player.inAircraft) return;
        applyFreeLookDelta(dx, dy, 0.0065, 0.0042);
      },
      onMap: () => {
        if (gameStarted) toggleFullMap();
      },
      onShop: () => {
        if (gameStarted && !mapOpen) tryOpenNearbyVenue();
      },
      onRadio: () => {
        if (gameStarted && !mapOpen && !shopOpen && (player.inVehicle || player.inAircraft)) {
          audio.cycleRadioStation();
          showRadioStationBadge(audio.getCurrentStationInfo());
        }
      },
      onCancel: () => {
        if (!gameStarted || mapOpen || shopOpen) return;
        if (missionMgr.active?.def?.id === 'argo_rapid_escape') {
          missionMgr.failMission('MISSION CANCELLED');
        } else if (player.isTubing && huronRiverMgr) {
          huronRiverMgr.stopTubing(player);
        } else if (sideHustleMgr.active) {
          sideHustleMgr.cancel('SIDE HUSTLE CANCELLED');
        } else if (missionMgr.active) {
          missionMgr.failMission('MISSION CANCELLED');
        }
      },
      onCycleWeapon: () => {
        if (gameStarted && !mapOpen && !shopOpen && !player.inVehicle && !player.inAircraft) {
          player.cycleWeapon(1);
        }
      },
      onVehicleToggle: () => {
        if (gameStarted && !mapOpen && !shopOpen && respawnLockTimer <= 0) {
          input.lookLeft = false;
          input.lookRight = false;
          input.lookBack = false;
          player.tryEnterOrExitVehicle(pedMgr, onCrime);
          if (player.inVehicle || player.inAircraft) {
            releaseCameraLook();
            camYawTarget = cameraYaw;
            camPitchTarget = cameraPitch;
            showRadioStationBadge(audio.getCurrentStationInfo());
          }
        }
      },
      onDropJetpack: () => {
        if (gameStarted && !mapOpen && !shopOpen && !player.inVehicle && !player.inAircraft && player.hasJetpack) {
          jetpackMgr.dropJetpack(player);
        }
      },
    },
  });

  renderer.domElement.addEventListener('contextmenu', (e) => {
    if (gameStarted && !mapOpen && !shopOpen) {
      e.preventDefault();
    }
  });

  renderer.domElement.addEventListener('mousedown', (e) => {
    if (photoMode) {
      if (e.button === 0 || e.button === 2) {
        photoDragActive = true;
        photoDragLastX = e.clientX;
        photoDragLastY = e.clientY;
      }
      return;
    }
    if (!gameStarted || mapOpen || shopOpen) return;
    if (e.button === 0 || e.button === 2) {
      lookDragActive = true;
      lookDragButton = e.button;
      lookDragMoved = false;
      lookDragLastX = e.clientX;
      lookDragLastY = e.clientY;
      if (e.button === 0 && (document.pointerLockElement === renderer.domElement || player.inVehicle || player.inAircraft)) {
        input.attack = true;
      }
    }
  });

  renderer.domElement.addEventListener('wheel', (e) => {
    if (photoMode) {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 1.12 : 1 / 1.12;
      photoDistGoal = Math.max(3.2, Math.min(95, photoDistGoal * factor));
      return;
    }
    if (!gameStarted || mapOpen || shopOpen) return;
    if (player.inVehicle || player.inAircraft) return;
    e.preventDefault();
    applyFreeLookDelta(e.deltaX, e.deltaY, 0.0042, 0.0026);
  }, { passive: false });

  // Touch drag orbit inside Photo Mode
  renderer.domElement.addEventListener('touchstart', (e) => {
    if (!photoMode || !e.changedTouches?.length) return;
    const t = e.changedTouches[0];
    photoTouchId = t.identifier;
    photoDragLastX = t.clientX;
    photoDragLastY = t.clientY;
  }, { passive: true });

  renderer.domElement.addEventListener('touchmove', (e) => {
    if (!photoMode || photoTouchId === null || !e.changedTouches?.length) return;
    for (const t of e.changedTouches) {
      if (t.identifier === photoTouchId) {
        const dx = t.clientX - photoDragLastX;
        const dy = t.clientY - photoDragLastY;
        photoDragLastX = t.clientX;
        photoDragLastY = t.clientY;
        photoYawGoal -= dx * 0.0065;
        photoPitchGoal = Math.max(-0.22, Math.min(1.32, photoPitchGoal + dy * 0.0048));
        e.preventDefault();
        break;
      }
    }
  }, { passive: false });

  renderer.domElement.addEventListener('touchend', (e) => {
    if (photoTouchId === null || !e.changedTouches?.length) return;
    for (const t of e.changedTouches) {
      if (t.identifier === photoTouchId) {
        photoTouchId = null;
        break;
      }
    }
  }, { passive: true });
}

window.addEventListener('mouseup', (e) => {
  if (photoMode) {
    photoDragActive = false;
    return;
  }
  const wasClick = lookDragActive && lookDragButton === 0 && !lookDragMoved;
  if (e.button === lookDragButton) {
    lookDragActive = false;
    lookDragButton = -1;
    lookDragMoved = false;
  }
  if (e.button === 0) {
    input.attack = false;
    if (wasClick && gameStarted && !mapOpen && !shopOpen && !player.inVehicle && !player.inAircraft) {
      if (renderer && document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock?.();
      }
    }
  }
});

window.addEventListener('mousemove', (e) => {
  if (photoMode) {
    if (photoDragActive) {
      const dx = e.clientX - photoDragLastX;
      const dy = e.clientY - photoDragLastY;
      photoDragLastX = e.clientX;
      photoDragLastY = e.clientY;
      photoYawGoal -= dx * 0.0052;
      photoPitchGoal = Math.max(-0.22, Math.min(1.32, photoPitchGoal + dy * 0.0038));
    }
    return;
  }
  if (!gameStarted || mapOpen || shopOpen || !player || !renderer) return;
  const onFoot = !player.inVehicle && !player.inAircraft;
  if (document.pointerLockElement === renderer.domElement) {
    if (onFoot) {
      applyFreeLookDelta(e.movementX, e.movementY, 0.0032, 0.0022);
    } else {
      cameraYaw -= e.movementX * 0.0032;
      cameraPitch = Math.max(0.14, Math.min(0.75, cameraPitch + e.movementY * 0.0022));
      mouseOrbitHoldTimer = 1.35;
    }
    return;
  }
  if (lookDragActive) {
    const dx = e.clientX - lookDragLastX;
    const dy = e.clientY - lookDragLastY;
    lookDragLastX = e.clientX;
    lookDragLastY = e.clientY;
    if (Math.hypot(dx, dy) > 1.5) lookDragMoved = true;
    if (onFoot) {
      applyFreeLookDelta(dx, dy, 0.0046, 0.0030);
    } else if (lookDragButton === 2) {
      cameraYaw -= dx * 0.0036;
      cameraPitch = Math.max(0.14, Math.min(0.75, cameraPitch + dy * 0.0024));
      mouseOrbitHoldTimer = 1.35;
    }
  }
});

function launchGame(loadSaved = true) {
  if (!startupReady) return;
  stopLoadingTips();
  gameStarted = true;
  titleScreen.classList.add('hidden');
  hud.classList.remove('hidden');

  try {
    audio.init();
  } catch (err) {
    console.warn('WebAudio init warning:', err);
  }

  try {
    if (loadSaved && shopsMgr.hasSavedGame()) {
      shopsMgr.loadGame(player);
      lastMissionCount = missionMgr.completed.size;
      lastPackageCount = collectiblesMgr.collectedPackages.size;
      showBanner('WELCOME BACK TO ANN ARBOR', 'SAVED PROGRESS, GARAGES & ARSENAL LOADED', 'gold', 3.0);
    } else {
      if (!loadSaved) shopsMgr.resetSavedGame();
      showBanner('WELCOME TO ANN ARBOR', 'SHOPS & SAFEHOUSES [G] • WEATHER [Y] • LOOK [Q/E]', 'gold', 3.2);
    }
  } catch (err) {
    console.warn('Save load warning:', err);
    showBanner('WELCOME TO ANN ARBOR', 'SHOPS & SAFEHOUSES [G] • WEATHER [Y] • LOOK [Q/E]', 'gold', 3.2);
  }
}

startBtn.addEventListener('click', () => launchGame(true));
newGameBtn.addEventListener('click', () => launchGame(false));

closeMapBtn.addEventListener('click', toggleFullMap);
closeShopBtn.addEventListener('click', closeShopModal);

// --- Wasted, Busted & River Respawn Flows (with Smooth Black Fade Overlay) ---
let respawnFadeTimers = [];
let riverRespawnPending = false;

function snapCameraToPlayer() {
  const dist = player.inVehicle ? 13.0 : 10.8;
  const height = player.inVehicle ? 5.2 : 4.2;
  camCollisionPullT = 1.0;
  camCurrentPos.set(
    player.x - Math.sin(cameraYaw) * dist,
    player.y + height,
    player.z - Math.cos(cameraYaw) * dist
  );
  camCurrentLook.set(player.x, player.y + 1.7, player.z);
}

function runRespawnFade(onTeleport, { delayMs = 850, fadeMs = 420, holdMs = 260 } = {}) {
  for (const id of respawnFadeTimers) clearTimeout(id);
  respawnFadeTimers = [];

  if (!respawnFade) {
    respawnFadeTimers.push(setTimeout(() => {
      onTeleport();
      snapCameraToPlayer();
    }, delayMs + fadeMs));
    return;
  }

  respawnFadeTimers.push(setTimeout(() => {
    respawnFade.classList.add('active');
  }, delayMs));

  respawnFadeTimers.push(setTimeout(() => {
    onTeleport();
    snapCameraToPlayer();
  }, delayMs + fadeMs));

  respawnFadeTimers.push(setTimeout(() => {
    respawnFade.classList.remove('active');
  }, delayMs + fadeMs + holdMs));
}

function triggerRiverRespawn(v) {
  if (riverRespawnPending) return;
  riverRespawnPending = true;
  if (v) v.speed = 0;
  runRespawnFade(() => {
    player.handleRiverSplash(v);
    riverRespawnPending = false;
  }, { delayMs: 0, fadeMs: 360, holdMs: 140 });
}

function triggerRespawn(mode) {
  if (respawnLockTimer > 0) return;
  respawnLockTimer = 2.6;

  if (missionMgr.active) {
    missionMgr.failMission(mode === 'busted' ? 'Arrested by AAPD!' : 'Hospitalized!');
  }
  if (sideHustleMgr.active) {
    sideHustleMgr.cancel(mode === 'busted' ? 'Busted — Hustle Cancelled!' : 'Wasted — Hustle Cancelled!');
  }

  if (player.inAircraft) {
    player.inAircraft.isPlayerControlled = false;
    player.inAircraft = null;
    player.mesh.visible = true;
  }
  if (player.isParachuting) {
    player.stopParachute();
  }
  if (player.isTubing && huronRiverMgr) {
    huronRiverMgr.stopTubing(player, { toShore: true, silent: true });
  }
  if (player.isSwimming || player.isWading) {
    player.isSwimming = false;
    player.isWading = false;
  }
  if (player.hasJetpack) {
    jetpackMgr.dropJetpack(player, { dropPickup: false, silent: true, reason: 'respawn' });
  }
  if (player.inVehicle) {
    player.inVehicle.isPlayerControlled = false;
    player.inVehicle = null;
    player.mesh.visible = true;
  }

  policeMgr.clearWanted(player, true);
  const fee = Math.min(player.cash, 150);
  player.cash -= fee;

  if (mode === 'busted') {
    showBanner('BUSTED!', `RELEASED FROM DOWNTOWN AAPD HQ (-$${fee})`, 'busted', 2.8);
    audio.playFail();
    player.knockbackVx = 0;
    player.knockbackVz = 0;
    player.setVehicleGrace(2.6, null);
    runRespawnFade(() => {
      player.x = -99.5;
      player.z = -109.5;
      player.y = getSurfaceElevation(player.x, player.z);
      player.vy = 0;
      player.knockbackVx = 0;
      player.knockbackVz = 0;
      player.health = 100;
      player.setVehicleGrace(2.0, null);
      player.mesh.position.set(player.x, player.y, player.z);
    }, { delayMs: 850, fadeMs: 420, holdMs: 260 });
  } else {
    showBanner('WASTED!', `PATCHED UP AT MICHIGAN MEDICINE (-$${fee})`, 'danger', 2.8);
    audio.playFail();
    player.knockbackVx = 0;
    player.knockbackVz = 0;
    player.setVehicleGrace(2.6, null);
    runRespawnFade(() => {
      player.x = 150;
      player.z = -130.8;
      player.y = getSurfaceElevation(player.x, player.z);
      player.vy = 0;
      player.knockbackVx = 0;
      player.knockbackVz = 0;
      player.health = 100;
      player.setVehicleGrace(2.0, null);
      player.mesh.position.set(player.x, player.y, player.z);
    }, { delayMs: 850, fadeMs: 420, holdMs: 260 });
  }
}

// --- Modern Multi-Mode 3D Camera (Dynamic Chase / Low Action / Hood Driver Cam) ---
const camCurrentPos = new THREE.Vector3(-12, 8, -12);
const camCurrentLook = new THREE.Vector3(0, 2, 0);
let camCollisionPullT = 1.0;
let camShakeTimer = 0;
let camShakeDuration = 0.28;
let camShakeIntensity = 0;

function triggerCameraShake(intensity = 0.45, duration = 0.28) {
  camShakeIntensity = Math.max(camShakeIntensity, intensity);
  camShakeDuration = Math.max(0.08, duration);
  camShakeTimer = Math.max(camShakeTimer, duration);
}

/**
 * Casts a 3D segment from the player/vehicle anchor to the desired chase camera position
 * against world building/wall colliders, returning the closest hit fraction t in [0.22, 1.0].
 */
function findCameraWallHitFraction(ax, ay, az, bx, by, bz, colliders) {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const segMinX = Math.min(ax, bx);
  const segMaxX = Math.max(ax, bx);
  const segMinZ = Math.min(az, bz);
  const segMaxZ = Math.max(az, bz);
  const segMinY = Math.min(ay, by);
  const segMaxY = Math.max(ay, by);
  const pad = 0.65;
  let bestT = 1.0;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (segMinY > c.height + 0.35) continue;
    if (c.minY !== undefined && segMaxY < c.minY - 0.15) continue;
    const minX = c.minX - pad;
    const maxX = c.maxX + pad;
    if (segMaxX < minX || segMinX > maxX) continue;
    const minZ = c.minZ - pad;
    const maxZ = c.maxZ + pad;
    if (segMaxZ < minZ || segMinZ > maxZ) continue;

    let tmin = 0.0;
    let tmax = bestT;

    // X slab
    if (Math.abs(dx) < 1e-6) {
      if (ax < minX || ax > maxX) continue;
    } else {
      const invDx = 1 / dx;
      let t1 = (minX - ax) * invDx;
      let t2 = (maxX - ax) * invDx;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Y slab
    const minY = c.minY !== undefined ? c.minY : -10;
    const maxY = c.height + 0.35;
    if (Math.abs(dy) < 1e-6) {
      if (ay < minY || ay > maxY) continue;
    } else {
      const invDy = 1 / dy;
      let t1 = (minY - ay) * invDy;
      let t2 = (maxY - ay) * invDy;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Z slab
    if (Math.abs(dz) < 1e-6) {
      if (az < minZ || az > maxZ) continue;
    } else {
      const invDz = 1 / dz;
      let t1 = (minZ - az) * invDz;
      let t2 = (maxZ - az) * invDz;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (tmin > 0.01 && tmin < bestT) {
      bestT = tmin;
    }
  }

  return bestT < 1.0 ? Math.max(0.22, bestT - 0.04) : 1.0;
}

function syncVehicleHeadlights() {
  if (!vehicleMgr || !atmosphere || !weather) return;
  const target = weather.currentMode?.forceHeadlights ? 1.0 : atmosphere.getHeadlightBlend();
  vehicleMgr.setHeadlightTarget(target);
}

function updateCamera(dt) {
  if (camera.up) {
    camera.up.set(0, 1, 0);
  }

  // Dynamic Aerial Chase & Cockpit Camera when Piloting the ARB Propeller Plane!
  if (player.inAircraft) {
    const p = player.inAircraft;
    if (mouseOrbitHoldTimer > 0) {
      mouseOrbitHoldTimer = Math.max(0, mouseOrbitHoldTimer - dt);
    }

    const rearOffset = input.lookBack ? Math.PI : 0;
    let lookDelta = rearOffset - vehLookOffset;
    while (lookDelta > Math.PI) lookDelta -= Math.PI * 2;
    while (lookDelta < -Math.PI) lookDelta += Math.PI * 2;
    vehLookOffset += lookDelta * Math.min(1, 14 * dt);
    if (Math.abs(rearOffset) < 0.001 && Math.abs(vehLookOffset) < 0.004) vehLookOffset = 0;

    if (cameraModeIdx === 2) {
      // COCKPIT / NOSE COWLING FLIGHT CAM — looking out over the spinning propeller across Ann Arbor!
      const fx = Math.sin(p.heading);
      const fz = Math.cos(p.heading);
      const viewYaw = p.heading + vehLookOffset;
      const vx = Math.sin(viewYaw);
      const vz = Math.cos(viewYaw);

      cameraYaw = p.heading;
      camCurrentPos.set(p.x + fx * 1.15, p.y + 1.88, p.z + fz * 1.15);
      camCurrentLook.set(
        camCurrentPos.x + vx * 55,
        camCurrentPos.y + Math.sin(p.pitch) * 48 * Math.cos(vehLookOffset) - 0.3,
        camCurrentPos.z + vz * 55
      );
      if (camera.up && p.isAirborne) {
        const r = p.roll * 0.72 * Math.cos(vehLookOffset);
        camera.up.set(Math.sin(r), Math.cos(r), 0).normalize();
      }
      const targetFov = 65 + Math.min(11, (Math.abs(p.speed) / 90) * 11);
      camera.fov += (targetFov - camera.fov) * Math.min(1, 7 * dt);
      camera.updateProjectionMatrix();
      camera.position.copy(camCurrentPos);
      camera.lookAt(camCurrentLook);
      atmosphere.update(player.x, player.z, dt, player.y, camCurrentLook.x, camCurrentLook.z);
      syncVehicleHeadlights();
      return;
    }

    // DYNAMIC AERIAL CHASE CAMERA (pulls back smoothly in flight to frame skyline, Huron River & Big House below!)
    const isClose = cameraModeIdx === 1;
    const groundY = getAircraftGroundElevation(p.x, p.z);
    const altAGL = Math.max(0, p.y - groundY);
    const flightBlend = p.isAirborne ? Math.min(1, 0.35 + altAGL / 32) : 0;
    const speedRatio = Math.min(1.15, Math.abs(p.speed) / 86);

    const baseDist = isClose ? 13.5 : 16.8;
    const flightDist = isClose ? 17.5 : 23.8 + speedRatio * 3.4;
    const targetDist = baseDist + (flightDist - baseDist) * flightBlend;

    const baseHeight = isClose ? 4.2 : 5.5;
    const flightHeight = (isClose ? 5.2 : 7.4) - p.pitch * 8.2 + Math.min(3.2, altAGL * 0.022);
    const targetHeight = baseHeight + (flightHeight - baseHeight) * flightBlend;

    if (mouseOrbitHoldTimer <= 0) {
      let diff = p.heading - cameraYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cameraYaw += diff * Math.min(1, (p.isAirborne ? 4.2 : 5.2) * dt);
    }

    const effectiveYaw = cameraYaw + vehLookOffset;
    const desiredX = p.x - Math.sin(effectiveYaw) * targetDist;
    const desiredY = Math.max(groundY + 1.35, p.y + targetHeight);
    const desiredZ = p.z - Math.cos(effectiveYaw) * targetDist;

    const lerpRate = Math.min(1, (Math.abs(vehLookOffset) > 0.05 ? 18 : 9.5) * dt);
    camCurrentPos.x += (desiredX - camCurrentPos.x) * lerpRate;
    camCurrentPos.y += (desiredY - camCurrentPos.y) * lerpRate;
    camCurrentPos.z += (desiredZ - camCurrentPos.z) * lerpRate;

    const ahead = p.isAirborne ? 11.5 : 6.8;
    const lookX = p.x + Math.sin(effectiveYaw) * ahead;
    const lookZ = p.z + Math.cos(effectiveYaw) * ahead;
    const lookY = p.y + 1.65 + p.pitch * 7.5 * Math.cos(vehLookOffset) - Math.min(2.4, altAGL * 0.018);

    const lookRate = Math.min(1, 13 * dt);
    camCurrentLook.x += (lookX - camCurrentLook.x) * lookRate;
    camCurrentLook.y += (lookY - camCurrentLook.y) * lookRate;
    camCurrentLook.z += (lookZ - camCurrentLook.z) * lookRate;

    if (camera.up && p.isAirborne) {
      const bankTilt = -p.roll * 0.24 * Math.cos(vehLookOffset);
      camera.up.set(Math.sin(bankTilt), Math.cos(bankTilt), 0).normalize();
    }

    const targetFov = (isClose ? 63 : 60) + flightBlend * 4 + speedRatio * 6;
    camera.fov += (targetFov - camera.fov) * Math.min(1, 5.5 * dt);
    camera.updateProjectionMatrix();

    camera.position.copy(camCurrentPos);
    camera.lookAt(camCurrentLook);
    atmosphere.update(player.x, player.z, dt, player.y, camCurrentLook.x, camCurrentLook.z);
    syncVehicleHeadlights();
    return;
  }

  // GTA Slow-Motion Cinematic Stunt Jump Camera!
  if (activeStuntCam && player.inVehicle && player.inVehicle.y > 0.08) {
    const v = player.inVehicle;
    camCurrentPos.set(activeStuntCam.camX, activeStuntCam.camY, activeStuntCam.camZ);
    camCurrentLook.set(v.x, v.y + 1.0, v.z);
    camera.fov += (50 - camera.fov) * Math.min(1, 8 * dt);
    camera.updateProjectionMatrix();
    camera.position.copy(camCurrentPos);
    camera.lookAt(camCurrentLook);
    atmosphere.update(player.x, player.z, dt, player.y, v.x, v.z);
    return;
  } else if (activeStuntCam && (!player.inVehicle || player.inVehicle.y <= 0.05)) {
    activeStuntCam = null;
  }

  if (mouseOrbitHoldTimer > 0) {
    mouseOrbitHoldTimer = Math.max(0, mouseOrbitHoldTimer - dt);
  }

  // Real GTA Vehicle Side-Look & Rearview Angle:
  // Hold [Q] = Look Left (+90°), Hold [E] = Look Right (-90°), Hold [Q+E] or [B] = Look Behind (180°)
  let lookOffsetTarget = 0;
  if (player.inVehicle) {
    if ((input.lookLeft && input.lookRight) || input.lookBack) {
      lookOffsetTarget = Math.PI;
    } else if (input.lookLeft) {
      lookOffsetTarget = Math.PI / 2;
    } else if (input.lookRight) {
      lookOffsetTarget = -Math.PI / 2;
    }
  }
  let lookDelta = lookOffsetTarget - vehLookOffset;
  while (lookDelta > Math.PI) lookDelta -= Math.PI * 2;
  while (lookDelta < -Math.PI) lookDelta += Math.PI * 2;
  vehLookOffset += lookDelta * Math.min(1, 16 * dt);
  if (Math.abs(lookOffsetTarget) < 0.001 && Math.abs(vehLookOffset) < 0.004) {
    vehLookOffset = 0;
  }

  if (player.inVehicle && cameraModeIdx === 2) {
    // HOOD / DRIVER CAM — mounted above the sculpted hood, turning head smoothly Left [Q], Right [E], or Back [B]!
    const v = player.inVehicle;
    const fx = Math.sin(v.heading);
    const fz = Math.cos(v.heading);
    const hoodDist = v.typeId === 'blue_bus' ? v.spec.length * 0.44 : v.spec.length * 0.14;
    const hoodHeight = v.typeId === 'blue_bus' ? 2.45 : v.spec.height + 0.24;

    const viewYaw = v.heading + vehLookOffset;
    const vx = Math.sin(viewYaw);
    const vz = Math.cos(viewYaw);

    cameraYaw = v.heading;
    camCurrentPos.set(v.x + fx * hoodDist, v.y + hoodHeight, v.z + fz * hoodDist);
    camCurrentLook.set(
      camCurrentPos.x + vx * 42,
      v.y + hoodHeight - 0.42 + v.bodyPitch * 9 * Math.cos(vehLookOffset),
      camCurrentPos.z + vz * 42
    );

    const speedRatio = Math.min(1, Math.abs(v.speed) / Math.max(35, v.spec.maxSpeed || 58));
    const targetFov = 64 + speedRatio * 9.0 + (v.nosActive ? 3.5 : 0);
    camera.fov += (targetFov - camera.fov) * Math.min(1, 7.5 * dt);
    camera.updateProjectionMatrix();
    camera.position.copy(camCurrentPos);
    camera.lookAt(camCurrentLook);
    atmosphere.update(player.x, player.z, dt, player.y, camCurrentLook.x, camCurrentLook.z);
    syncVehicleHeadlights();
    return;
  }

  let targetDist = 11.2;
  let targetHeight = 5.4;
  let lookY = 1.75;
  const activeSideLook = player.inVehicle && (Math.abs(lookOffsetTarget) > 0.01 || Math.abs(vehLookOffset) > 0.02);

  if (player.inVehicle) {
    const v = player.inVehicle;
    const isLarge = v.typeId === 'blue_bus' || v.typeId === 'vip_limo' || v.typeId === 'swat';
    const isLowCam = cameraModeIdx === 1;

    targetDist = isLarge ? (isLowCam ? 15.5 : 19.2) : (isLowCam ? 9.6 : 13.0);
    targetHeight = isLarge ? (isLowCam ? 6.2 : 8.4) : (isLowCam ? 3.5 : 5.2);
    lookY = isLarge ? 2.5 : (isLowCam ? 1.35 : 1.65);

    if (activeSideLook) {
      // Keep base chase yaw synced to forward heading while orbiting +/-90° or 180° around the vehicle!
      cameraYaw = v.heading;
      const sideFactor = Math.abs(Math.sin(vehLookOffset));
      targetDist *= (1 - 0.22 * sideFactor);
      targetHeight *= (1 - 0.24 * sideFactor);
    } else if (Math.abs(v.speed) > 1.5 && mouseOrbitHoldTimer <= 0) {
      // Subtle cornering lag so you see the sculpted side fenders & steering wheels during drifts!
      const desiredYaw = v.speed >= 0 ? v.heading : v.heading + Math.PI;
      let diff = desiredYaw - cameraYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      cameraYaw += diff * Math.min(1, 4.6 * dt);
    }

    const speedRatio = Math.min(1, Math.abs(v.speed) / Math.max(35, v.spec.maxSpeed || 58));
    const baseFov = isLowCam ? 61 : 58;
    const speedFovBoost = speedRatio * 8.5 + (v.nosActive ? 3.5 : 0);
    const targetFov = baseFov + speedFovBoost;
    camera.fov += (targetFov - camera.fov) * Math.min(1, 6.5 * dt);
    camera.updateProjectionMatrix();
  } else {
    if (onFootFreeLookTimer > 0) {
      onFootFreeLookTimer = Math.max(0, onFootFreeLookTimer - dt);
    }
    if (document.pointerLockElement !== renderer.domElement && onFootFreeLookTimer <= 0 && !lookDragActive) {
      if (player.isTubing) {
        let hDiff = player.heading - camYawTarget;
        while (hDiff > Math.PI) hDiff -= Math.PI * 2;
        while (hDiff < -Math.PI) hDiff += Math.PI * 2;
        camYawTarget += hDiff * Math.min(1, 2.8 * dt);
      } else {
        const turn = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        if (turn !== 0 && (input.forward || input.backward)) {
          camYawTarget += turn * 1.65 * dt;
        }
      }
    }
    // Smoothly track free-look target yaw & clamped pitch without gimbal flipping
    let yawDiff = camYawTarget - cameraYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    cameraYaw += yawDiff * Math.min(1, 14 * dt);
    cameraPitch += (camPitchTarget - cameraPitch) * Math.min(1, 14 * dt);
    cameraPitch = Math.max(ON_FOOT_PITCH_MIN, Math.min(ON_FOOT_PITCH_MAX, cameraPitch));

    const isClose = cameraModeIdx === 1;
    const isJetFlying = Boolean(player.hasJetpack && player.jetpackAirborne);
    targetDist = isJetFlying
      ? (isClose ? 9.0 : 12.8)
      : (isClose ? 7.6 : 10.8);
    targetHeight = (isClose ? 1.8 : 2.3) + cameraPitch * (isClose ? 7.5 : 10.5) + (isJetFlying ? 1.0 : 0);
    const targetFov = isJetFlying ? 61 + (jetpackMgr.boostLevel || 0) * 5.5 : 58;
    camera.fov += (targetFov - camera.fov) * Math.min(1, 6 * dt);
    camera.updateProjectionMatrix();
  }

  const effectiveYaw = player.inVehicle ? cameraYaw + vehLookOffset : cameraYaw;
  const idealX = player.x - Math.sin(effectiveYaw) * targetDist;
  const idealZ = player.z - Math.cos(effectiveYaw) * targetDist;
  const getSafeCamFloor = (cx, cz) => {
    const raw = getSurfaceElevation(cx, cz, player.y);
    return Math.abs(cz - RIVER_Z) < RIVER_HALF_WIDTH + 2 ? Math.max(RIVER_WATER_Y + 0.15, raw) : raw;
  };
  const camGroundY = player.inVehicle ? 0 : getSafeCamFloor(idealX, idealZ);
  const idealY = Math.max(player.inVehicle ? 1.5 : camGroundY + 1.2, player.y + targetHeight);

  // Chase Camera Wall Collision / Pull-In: prevent camera from clipping behind buildings or stadium walls
  const anchorX = player.x;
  const anchorY = player.y + (player.inVehicle ? 1.5 : 1.6);
  const anchorZ = player.z;
  const hitT = findCameraWallHitFraction(anchorX, anchorY, anchorZ, idealX, idealY, idealZ, world.colliders);
  const pullRate = hitT < camCollisionPullT ? Math.min(1, 18 * dt) : Math.min(1, 4.5 * dt);
  camCollisionPullT += (hitT - camCollisionPullT) * pullRate;

  const pullLiftY = (1 - camCollisionPullT) * 1.15;
  const desiredX = anchorX + (idealX - anchorX) * camCollisionPullT;
  const desiredZ = anchorZ + (idealZ - anchorZ) * camCollisionPullT;
  const desiredY = Math.max(
    player.inVehicle ? 1.5 : getSafeCamFloor(desiredX, desiredZ) + 1.2,
    anchorY + (idealY - anchorY) * camCollisionPullT + pullLiftY
  );

  const posRate = activeSideLook ? 20 : (hitT < 0.99 ? 18 : (player.inVehicle ? 11 : 14));
  const lerpRate = Math.min(1, posRate * dt);
  camCurrentPos.x += (desiredX - camCurrentPos.x) * lerpRate;
  camCurrentPos.y += (desiredY - camCurrentPos.y) * lerpRate;
  camCurrentPos.z += (desiredZ - camCurrentPos.z) * lerpRate;

  const ahead = activeSideLook ? 16.0 : (player.inVehicle ? 4.2 : 1.6);
  const lookX = player.x + Math.sin(effectiveYaw) * ahead;
  const lookZ = player.z + Math.cos(effectiveYaw) * ahead;
  const lookRate = Math.min(1, (activeSideLook ? 22 : 16) * dt);
  camCurrentLook.x += (lookX - camCurrentLook.x) * lookRate;
  camCurrentLook.y += (player.y + lookY - camCurrentLook.y) * Math.min(1, 14 * dt);
  camCurrentLook.z += (lookZ - camCurrentLook.z) * lookRate;

  camera.position.copy(camCurrentPos);
  if (camShakeTimer > 0) {
    camShakeTimer = Math.max(0, camShakeTimer - dt);
    const ratio = camShakeDuration > 0 ? camShakeTimer / camShakeDuration : 0;
    const amp = camShakeIntensity * ratio;
    const phase = camShakeTimer * 58;
    camera.position.x += Math.sin(phase) * amp;
    camera.position.y += Math.cos(phase * 1.37) * amp * 0.65;
    camera.position.z += Math.sin(phase * 0.83 + 1.4) * amp;
    if (camShakeTimer <= 0) {
      camShakeIntensity = 0;
    }
  }
  camera.lookAt(camCurrentLook);

  atmosphere.update(player.x, player.z, dt, player.y, camCurrentLook.x, camCurrentLook.z);
  syncVehicleHeadlights();
}

function collectMapState() {
  const markers = [
    ...missionMgr.getMapMarkers(),
    ...sideHustleMgr.getMapMarkers(),
    ...missionMgr.getCompletedMapMarkers(),
  ];
  const primaryTarget =
    missionMgr.active?.targetPos ||
    sideHustleMgr.active?.targetPos ||
    safehouseWaypoint ||
    null;
  const gpsPath = missionMgr.active
    ? missionMgr.gpsPath
    : sideHustleMgr.active
      ? sideHustleMgr.gpsPath
      : safehouseWaypoint
        ? computeGpsPath(player.x, player.z, safehouseWaypoint.x, safehouseWaypoint.z)
        : null;
  return {
    px: player.x,
    pz: player.z,
    heading: player.heading,
    vehicles: vehicleMgr.vehicles,
    playerVehicle: player.inVehicle,
    aircraft: aircraftMgr.aircraft,
    playerAircraft: player.inAircraft,
    markers,
    primaryTarget,
    gpsPath,
    venueIcons: shopsMgr.getMapIcons(),
    allMissionsCompleted: missionMgr.isAllCompleted(),
  };
}

// --- HUD Refresh ---
let starFlashClock = 0;
function updateHud(dt, policeStatus) {
  starFlashClock += dt * 10;

  cashDisplay.textContent = `$${String(Math.max(0, Math.floor(player.cash))).padStart(8, '0')}`;
  const hpPct = (player.health / (player.maxHealth || 100)) * 100;
  healthBar.style.width = `${Math.max(0, Math.min(100, hpPct))}%`;
  armorBar.style.width = `${Math.max(0, player.armor)}%`;

  const w = player.currentWeapon;
  weaponNameEl.textContent = w.name;
  weaponAmmoEl.innerHTML = w.infinite ? '&infin;' : String(w.ammo);
  crosshair.classList.toggle(
    'hidden',
    Boolean(player.inVehicle || player.inAircraft || player.isParachuting || player.jetpackAirborne || player.isSwimming || player.isTubing)
      || w.id === 'fists'
      || w.id === 'stick'
  );

  campaignTracker.textContent = `MISSIONS: ${missionMgr.completed.size} / ${MISSION_DEFS.length}`;
  packagesTracker.textContent = `PACKAGES: ${collectiblesMgr.collectedPackages.size} / ${collectiblesMgr.totalPackages}`;
  stuntsTracker.textContent = `STUNTS: ${shopsMgr.completedStunts.size} / ${world.ramps.length}`;

  starEls.forEach((el, idx) => {
    const active = idx < player.wantedLevel;
    el.className = 'star';
    if (active) {
      el.classList.add('active');
      if (policeStatus.flashingEvade) {
        if (Math.sin(starFlashClock) > 0) el.classList.add('flash-blue');
      } else if (player.wantedLevel >= 3) {
        el.classList.add(Math.sin(starFlashClock + idx) > 0 ? 'flash-red' : 'flash-blue');
      }
    }
  });

  const nearVenue = !player.inAircraft && !player.isTubing ? shopsMgr.getNearbyVenue(player) : null;
  if (player.isTubing) {
    actionPrompt.innerHTML = '🛟 <strong>HURON RIVER TUBING</strong> &bull; <kbd>A/D</kbd> Steer &bull; <kbd>W/Shift</kbd> Paddle &bull; <kbd>E/F</kbd> Hop Out';
    actionPrompt.classList.remove('hidden');
  } else if (nearVenue) {
    const verb = nearVenue.kind === 'garage'
      ? 'customize ride at'
      : nearVenue.kind === 'safehouse'
        ? (shopsMgr.ownedSafehouses.has(nearVenue.id) ? 'enter safehouse' : `buy ($${nearVenue.cost.toLocaleString()})`)
        : 'shop at';
    actionPrompt.innerHTML = `Press <kbd>G</kbd> to ${verb} <strong>${nearVenue.name}</strong>`;
    actionPrompt.classList.remove('hidden');
  } else if (!player.inVehicle && !player.inAircraft && !player.isParachuting) {
    if (huronRiverMgr?.isNearTubeRack(player.x, player.z, 6.8)) {
      actionPrompt.innerHTML = 'Press <kbd>E</kbd> or <kbd>G</kbd> to grab an Inner Tube at <strong>Argo Canoe Livery</strong>';
      actionPrompt.classList.remove('hidden');
    } else {
      const nearPlane = aircraftMgr.findNearestBoardableAircraft(player.x, player.z, 7.8);
      const nearVeh = vehicleMgr.findNearestJackableVehicle(player.x, player.z, 6.5);
      if (
        nearPlane &&
        (!nearVeh || Math.hypot(nearPlane.x - player.x, nearPlane.z - player.z) <= Math.hypot(nearVeh.x - player.x, nearVeh.z - player.z) + 2.5)
      ) {
        actionPrompt.innerHTML = `Press <kbd>F</kbd> or <kbd>E</kbd> to board <strong>${nearPlane.name}</strong>`;
        actionPrompt.classList.remove('hidden');
      } else if (nearVeh) {
        const verb = nearVeh.hasDriver ? 'carjack' : 'drive';
        actionPrompt.innerHTML = `Press <kbd>F</kbd> to ${verb} <strong>${nearVeh.spec.name}</strong>`;
        actionPrompt.classList.remove('hidden');
      } else if (player.isSwimming) {
        actionPrompt.innerHTML = '🏊 <strong>SWIMMING</strong> &bull; <kbd>WASD</kbd> Swim &bull; <kbd>Shift</kbd> Fast Freestyle &bull; Swim to any sloped bank or dock';
        actionPrompt.classList.remove('hidden');
      } else {
        actionPrompt.classList.add('hidden');
      }
    }
  } else {
    actionPrompt.classList.add('hidden');
  }

  const distName = getDistrictAt(player.x, player.z);
  if (distName !== lastDistrict) {
    lastDistrict = distName;
    districtPopup.textContent = distName;
    districtPopup.style.opacity = '1';
    districtFadeTimer = 4.2;
  } else {
    districtFadeTimer -= dt;
    if (districtFadeTimer <= 0) {
      districtPopup.style.opacity = '0.45';
    }
  }

  if (player.inAircraft) {
    vehicleHud.classList.add('hidden');
    flightHud.classList.remove('hidden');
    const tel = aircraftMgr.getTelemetry(player.inAircraft);
    if (tel) {
      flightNameEl.textContent = tel.name;
      flightPhaseEl.textContent = tel.phaseLabel;
      flightPhaseEl.className = 'flight-phase-badge'
        + (tel.readyToRotate ? ' rotate' : '')
        + (tel.warningText ? ' warn' : '');

      if (tel.warningText) {
        flightWarningEl.textContent = `⚠ ${tel.warningText}`;
        flightWarningEl.classList.remove('hidden');
      } else {
        flightWarningEl.classList.add('hidden');
      }

      flightSpeedEl.textContent = String(tel.knots);
      flightAltEl.textContent = String(tel.altitudeFt);
      flightThrBar.style.width = `${tel.throttlePct}%`;
      flightHpBar.style.width = `${tel.hpPct}%`;
      flightHpBar.style.background = tel.hpPct > 50 ? '#22c55e' : tel.hpPct > 25 ? '#eab308' : '#ef4444';

      if (tel.readyToRotate) {
        flightHintEl.innerHTML = 'PULL UP: <kbd>S</kbd> / <kbd>↓</kbd> / <kbd>Space</kbd> TO TAKEOFF!';
      } else if (!tel.isAirborne) {
        flightHintEl.innerHTML = '<kbd>W/↑</kbd> THROTTLE &bull; <kbd>A/D</kbd> TAXI &bull; <kbd>F</kbd> EXIT';
      } else {
        flightHintEl.innerHTML = '<kbd>W/S</kbd> THR &bull; <kbd>Space/↓</kbd> CLIMB &bull; <kbd>↑/Z</kbd> DIVE &bull; <kbd>A/D</kbd> BANK &bull; <kbd>F</kbd> EJECT';
      }
    }
  } else if (player.inVehicle) {
    flightHud.classList.add('hidden');
    const v = player.inVehicle;
    vehicleHud.classList.remove('hidden');
    vehicleNameEl.textContent = v.spec.name;
    const mph = Math.round(Math.abs(v.speed) * 1.45);
    speedValEl.textContent = String(mph);
    const hpPct = Math.max(0, (v.hp / v.maxHp) * 100);
    vehHpBar.style.width = `${hpPct}%`;
    vehHpBar.style.background = hpPct > 50 ? '#22c55e' : hpPct > 25 ? '#eab308' : '#ef4444';
    vehNosBar.style.width = `${v.nos}%`;
  } else if (player.hasJetpack) {
    vehicleHud.classList.add('hidden');
    flightHud.classList.remove('hidden');
    const tel = jetpackMgr.getTelemetry(player);
    if (tel) {
      flightNameEl.textContent = tel.name;
      flightPhaseEl.textContent = tel.phaseLabel;
      flightPhaseEl.className = 'flight-phase-badge'
        + (tel.phaseLabel === 'BOOST' ? ' rotate' : '')
        + (tel.warningText ? ' warn' : '');

      if (tel.warningText) {
        flightWarningEl.textContent = `⚠ ${tel.warningText}`;
        flightWarningEl.classList.remove('hidden');
      } else {
        flightWarningEl.classList.add('hidden');
      }

      flightSpeedEl.textContent = String(tel.knots);
      flightAltEl.textContent = String(tel.altitudeFt);
      flightThrBar.style.width = `${tel.thrustPct}%`;
      flightHpBar.style.width = `${tel.hpPct}%`;
      flightHpBar.style.background = tel.hpPct > 50 ? '#22c55e' : tel.hpPct > 25 ? '#eab308' : '#ef4444';
      flightHintEl.innerHTML = '<kbd>Space</kbd> THRUST &bull; <kbd>Shift</kbd> BOOST &bull; <kbd>E/J</kbd> DROP';
    }
  } else {
    vehicleHud.classList.add('hidden');
    flightHud.classList.add('hidden');
  }

  if (missionMgr.active) {
    const m = missionMgr.active;
    missionPanel.classList.remove('hidden');
    freeRoamHint.classList.add('hidden');
    missionTitleEl.textContent = m.def.title;
    missionObjEl.textContent = m.objective;

    if (m.timer !== null) {
      missionTimerEl.classList.remove('hidden');
      const secs = Math.max(0, Math.ceil(m.timer));
      const mm = String(Math.floor(secs / 60)).padStart(2, '0');
      const ss = String(secs % 60).padStart(2, '0');
      missionTimerEl.textContent = `⏱ ${mm}:${ss}`;
    } else {
      missionTimerEl.classList.add('hidden');
    }

    if (m.progress !== null) {
      missionProgWrap.classList.remove('hidden');
      missionProgBar.style.width = `${Math.min(100, m.progress)}%`;
    } else {
      missionProgWrap.classList.add('hidden');
    }

    if (m.targetPos) {
      const d = Math.round(Math.hypot(m.targetPos.x - player.x, m.targetPos.z - player.z));
      gpsDistEl.textContent = `${d}m`;
      gpsDistEl.classList.remove('hidden');
    } else {
      gpsDistEl.classList.add('hidden');
    }
  } else if (sideHustleMgr.active) {
    const h = sideHustleMgr.getHudState();
    missionPanel.classList.remove('hidden');
    freeRoamHint.classList.add('hidden');
    missionTitleEl.textContent = h.label;
    missionObjEl.textContent = h.extra ? `${h.objective} • ${h.extra}` : h.objective;

    missionTimerEl.classList.remove('hidden');
    const secs = Math.max(0, Math.ceil(h.timer));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    missionTimerEl.textContent = `⏱ ${mm}:${ss}  [X] CANCEL`;

    if (h.kind === 'delivery' && sideHustleMgr.active) {
      missionProgWrap.classList.remove('hidden');
      missionProgBar.style.width = `${Math.max(0, Math.min(100, sideHustleMgr.active.integrity))}%`;
    } else if (h.kind === 'bus' && sideHustleMgr.active) {
      missionProgWrap.classList.remove('hidden');
      const pct = Math.min(100, (sideHustleMgr.active.boardProgress / sideHustleMgr.active.boardRequired) * 100);
      missionProgBar.style.width = `${pct}%`;
    } else {
      missionProgWrap.classList.add('hidden');
    }

    if (sideHustleMgr.active.targetPos) {
      const d = Math.round(Math.hypot(sideHustleMgr.active.targetPos.x - player.x, sideHustleMgr.active.targetPos.z - player.z));
      gpsDistEl.textContent = `${d}m`;
      gpsDistEl.classList.remove('hidden');
    } else {
      gpsDistEl.classList.add('hidden');
    }
  } else {
    missionPanel.classList.add('hidden');
    freeRoamHint.classList.remove('hidden');
    gpsDistEl.classList.add('hidden');
  }

  minimap.renderRadar(collectMapState(), dt);
}

// --- Main Game Loop ---
let prevTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;

  if (gameStarted && photoMode) {
    updatePhotoModeCamera(dt);
    renderScene();
    return;
  }

  const tSec = now * 0.001;
  const focusX = gameStarted ? player.x : camera.position.x;
  const focusZ = gameStarted ? player.z : camera.position.z;
  world.update(tSec, dt, atmosphere.nightFactor, focusX, focusZ, graphicsQuality);

  if (!gameStarted) {
    const orbit = tSec * 0.22;
    const cx = 35 + Math.cos(orbit) * 92;
    const cz = 25 + Math.sin(orbit) * 92;
    camera.position.set(cx, 52, cz);
    camera.lookAt(35, 16, 25);
    atmosphere.update(35, 25, 0, 0, 35, 25);
    renderScene();
    return;
  }

  if (mapOpen || shopOpen) {
    if (mapOpen && !mapStatsOpen && !mapSafehousesOpen) {
      minimap.renderFullMap(minimap.lastFullState || collectMapState(), dt);
    }
    renderScene();
    return;
  }

  // Slow-motion bullet-time factor (0.38x) during airborne Unique Stunt Jumps!
  const inStuntSlowMo = Boolean(activeStuntCam && player.inVehicle && player.inVehicle.y > 0.08);
  const simDt = inStuntSlowMo ? dt * 0.38 : dt;

  if (respawnLockTimer > 0) {
    respawnLockTimer -= dt;
  }

  const playerState = {
    x: player.x,
    z: player.z,
    y: player.y,
    wantedLevel: player.wantedLevel,
    inVehicle: Boolean(player.inVehicle),
    inAircraft: Boolean(player.inAircraft),
    isParachuting: Boolean(player.isParachuting),
    player,
    cash: player.cash,
    onCameraShake: (intensity, duration) => triggerCameraShake(intensity, duration),
    onRiverSplash: (v) => triggerRiverRespawn(v),
    onStuntLaunch: (v, ramp) => {
      const perpX = -ramp.dirZ;
      const perpZ = ramp.dirX;
      activeStuntCam = {
        ramp,
        camX: ramp.x + ramp.dirX * 18 + perpX * 12.5,
        camY: 2.35,
        camZ: ramp.z + ramp.dirZ * 18 + perpZ * 12.5,
      };
      const nextCombo = (shopsMgr.stuntComboTimer > 0 && ramp.id && ramp.id !== shopsMgr.stuntComboLastRampId)
        ? shopsMgr.stuntComboCount + 1
        : 0;
      flashTopPill(
        nextCombo >= 2
          ? `🎬 STUNT COMBO x${nextCombo}: ${ramp.label.toUpperCase()}`
          : `🎬 STUNT CAM: ${ramp.label.toUpperCase()}`
      );
    },
    onStuntLand: (v, ramp, airTime) => {
      activeStuntCam = null;
      shopsMgr.recordStuntJump(ramp, airTime, player);
    },
  };

  vehicleMgr.update(simDt, input, playerState, onCrime);
  parkingLotMgr.update(simDt, player.x, player.z, atmosphere.dayPhase, Boolean(player.inAircraft), vehicleMgr.cullScale || 1.0);
  if (playerState.cash !== player.cash) {
    player.cash = playerState.cash;
  }

  aircraftMgr.update(simDt, input, player, atmosphere.nightFactor);
  huronRiverMgr.update(simDt, player, input);
  player.update(simDt, input, cameraYaw, pedMgr, onCrime);
  pedMgr.update(simDt, player, vehicleMgr.vehicles, onCrime);

  const policeStatus = policeMgr.update(simDt, player, () => triggerRespawn('busted'));
  if (player.health <= 0 && respawnLockTimer <= 0) {
    triggerRespawn('wasted');
  }

  missionMgr.update(simDt, player);
  sideHustleMgr.update(simDt, player);
  collectiblesMgr.update(simDt, player);
  jetpackMgr.updateWorldPickups(simDt, player);
  shopsMgr.update(dt);
  shopsMgr.recordStatsFrame(simDt, player);
  weather.update(dt, player.x, player.z);

  // Auto-save on mission completion or hidden package discovery!
  if (missionMgr.completed.size !== lastMissionCount || collectiblesMgr.collectedPackages.size !== lastPackageCount) {
    lastMissionCount = missionMgr.completed.size;
    lastPackageCount = collectiblesMgr.collectedPackages.size;
    shopsMgr.saveGame(player, true);
  }

  updateCamera(dt);
  updateHud(dt, policeStatus);
  touchControls.sync({
    visible: gameStarted && !mapOpen && !shopOpen,
    inVehicle: Boolean(player.inVehicle || player.inAircraft),
    hasActiveTask: Boolean(missionMgr.active || sideHustleMgr.active || player.isTubing),
    hasJetpack: Boolean(player.hasJetpack),
  });

  const riverAudioState = huronRiverMgr.getAudioState(player);
  const distBurton = Math.hypot(player.x - 28, player.z - (-58));
  const distStadium = Math.hypot(player.x - BIG_HOUSE.x, player.z - BIG_HOUSE.z);
  const ambientAudioState = {
    burtonProximity: Math.max(0, Math.min(1, 1 - distBurton / 150)),
    stadiumProximity: Math.max(0, Math.min(1, 1 - distStadium / 185)),
  };
  if (player.inAircraft) {
    const p = player.inAircraft;
    const airRatio = Math.min(1.2, Math.abs(p.speed) / 86);
    audio.update(dt, false, 0, 1, {
      active: true,
      throttle: p.throttle,
      airspeedRatio: airRatio,
    }, null, riverAudioState, ambientAudioState);
  } else if (player.inVehicle) {
    const v = player.inVehicle;
    const ratio = Math.min(1.2, Math.abs(v.speed) / v.spec.maxSpeed);
    audio.update(dt, true, ratio, v.spec.enginePitch || 1, null, null, riverAudioState, ambientAudioState);
  } else {
    audio.update(dt, false, 0, 1, null, jetpackMgr.getAudioState(), riverAudioState, ambientAudioState);
  }

  renderScene();
}

// --- Real Startup Milestones (with requestAnimationFrame paint yields in browsers) ---
function step1InitRendererAndShaders() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  initialDpr = Math.min(window.devicePixelRatio || 1, activeGfxPreset.dprCap);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(initialDpr);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = graphicsQuality === 'low' && THREE.PCFShadowMap !== undefined
    ? THREE.PCFShadowMap
    : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = activeGfxPreset.shadowEveryNFrames <= 1;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  configurePbrAnisotropy(renderer, activeGfxPreset.maxAniso);
  if (renderer.info) {
    renderer.info.autoReset = false;
  }
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x74b3e8);
  scene.fog = new THREE.FogExp2(0x9ec5e6, 0.00115);

  const envTexture = buildPbrEnvironment(renderer);
  if (envTexture) {
    scene.environment = envTexture;
  }

  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.35, 1380);

  hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4b5544, 0.95);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xffe4b5, 2.1);
  sunLight.position.set(140, 115, 95);
  sunLight.castShadow = true;
  configureSunShadows(sunLight, { quality: graphicsQuality });
  scene.add(sunLight);
  scene.add(sunLight.target);

  atmosphere = new AtmosphereController(scene, renderer, hemiLight, sunLight);

  try {
    const initW = Math.max(1, window.innerWidth || 1280);
    const initH = Math.max(1, window.innerHeight || 800);
    let renderTarget = undefined;
    if (THREE.WebGLRenderTarget) {
      const rtOpts = {};
      if (THREE.HalfFloatType !== undefined) rtOpts.type = THREE.HalfFloatType;
      renderTarget = new THREE.WebGLRenderTarget(initW, initH, rtOpts);
    }
    composer = new EffectComposer(renderer, renderTarget);
    const renderPass = new RenderPass(scene, camera);
    const initBloom = atmosphere.getBloomParams();
    const initScale = activeGfxPreset.bloomScale || 0.5;
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(initW * initialDpr * initScale)),
        Math.max(1, Math.floor(initH * initialDpr * initScale))
      ),
      initBloom.strength,
      initBloom.radius,
      initBloom.threshold
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);
    syncRendererAndComposerSize(initW, initH, activeGfxPreset);
  } catch (err) {
    console.warn('Post-processing fallback to direct WebGLRenderer:', err);
    composer = null;
    bloomPass = null;
    postProcessingEnabled = false;
  }

  window.__gtaGraphics = {
    getQuality: () => graphicsQuality,
    setQuality: (mode) => setGraphicsQuality(mode, true),
    cycleQuality: () => cycleGraphicsQuality(),
    getPreset: () => ({ ...activeGfxPreset }),
    isBloomActive: () => Boolean(postProcessingEnabled && composer && bloomPass),
    getBloomResolution: () => (bloomPass?.resolution ? { x: bloomPass.resolution.x, y: bloomPass.resolution.y } : null),
    getBloomParams: () => (bloomPass ? { strength: bloomPass.strength, threshold: bloomPass.threshold, radius: bloomPass.radius } : null),
    getPixelRatio: () => (renderer.getPixelRatio ? renderer.getPixelRatio() : initialDpr),
    getShadowMapSize: () => sunLight.shadow?.mapSize?.width || 0,
    getAnisotropy: () => getPbrAnisotropy(),
    getRenderStats: () => ({
      calls: renderer.info?.render?.calls || 0,
      triangles: renderer.info?.render?.triangles || 0,
      geometries: renderer.info?.memory?.geometries || 0,
      textures: renderer.info?.memory?.textures || 0,
    }),
    atmosphere,
  };

  audio = new SoundEngine();
  audio.setMuted(savedAudioMuted);
  updateAudioMuteButton(audio.muted);

  window.__gtaPhotoMode = {
    isActive: () => photoMode,
    toggle: () => togglePhotoMode(),
    exit: () => exitPhotoMode(),
    getTarget: () => ({ x: photoTarget.x, y: photoTarget.y, z: photoTarget.z, dist: photoDist }),
  };
}

function step2BuildRoadsAndTerrain() {
  worldBuilder = createAnnArborWorldBuilder(scene);
  worldBuilder.buildRoadsAndTerrain();
}

function step3BuildLandmarks() {
  world = worldBuilder.buildLandmarksAndProps();
  minimap = new MinimapRenderer(radarCanvas, fullMapCanvas, world.mapBuildings);
}

function step4PopulateEntities() {
  const cullScale = graphicsQuality === 'low' ? 0.78 : graphicsQuality === 'high' ? 1.15 : 0.95;
  vehicleMgr = new VehicleManager(scene, world, audio, showToast);
  vehicleMgr.cullScale = cullScale;
  vehicleMgr.spawnInitialVehicles();

  // Time-of-day dynamic parked cars across Briarwood Mall, Costco, ARB Airport, Revel & Roll, Crisler & North Campus
  const parkingAvoidPoints = [
    ...MISSION_DEFS.map((m) => ({ x: m.startX, z: m.startZ, r: 8.5 })),
    ...VENUES.map((v) => ({ x: v.x, z: v.z, r: 7.0 })),
    ...VENUES.filter((v) => v.garageSpot).map((v) => ({ x: v.garageSpot.x, z: v.garageSpot.z, r: 7.0 })),
    { x: -60,  z: 668, r: 10 }, { x: -24,  z: 710, r: 10 }, { x: -60,  z: 752, r: 10 },
    { x: -240, z: 752, r: 10 }, { x: -276, z: 710, r: 10 }, { x: -240, z: 668, r: 10 },
    { x: 186,  z: 998, r: 5.5 }, { x: 186, z: 1030, r: 5.5 }, { x: 212, z: 1014, r: 5.5 },
  ];
  if (world.pruneCircleColliders) {
    world.pruneCircleColliders([
      ...MISSION_DEFS.map((m) => ({ x: m.startX, z: m.startZ, r: 4.5 })),
      ...VENUES.map((v) => ({ x: v.x, z: v.z, r: 4.0 })),
      ...VENUES.filter((v) => v.garageSpot).map((v) => ({ x: v.garageSpot.x, z: v.garageSpot.z, r: 5.5 })),
      ...JETPACK_SPAWNS.map((j) => ({ x: j.x, z: j.z, r: 3.5 })),
      { x: ARGO_LIVERY_POS.rackX, z: ARGO_LIVERY_POS.rackZ, r: 4.0 },
      { x: ARGO_LIVERY_POS.launchPadX, z: ARGO_LIVERY_POS.launchPadZ, r: 4.0 },
    ]);
  }
  parkingLotMgr = new ParkingLotManager(scene, world, {
    initialDayPhase: atmosphere.dayPhase,
    avoidPoints: parkingAvoidPoints,
    existingVehicles: vehicleMgr.vehicles,
  });
  parkingLotMgr.cullScale = cullScale;
  vehicleMgr.parkingLotMgr = parkingLotMgr;

  aircraftMgr = new AircraftManager(scene, world, vehicleMgr, audio, {
    onToast: showToast,
    onBanner: showBanner,
  });

  jetpackMgr = new JetpackManager(scene, world, audio, {
    onToast: showToast,
    onBanner: showBanner,
    onJetpackDiscovered: (id) => shopsMgr?.recordJetpackFound(id),
  });

  huronRiverMgr = new HuronRiverManager(scene, world, audio, {
    onToast: showToast,
    onBanner: showBanner,
  });

  player = new PlayerController(scene, world, vehicleMgr, audio, showToast);
  player.aircraftMgr = aircraftMgr;
  player.jetpackMgr = jetpackMgr;
  player.huronRiverMgr = huronRiverMgr;
  cameraYaw = player.heading;
  camYawTarget = player.heading;
  camCurrentPos.set(player.x - 12, 8, player.z - 12);
  camCurrentLook.set(player.x, 2, player.z);

  pedMgr = new PedestrianManager(scene, world, audio, showToast);
  pedMgr.cullScale = cullScale;
  pedMgr.spawnAmbientCrowd();
  vehicleMgr.pedMgr = pedMgr;
}

function step5LoadMissionsAndSystems() {
  policeMgr = new PoliceManager(scene, vehicleMgr, pedMgr, audio, showToast);
  missionMgr = new MissionManager(scene, vehicleMgr, pedMgr, policeMgr, audio, {
    onToast: showToast,
    onBanner: showBanner,
  }, atmosphere);
  collectiblesMgr = new CollectiblesManager(scene, audio, {
    onToast: showToast,
    onBanner: showBanner,
  });
  weather = new WeatherController(scene, world, vehicleMgr, atmosphere);
  shopsMgr = new ShopsAndSafehousesManager(
    scene, world, vehicleMgr, policeMgr, missionMgr, collectiblesMgr, audio,
    { onToast: showToast, onBanner: showBanner }
  );
  sideHustleMgr = new SideHustleManager(scene, vehicleMgr, missionMgr, audio, {
    onToast: showToast,
    onBanner: showBanner,
    onSave: () => shopsMgr.saveGame(player, true),
  });
  shopsMgr.sideHustleMgr = sideHustleMgr;

  bindRendererPointerAndTouchEvents();

  if (shopsMgr.hasSavedGame()) {
    startBtn.textContent = 'CONTINUE SAVED GAME';
    newGameBtn.classList.remove('hidden');
  }
}

function step6FinalizeReady(animateTransition) {
  camera.position.set(127, 52, 25);
  camera.lookAt(35, 16, 25);
  atmosphere.update(35, 25, 0, 0, 35, 25);
  renderScene();

  startupReady = true;
  if (startBtn) startBtn.disabled = false;

  const revealReadyState = () => {
    titleScreen?.classList.remove('is-loading');
    titleScreen?.classList.add('is-ready');
    if (loadingDock) loadingDock.setAttribute?.('aria-hidden', 'true');
    if (titleReadyPanel) titleReadyPanel.setAttribute?.('aria-hidden', 'false');
  };

  if (animateTransition) {
    setTimeout(revealReadyState, 240);
  } else {
    revealReadyState();
  }

  prevTime = performance.now();
  requestAnimationFrame(animate);
}

const yieldPaintFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
const canYieldFrames = typeof document !== 'undefined'
  && typeof document.readyState === 'string'
  && typeof requestAnimationFrame === 'function';

async function runStartupAsync() {
  startLoadingTips();
  setLoadingProgress(8, 'Initializing renderer & shaders...');
  await yieldPaintFrame();
  step1InitRendererAndShaders();

  setLoadingProgress(22, 'Building Ann Arbor roads & terrain...');
  await yieldPaintFrame();
  step2BuildRoadsAndTerrain();

  setLoadingProgress(45, 'Constructing campus, downtown & South Side landmarks...');
  await yieldPaintFrame();
  step3BuildLandmarks();

  setLoadingProgress(70, 'Populating traffic, parked cars & pedestrians...');
  await yieldPaintFrame();
  step4PopulateEntities();

  setLoadingProgress(88, 'Loading missions, shops & radio stations...');
  await yieldPaintFrame();
  step5LoadMissionsAndSystems();

  setLoadingProgress(100, 'Ready to hit the streets!');
  await yieldPaintFrame();
  step6FinalizeReady(true);
}

function runStartupSync() {
  setLoadingProgress(15, 'Initializing renderer & shaders...');
  step1InitRendererAndShaders();
  setLoadingProgress(34, 'Building Ann Arbor roads & terrain...');
  step2BuildRoadsAndTerrain();
  setLoadingProgress(60, 'Constructing campus, downtown & South Side landmarks...');
  step3BuildLandmarks();
  setLoadingProgress(80, 'Populating traffic, parked cars & pedestrians...');
  step4PopulateEntities();
  setLoadingProgress(94, 'Loading missions, shops & radio stations...');
  step5LoadMissionsAndSystems();
  setLoadingProgress(100, 'Ready to hit the streets!');
  step6FinalizeReady(false);
}

if (canYieldFrames) {
  runStartupAsync().catch((err) => {
    console.error('Startup error:', err);
    if (loadingStatusEl) loadingStatusEl.textContent = 'Startup error — check console.';
  });
} else {
  runStartupSync();
}
