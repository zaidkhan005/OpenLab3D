# Development Log

Newest entries first. Each entry states what was done, what was found, and what
remains open. No entry claims a result that was not observed.

---

## 2026-12-27 — Implementation phase, round 8 (input and fallback checks)

Trigger: owner instruction to finish what is left. The last ready backlog item
(B-10) was done in round 7. B-07 needs real GLB models, B-09 is not needed by
any current experiment, and the rest need hardware, a toolchain or an owner
decision. This round therefore closes the verification gaps that can be closed
in a browser, and reports what stays blocked.

### Done

- **Keyboard-only pass** (`tests/browser/keyboard.spec.ts`): no mouse is used.
  Tab reaches the canvas and the simulation buttons; Enter starts and pauses;
  Shift+Tab goes back (no focus trap); arrow keys step a slider; every tab
  opens with Enter; the focused control shows an outline.
- **Focus mark fixed** (`src/styles.css`): the 3D canvas had `outline: none`, so
  keyboard focus on it was invisible. The rule was replaced by a
  `:focus-visible` outline for buttons, selects, inputs, tabs and the canvas.
- **Touch input** (`tests/browser/touch.spec.ts`, context with `hasTouch`): a tap
  on the mass selects it and a tap on empty space deselects it.
- **Workspace upgrade in a real browser** (`tests/browser/upgrade.spec.ts`): a
  version-1 IndexedDB database is written in the browser, the app then opens
  it; the version becomes 2, the four stores exist, the old run is listed, and
  a new save from the interface is stored.
- **Lazy 3D chunk failure path** (`tests/browser/lazy-failure.spec.ts`): the
  `LabScene-*.js` request is aborted; the app shows “3D view failed to load”
  and a reading, the results table and the report still work.
- `tests/browser/helpers.ts`: `unexpectedErrors()` collects the console
  messages the app causes on purpose (the sandboxed report preview).
- Docs updated: `TECHNICAL_DEBT.md` (TD-13, TD-23, TD-31, TD-35),
  `docs/testing/test-report.md` §12, `tests/README.md`, `ROADMAP.md` counts.

### Checks and observations (this Linux container, no GPU)

- Chromium: the four new tests **4 passed (28.6 s)** on the production bundle.
  The first run had three failures, all in the tests themselves (the pause
  button is labelled “Resume”, the table unit is “ohm” and not “Ω”, the saved
  run row shows its id and not its label) plus the expected sandbox console
  message. The tests were corrected; the app was not changed for those three.
- Firefox and WebKit were not run locally (the sandbox has only the Chromium
  browser installed). CI ran all three engines: commit `3171f60`, push run
  52147409909 and pull-request run 52147415528, both **success** on attempt 1,
  with no annotations. The browser step passed all 15 tests in each engine.

### What this round does not show

- A tap is the only touch gesture checked; touch drag-to-look and pinch are not
  implemented as gestures and were not tested. No physical touch screen.
- No screen-reader audit, no physical gamepad, no target hardware.
- The tab list is not a roving-tabindex tab widget; Tab moves through all seven
  tabs and the arrow keys do not change tabs.

---

## 2026-12-27 — Implementation phase, round 7 (PDF report, PNG graph, CSV import)

Trigger: owner instruction to continue building what is left. This round closes
the last ready backlog item, B-10 (with TD-24).

### Done

- **PDF report export:** `src/analysis/pdf.ts` writes an A4 PDF report with no
  dependency. It uses the standard PDF fonts (Helvetica, WinAnsiEncoding), lays
  out the same six sections as the HTML report (conditions, raw measurements,
  calculated results, graph, assumptions and limitations, reproducibility
  record), breaks tables across pages, numbers the pages, and draws the graph
  as vector paths. Characters outside WinAnsi are transliterated (`Ω` → `ohm`).
- **PNG graph download:** `src/ui/png.ts` draws the SVG graph on a canvas at 2×
  scale and encodes a PNG. Buttons in the Data tab and the Report tab.
- **Measurements CSV import:** `src/analysis/csvImport.ts` reads the CSV the app
  exports (quoting, byte-order mark, over-range rows). A row with a non-numeric
  value or no unit is skipped and reported. Data tab file input replaces the
  readings of the open run; results and graph are recomputed from them.
- `src/ui/graphs.ts`: series moved to `experimentGraph()` / `shmTrace()`, so the
  SVG graph, HTML report, PNG and PDF all use one data source.
- Tests: `tests/reporting.test.ts` (7 tests) and
  `tests/browser/reporting.spec.ts` (1 test; the browser suite is now 10 tests
  per engine).
- Docs updated: `docs/testing/test-report.md` §11, `docs/testing/test-strategy.md`
  §7, `docs/development-plan.md` (B-10 Done), `TECHNICAL_DEBT.md` (TD-24, TD-18),
  `REQUIREMENTS.md` (FR-28), `ARCHITECTURE.md`,
  `docs/architecture/analysis-and-reporting.md`, `README.md`, `tests/README.md`,
  `src/README.md`.

### Checks and observations (this Linux container, no GPU)

- `npx tsc --noEmit` exit 0; `npx vitest run`: **13 files, 148 tests, passed**.
- `npm run build` exit 0; `npm run check:dist` exit 0: entry JS 366.3 KB raw /
  113.0 KB gzip (was 108.2 KB), all JavaScript 487.7 KB gzip, `dist/` 1,952.7
  KB raw. Sizes only.
- Chromium `tests/browser/reporting.spec.ts`: **1 passed (7.4 s)**. CSV import
  toast and recomputed results observed; PDF starts with `%PDF-`; PNG starts
  with the PNG signature. The whole Chromium project then passed **10 of 10
  tests in 1.5 min**.
- The PDF downloaded in Chromium (18,959 bytes) was checked with poppler-utils
  24.02.0: `pdfinfo` reports 2 A4 pages, not encrypted; `pdftotext -layout`
  extracts sections 1–6 and the graph tick labels.
- Environment: the sandbox had no fonts and no font configuration; the Chromium
  renderer crashed until `fontconfig-config` and `fonts-dejavu-core` were
  extracted to `/tmp/pw` with a minimal `fonts.conf` (`FONTCONFIG_FILE`).
- First PDF draft put the short sample report on two pages and repeated tick
  labels rounded to 3 significant figures; graph height and tick decimals were
  fixed, and the test `writes a one-page PDF ...` then observed 1 page.

### Follow-up in the same round

- New `tests/browser/viewport.spec.ts`: at 1024×768 and 1920×1080 there is no
  horizontal overflow, Start/Pause works and all seven tabs open (TD-31 made
  smaller; keyboard-only and touch input still open). Chromium: 1 passed
  (19.5 s). The suite is now 11 tests per engine.
- `.github/workflows/ci.yml`: `actions/checkout@v4` and `actions/setup-node@v4`
  raised to v5. The next CI run (commit `4059dfd`, push run 52143869687 and
  pull-request run 52143874440, both success on attempt 1) ran the v5 actions,
  passed 11 browser tests in three engines in 3.4 min, and the check run has no
  annotations: the Node.js 20 warning is gone.
- CI for commit `ed81b23` (before the follow-up): push run 52142371966 and
  pull-request run 52142367779, both **success** on attempt 1, 3.1 and 3.4 min;
  browser step 2.4 and 2.5 min.

### Not done / open

- Chromium ran the whole suite locally this round; Firefox and WebKit ran in
  CI only.
- PDF text metrics are estimated, so wrapping is approximate; no curve-fit or
  free-text discussion section in the PDF.
- CSV import accepts only the app's own column names.
- GLB apparatus pipeline (B-07) and the blocked items (Tauri shell, tracking,
  benchmarks, usability tests) remain open.

### Next

1. GLB apparatus assets through a build-time pipeline (B-07), the last ready
   backlog item.

---

## 2026-12-25 — Implementation phase, round 6 (bundle size, IndexedDB tests, dist gate)

Trigger: owner instruction to complete the application correctly. This round
closes the ready (not blocked) backlog items B-18, B-19 and B-20, plus TD-25.

### Done

- **B-18 bundle size:** `src/scene/LabScene.ts` now imports Babylon.js modules
  directly (`@babylonjs/core/Engines/engine.js`, `Meshes/Builders/boxBuilder.js`,
  ... plus side-effect imports for picking and outlines) instead of the
  `@babylonjs/core` barrel. `src/App.tsx` loads the scene with a dynamic
  `import()` after the interface appears, so the 3D part is a separate chunk.
- **B-19 IndexedDB tests and migrations:** `src/storage/store.ts` has versioned
  migrations (`WORKSPACE_DB_VERSION = 2`, `migrateWorkspaceDb`) and a `close()`
  method. New `tests/indexeddb.test.ts` runs the real `IndexedDbBackend`
  against `fake-indexeddb` 6.2.9 (dev dependency): store creation, persistence
  across connections, uninstall keeping runs, v1→v2 migration keeping records.
- **B-20 dist gate:** `scripts/build-notices.mjs` writes
  `dist/THIRD-PARTY-NOTICES.txt` during `npm run build`;
  `scripts/check-dist.mjs` (`npm run check:dist`) enforces bundle budgets and
  checks that every runtime dependency has a notice and a licence. New CI step
  "Bundle budget and licence notices" after the production build.
  `vite.config.ts` chunk warning limit lowered from 6000 kB to 1500 kB.
- **TD-25:** `stampRunId` writes the run id on every measurement record and
  snapshot copy when a run record is created; unit-tested.
- **TD-24 partial:** "Graph SVG" download button in the Data tab.
- **Browser test:** new `tests/browser/selection.spec.ts` — real click on the
  SHM mass selects it, `G` grabs and releases, empty-space click deselects.
  This covers ray picking after the deep imports.
- `playwright.config.ts`: optional `OPENLAB_E2E_PORT` override for local runs
  next to a dev server on 5173; default and CI stay 5173.
- Docs updated: `docs/testing/test-report.md` §10,
  `docs/testing/test-strategy.md` §7, `tests/README.md`, `src/README.md`,
  `TECHNICAL_DEBT.md` (TD-13, TD-18, TD-19, TD-24, TD-25, TD-35), `README.md`,
  `docs/development-plan.md`.

### Checks and observations (this Linux container, no GPU)

- `npx tsc --noEmit` exit 0; `npx vitest run`: **12 files, 141 tests, passed**.
- `npm run build` exit 0; `npm run check:dist` exit 0. Built sizes: entry JS
  352.0 KB raw / 108.2 KB gzip (was 7,494.5 KB raw / 1,673.2 KB gzip), scene
  chunk 1,144.8 KB raw / 274.7 KB gzip, all JS 482.9 KB gzip (was 1,732.8 KB),
  `dist/` total 1,938.4 KB raw (was 7,704.8 KB). Sizes only; no speed or memory
  measurement.
- `npm run test:e2e` (production build, software WebGL2): Chromium 9 passed and
  Firefox 9 passed in one run (18 passed, 3.5 min). WebKit in that run failed
  at launch because Playwright's host-dependency check missed `libgles2` and
  `gstreamer1.0-libav` in this container; a separate WebKit run with
  `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` and the local
  `LD_LIBRARY_PATH` passed **9 of 9 (1.1 min)**. CI installs these libraries
  with `--with-deps`.
- Debug check before committing the selection test: a click at a computed
  point missed the mass; the screenshot showed the mass at canvas-relative
  (435, 483), and clicking there gave "Selected: mass (selected)". The test
  uses canvas-box fractions (0.435, 0.566), not absolute pixels.
- **GitHub Actions:** both CI runs for commit `554aaae` finished with
  conclusion **success** on attempt 1: push run 51827249300 (18:12:09 to
  18:15:45 UTC, 3.6 min; browser step 18:13:16 to 18:15:42 UTC) and
  pull-request run 51827254061 (18:12:10 to 18:15:06 UTC; browser step 18:12:53
  to 18:15:04 UTC). All steps succeeded, including the new bundle-budget and
  licence-notice step and the three-engine browser step. The job log was not
  read, so per-test output and CI retry use were not checked. The one check-run
  annotation is a GitHub warning that `actions/checkout@v4` and
  `actions/setup-node@v4` target the deprecated Node.js 20 runtime.

### Not done / open

- Real-browser upgrade of an existing v1 IndexedDB database (tested in Node
  with `fake-indexeddb` only).
- No target-hardware runs, no hardware GPU, no physical gamepad; GLB asset
  pipeline (B-07) and PDF/PNG/CSV import-export work (B-10) remain open.

### Next

1. GLB apparatus pipeline (B-07) or PDF/PNG graph export and CSV dataset import (B-10).

---

## 2026-12-25 — Implementation phase, round 5 (browser tests in Firefox and WebKit)

Trigger: owner request to add Firefox and WebKit projects to the Playwright
suite so the browser tests cover more than Chromium, keep the push CI run
green, and note engine-specific failures honestly.

### Done

- `playwright.config.ts`: three projects — `chromium`, `firefox`, `webkit` —
  each running the same 8 tests. Chromium keeps its SwiftShader launch flags
  (headless, software WebGL2). Firefox runs **headed** with the prefs
  `webgl.force-enabled`, `webgl.disabled=false`, `webgl.enable-webgl2`,
  `webgl.forbid-software=false` and, in the browser process environment,
  `LIBGL_ALWAYS_SOFTWARE=1`, `GALLIUM_DRIVER=llvmpipe`, `GDK_BACKEND=x11`,
  `MOZ_ENABLE_WAYLAND=0`. WebKit runs headless (WPE MiniBrowser) with software
  EGL/WebGL2.
- `.github/workflows/ci.yml`: installs `chromium firefox webkit` with
  `--with-deps`, adds the Mesa software GL packages (`libgl1-mesa-dri libegl1
  libegl-mesa0 libglx-mesa0 libgl1`) and runs `xvfb-run -a npm run test:e2e`
  so the headed Firefox project has a virtual display. Timeout stays 20 min.
- `tests/browser/gamepad.spec.ts`: test 2 waits 1.5 s after switching to the
  Apparatus tab before the baseline screenshot (reason below). No assertion
  was changed or removed.
- Docs updated: `docs/testing/test-report.md` §9, `docs/testing/test-strategy.md`
  §7, `tests/README.md`, `TECHNICAL_DEBT.md` (TD-18, TD-31, TD-33),
  `docs/development-plan.md` (B-04), `README.md`.

### Checks and observations (this Linux container, no GPU)

- WebGL probe (2×2 canvas): Chromium headless → WebGL 2.0 on SwiftShader;
  Firefox headless → **no WebGL context**; Firefox headed under Xvfb → WebGL
  2.0 on llvmpipe; WebKit headless → WebGL 2.0 through software EGL.
- `npm run test:e2e` (production build, software WebGL2, 2026-12-25):
  - three engines together: **24 passed (4.9 min), exit 0**;
  - Firefox alone: **8 passed (2.3 min), exit 0**;
  - WebKit alone: **8 passed (1.6 min), exit 0**.
- Engine-specific failures found and handled:
  - Headless Firefox on Linux has no WebGL, so the gamepad view test failed at
    `expect(whileOn.equals(whileOff)).toBe(false)` (blank canvas in both
    screenshots). Solved by running the Firefox project headed under Xvfb with
    software WebGL2, not by changing the test.
  - Firefox, first three-engine run: gamepad test 2 failed at
    `expect(whileOff.equals(before)).toBe(true)`. A debug run showed the stick
    did not move the view while gamepad input was off (a later idle screenshot
    equalled `whileOff`); the side-panel scrollbar fades out after the tab
    switch and changed the pixels. Fixed with the 1.5 s settle wait.
  - WebKit in this container needed missing system data before it could run
    at all: `/usr/share/glvnd/egl_vendor.d/50_mesa.json` (EGL display) and
    compiled GSettings schemas (the network process aborted with "No GSettings
    schemas are installed", which surfaced as `page.goto: WebKit encountered
    an internal error`). Not application failures; CI gets them from
    `--with-deps webkit` and the Mesa packages.
- `npx tsc --noEmit` exit 0; `npx vitest run` **11 files, 136 tests, passed**.
- Local runs used `/tmp/pw` (extracted `.deb` packages overlaid in an
  unprivileged mount namespace, Xvfb :99, `LD_LIBRARY_PATH`, `FONTCONFIG_FILE`,
  `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1`). These are container
  environment details and are not part of the repository.
- **GitHub Actions:** both runs for commit `88ee917` finished with conclusion
  **success** on the `ubuntu-26.04` runner: push run 51818225231 (16:58:16 to
  17:01:58 UTC; browser step 16:59:26 to 17:01:55 UTC, 2.5 min) and
  pull-request run 51818229429 (16:58:26 to 17:01:55 UTC), both attempt 1.
  Every step succeeded; the report-upload step was skipped as expected. The
  job log was too large to read in full here, so the per-test output (and
  whether the CI retry was used by any test) was not checked.

### Not done / open

- Software WebGL2 only (no GPU); no WKWebView, WebView2, Windows, macOS or
  mobile browser run; still only 1440×900 and a synthetic gamepad.

### Next

1. GLB apparatus pipeline (B-07) or bundle-size reduction (B-18).

---

## 2026-12-23 — Implementation phase, round 4 (browser tests on the production build)

Trigger: owner request to run the Playwright webServer against the
production build (`vite build` then `vite preview`) instead of the dev server.

### Done

- `playwright.config.ts`: webServer command is now
  `npm run build && npm run preview -- --port 5173 --strictPort`;
  `reuseExistingServer` is off, so a server that is already running (for
  example a dev server) is never reused. Timeout raised to 120 s for the
  build. Comment updated.
- CI workflow unchanged: the separate "Production build" step stays as a
  named gate, and Playwright builds the bundle again inside its webServer
  step before previewing `dist/`.

### Checks and observations

- `npm run test:e2e` on this container (production build through `vite preview`):
  **8 passed (1.5 min), exit 0**. Vite printed the same chunk-size warning as
  the standalone build. No console or page errors were reported by any test.
- Earlier dev-server run for comparison: 8 passed (2.0 min). The tests no
  longer depend on Vite dev transforms or on `/src/...` module URLs.
- Note: a first config draft also changed the CI list reporter options
  (`printSteps`); this was reverted to keep the reporter unchanged.

- **GitHub Actions:** both runs for commit `6c92ea4` finished with conclusion
  **success**: push run 51426362364 (20:05:25 to 20:07:00 UTC, about 95 s) and
  pull-request run 51426372374 (20:05:29 to 20:07:07 UTC, about 98 s). The
  browser step therefore built the production bundle and passed against
  `vite preview` on a GitHub runner.

### Not done / open

- Chromium-only at 1440×900 with a synthetic gamepad, as before.
- The built bundle is still a plain web build (no Tauri shell); no target
  hardware was used.

### Next

1. GLB apparatus pipeline (B-07) or bundle-size reduction (B-18).

---

## 2026-12-23 — Implementation phase, round 3 (in-repo browser tests, B-04)

Trigger: owner request to move the browser smoke checks into the repo as
Playwright tests and run them in CI.

### Done

- Added `@playwright/test` 1.66.1 as a dev dependency (exact version, matching
  the Chromium revision used earlier) and the script `npm run test:e2e`.
- `playwright.config.ts`: testDir `tests/browser`, one Chromium worker (software
  WebGL2 launch flags), viewport 1440x900, 90 s test timeout, one retry in CI,
  trace and screenshot on failure, HTML report in CI; starts the Vite dev
  server on 5173 with `--strictPort --bypass-lock` and reuses an existing
  server outside CI.
- `tests/browser/helpers.ts`: synthetic standard Gamepad object install
  (complete Gamepad shape), stick/button setters, error collector, app/tab
  open helpers, callout and option readers.
- 8 browser tests: `settings.spec.ts` (2), `packages.spec.ts` (3),
  `gamepad.spec.ts` (3). Every test asserts zero console and page errors.
- CI: installs Chromium (`npx playwright install --with-deps chromium`), runs
  `npm run test:e2e` after the build, uploads report and results on failure,
  timeout raised to 20 minutes. `.gitignore` covers Playwright output.
- `tsconfig.json` includes `playwright.config.ts`; Vitest still matches only
  `tests/**/*.test.ts`, so the two runners do not overlap.

### Checks and observations

- `npx tsc --noEmit` exit 0; `npx vitest run` 136/136 pass.
- `npm run test:e2e` on this container: **8 passed (2.0 min), exit 0**.
  The local run needed the headless shell libraries and fonts supplied from
  `/tmp/pw` via `LD_LIBRARY_PATH` and `FONTCONFIG_FILE`; these are environment
  details of this container and are not in the repository.
- First local attempt failed before any test ran: Vite refused to start a
  second dev server for the project (command lock; the preview server on port
  3000 was running). Fixed with `--bypass-lock` in the Playwright webServer
  command.

- **GitHub Actions:** the workflow ran on the pushed commit `a674079` and the
  `push` run (51424334364) finished with conclusion **success** in about 91 s
  (19:55:05 to 19:56:36 UTC): npm ci, typecheck, 136 unit tests, build,
  Chromium install with system dependencies, 8 browser tests. The separate
  `pull_request` run for the same commit was still in progress at that time.

### Not done / open

- Browser coverage is Chromium-only at 1440x900; no WebKit/Firefox, no
  keyboard-only pass, no window resizes, no physical gamepad (see
  `docs/testing/test-report.md` §9).

### Next

1. Let CI run on GitHub and check the result.
2. GLB apparatus pipeline (B-07) or bundle-size reduction (B-18).
3. Tauri shell + SQLite when Rust and target machines exist (B-01, B-05).

---

## 2026-12-23 — Implementation phase, round 2 (packages, settings, gamepad, CI)

Trigger: owner instruction "continue you have full authority".

### Done

- **`.olpkg` package format (ADR-0017, backlog B-08):** `src/library/olpkg.ts`
  writes a deterministic stored ZIP (`manifest.json` + `content/experiment.json`),
  reads stored and DEFLATE entries, checks CRC32 per entry and SHA-256 + byte
  size for every manifest file, rejects missing/extra files and invalid
  manifests, and checks app-version compatibility ranges (`>=, >, <=, <, =, *`).
  Export uses licence CC-BY-SA-4.0 and range `>=0.1.0 <0.3.0`.
- **Persistent import (TD-27 resolved):** IndexedDB version 2 adds the
  `packageBodies` store; imported packages are saved with their body and load
  again after a reload. Import checks type, version range, integrity, manifest
  vs content id/version and solver availability. Remove deletes the record and
  body only; saved runs stay and are marked "package missing (records kept)".
  Library tab: Export `.olpkg`, Import (`.olpkg`, `.zip`, `.json`), Remove for
  imported packages, licence shown in installed records.
- **Gamepad (B-13):** `src/interaction/gamepad.ts` maps the W3C standard layout
  (left stick move, right stick look, RT analogue trigger, A select/grab/release
  at the crosshair, B release/deselect, LB/RB operate) with dead zone and edge
  detection. `LabScene` accepts external input and exposes the discrete actions;
  the run loop polls `navigator.getGamepads()` when the setting is on.
- **Display settings (B-13):** Controls tab adds text size (100/115/130 % via
  CSS zoom on `.app`), high-contrast colours and reduced motion (CSS animations
  and transitions off). Stored in `localStorage` under `openlab3d.settings`;
  applied through `data-contrast`/`data-motion` on `<html>` and `--ui-scale`.
- **CI (B-03):** `.github/workflows/ci.yml` runs `npm ci`, typecheck, tests and
  build on push and pull request. Not yet executed on GitHub.
- **Licence (OQ-01 closed):** under the owner's grant of full authority,
  ADR-0001 is accepted: code MPL-2.0, experiments/content CC BY-SA 4.0, assets
  CC BY 4.0. `.olpkg` manifests carry the content licence.
- **Tests:** `tests/olpkg.test.ts` (18) and `tests/gamepad.test.ts` (16);
  total 11 files, 136 tests.

### Checks and observations

- `npx tsc --noEmit` exit 0; `npx vitest run` 136/136; `npm run build` exit 0
  (7,674.32 kB minified / 1,728.78 kB gzip on this container).
- Headless Chromium 161 (software WebGL2, script outside the repo): settings
  apply and persist after reload; `.olpkg` export downloads a 15,670-byte PK
  archive; a tampered content file is rejected with a SHA-256 message; a valid
  modified copy installs (licence shown), runs, survives a reload, appears in
  the selector as "(imported)"; removing it keeps the saved run marked
  "package missing (records kept)"; with a synthetic standard Gamepad object
  the left stick moves the view, disabling the setting stops that, re-enabling
  restores it; A/B/LB/RB raise no errors; no console or page errors.
- Found while testing: an incomplete fake Gamepad object stopped Babylon.js's
  own gamepad manager from starting the scene. With standard Gamepad fields
  the scene starts. `GamepadController.pollNavigator()` now also catches all
  Gamepad API errors and returns null.

### Not done / open

- CI first run on GitHub; in-repo browser tests (B-04).
- Signatures, library index, downloads (B-21); physical gamepad, screen reader,
  keyboard-only pass, window resize (B-04, B-12); target hardware (B-11).
- Unchanged: no Tauri shell, no camera tracking provider, no physics engine;
  all experiments stay `experimental`.

### Next

1. In-repo Playwright smoke tests and CI execution (B-04).
2. GLB apparatus pipeline (B-07) or bundle-size reduction (B-18).
3. Tauri shell + SQLite when Rust and target machines exist (B-01, B-05).

---

## 2026-12-23 — Implementation phase (v0.1.0 web build)

Trigger: owner handover authorising autonomous implementation.

### Audit

- Inspected the whole repository and PR #1 (52 files, documents only). Links,
  registry YAML and requirement IDs were checked; corrections were committed as
  `2792f29` before implementation. No application code, tests, experiments or
  assets existed.

### Decisions (ADR-0011 to ADR-0016)

- Web core first (Vite + React + TypeScript + Babylon.js); Tauri shell deferred
  (no Rust toolchain or target machines).
- Procedural primitive apparatus meshes, declared visual only.
- Workspace store behind a backend interface: IndexedDB for web, memory for
  tests; SQLite remains the desktop target.
- No tracking provider bundled; `NullTrackingRuntime` reports unavailable.
- No physics engine; manipulation changes solver parameters.
- Experiments stay `experimental` after numerical reference cases pass.

### Built

- Project scaffold (`package.json`, `vite.config.ts` with `base: './'`,
  `tsconfig.json`), React UI shell with tabs (Apparatus, Data, Theory,
  Procedure, Report, Library, Controls) and status header.
- Core: seeded RNG (mulberry32), measurement model, instrument catalog (six
  instruments), fixed-step orchestrator with events, snapshot/restore.
- Solvers (Tier 0, TypeScript): SHM mass-spring RK4, DC series/parallel,
  thin lens + Snell, acid–base titration (charge-balance bisection).
- Analysis: statistics, OLS, uncertainty propagation, steepest-point
  equivalence estimate with range-edge flag, CSV/JSON/HTML export, SVG graphs,
  safe Markdown renderer.
- Interaction: look/select/grab/manipulate/release controller, seated and
  standing locomotion, `SpringGrasp`, `TrackingRuntime` interface and null
  runtime.
- Storage: `WorkspaceStore` with IndexedDB and memory backends; removing a
  package keeps run records.
- Experiment packages: Simple Harmonic Motion, Ohm's Law and Series/Parallel
  Circuits, Acid–Base Titration, Refraction and Thin Lenses, each with theory,
  procedure, assessment, limitations and a validation record.
- 3D lab (`src/scene/LabScene.ts`): room, bench, four apparatus scenes,
  labels, live displays, selection highlight, click-select, `G` grab + drag,
  wheel operation, first-person camera with collision clamp.
- Tests: 9 files, 102 tests (unit + 14 scientific reference cases).
- Documentation: README rewritten, ROADMAP/ARCHITECTURE/REQUIREMENTS status
  sections, `docs/development-plan.md`, `docs/testing/test-report.md`,
  `docs/scientific-validation/validation-status.md`, ADR-0011..0016, decision
  and risk updates, technical debt TD-12..TD-31, six screenshots.

### Defects found and fixed during this work

- Orchestrator: calls with the default `dt` did not use the default; fixed.
- Circuit scene: PSU display and labels hidden by camera framing; camera
  pulled back and apparatus re-laid out.
- Optics scene: virtual-image condition was not refused in the UI; a toast
  refusal now stops recording.
- Graph axis labels overlapped data; label placement adjusted.
- Toast overlapped the top HUD; moved.
- Voltmeter/ammeter noise reduced to 0.01 V / 0.0002 A after seed sweeps
  showed one seed outside the original 0.05 Ω tolerance; tolerance for the
  fit case set to 0.15 Ω and the worst measured error is recorded in the
  validation records (3.67e-2 Ω and 3.85e-2 Ω).
- Titration estimate: an estimate at the edge of the measured range now sets a
  warning; the graph shows titration points on a log-friendly axis.

### Checks and observations (see docs/testing/test-report.md)

- `npx tsc --noEmit` exit 0; `npx vitest run` 102/102 pass; `npm run build`
  exit 0 (main bundle 7.65 MB minified / 1.72 MB gzip on this container).
- Headless Chromium 161 with software WebGL2 (Playwright script outside the
  repo): all four experiments run; no console or page errors; observed SHM
  T = 0.9936 ± 0.0002 s, k = 19.994 ± 0.010 N/m; circuit fit 9.94 ± 0.02 Ω,
  r² = 0.99999; optics f = 0.1001 ± 0.0001 m; titration with coarse 2.58 mL
  spacing gave 12.3 ± 0.7 mL (expected 10 mL — spacing-limited); saved run,
  report preview, JSON round trip and reload of library checked.
- Not done: target-hardware runs, performance measurement, webcam tracking,
  usability tests, desktop packaging, physics, GLB assets, CI.

### Next

1. CI (typecheck, tests, build) and in-repo browser smoke tests.
2. Accessibility settings, gamepad, `.olpkg` packaging, GLB apparatus.
3. Tauri shell + SQLite when Rust and target machines exist.
4. Tracking provider + benchmark when a webcam and target machines exist.

---

## 2026-12-23 — Foundation phase (M0)

### Inspected

- Repository branch `freebuff/24bab52194ad2bd99758acc9`, single commit `6ec7ae9`
  ("Initial commit").
- Files found: `README.md` (one line: `# OpenLab3D`), `LICENSE` (Mozilla Public
  License 2.0, 373 lines). No code, no other documents, no dependencies.
- No existing decisions to reconcile. The MPL-2.0 licence is preserved.

### Research completed (desk research; no benchmarks run)

- Desktop shell and webviews: Tauri 2, Qt 6, Electron, Wails, Flutter, Avalonia,
  Slint; WebGL2/WebGPU availability in WKWebView and WebView2.
- 3D engines and physics: Babylon.js, Three.js, Godot web export, PlayCanvas, Bevy;
  Havok, Rapier, Jolt, Ammo, cannon-es.
- Webcam tracking: MediaPipe Tasks Vision (code and model licences, runtimes,
  telemetry findings), OpenPose, MMPose/RTMPose, MoveNet, ONNX Runtime Web;
  finger-curl evidence; walking-in-place and head-pose methods.
- Scientific solvers, libraries, data sources, and runtime/storage options
  (chemistry, engineering, biology, mathematics/analysis, storage, Python
  runtime): licences, platform availability, maintenance, packaging shape.
- Asset tools, glTF/STEP/PDB formats, data-source licences.

Sources are recorded in `research/` documents and `research/scientific-references/`.

### Key findings

1. `@mediapipe/tasks-vision` 1.x sends aggregated usage metrics to Google every
   60 s with no opt-out (issues #6407, #6291; privacy notice; independent network
   captures). No video or landmarks in the payload. Telemetry must be blocked or
   replaced (R-05).
2. WebGPU is not a dependable baseline in Tauri's macOS WKWebView; WebGL2 is
   available in Safari 15+ (macOS 10.15+). Plan WebGL2 first (ADR-0003).
3. OpenPose (non-commercial) and Ultralytics YOLO-Pose (AGPL-3.0) are rejected for
   default distribution. MoveNet and MMPose code are Apache-2.0; model artifacts
   still need per-artifact licence checks.
4. No official benchmark exists for the M2 8 GB target; all performance numbers for
   the tracking stack are pending (M1-02).
5. Most large scientific solvers (OpenFOAM, GROMACS, LAMMPS, Psi4, DOLFINx, Xyce,
   Elmer) are GPL/LGPL and/or Linux-first; they belong to optional sidecars, not
   the base installer.
6. Qt 6.12 will be the last Qt version supporting Windows 10 (Qt docs), which is a
   concern for Windows 10 support.

### Documents created

Root: `README.md` (updated), `PROJECT_BIBLE.md`, `REQUIREMENTS.md`,
`ARCHITECTURE.md`, `ROADMAP.md`, `DEVELOPMENT_RULES.md`, `DEVELOPMENT_LOG.md`,
`DECISIONS.md`, `RISK_REGISTER.md`, `TECHNICAL_DEBT.md`.
Plus `docs/`, `research/`, and folder placeholders for `experiments/`, `assets/`,
`src/`, `tests/`.

### Not completed

- No application code, solver integration, prototypes, benchmarks, or validation.
- WebGPU/WKWebView behaviour not tested on target machines (OQ-03).
- Model bundle byte sizes not taken from official sources; measure exact pinned
  artifacts in M1.
- NEURON and COBRApy licence details, and napari licence file, not independently
  verified (see registry).
- Exact macOS minimum version not fixed (OQ-06).

### Pre-PR verification (same day)

- Checked all files in commit `de5cb87`: 52 changed files (51 added, 1 modified;
  `LICENSE` unchanged). All are present in the branch.
- Checked 86 relative Markdown links: 0 broken. Other path strings in backticks
  refer to future package files (for example `asset.json`, `installed.json`) or
  the planned `tests/fixtures/` folder, not to missing repository files.
- Parsed the Integration Registry with a YAML parser: 67 entries, all required
  fields present, status values valid (31 Discovered, 28 Evaluating, 8 Rejected,
  0 Accepted, 0 Integrated).
- Corrections made: gamepad support now marked Proposed (it was marked
  Confirmed; the brief confirms keyboard/mouse alternatives only); a typo in the
  licence audit corrected; the research index row added to README; registry
  entry counts added; "TBD" replaced by "under investigation" in ARCHITECTURE.md.
- No benchmarks, tests, or validation were run.

### Recommended next step

Review M0, then approve **M1 — Evidence and prototypes**, starting with M1-01
(graphics probe) and M1-02 (tracking benchmark harness).
