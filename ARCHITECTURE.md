# Architecture (Master Document)

Status: **proposed architecture** for review, with the v0.1.0 web build
implementing a subset of it (§8). Detailed designs are in
`docs/architecture/`. Decisions are recorded in
[docs/decisions/](docs/decisions/) and summarised in [DECISIONS.md](DECISIONS.md).

## 1. Architectural drivers

1. Scientific correctness must be independent of rendering and frame rate (FR-40).
2. Offline-first on three OS/architecture targets, including 8 GB RAM (OFF-01, CON-01).
3. A webcam-only first-person interaction system must be modular and replaceable (FR-10..FR-18).
4. Scientific computation needs many different domain tools; no single solver fits (FR-41).
5. Content must be installable and removable without damaging user records (FR-30..FR-33).
6. The code is MPL-2.0; bundled components must respect licence boundaries (CON-05).

## 2. System context

```
                        +---------------------------------------------+
                        |              OpenLab Library (optional)     |
                        |  index + packages (experiments, assets,     |
                        |  instruments, models, solvers, datasets...) |
                        +----------------------+----------------------+
                                               | user-initiated download
                                               v
+--------------------------------------------------------------------------+
|                         OpenLab Core (desktop app)                        |
|                                                                           |
|  +--------------------------- WebView UI (React + TS) -----------------+  |
|  |                                                                     |  |
|  |  App shell / Workspace UI     3D Scene (Babylon.js, WebGL2)        |  |
|  |  Analysis & Reports UI        Interaction Controller               |  |
|  |  Settings / Accessibility     Tracking workers (head, hand, body)  |  |
|  |  Library client UI            Webcam capture (local only)          |  |
|  +------------------+--------------------------------------+-----------+  |
|                     | Tauri IPC (commands/events)          |              |
|  +------------------v--------------------------------------v-----------+  |
|  |                    Rust Core Process (Tauri 2)                     |  |
|  |  - workspace & project store (SQLite)                              |  |
|  |  - package manager: download, verify, install, dependency resolve  |  |
|  |  - solver supervisor: launches/monitors sidecars, JSON-RPC         |  |
|  |  - asset/package cache, integrity, signing checks                  |  |
|  |  - settings, logging, file system boundaries                       |  |
|  +---------+-------------------------+--------------------------------+  |
|            | stdio JSON-RPC          | stdio JSON-RPC                   |
|  +---------v----------+   +----------v-----------+                      |
|  | Python Sci Runtime |   | Optional Solver      |  (installed on demand)|
|  | (bundled sidecar:  |   | Sidecars (GROMACS,   |                      |
|  |  NumPy/SciPy/SymPy |   | LAMMPS, ngspice, ...)|                      |
|  |  etc., pinned)     |   +----------------------+                      |
|  +--------------------+                                                    |
+--------------------------------------------------------------------------+
```

## 3. Layers and responsibilities

| Layer | Lives in | Responsibility | Must not |
| --- | --- | --- | --- |
| **Presentation** | WebView (React + TS) | Screens, workspace UI, analysis UI, settings | Contain scientific formulas or measurement models |
| **3D Rendering** | WebView (Babylon.js) | Scene graph, PBR materials, glTF assets, camera, picking/highlight, visual feedback | Decide scientific state |
| **Interaction** | WebView workers + controller modules | Camera capture, tracking controllers (head, hand, body, trigger), state machine (look/select/grab/manipulate/release), locomotion profiles | Write directly into solver state; use raw landmarks as object transforms |
| **Orchestration** | WebView (deterministic engine module) + Rust supervisor | Experiment lifecycle, simulation clock, event bus, state snapshots, solver calls, measurement scheduling | Depend on render frame timing |
| **Physics interaction** | WebView physics (Havok or Rapier, under investigation) | Contacts, grasp constraints, joints, object motion | Compute scientific results (titration, circuits, optics...) |
| **Scientific models** | Solver modules (TS/Rust) or solver sidecars (Python/native) | Governing equations, numerical methods, return results with units and metadata | Display UI or touch the file system directly |
| **Instrumentation** | Instrument model layer (TS) over solver results + measurement model | Calibration, resolution, noise, bias, uncertainty, display | Invent values that have no model |
| **Data** | Rust core + SQLite | Projects, experiment records, raw/processed observations, settings, package metadata, cache | Be overwritten by package removal |
| **Library** | Rust core + Library UI | Index fetch, download, resume, checksum/signature verification, dependency solve, install/remove/update, offline file install | Delete user records, install without integrity check |
| **Asset pipeline** | Offline build tools (Node/CLI), not shipped | Parametric/CAD/molecular generation, mesh export to GLB, manifest, validation records | Run at app runtime |

Detailed designs:

- [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md) – processes, IPC, frontend modules, Rust core, sidecars, storage, privacy/security.
- [docs/architecture/interaction-and-tracking.md](docs/architecture/interaction-and-tracking.md) – tracking pipeline, controllers, state machine, standing/seated locomotion, fallbacks.
- [docs/architecture/simulation-orchestrator.md](docs/architecture/simulation-orchestrator.md) – time model, commands, events, solver protocol, determinism, errors.
- [docs/architecture/measurement-and-instruments.md](docs/architecture/measurement-and-instruments.md) – instrument and measurement model, uncertainty.
- [docs/architecture/asset-pipeline.md](docs/architecture/asset-pipeline.md) – asset generation, validation, manifests.
- [docs/architecture/storage-and-library.md](docs/architecture/storage-and-library.md) – workspace store, package store, install/remove semantics, offline.
- [docs/architecture/analysis-and-reporting.md](docs/architecture/analysis-and-reporting.md) – raw vs processed data, analysis, reports, export.
- [docs/architecture/security-and-privacy.md](docs/architecture/security-and-privacy.md) – camera privacy, CSP/network blocking, package integrity, sidecar isolation.

## 4. Key architectural boundaries

1. **Render vs simulation.** The render loop runs at display rate. The simulation
   clock is a fixed-step accumulator owned by the orchestrator. Solvers never read
   the render delta time. Measurements are taken at simulation times.
2. **Game physics vs science.** The physics engine handles contacts, joints, and
   grasp constraints. Scientific values come from domain models. The two exchange
   state through defined interfaces only (for example, stopcock angle -> flow rate
   model -> volume delivered).
3. **UI vs tracking.** Tracking controllers publish typed, confidence-tagged
   interaction events (look ray, select, grab started/ended, trigger value,
   locomotion intent). The application does not read raw landmarks.
4. **WebView vs Rust core.** The WebView has no direct file system or network
   access for packages. All persistence, downloads, and sidecar launches go
   through typed Tauri commands.
5. **Core vs sidecars.** Solvers run in child processes with a versioned JSON-RPC
   protocol (docs/specifications/solver-interface.md). A missing or crashed
   sidecar yields an explicit error, never a fake result.
6. **App vs content.** Experiments, assets, instruments, models, and solvers are
   versioned packages with manifests and integrity hashes. The application ships
   a minimal built-in core (shell, physics layer, base models, a few base assets).
7. **User data vs packages.** User records store package id and version as
   references. Removing a package never removes records.

## 5. Data flow for one experiment run

```
tracking controllers --> interaction events --> Interaction Controller
                                                   | user intent (operate stopcock etc.)
                                                   v
Workspace UI  <--state/observations--  Orchestrator <--solver results--  Solver module / sidecar
                                             |                               ^
                                             | measurement request           | equations + state
                                             v                               |
                                       Instrument model (calibration, resolution, noise) --> Measurement records (raw)
                                             |
                                             v
                                       Analysis (fit, uncertainty) --> Processed results --> Graphs --> Report
```

## 6. Technology choices (proposed)

| Concern | Proposed choice | Status | Evidence |
| --- | --- | --- | --- |
| Desktop shell | Tauri 2 (Rust core, WKWebView on macOS, WebView2 on Windows) | Proposed | research/technology-comparisons/desktop-stack.md |
| Frontend | React + TypeScript + Vite | Proposed | Tauri docs recommend Vite for SPA |
| 3D rendering | Babylon.js (Apache-2.0), WebGL2 baseline, WebGPU optional | Proposed | research/technology-comparisons/3d-engine.md |
| Interaction physics | Havok (integrated) vs Rapier (deterministic) prototype | Under investigation | research/technology-comparisons/3d-engine.md |
| Webcam tracking | MediaPipe Tasks Vision as leading candidate; runtime path and scheduler decided by benchmark | Under investigation | research/technology-comparisons/webcam-tracking.md |
| Core scientific models | TS/Rust modules with fixed-step numeric methods | Proposed | ADR-0007 |
| Scientific Python tier | Bundled local Python runtime + pinned NumPy/SciPy/SymPy/uncertainties/lmfit | Proposed | research/technology-comparisons/solvers.md |
| Domain solver sidecars | Optional, installed on demand | Proposed | ADR-0007 |
| Local store | SQLite | Proposed | research/technology-comparisons/solvers.md |
| Asset pipeline | Build-time Node/CLI (JSCAD/Manifold/Replicad candidates, RDKit for molecules), GLB export | Proposed | research/technology-comparisons/asset-tools.md |

## 7. What the architecture deliberately leaves open

- Final tracking stack and execution path (webview WASM vs native sidecar) – pending benchmark.
- Physics engine for interaction – pending prototype.
- Exact embedded solver set for the first release – pending vertical-slice work.
- Library hosting for the first release – pending M2 design.
- Content licensing – pending owner decision (OQ-01).

## 8. Implementation status (v0.1.0 web build, 2026-12-23)

The full design in §2–§7 remains the target. The current build implements a
subset; deviations are recorded in ADR-0011 to ADR-0016.

| Layer (§3) | Where it lives now | Status |
| --- | --- | --- |
| Presentation | `src/App.tsx`, `src/ui/` | Implemented (React 19): experiment selector, apparatus controls, data/analysis, procedure, theory, report preview, library, controls/status panels |
| 3D rendering | `src/scene/LabScene.ts` | Implemented (Babylon.js 9, WebGL2): lab room, procedural apparatus for four experiments, labels, displays, picking outlines, first-person camera |
| Interaction | `src/interaction/controls.ts`, `grasp.ts`, `tracking.ts`, `gamepad.ts` | State machine, seated/standing locomotion, `SpringGrasp` component, `TrackingRuntime` interface and `NullTrackingRuntime`, standard gamepad mapping with edge detection. No camera provider. `SpringGrasp` is not yet connected to the scene |
| Orchestration | `src/core/orchestrator.ts`, `rng.ts` | Implemented in-process: fixed-step clock, command/event log, seeded readings, snapshot/restore. No JSON-RPC, timeout or cancellation protocol yet |
| Physics interaction | – | Not implemented (ADR-0015). Manipulation changes model parameters/inputs instead |
| Scientific models | `src/solvers/shm.ts`, `circuit.ts`, `optics.ts`, `titration.ts` | Four Tier 0 modules in TypeScript, in-process. Python and sidecar tiers not built |
| Instrumentation | `src/core/measurement.ts`, `src/instruments/catalog.ts` | Implemented: six instrument models with calibration, seeded noise, quantisation, uncertainty budget |
| Analysis and reporting | `src/analysis/stats.ts`, `experimentAnalysis.ts`, `export.ts`, `graphSvg.ts`, `pdf.ts`, `csvImport.ts` | Implemented: statistics, OLS, propagation, steepest-point estimate, CSV/JSON/HTML/PDF export (PDF from standard fonts, vector graph), SVG and PNG graphs, measurements CSV import; `ui/png.ts` converts SVG to PNG in the browser |
| Data | `src/storage/store.ts` | Web subset: `WorkspaceBackend` interface, IndexedDB backend (version 2: projects, runs, packages, packageBodies), memory backend. No SQLite. UI settings use `localStorage` |
| Library packages | `src/library/olpkg.ts` | Offline subset (ADR-0017): `.olpkg` export/import with manifest, SHA-256 file checks and version range; persistent local install; remove keeps runs. No signatures, index or downloads |

Boundaries that hold in the current code:

- UI components call the orchestrator, the analysis functions and the store
  service; they never compute scientific values themselves.
- The render loop calls `run.advance(dt)` and `scene.applyOutputs(outputs,
  params)`. The scene never feeds values back into the solver or decides
  scientific state.
- Looking never selects; selection, grab and operate go through
  `InteractionController`.
- Every displayed or recorded measurement is produced by an instrument model
  from the solver state; analysis results are derived from the raw records.
- There is no network code in `src/`; the app has no external runtime requests.

Boundaries that do not exist yet because their counterpart is unbuilt: the
WebView/Rust command boundary (no Rust core), the solver sidecar protocol, the
network-blocking layer (no tracking provider), and the physics/science
interface.

Data flow difference from §5: the user's manipulation in 3D sets solver
parameters or inputs (initial displacement `x0`, object distance, stopcock
opening, EMF). The solver state then drives the visuals, instruments, analysis
and report.

Dependencies added in this phase (production): `react`, `react-dom` (MIT),
`@babylonjs/core` (Apache-2.0). Development: `vite`, `@vitejs/plugin-react`
(MIT), `typescript` (Apache-2.0), `vitest` (MIT), `@types/*` (MIT). A Playwright
browser was used from `/tmp` for smoke checks only; it is not a project
dependency.
