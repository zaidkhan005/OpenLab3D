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
