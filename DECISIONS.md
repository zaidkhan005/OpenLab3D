# Decisions

All decisions in this phase are **Proposed** unless stated otherwise. A decision
becomes *Accepted* after review; *Superseded* when replaced. Full records are in
`docs/decisions/`.

| ID | Decision | Status | Would change it if... |
| --- | --- | --- | --- |
| [ADR-0001](docs/decisions/ADR-0001-licence.md) | Keep code under MPL-2.0; propose CC BY-SA 4.0 for experiments/content and CC BY 4.0 for official assets | Proposed (code licence Confirmed) | Owner chooses another content licence |
| [ADR-0002](docs/decisions/ADR-0002-desktop-shell.md) | Tauri 2 + React + TypeScript + Vite | Proposed | WKWebView graphics probe fails or blocks 3D performance on a target; then Electron or native rendering |
| [ADR-0003](docs/decisions/ADR-0003-rendering.md) | Babylon.js; WebGL2 baseline; WebGPU optional; probe in M1 | Proposed | Probe shows Three.js or another engine is clearly better on target hardware; or WebGPU is needed and unavailable |
| [ADR-0004](docs/decisions/ADR-0004-tracking.md) | Modular tracking with coordinated scheduling (hybrid); MediaPipe Tasks Vision as leading candidate; telemetry blocked; final stack by benchmark | Under investigation | Benchmark M1-02 shows another stack or native sidecar is clearly better |
| [ADR-0005](docs/decisions/ADR-0005-interaction-model.md) | Separate look/select/grab/manipulate/release; confidence-gated grasp constraint | Proposed | Prototype shows the state machine is impractical for seated users |
| [ADR-0006](docs/decisions/ADR-0006-locomotion.md) | Finger-trigger analogue speed; standing = body direction; seated = direction at onset | Proposed (untested) | Finger flexion is not reliable; prototypes show discomfort or instability |
| [ADR-0007](docs/decisions/ADR-0007-solvers.md) | Tiered solvers: core modules; bundled Python scientific tier; optional native sidecars; JSON-RPC | Proposed | Sidecar size/latency is unacceptable or a single tier proves sufficient |
| [ADR-0008](docs/decisions/ADR-0008-orchestrator.md) | Fixed-step simulation clock independent of render loop; command/event API | Proposed | None identified; required by FR-40 |
| [ADR-0009](docs/decisions/ADR-0009-storage-packages.md) | SQLite local store; content-addressed package store; record preservation on removal | Proposed | Dataset analysis needs DuckDB earlier than expected |
| [ADR-0010](docs/decisions/ADR-0010-asset-pipeline.md) | Build-time scripted generation (Replicad/JSCAD/Manifold candidates, RDKit for molecules) -> GLB + manifest; GPL tools build-time only | Proposed | Pipeline spike M1-06 shows another tool is more reliable |

## Rejected approaches (recorded so they are not re-opened without new evidence)

| Approach | Reason |
| --- | --- |
| OpenPose as tracking model | Non-commercial research licence |
| Ultralytics YOLO-Pose as tracking model | AGPL-3.0 / paid licence; AGPL obligations conflict with distribution goals |
| Gaze-only activation of objects | Violates FR-11; accidental activation |
| Gaze-directed locomotion as primary control | Couples view and travel; accidental movement (FR-16, FR-17) |
| Mandatory VR hardware or special sensors | Violates the ordinary-webcam requirement |
| Game physics engine as scientific solver | Wrong tool for scientific accuracy (FR-41) |
| Cloud inference for tracking | Violates offline and privacy requirements |
| Blender as runtime dependency | Not needed; GPL; authoring tool only |
| Bundling all domain solvers in the base installer | Size, licence, and platform constraints; optional sidecars instead |

## Open decisions

See REQUIREMENTS.md §10 (OQ-01..OQ-12).
