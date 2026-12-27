# Simulation Orchestrator Specification

Status: proposed (ADR-0008). Requirements: FR-38..FR-43.

## 1. Purpose

The orchestrator is the single authority for experiment execution. It coordinates
scene state, interaction/physics, scientific solvers, instruments, measurements,
observations, and data, and it separates **scientific simulation time** from the
**render frame rate**.

## 2. Time model

- `simTime` advances in fixed steps `dt` (chosen per experiment; default 1/60 s
  for interaction-coupled steps, 1/1000 s or solver-defined for stiff systems).
- Render loop calls `advance(realDeltaMs)`; the orchestrator accumulates real time
  and runs `N = floor(accumulator / dt)` steps, clamped to `maxStepsPerFrame` to
  avoid spiral-of-death. Leftover time stays in the accumulator.
- Solvers receive `dt` and the current `simTime`; never the render delta.
- A solver may declare its own internal step (`dtInternal`), independent of `dt`.
- Measurements are scheduled at simulation times, not frames.
- A test harness runs the same experiment at different simulated render rates
  (for example 30, 60, 144 fps) and at accelerated stepping; result records must
  match within the declared tolerance.

## 3. Lifecycle

| Command | Effect |
| --- | --- |
| `load(experimentPackage, params)` | Validate package + dependencies, build initial state, return `RunReady` |
| `start` | Begin advancing simulation clock |
| `pause` | Stop advancing; render and UI remain live |
| `resume` | Continue from exact state |
| `reset` | Return to initial conditions (same seed unless changed) |
| `step(n)` | Advance exactly `n` steps (debug/education) |
| `setParam(name, value)` | Change a declared parameter while valid (recording the change in the event log) |
| `injectAction(action)` | Apply a user interaction that affects the model (for example stopcock angle) |
| `snapshot()` | Return full serialisable state |
| `restore(snapshot)` | Return to a saved state |
| `close` | Release solvers and resources |

Initial conditions, seed, boundary conditions, and parameter values are part of
the experiment package plus per-run user overrides.

## 4. State model

```
RunState {
  runId, experimentId, experimentVersion, packageHash, appVersion
  seed, dt, simTime, status: ready|running|paused|error|finished
  params, initialState, state
  measurements: MeasurementRecord[]
  events: RunEvent[]            // time-stamped, includes user actions and parameter changes
  solverVersions: {id, version, hash}[]
  results: ProcessedResult[]    // derived, never replaces raw
}
```

- All states are serialisable (JSON-compatible); solver-specific binary state is
  held by the solver under a session id and referenced in the snapshot.
- `state` is updated by Tier 0 models and by solver results. Physics object
  transforms used only for interaction are not scientific state, unless the
  experiment declares them so (for example projectile position).

## 5. Events and observation

- **Simulation events:** scheduled or condition-triggered (for example "titrant
  volume crossed 10.00 mL", "equilibrium reached", "collision").
- **Instrument observation requests:** at a declared schedule or on user trigger
  ("take reading"), the orchestrator asks the instrument model for a reading at
  `simTime`.
- **Interaction actions:** translated by the instrument/apparatus model into
  parameter changes (for example stopcock opening angle -> flow model).
- Events are appended to the run event log (time, type, payload, source:
  user | model | solver | instrument).

## 6. Solver communication

Protocol: newline-delimited JSON-RPC 2.0 over stdio for sidecars; the same
message schema is used in-process for Tier 0 modules.

```
-> {"jsonrpc":"2.0","id":1,"method":"solver.describe"}
<- {"jsonrpc":"2.0","id":1,"result":{ "name":"...", "version":"...", "capabilities":[...], "units":{...} }}
-> {"jsonrpc":"2.0","id":2,"method":"session.create","params":{...}}
<- ...
-> {"jsonrpc":"2.0","id":3,"method":"session.step","params":{"dt":0.001,"simTime":1.234,"inputs":{...}}}
<- {"jsonrpc":"2.0","id":3,"result":{"outputs":{...},"conservation":{...}}}
-> {"jsonrpc":"2.0","id":4,"method":"solver.cancel","params":{"sessionId":"..."}}
```

Full details: [docs/specifications/solver-interface.md](../specifications/solver-interface.md).

Rules:

- **Timeouts** per call, configurable per solver.
- **Cancellation:** user cancel or pause cancels in-flight calls.
- **Errors:** a solver error produces `status: error` with a plain-language
  message; no values are substituted.
- **Units:** every solver declares units of inputs/outputs; orchestrator converts
  to SI at the boundary and checks dimensions.
- **Versioning:** the solver declares protocol version; incompatible versions are
  rejected before the experiment starts.

## 7. Physics and scene coupling

- Physics layer runs inside the same fixed-step loop (or its own fixed step
  synchronised to it) for interaction.
- Apparatus control parts (stopcock angle, knob setting, switch state) publish
  parameter values; the experiment model reads these values.
- The scene renders the latest state; no scientific computation happens in the
  scene.

## 8. Determinism and reproducibility

- Seeded PRNG owned by the orchestrator; solvers receive derived seeds per stream,
  not the global seed object.
- No wall-clock time or unseeded randomness in models.
- Run record (stored with results) contains everything needed to reproduce:
  package id/version/hash, app version, solver versions/hashes, seed, dt,
  parameters, initial conditions, event log of user actions.
- Reproducibility acceptance: identical run record + identical package bytes ->
  identical result records (JSON numbers compared exactly for deterministic
  models; tolerances declared for solvers that are not bit-deterministic).

## 9. Pause, reset, and long simulations

- Pause freezes the clock; solvers may be paused or cancelled and session state
  kept.
- Reset discards solver sessions and restores initial state.
- Long simulations (for example a titration curve) may run in "fast" mode without
  rendering intermediate frames; rendering samples the state.

## 10. Error and diagnostic handling

- Every error has: code, plain-language message, component, simTime, recoverable
  flag.
- Partial data from a failed run is stored with `complete: false`.
- Diagnostics (solver stderr, timing) go to the local log; nothing leaves the device.
