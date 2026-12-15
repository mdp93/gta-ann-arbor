---
description: Project rules for GTA Ann Arbor, including mandatory Git auto-commit and push after adding new features or bug fixes.
---

# GTA: Ann Arbor — Agent Rules

## 1. Mandatory Auto-Commit & Push on Feature / Bug-Fix Completion
- **Always Auto-Commit**: Whenever you finish implementing and verifying a new feature, map expansion, gameplay improvement, or bug fix in this repository, **automatically stage and commit** the changes to Git with a clear, descriptive commit message (`git add -A && git commit -m "..."`).
- **Push to GitHub**: Push committed updates to `origin` (`https://github.com/mdp93/gta-ann-arbor.git`) so the GitHub repository stays up to date after every feature iteration.
- **Secret Hygiene**: Never commit API keys, `.env` files, or credentials.

## 2. Module Versioning & Server Conventions
- Whenever modifying any `src/*.js` module or `styles.css`, increment the `?v=<N>` query parameter across `<script type="importmap">`, `<link rel="stylesheet">`, and `<script type="module" src="./src/main.js?v=<N>">` in `index.html` so browsers load a consistent module graph.
- Never use single-threaded `HTTP/1.0` `SimpleHTTPRequestHandler`; serve locally via `python3 server.py` (`http.server.ThreadingHTTPServer`, `HTTP/1.1`, `request_queue_size = 128`) so parallel ES module bursts (`23+` modules) never drop connections or freeze title-screen launch handlers.
- Keep UI start transitions (`#title-screen` -> `#hud`) independent of optional WebAudio/storage initialization inside `try/catch` guards.

## 3. 3D World, Rendering, Traffic & Verification Invariants
- **No Coplanar Z-Fighting**: Never stack terrain, grass, plaza, or water planes at identical `Y` coordinates (`>= 0.04m` separation), and back perimeter barriers (e.g., Huron River Quay) with `world.colliders`.
- **Zero POI / Collider Overlap**: Stunt ramps, shop/safehouse doorways, personal garage carports, hidden pickups, and parked cars must never overlap `world.colliders`, river water, or each other.
- **Conflict-Free Keybindings**: Never bind meta toggles (weather, lighting, shops, map) to `W/A/S/D`, `Space`, `Shift`, `F`, `Q`, `E`, or `B`.
- **2D GPS Map Labels**: Screen-space map labels (`src/minimap.js`) must register padded AABBs and skip colliding/lower-priority labels based on zoom and filter mode.
- **Citywide AI Traffic**: Distribute initial traffic evenly across all `ROADS` edges, exclude curb-parked cars outside the immediate travel lane from AI braking, use deterministic intersection tie-breakers, and recycle distant vehicles around the player.
- **Pre-Commit Gate**: Run `.agents/skills/jsc-game-verify/scripts/verify_game.py` (following the `jsc-game-verify` skill) and confirm all checks pass before committing and pushing.
