# System Architecture: Processes, Modules, and Interfaces

Status: proposed. Parent: [ARCHITECTURE.md](../../ARCHITECTURE.md).

## 1. Process model

| Process | Technology | Role | Lifetime |
| --- | --- | --- | --- |
| **Core process** (Rust) | Tauri 2 | Window, IPC, file system, SQLite store, package manager, solver supervisor, settings, logging | App lifetime |
| **WebView** | System WebView (WKWebView / WebView2) | React UI, Babylon.js scene, tracking workers, orchestrator module, physics, instrument models | App lifetime |
| **Python scientific sidecar** | Bundled Python runtime (pinned) | Tier 1 scientific computations (NumPy/SciPy/SymPy/uncertainties/lmfit; selected libraries) | Started on demand, kept warm, stopped on idle |
| **Domain solver sidecars** | Installed per package | Tier 2 native solvers (for example ngspice, GROMACS, LAMMPS, Gmsh) | Started per task/experiment |
| **Build-time asset tools** | Node CLI / external tools | Generate assets offline | Not shipped, not run at runtime |

The WebView has no Node.js integration. It gets privileged operations only
through Tauri commands.

## 2. Frontend module boundaries (WebView)

```
src/
  app/            window shell, routing, layout, theme, accessibility settings
  scene/          Babylon.js engine, camera rig, asset loader, picking, highlights
  interaction/
    tracking/     camera capture; controllers: head, hands, body; schedulers
    state/        look/select/grab/manipulate/release state machine
    locomotion/   standing and seated profiles, trigger mapping
    input/        keyboard, mouse, gamepad adapters (same event types)
  simulation/
    orchestrator/ clock, commands, events, snapshots, cancellation
    physics/      rigid bodies, constraints, grasp constraints (Havok or Rapier)
    models/       Tier 0 core scientific models (typed)
    instruments/  instrument definitions + measurement models
  analysis/       tables, fitting, statistics, uncertainty propagation
  reports/        report model, rendering, export
  workspace/      project/experiment views, records
  library/        library browser, install/update UI
  shared/         schemas (zod), units, types, event contracts
```

Rules:

- `scene` never imports `models`, `instruments`, or solver code; it reads
  orchestrated state and interaction state.
- `interaction` publishes typed events and never mutates scene transforms of
  grabbed objects directly; the physics layer applies constraints.
- `shared` contains the contract types and unit definitions; both frontend and
  (via generated bindings) Rust side share them.
- Tier 0 models are pure functions/classes with no DOM or Babylon dependency so
  they can be unit-tested headless.

## 3. Rust core modules

| Module | Responsibility |
| --- | --- |
| `workspace` | Projects, experiments, records, observations, measurements (SQLite), migrations, backup |
| `packages` | Library index cache, download with resume, SHA-256 check, optional Ed25519 signature check, dependency resolution, lockfile, install/remove/update, content-addressed store |
| `assets` | Asset cache paths, integrity checks, manifest reading |
| `solvers` | Launch sidecars, JSON-RPC framing, timeouts, cancellation, stdin/stdout pipes, process cleanup, resource limits |
| `settings` | User settings (tracking config, profiles, accessibility), per-user and per-project |
| `security` | CSP/network policy config, permission state, path validation |
| `logging` | Structured logs, crash-safe, local only |

## 4. IPC protocol (WebView <-> Rust)

- **Commands:** request/response, typed (`invoke`), one command per operation
  (for example `packages.install_start`, `packages.install_cancel`,
  `workspace.save_measurement`, `solvers.start`, `solvers.request`).
- **Events:** Rust -> WebView for long-running work (`packages.download_progress`,
  `packages.install_status`, `solvers.event`, `workspace.changed`).
- **Rules:** commands validate paths against allowed roots (app data, workspace,
  package store). Downloads go to a temp file, are hashed, then atomically moved.
  No command executes arbitrary package scripts.

## 5. Camera access path

The WebView requests the camera via standard media capture (`getUserMedia`).
Platform permission behavior in WKWebView/WebView2 (macOS TCC camera permission,
Windows privacy settings, `NSCameraUsageDescription` / Info.plist) must be
verified in M1-01/M1-03. The Rust core does not access the camera unless the
tracking runtime is moved to a native sidecar (open question in ADR-0004).

## 6. Threading model (WebView)

| Work | Where | Note |
| --- | --- | --- |
| Render loop | Main thread (WebGL2) | rAF; never blocks on solvers |
| Tracking inference | Web Worker(s) or main thread per benchmark | OffscreenCanvas/ImageBitmap transfer; one capture shared by controllers |
| Physics step | Fixed step inside orchestrator tick | Accumulator; decoupled from render |
| Orchestrator ticks | Worker (proposed) | Pure logic + message passing to main thread (scene state deltas) |
| Tier 0 model runs | Orchestrator worker or sidecar bridge | Long runs off the main thread |
| Analysis | Worker | Large datasets analysed off main thread |

## 7. Determinism and state ownership

- The orchestrator owns the authoritative simulation state. The scene mirrors it.
- Solver processes are stateless between calls unless an experiment declares a
  stateful session; session ids follow the experiment run.
- Randomness comes from a seeded generator recorded in the run record.
- Every run record stores: experiment id/version, package hashes, solver versions,
  app version, seed, initial conditions, time step, and result hash.

## 8. Failure handling

| Failure | Behaviour |
| --- | --- |
| Camera unavailable or denied | Tracking stops with visible status; alternative controls continue to work |
| Tracking model fails to load | Status shows "tracking unavailable"; no crash |
| Sidecar fails to start | Experiment reports the solver as unavailable; no result is written |
| Sidecar crash/timeout | Orchestrator cancels the call, sets error state, allows retry/reset; partial results are marked incomplete |
| Corrupt package | Install rejected with hash mismatch; nothing activated |
| Missing package on open | Record opens read-only; package marked missing; offer install from Library |

## 9. Settings boundaries

- App settings: UI, accessibility, tracking calibration, camera choice, network
  policy visibility.
- Experiment settings: initial conditions, parameters, seed.
- No experiment may write app settings; no package may read user data outside the
  paths given by the orchestrator.
