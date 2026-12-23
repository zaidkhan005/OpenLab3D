# ADR-0005: Interaction Model (Look, Select, Grab, Manipulate, Release)

- Status: Proposed
- Date: 2026-12-23

## Context

Looking at an object must not activate it (FR-11). Hand tracking is noisy;
gluing an object to raw landmarks would make it jitter or slip. Users must be able
to inspect apparatus without accidental manipulation.

## Decision (proposed)

1. Separate states: `idle -> focused (look) -> selected -> grabbed -> (operate)`
   with explicit transitions (select action, grasp, release). Dwell changes
   highlight only.
2. Grasp = a **spring-damper / six-DoF constraint** to the hand frame with finite
   strength and object inertia, not a rigid transform copy. Hand target pose is
   filtered.
3. Confidence gating and hysteresis for grasp start/end; release timeout when the
   hand is lost.
4. Operable parts (stopcock, knob, switch, focus wheel) are separate targets with
   declared axes and limits.
5. Each hand has independent state; locomotion hand configurable; held-object hand
   cannot trigger locomotion (FR-15).

## Consequences

- Objects lag slightly behind the hand; this is intended and gives weight.
- Requires a physics layer with constraint support (ADR-0003).
- Usability tests must confirm latency is acceptable.

## What would change it

Prototype results showing the state machine or constraint is unstable for typical
grasps, or that explicit selection is too slow for common tasks.
