# PROJECT_CONTEXT.md — Grand Theft Auto: Ann Arbor (`GTA: A2`)

Concise architectural reference for future sessions. Built as a **zero-build native ES module web app** using Three.js `0.170.0` (importmap via jsDelivr), WebAudio, and `localStorage` persistence.

---

## 1. Folder & File Map

### `src/` (24 modules)
- `src/main.js` — App entry point, Three.js renderer/scene setup, main `animate()` loop, input/camera controller, shop/map modal UI, and HUD updates.
- `src/worldData.js` — Single source of truth for `WORLD_BOUNDS`, Huron River bounds, `NODES`, `ROADS`, `ADJACENCY`, districts, elevation lookup, and `computeGpsPath()`.
- `src/worldBuilder.js` — Assembles terrain, Huron River Quay barriers, streetscape, landmarks, 10 Unique Stunt Jump ramps, destructible props, `colliders`, and `mapBuildings`.
- `src/architecture3D.js` — Shared procedural 3D architectural materials (`ARCH_MATS`), masonry texture generator, and recessed-glass/cornice wing builder (`build3DArchitecturalWing`).
- `src/landmarks3D.js` — Procedural 3D hero models for core UM landmarks (Angell Hall, Hatcher, Burton Tower, Union, Law Quad, Ross, Hill, Kelsey, UMMA, Yost, Lurie, Beyster, Duderstadt).
- `src/kerrytown3D.js` — Procedural 3D models for Kerrytown Market, Zingerman's Deli, Hands-On Museum, Braun Court, and courtyard details.
- `src/stateStreet3D.js` — Procedural 3D models for State Street corridor (Michigan Theater, State Theatre, Nickels Arcade, Literati, Bivouac, Graffiti Alley).
- `src/medicalAndArb3D.js` — Procedural 3D models for Michigan Medicine (UH, Mott, Frankel CVC skybridge, Rogel, Kahn, Power Center), North Quad, enhanced Rackham, and Nichols Arboretum.
- `src/northCampus3D.js` — Procedural 3D models for Huron Towers, Earl V. Moore Music School & pond, Stamps/Taubman, Bursley, Ford Robotics, G.G. Brown, and NCRC.
- `src/downtownAndAmtrak3D.js` — Procedural 3D models for Downtown Main/Ashley storefronts, First National, Fleetwood Diner, Bill's Beer Garden, AADL, Amtrak Station + train, Gandy Dancer, and Argo Canoe Livery.
- `src/streetscape.js` — Builds asphalt roads, lane markings/bike lanes, raised sidewalks, traffic signals, street signs, and intersection geometry.
- `src/environment.js` — Sky dome, procedural PBR `PMREMGenerator` environment map, and `AtmosphereController` (`Golden Hour`, `Clear Midday`, `Twilight Neon`).
- `src/weather.js` — `WeatherController` cycling `clear`, `autumn`, `snow` (slick grip + AI snowplows), and `rain` (wet reflective roads + headlights).
- `src/characterModel.js` — Procedural 3D articulated human rig builder (students, pedestrians, police, player outfits including winged football helmet).
- `src/player.js` — `PlayerController`, `PLAYER_OUTFITS`, on-foot movement/jump/sprint, weapon inventory/firing, vehicle entry/exit, and river splash handling.
- `src/vehicles.js` — `VEHICLE_TYPES`, `VehicleManager`, 3D vehicle builders, driving/drift/NOS/stunt physics, custom tuning, dynamic ambient traffic streamer, and AI traffic/police/rival steering.
- `src/pedestrians.js` — `PedestrianManager` ambient crowd spawning, sidewalk wandering, fleeing, and rival NPC combat.
- `src/police.js` — `PoliceManager` heat/wanted-level escalation, witness checks, pursuit cruiser spawning, evade timer, and bust detection.
- `src/missions.js` — `MISSION_DEFS` and `MissionManager` (beacons, active mission state machine, GPS route updates, rewards, cleanup).
- `src/collectibles.js` — `CollectiblesManager` for 18 hidden 3D weapon pickups and 20 GTA Hidden Packages with milestone cash bonuses.
- `src/shopsAndSafehouses.js` — `VENUES`, `CUSTOM_PAINTS`, `ShopsAndSafehousesManager` (food buffs, M-Den outfits, Maize 'n' Spray customs, safehouses, carports, stunt tracking, and `localStorage` save/load).
- `src/minimap.js` — `MinimapRenderer` for the bottom-left radar and interactive `[M]` full-screen GPS map (zoom, pan, filters, hover inspector, collision-free screen-space labels).
- `src/audio.js` — Zero-dependency WebAudio `SoundEngine` (engine RPM, sirens, crashes, SFX, and 3 procedural synth radio stations).
- `src/photoTextures.js` — **Legacy/unused** helper defining `PHOTO_FACADE_SPECS` crop rectangles for `./assets/buildings/*.jpg` (no active `src/` module imports it after switching to procedural 3D assets).

### `assets/buildings/` (21 files)
Reference Wikimedia Commons photographs kept in-repo for the legacy `src/photoTextures.js` spec (not actively loaded at runtime):
- `angell_hall.jpg`, `beyster_eecs.jpg`, `burton_tower.jpg`, `crisler_center.jpg`, `duderstadt.jpg`, `hatcher_library.jpg`, `hill_auditorium.jpg`, `kerrytown.jpg`, `law_quad.jpg`, `lurie_tower.jpg`, `main_street.jpg`, `michigan_stadium.jpg`, `michigan_theater.jpg`, `michigan_union.jpg`, `nickels_arcade.jpg`, `ross_business.jpg`, `tower_plaza.jpg`, `um_hospital.jpg`, `yost_arena.jpg`, `zingermans.jpg` — Historical reference elevation photos of each named Ann Arbor/UM landmark.
- `manifest.json` — Metadata manifest generated when those reference photos were downloaded.

---

## 2. Core Architecture

- **Scene & Loop (`src/main.js`)**: Creates `THREE.WebGLRenderer` (ACES filmic tone mapping, PCF soft shadows), `THREE.Scene` with `FogExp2` and `buildPbrEnvironment(renderer)`, `AtmosphereController`, and all manager instances. `animate()` computes `simDt` (`0.38x` during stunt slow-mo) and updates `world`, `vehicleMgr`, `player`, `pedMgr`, `policeMgr`, `missionMgr`, `collectiblesMgr`, `shopsMgr`, `weather`, camera, HUD, and `audio` each frame.
- **Player Controller (`src/player.js`)**: Owns player transform, `health`/`maxHealth`/`armor`/`sprintMult`, outfit swaps (`applyOutfit`), weapon slots (`grantWeapon`, `cycleWeapon`), and `tryEnterOrExitVehicle()`. When `player.inVehicle` is set, the player mesh is hidden and control delegates to `vehicleMgr`.
- **Vehicle Physics & Traffic (`src/vehicles.js`)**: `VehicleManager.update()` runs player steering/acceleration/NOS/handbrake drift (`updatePlayerVehicle`), stunt ramp launches (`onStuntLaunch`/`onStuntLand`), AI traffic (`updateTrafficAi` with lane-following, intersection tie-breaking, and stuck watchdog), police pursuit (`updatePoliceAi`), rival fleeing (`updateRivalAi`), vehicle-to-vehicle separation, and `maintainAmbientTraffic()` recycling far-away cars into `80m–235m` around the player.
- **Collision System**: Flat array of world-space AABBs `world.colliders` (`{ minX, maxX, minZ, maxZ, height, label }`) produced by `buildAnnArborWorld(scene)`. Both `player.js` and `vehicles.js` (`integrateVehicleMotion`) resolve collisions against `world.colliders` with circle-vs-AABB push-out, plus `isInHuronRiver(x, z)` checks for river plunge/respawn.
- **UI & HUD (`index.html`, `styles.css`, `src/main.js`)**: `main.js` caches DOM IDs for the title screen, `[G]` shop/safehouse/customs modal, `[M]` full-screen GPS map, radar canvas, wanted stars, cash/health/armor/weapon bars, mission panel, `PACKAGES` / `STUNTS` counters, radio/action pills, and toast/banner overlays. `MinimapRenderer` renders both radar and full map from `collectMapState()`.

---

## 3. Mission System

- **File**: `src/missions.js`
- **Data Structure**: `export const MISSION_DEFS` — array of 10 mission definitions:
  `{ id, shortLabel, title, startX, startZ, reward }`
  (`zingermans_heist`, `buckeye_sabotage`, `blue_bus_run`, `eecs_extraction`, `big_house_finale`, `north_campus_delivery`, `state_street_getaway`, `arboretum_street_race`, `michigan_theater_heist`, `buckeye_infiltrators`).
- **Trigger Zones**: `MissionManager.rebuildStartBeacons()` spawns rotating yellow `createBeaconMesh()` cylinders/rings at each uncompleted mission's `(startX, startZ)` (all replayable once all 10 complete). In `MissionManager.update(dt, player)`, free-roam trigger fires when:
  `Math.hypot(player.x - def.startX, player.z - def.startZ) < 4.6 && (!player.inVehicle || Math.abs(player.inVehicle.speed) < 18)`.
- **Key Functions / Methods**:
  - `rebuildStartBeacons()` — creates/clears start beacons.
  - `startMission(def, player)` — initializes `this.active` state, spawns mission vehicles/peds/briefcase, sets `objective`, `timer`, and `targetPos`.
  - `update(dt, player)` — checks start triggers, updates countdown timer, stages, objective beacon, and GPS route (`computeGpsPath`).
  - `completeMission(player)` — grants cash, restocks unlocked weapon ammo, clears wanted level, records `this.completed.add(def.id)` (auto-saved by `main.js`), and calls `cleanupMissionEntities()`.
  - `failMission(reason)` — cleans up spawned entities and resets beacons.
  - `getMapMarkers()` — supplies active/start markers to `MinimapRenderer`.

---

## 4. City & Building Pipeline

- **Construction Files**:
  - Primary orchestrator: `src/worldBuilder.js` (`buildAnnArborWorld(scene)`).
  - Shared procedural primitives: `src/architecture3D.js` (`ARCH_MATS`, `getMasonryMaterial`, `build3DArchitecturalWing`).
  - District/landmark builders: `src/landmarks3D.js`, `src/kerrytown3D.js`, `src/stateStreet3D.js`, `src/medicalAndArb3D.js`, `src/northCampus3D.js`, `src/downtownAndAmtrak3D.js`.
  - Roads/sidewalks/signs: `src/streetscape.js` driven by `src/worldData.js`.
- **How `.jpg` Files in `assets/buildings/` Are Mapped to Materials**:
  - `src/photoTextures.js` defines `PHOTO_FACADE_SPECS` (mapping keys like `burton_tower` → `./assets/buildings/burton_tower.jpg` with normalized crop rectangles `[u0, v0, u1, v1]`, output canvas dimensions, and `frameHex`).
  - **Current runtime status**: `src/photoTextures.js` is **not imported anywhere**; all active buildings use procedural Three.js 3D geometry and canvas-generated masonry/signage textures (`ARCH_MATS`, `getMasonryMaterial`, `makeLabelTexture`).
- **Bounding Boxes & Collision Registration**:
  - In `src/worldBuilder.js`, `placeLandmark3D(meshGroup, { x, z, w, d, h, label, minimapColor, plazaPad, brickPlaza, collide = true })` positions the 3D group, adds an optional plaza apron, pushes `{ minX: x - w/2, maxX: x + w/2, minZ: z - d/2, maxZ: z + d/2, height: h + 4, label }` into `colliders`, and pushes `{ x, z, w, d, color, label }` into `mapBuildings`.
  - `add3DBuilding(...)` wraps `build3DArchitecturalWing(...)` + optional signage and delegates to `placeLandmark3D(...)`.
  - Custom structures (Big House bowl, Crisler Center, Huron River Quay barriers) push AABBs directly to `colliders`.

---

## 5. Rules for Future Edits

- **Keep changes modular**: Add new landmarks in district `*3D.js` modules, reusable facade parts in `src/architecture3D.js`, and new systems in dedicated `src/*.js` files wired through `src/main.js`.
- **Preserve existing collision bounds**: When upgrading building visuals, keep the same `(x, z, w, d, h)` footprint registered with `placeLandmark3D()` / `colliders` so stunt ramps, shops, carports, pickups, and parked cars never clip into geometry.
- **Separate mission data from engine logic**: Define mission metadata/coordinates in `MISSION_DEFS` (or future data modules) and keep core rendering, physics, and world collision logic decoupled from mission-specific rules.
- **Follow repo guardrails**: Keep `?v=<N>` query params synced across `index.html` (`styles.css`, `main.js`, and `<script type="importmap">`), serve locally via `python3 server.py`, run `python3 .agents/skills/jsc-game-verify/scripts/verify_game.py` before committing, and auto-commit/push to `origin main`.
