# Integration Registry

Source of truth: [registry.yaml](registry.yaml). Research snapshot: 2026-12-23.

Current contents: 67 entries — 31 Discovered, 28 Evaluating, 8 Rejected,
0 Accepted, 0 Integrated.

## Status definitions

| Status | Meaning |
| --- | --- |
| Discovered | Found during research; licence/platform not checked in full |
| Evaluating | Licence and platform checked, evidence recorded; not yet chosen |
| Accepted | Architecture fit and licence cleared, platform and packaging plan exists; pending review/prototype |
| Integrated | Working integration with tests and notice handling in the repository |
| Rejected | Not to be used; reason recorded; revisit only with new evidence |
| Retired | Was accepted/integrated, now replaced or unsupported |

**In the foundation phase no entry is Accepted or Integrated.** Proposed
selections (Tauri 2, Babylon.js, MediaPipe Tasks Vision, SQLite, and others) are
`Evaluating` until the M0 review and the M1 prototypes produce evidence.

## Fields

`name`, `category`, `repo` (official repository), `docs` (official docs), `version_seen`,
`licence`, `platforms`, `offline`, `runtime`, `integration`, `maintenance`,
`limitations`, `evaluation`, `status`.

"version_seen" is the version observed during desk research on 2026-12-23, not a
pinned dependency. "platforms" summarises what the cited sources state; anything
unverified says so.

## Summary of decisions

- **Rejected:** OpenPose (non-commercial), Ultralytics YOLO-Pose (AGPL), SageMath
  for bundling (size/Windows), OpenFOAM for bundled distribution (Linux-centric,
  GPL), Godot web export (architecture), Ammo.js / cannon-es (legacy/weak),
  Cambridge Structural Database (redistribution not permitted).
- **Blocked pending licence verification:** NEURON (PyPI "Other/Proprietary"),
  COBRApy (dual licence text not verified).
- **Leading candidates (Evaluating):** Tauri 2, React/TS/Vite, Babylon.js,
  Havok and Rapier, MediaPipe Tasks Vision, RDKit, Cantera, ngspice, Gmsh,
  COPASI, Biopython, SymPy/NumPy/SciPy/uncertainties/LMFit, Plotly.js, SQLite,
  python-build-standalone, Manifold/JSCAD/Replicad, RCSB PDB.
- **Build-time only:** OpenSCAD, SolveSpace, Blender, uv, Gmsh (also sidecar).

## How to update

1. Edit `registry.yaml`.
2. Change status only with evidence: a licence check, a platform check, or a
   working integration with tests.
3. Update `docs/licensing/licence-audit.md` and `DEVELOPMENT_LOG.md` in the same
   change.
