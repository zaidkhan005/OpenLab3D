# Master Development Plan and Backlog

Owner of this plan: the development agent, under the 2026-12-23 handover.
Updated: 2026-12-23 (implementation phase start).

The plan turns the roadmap into an ordered backlog. Status meaning:

- **Done** – implemented, and checked by a test or a recorded observation.
- **Partial** – part is implemented and checked; the rest is listed.
- **Next** – ready to start, no external resource needed.
- **Blocked** – needs hardware, an account, a toolchain, or an owner decision
  that is not available in the current environment.

Evidence rules: `DEVELOPMENT_RULES.md` and ADR-0016 (validation status).
Targets are not results. No benchmark or validation claim appears here without
the method, machine and date in `docs/testing/test-report.md`.

## 1. Audit of the foundation (start of the implementation phase)

**Genuinely complete**

- M0 documents: requirements with status labels, architecture, research
  comparisons, Integration Registry (67 entries, YAML parses, validated), ADRs
  0001-0010, roadmap, risk register, technical debt, development log,
  validation policy, licence audit, PR #1 open with 52 files.
- Internal references: 87 Markdown links checked, 0 broken; 10 ADRs indexed;
  116 requirement IDs unique.

**Incomplete or incorrect before implementation**

- No application code, tests, experiments, assets, or measurements existed.
  The repository was documents only.
- `REQUIREMENTS.md` FR-08/ACC-03/project bible labelled gamepad support as
  Confirmed; corrected to Proposed (fixed before PR #1 was opened).
- Open questions OQ-01..OQ-12 and all ADRs were unresolved; no architecture had
  been exercised by code.

**Fixed before implementation started**

- PR #1 reviewed file by file; corrections committed (`2792f29`) and pushed to
  the same branch. No merge into `main` (the branch is still the PR head, so the
  new commits appear in PR #1; the PR remains open for review).

**Still open architecture decisions**

- OQ-03 WebGPU in WebView, OQ-04 physics engine, OQ-02/OQ-07/OQ-08 tracking
  stack and trigger mapping, OQ-06 minimum macOS, OQ-01 content licence.

## 2. Milestone status (2026-12-23)

| Milestone | Status | Notes |
| --- | --- | --- |
| M0 Foundation | Done (reviewed via handover) | + pre-PR link/YAML/consistency checks |
| M1 Evidence and prototypes | Partial | M1-08 package-format subset done (JSON import/export, validation); no hardware probes (M1-01..M1-07 blocked or not started) |
| M2 Core infrastructure | Partial (web build) | Scaffold, orchestrator, Tier 0 solvers, instruments, measurement model, workspace store (IndexedDB), analysis, export, experiment packages, UI shell, keyboard/mouse controls. Missing: Tauri/Rust core, SQLite, Python sidecar, .olpkg ZIP, CI |
| M3 Interaction v1 | Partial | State machine, grasp constraint (component), seated/standing locomotion with stand-in trigger, fallback controls. Missing: camera provider, tracking benchmark, gamepad, usability tests |
| M4 Pilot experiment (SHM) | Partial | Complete end-to-end web flow with numerical reference cases passed; usability, cross-platform and physical verification open; status stays `experimental` |
| M5 First release set | Partial | All four candidate experiments have solvers, procedures, theory, assessment and numerical validation cases; still `experimental` |
| M6 Packaging and release | Not started | No Tauri installer, signing, notarization |
| M7 Expansion | Not started | – |

## 3. Prioritised backlog

### P0 — do next

| ID | Task | Status | Notes |
| --- | --- | --- | --- |
| B-01 | Tauri 2 desktop shell around `dist/` (Rust core, commands, window, CSP) | Blocked | Needs Rust toolchain + target machines to build and test (ADR-0011) |
| B-02 | Tracking provider (pinned MediaPipe Tasks Vision + WASM + model files, telemetry block, network test, camera flow, calibration) | Blocked | Needs webcam + target machines for verification; telemetry block must be proven by capture (ADR-0014, R-05) |
| B-03 | CI workflow: `npm ci`, typecheck, unit tests, build, browser tests on push and pull request | Done (push run 51424334364 on commit `a674079`: success, about 91 s; PR-event run still in progress at check time) | `.github/workflows/ci.yml` |
| B-04 | In-repo browser smoke tests (Playwright dev dependency) | Done (settings, `.olpkg` packages, gamepad; 8 tests in each of Chromium, Firefox and WebKit against the production build via `vite preview`; Firefox runs headed under Xvfb because headless Firefox on Linux has no WebGL) | `tests/browser/`, `playwright.config.ts`, `npm run test:e2e`; 1440×900, software WebGL2, synthetic gamepad |
| B-05 | SQLite workspace backend behind `WorkspaceBackend` | Blocked | Part of B-01 |
| B-06 | Physics prototype and integration (Havok vs Rapier, deterministic step, grasp/carry, pouring inputs) | Blocked | Needs target hardware for measurement; partial prototype possible in browser |
| B-07 | GLB apparatus assets through a build-time pipeline + manifests | Next | Replaces procedural meshes (ADR-0012, M1-06) |
| B-08 | `.olpkg` ZIP package format with manifest, hashes, persistent import | Done (offline subset, ADR-0017); signatures, index and downloads remain | Ed25519 signatures need a key and release process; downloads need OQ-10 |
| B-09 | Python scientific sidecar tier (none needed by the four current experiments) | Next | Add when an experiment needs it (e.g. SciPy/NumPy statistics) |
| B-10 | PDF report export, PNG graphs and CSV dataset import | Done (2026-12-26: dependency-free PDF writer with vector graph, PNG download from the SVG graph, measurements CSV import that recomputes analysis; unit-tested and browser-checked in Chromium, Firefox and WebKit). Limits: approximate text metrics, no WinAnsiOut symbols, CSV only in the app's own column names | `src/analysis/pdf.ts`, `src/analysis/csvImport.ts`, `src/ui/png.ts`; TD-24 |
| B-11 | Performance benchmarks on MacBook Air M2 8 GB and Windows | Blocked | Needs the hardware; script and method exist in the benchmark plan |
| B-12 | Usability tests seated and standing with alternative controls | Blocked | Needs participants |
| B-13 | Gamepad support and accessibility settings (text size, contrast, reduced motion) | Done in code and browser-checked with a synthetic gamepad and synthetic settings; physical gamepad, screen-reader audit and keyboard-only pass remain | ACC-03 (gamepad), ACC-05, ACC-07 |
| B-21 | Package signing (Ed25519), library index and downloads, update flow | Blocked on OQ-10 and a release signing key | ADR-0017; integrity without publisher authentication today |

### P1 — important after P0

| ID | Task | Status |
| --- | --- | --- |
| B-14 | More experiments and disciplines | Next |
| B-15 | Assessment/viva scope (FR-27, OQ-09) | Open decision |
| B-16 | Library hosting and download/verify/install pipeline (OQ-10) | Open decision |
| B-17 | Walking-in-place refinement; trigger mapping study (OQ-07, OQ-08) | Blocked on tracking |
| B-18 | Reduce bundle size (Babylon.js is 7.65 MB minified / 1.72 MB gzip) by deep imports and code splitting | Done (2026-12-25: deep imports + lazy 3D chunk; entry JS 1,673 KB → 108 KB gzip, `dist/` 7.70 MB → 1.94 MB; no target-hardware profiling) |
| B-19 | IndexedDB automated tests and schema migration path | Done (versioned migrations v1→v2; real backend tested in Node with `fake-indexeddb`; real-browser upgrade path not tested) |
| B-20 | Bundle-size and licence-notice check in CI | Done (2026-12-25: `scripts/check-dist.mjs`, `dist/THIRD-PARTY-NOTICES.txt`; CI step after the build) |

### P2 — later

- Experiment authoring SDK and visual editor.
- Additional solver sidecars (RDKit, Cantera, ngspice, GROMACS, LAMMPS, DOLFINx, Project Chrono).
- DuckDB analytical store, user-generated assets, Linux support.

## 4. Immediate task list (ordered)

Done in the second implementation round (2026-12-23): CI file (B-03), `.olpkg`
format and persistent import (B-08), gamepad mapping and accessibility settings
(B-13), and OQ-01 content licence (ADR-0001 accepted). Done in the third
round: Playwright browser tests in the repo and in CI (B-04). Done in the
fifth round (2026-12-25): Firefox and WebKit projects added to the browser
suite (B-04). Done in the sixth round (2026-12-25): bundle reduction with deep
Babylon imports and a lazy 3D chunk (B-18), IndexedDB tests and versioned
migrations (B-19), bundle-budget and licence-notice gate in CI (B-20), run id stamped on saved measurements (TD-25), SVG graph download, and a browser test
for click selection, grab and deselect. Done in the seventh round (2026-12-27):
PDF report export, PNG graph download and measurements CSV import (B-10, TD-24). Done
in the eighth round (2026-12-27): keyboard-only, touch, real-browser workspace
upgrade and lazy-chunk fallback checks, plus a visible focus mark (TD-13, TD-23,
TD-31, TD-35).

1. Replace primitive apparatus with GLB assets from a build-time pipeline (B-07).
2. Add package signing only when a key and release process exist; add the library index and downloads after OQ-10 (B-21).
3. Further reporting work if needed: curve fits and discussion text in the report, CSV column mapping for files from other tools, error bars on graphs.
4. When Rust is available: Tauri shell + SQLite backend (B-01, B-05).
5. When a webcam and target machines are available: tracking provider + benchmark (B-02, B-11) and usability tests (B-12).

## 5. Blocked items and what is missing

Step-by-step instructions for the owner are in
[help-needed.md](help-needed.md): how to run the app, how to measure, how to run
a usability session, how to make a signing key, and what to send back.

| Missing resource | Blocked work | What is already prepared | Verification procedure ready |
| --- | --- | --- | --- |
| Rust toolchain (`cargo`, `rustc`), Windows/macOS machines | Tauri shell, signed installers, WKWebView/WebView2 probes | Web build with relative paths; storage backend interface | `research/benchmark-methodology/` and M1-01 plan |
| Webcam + GPU | Head/hand/body tracking provider, tracking benchmark | `TrackingRuntime` interface, `NullTrackingRuntime`, controllers and tests | M1-02 benchmark plan + network capture test |
| MacBook Air M2 8 GB, Windows machine | Frame rate, memory, startup, thermal measurements | App builds and runs; measured container figures only | test report lists exact steps |
| Human participants (seated and standing) | Usability (category 4) | All functions available with keyboard and mouse | procedure in each experiment; test-strategy §5 |
| Owner | Signing accounts, hosting choice (OQ-10), review of accepted ADRs (OQ-01 content licence was decided on 2026-12-23) | Accepted defaults in ADRs; `.olpkg` exports carry CC-BY-SA-4.0 | – |
| Legal reviewer | GPL sidecar distribution terms if sidecars ship | Separate-process design, source-offer plan | `docs/licensing/licence-policy.md` |
