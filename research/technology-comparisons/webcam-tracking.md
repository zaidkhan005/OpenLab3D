# Technology Comparison: Webcam Tracking

Research date: 2026-12-23. Desk research only. **No measurements were made on any
target machine.** All performance figures below are from cited sources, mostly on
mobile hardware, and do not predict M2/Windows behaviour.

## 1. Problem statement

One ordinary webcam must support, locally and offline:

- Head orientation tracking for first-person view (yaw, pitch, roll).
- Hand landmark tracking for reach, point, grab, hold, rotate, operate, release.
- Continuous index-finger flexion as an analogue locomotion trigger.
- Body orientation estimation for the standing locomotion profile (and optional
  walking-in-place).
- Two hands simultaneously when needed; one hand holding an object while the other
  controls movement.

Reference machine: MacBook Air M2, 8 GB RAM. Targets: Windows 10/11, macOS arm64,
macOS Intel if practical.

## 2. Candidate frameworks

| Candidate | Code licence (verified) | Model licence | Runtime / offline | Evidence of fitness | Decision |
| --- | --- | --- | --- | --- | --- |
| **MediaPipe Tasks Vision** (`@mediapipe/tasks-vision`, Python, C++) | Apache-2.0 | Maintainer statement (issue #6306): model `.task` bundles and Web SDK Apache-2.0; per-artifact model cards must still be checked | JS/WASM in webview, GPU delegate via WebGL, CPU fallback; Python and C++ APIs; self-host WASM + models for offline | Face (478 landmarks, facial transformation matrix), Hand (21 landmarks, handedness), Pose (33 landmarks, lite/full/heavy) | **Leading candidate. Final stack under investigation (ADR-0004)** |
| **OpenPose** | Non-commercial research licence (commercial use requires separate licence); applies to pretrained models | same | C++/Python | Mature | **Rejected** – licence |
| **MMPose / RTMPose** | Apache-2.0 code; per-algorithm licence table in repo | Per-algorithm; checkpoints must be checked | Python; ONNX Runtime export documented | Strong 2D/keypoint accuracy work | Keep as alternative for pose/body if needed; heavier runtime |
| **TensorFlow.js MoveNet** | Apache-2.0 | Model card: Apache-2.0 | Browser (TF.js, WebGL) | Single/multi-pose 2D keypoints | Alternative for body pose; not needed for hands/face |
| **Ultralytics YOLO-Pose** | AGPL-3.0 or paid Enterprise | same | Browser/ONNX | Fast | **Rejected** – licence |
| **ONNX Runtime Web** | MIT | n/a (runtime) | WASM, WebGL, WebGPU backends | Runtime only | Option for exporting RTMPose/MoveNet; backend coverage differs |
| OpenCV (solvePnP, etc.) | Apache-2.0 (4.x) | n/a | Native | Head pose from 2D–3D correspondences; needs calibration | Helper, not a tracker; possible for head pose as alternative |

## 3. MediaPipe findings

### 3.1 Tasks to use

- **Face Landmarker**: 3D face landmarks, optional blendshapes and an optional 4×4
  facial transformation matrix (head pose). The legacy Solutions API is replaced
  by Tasks (legacy support ended per Google docs).
- **Hand Landmarker**: 21 landmarks per hand, handedness, two-hand support; bundle
  contains palm detector + landmark model.
- **Pose Landmarker**: 33 body landmarks (lite/full/heavy); used for shoulder line
  / torso orientation for standing profile; optional walking-in-place.

### 3.2 Model bundle sizes (third-party measurement, NOT official)

Sizes checked on 2026-11-15 by a third-party page (not an official Google page):
face_landmarker.task ≈ 3.6 MB; hand_landmarker.task ≈ 7.5 MB;
pose_landmarker_lite.task ≈ 5.5 MB; pose_landmarker_full.task ≈ 9.0 MB. Treat as
estimates; measure the exact pinned files in M1.

### 3.3 Runtime constraints

- Web runtime: WASM CPU or WebGL GPU delegate. GPU delegate in the packaged
  WKWebView/WebView2 app must be tested; keep a CPU fallback.
- Self-hosting: the JS package resolves model/WASM from Google CDN by default.
  Bundle version-matched WASM and model files locally (OFF-02).
- Published official latency numbers are for mobile devices only (Hand Landmarker
  full: 17.12 ms CPU / 12.27 ms GPU on Pixel 6). They do not transfer to M2.
- No official memory figures for combined pipelines.

### 3.4 Telemetry: critical privacy finding (verified)

- `@mediapipe/tasks-vision` 1.x (usage logger reported from 1.0.0-rc 2026-07-16
  onward; issue #6407) posts aggregated usage statistics to
  `https://odml.pa.googleapis.com/v1/log` every 60 s and on `close()`.
- No official opt-out (issues #6291, #6306, #6407). Maintainer says building from
  source excludes telemetry, or block the host.
- Privacy notice: input data (images, video) stays on device; performance and
  usage metrics are sent to Google; app developers are responsible for consent
  where law requires.
- Independent network captures found no image, landmark, or other input data in
  the payload (task type, run mode, OS class, version, frame counts, timing).
- Versions 0.10.32–0.10.35 are reported (issue #6407 comment) to have no usage
  logger. That is a third-party claim to verify by network capture.

**Consequence for OpenLab:** telemetry conflicts with PRIV-04/OFF-06. Mitigation:
block all non-self network access from the WebView (CSP `connect-src 'self'` + OS
network policy), verify by capture in CI, prefer a pinned version verified clean,
or build the WASM from source. Any of these must be confirmed against the
applicable Google terms (not legal advice).

### 3.5 Model licence evidence gap

Issue #6306 shows repeated requests for LICENSE/NOTICE files inside the npm tarball
and per-artifact provenance (the 1.x tarballs declare Apache-2.0 but contain no
separate LICENSE/NOTICE file). Mitigation: pin artifacts by SHA-256, store the
licence statement and source, keep notices, and close R-17 before release.

## 4. Finger flexion as an analogue trigger

**Research findings:**

- Hand Landmarker gives 21 landmarks; finger curl can be computed from joint
  angles (for example, cosines between bone vectors, tip-to-wrist distance
  normalised by palm size). It is a **curl proxy**, not grip force.
- A monocular video study reported errors below 11° overall, with worse MCP
  flexion agreement (mean difference 6.82°) attributed to occlusion (PLOS ONE
  2022). A 2025 Sensors study reported 10.9° average RMSE for a MediaPipe setup
  and explicitly found errors with self-occlusion, including fingertips hidden
  under the palm.
- No evidence found that a single ordinary RGB webcam can measure continuous grip
  strength reliably.

**Engineering evaluation (assumption; to test in M1-03):**

| Aspect | Assessment |
| --- | --- |
| Detectability | Feasible as a continuous curl value in good view (palm toward camera, index finger extended/flexed in plane) |
| Main failure modes | Index finger edge-on to camera; index overlapping palm; hand low in frame (looking down); motion blur; lighting |
| Accidental activation | Real risk when grabbing objects; mitigate with locomotion-hand selection (FR-15), hysteresis, minimum activation hold, and disabling trigger while that hand holds an object |
| Fatigue | Holding flexion is tiring; mitigate with low activation threshold, configurable max speed, and keyboard/gamepad alternative |
| Calibration | Neutral open-hand curl value and full-flexion value per user; linear or shaped mapping; dead zone at the low end |
| Alternative gestures | Thumb-to-index pinch as binary "move", palm-height, wrist tilt; evaluate in prototype |

**Status: proposed and untested.** Acceptance requires M1-03 evidence.

## 5. Head pose: two methods

| Method | How | Strength | Limitation |
| --- | --- | --- | --- |
| Face Landmarker facial transformation matrix | 4×4 transform of canonical face model | Built-in, separates expression from pose | Not calibrated room position; yaw/pitch accuracy for large angles not benchmarked here |
| Landmarks + `solvePnP` with a face model | OpenCV PnP from 2D–3D correspondences | Explicit calibrated rotation/translation | Needs camera intrinsics of the real webcam; sensitive to landmark noise |

Both give **orientation**, and at best a rough position estimate. The project
presents this as orientation tracking, not 6-DoF room tracking (FR-10).

## 6. Body orientation and walking-in-place

- Standing profile travel direction can come from the shoulder line / torso yaw
  from Pose Landmarker, or from head yaw. Shoulder line is preferred because head
  view stays independent.
- Walking-in-place: a webcam-based prototype exists using MediaPipe Pose plus a
  learned classifier (AAU thesis 2023). WIP research often uses depth cameras.
  No verified accuracy for a laptop webcam was found.
- **Evaluation:** WIP is optional, low-confidence, and must never be required.
  Standing profile works with body orientation + finger trigger alone.

## 7. Execution strategies

**Strategy A – simultaneous.** Run Face, Hand, and Pose at the same rate on the
same frames. Simple; highest CPU/GPU/memory; risk of dropped frames on 8 GB.

**Strategy B – coordinated.** One camera capture; each model runs at its own rate
with shared scheduling:

| Controller | Proposed rate (to be tuned by benchmark) | Reason |
| --- | --- | --- |
| Face (view) | 30 Hz max (or display-friendly 20–30) | View direction must feel immediate |
| Hands (grab + trigger) | 15 Hz, adaptive up to 30 Hz when hands present | Grasp stability comes from constraints; raw rate can be lower |
| Pose (body orientation) | 5–10 Hz, standing profile only | Torso orientation changes slowly; disabled in seated profile by default |
| Model unload | When tracking is off, or a controller is disabled | Free memory |

**Hybrid (proposed):** coordinated scheduling by default, with on-demand rate
increase for hands when a grasp or trigger is active (latency matters), and
falling back to lower rates on slower machines. Whether webview WASM or a native
sidecar process is better for the M2 must be measured (M1-02).

**Architecture requirement:** all runtimes sit behind the same controller
interfaces (ADR-0004), so the stack can change without changing the interaction
layer.

## 8. Benchmark plan

See [research/benchmark-methodology/tracking-benchmark-plan.md](../benchmark-methodology/tracking-benchmark-plan.md).
No benchmark has been run. Do not cite any fps/latency/memory number for the M2
until it is measured and recorded there.

## Sources

- MediaPipe repo (Apache-2.0): https://github.com/google-ai-edge/mediapipe
- Web setup / self-hosting: https://developers.google.com/edge/mediapipe/solutions/setup_web
- Tasks overview / legacy status: https://developers.google.com/edge/mediapipe/solutions/guide
- Face Landmarker: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker
- Hand Landmarker: https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker
- Pose Landmarker: https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
- Tasks privacy notice: https://developers.google.com/edge/mediapipe/solutions/privacy
- Telemetry issues: https://github.com/google-ai-edge/mediapipe/issues/6291 , https://github.com/google-ai-edge/mediapipe/issues/6306 , https://github.com/google-ai-edge/mediapipe/issues/6407
- OpenPose licence: https://github.com/CMU-Perceptual-Computing-Lab/openpose/blob/master/LICENSE
- MMPose licence: https://github.com/open-mmlab/mmpose/blob/main/LICENSE ; https://github.com/open-mmlab/mmpose/blob/main/LICENSES.md
- MoveNet model card: https://storage.googleapis.com/movenet/MoveNet.SinglePose%20Model%20Card.pdf
- Ultralytics licensing: https://docs.ultralytics.com/tasks/pose
- ONNX Runtime Web: https://onnxruntime.ai/docs/get-started/with-javascript/web.html
- Finger kinematics study: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0276799
- MediaPipe hand RMSE study: https://www.mdpi.com/1424-8220/25/4/1079
- Webcam WIP thesis: https://projekter.aau.dk/projekter/files/535520411/WiP_VR_Locomotion_SanketKokane.pdf
- OpenCV solvePnP: https://docs.opencv.org/4.13.0/d5/d1f/calib3d_solvePnP.html
