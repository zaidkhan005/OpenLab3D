# Interaction and Tracking Architecture

Status: proposed. Decisions: ADR-0004, ADR-0005, ADR-0006. Research:
[webcam-tracking.md](../../research/technology-comparisons/webcam-tracking.md),
[tracking benchmark plan](../../research/benchmark-methodology/tracking-benchmark-plan.md).

## 1. Goals

- First-person view and natural hands with an ordinary webcam.
- Looking never activates anything.
- Grabbing is stable; objects do not jitter or slip through fingers.
- Continuous finger flexion controls walking speed.
- Standing and seated profiles are equal and complete.
- Every function is also available by keyboard, mouse, and gamepad.
- Tracking runs locally, with visible status and a camera off switch.

## 2. Layered design

```
CameraCapture --> TrackingRuntime(s) --> Controllers --> Interaction Events
                                                           |
                            +------------------------------+-----------------+
                            v                              v                 v
                   ViewController               InteractionStateMachine  LocomotionController
                   (head -> camera rig)         (look/select/grab/...)   (trigger + profile -> intent)
                                                           |
                                                           v
                                            Physics constraints + Scene feedback
```

All layers communicate with typed events and state snapshots. The application
never reads raw landmarks.

## 3. Tracking runtime abstraction

```ts
interface TrackingRuntime {
  start(config: TrackingConfig): Promise<void>;
  stop(): void;
  readonly status: TrackingStatus; // off | starting | active | degraded | error
  onResult(cb: (frame: TrackingFrame) => void): void;
}
```

`TrackingConfig` selects controllers, rates, delegate (CPU/GPU), and model paths
(local). Candidate implementations:

| Implementation | Description | State |
| --- | --- | --- |
| A: WebView WASM | MediaPipe Tasks Vision loaded from bundled WASM/models in Web Workers; WebGL GPU delegate or CPU | Leading candidate |
| B: Native sidecar | Local process runs tracking and streams landmarks/poses over IPC | Alternative if A is too slow or telemetry cannot be removed cleanly |
| C: Other library | MoveNet/RTMPose via ONNX Runtime Web or equivalent behind the same interface | Fallback for body pose |

Recording fixtures (offline webcam clips or landmark streams) is a test-only
mechanism used to replay tracking inputs in automated tests. Fixtures are made
from consenting team members, stored only in the test folder, and never uploaded.

## 4. Coordinated scheduling (default: hybrid)

One camera stream gives frames to all controllers. Each controller has its own
rate and lifecycle.

| Controller | Default rate | Lifecycle |
| --- | --- | --- |
| Head (Face Landmarker) | 20–30 Hz, configurable | On while tracking is enabled |
| Hands (Hand Landmarker) | 15 Hz idle; up to 30 Hz while a hand is grabbed or trigger active | On while hands interaction enabled |
| Body (Pose Landmarker, lite) | 5–10 Hz | Only in standing profile when trigger or body steering needs it; off in seated profile by default |
| Model unload | — | Models released when a controller is disabled |

Rationale: head view needs low latency; grasp stability comes from a constraint
with filtering, not the raw frame rate; torso orientation changes slowly. The
rates are **assumptions** to be tuned in benchmark M1-02.

## 5. Per-controller processing

### 5.1 Head controller

Input: Face Landmarker facial transformation matrix (or landmarks + solvePnP).

Pipeline: raw pose -> calibration offset (centre pose) -> dead zone -> sensitivity
scale -> one-euro or exponential smoothing -> motion limits (max yaw/pitch/roll
per second) -> camera rig target.

- Recentre action and hotkey.
- Configurable sensitivity, dead zone, smoothing, and limits.
- Roll can be enabled or disabled per user.
- Position estimate is optional and only used if the benchmark shows it is
  stable; the UI describes it as approximate.
- Tracked head orientation controls the **view**. It never controls movement
  directly (see §8).

### 5.2 Hand controller

Input: 0–2 hands, 21 landmarks each, handedness, confidence.

Pipeline: landmark filter (per-landmark smoothing with velocity-aware rejection)
-> hand frame construction (palm centre, palm normal, palm width as scale) ->
derived features: pinch distance, index curl, grasp aperture -> events.

Occlusion and confidence:

- Each hand has a confidence value derived from detector/landmarker scores.
- Missing hand: decay to "lost" after a short timeout (configurable), not an
  instant disappearance.
- When left/right handedness flips between frames without crossing motion, keep
  identity stable by proximity.
- Hands crossing: identity by nearest-neighbour motion prediction.

### 5.3 Index-finger flexion (trigger value)

- Compute curl from joint angles: MCP, PIP, DIP angles of the index finger from
  bone vectors (landmarks 5–6–7–8), plus tip-to-palm-centre distance normalised
  by palm size.
- Combine into a value 0..1 between calibrated "open" and "closed" positions.
- Apply dead zone, gain curve, and hysteresis; small values = 0 (no movement).
- If the index finger is not visible or confidence is low, hold the last value
  for a short grace period, then ramp to 0 (safe stop).
- The value is a control signal only. It is not a force measurement.
- Disabled while that hand is holding an object (FR-15).

### 5.4 Grasp detection and grasp constraint

Grasp begins when: fingertips enclose an object grasp region (thumb and two or
more fingers around it), aperture is within the object's graspable size, object is
in reach, and confidence exceeds a threshold for a short dwell time.

Grasp constraint (not glue):

- At grasp start, record the object's pose relative to the hand frame
  (`T_hand_object`).
- Each physics step, the object is pulled toward `T_hand_object` by a spring-damper
  (or a six-DoF constraint with finite strength) with a maximum force/torque.
- The hand target pose is filtered (prediction + smoothing) so the object does not
  copy landmark noise.
- Object mass and inertia come from the physics body; heavy objects lag naturally.
- Contact with other bodies (table, bench) is handled by physics; the object is
  not teleported.
- Release: aperture opens, hand lost beyond timeout, or explicit release input;
  constraint removed; object keeps its momentum.

Acceptance evidence (M1 prototype): visible slip/jitter below a declared threshold
in recorded trials; object never passes through the bench or through the hand.

### 5.5 Body controller (standing profile)

Input: Pose Landmarker shoulder landmarks plus hips (lite model).

Output: torso yaw (shoulder line projected on horizontal plane) with confidence;
optional walking-in-place signal (step cadence) only if M1-04 shows it is reliable.

## 6. Interaction state machine

States per object (or interaction target):

```
idle --look(hover)--> focused --select--> selected --grab--> grabbed --release--> idle
                          \--deselect--> idle
grabbed --operate(knob/stopcock/etc.)--> grabbed (with part active)
```

| Event | Source | Effect |
| --- | --- | --- |
| `lookChanged(ray, hit)` | Head controller | Highlight only, after dwell; never selects |
| `select` | Pinch/click/Enter/button while focused | Selects object; shows action UI |
| `grabStart` | Grasp detector or held button | Creates grasp constraint |
| `grabEnd` | Release detector or button | Removes constraint |
| `operateStart/Move/End` | Hand on a control part (stopcock, knob, switch, focus wheel) | Drives the part's physical/control parameter |
| `use` | Trigger press gesture or button | Context action (press, pour, toggle) |

- Selection requires an explicit action; dwell alone changes highlight only.
- Only one object is grabbed per hand; each hand has its own state.
- The locomotion hand can be configured (left/right); the other hand interacts.
- If the configured locomotion hand holds an object, trigger value is forced to 0.

## 7. Locomotion controller

Common inputs: trigger value `t` in [0,1] from the locomotion hand (or a key
analogue, gamepad trigger), direction vector, profile.

Common output: `LocomotionIntent { speed: fraction, direction: yaw, active }`.
Speed = `maxSpeed * curve(t)`; on release, decelerate with a configured time
constant to zero. Never instant stop unless configured.

### 7.1 Standing profile

- Trigger engaged -> move in direction of **body (torso) yaw**, not head yaw.
- Head view is independent at all times.
- Optional walking-in-place: if enabled and reliable, cadence can modulate speed
  or start movement; never required.
- No exaggerated leaning required; torso yaw is measured while standing normally.

### 7.2 Seated profile

- Trigger engaged -> capture head yaw at that moment as travel heading.
- Heading stays fixed while the trigger is held, even if the user looks around.
- Release -> decelerate to stop.
- Next trigger press captures a new heading from the current head yaw.
- No torso lean or body rotation is required.
- Optional continuous head steering is an alternative mode (configurable), off by
  default to avoid accidental turning while inspecting objects.

### 7.3 Navigation comfort and safety

- Configurable max speed, acceleration, deceleration, smoothing.
- Collision with benches/walls prevents walking through geometry.
- Optional comfort options: slight vignette during motion, snap turn alternatives,
  reduced-motion mode (no head bobbing).
- Teleport (gaze or hand-based) is an optional alternate method, not the primary.

## 8. Privacy controls

| Control | Behaviour |
| --- | --- |
| Camera switch | Hard stop of capture; models optionally unloaded |
| Status indicator | Always visible when tracking is active (view, hand, body states) |
| Permission explanation | Shown before first camera request |
| Network policy | WebView CSP `connect-src 'self'`; no remote inference; outgoing requests blocked and tested |
| Storage | No frames written to disk; test fixtures only in test folder |
| Fallback | Keyboard/mouse/gamepad work with camera off |

## 9. Accessibility and alternatives

- Every event in §6 and §7 has a keyboard, mouse, and gamepad binding.
- Handedness selection for both interaction and locomotion.
- Sensitivity, dead zone, smoothing, limits, and rates are user settings.
- The seated profile does not require standing, leaning, or torso movement.
