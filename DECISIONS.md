# Decisions

All decisions from the foundation phase are **Proposed** unless stated otherwise.
In the implementation phase (from 2026-12-23) the agent takes reversible
implementation decisions and marks them **Accepted** with a date; the owner can
still change them. *Superseded* means replaced by a later decision. Full records
are in `docs/decisions/`.

| ID | Decision | Status | Would change it if... |
| --- | --- | --- | --- |
| [ADR-0001](docs/decisions/ADR-0001-licence.md) | Keep code under MPL-2.0; CC BY-SA 4.0 for experiments/content and CC BY 4.0 for official assets | Accepted (2026-12-23, under the owner's grant of full authority; OQ-01 closed) | Owner chooses another content licence |
| [ADR-0002](docs/decisions/ADR-0002-desktop-shell.md) | Tauri 2 + React + TypeScript + Vite | Proposed (React/TS/Vite in use; Tauri shell not built yet, see ADR-0011) | WKWebView graphics probe fails or blocks 3D performance on a target; then Electron or native rendering |
| [ADR-0003](docs/decisions/ADR-0003-rendering.md) | Babylon.js; WebGL2 baseline; WebGPU optional; probe in M1 | Proposed (Babylon.js + WebGL2 in use since 2026-12-23; WebGPU/WebView probe still open) | Probe shows Three.js or another engine is clearly better on target hardware; or WebGPU is needed and unavailable |
| [ADR-0004](docs/decisions/ADR-0004-tracking.md) | Modular tracking with coordinated scheduling (hybrid); MediaPipe Tasks Vision as leading candidate; telemetry blocked; final stack by benchmark | Under investigation (boundary and controllers implemented; no provider bundled, ADR-0014) | Benchmark M1-02 shows another stack or native sidecar is clearly better |
| [ADR-0005](docs/decisions/ADR-0005-interaction-model.md) | Separate look/select/grab/manipulate/release; confidence-gated grasp constraint | Accepted (implemented and unit-tested, 2026-12-23) | Prototype shows the state machine is impractical for seated users |
| [ADR-0006](docs/decisions/ADR-0006-locomotion.md) | Finger-trigger analogue speed; standing = body direction; seated = direction at onset | Accepted at controller level (unit-tested with synthetic input; keyboard stand-in trigger; webcam untested) | Finger flexion is not reliable; prototypes show discomfort or instability |
| [ADR-0007](docs/decisions/ADR-0007-solvers.md) | Tiered solvers: core modules; bundled Python scientific tier; optional native sidecars; JSON-RPC | Proposed (Tier 0 implemented in-process in TypeScript; Python and sidecar tiers not built) | Sidecar size/latency is unacceptable or a single tier proves sufficient |
| [ADR-0008](docs/decisions/ADR-0008-orchestrator.md) | Fixed-step simulation clock independent of render loop; command/event API | Accepted (implemented and tested, 2026-12-23) | None identified; required by FR-40 |
| [ADR-0009](docs/decisions/ADR-0009-storage-packages.md) | SQLite local store; content-addressed package store; record preservation on removal | Partially implemented: IndexedDB workspace store behind a backend interface (ADR-0013); removal-keeps-records tested; SQLite and .olpkg pending | Dataset analysis needs DuckDB earlier than expected |
| [ADR-0010](docs/decisions/ADR-0010-asset-pipeline.md) | Build-time scripted generation (Replicad/JSCAD/Manifold candidates, RDKit for molecules) -> GLB + manifest; GPL tools build-time only | Proposed (not built; v0.1.0 uses procedural primitive meshes, ADR-0012) | Pipeline spike M1-06 shows another tool is more reliable |
| [ADR-0011](docs/decisions/ADR-0011-web-core-first.md) | Build the app as a web core (Vite + React + TS + Babylon.js); defer the Tauri shell until Rust and target machines exist | Accepted (implementation decision, 2026-12-23) | Rust toolchain and target machines become available; owner chooses another shell |
| [ADR-0012](docs/decisions/ADR-0012-procedural-apparatus.md) | Procedural primitive apparatus meshes for v0.1.0, declared visual only; GLB asset pipeline deferred | Accepted (implementation decision, 2026-12-23) | Asset pipeline produces validated GLB apparatus |
| [ADR-0013](docs/decisions/ADR-0013-workspace-store-web.md) | Workspace store behind a backend interface; IndexedDB in the web build, memory backend for tests; SQLite stays the desktop target | Accepted (implementation decision, 2026-12-23) | Tauri core implements the same interface on SQLite |
| [ADR-0014](docs/decisions/ADR-0014-tracking-provider-deferred.md) | No camera tracking provider bundled; NullTrackingRuntime reports unavailable; keyboard and mouse are complete | Accepted (temporary implementation decision, 2026-12-23) | A pinned, network-blocked provider is benchmarked and verified |
| [ADR-0015](docs/decisions/ADR-0015-interaction-physics-deferred.md) | No Havok/Rapier integration yet; apparatus motion is visual and parameter-driven; spring-damper grasp exists only as a tested component | Accepted (temporary implementation decision, 2026-12-23) | Physics prototype M1-05 passes |
| [ADR-0016](docs/decisions/ADR-0016-validation-status.md) | Experiments stay "experimental" after numerical reference cases pass until target-platform, usability and review evidence exists | Accepted (implementation decision, 2026-12-23) | The listed evidence exists for a specific experiment |
| [ADR-0017](docs/decisions/ADR-0017-olpkg-v01-subset.md) | `.olpkg` v0.1 subset: stored ZIP, manifest + SHA-256 file records, integrity-checked offline import with persistent local install, remove keeps runs; no signatures, no index, no downloads | Accepted (implementation decision, 2026-12-23) | Signing keys and a hosting model exist |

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

See REQUIREMENTS.md §10 (OQ-01..OQ-12). Owner decisions still needed: content and
asset licence (OQ-01), approval or change of the proposed/implementation ADRs,
signing accounts for release, and legal input on GPL sidecars if those are ever
distributed.
