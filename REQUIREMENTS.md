# Requirements Specification

Version 0.1 (foundation phase, 2026-12-23). Source: the initial master instruction
and the research in `research/`.

**Status labels**

- **Confirmed** – stated in the master instruction; this is a project requirement.
- **Proposed** – added or refined by the foundation team; needs review.
- **Under investigation** – real requirement, method or technology not settled.
- **Deferred** – accepted direction, not in the first release.

No "Proposed" requirement is a confirmed decision. No target below is a measured result.

---

## 1. Functional requirements

### 1.1 Application and 3D environment

| ID | Requirement | Status |
| --- | --- | --- |
| FR-01 | The desktop application provides an interface, 3D rendering, first-person navigation, and experiment execution. | Confirmed |
| FR-02 | The user can explore scientific environments from a first-person view and look around smoothly. | Confirmed |
| FR-03 | The user can select, grab, move, rotate, operate, and release apparatus and instruments. | Confirmed |
| FR-04 | The application supports standing and seated interaction profiles, both complete. | Confirmed |
| FR-05 | The application runs offline after installation; no mandatory account, paid API, or cloud service is used. | Confirmed |
| FR-06 | The application manages projects, experiments, observations, measurements, results, graphs, reports, imported data, settings, and content. | Confirmed |
| FR-07 | The application shows visible tracking status, camera on/off control, and clear camera permission information. | Confirmed |
| FR-08 | Keyboard and mouse controls provide every function available through tracking (alternative controls). Gamepad support is an additional proposed option. | Confirmed (keyboard/mouse); Proposed (gamepad) |
| FR-09 | The user can calibrate, recentre, enable/disable, and configure sensitivity and dead zones for each tracking controller. | Confirmed |

### 1.2 Interaction (head, hands, locomotion)

| ID | Requirement | Status |
| --- | --- | --- |
| FR-10 | Head tracking controls view direction (yaw, pitch, roll) and, only if reliable, approximate head position. It is described as orientation tracking, not true 6-DoF tracking. | Confirmed |
| FR-11 | Looking at an object never selects, grabs, or activates it by itself. Look, select, grab, manipulate, and release are separate states with explicit transitions. | Confirmed |
| FR-12 | Hand tracking detects hands, finger articulation, and grasp; a detected grasp creates a stable grasp constraint that attaches the object to the hand for move/rotate and releases it naturally. | Confirmed |
| FR-13 | Hand tracking handles occlusion, low confidence, hands crossing, and hands leaving the view without visible jitter, slip, or sudden object jumps. | Confirmed |
| FR-14 | Continuous index-finger flexion acts as an analogue locomotion trigger: release = no movement, slight flexion = slow, full flexion = maximum configured speed, release = smooth deceleration to stop. | Confirmed |
| FR-15 | The user configures which hand controls locomotion. A hand that holds an object must not trigger locomotion. | Confirmed |
| FR-16 | Standing profile: trigger controls speed, body orientation determines travel direction, head orientation independently controls view. Walking-in-place is an optional contributor. | Confirmed |
| FR-17 | Seated profile: trigger controls speed; head orientation at trigger onset sets the travel direction; the direction stays stable while the user looks around; release stops; a new activation sets a new direction. | Confirmed |
| FR-18 | Optional continuous head steering and other navigation alternatives are evaluated, not assumed. | Under investigation |
| FR-19 | Holding a container supports liquid movement, pouring between containers, and interaction with other containers (later milestone). | Confirmed (deferred detail) |
| FR-20 | Reaching, pointing, pressing, and turning (knobs, stopcocks, switches, focus wheels) are supported interactions. | Confirmed |
| FR-21 | All tracking runs locally. No webcam footage is transmitted; no video is stored by default. | Confirmed |

### 1.3 Instruments, measurements, analysis, reporting

| ID | Requirement | Status |
| --- | --- | --- |
| FR-22 | Instruments model a measurement process: calibration, resolution, precision, accuracy, uncertainty, sensor response, limits, and display behaviour. | Confirmed |
| FR-23 | A measurement is produced by a measurement model, not by arbitrary displayed values. | Confirmed |
| FR-24 | Raw observations are stored separately from processed data and are never overwritten by analysis. | Confirmed |
| FR-25 | Users can view tables, plot graphs, fit curves, do regression, statistics, error calculation, significant figures, and uncertainty propagation. | Confirmed |
| FR-26 | Users can export data and generate reports. Reports label measured, calculated, assumed, and simulated values separately. | Confirmed |
| FR-27 | The user can prepare for laboratory and viva examinations (theory, assessment material in experiments; guided questioning). Scope to be specified. | Confirmed (scope open) |
| FR-28 | Standard export formats are supported (at minimum CSV and JSON for data; PDF and/or HTML for reports; PNG/SVG for graphs). | Proposed |

### 1.4 Content, Library, and Workspace

| ID | Requirement | Status |
| --- | --- | --- |
| FR-29 | OpenLab Library distributes experiments, assets, apparatus, instruments, models, solvers/modules, datasets, theory, assessment, and templates as separately installable packages. | Confirmed |
| FR-30 | Users download only the content they need. | Confirmed |
| FR-31 | The library client supports versioning, dependency resolution, integrity verification, compatibility checks, install, removal, update, pause/resume, and offline installation. | Confirmed |
| FR-32 | Removing a package never deletes user experiment records; records stay readable with the package marked as missing. | Confirmed |
| FR-33 | Installed experiments keep working offline. The user's work stays local by default. | Confirmed |
| FR-34 | An experiment package declares its identifier, name, version, discipline, level, learning objectives, prerequisites, theory, apparatus, instruments, 3D assets, solver dependencies, governing equations, initial conditions, boundary conditions, procedure, measurement model, datasets, analysis methods, assessments, references, licence, compatibility, and validation information. | Confirmed |
| FR-35 | An experiment declares its dependencies; it does not rely silently on arbitrary application state. | Confirmed |
| FR-36 | Experiments are labelled prescribed, common, recommended, advanced, or research, and curriculum mapping is configurable per system or institution. | Confirmed |
| FR-37 | The architecture allows independent development and installation of new experiments without changing the application. | Confirmed |

### 1.5 Simulation and solvers

| ID | Requirement | Status |
| --- | --- | --- |
| FR-38 | A central orchestrator coordinates 3D environment, physical interaction, solvers, instruments, experiment state, measurements, observations, data, and user interaction. | Confirmed |
| FR-39 | The orchestrator supports start, pause, resume, reset, reproducible initial conditions, state inspection, time-step management, event handling, solver communication, cancellation, error handling, and results exchange. | Confirmed |
| FR-40 | Scientific simulation time is separate from the rendering frame rate; scientific results do not depend on the render frame rate. | Confirmed |
| FR-41 | Solvers are modular and domain-specific behind a common interface; a game physics engine is not used as a scientific solver. | Confirmed |
| FR-42 | A general rigid-body layer handles ordinary object interaction (contact, grasp constraints, joints). | Proposed |
| FR-43 | Repeated runs of the same experiment with the same initial conditions and seed give the same simulation results within the declared tolerance. | Proposed |

### 1.6 Authoring, extension, future scope

| ID | Requirement | Status |
| --- | --- | --- |
| FR-44 | The experiment format and extension boundaries are defined before any authoring UI is built. | Confirmed |
| FR-45 | The architecture supports future first-party and third-party instruments, solvers, and content types through versioned extension points. | Confirmed |
| FR-46 | A visual experiment editor, SDK, or configuration tool is chosen only after the format is stable. | Confirmed |
| FR-47 | User-created custom assets are a possible future feature. | Deferred |
| FR-48 | The architecture can host future disciplines (astronomy, geology, oceanography, neuroscience, medicine, etc.) without redesign. | Proposed |
| FR-49 | Platform targets beyond Windows and macOS are not supported in the first release and must not be excluded by design. | Confirmed |

---

## 2. Scientific requirements

| ID | Requirement | Status |
| --- | --- | --- |
| SR-01 | Every scientific object and experiment declares its required fidelity categories (F1 visual, F2 physical, F3 scientific). | Confirmed |
| SR-02 | Every experiment documents governing equations, assumptions, units, initial and boundary conditions, numerical methods, measurement models, calibration, uncertainty, reference values, validation cases, known limitations, and references. | Confirmed |
| SR-03 | Units are explicit, SI by default, and validated at the boundaries of every solver and measurement model. | Proposed |
| SR-04 | Measurement uncertainty is part of every measurement record and propagates through analysis. | Confirmed |
| SR-05 | Official assets are centrally generated, validated, and carry provenance, licence, and validation status. AI-generated geometry never becomes official without review and validation. | Confirmed |
| SR-06 | Scientific validation uses independent reference values (analytical solutions, reference data, or publications) with declared tolerances. | Confirmed |
| SR-07 | No scientific claim is made without a validation record. | Confirmed |
| SR-08 | Numerical results are reproducible: versions of solver, model, data, and seeds are recorded with each result. | Proposed |
| SR-09 | Visual and physical approximations (for example simplified liquid rendering) are declared and must not misrepresent measurements. | Proposed |

---

## 3. Performance requirements (targets, not measurements)

The reference machine is a MacBook Air M2 with 8 GB RAM (CON-01). A representative
Windows machine and a lower-end supported machine are also test targets. All figures
are **targets**. None has been measured. They will be revised after Milestone M1.

| ID | Target | Status |
| --- | --- | --- |
| PERF-01 | Interactive 3D scenes reach 60 fps at 1080p on the reference machine; minimum acceptable 30 fps. | Proposed |
| PERF-02 | Webcam tracking adds no frame rate below PERF-01 when active. | Proposed |
| PERF-03 | End-to-end tracking latency (camera frame to interaction state) is below 80 ms at the default update rates. | Proposed |
| PERF-04 | Peak total memory of the application with tracking and one experiment is below 2 GB on the reference machine. | Proposed |
| PERF-05 | Base installer without optional solvers is below 200 MB on each platform (excluding optional Python/solver packages). | Proposed |
| PERF-06 | Application start to interactive scene is below 5 s on the reference machine. | Proposed |
| PERF-07 | Simulation time-step accuracy is independent of render frame rate (tested). | Confirmed (as behaviour) |
| PERF-08 | Tracking strategies are compared by measurement: frame rate, latency, memory, CPU, GPU, dropped frames, thermal behaviour, accuracy, stability. | Confirmed |

---

## 4. Offline requirements

| ID | Requirement | Status |
| --- | --- | --- |
| OFF-01 | The installed application starts and works fully without internet. | Confirmed |
| OFF-02 | All runtime assets (models, WASM, fonts, libraries, documentation) are bundled locally; no CDN is required at runtime. | Confirmed |
| OFF-03 | Library packages can be downloaded, verified, and installed, and can also be installed from a local file (offline installation). | Confirmed |
| OFF-04 | Downloads support pause and resume; integrity is verified before installation. | Confirmed |
| OFF-05 | Updates are optional and never break installed experiments or delete user records. | Confirmed |
| OFF-06 | Any outgoing network request is explicit, user-visible, and disabled by default except user-initiated library operations and update checks. | Proposed |

---

## 5. Privacy requirements

| ID | Requirement | Status |
| --- | --- | --- |
| PRIV-01 | Webcam frames are processed only on the local device. No frames, images, landmarks, or derived tracking data are sent anywhere. | Confirmed |
| PRIV-02 | No webcam video is stored by default; any recording is an explicit, user-requested feature (not in first release). | Confirmed |
| PRIV-03 | The camera can be disabled at any time; tracking status is always visible. | Confirmed |
| PRIV-04 | Third-party tracking code must not send usage telemetry. Runtime network access from tracking components is blocked and verified by network capture. | Proposed |
| PRIV-05 | Camera permission is requested only when tracking is enabled, and is explained before the request. | Proposed |
| PRIV-06 | Experiment records and workspace data stay local; no account is needed. | Confirmed |

**Research fact (verified):** `@mediapipe/tasks-vision` 1.x sends aggregated usage
statistics to `https://odml.pa.googleapis.com/v1/log` every 60 s and on close, with
no official opt-out (issues #6407, #6291; privacy notice). No video or landmarks
were observed in the payload. This conflicts with PRIV-04/OFF-06 and is a risk
(see R-05) and a tracking-stack decision input.

---

## 6. Accessibility requirements

| ID | Requirement | Status |
| --- | --- | --- |
| ACC-01 | Standing and seated profiles provide access to every experiment, instrument, operation, analysis, and report function. | Confirmed |
| ACC-02 | No experiment requires standing, walking, leaning, or torso twist. | Confirmed |
| ACC-03 | Keyboard and mouse provide alternative controls for every function. Gamepad support is a proposed addition. | Confirmed (keyboard/mouse); Proposed (gamepad) |
| ACC-04 | Head-tracking parameters (sensitivity, dead zone, smoothing, limits) are configurable; a view that never causes motion-induced discomfort is possible. | Confirmed |
| ACC-05 | UI text size, contrast, and reduced-motion options are configurable. | Proposed |
| ACC-06 | A user who cannot use a camera can complete every task with alternative controls. | Confirmed |
| ACC-07 | No interaction requires sustained finger flexion for long periods without an alternative (fatigue). | Proposed |

---

## 7. Platform and distribution requirements

| ID | Requirement | Status |
| --- | --- | --- |
| PLAT-01 | Windows 10 and 11 (x64) are supported. | Confirmed |
| PLAT-02 | macOS Apple Silicon is supported. | Confirmed |
| PLAT-03 | macOS Intel is supported if technically practical. | Confirmed (with condition) |
| PLAT-04 | Linux, Android, iOS, tablets, and ChromeOS are not initial targets. | Confirmed |
| PLAT-05 | Builds are signed and notarized where platform rules require it for normal distribution. | Proposed |
| PLAT-06 | The app runs on an 8 GB M2 MacBook Air as the reference machine. | Confirmed |

---

## 8. Non-functional and architectural requirements

| ID | Requirement | Status |
| --- | --- | --- |
| NFR-01 | The architecture is modular: rendering, interaction, orchestration, solvers, instruments, storage, and library are separated by explicit interfaces. | Confirmed |
| NFR-02 | Solvers and heavy scientific runtimes may run as separate processes (sidecars) with a versioned protocol. | Proposed |
| NFR-03 | The local store is a file-based embedded database (SQLite proposed); large analytical datasets may use DuckDB later. | Under investigation |
| NFR-04 | Packages and assets are content-verified (hashes) and optionally signed. | Proposed |
| NFR-05 | The application starts without loading all optional modules; modules load on demand. | Proposed |
| NFR-06 | Errors are reported to the user in plain language and to the log; a solver failure never shows a fabricated result. | Confirmed |
| NFR-07 | Documentation and schemas are versioned with the code. | Proposed |

---

## 9. Constraints

| ID | Constraint |
| --- | --- |
| CON-01 | Reference machine: MacBook Air M2, 8 GB RAM. |
| CON-02 | macOS Intel support depends on the graphic/desktop stack chosen. |
| CON-03 | No mandatory cloud inference, paid API, or account. |
| CON-04 | The project is free and open source under MPL-2.0 (existing LICENSE). |
| CON-05 | Bundled third-party licences must be compatible with distribution (see docs/licensing/). |
| CON-06 | Foundation phase does not start application development before review. |

---

## 10. Open questions

| ID | Question | Where addressed |
| --- | --- | --- |
| OQ-01 | Content and asset licence (CC BY-SA 4.0 for experiments, CC BY 4.0 for assets?) | ADR-0001, docs/licensing/licence-policy.md |
| OQ-02 | Which tracking runtime path wins: webview WASM, native sidecar, or hybrid? | research/benchmark-methodology/tracking-benchmark-plan.md (M1) |
| OQ-03 | Is WebGPU available in WKWebView on supported macOS versions in practice? (Evidence is mixed; WebGL2 is the baseline.) | ADR-0003, M1 probe |
| OQ-04 | Havok or Rapier for interaction physics (determinism, joints, grasp constraints)? | M1 prototype |
| OQ-05 | Which solvers belong in the base tier vs optional sidecars? | ADR-0007, M1 |
| OQ-06 | Minimum supported macOS version (10.15+ per Tauri, but graphics/WebView behaviour needs testing). | M1 |
| OQ-07 | Exact finger-trigger mapping: which joint angles, thresholds, smoothing, hand selection UX. | M1 prototype |
| OQ-08 | Whether the markerless standing profile uses Pose Landmarker body orientation, walking-in-place, or both. | M1 prototype |
| OQ-09 | Assessment/viva scope (FR-27). | Requirement workshop |
| OQ-10 | Library hosting model (static index file vs server) for the first release. | M2 design |
| OQ-11 | NEURON licence terms for redistribution. | Integration Registry |
| OQ-12 | Legal treatment of GPL solver sidecars shipped inside an MPL-2.0 installer. | docs/licensing/licence-policy.md |
