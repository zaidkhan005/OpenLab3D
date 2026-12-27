# Test Report — 2026-12-23 (v0.1.0 web build)

This report records what was actually executed and observed on this date, with
the environment stated. It is not a benchmark report for target hardware.

## 1. Environment

| Item | Value |
| --- | --- |
| Machine | Linux development container, 2 vCPU, 4 GB RAM, no GPU, no webcam |
| Node.js / npm | v24.22.1 / 11.19.1 |
| Browser used for smoke checks | Chrome for Testing headless shell 161.0.8219.4 (Playwright 1.5x, downloaded to `/tmp`), WebGL2 via SwiftShader **software** rendering |
| What was NOT available | Windows, macOS, MacBook Air M2, WKWebView, WebView2, webcam, user participants |

## 2. Category 1 — Software correctness

Commands run in the repository root:

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | exit 0, no errors |
| `npx vitest run` | **9 test files, 102 tests, all passed** |
| `npm run build` | exit 0; `dist/` produced. Main bundle 7,654.76 kB minified (1,722.43 kB gzip) plus Babylon.js lazy chunks; Vite warns about chunk size |

Test files and what they cover:

| File | Tests | Area |
| --- | --- | --- |
| `tests/solvers.test.ts` | 16 | SHM RK4 vs analytic, energy, snapshots, reset; circuit series/parallel; thin lens/Snell/critical angle; titration strong/weak acid pH and stopcock flow |
| `tests/measurement.test.ts` | 10 | resolution decimals, quantisation, over-range, seeded noise, uncertainty budget, catalogue consistency |
| `tests/orchestrator.test.ts` | 12 | fixed steps, 30 vs 144 fps independence, pause/resume, clamping, parameter/input events, seeded readings, over-range handling, snapshot/restore, reset, step cap, stopcock flow, circuit param update, maxSimSeconds |
| `tests/stats.test.ts` | 10 | mean/std/standard error, mean interval, OLS (exact and noisy textbook values), uncertainty propagation, steepest-point and edge flag |
| `tests/interaction.test.ts` | 19 | look/select/grab/release/operate state machine, rejection cases, seated/standing locomotion, dead zone, held-object rule, profile switch, SpringGrasp convergence/determinism, null tracking runtime |
| `tests/storage.test.ts` | 10 | default project, run ordering, deep copies, uninstall keeps runs, CSV escaping, report HTML labels and escaping, graph SVG |
| `tests/experiments.test.ts` | 9 | four built-in packages validate, records consistent, JSON round-trip, broken packages rejected, analysis edge cases and dispatch |
| `tests/markdown.test.ts` | 3 | Markdown rendering and HTML escaping |
| `tests/validation.test.ts` | 14 | Scientific reference cases (category 3, see validation-status.md) |

Note: one earlier test run failed on wrong test expectations (pH direction,
rounding convention, timing clamp in `advance`); the orchestrator default-`dt`
bug found during this work was fixed in `src/core/orchestrator.ts` and tests
were corrected. No assertion was weakened to pass.

## 3. Browser smoke checks (not in-repo automated tests)

Headless Chromium script (Playwright) against the Vite dev server at
`http://localhost:5173/`, viewport 1440×900, software WebGL2. Observed results:

| Flow | Observation |
| --- | --- |
| Load app, SHM | Page title "OpenLab 3D"; canvas 1000×853; 3D scene rendered; no console or page errors in any run |
| SHM: Start, "Record 5 periods", Data tab | 5 photogate records; mean T = 0.9936 ± 0.0002 s; T0 = 0.99346 s; k = 19.994 ± 0.010 N/m; live x(t) graph and period graph drawn |
| SHM 3D interaction | Click on mass → HUD "Selected: mass (selected)"; `G` → toast about holding, mouse drag changed x0 from 0.080 m to 0.016 m; `G` released |
| Ohm's law: EMF 2, 4, 6, 8, 10 V, take V-I reading each time | Toasts e.g. "Recorded V = 9.50 V, I = 0.953 A"; fit 9.94 ± 0.02 Ω, intercept 0.038 ± 0.013 V, r² = 0.99999; graph with fit line |
| Titration: Va = 10 mL, maxFlow 5 mL/s, stopcock open/close, take volume+pH readings | 0.00 mL pH 1.02 → 8.50 mL pH 2.07 → 12.29 mL pH 12.01 → … → 20.79 mL pH 12.53; flask indicator turns pink; equivalence estimate from steepest point 12.3 ± 0.7 mL (coarse 2.58 mL spacing; expected 10 mL — the method is limited by spacing, not a solver error); graph drawn |
| Refraction / thin lens: do = 0.15…0.70 m, take do/di readings | Ruler readings recorded; f = 0.1001 ± 0.0001 m; slope −0.9984 ± 0.0034; r² = 0.99995; graph drawn |
| Optics virtual image (do = 0.08 m < f) | Toast "Virtual image … no reading is taken"; no record created |
| Save run | Recorded in the local workspace list with Load/Delete buttons |
| Report tab | Report preview iframe shows experiment id, validation status "experimental", solver version, raw measurements |
| Header | Tracking chip reads "Camera tracking: unavailable · keyboard + mouse" |

The scripts lived in `/tmp/pw` during this session and are **not** part of the
repository; add them as a Playwright test suite (backlog B-04). No screen reader,
touch, keyboard-only full pass, or window-resize pass was done. Screenshots
from these runs are in `docs/screenshots/`.

## 4. Category 2 — Performance

**No performance measurement was made on target hardware.** The only build-time
figures are bundle sizes above. Frame rate, memory, startup time and tracking
latency are unmeasured (PERF-01..PERF-06 remain targets; see M1 plan).

## 5. Category 3 — Scientific validation

See [validation-status.md](../scientific-validation/validation-status.md):
14 reference cases pass; all four experiments stay `experimental`.

## 6. Category 4 — Usability

Not performed. No participant used the application. Backlog B-12.

## 7. What must be checked on real hardware before any release

1. Open the app in WebView2 (Windows 10/11) and WKWebView (macOS arm64/x64)
   or the built Tauri app; confirm the 3D scenes start and the controls work.
2. Record frame rate, memory and startup time with the browser/app dev tools on
   the reference machine (M2 8 GB) and a Windows machine.
3. Re-run the flows in §3 on those machines.
4. If a tracking provider is added: network capture to prove zero external
   requests, tracking accuracy/latency, and seated/standing usability.

## 8. Addendum — second implementation round (2026-12-23)

Same machine, browser and limits as §1.

### Unit tests and build

| Command | Result |
| --- | --- |
| `npx tsc --noEmit` | exit 0 |
| `npx vitest run` | **11 test files, 136 tests, all passed** (new: `tests/olpkg.test.ts` 18 tests, `tests/gamepad.test.ts` 16 tests) |
| `npm run build` | exit 0; main bundle 7,674.32 kB minified (1,728.78 kB gzip). No new runtime dependencies |

### Browser checks (headless Chromium 161, software WebGL2)

| Flow | Observation |
| --- | --- |
| Display settings: text size Extra large, high contrast, reduce motion | Computed `.app` zoom = 1.3; `html` has `data-contrast="high"` and `data-motion="reduced"`. Screenshot shows black background, brighter borders and larger text; panel and 3D view stay usable |
| Settings after reload | Zoom 1.3, high contrast and reduced motion still applied; text-size select shows "Extra large" (stored in `localStorage`) |
| Export `.olpkg` (SHM) | Download `simple-harmonic-motion-0.1.0.olpkg`, 15,670 bytes, starts with `PK`; message "Exported … as .olpkg (15670 bytes, SHA-256 file records inside, unsigned)." |
| Import tampered `.olpkg` (content changed, same length, manifest unchanged) | "Import failed: Integrity check failed for content/experiment.json: SHA-256 does not match the manifest." Nothing installed |
| Import valid `.olpkg` copy (new id, version 1.1.0) | "Installed Simple Harmonic Motion (imported copy) 1.1.0 (licence CC-BY-SA-4.0). Integrity verified. The package stays installed after a reload." Selector switches to the copy; Start → running; Save run works |
| Reload after import | Selector lists "Simple Harmonic Motion (imported copy) (imported)"; the copy runs; Data tab shows "Saved runs on this device (1)" with the copy's name |
| Remove imported package | "Package removed. Saved runs that used it were kept; reinstall the package to reopen them." Copy leaves the selector; the saved run stays and is marked "package missing (records kept)" |
| Gamepad with a synthetic standard Gamepad object (not a physical pad) | Controls shows "Connected: Fake Standard Pad (TEST)."; holding the left stick up changed the 3D view; unchecking "Gamepad input" and holding the stick did not change the view; re-enabling it did again. A/B/LB/RB presses raised no errors |
| Console and page errors | None in any run |

Gamepad limits: the browser run checked movement, the enable toggle and that
discrete buttons do not error. A → select → grab, RT analogue walking and
LB/RB operating a knob were not asserted in the browser; their edge logic is
unit-tested with synthetic states only. No physical controller was used.

Test-harness note: a first synthetic pad without the standard fields
(`timestamp`, `buttons[].touched`, `vibrationActuator`, `hapticActuators`)
stopped the 3D scene from starting, because Babylon.js's own gamepad manager
reads those fields. The application's mapping code reads only `axes` and
`buttons[].value/pressed`. With a complete Gamepad-shaped object the scene
started normally.

### Not done in this round

- The CI workflow has not run on GitHub yet (local steps pass).
- No physical gamepad, screen reader, keyboard-only pass or window-resize pass.
- No target-hardware runs or performance measurements.

## 9. Addendum — in-repo Playwright browser tests (backlog B-04)

The smoke scripts that lived in `/tmp` are now an in-repository Playwright
suite: `tests/browser/` with configuration `playwright.config.ts`.

| Command | What it does |
| --- | --- |
| `npm run test:e2e` | Builds the production bundle (`npm run build`: typecheck + `vite build`), serves `dist/` with `vite preview` on port 5173 (`--strictPort`) and runs the 8 tests against that production build in three engines: Chromium headless (SwiftShader), Firefox headed under Xvfb (Mesa llvmpipe) and WebKit headless, all with software WebGL2. An already running server is never reused, so a dev server cannot mask a build problem |

Checked on 2026-12-23 after switching from the dev server to the production
build: `npm run test:e2e` → **8 passed (1.5 min), exit 0**. The earlier dev
server run was 8 passed (2.0 min). The tests therefore exercise the files the
build produces, not Vite's dev transforms.

Test files:

| File | Tests | Flow |
| --- | --- | --- |
| `tests/browser/settings.spec.ts` | 2 | Defaults; text size (computed zoom 1.3), high contrast (computed background changes), reduced motion; `localStorage` content; persistence after reload; switching back |
| `tests/browser/packages.spec.ts` | 3 | `.olpkg` export download (validated with the app's own reader); tampered content rejected (SHA-256 message, nothing installed); valid copy installs with licence, runs, saves a run, survives reload, appears as "(imported)"; removal keeps the saved run marked "package missing (records kept)" |
| `tests/browser/gamepad.spec.ts` | 3 | Synthetic standard Gamepad object: "Connected" status, left stick moves the view, disabling the setting stops it, re-enabling restores it; A/B/LB/RB presses raise no errors |

Each test also asserts that no console error and no page error occurred.

### Result on 2026-12-23 (this container)

- `npm run test:e2e`: **8 passed (2.0 min), exit 0** (Playwright 1.66.1,
  Chromium headless shell, revision 1260, software WebGL2).
- Local runs of the suite in this container need the system libraries and fonts
  that are not installed for the headless shell; they were supplied from `/tmp`
  through `LD_LIBRARY_PATH` and `FONTCONFIG_FILE` and are **not** part of the
  repository. On a normal desktop or a GitHub runner these are present or are
  installed by `npx playwright install --with-deps chromium`.
- The CI workflow installs Chromium and runs `npm run test:e2e` after the
  build, and uploads the report on failure.
- **GitHub Actions result:** the `push` workflow for commit `a674079` completed
  with conclusion **success** (run 51424334364, 19:55:05 to 19:56:36 UTC on
  2026-12-23). It ran, in order: `npm ci`, typecheck, `npm test`, build,
  Chromium install with system dependencies, and the 8 browser tests. The
  separate `pull_request` run for the same commit was still in progress when
  this report was written. The CI workflow was not changed for the switch to
  the production build; its browser step now builds the bundle again inside
  Playwright and tests `dist/`.
- **Production-build CI result:** both runs for commit `6c92ea4` finished with
  conclusion **success**: push run 51426362364 (20:05:25 to 20:07:00 UTC,
  about 95 s) and pull-request run 51426372374 (20:05:29 to 20:07:07 UTC,
  about 98 s). These runs used the production build through `vite preview`.

### Multi-engine addendum — 2026-12-25 (Chromium, Firefox, WebKit)

`playwright.config.ts` now has three projects, one per engine, each running
the same 8 tests at 1440×900:

| Project | Browser mode | WebGL2 provider (this container) |
| --- | --- | --- |
| `chromium` | headless | ANGLE + SwiftShader (software) |
| `firefox` | headed under Xvfb | Mesa llvmpipe (software) |
| `webkit` | headless (WPE MiniBrowser) | software EGL (renderer string "Apple GPU", masked) |

Why Firefox is headed: a WebGL probe on this Linux container (2×2 canvas,
`getContext('webgl2') || getContext('webgl')`) gave **no WebGL context in
headless Firefox**; the Babylon.js scene therefore stays empty and the gamepad
screenshot test cannot pass. The same probe in headed Firefox under Xvfb, with
`webgl.force-enabled`, `webgl.disabled=false`, `webgl.enable-webgl2`,
`webgl.forbid-software=false` and Mesa llvmpipe (`LIBGL_ALWAYS_SOFTWARE=1`,
`GALLIUM_DRIVER=llvmpipe`), returns WebGL 2.0 and renders the scene. Chromium
headless returned WebGL 2.0 on SwiftShader and WebKit headless returned WebGL
2.0 through software EGL. No application code changed for any engine.

Results of `npm run test:e2e` on 2026-12-25 (production build, software WebGL2):

| Engine | Result | Time |
| --- | --- | --- |
| Chromium headless | 8 passed | single-project run not repeated separately; part of the 24-test run below |
| Firefox headed (Xvfb) | 8 passed | 2.3 min (single-project run) |
| WebKit headless | 8 passed | 1.6 min (single-project run) |
| All three (`npm run test:e2e`) | 24 passed | 4.9 min |

Engine-specific findings:

- Firefox, first three-engine run: `gamepad.spec.ts` test 2 failed at
  `expect(whileOff.equals(before)).toBe(true)`. Cause: the side-panel scrollbar
  fades out after the tab switch and changes the pixels without any camera
  movement. A debug run showed the stick did **not** move the view while gamepad
  input was off: a screenshot taken later without input was identical to
  `whileOff`. The test now waits 1.5 s after opening the Apparatus tab before
  taking the baseline. No assertion was weakened.
- WebKit, before this container was completed: the browser did not start
  (`EGL_BAD_PARAMETER` without `/usr/share/glvnd/egl_vendor.d/50_mesa.json`;
  "No GSettings schemas") and navigation gave "WebKit encountered an internal
  error" until the GSettings schemas were compiled. These were missing system
  data/libraries in this container, not application failures. CI installs the
  WebKit dependencies with `npx playwright install --with-deps` and the Mesa
  packages listed below.
- Chromium: unchanged flags, passes as before.

How the local run was made possible (environment only, not in the repository):
system packages downloaded as `.deb` files into `/tmp/pw/libs`, overlaid onto
`/usr/lib/x86_64-linux-gnu`, `/usr/share` and `/usr/bin` in an unprivileged
`unshare -rm` mount namespace (Mesa DRI drivers, `xkbcomp`, XKB data, GSettings
schemas, fonts), `LD_LIBRARY_PATH`/`FONTCONFIG_FILE`, and Xvfb `:99` for the
headed Firefox project. `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` was set
for these local runs only.

CI changes: `.github/workflows/ci.yml` installs `chromium firefox webkit` with
`--with-deps`, adds `libgl1-mesa-dri libegl1 libegl-mesa0 libglx-mesa0 libgl1`
(Mesa software GL for Firefox and WebKit) and runs
`xvfb-run -a npm run test:e2e` so the headed Firefox project has a display.

**GitHub Actions result:** both runs for commit `88ee917` finished with conclusion **success** on the `ubuntu-26.04` runner: push run 51818225231 (16:58:16 to 17:01:58 UTC, about 3.7 min; the browser step ran 16:59:26 to 17:01:55 UTC, 2.5 min) and pull-request run 51818229429 (16:58:26 to 17:01:55 UTC, about 3.5 min). Both were attempt 1. Every step succeeded, including the Playwright install of Chromium, Firefox and WebKit with system dependencies, the Mesa package install, and `xvfb-run -a npm run test:e2e`; the "Upload Playwright report on failure" step was skipped, as expected. The job log was too large to read in full here, so it was **not** checked whether any single test needed the CI retry.

### What these tests do not show

- Only software WebGL2 on a Linux container without a GPU was exercised, at
  1440×900. No hardware GPU run, no WKWebView, WebView2, Windows, macOS or
  mobile browser run.
- The gamepad is a synthetic Gamepad-shaped object; no physical controller.
  A→select→grab, RT walking and LB/RB operating a knob are not asserted in the
  browser (mapping edges are unit tests). The view comparison is a screenshot
  difference, not a camera position reading.
- The settings tests check computed CSS values and the stored JSON, not a
  human usability judgement or a visual review.
- Timing-dependent waits (about 2.2 s after load for the first 3D frames) are
  sized for slow software rendering; CI keeps 1 retry for this reason.

## 10. Addendum — round 6: bundle reduction, IndexedDB tests, dist gate (2026-12-25)

Same machine and limits as §1; browser runs as in §9 (software WebGL2).

### Bundle size (backlog B-18, B-20)

`src/scene/LabScene.ts` now uses deep `@babylonjs/core/...` imports instead of
the barrel import, and `src/App.tsx` loads the 3D scene with a dynamic
`import()` after the interface appears. Sizes of the built files (final build,
`npm run check:dist`), before and after:

| Item | Before (barrel import) | After (deep imports + lazy chunk) |
| --- | --- | --- |
| Entry JavaScript loaded at first paint | 7,494.5 KB raw / 1,673.2 KB gzip | 352.0 KB raw / 108.2 KB gzip (`index-Dbuwe4VX.js`) |
| 3D scene chunk (Babylon.js part) | part of the entry file | 1,144.8 KB raw / 274.7 KB gzip (`LabScene-0nodB12T.js`) |
| All JavaScript in `dist/` | 1,732.8 KB gzip | 482.9 KB gzip |
| `dist/` total | 7,704.8 KB raw | 1,938.4 KB raw |

These are sizes of built files, not speed or memory measurements. Gzip values
are zlib level 9 from `scripts/check-dist.mjs`, not a server's compression
setting. Startup time, frame rate and memory were not measured on any machine.

`npm run check:dist` passes (exit 0) with these budgets: entry script gzip
300 KB, any single file 6 MB raw, all JavaScript gzip 2.5 MB, `dist/` total
9 MB raw. It also checks that `dist/THIRD-PARTY-NOTICES.txt` (12,051 bytes,
written by `scripts/build-notices.mjs` during `npm run build`) has an entry for
each runtime dependency: `@babylonjs/core` 9.40.0 (Apache-2.0), `react` 19.3.1
(MIT), `react-dom` 19.3.1 (MIT). A CI step runs this check after the build.

### Unit tests (B-19, TD-25)

- `npx tsc --noEmit` exit 0.
- `npx vitest run`: **12 test files, 141 tests, all passed**. New:
  `tests/indexeddb.test.ts` (4 tests) and a `stampRunId` test in
  `tests/storage.test.ts`.
- `tests/indexeddb.test.ts` runs the real `IndexedDbBackend` against
  `fake-indexeddb` 6.2.9 (new dev dependency, an in-memory IndexedDB API for
  Node): creation of the database at version 2 with all four stores,
  persistence across a new connection, uninstall of a package record and body
  while runs stay, and the v1→v2 migration keeping existing records and adding
  `packageBodies`. Schema migrations are now versioned steps in
  `src/storage/store.ts` (`WORKSPACE_DB_VERSION = 2`).
- `stampRunId` now writes the run id on every measurement and snapshot copy
  when a run record is created (TD-25).

### Browser tests (9 tests per engine)

New `tests/browser/selection.spec.ts`: a real mouse click on the centre of the
SHM mass selects it (ray picking works with the deep Babylon imports); `G`
grabs it and `G` again releases it; a click on empty bench space deselects.
The click point is a fraction of the canvas box. All 9 tests also assert that
no console error and no page error occurred.

Results of `npm run test:e2e` on 2026-12-25 (production build, software WebGL2):

| Engine | Result | Time |
| --- | --- | --- |
| Chromium headless + Firefox headed (one run, `--project` not set) | 9 passed + 9 passed = 18 passed; WebKit tests in the same run could not launch (below) | 3.5 min for the run |
| WebKit headless, separate run | 9 passed | 1.1 min |

WebKit in the first combined run failed at `browserType.launch`: Playwright's
host-dependency check reported missing `libgles2` and `gstreamer1.0-libav` in
this container. With `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1` and the
local `LD_LIBRARY_PATH` (the same environment details as §9), WebKit passed all
9 tests. These were environment failures, not test failures; CI installs the
WebKit dependencies with `--with-deps`.

Local runs used `OPENLAB_E2E_PORT=5174` because a dev server was on port 5173;
`playwright.config.ts` now reads that variable for local runs (default and CI
stay 5173).

**GitHub Actions result:** both CI runs for commit `554aaae` finished with
conclusion **success** on attempt 1: push run 51827249300 (18:12:09 to 18:15:45
UTC, 3.6 min; browser step 18:13:16 to 18:15:42 UTC, 2.4 min) and
pull-request run 51827254061 (18:12:10 to 18:15:06 UTC, 3.0 min; browser step
18:12:53 to 18:15:04 UTC, 2.2 min). Every step succeeded, including the new
"Bundle budget and licence notices" step (`npm run check:dist`, 18:12:20 to
18:12:20 UTC on the push run) and the three-engine browser step; the report
upload step was skipped as expected. The job lists showed the new browser step
passing as a whole; the job log was not read, so the per-test output and any
use of the CI retry were not checked. The single check-run annotation on both
runs is a warning that `actions/checkout@v4` and `actions/setup-node@v4` target
Node.js 20 and are forced to run on Node.js 24 (a GitHub Actions deprecation
notice, not a test result).

### What this round does not show

- No upgrade of an existing version-1 IndexedDB database in a real browser;
  the migration is tested in Node with `fake-indexeddb` only.
- No target-hardware performance measurement, no hardware GPU run, no
  WKWebView/WebView2 run.
- The failure path of the lazy 3D chunk (chunk cannot be loaded) was not
  exercised in a browser (TD-35).

## 11. Addendum — round 7: PDF report, PNG graph and CSV import (2026-12-27)

Backlog B-10 / TD-24. Environment as in §1 (Linux container, 2 vCPU, no GPU);
Chromium for Testing headless shell 161.0.8219.4, software WebGL2. No Windows,
macOS, WKWebView or WebView2 run.

### What was added

- `src/analysis/pdf.ts`: PDF report writer with no dependency. Standard PDF
  fonts (Helvetica, Helvetica-Bold, WinAnsiEncoding), A4 pages, tables, page
  breaks and page footers; the experiment graph is drawn as vector paths from
  the same series data as the on-screen SVG graph. Characters outside WinAnsi
  are transliterated (`Ω` → `ohm`, `θ` → `theta`, `≥` → `>=`).
- `src/ui/png.ts`: the SVG graph is drawn on a canvas at 2× scale and encoded
  as PNG.
- `src/analysis/csvImport.ts`: reads the measurements CSV that the app writes
  (RFC 4180 quoting, byte-order mark, over-range rows). A row with a
  non-numeric value or no unit is skipped and reported, never changed. The
  imported readings replace the readings of the open run; the analysis and the
  graph are recomputed from them.
- `src/ui/graphs.ts`: graph series moved into `experimentGraph()` /
  `shmTrace()`, shared by the SVG graph, the HTML report, the PNG download and
  the PDF.
- Buttons: Data tab — Graph PNG, Report PDF, "Import readings from a
  measurements CSV"; Report tab — Download report (PDF), Graph PNG.

### Category 1 — unit tests

`npx tsc --noEmit` exit 0. `npx vitest run`: **13 test files, 148 tests, all
passed** (was 12 files / 141 tests). New `tests/reporting.test.ts` (7 tests):

| Test | What it checks |
| --- | --- |
| one-page PDF | `%PDF-1.4` header, `%%EOF` trailer, catalog, standard fonts, no embedded font file, sections 1–6, result value, vector path commands present |
| cross-reference table | `startxref` points at `xref`; every object offset points at an `N 0 obj` header; 90 readings grow the report beyond one page |
| string encoding | `(`, `)` and `\` escaped; `Ω`, `θ`, `≥` transliterated; `±` and `°` kept |
| CSV round trip | the app's own measurements CSV parses back to the same id, value, unit, tag, instrument, method, resolution, uncertainty and notes |
| quoted cells and over-range | quoted comma and doubled quotes parse; empty reading becomes an over-range record |
| skipped rows | a non-numeric value and a missing unit are skipped with a warning naming the row |
| rejection | empty file, a file without the measurement columns, and a file with no valid row are rejected with a clear message |

### Category 1 — browser test

New `tests/browser/reporting.spec.ts` (1 test; the suite is now 10 tests per
engine). It imports a 3-row CSV with the real file input, then downloads the
PDF and the PNG with real download events. Chromium result on 2026-12-27:
**1 passed (7.4 s; 13.0 s for the run including the production build and
preview server)**. The whole Chromium project was then run against the same
production build: **10 passed in 1.5 min** (gamepad 3, packages 3, reporting 1,
selection 1, settings 2).

New `tests/browser/viewport.spec.ts` (window-size pass for TD-31): at 1024×768
and at 1920×1080 the page has no horizontal overflow, the Start and Pause
buttons work, and all seven tabs open. Chromium result: **1 passed (19.5 s)**.
The report preview is a sandboxed iframe by design, so Chromium logs an
informational console error ("Blocked script execution in 'about:srcdoc'");
the test filters exactly that message and nothing else. The browser suite is now
11 tests per engine.

Observed in the browser: toast "Imported 3 readings from readings.csv. Results
and the graph are recomputed from them."; raw measurement table shows 3 rows;
results recomputed (mean period 0.9930 ± 0.0006 s, spring constant 20.02 ±
0.02 N/m); `openlab-report.pdf` starts with `%PDF-` and ends with `%%EOF`;
`openlab-graph.png` starts with the PNG signature; no console or page errors.

### Independent check of the PDF file

A PDF produced by the app in Chromium (3 imported readings, SHM) was checked
with poppler-utils 24.02.0 (extracted to `/tmp/pw`, not part of the repo):

- `pdfinfo`: 2 pages, page size 595.28 × 841.89 pt (A4), not encrypted, 18,959
  bytes.
- `pdftotext -layout`: sections 1–6 and their tables extract in reading order;
  page 2 holds the graph labels (period T 0.9919 … 0.9936 s) and sections 5–6.

### CI result for the PDF/PNG/CSV round

Commit `ed81b23`, both runs finished with conclusion **success** on attempt 1:
push run 52142371966 (17:06:24 to 17:09:29 UTC, 3.1 min; browser step 17:07:02
to 17:09:27 UTC, 2.4 min) and pull-request run 52142367779 (17:06:34 to
17:10:12 UTC, 3.4 min; browser step 17:07:40 to 17:10:06 UTC, 2.5 min). All
steps succeeded, including "Bundle budget and licence notices" and the
three-engine browser step; the report upload step was skipped as expected. This
covers Firefox and WebKit runs of the new reporting test, which were not run
locally. The job log was not read, so per-test CI output and retry use were not
checked. The actions were then upgraded to v5 to clear the Node.js 20 warning
annotation.

Commit `4059dfd` (the window-size test and `actions/checkout@v5`,
`actions/setup-node@v5`): push run 52143869687 (17:18:24 to 17:22:43 UTC) and
pull-request run 52143874440 (17:18:18 to 17:22:44 UTC), both conclusion
**success** on attempt 1. The browser step ran 17:19:16 to 17:22:41 UTC
(3.4 min) and passed the 11 tests in Chromium, Firefox and WebKit. Both v5
actions ran as written, and the check run has **no annotations**: the Node.js 20
deprecation warning is gone.

### Build sizes after this round

`npm run build` exit 0; `npm run check:dist` exit 0. Entry JS 366.3 KB raw /
113.0 KB gzip (was 108.2 KB), all JavaScript 487.7 KB gzip (budget 2,560 KB),
`dist/` total 1,952.7 KB raw (budget 9,216 KB). The new code adds about 4.8 KB
gzip to the entry chunk. Sizes only; no speed measurement.

### Environment note for the next round

The sandbox had no font configuration and no fonts. The Chromium renderer
crashed (`Target page, context or browser has been closed`) until
`fontconfig-config` and `fonts-dejavu-core` were extracted to `/tmp/pw` and
`FONTCONFIG_FILE` pointed at a minimal `fonts.conf`. With that, the browser
started and the tests above ran. `/tmp/pw` is not in the repository.

### What this round does not show

- Chromium ran the whole suite locally in this round; Firefox and WebKit ran in
  CI only.
- Keyboard focus order and a keyboard-only pass without a mouse were still not
  checked, and there is no touch-input test.
- The PDF layout is approximate (estimated text width). Long unbroken strings
  and unusual fonts were not tested; the PDF was not opened in Acrobat or
  Preview.
- No CSV files from other tools were imported: only the app's own column names.
- No target-hardware performance or memory measurement.

## 12. Addendum — round 8: input and fallback checks (2026-12-27)

Method: the same production bundle and Playwright setup as §11 (`vite build`,
`vite preview`, software WebGL2). Four new tests, each in Chromium, Firefox and
WebKit in CI; Chromium was run locally here. None of them measures speed or
science results; they check input paths and behaviour when a part fails.

### What was added

| Test | Gap | What it checks |
| --- | --- | --- |
| `tests/browser/keyboard.spec.ts` | TD-31 | No mouse: Tab reaches the canvas and the simulation buttons; Enter starts, pauses and resumes; Shift+Tab goes back, so focus is not trapped; arrow keys step the parameter slider; all seven tabs open with Enter; the focused button has a visible outline |
| `tests/browser/touch.spec.ts` | TD-31 | Context with `hasTouch`: a tap on the mass selects it; a tap on empty bench space deselects it |
| `tests/browser/upgrade.spec.ts` | TD-13 | A version-1 IndexedDB database is written by the test in the browser, then opened by the app: the version becomes 2, the four stores exist, the old run is listed in the Data tab, and a new save from the interface is stored |
| `tests/browser/lazy-failure.spec.ts` | TD-35 | The `LabScene-*.js` request is aborted: the app shows “3D view failed to load”, and a reading, the results table and the report still work |

The keyboard test found one real defect: `src/styles.css` set `outline: none`
on the 3D canvas, so keyboard focus on the canvas could not be seen. The rule
was replaced by a `:focus-visible` outline for buttons, selects, inputs, tabs
and the canvas.

### Result on 2026-12-27 (this container, headless Chromium 161)

- `npx playwright test --project=chromium keyboard touch upgrade lazy-failure`:
  **4 passed (28.6 s)**. The first run had three failures, all in the test code:
  the paused button is labelled “Resume” and not “Start”, the results table
  shows the unit as “ohm”, and the saved-run row shows the run id and not the
  run label. The tests were corrected; the app was not changed for those three.
  The fourth failure was the expected console message of the sandboxed report
  preview, now collected by `unexpectedErrors()` in `tests/browser/helpers.ts`.
- The browser suite is now 15 tests per engine (45 runs in CI).

### What this round does not show

- Firefox and WebKit did not run locally: only the Chromium browser is
  installed in this container. CI runs all three engines.
- A tap is the only touch gesture checked. Touch drag-to-look and pinch are not
  tested. No physical touch screen, no screen reader, no physical gamepad.
- The tab list does not use roving tabindex: the arrow keys do not change tabs.
- The 3D chunk test blocks the request in the browser; it does not test a
  packaged desktop build with a missing file (that check belongs to B-01).

### CI result for round 8

Commit `3171f60`: push run 52147409909 (17:47:14 to 17:51:38 UTC) and
pull-request run 52147415528 (17:47:17 to 17:52:09 UTC), both conclusion
**success** on attempt 1. The browser step ran the 15 tests in Chromium,
Firefox and WebKit, which means the keyboard, touch, upgrade and lazy-chunk
tests passed in all three engines. The check run has **no annotations**. The
job log was not read, so per-test output and retry use were not checked.
