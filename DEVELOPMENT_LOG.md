# Development Log

Newest entries first. Each entry states what was done, what was found, and what
remains open. No entry claims a result that was not observed.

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
