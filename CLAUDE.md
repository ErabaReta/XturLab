# CLAUDE.md

Working name: **Astrolabe**. A web-first (PWA) sky app: see where the Sun, Moon, planets, stars and satellites are from your GPS position, through walls, clouds and the ground. Two control styles share one scene: **sensor mode** (phones, VR) and **free navigation** (drag / mouse / keyboard, desktop). A space view lets you fly around Earth. Cross-promoted with the short-video channel *The Polymath Scroll*.

Priorities, in order: **correct astronomy → smooth on cheap phones → clean, minimal UI → easy to replace parts.**

---

## Stack (do not change without asking)

- **Vite + TypeScript** (strict). Package manager: **pnpm** (workspaces). TypeScript is pinned to **6.0.x** until `typescript-eslint` and `svelte-check` support TypeScript 7.
- **Svelte 5** for UI. Use **runes only** (`$state`, `$derived`, `$effect`, `$props`). No Svelte 4 syntax (`export let`, `$:`, writable stores as the default).
- **Tailwind CSS v4** (`@tailwindcss/vite`, CSS-first config). No other CSS framework.
- **Three.js** for rendering, only inside `render/three/`.
- **astronomy-engine** (Sun/Moon/planets) and **satellite.js** (SGP4), only behind interfaces in `core`.
- **valibot** for runtime validation of external data.
- **vite-plugin-pwa** for install + offline.
- **Vitest** for unit tests. **Playwright** for a small smoke test.
- Not used: React, Next.js, SvelteKit, UI component kits, state libraries.
- `apps/api` (NestJS) comes **later**. Do not create it until asked.

---

## Repo structure

```
astrolabe/
├── CLAUDE.md
├── pnpm-workspace.yaml
├── packages/
│   ├── core/                  # pure TS. Runs in browser, Web Worker and Node
│   │   └── src/
│   │       ├── time/          # UTC, Julian date, sidereal time
│   │       ├── coords/        # frame conversions (equatorial ↔ horizontal ↔ ECI …)
│   │       ├── ephemeris/     # Ephemeris interface + AstronomyEngineEphemeris
│   │       ├── satellites/    # SatellitePropagator interface + SatelliteJsPropagator
│   │       ├── catalog/       # star/constellation types and parsing
│   │       ├── scene/         # SkyObject, CameraState, buildScene()
│   │       └── index.ts       # the ONLY public entry point of core
│   └── data/                  # static datasets + scripts that build them (star catalog JSON, constellation lines)
└── apps/
    └── web/
        ├── public/
        ├── vite.config.ts
        └── src/
            ├── main.ts
            ├── app/           # wiring only: creates core, renderer, input, mounts UI, runs the loop
            ├── render/
            │   ├── renderer.ts        # the interface
            │   └── three/             # ThreeRenderer + its shaders/helpers
            ├── input/         # CameraController interface + SensorController, DragController, XRController
            ├── platform/      # the ONLY place touching browser APIs (geolocation, orientation, permissions, storage, network)
            ├── workers/       # satellites.worker.ts
            ├── ui/
            │   ├── components/        # generic: Button, Panel, BottomSheet, Toggle…
            │   ├── features/          # one folder per feature: object-info/, search/, settings/, mode-switch/, onboarding/
            │   ├── state/             # *.svelte.ts rune-based state modules
            │   └── styles/            # app.css, Tailwind theme tokens
            └── i18n/          # en.json, fr.json, ar.json + tiny t() helper
```

Every module folder exposes its public API through `index.ts`. Import from the folder (`@core`, `../input`), never from deep internal files of another module.

Naming:
- TS files `kebab-case.ts`. Svelte components `PascalCase.svelte`. Rune state files `name.svelte.ts`.
- Interfaces are plain nouns (`Renderer`, `Ephemeris`). No `I` prefix.
- Adapters are `<Library><Interface>`: `ThreeRenderer`, `AstronomyEngineEphemeris`, `SatelliteJsPropagator`.
- Path aliases: `@core` → `packages/core/src`, `@web` → `apps/web/src`.

Keep files under about 300 lines. Split by responsibility when they grow.

---

## Architecture rules (hard)

Allowed dependency directions:

```
ui ──► ui/state, i18n, @core (types + pure helpers)     render ──► @core (types)
input ──► @core, platform     platform ──► @core (types)     workers ──► @core
app ──► everything (wiring)   @core ──► nothing app-specific
```

- `@core` never imports `three`, `svelte`, DOM or `window`. It must run in a Web Worker and in Node.
- `render/` never imports `ui/` or `input/`. It receives `SkyObject[]` and `CameraState` and draws them. Nothing else.
- `input/` outputs a `CameraState`. It never imports Three.js.
- `ui/` never imports `three`, `render/`, `input/`, `platform/` or `app/`. What the UI can *do* arrives as an `actions` prop from `app/`. The UI **never receives per-frame data** (camera direction, positions). The UI only reads slow state: selection, settings, search, status.
- Browser APIs (`navigator.*`, `DeviceOrientationEvent`, `localStorage`, `fetch`) are used **only** in `platform/`. Wrappers return results, never throw:
  `type Result<T> = { ok: true; value: T } | { ok: false; reason: string }`.
- Third-party libraries sit behind our own interfaces so they can be replaced: Three.js → `Renderer`, astronomy-engine → `Ephemeris`, satellite.js → `SatellitePropagator`. Keep these interfaces **small**. Add methods only when a real feature needs them.
- Enforce the rules with `dependency-cruiser` in CI (`pnpm lint:deps`). ESLint also bans `Date.now()` / `new Date()` outside `platform/`, and browser globals in `@core`.

---

## Astronomy correctness (most important)

The audience trusts this app. A wrong position is worse than a missing feature.

- **Units internally:** angles in **radians**, distances in **km** (Earth/satellite frames) or **AU** (heliocentric), time in **UTC**. Convert to degrees and local time **only in the UI**.
- **Name the unit and frame in variable names:** `altRad`, `azRad`, `raRad`, `decRad`, `distKm`, `posEciKm`. Azimuth is measured from **true north, eastward**.
- Frames are explicit types (`Horizontal`, `Equatorial`, `Ecliptic`, `Eci`), not anonymous `[x, y, z]`.
- Correct the compass for **magnetic declination** (magnetic → true north).
- **Time and location are app state, not direct reads.** Never call `Date.now()` / `new Date()` or read GPS directly in `@core`, `render/`, `input/` or `ui/`. Everything reads two state objects:
  - `SimClock`: `{ simEpochUtcMs, realEpochUtcMs, timeRate }` (1 = real time, 0 = paused). Sim time = `simEpochUtcMs + (realNow − realEpochUtcMs) × timeRate`, via `simTimeUtcMs()`. Defaults to real time.
  - `Observer`: `{ latRad, lonRad, altKm, source: 'gps' | 'manual' | 'session' }`. Defaults to the device location.
  Only `platform/` reads the real clock and GPS and writes them into this state. This keeps the time slider, manual city picker, "sky from elsewhere", tests with fixed location/time, and future multiplayer (a GM controlling time and teleporting people) as simple state changes.
- Filter GPS jitter in `platform/`: update `Observer` only when the position changes meaningfully (≈ 1 km). Small changes make no visible difference to the sky.
- **Refraction:** `Ephemeris` returns *airless* apparent topocentric positions (tested against JPL Horizons `APPARENT=AIRLESS`). `buildScene()` then applies standard refraction (Sæmundsson, Meeus eq. 16.4) so the sky matches what the eye sees.
- Never invent constants or formulas. Every constant has a source in a comment (IAU, USNO, JPL, Meeus *Astronomical Algorithms*).
- Every `@core` function that outputs a position has a test against a reference value (JPL Horizons or Stellarium), with the tolerance and the reference source in the test.
- If unsure about an astronomical fact, **say so and ask**. Do not guess.

---

## UI / UX principles

- **The sky is the hero.** A full-screen canvas. UI floats on top and stays minimal. No permanent toolbars covering the sky.
- **Dark-first.** Translucent panels (`backdrop-blur`, subtle border, soft shadow, rounded corners).
- **Red night mode:** one toggle tints the whole UI and scene red to keep the user's eyes adapted to the dark.
- **Mobile-first, thumb zone.** Main controls at the bottom. Touch targets ≥ 44 px. Details open in a **bottom sheet**, not a modal.
- **Tap an object → info card:** name, type, altitude/azimuth, rise/set times, distance, one short "did you know". Optional link to a Polymath Scroll episode.
- **Input is chosen by device capability, never by "mobile vs desktop" or user agent:**
  - Drag (touch or mouse) is always available on every device.
  - The sensor option appears only on touch devices, and stays only if real orientation data arrives after permission. Desktops never show it. A tablet or 2-in-1 with working sensors does.
  - On phones, start in drag mode and offer a clear "Use motion" button. Remember the user's choice in settings.
- **Layout is chosen by screen size, separately from input:** small screens use bottom controls and bottom sheets; large screens use a side panel, hover tooltips and keyboard shortcuts. `input/` decides controls and `ui/` decides layout; neither depends on the other.
- **Permissions:** explain first, ask on a button tap (iOS requires a user gesture). Never ask on page load.
- **Every failure has a graceful state:**
  - no GPS → manual city picker
  - no or denied sensors → drag mode, automatically
  - offline → cached data plus "satellite data from N days ago"
  - WebGL unavailable → a clear message, not a blank screen
- **Motion:** subtle, 150–250 ms. Respect `prefers-reduced-motion`.
- **Accessibility:** contrast AA, `aria-label` on icon buttons, keyboard navigation on desktop, never color-only meaning.
- **i18n from day one:** no hardcoded user-facing strings. Languages: EN, FR, AR. **RTL support** using logical properties (Tailwind `ms-`/`me-`/`ps-`/`pe-`, `start`/`end`).
- **Design tokens** (colors, radii, spacing, fonts) live only in the Tailwind theme in `ui/styles/`. No ad-hoc hex values in components.
- Icons: `lucide` (Svelte package).

---

## Performance rules

Target: a smooth 60 fps on a **cheap Android phone**. Test there, not only on a good phone.

- Use `renderer.setAnimationLoop` (required for WebXR too).
- **No allocations in the render loop.** Reuse vectors, matrices and arrays.
- Update rates: camera every frame; Moon ≈ 1 Hz; Sun and planets slower; satellites 1–2 Hz in a **Web Worker**, interpolated in between. Transfer `Float32Array` buffers, not object arrays.
- Stars and satellites: one `THREE.Points` or `InstancedMesh` each. Never one mesh per object.
- Cap `devicePixelRatio` at 2.
- Lazy-load heavy, optional parts with dynamic `import()`: space mode textures, VR, large catalogs.
- Compressed textures (KTX2) with smaller variants on mobile.
- Bundle budget: initial JS ≤ 300 KB gzipped. Check with `rollup-plugin-visualizer` before adding anything heavy.
- Profile before optimizing. Port to WebAssembly only when the profiler proves a hotspot.

---

## Reliability: don't break, don't crash

- TypeScript `strict`, `noUncheckedIndexedAccess`, no `any`, no non-null `!` without a comment explaining why.
- **Validate all external data with valibot at the boundary:** fetched TLEs, catalog files, anything read from `localStorage`.
- Satellite propagation can fail (decayed satellite, bad TLE). Skip that object and log it. Never throw inside the render loop.
- Handle **WebGL context loss** (`webglcontextlost` / `webglcontextrestored`) and rebuild GPU resources.
- Wrap each UI feature in `<svelte:boundary>` so a UI bug never kills the sky view.
- Global `error` and `unhandledrejection` handlers log to one place (`platform/log.ts`).
- Dispose Three.js geometries, materials and textures when objects are removed.
- Persisted settings carry a `version`. Migrate or reset on mismatch, never crash.
- Service worker: on a new version, show "Update available → reload". Never force-reload mid-session.
- Everything time-based uses UTC internally. No local-timezone math in `@core`.

---

## Security and privacy

- **The user's location never leaves the device by default.** Positions are computed locally. If a server feature later needs location (pass alerts), round it to about 0.1° and say so in the UI.
- **No secrets in the frontend.** Every `VITE_*` variable is public and ends up in the bundle. API keys (AI, weather, payments) live only on the server.
- Content-Security-Policy and security headers are set at the host. No inline scripts, no `eval`, no `{@html}` with external data.
- HTTPS only (sensors require it anyway).
- Dependencies: few, well known, lockfile committed. **Ask before adding any dependency.** Run `pnpm audit` in CI.
- Server (later): premium status is always checked server-side (never trust a client flag), auth on paid endpoints, rate limiting, CORS allowlist, input validation, Cloudflare in front for bot protection.

## Protecting the app from copying (realistic)

Anything sent to a browser can be copied. Don't fight that with heavy obfuscation: it slows the app and doesn't stop anyone determined. Instead:

- Production builds are minified. **Do not publish source maps**; upload them only to the error tracker if one is added.
- Keep the valuable parts **server-side**: paid features, AI prompts, curated content, cached data APIs.
- Server endpoints require tokens and are rate-limited, so a clone can't use our server at our cost.
- A proprietary `LICENSE` (all rights reserved) and Terms of Use make clones on app stores removable through takedown requests.
- The real moat is the brand, the channel and frequent updates.

---

## Testing

- `@core`: Vitest unit tests with reference values (see "Astronomy correctness").
- `platform/`: tests with mocked browser APIs, including the "permission denied" and "unavailable" paths.
- Playwright smoke test: app loads, canvas renders, drag mode moves the view, no console errors.
- Manual check of each feature on a real phone before calling it done.

---

## How to work in this repo (instructions for Claude)

- Work in **small steps**: one feature per change, and the app stays runnable after each one.
- Before saying a task is done, run: `pnpm check && pnpm lint && pnpm lint:deps && pnpm test && pnpm build` (or `make verify`).
- Don't add dependencies, change the stack, or change the architecture rules or public interfaces without asking first.
- Prefer simple, readable code over clever code. Comment the *why*, not the *what*.
- When a convention changes, update this file in the same change.

## Commands

Each has a `make` shortcut (`make` lists them; `make verify` runs all checks).

```
pnpm dev          # start the web app (http, also on the LAN)
pnpm dev:phone    # same over self-signed https: needed for GPS (and sensors) on a phone
pnpm format       # prettier
pnpm build        # production build
pnpm check        # svelte-check + tsc
pnpm lint         # eslint
pnpm lint:deps    # dependency-cruiser architecture rules
pnpm test         # vitest
pnpm test:e2e     # playwright smoke test
```

## Roadmap (current phase in bold)

1. **Skeleton + interfaces; Sun and Moon from GPS in drag mode**
2. Sensor mode (Android + iOS permission flow, declination correction, smoothing)
3. Stars + constellation lines
4. Planets
5. Satellites (Web Worker, TLE caching)
6. PWA: install + offline
7. Space view (free flight around Earth) + transition from the ground
8. Red night mode, i18n (EN/FR/AR), polish
9. `apps/api`: TLE cache, alerts, paid features
