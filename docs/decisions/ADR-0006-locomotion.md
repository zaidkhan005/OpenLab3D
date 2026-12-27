# ADR-0006: Locomotion Profiles and Finger Trigger

- Status: Proposed (untested hypothesis)
- Date: 2026-12-23

## Context

The user proposed an analogue "trigger" (like R1/L1) from continuous index-finger
flexion. Standing and seated users must both have full access. Travel direction
must not be coupled to looking.

## Decision (proposed)

1. **Trigger value** 0..1 from index-finger curl (joint angles + tip-to-palm
   distance, normalised), with calibration, dead zone, gain curve, hysteresis,
   confidence hold, and ramp-to-zero on loss. Speed = maxSpeed × curve(t); release
   decelerates smoothly.
2. **Standing profile:** travel direction = torso/shoulder yaw from Pose
   Landmarker; head view independent; walking-in-place optional and never required.
3. **Seated profile:** at trigger onset, capture head yaw as heading; keep heading
   fixed while the trigger is held; looking around does not change heading; next
   activation sets a new heading. Continuous head steering available as an
   optional mode, off by default.
4. **Hand selection:** user chooses the locomotion hand; a hand holding an object
   is excluded from triggering.
5. **Always available:** keyboard WASD/arrow analogue, mouse, gamepad; comfort
   settings (max speed, acceleration, deceleration, reduced motion).

## Consequences

- Trigger reliability is the key risk (R-04); requires calibration UX.
- Seated profile needs no torso movement (ACC-02).
- If index curl proves unreliable, alternatives (pinch-to-move, wrist tilt,
  palm height) can replace the trigger value source without changing locomotion
  logic.

## What would change it

M1-03/M1-04 results showing unreliable detection, fatigue, or accidental
activation, or clearer preference for an alternative gesture.
