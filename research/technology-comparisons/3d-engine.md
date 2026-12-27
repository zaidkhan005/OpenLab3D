# Technology Comparison: 3D Engine and Interaction Physics

Research date: 2026-12-23. Desk research only; no local measurements.

## Requirements

- Runs inside a WebView (WebGL2 baseline, WebGPU optional) on the target machines.
- Full first-person camera control, PBR materials, glTF/GLB loading, picking and
  highlight, GUI overlays.
- Deterministic-capable rigid-body physics for contacts and grasp constraints,
  decoupled from the scientific simulation clock.
- TypeScript support and maintainable licensing.

## Engines

| Engine | Licence (verified) | Version seen | Web rendering | Strengths for this project | Weaknesses |
| --- | --- | --- | --- | --- | --- |
| **Babylon.js** (proposed) | Apache-2.0 | 9.40.0 | WebGL2 and WebGPU, automatic WebGL fallback | Higher-level toolkit: PBR, glTF loader, GUI, built-in physics V2 (Havok), TypeScript-first, tree-shakable ES modules | Larger API surface; some subsystems are opinionated |
| **Three.js** | MIT | r186 | WebGLRenderer (WebGL2); WebGPURenderer is documented as experimental, with WebGL2 fallback | Very widely used, lower level, flexible | Must assemble interaction, GUI, physics plumbing yourself; WebGPU path not production-stable per docs |
| **Godot 4 (web export)** | MIT | 4.x stable | Web exports: WebGL2 Compatibility renderer only; no WebGPU on web; threaded builds need COOP/COEP for SharedArrayBuffer | Editor, scene system, GDScript | Embedded WASM runtime in a webview; different architecture; engine-in-engine; web export size and performance not measured here |
| PlayCanvas | MIT | current | WebGL2/WebGPU | Web-first, TypeScript defs | Smaller ecosystem for this use |
| Bevy | MIT / Apache-2.0 | current | WebGPU/WebGL examples | Rust-native | Different stack; Rust + webview integration heavier |

**Decision (proposed):** Babylon.js. The deciding factors are the integrated
physics plugin path, the glTF loader, GUI support, and TypeScript-first design.
Three.js stays a credible alternative if Babylon's bundle size or API friction
proves costly in M1-01. The M1 graphics probe compares a reference scene in the
chosen engine on all targets.

## Webview rendering findings

- Babylon.js supports a WebGPU engine with WebGL fallback; WebGL2 is the required
  baseline because WebGPU is unverified in WKWebView (see desktop-stack.md).
- WKWebView memory limits are not fixed or published; plan for measurement and
  graceful quality reduction.

## Interaction physics engines

| Engine | Licence (verified) | Delivery | Determinism evidence | Notes |
| --- | --- | --- | --- | --- |
| **Havok** (Babylon Physics V2) | MIT per Babylon docs | WASM; requires WebAssembly SIMD | No determinism guarantee found in Babylon docs | Integrated plugin, character controller, joints. Legacy V1 (Ammo, Cannon) is not the current path |
| **Rapier** | Apache-2.0 | WASM npm packages (JS) | Documents cross-platform determinism for JS/WASM under same initial conditions and steps; default step 1/60 s | Not a built-in Babylon V2 plugin; needs an external integration layer |
| Jolt | MIT | C++ core; browser WASM distribution not verified | Repo says simulation is deterministic; browser build not verified | Integration work required |
| Ammo.js | zlib | prebuilt JS/WASM (Bullet port) | No cross-platform determinism guarantee found | Legacy Babylon V1 |
| cannon-es | MIT | Pure JS | `fixedStep()` default 1/60 s; no cross-platform determinism evidence | Simple, but weak for complex constraints |

**Proposed:** evaluate Havok (integrated) and Rapier (determinism, Apache-2.0) in
prototype M1-05 against: fixed-step reproducibility across machines, grasp
constraint stability, joint constraints (stopcock, hinge, slider), CPU cost on the
M2, and WASM bundle size. Note: Rapier's determinism is a property of the JS/WASM
build on the same version; cross-platform reproducibility across Windows and macOS
is an example of what must be tested, not assumed.

**Important boundary:** the physics engine is for object interaction only. It is
not a scientific solver (FR-41). A pendulum's period, a titration curve, or a lens
image is computed by a validated domain model, not by the game physics engine.

## Sources

- Babylon licence: https://github.com/BabylonJS/Babylon.js/blob/master/license.md
- Babylon releases: https://github.com/BabylonJS/Babylon.js/releases
- Babylon WebGPU: https://doc.babylonjs.com/setup/support/webGPU ; WebGL2: https://doc.babylonjs.com/setup/support/webGL2
- Babylon physics V2 / Havok: https://doc.babylonjs.com/features/featuresDeepDive/physics/havokPlugin
- Babylon glTF loader: https://doc.babylonjs.com/features/featuresDeepDive/importers/glTF
- Three.js licence: https://github.com/mrdoob/three.js/blob/master/LICENSE ; WebGPURenderer manual: https://threejs.org/manual/pages/webgpurenderer
- Three.js physics overview: https://threejs.org/manual/pages/physics.html
- Godot web export: https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html
- Rapier determinism: https://rapier.rs/docs/user_guides/javascript/determinism ; integration parameters: https://rapier.rs/docs/user_guides/javascript/integration_parameters
- Jolt: https://github.com/jrouwe/JoltPhysics ; Ammo.js: https://github.com/kripken/ammo.js ; cannon-es: https://github.com/pmndrs/cannon-es
- PlayCanvas: https://github.com/playcanvas/engine ; Bevy: https://github.com/bevyengine/bevy
