# ADR-0004: Webcam Tracking Architecture and Stack

- Status: Under investigation (final stack pending benchmark M1-02)
- Date: 2026-12-23

## Context

One ordinary webcam must drive head view, hand tracking/grasp, finger-trigger
locomotion, and standing body orientation on an 8 GB M2 – locally, offline,
without telemetry. Candidates and evidence: `research/technology-comparisons/webcam-tracking.md`.

## Findings that shape the decision

1. MediaPipe Tasks Vision provides Face, Hand (21 landmarks), and Pose
   Landmarkers as Apache-2.0 code and (per maintainer statement) Apache-2.0 model
   bundles; runs in browser WASM with WebGL GPU delegate or CPU, and self-hosted
   offline.
2. `@mediapipe/tasks-vision` 1.x sends aggregated usage metrics to Google every
   60 s with no opt-out (issues #6407, #6291); no input data observed. Blocking or
   removing telemetry is required (PRIV-04).
3. OpenPose (non-commercial) and Ultralytics YOLO-Pose (AGPL-3.0) are rejected.
4. Finger-flexion as a continuous value is plausible but not verified for
   webcam-only use; errors grow with occlusion and edge-on view.
5. No official performance figures exist for the M2 target.

## Decision (proposed)

1. **Modular controller architecture** with replaceable `TrackingRuntime`
   implementations (WebView WASM, native sidecar, other library).
2. **Hybrid coordinated scheduling** default: face 20–30 Hz, hands 15 Hz adaptive
   up to 30 Hz during grasp/trigger, pose 5–10 Hz standing only, models unloaded
   when unused.
3. **MediaPipe Tasks Vision** is the leading candidate. Runtime path (WebView WASM
   vs native sidecar) decided by M1-02.
4. **Network policy:** CSP `connect-src 'self'`; pin a version verified free of
   usage logging or build from source; CI network-capture test; zero external
   requests.
5. **Models pinned by SHA-256** with licence/provenance records.

## Consequences

- Need a benchmark harness before any performance claim.
- Telemetry blocking must be verified every dependency upgrade.
- If webview WASM cannot meet latency/memory targets, the tracking runtime moves
  to a native sidecar without changing interaction interfaces.

## What would change it

M1-02 results showing another stack (MoveNet/RTMPose/ONNX Runtime) is clearly
better for body pose, or that 1.x telemetry cannot be blocked under the terms.
