# Roadmap

Phases are sequential where dependencies require it. **No dates and no capacity
estimates are given.** A milestone is complete only when its exit criteria are met
with evidence.

## M0 — Foundation (this phase)

**Goal:** a coherent, evidence-based foundation.

Exit criteria (from the master instruction):

1. Repository inspected and current state recorded.
2. Vision converted to a structured requirements specification with status labels.
3. Standing and seated interaction requirements incorporated.
4. Head, hand, and locomotion architecture researched.
5. Finger-trigger locomotion evaluated as a technical proposal.
6. Single-webcam tracking problem has a documented research and benchmark plan.
7. Desktop and 3D architecture evaluated.
8. Scientific solver architecture researched.
9. Simulation orchestrator specified.
10. Asset and experiment package architecture proposed.
11. Offline operation and content distribution specified.
12. Scientific validation requirements documented.
13. Licensing and integration risks investigated.
14. Project documentation coherent and current.
15. Phased roadmap and risk register exist.
16. Unresolved questions and unverified assumptions listed explicitly.

**Status:** complete. Reviewed via the owner handover of 2026-12-23, which
authorised autonomous implementation. Pre-PR link, YAML and consistency checks
were run before this (see DEVELOPMENT_LOG.md).

**Dependencies:** none. **Critical risks:** none (documentation only).

---

## Implementation status (2026-12-23, v0.1.0 web build)

This table records how far each milestone has progressed. Details are in
[docs/development-plan.md](docs/development-plan.md); evidence is in
[docs/testing/test-report.md](docs/testing/test-report.md).

| Milestone | Status | Implemented | Still open |
| --- | --- | --- | --- |
| M0 Foundation | Done | Documents, registry, ADRs 0001-0010 | – |
| M1 Evidence and prototypes | Partial | M1-08 subset: experiment packages with validation, `.olpkg` integrity-checked export/import, persistent install | Hardware probes M1-01..M1-07 (no Rust, no target machines, no webcam); package signing and library index not built |
| M2 Core infrastructure | Partial (web) | Orchestrator, Tier 0 solvers, instruments, measurement records, analysis, IndexedDB workspace store, UI shell, keyboard/mouse controls, four packages, CI workflow with 148 unit tests and 15 Playwright browser tests in three engines (push runs on GitHub: success) | Tauri/Rust core, SQLite, Python sidecar |
| M3 Interaction v1 | Partial | State machine, grasp spring-damper component, seated/standing locomotion, keyboard/mouse alternatives, standard gamepad mapping (synthetic test only), display/accessibility settings | Camera provider, tracking benchmark, physical gamepad test, usability tests |
| M4 Pilot experiment (SHM) | Partial | Complete web flow; 4 numerical reference cases pass | Usability, cross-platform and physical verification; status stays experimental |
| M5 First release set | Partial | All four candidate experiments implemented with numerical reference cases | Validation evidence of M4 type for each; independent review |
| M6 Packaging and release | Not started | – | Tauri installers, signing, notarization, release checklist |
| M7 Expansion | Not started | – | – |

Decisions taken for this phase: ADR-0011 (web core first), ADR-0012
(procedural apparatus), ADR-0013 (IndexedDB store behind an interface),
ADR-0014 (no tracking provider bundled), ADR-0015 (no physics engine yet),
ADR-0016 (validation status rule), ADR-0017 (`.olpkg` v0.1 subset), and
ADR-0001 accepted (content licence: CC BY-SA 4.0 for experiments, CC BY 4.0
for assets).

---

## M1 — Evidence and prototypes

**Goal:** replace the main engineering assumptions with measurements on the target
machines before committing the core stack.

Work items (prototypes are throw-away or small, not the application):

| ID | Prototype / probe | Question answered | Output |
| --- | --- | --- | --- |
| M1-01 | Graphics probe in packaged Tauri app on Windows 10, Windows 11, macOS arm64, macOS x64 | WebGL2 works? Is WebGPU exposed in WKWebView/WebView2? Measured frame rate of a reference scene with 100k–500k triangles | Probe report, ADR update for ADR-0002/0003 (OQ-03, OQ-06) |
| M1-02 | Tracking benchmark harness and run on M2 8 GB (+ Windows, lower-end) | Strategy A vs B vs hybrid: fps, latency, memory, CPU, GPU, dropped frames, thermal, accuracy, stability; webview WASM vs native sidecar; telemetry blocked | Benchmark report, ADR-0004 final stack |
| M1-03 | Finger-trigger prototype (index flexion -> continuous value) | Reliability across hand orientations/lighting/occlusion; comfortable range; false activation | Trigger mapping report, ADR-0006 update |
| M1-04 | Seated vs standing locomotion prototype | Direction stability while looking around; body-orientation estimation quality; comfort | Locomotion report, ADR-0006 update |
| M1-05 | Physics engine comparison: Havok vs Rapier in Babylon.js | Determinism, fixed step, grasp constraint quality, joint support, WASM size/CPU | Physics ADR (OQ-04) |
| M1-06 | Asset pipeline spike | Replicad vs JSCAD/Manifold vs OpenSCAD for a graduated burette; RDKit molecule -> GLB; manifest generation | Pipeline report, ADR-0010 update |
| M1-07 | Embedded Python sidecar spike | Installer size, startup time, memory of pinned NumPy/SciPy/SymPy stack; IPC round-trip latency | Solver tier report, ADR-0007 update |
| M1-08 | Package format round-trip | Sign/verify, dependency resolve, install, remove without record loss, offline install | ADR-0009 update |

**Exit criteria:** every Open Question tagged M1 is either answered with evidence or
explicitly deferred with a reason; benchmark methodology was followed; results are
committed.

**Dependencies:** M0 review. **Critical risks:** R-01 (WKWebView graphics), R-02
(tracking cost on 8 GB), R-03 (grasp stability), R-05 (telemetry).

---

## M2 — Core infrastructure

**Goal:** the smallest skeleton that can load an experiment package, run a
deterministic simulation, take one measurement, and store it.

- Workspace store (SQLite schema, migrations), project model.
- Orchestrator: fixed-step clock, command/event API, snapshots, cancellation.
- Solver protocol and solver supervisor (TS module host + Python sidecar).
- Package manager: fetch/verify/install/remove/update, offline install, lockfile.
- Asset manifest/loader for GLB, fidelity metadata.
- Measurement model v1 and raw/processed data records.
- Base UI shell, accessible alternative controls (keyboard/mouse/gamepad).
- CI: unit tests, schema validation, licence notice check.

**Exit criteria:** an automated test installs a sample experiment package offline,
runs a scripted interaction for a fixed simulated duration at different render
frame rates, and produces identical result records; removal of the package keeps
records readable.

**Dependencies:** M1 decisions for ADR-0002/0003/0004/0007/0009/0010.

---

## M3 — Interaction system v1 (standing and seated)

**Goal:** first-person head view, hand grasp/release, finger-trigger locomotion,
both profiles, all fallbacks.

- Tracking controllers behind interfaces; calibrated, recentred, filtered.
- Interaction state machine: look -> select -> grab -> manipulate -> release.
- Grasp constraints with confidence gating; object inertia from physics layer.
- Standing profile (body-orientation direction, optional WIP) and seated profile
  (onset head direction, stable while looking).
- Left/right locomotion-hand selection; held-object protection.
- Camera disable, status display, telemetry/network blocked and tested.
- Keyboard/mouse/gamepad equivalents.

**Exit criteria:** the benchmark matrix in research/benchmark-methodology/ passes
the agreed targets on the reference machine; usability tests (category 4) with
seated and standing users show every interaction reachable without tracking;
known failure modes documented.

**Dependencies:** M1 tracking results, M2 orchestrator/physics. **Critical risks:**
R-02, R-03, R-04, R-08.

---

## M4 — Pilot experiment, scientifically validated

**Goal:** one complete experiment end to end with a validation record.

Recommended pilot: **Simple Harmonic Motion (spring–mass)** – low asset complexity,
analytic reference solution, exercises measurement/uncertainty/graphs/report, and a
natural first "grab and release" interaction. (See
docs/scientific-validation/initial-experiments.md.)

- Experiment package for the pilot with all required sections.
- Solver, instrument (ruler/stopwatch or photogate with measurement model), procedure.
- Validation plan executed with reference cases and tolerances.
- Analysis, graph, report export; raw/processed separation.

**Exit criteria:** validation report with quantitative comparison against
independent reference values; all four test categories documented; package
installable/removable offline.

**Dependencies:** M2, M3 (or scripted interaction if M3 is late). **Critical risks:**
R-06 (validation quality), R-07 (uncertainty model).

---

## M5 — First release experiment set

**Goal:** a small set of complete experiments across disciplines.

Candidate set (recommended after evaluation):
1. Acid–base titration (chemistry).
2. Ohm's law and series/parallel circuits (electricity).
3. Refraction and thin lenses (optics).
Plus the validated pilot from M4 (SHM).

Each experiment needs its own asset set, instrument models, solver, validation
record, theory, procedure, and assessment. Only complete experiments ship.

**Exit criteria:** four validated experiments; each has F1/F2/F3 declarations and
evidence; cross-platform runs on all target machines.

**Dependencies:** M3, M4. **Critical risks:** R-06, R-09 (asset effort), R-10.

---

## M6 — Packaging and first public release

- Signed/notarized macOS builds (arm64, and x64 if M1-01 passes), signed Windows
  installer, WebView2 deployment choice for offline use.
- Package repositories and integrity (index + hashes + optional signatures).
- Crash-safe updates; licence notices and source offers for bundled components.
- Documentation for users (install, offline install, privacy, controls).

**Exit criteria:** clean install and first experiment on the three target machines
without internet; licence audit complete for shipped bytes; release checklist passed.

---

## M7 — Expansion (after first release)

- More disciplines and experiments; advanced/research level experiments.
- Solver sidecar catalogue (e.g., RDKit, Cantera, ngspice, GROMACS, LAMMPS,
  DOLFINx, Project Chrono) installed on demand.
- Walking-in-place refinement, gesture teleportation as optional alternative.
- Experiment authoring SDK and, later, visual editor.
- User-generated assets, DuckDB analytical store if datasets need it.
- Optional platform expansion (Linux first).

## Dependency summary

```
M0 -> M1 -> M2 -> M3 -> M4 -> M5 -> M6 -> M7
              \-> (M2 supports M4 scripted path)
```

M1 is the gate. Do not start M2 before the M1 graphics, tracking, and physics
decisions are recorded, because they change the frontend and runtime structure.
