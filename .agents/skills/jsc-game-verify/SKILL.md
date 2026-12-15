---
name: jsc-game-verify
description: >-
  Run headless end-to-end verification of GTA: Ann Arbor ES modules, DOM/importmap wiring,
  3D collider and POI separation, zero-overlap GPS map labels, weather/season states,
  localStorage save/load, and 15-second AI traffic flow using WebKit JavaScriptCore (jsc).
  Use before committing any code change to gta-ann-arbor.
---

# GTA: Ann Arbor Headless Verification (`jsc`)

Because this project has no `node`/`npm` build step and uses native browser ES modules with Three.js `0.170.0`, verify all modules headlessly with Python + macOS WebKit `jsc` before committing.

## Steps

1. Run the verification suite from the repository root:
   `python3 .agents/skills/jsc-game-verify/scripts/verify_game.py`
2. Confirm every check passes with exit code `0`:
   - `index.html` `<script type="importmap">` JSON validity, synced `?v=<N>` query params across `styles.css`, `main.js`, and every `src/*.js` module, plus zero missing `getElementById` references from `src/main.js`.
   - Zero ES module import/export mismatches across `src/*.js`.
   - Zero overlap between `world.colliders` / Huron River and all 10 stunt ramps, 8 venues, 2 safehouse carports, pickups, and parked cars.
   - Weather & Season cycling (`clear` -> `autumn` -> `snow` with snowplows -> `rain`) and clean material restoration.
   - `localStorage` save/load round-trip and custom garage vehicle respawning.
   - Zero screen-space label AABB overlaps on the `[M]` GPS map across zoom levels (`1.0x`, `1.8x`, `3.0x`) and filter modes.
   - 15-second traffic simulation confirming >=50 moving ambient cars across >=5 districts with >=82% active movement (no gridlock).
   - `src/main.js` click launch (`HIT THE STREETS` hides `#title-screen` and reveals `#hud`) and key dispatch (`M`, `Y`, `G`).
3. If any check fails, fix the underlying code before committing or pushing.
