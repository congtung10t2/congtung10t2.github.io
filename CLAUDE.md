# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Personal portfolio site (Create React App, JS, React 18, react-router v7) deployed to GitHub Pages at `congtung10t2.github.io`. It embeds a separate, framework-free Three.js game ("PokéLands 3D") served from `public/game/`.

## Commands

```bash
npm start          # dev server at http://localhost:3000
npm run build      # production build to build/
npm test           # CRA/Jest watch mode
CI=true npm test -- --watchAll=false -t "name"   # single run / single test
```

There is no separate lint script; ESLint runs via CRA (`react-app` config) during `start`/`build`.

- `src/App.test.js` is the unmodified CRA stub (looks for "learn react") and fails against the current `App`. Don't treat it as a regression signal.
- `src/components/` (Contact, Home, Portfolio) is not imported anywhere; the live UI is `src/App.js`.
- Deploy: `.github/workflows/deploy.yml` builds on push to `main` (`npm ci`, `npm run build` with `CI=false` so lint warnings don't fail the build) and publishes `build/` to Pages. Pushing to `main` deploys.

## Architecture

### React shell (`src/`)
- `index.js` defines routes: `/` → `App`, `/game` → `pages/Game`, `/anniversary` → redirect to `/game`.
- `App.js` is the whole home page. Project cards are data-driven from `src/projects.js` (fields: `title`, `cat`, `desc`, `image`, `url`, `cta`, `tags`, `c` = two-color fallback cover). Add or edit portfolio entries there; filter categories are derived from `cat`.
- `pages/Game.js` just renders an `<iframe>` pointing at `${PUBLIC_URL}/game/index.html`. The game is not bundled by webpack.
- Because it's `BrowserRouter` on GitHub Pages, deep links like `/game` only work when navigated to from within the app (no `404.html` fallback exists in `public/`).

### Game (`public/game/`)
Plain browser JS, no build step, no modules. Three.js r128 is loaded from a CDN. Edits to these files are served as-is (CRA copies `public/` untouched).

- **All scripts share one global scope.** `index.html` loads them via `<script>` tags in a fixed order, and later files rely on globals declared by earlier ones (`renderer`, `camera`, `keys`, `$`, `lam`, `bx`, … from `core.js`). Adding a file means adding a script tag in the correct dependency position; `main.js` must stay last (it owns the input handlers and `loop()`).
- Rough layering, in load order: `core` (renderer/shared helpers) → `data`/`world-data` (monsters, moves, map config) → `terrain`/`models`/`npcs`/`world` (scene building) → `dialog`/`quest`/`team`/`tween`/`fx` → `battle` (battle scene, separate `bScene`/`bCam`) → `menu`/`prebattle` → `touch` (mobile joystick/menu button) → `main` (game loop switches between overworld and battle rendering).
- UI is plain DOM elements defined in `index.html` (HUD, dialog, battle boxes, `#preBattle`, touch controls) and styled by `css/style.css`; JS reaches them via `$(id)`.
- Two control schemes (keyboard or touch) are selected on the title screen via `pickControl()`.
