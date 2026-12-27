# ADR-0003: 3D Engine and Physics Layer

- Status: Proposed
- Date: 2026-12-23

## Context

The lab needs PBR rendering, glTF loading, first-person camera, picking and
highlight, GUI overlays, and stable physics for grasping and apparatus
interaction – all inside the WebView with GLB assets and WebGL2 as the baseline.

## Options considered

| Engine | Licence | Key facts (verified) |
| --- | --- | --- |
| Babylon.js | Apache-2.0 | WebGL2 + WebGPU with fallback; PBR, glTF loader, GUI; Physics V2 integrates Havok (MIT, WASM SIMD); TypeScript-first; version 9.40.0 seen |
| Three.js | MIT | WebGLRenderer; WebGPURenderer documented experimental; physics external; lower level |
| Godot 4 web | MIT | Web export uses WebGL2 Compatibility renderer, no WebGPU; threaded needs COOP/COEP; embedded WASM engine |
| PlayCanvas / Bevy | MIT / MIT+Apache | Alternatives |

Physics: Havok (integrated, no determinism guarantee found) vs Rapier
(Apache-2.0, cross-platform determinism documented for JS/WASM with fixed steps).
Jolt, Ammo.js, cannon-es: less suitable or unverified for browsers.

## Decision (proposed)

- Renderer: **Babylon.js**, WebGL2 baseline, WebGPU optional and probed at start.
- Interaction physics: prototype **Havok vs Rapier** in M1-05; choose after
  measuring determinism, grasp stability, joint support, and CPU cost.
- Game physics is never the scientific model (FR-41).

## Consequences

- Faster feature development (loader, GUI, picking, physics plugin).
- Need to measure bundle size and scene performance on the M2 (M1-01).
- If Rapier wins, an adapter layer is needed for Babylon (not a built-in V2 plugin).

## What would change it

- M1-01 shows Three.js performs clearly better or Babylon integration blocks
  packaging/size targets.
- M1-05 shows neither physics engine meets grasp stability requirements.
