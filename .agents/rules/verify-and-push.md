---
trigger: always_on
---

# Verify, Commit, and Push Workflow

- After modifying game code and verifying changes with `python3 .agents/skills/jsc-game-verify/scripts/verify_game.py`, always stage, commit with a concise descriptive message, and push changes to `origin main` automatically without asking for confirmation.
- Keep `src/*.js` compatible with `verify_game.py`'s ES module audit and JSC bundler:
  - Only use static `import { ... } from '...'` for `'three'` or local `src/*.js` modules. Lazy-load Three.js addons (e.g., `three/addons/loaders/GLTFLoader.js`) with dynamic `import(...)`.
  - Write exported async functions as `export const fn = async function fn(...)` rather than `export async function fn(...)` so the bundler strips `export` cleanly.
