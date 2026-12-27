# src/

Application source for OpenLab 3D v0.1.0 (web build).

| Path | Contents |
| --- | --- |
| `main.tsx`, `App.tsx`, `styles.css` | React entry and main UI (experiment selector, tabs, run loop, save/load/export) |
| `core/` | Seeded RNG, measurement model, fixed-step orchestrator |
| `solvers/` | Solver interface and four Tier 0 solvers: `shm.ts`, `circuit.ts`, `optics.ts`, `titration.ts` |
| `instruments/` | Instrument catalogue (photogate, metre ruler, voltmeter, ammeter, pH meter, burette) with declared simulation parameters |
| `experiments/` | Experiment package types, validation, registry and the four built-in packages |
| `analysis/` | Statistics, experiment analyses, CSV/JSON/HTML/PDF export, measurements CSV import, SVG graphs |
| `storage/` | Workspace store with IndexedDB and memory backends |
| `interaction/` | Interaction state machine, locomotion profiles, spring-damper grasp, tracking interface and null runtime, standard gamepad mapping |
| `library/` | `.olpkg` package format: deterministic ZIP writer/reader, SHA-256 checks, manifest validation, version range |
| `scene/` | Babylon.js lab room and procedural apparatus scenes (deep imports; loaded as a lazy chunk after the interface) |
| `ui/` | Markdown renderer, graph helpers (SVG), SVG to PNG conversion |

Architecture: [ARCHITECTURE.md](../ARCHITECTURE.md) §8 (implementation status).
Not yet in `src/`: Tauri shell, camera tracking provider, physics engine.
Build checks and licence notices: `scripts/build-notices.mjs`, `scripts/check-dist.mjs`.
