# ADR-0012: Procedural apparatus meshes for v0.1.0; GLB asset pipeline deferred

Status: **Accepted (implementation decision, 2026-12-23)**. Reversible.

## Context

The asset pipeline (ADR-0010, M1-06) requires build-time CAD/parametric tools
and a validation process for official GLB assets. None of those tools is
installed or tested in this phase, and the first experiments need *some*
apparatus to make the 3D scenes usable and to exercise selection, grabbing and
operation.

Scientific integrity rule SR-05 says AI-generated geometry never becomes
official without review; visual resemblance is not functional realism.

## Decision

1. Build the four experiment scenes from procedural Babylon.js primitive
   meshes and textured labels (`src/scene/LabScene.ts`). Geometry is generated
   in code, not loaded from third-party assets, so there is no new asset
   licence or provenance burden.
2. Declare these apparatus meshes as **visual models only**. They show the
   simulated state (mass position, liquid level, meter displays, lens and
   screen positions) but they do not add physical detail that the solver does
   not contain.
3. Do not claim fidelity category F1/F2 completion for these assets. They are
   placeholders for the GLB asset pipeline and are listed in
   `TECHNICAL_DEBT.md`.
4. Every experiment package already declares its `assets`/`apparatus` list;
   replacing primitives with GLB assets later must not change the solver or the
   package identifiers.

## Consequences

- The 3D scenes work offline with a small asset footprint (no binary assets in
  the repository).
- Visual quality is basic (boxes, cylinders, flat labels). The ray diagram on
  the optics wall is a 2D visual aid, not a measurement.
- The GLB pipeline (Replicad/JSCAD/Manifold, RDKit), asset manifests and
  validation remain open (backlog B-07).
