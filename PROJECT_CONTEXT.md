# PROJECT_CONTEXT.md — Grand Theft Auto: Ann Arbor (`GTA: A2`)

Concise architectural reference for future sessions. Built as a **zero-build native ES module web app** using Three.js `0.170.0` (importmap via jsDelivr), WebAudio, and `localStorage` persistence.

---

## 1. Folder & File Map

### `src/` (31 modules)
- `src/main.js` — App entry point, Three.js renderer/scene setup, main `animate()` loop, input/camera controller (including dynamic aerial chase & cockpit flight cameras), shop/map modal UI, and HUD updates.
- `src/worldData.js` — Single source of truth for `WORLD_BOUNDS` (`X: -365..435`, `Z: -620..1180`), Huron River bounds, `HIGHWAY_CORRIDOR_BOUNDS` (`Z: 822..928`), UM Golf off-road surface zones, `NODES`, `ROADS`, `ADJACENCY`, districts, elevation lookup, and `computeGpsPath()`.
- `src/worldBuilder.js` — Assembles terrain, Huron River Quay barriers, streetscape, landmarks, 10 Unique Stunt Jump ramps, destructible props, `colliders`, and `mapBuildings`.
- `src/architecture3D.js` — Shared procedural 3D architectural materials (`ARCH_MATS`), masonry/shingle/metal-panel texture generator, recessed-glass/cornice wing builder (`build3DArchitecturalWing`), and instanced high-rise podium, curtain-wall shaft, balcony, window-glow, and rooftop sky-terrace crown builders (`createBatchedBoxInstances`, `buildHighRisePodium3D`, `buildHighRiseTowerShaft3D`, `buildHighRiseRooftopCrown3D`).
- `src/landmarks3D.js` — Native 3D + hybrid photo-facade PBR hero models for core UM landmarks (Michigan Stadium / The Big House, Michigan Union, Law Quad & Lawyers Club Gatehouse, Hatcher Graduate Library North & South, Lurie Bell Tower with 60-bell belfry & twilight uplighting, Angell Hall, Burton Tower, Ross, Hill, Yost, Beyster, Duderstadt).
- `src/kerrytown3D.js` — Procedural 3D models for Kerrytown Market, Zingerman's Deli, Hands-On Museum, Braun Court, and courtyard details.
- `src/stateStreet3D.js` — Native 3D models for State Street & Liberty corridor (Michigan Theater with polychrome diamond tile friezes, neon blade sign, marquee, and ticket booth, plus State Theatre, Literati, Bivouac, Graffiti Alley, Kelsey, UMMA).
- `src/medicalAndArb3D.js` — Procedural 3D models for Michigan Medicine (UH, Mott, Frankel CVC skybridge, Rogel, Kahn, Power Center), North Quad, enhanced Rackham, and Nichols Arboretum.
- `src/northCampus3D.js` — Procedural 3D models for the combined multi-block car-free **North Campus Quad / Gerstacker Grove** (`buildGerstackerGroveQuad3D`: manicured mowed PBR lawn combining 4 blocks between Murfin Ave, Bonisteel Blvd, Beal Ave, and Plymouth Rd, circular Lurie Carillon Plaza with amphitheater seating around Lurie Bell Tower, diagonal & curved paved pedestrian walkways, twin sand volleyball courts with cedar borders & woven nets, swaying timber pergola porch swings, picnic tables, benches, UM bike racks, Maya Lin-inspired Wave Field grassy mounds, and Gerstacker Grove Reflection Pond with cedar boardwalk), dual-atrium **Pierpont Commons** (`buildPierpontCommons3D`), Huron Towers, Earl V. Moore Music School & pond, Stamps/Taubman, Bursley Hall (on Duffield St loop), Ford Robotics, G.G. Brown, NCRC, and the redesigned **Ann Arbor Huron High School Campus** (`buildHuronHighSchool3D`: U-shaped two-story warm brick academic wings with limestone cornice trim & rhythmic recessed windows, glass curtain-wall main entrance atrium with overhanging canopy & twin flagpoles, taller windowless brick gymnasium/auditorium wing with high clerestory windows & metal roof fascia, walkable/drivable terracotta oval running track & River Rats turf field with goalposts, aluminum bleachers & elevated press box, stadium floodlights, twin fenced green/blue outdoor tennis courts, front bus drop-off loop with landscaped monument island, bike racks, and aligned student parking lot).
- `src/downtownAndAmtrak3D.js` — Procedural 3D models for Downtown Main/Ashley storefronts, First National, Fleetwood Diner, Bill's Beer Garden, AADL, modern mixed-use Downtown towers flanking Main Street (`One Fifth Ave Tower`, `Ashley Terrace Tower`, `South Ashley Tower`), Amtrak Station + train, Gandy Dancer, and Argo Canoe Livery.
- `src/southSide3D.js` — Procedural 3D models for the South Side expansion: UM Golf Course (drivable rolling fairways, sand bunkers, ponds, flags, golf carts, and Clubhouse), Eisenhower Pkwy & Briarwood Mall (multi-anchor galleria, drift ring road, landscaped parking lots, and light poles), East Eisenhower & Boardwalk corridor (`Revel & Roll (Colonial Lanes)` bowling alley & arcade with evening neon accents and compact lot, upgraded `The Kensington Hotel` with porte-cochère & looped drives linking to Briarwood's ring road, and mid-rise glass/brick offices `Boardwalk Tech Plaza`, `Victors Way Corporate Ctr`, and `Boardwalk Commons`), `Buhr Park` (`Buhr Park Ice Arena & Pool` pavilion, outdoor lap pool, tennis & basketball courts, walking paths, instanced shade trees, and gentle Sled Hill mound bridging toward Burns Park via Packard / Stone School Rd), reserved future I-94 ring-highway right-of-way & overpasses (`Z: 822..928`), Ann Arbor Municipal Airport (`ARB` 700m drivable Runway 06/24, taxiways, apron, terminal, rotating-beacon control tower, hangars, and parked prop planes), and Costco Wholesale warehouse + drive-through gas station (`771 Airport Blvd`).
- `src/burnsPark3D.js` — Procedural 3D models for the South University (South U) corridor (Good Time Charley's with patio deck & string lights, Rendezvous Hookah Lounge, The Brown Jug, upgraded Rick's American Cafe, South U Galleria/boba/ramen/coffee storefronts, contemporary student residential high-rises `Landmark South U`, `The Hub South U`, and `Zaragon & Six11`, student apartments above retail, bike racks, and vintage globe lamps) and the Burns Park neighborhood (Burns Park centerpiece with baseball diamond, paved walking paths, historic Warming House Pavilion, playground, benches, shade trees, and 68 colorful procedural Ann Arbor Painted Victorian/Queen Anne, Craftsman Bungalow, Tudor Revival, Foursquare & Colonial homes with shingled roofs, brick walkways, twilight/night glowing porch lights, driveways, detached rear garages, hedges, and fences).
- `src/streetscape.js` — Builds asphalt roads, lane markings/bike lanes, raised sidewalks, traffic signals, street signs, and intersection geometry.
- `src/environment.js` — Sky dome, procedural PBR `PMREMGenerator` environment map, and `AtmosphereController` (`Golden Hour`, `Clear Midday`, `Twilight Neon`).
- `src/weather.js` — `WeatherController` cycling `clear`, `autumn`, `snow` (slick grip + AI snowplows), and `rain` (wet reflective roads + headlights).
- `src/characterModel.js` — Procedural 3D articulated human rig builder (students, pedestrians, police, player outfits including winged football helmet).
- `src/player.js` — `PlayerController`, `PLAYER_OUTFITS`, on-foot movement/jump/sprint, weapon inventory/firing, vehicle/aircraft entry/exit, steerable parachute bailout, and river splash handling.
- `src/vehicles.js` — `VEHICLE_TYPES`, `VehicleManager`, 3D vehicle builders, driving/drift/NOS/stunt physics, custom tuning, dynamic ambient traffic streamer, and AI traffic/police/rival steering.
- `src/parkingLots.js` — `PARKING_LOT_DEFS`, `LOT_OCCUPANCY_PROFILES`, `getLotOccupancy()`, `ParkingLotManager`, and `buildAdditionalParkingLotPads3D()` for time-of-day dynamic parked cars across Briarwood Mall, Costco, ARB Airport, Revel & Roll, The Kensington Hotel, Boardwalk Office Park, UM Golf Course Clubhouse, Big House / Crisler, and North Campus lots (shared geometries/materials, lot-level distance culling, zero-pop occupancy scaling, and seamless promotion into drivable `VehicleManager` cars on enter/bump).
- `src/aircraft.js` — `ARB_PLANE_SPAWN`, `buildFlyablePropPlane3D`, and `AircraftManager` for the flyable Wolverine Skyhawk 172 (`N1817M`) single-engine propeller plane at Ann Arbor Municipal Airport (`ARB` Runway 06/24): articulated ailerons/rudder/elevators, spinning propeller + blur disc, twilight/night navigation & strobe lights, ground taxi & takeoff physics, auto-leveling banked flight, soft altitude ceiling & airspace turn-back system, stall/landing/crash recovery, and avionics telemetry.
- `src/jetpack.js` — `JETPACK_SPAWNS`, `buildJetpackMesh`, and `JetpackManager` for 2 hidden GTA-style wearable 3D jetpacks (North Campus behind Ford Robotics & South Side behind ARB Solo Aviation Hangar): instant on-foot pickup/activation, dual bloom thruster flame cones & pooled exhaust puffs, camera-relative flight/boost/glide physics with soft altitude ceiling, rooftop support & collider safety, clean drop (`E`/`J`) and vehicle-entry detach, and telemetry/audio hooks.
- `src/pedestrians.js` — `PedestrianManager` ambient crowd spawning, sidewalk wandering, fleeing, and rival NPC combat.
- `src/police.js` — `PoliceManager` heat/wanted-level escalation, witness checks, pursuit cruiser spawning, evade timer, and bust detection.
- `src/missions.js` — `MISSION_DEFS` and `MissionManager` (beacons, active mission state machine, GPS route updates, rewards, cleanup).
- `src/collectibles.js` — `CollectiblesManager` for 18 hidden 3D weapon pickups and 20 GTA Hidden Packages with milestone cash bonuses.
- `src/shopsAndSafehouses.js` — `VENUES`, `CUSTOM_PAINTS`, `ShopsAndSafehousesManager` (food buffs, M-Den outfits, Maize 'n' Spray customs, safehouses, carports, stunt tracking, and `localStorage` save/load).
- `src/minimap.js` — `MinimapRenderer` for the bottom-left radar and interactive `[M]` full-screen GPS map (zoom, pan, filters, hover inspector, collision-free screen-space labels).
- `src/sideHustles.js` — Repeatable street side hustles (`[V]`) integrated with GPS routing, HUD objectives, and persistent saves.
- `src/touchControls.js` — Mobile/tablet responsive virtual joystick and action buttons.
- `src/audio.js` — Zero-dependency WebAudio `SoundEngine` (engine RPM, procedural piston-propeller blade-chop drone, sirens, crashes, SFX, and procedural synth radio stations).
- `src/pbrTextures.js` — Reusable cached, mipmapped, anisotropic (`renderer.capabilities.getMaxAnisotropy()`) seamless `512x512` tiling PBR material & texture generator (`createTiledPbrMaterial`, `getOverlayPbrDetailMaps`, `configurePbrAnisotropy`, `buildNormalCanvasFromBumpCanvas`) providing world-space scaled albedo, tangent-space normal, and roughness maps for asphalt, concrete, and grass/turf surfaces.
- `src/photoTextures.js` — Active hybrid photo-facade PBR loader (`PHOTO_FACADE_SPECS`, `getPhotoFacadeMaterial`, `createPhotoFacadePanel`) mapping perspective-rectified, aspect-fitted Wikimedia Commons facade crops onto recessed 3D panels with synthesized glass/stone/brick roughness, bump, and twilight-emissive maps (with instant procedural fallbacks).

### `assets/buildings/` (41 files)
Freely licensed Wikimedia Commons architectural reference and PBR facade photographs loaded at runtime by `src/photoTextures.js`:
- Core landmark elevations (`20` files): `angell_hall.jpg`, `beyster_eecs.jpg`, `burton_tower.jpg`, `crisler_center.jpg`, `duderstadt.jpg`, `hatcher_library.jpg`, `hill_auditorium.jpg`, `kerrytown.jpg`, `law_quad.jpg`, `lurie_tower.jpg`, `main_street.jpg`, `michigan_stadium.jpg`, `michigan_theater.jpg`, `michigan_union.jpg`, `nickels_arcade.jpg`, `ross_business.jpg`, `tower_plaza.jpg`, `um_hospital.jpg`, `yost_arena.jpg`, `zingermans.jpg`.
- High-resolution multi-angle facade, Collegiate Gothic stonework/tracery, reading-room/stack-tower, carillon-belfry, scoreboard, portal & night-marquee photographs (`20` files): `hatcher_library_facade.jpg`, `hatcher_library_plaza.jpg`, `hatcher_library_south.jpg`, `law_quad_arch.jpg`, `law_quad_cathedral.jpg`, `law_quad_portal.jpg`, `law_quad_wing.jpg`, `lurie_tower_belfry.jpg`, `lurie_tower_detail.jpg`, `lurie_tower_front.jpg`, `michigan_stadium_aerial.jpg`, `michigan_stadium_colonnade.jpg`, `michigan_stadium_facade.jpg`, `michigan_stadium_scoreboard.jpg`, `michigan_theater_entrance.jpg`, `michigan_theater_facade.jpg`, `michigan_theater_marquee.jpg`, `michigan_union_ballroom.jpg`, `michigan_union_front.jpg`, `michigan_union_night.jpg`.
- `manifest.json` — Attribution manifest listing Wikimedia Commons source titles, URLs, and CC/PD licenses for all 40 photographs.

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
- **Data Structure**: `export const MISSION_CATEGORIES` & `export const MISSION_DEFS` — 23 mission definitions organized into 4 chains (`campus`, `heist`, `south_side`, `rivalry`) with unlock progression:
  `{ id, shortLabel, title, category, order, requires, startX, startZ, reward }`
  - **Campus Chain (`campus`)**: `blue_bus_run` → `buckeye_infiltrators` → `eecs_extraction` → `north_campus_delivery` → `recital_sabotage` → `quad_chaos` → `rooftop_sky_run`
  - **Downtown / Heist Chain (`heist`)**: `zingermans_heist` → `state_street_getaway` → `michigan_theater_heist` → `south_u_night_run`
  - **South Side Chain (`south_side`)**: `briarwood_drift` → `bowling_takedown` → `costco_run` → `sand_trap_sabotage` → `clubhouse_cup_run` → `buhr_stunt_run` → `burns_park_getaway` → `penthouse_express` → `aerial_recon_a2`
  - **Rivalry & Finale (`rivalry`)**: `buckeye_sabotage` (requires both openers) → `arboretum_street_race` → `big_house_finale` (requires all 3 original chain finales)
- **Trigger Zones**: `MissionManager.rebuildStartBeacons()` spawns rotating category-colored `createBeaconMesh()` cylinders/rings only for **unlocked, uncompleted** story missions (1–4 beacons active at a time during the campaign). Once all 23 story missions are completed, a single replayable beacon stays active in the world/radar (switchable by clicking any completed mission on the `[M]` map with the `COMPLETED` layer toggled on). In `MissionManager.update(dt, player)`, free-roam trigger fires when:
  `Math.hypot(player.x - def.startX, player.z - def.startZ) < 4.6 && (!player.inVehicle || Math.abs(player.inVehicle.speed) < 18)`.
- **Key Functions / Methods**:
  - `isAllCompleted()`, `isMissionUnlocked(def)`, `getUnlockedUncompleted()`, `getCompletedMissions()`, `setReplayMission(missionId)` — progression graph queries & post-campaign replay selection.
  - `rebuildStartBeacons()` — creates/clears start beacons for currently unlocked uncompleted missions (or the single active replay beacon).
  - `startMission(def, player)` — initializes `this.active` state, spawns mission vehicles/peds/briefcase, sets `objective`, `timer`, and `targetPos`.
  - `update(dt, player)` — checks start triggers, updates countdown timer, stages, objective beacon, and GPS route (`computeGpsPath`).
  - `completeMission(player)` — grants cash, restocks unlocked weapon ammo, clears wanted level, records `this.completed.add(def.id)` (auto-saved by `main.js`), emits unlock toasts for newly unlocked missions, and calls `cleanupMissionEntities()`.
  - `failMission(reason)` — cleans up spawned entities and resets beacons.
  - `getMapMarkers()` / `getCompletedMapMarkers()` — supplies typed story/objective/completed markers to `MinimapRenderer` (filtered independently of Side Hustles via `[M]` map layer toggles).

---

## 4. City & Building Pipeline

- **Construction Files**:
  - Primary orchestrator: `src/worldBuilder.js` (`buildAnnArborWorld(scene)`).
  - Shared procedural primitives: `src/architecture3D.js` (`ARCH_MATS`, `getMasonryMaterial`, `build3DArchitecturalWing`, `createBatchedBoxInstances`, `buildHighRisePodium3D`, `buildHighRiseTowerShaft3D`, `buildHighRiseRooftopCrown3D`).
  - District/landmark builders: `src/landmarks3D.js`, `src/kerrytown3D.js`, `src/stateStreet3D.js`, `src/medicalAndArb3D.js`, `src/northCampus3D.js`, `src/downtownAndAmtrak3D.js`, `src/southSide3D.js`, `src/burnsPark3D.js`.
  - Roads/sidewalks/signs: `src/streetscape.js` driven by `src/worldData.js`.
- **How `.jpg` Files in `assets/buildings/` Are Mapped to Materials**:
  - `src/photoTextures.js` defines `PHOTO_FACADE_SPECS` (mapping keys like `law_quad_cathedral_window`, `hatcher_single_reading_bay`, `lurie_bronze_chevron`, `michigan_union_ballroom_bay`, `michigan_theater_east_frieze`, `michigan_stadium_scoreboard_m` → `./assets/buildings/*.jpg` with normalized crop rectangles `[u0, v0, u1, v1]`, optional `keystoneTop` rectification, output dimensions, and `surfaceProfile`).
  - `getPhotoFacadeMaterial(photoKey, fallbackMat, options)` clones `fallbackMat` immediately so rendering never blocks or breaks offline/in headless JSC, deduplicates HTTP image loads per URL, aspect-fits/rectifies the cropped facade, and synthesizes per-pixel `bumpMap`, `roughnessMap` (smooth reflective window glass vs. matte brick/carved stone/glazed tile), and optional `emissiveMap` for twilight/night window & marquee glow.
  - `createPhotoFacadePanel(photoKey, fallbackMat, opts)` mounts a recessed PBR photo-facade slab inside projecting 3D stone/brick jamb pilasters, header lintels, and sills (`landmarks3D.js` and `stateStreet3D.js`).
- **Bounding Boxes & Collision Registration**:
  - In `src/worldBuilder.js`, `placeLandmark3D(meshGroup, { x, z, w, d, h, label, minimapColor, plazaPad, brickPlaza, collide = true })` positions the 3D group, adds an optional plaza apron, pushes `{ minX: x - w/2, maxX: x + w/2, minZ: z - d/2, maxZ: z + d/2, height: h + 4, label }` into `colliders`, and pushes `{ x, z, w, d, color, label }` into `mapBuildings`.
  - `add3DBuilding(...)` wraps `build3DArchitecturalWing(...)` + optional signage and delegates to `placeLandmark3D(...)`.
  - Custom walk-in / drive-through structures (Big House bowl & tunnels, Nickels Arcade galleria, full-block 4-sided Law Quadrangle with 3 open Gothic gatehouse archways, Crisler Center, Huron River Quay barriers) push split wing AABBs directly to `colliders`.

---

## 5. Rules for Future Edits

- **Keep changes modular**: Add new landmarks in district `*3D.js` modules, reusable facade parts in `src/architecture3D.js`, and new systems in dedicated `src/*.js` files wired through `src/main.js`.
- **Preserve existing collision bounds**: When upgrading building visuals, keep the same `(x, z, w, d, h)` footprint registered with `placeLandmark3D()` / `colliders` so stunt ramps, shops, carports, pickups, and parked cars never clip into geometry.
- **Separate mission data from engine logic**: Define mission metadata/coordinates in `MISSION_DEFS` (or future data modules) and keep core rendering, physics, and world collision logic decoupled from mission-specific rules.
- **Follow repo guardrails**: Keep `?v=<N>` query params synced across `index.html` (`styles.css`, `main.js`, and `<script type="importmap">`), serve locally via `python3 server.py`, run `python3 .agents/skills/jsc-game-verify/scripts/verify_game.py` before committing, and auto-commit/push to `origin main`.
