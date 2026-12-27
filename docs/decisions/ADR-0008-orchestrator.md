# ADR-0008: Simulation Orchestrator and Time Model

- Status: Proposed
- Date: 2026-12-23

## Context

Experiments must give the same scientific results regardless of render frame
rate (FR-40), support pause/resume/reset, reproducible initial conditions,
cancellation, and solver communication (FR-39).

## Options

| Option | Assessment |
| --- | --- |
| Simulation driven by render loop (`requestAnimationFrame` dt) | Simple; results depend on frame rate; rejected |
| Fixed-step accumulator owned by orchestrator (proposed) | Deterministic; independent of rendering; standard practice |
| Fully solver-driven time | Edge cases; complicates interaction coupling |

## Decision (proposed)

- Orchestrator owns a fixed-step simulation clock with an accumulator; render loop
  requests advancement; `maxStepsPerFrame` prevents spiral of death.
- Commands: load, start, pause, resume, reset, step(n), setParam, injectAction,
  snapshot, restore, close.
- Events: time-stamped run event log (user actions, model events, measurements).
- Solver calls carry `dt` and `simTime`, never render deltas; sessions, timeouts,
  cancellation; explicit errors; no fallback values.
- Seeded PRNG owned by the orchestrator; seed recorded per run.
- Run record (package hashes, versions, seed, dt, parameters, events) supports
  reproduction; determinism tests at 30/60/144 fps.

## Consequences

- Scientific state is serialisable and testable headless.
- A little latency between input and render when steps are heavy; managed by
  clamping and worker execution.

## What would change it

None identified; this follows directly from FR-40/FR-43.
