# Titanic 3D Museum

## Synopsis

I went through poems, pain, and tears this month, experimenting with different languages, fixating on how to make the perfect ship replica. Making a 3D dynamic museum *Titanic* replica was harder than I thought, but I finally have it, and my dream became true. Dream it, feel it to the fullest, or don't. I was consumed, drowned by the Titanic, but I finally have it, and now it is all mine, mine!!

---

A browser-based 3D replica of the *RMS Titanic*, built in **Three.js**, bundled with **Webpack**, and guarded by a zero-tolerance Node.js verification gate.

This isn't a generic template or a quick asset drop. Every section of the ship—the hull, the superstructure, the decks, the fine details, the water underneath, and the buoyancy physics keeping her seated—lives in its own ES module, wired together into a single scene and locked behind an automated test gate so nothing breaks quietly. 

## The Ship (Architecture)

The project is split into focused modules under `src/` so the ship can be shaped, tuned, and rebuilt piece by piece:

- **`src/main.js`** — Brings the whole scene to life: Three.js renderer, camera, lighting, animation loop, and module orchestration.
- **`src/ocean.js`** — Exports `createOcean` for the water surface.
- **`src/hull.js`** — Exports `createHull` for the ship's hull geometry.
- **`src/decks.js`** — Exports `createSuperstructure` for the decks and superstructure rising above the waterline.
- **`src/details.js`** — Exports `createDetails` for the fine structural and deck details that make a silhouette feel like the real vessel.
- **`src/buoyancy.js`** — Exports `createBuoyancyController` to control how the ship sits and responds on the water.
- **`src/test.js`** — The automated verification gate (`npm test`).

## How It Is Built

Instead of loading a pre-made external 3D model, the entire scene is constructed programmatically in Three.js and assembled at runtime:

1. **Modular Scene Construction** — Each part of the vessel and environment is built inside its own factory function (`createOcean`, `createHull`, `createSuperstructure`, `createDetails`) and returned as Three.js objects/groups.
2. **Scene Assembly & Lighting (`src/main.js`)** — The entry module initializes the WebGL renderer, camera, and lighting, calls each factory module, and mounts the hull, superstructure, and deck details together as the ship assembly over the ocean plane.
3. **Dynamic Buoyancy & Animation Loop (`src/buoyancy.js`)** — `createBuoyancyController` encapsulates the motion logic so the ship's vertical heave, pitch, and roll stay synchronized with the ocean state on every animation frame rather than sitting frozen in space.
4. **Bundling for the Browser (Webpack)** — Webpack resolves all ES module imports starting from `src/main.js`, bundles the Three.js code into `dist/bundle*.js`, and `html-webpack-plugin` injects it into `dist/index.html`.
5. **Automated Quality Gate (`src/test.js`)** — Before anything is committed, the Node.js test runner validates file integrity, JS syntax, import hygiene, module export contracts, ESLint flat-config rules, a full production Webpack build, and the generated `dist/` artifacts.

## Project Structure

```text
titanic-museum/
├── index.html
├── package.json
├── webpack.config.js
├── eslint.config.js
├── .prettierrc
├── src/
│   ├── main.js
│   ├── ocean.js
│   ├── hull.js
│   ├── decks.js
│   ├── details.js
│   ├── buoyancy.js
│   └── test.js
└── dist/               # Production bundle output