# Benchmark Methodology: Single-Webcam Tracking

Status: **plan only. Not executed. No results exist.**
Related: REQUIREMENTS PERF-01..PERF-08, RISK R-02/R-04/R-18/R-19, ADR-0004.

## 1. Questions to answer

1. Strategy A (all models concurrent) vs B (coordinated rates) vs **hybrid**:
   which keeps responsive interaction inside the budget of the reference machine
   (MacBook Air M2, 8 GB) with the 3D scene running?
2. WebView WASM (`@mediapipe/tasks-vision`) vs a native tracking sidecar: which
   gives lower latency and memory on each target?
3. Is the index-finger curl signal reliable enough for continuous speed control?
4. Is seated-direction stability and standing torso-yaw estimation usable?
5. Does blocking telemetry succeed with zero external requests?

## 2. Test matrix

### Machines

| ID | Machine | Notes |
| --- | --- | --- |
| M-REF | MacBook Air M2, 8 GB RAM, built-in webcam | Reference |
| M-WIN | Representative Windows 10 or 11 laptop | Specify CPU/RAM/GPU/webcam before running |
| M-LOW | Lower-end supported machine | e.g. older Intel Mac (also answers macOS x64 question) or low-power Windows laptop |

### Conditions

| Dimension | Variants |
| --- | --- |
| Strategy | A: all at 30 Hz; B: face 30 / hands 15 / pose 5; hybrid: face 30 / hands 15→30 during grab/trigger / pose 10 |
| Runtime path | WebView WASM (GPU delegate), WebView WASM (CPU), native sidecar (if built) |
| Render load | idle scene; reference lab scene (target triangle count set after M1-01) |
| Profile | standing; seated |
| Lighting | normal room; dim; strong side light/backlight |
| Camera position | laptop lid webcam; external webcam at eye level (if available) |
| Tasks | empty hands; holding a beaker; hands crossing; looking down at bench; one hand holding while other triggers; partial occlusion (hand behind flask); two-hand interaction |
| Duration | 10 min sustained run for thermal/frame-drop test; 90 s minimum for network-capture test |

Repeat each measurement at least 3 times; report median and range; record raw
files.

## 3. Metrics and how to measure

| Metric | Method | Notes |
| --- | --- | --- |
| Render frame rate | In-app frame timer; record every frame; report median, 1st percentile, % frames < 30 fps | With tracking off and on |
| Tracking update rate per controller | Timestamps in controller | Actual vs configured |
| End-to-end latency | Record (a) camera capture timestamp, (b) inference start/end, (c) interaction state update; use a hardware timestamp source (e.g. LED/stopwatch on screen captured by the webcam) for camera→state latency | Low-speed capture or external 120/240 fps phone video for ground truth |
| CPU usage | OS tooling (Activity Monitor / Task Manager, `top`/`ps` sampling); per process (WebView, core, sidecar) | Report average and peak |
| GPU usage | macOS: `powermetrics`/Activity Monitor GPU history; Windows: Task Manager GPU | Note limitations of timers |
| Memory | RSS per process; WebView process tree total; peak over run | Watch swap/memory pressure on 8 GB |
| Dropped frames | App counter and WebView timestamps | |
| Thermal | `powermetrics` thermal pressure / frequency on macOS; temperature tools on Windows; frame rate over 10 min | Fanless M2 throttling check |
| Accuracy – head | Compare reported yaw/pitch against known angles from a protractor rig or fiducial markers in fixed test poses | Report error (degrees RMS) per angle range |
| Accuracy – hands | Distance error of key landmarks vs measured positions in a calibrated test rig (or repeatability as proxy) | State the ground-truth method honestly |
| Stability – grasp | Recorded trials: object position jitter (mm standard deviation) while held; slip events; pass-through count | Use recorded replay fixtures for repeatability |
| Stability – head | High-frequency jitter (degrees RMS) at rest | After smoothing |
| Trigger reliability | Trials: open → slow → fast → release; false activations during grabs; missed releases; time to stop | Across lighting, hand orientation, seated/standing |
| Network | Proxy or OS network monitor + browser capture; count requests to non-local hosts over ≥ 90 s and close | Pass = 0 |

## 4. Ground truth and fixtures

- Record webcam clips (consenting team members only; stored in `tests/fixtures/`,
  never uploaded) for deterministic replay with landmark streams so scoring and
  algorithm changes can be compared on identical inputs.
- For latency, use a visual event (screen flash or LED) captured by the camera and
  detected in the recorded frames; compute time to interaction state.
- Accuracy of head angles: fixed physical stops at known angles, or a printed
  protractor backdrop; report method with the results.

## 5. Procedure (per run)

1. Record machine, OS, GPU, webcam ID, app version/commit, build profile, power
   setting (battery/plugged), room lighting.
2. Disable unrelated apps; log baseline CPU/memory/frame rate for 60 s.
3. Start the run condition; record metrics with timestamps.
4. For accuracy/stability: perform the scripted pose sequence; keep the video.
5. Stop; export raw metrics (CSV/JSON) and notes.
6. Repeat 3 times.

## 6. Acceptance targets (proposed; revise after first results)

- Tracking on decreases median render fps by no more than 10% from tracking off
  (and stays ≥ 30 fps) on M-REF.
- End-to-end hand-to-grasp latency ≤ 80 ms at default rates; view latency ≤ 50 ms.
- Peak total memory ≤ 2 GB on M-REF with one experiment active.
- Trigger: false activations during grabs = 0; missed releases below an agreed
  threshold (define after first results).
- Head jitter at rest below a threshold agreed after first measurement.
- Network: 0 external requests.

## 7. Reporting rules

- Report every number with machine, condition, app commit, and date.
- Targets are never written as results.
- Failures and uncomfortable settings are reported, not hidden.
- Store raw data files in the repo (or link from the report).

## 8. Status

Not started. Planned as M1-02. No results are available.
