# Risk Register

Score: likelihood (L) and impact (I) are High/Medium/Low engineering judgements,
not measured values. "Trigger" is the observable event that turns the risk into a
problem. Review at every milestone.

| ID | Risk | L | I | Trigger / early sign | Mitigation | Owner area | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | WebGL2/WebGPU behaviour or performance in WKWebView/WebView2 differs from browsers; macOS Intel weak GPU | M | H | Probe M1-01 shows low fps, context loss, or no WebGPU | WebGL2 baseline; probe all targets in M1; fallback to Electron or native renderer if blocking | Rendering | Open |
| R-02 | Tracking (face + hands + pose) exceeds CPU/GPU/memory budget on 8 GB M2 | H | H | Combined tracking + 60 fps render drops frames or swaps | Coordinated scheduling (low pose rate, hand on demand); webview WASM vs native sidecar comparison; unload models when unused; benchmark first | Interaction | Open |
| R-03 | Grasp unstable: jitter, slip, object passes through fingers, sudden jumps | H | H | Prototype shows visible slip at normal speed | Confidence-gated grasp constraint; impulse/contact handling in physics; release hysteresis; usability tests | Interaction | Open |
| R-04 | Finger-trigger locomotion unreliable (occlusion, edge-on finger, accidental activation, fatigue) | M | H | Missed activations or drift in prototype | Use curl ratio over multiple joints, smoothing, hysteresis, dead zone; alternative hands; keyboard/gamepad fallback; usability study | Interaction | Open |
| R-05 | Third-party tracking telemetry conflicts with offline/privacy requirements | H (observed) | M | Network capture shows requests to Google | Block host via CSP/network layer; prefer version without telemetry or build from source; verify by capture in CI | Privacy | Open |
| R-06 | Scientific model or asset is not accurate enough; validation fails | M | H | Validation case exceeds tolerance | Explicit validation cases per experiment; independent reference values; limit claims; document limitations | Science | Open |
| R-07 | Measurement and uncertainty model too simplistic to teach correct practice | M | M | Educators reject model | Separate calibration, resolution, noise, bias; uncertainty budget in every record; validation against worked examples | Science | Open |
| R-08 | Seated users cannot reach some interactions or feel uncomfortable | M | H | Usability test failure | Seated profile first-class; head-direction stability; alternatives for every function; user-configurable sensitivity | UX | Open |
| R-09 | Asset creation effort under-estimated (many apparatus need CAD + validation) | H | M | Assets block experiment milestones | Reusable parametric library; start with low-asset pilot; asset manifests and templates | Assets | Open |
| R-10 | Licence conflict when distributing (GPL/LGPL solvers, model weights, data licences) | M | H | Audit finds incompatible bundled file | Licence policy (docs/licensing/); sidecars only; registry status gate; notice/source offer; file-level audit before release | Legal | Open |
| R-11 | Windows 10 support: WebView2 / framework lifecycle ends before project does | M | M | Toolchain drops Windows 10 (e.g., Qt 6.12 is last for Win10) | Tauri uses OS WebView2 (still on Win10); pin toolchains; avoid framework that drops Win10 early | Platform | Open |
| R-12 | Python sidecar footprint and startup too large on 8 GB / installer | M | M | Spike M1-07 shows large size/startup | Pinned minimal environment; lazy start; only loaded when a solver needs it; core models in TS/Rust for common experiments | Solvers | Open |
| R-13 | Determinism broken by frame-rate-dependent physics | M | H | Same run gives different results | Fixed-step accumulator; physics decoupled from render; regression tests at different frame rates | Architecture | Open |
| R-14 | Scope creep: too many disciplines before one experiment is complete | H | H | More demos than validated experiments | "Complete before broad" rule; M4 pilot first; roadmap gates | Project | Open |
| R-15 | Package supply-chain attack or corrupt download | L | H | Hash mismatch / unsigned package | SHA-256 integrity, optional Ed25519 signatures, HTTPS, verify before install, no auto-execute | Security | Open |
| R-16 | Sidecar solver crash or hang freezes experiment | M | M | Timeouts in test | Supervisor with timeouts, cancellation, explicit error state, no fake results | Orchestration | Open |
| R-17 | Model bundle licences/provenance not documented per artifact (MediaPipe issue #6306 shows evidence gaps) | M | M | Audit cannot trace a model hash to licence/notice | Pin artifacts by hash; record licence and source; retain notices; per-artifact review before release | Legal | Open |
| R-18 | Hardware variance: different webcams, lighting, camera height, laptops | H | M | Users report failures not seen in dev | Calibration wizard, recentre, sensitivity, confidence feedback; documented camera placement guidance; benchmark matrix | Interaction | Open |
| R-19 | Thermal throttling on fanless M2 during long sessions | M | M | Frame drops after minutes | Thermal test in benchmark; power settings; adaptive update rates | Performance | Open |
| R-20 | GPL sidecar interpretation dispute (MPL-2.0 app distributing GPL executables) | L | M | Legal uncertainty raised | Keep separate processes, no linking; ship source/offers for distributed GPL binaries; avoid GPL where a permissive alternative exists | Legal | Open |
| R-21 | v0.1.0 is a web build, not a packaged desktop app; no installer, no signed app, no Tauri core | H (present) | H | User expects a desktop app; distribution requires a browser or dev server | ADR-0011; backlog B-01 (needs Rust toolchain and target machines); web build has relative paths ready for a WebView | Distribution | Open |
| R-22 | The app was exercised only in headless Chromium with software WebGL2 on Linux; frame rate, memory and WebView behaviour on M2 8 GB and Windows are unknown | H | H | Users report slow start, low frame rate or WebGL context loss on real hardware | Keep systems lightweight; run M1-01/M2 probes on target machines before any compatibility claim | Performance | Open |
| R-23 | Numerical reference cases are mistaken for scientific validation of the experiments | M | H | A report or page states or implies "validated" | ADR-0016; status shown in UI, report and validation records as `experimental`; criteria listed | Science | Open |
| R-24 | Simplified procedural apparatus is mistaken for physical fidelity (visual motion looks like simulated mechanics) | M | M | A user expects pouring, collisions or real instrument dynamics | Declared visual-only in ADR-0012 and UI note; replace with validated GLB assets (B-07) and physics (B-06) | Assets | Open |
| R-25 | Data loss in the web build: IndexedDB can be cleared by the user or evicted; settings live in `localStorage` | M | M | User loses saved runs or imported packages after clearing site data or changing port/origin | Imported packages now persist (ADR-0017); export run JSON, `.olpkg` and report; move to SQLite in the desktop shell (B-05) | Data | Open |
| R-27 | Unsigned `.olpkg` files: integrity is checked against an in-archive manifest, so a crafted package passes; users may assume "verified" means trusted | M | M | Malicious package installed from an untrusted source | UI states "not signed"; add Ed25519 signing with bundled public keys before a library exists (B-21) | Security | Open |
| R-26 | Validation records become stale when a solver or instrument model changes | M | M | Solver version changes without re-running validation | Solver version recorded in packages and records; re-run `tests/validation.test.ts` on any change (validation-status.md §2) | Science | Open |

## Risk review points

- M0 review: confirm scope and ownership. Done via owner handover 2026-12-23.
- M1: close or re-score R-01..R-05, R-12, R-19 with probe results.
- M3: re-score R-03, R-04, R-08, R-18 with usability tests.
- M6: confirm R-10, R-11, R-15, R-17, R-20 before release.
- 2026-12-23 implementation review: added R-21..R-26; R-02, R-04, R-18, R-19
  remain open and are joined by R-22 as the main evidence gaps (no target
  hardware, no webcam, no users). Tracked in `docs/development-plan.md` §5.
