# ADR-0015: No rigid-body physics engine in v0.1.0; apparatus motion is visual

Status: **Accepted (implementation decision, 2026-12-23)**. Temporary; the
Havok vs Rapier comparison (OQ-04, M1-05) stays open.

## Context

ADR-0003 leaves the interaction physics engine open (Havok or Rapier inside
Babylon.js). FR-42 makes a rigid-body layer a *Proposed* requirement, and
FR-41 forbids using game physics as a scientific solver.

A physics-engine comparison needs a prototype, measurements (determinism,
fixed step, joint behaviour, WASM size, CPU) and time on target hardware, none
of which exists yet. The first experiments (mass-spring, DC circuits, titration,
thin lens) need controlled parameter changes rather than free rigid-body
dynamics; the SHM mass must follow the solver's x(t), not a physics simulation.

## Decision

1. Do not integrate Havok or Rapier in v0.1.0. The 3D apparatus meshes are
   positioned from solver outputs and declared parameters only.
2. Manipulation in the 3D view changes the model input that the solver uses:
   dragging the SHM mass sets `x0`; sliding the lens sets `objectDistance`;
   turning the stopcock/knob sets an input or parameter. There is no contact,
   collision, friction or pouring simulation.
3. Keep the grasp constraint as a tested spring-damper component
   (`src/interaction/grasp.ts`, `SpringGrasp`) with fixed-step integration; it is
   ready to drive a held object once a physics layer exists, but in v0.1.0 it
   is exercised only by unit tests and is not connected to the scene.
4. The UI states "Physics interaction is not simulated: apparatus motion is
   visual. Scientific values come only from the solver."

## Consequences

- Scientific results do not depend on the unbuilt physics layer; frame-rate
  independence holds for all four solvers.
- FR-03 "move, rotate, operate, release apparatus" is implemented only for the
  parameter-changing actions listed above; free carrying and pouring (FR-19) are
  not implemented.
- The physics comparison and integration remain backlog items (B-06).
