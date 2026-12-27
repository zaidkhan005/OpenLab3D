# ADR-0014: No camera tracking provider in v0.1.0 web build

Status: **Accepted (implementation decision, 2026-12-23)**. Temporary; to be
superseded after the M1-02 benchmark.

## Context

FR-10 to FR-18 require webcam head, hand and body tracking. The research
(ADR-0004, `research/technology-comparisons/webcam-tracking.md`) identifies
MediaPipe Tasks Vision as the leading candidate, but it also found that
`@mediapipe/tasks-vision` 1.x sends aggregated usage metrics to Google every
60 s with no official opt-out. PRIV-04 and R-05 require that this is blocked and
verified by network capture before shipping.

The current environment has no webcam, no GPU, and no Windows/macOS target
machines; a tracking provider could not be tested for accuracy, latency or
network behaviour. Bundling a provider that cannot be run or verified would
violate the honesty rules (no feature claimed without testing).

## Decision

1. Define the tracking boundary now: `TrackingRuntime` and confidence-tagged
   observation types (head pose, hand trigger/grasp, body yaw) in
   `src/interaction/tracking.ts`. The application consumes only these typed
   observations.
2. Ship `NullTrackingRuntime` as the only provider. Its status is `unavailable`,
   `cameraActive` is false, `start()` rejects with a clear message, and the UI
   shows "Camera tracking: unavailable · keyboard + mouse".
3. Implement and test the controller layer that consumes tracking input
   without a camera: the interaction state machine (ADR-0005), seated and
   standing locomotion profiles (ADR-0006), confidence gating on grasp, and
   the spring-damper grasp constraint. Keyboard and mouse provide every
   function (FR-08, ACC-03).
4. Implement the camera provider only together with: pinned WASM/model files,
   a network-block test that shows zero external requests, a single-camera
   calibration flow, and benchmark results on the reference machine.

## Consequences

- No camera is opened; no privacy risk in this build; PRIV-01..03 hold trivially.
- FR-10, FR-12..FR-17 are implemented at interface/controller level only and are
  **not** functional end-to-end. They must not be reported as working features.
- `docs/testing/test-report.md` and the README list this explicitly.
- Locomotion via the keyboard uses Space as a full-value stand-in trigger; the
  seated/standing difference is observable (seated latches direction, standing
  follows the heading).
