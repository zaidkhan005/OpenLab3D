# Licence Audit

Research date: 2026-12-23. Licence statements are taken from each project's
repository licence file or official page. **This is an engineering audit, not
legal advice.** Bundled third-party components inside binaries can have their own
terms and must be audited per release.

## 1. Project licence

- Repository: **MPL-2.0** (existing `LICENSE`, preserved). File-level copyleft.
- MPL-2.0 is compatible with GPL/LGPL works as a "Larger Work" under §3.3
  (Mozilla FAQ; FSF licence list), with conditions (MPL files stay MPL and are
  also made available under the secondary licence where required).
- Content licensing: **proposed, not decided** (ADR-0001, OQ-01).

## 2. Code and models by licence class

### Permissive (bundling acceptable with notices)

| Component | Licence | Note |
| --- | --- | --- |
| Tauri 2, React, Vite, TypeScript | MIT / Apache-2.0 | Core shell and UI |
| Babylon.js | Apache-2.0 | Rendering |
| Three.js | MIT | Alternative rendering |
| Rapier | Apache-2.0 | Physics candidate |
| Havok (web) | MIT per Babylon docs | Physics candidate; WASM requires SIMD |
| Jolt | MIT | Physics alternative |
| Ammo.js | zlib | Legacy physics |
| cannon-es | MIT | Physics alternative |
| MediaPipe code and `@mediapipe/tasks-vision` | Apache-2.0 | Model bundles: maintainer statement Apache-2.0 (issue #6306); per-artifact licence/notice files must be retained; npm tarballs lacked LICENSE/NOTICE (issue #6306 comments) |
| MoveNet model | Apache-2.0 (model card) | Alternative pose model |
| MMPose | Apache-2.0 (code) | Per-algorithm licence table; check checkpoints |
| ONNX Runtime Web | MIT | Runtime |
| RDKit | BSD-3-Clause | Cheminformatics |
| Cantera | BSD-3-Clause | Kinetics |
| ngspice | BSD-3-Clause with exceptions (KLU LGPL-2, osdi MPL-2.0, tclspice LGPL-2, xspice/icm/table GPL-2+) | Sidecar |
| COPASI | Artistic-2.0 (noted LGPL SOBOL component) | Sidecar |
| Biopython | Biopython License Agreement (BSD-3-like) | Python tier |
| CellProfiler, napari (reported) | BSD-3-Clause | Deferred |
| NEURON | **Unclear** (PyPI: Other/Proprietary) | Do not ship until verified |
| NumPy, SciPy, SymPy, Matplotlib (PSF-based) | BSD-3-Clause / PSF-based | Python tier |
| uncertainties, LMFit | BSD-3-Clause | Python tier |
| Plotly.js, Plotly.py | MIT | Graphs |
| SQLite | Public domain | Store |
| DuckDB | MIT | Analytical store (later) |
| Project Chrono | BSD-3-Clause | Sidecar |
| Manifold, JSCAD, Replicad | Apache-2.0 / MIT / MIT | Build-time assets |
| python-build-standalone | MPL-2.0 | Python runtime |
| uv, PyO3 | MIT OR Apache-2.0 | Tools / embedding |
| PyInstaller | GPL with bootloader exception | Packaging (if used) |
| Microsoft Edge WebView2 (OS component) | OS-provided, not bundled | Windows only |

### Weak copyleft (separate process or LGPL notices; do not statically link into core)

| Component | Licence |
| --- | --- |
| OpenMM | MIT/LGPL mixed per component |
| GROMACS | LGPL-2.1-or-later |
| Psi4 | LGPL-3.0 |
| DOLFINx | LGPL-3.0 |
| ASE | LGPL-3.0 |
| Gmsh | GPL-2.0-or-later with linking exception |
| Brian2 | CeCILL-2.1 |
| Qt 6 (not chosen) | LGPL-3.0/GPL-3.0/commercial |

### Strong copyleft (optional sidecar executables only, with source offer)

| Component | Licence |
| --- | --- |
| Open Babel | GPL-2.0 |
| LAMMPS | GPL-2.0 |
| CalculiX | GPL-2.0 |
| OpenFOAM | GPL-3.0 |
| Xyce | GPL-3.0 |
| SageMath | GPL-2.0-or-later |
| Elmer FEM | mixed GPL-2.0/LGPL-2.1 |
| Blender | GPL-3.0-or-later (build-time tool only; output not automatically GPL) |
| OpenSCAD | GPL-2.0 (build-time tool only) |
| SolveSpace | GPL-3.0 (build-time tool only) |
| PyInstaller bootloader | GPL with exception |

### Rejected / restricted

| Component | Reason |
| --- | --- |
| OpenPose | Non-commercial research licence (models too) |
| Ultralytics YOLO-Pose | AGPL-3.0 or paid Enterprise |
| CAMBRIDGE STRUCTURAL DATABASE data | Redistribution not permitted |
| CDN-hosted runtime assets | Not offline; internet dependency |

## 3. Data licences

| Source | Licence | Action |
| --- | --- | --- |
| RCSB PDB archive/API | CC0 1.0 | Usable; keep attribution note |
| PubChem | Free use, but per-source terms; bulk-download terms | Review per dataset; record source |
| ChEMBL | CC BY-SA 3.0 | Attribution + share-alike for adaptations; note extra cautions on calculated properties |
| Crystallography Open Database | Public domain (per COD) | Usable |
| Cambridge Structural Database | Restricted | Do not bundle |

## 4. Documentation and content

- Research documents cite sources; quoted facts are short and attributed.
- Educational text, experiment content, and 3D assets: licence proposed (OQ-01).
- ngspice manual, World data etc.: verify licence before reusing text (ngspice
  docs are CC-BY-SA 4.0; manuals often separate from code).

## 5. Model weights

- MediaPipe `.task` bundles: Apache-2.0 per maintainer statements; pin by SHA-256
  and retain notices. R-17 open.
- Ultralytics weights: AGPL-3.0 — rejected.
- OpenPose pretrained models: same non-commercial licence — rejected.

## 6. Required release audit (M6)

For each shipped installer and optional package:
1. Generate a software bill of materials from lockfiles and package manifests.
2. Check every licence against docs/licensing/licence-policy.md.
3. Include LICENSE/NOTICE files; source offers for GPL/LGPL binaries distributed.
4. Re-verify model weights, datasets, and asset licences.
