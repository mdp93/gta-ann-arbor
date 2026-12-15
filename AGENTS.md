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
- Serve locally via `python3 server.py` (which uses `http.server.ThreadingHTTPServer` with `HTTP/1.1` and `request_queue_size = 128` to serve all 23+ ES modules concurrently without dropping connections).
