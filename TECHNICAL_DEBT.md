# Technical Debt and Known Gaps

This file records gaps and shortcuts that are known and accepted for now. During
the foundation phase, most entries are "not yet known", not shortcuts.

| ID | Item | Type | Impact | Plan |
| --- | --- | --- | --- | --- |
| TD-01 | No benchmark measurements exist yet (tracking, rendering, sidecar). | Gap | Architecture decisions rely on published sources and judgement | M1 probes; benchmark plan in research/benchmark-methodology/ |
| TD-02 | No prototypes exist (interaction, physics, asset pipeline, package format). | Gap | Interfaces and formats are drafts | M1 spikes |
| TD-03 | Tracking performance on 8 GB M2 is unmeasured. Published MediaPipe figures are for mobile devices only. | Gap | Risk R-02 | M1-02 |
| TD-04 | WebGPU availability in WKWebView on supported macOS versions is unverified. | Gap | Must use WebGL2 baseline | M1-01 |
| TD-05 | Some licences not independently verified: NEURON (PyPI label unclear), COBRApy (dual licence text not verified), napari (licence file not fetched), Elmer release status. | Gap | Cannot accept these in registry yet | Verify before status change |
| TD-06 | Model bundle byte sizes are from a third-party measurement, not official pages. | Gap | Installer size estimate uncertain | Measure pinned artifacts in M1 |
| TD-07 | Content and asset licensing is proposed, not decided. | Open decision | Library content licence notice cannot be finalised | OQ-01 |
| TD-08 | Exact macOS minimum version not fixed. | Gap | Compatibility range unknown | M1-01 |
| TD-09 | Measurement/uncertainty model has no worked validation examples yet. | Gap | Scientific fidelity of instruments unproven | M2 + M4 |
| TD-10 | Library hosting for the first release is undecided. | Open decision | Distribution design incomplete | M2 |
| TD-11 | Experiment package and asset manifest specifications are v0.1 drafts. | Draft | Breaking changes expected until M2 round-trip test | M1-08, M2 |

## Implementation-phase entries (2026-12-23, v0.1.0 web build)

| ID | Item | Type | Impact | Plan |
| --- | --- | --- | --- | --- |
| TD-12 | Tauri desktop shell and Rust core not built (no Rust toolchain or target machines here). App is a web build only. | Gap | Not distributable as a desktop app yet | ADR-0011; backlog B-01 |
| TD-13 | SQLite workspace store not implemented; IndexedDB used behind `WorkspaceBackend`. No IndexedDB automated tests (the backend is exercised only in browser runs), no migrations beyond version 2; browser storage can be cleared or evicted. Settings are stored in `localStorage`. | Shortcut | Data loss possible if user clears site data; no backup prompt beyond Save/Export | ADR-0013; B-05, B-19 |
| TD-14 | `.olpkg` signatures (Ed25519), library index, downloads, update flow and `verifyInstalled` not implemented; only `experiment` packages can be installed and only while a matching Tier 0 solver is built in. Plain JSON import is still accepted with a warning (no manifest, no hashes). | Gap | Integrity is checked, the publisher is not authenticated; no library server | ADR-0017; B-21 |
| TD-15 | No camera tracking provider bundled. Head/hand/body tracking is interface + controller logic only. | Gap | FR-10, FR-12..FR-17 not functional end-to-end | ADR-0014; B-02 |
| TD-16 | No rigid-body physics engine. `SpringGrasp` is tested but not connected to the scene; apparatus motion is visual and parameter-driven. | Gap | No free carrying/pouring (FR-19, FR-42) | ADR-0015; B-06 |
| TD-17 | Apparatus meshes are procedural primitives and labels, not validated GLB assets; no asset pipeline or manifests in use. | Shortcut | Basic visuals; F1 fidelity not claimed | ADR-0012; B-07 |
| TD-18 | CI workflow (`.github/workflows/ci.yml`: npm ci, typecheck, unit tests, build, Playwright install of Chromium, Firefox and WebKit with system dependencies, Mesa software GL packages, 8 browser tests in three engines under `xvfb-run -a`, report upload on failure) ran on GitHub for commit `a674079`: push run 51424334364 = success; for commit `6c92ea4` (tests on the production build): push run 51426362364 and pull-request run 51426372374 = success in about 95 s. Since 2026-12-25 the suite has `chromium`, `firefox` (headed under Xvfb, no WebGL headless on Linux) and `webkit` projects; locally each engine passed 8 of 8 tests at 1440×900 on software WebGL2. The CI step builds the bundle a second time after the named build gate. | Verification gap (small) | Other viewport sizes untested; no test of the dev server; Firefox and WebKit WebGL2 is software-only in CI | B-04 |
| TD-19 | Main JS bundle is 7.65 MB minified (1.72 MB gzip) because of Babylon.js; built on the dev container, not profiled on target hardware. | Shortcut | Startup/memory unmeasured; likely fine but unproven on 8 GB M2 | B-18 |
| TD-20 | No performance measurement on MacBook Air M2 8 GB or Windows; no WKWebView/WebView2 test. | Gap | PERF-01..PERF-06 unmeasured; R-21, R-22 | B-11 |
| TD-21 | Validation is numerical only (14 reference cases on Linux container). No physical apparatus, no usability, no independent review. | Gap | Experiments stay `experimental` | ADR-0016; B-12 |
| TD-22 | Instrument parameters are declared simulation assumptions, not manufacturer data; no calibration UI; voltmeter/ammeter loading, drift, lag not modelled. | Assumption | Absolute readings are model-based, not traceable | Documented in `src/instruments/catalog.ts`; calibrate data when chosen |
| TD-23 | Gamepad mapping and accessibility settings exist and were browser-checked with a synthetic gamepad and synthetic settings, but no physical gamepad was tested; no screen-reader audit, no keyboard-only or window-resize pass. | Verification gap | ACC-03, ACC-05, ACC-07 partly verified | B-04, B-12, B-13 |
| TD-24 | PDF report export and PNG/SVG file download for graphs not implemented (graphs are SVG inside the app and HTML report; HTML can be printed to PDF). No dataset import (CSV) yet. | Gap | FR-28 partial | B-10 |
| TD-25 | `MeasurementRecord.runId` is stored empty; the run id lives on the enclosing `RunRecord`. | Minor bug | None in UI; fix with SQLite schema | B-05 |
| TD-26 | Titration equivalence estimate uses the steepest measured point; accuracy is limited by titration spacing (flagged when at the range edge). No curve fitting or derivative smoothing. | Limitation | Coarse steps give coarse estimates (e.g. 12.3 mL vs 10 mL at 2.58 mL spacing) | Clear in UI/report; optional fit later |
| TD-27 | **Resolved 2026-12-23 (ADR-0017):** imported package bodies are stored in IndexedDB (`packageBodies`) and load again after a reload; browser-checked. | Resolved | – | – |
| TD-28 | Python scientific tier and sidecar solver protocol (JSON-RPC) not implemented; the solver interface is in-process TypeScript only. | Gap | Only the four Tier 0 solvers exist | B-09 |
| TD-29 | Library download/verify/update flow not implemented; no hosting decision (OQ-10). | Gap | Only built-in packages are available offline | B-16 |
| TD-30 | No explicit fidelity declarations (F1/F2/F3) in the package schema or UI yet; packages list assumptions and limitations as text. | Gap | SR-01 partial | Next schema revision |
| TD-31 | Keyboard-only and window-size passes, touch input, and keyboard focus order were not checked in the browser; the Playwright suite runs only at 1440×900 (in Chromium, Firefox and WebKit). | Gap | Accessibility/usability risk | B-04, B-12 |
| TD-32 | `.olpkg` packages are not signed; integrity is checked against the manifest inside the same archive, so a tampered package with a rewritten manifest is accepted. There is no trusted-publisher check. | Gap | Users must trust the file source | ADR-0017; B-21 |
| TD-33 | Gamepad mapping is verified only by unit tests and a synthetic Gamepad object in Chromium, Firefox and WebKit (software WebGL2, Linux); no physical controller, no controller on Windows/macOS, no haptics. | Verification gap | Layout differences of real controllers untested | B-13 |
| TD-34 | Display settings live in `localStorage` (per origin) and are not part of the workspace database; clearing site data removes them. Text scaling uses CSS `zoom`, which is supported in current Chromium/Firefox/Safari but not in older WebViews. | Shortcut | Settings lost with site data; old WebViews ignore scaling | ADR-0013 follow-up; verify in WKWebView/WebView2 (B-01) |
