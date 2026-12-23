# ADR-0007: Scientific Solver Architecture

- Status: Proposed
- Date: 2026-12-23

## Context

There is no universal scientific solver. Candidate tools range from small
permissive Python libraries to large GPL/LGPL native solvers that are Linux-first.
The 8 GB M2 and base installer size constrain what ships by default.

## Options

| Option | Assessment |
| --- | --- |
| A: One solver/runtime for everything | Impossible; no tool covers all disciplines; would violate licence/size limits |
| B: Everything bundled | Base installer huge; GPL/LGPL compliance burden; platform gaps (OpenFOAM, GROMACS) |
| C: Tiered architecture (proposed) | Core models in-app; optional Python sidecar; native solvers as on-demand sidecars |

Evidence: `research/technology-comparisons/solvers.md`.

## Decision (proposed)

Three tiers behind one protocol (docs/specifications/solver-interface.md):

- **Tier 0 – Core modules (TS/Rust):** validated deterministic models for common
  experiments (equilibrium, ODE integration, ray tracing, MNA circuits, geometry).
- **Tier 1 – Scientific Python sidecar (bundled, pinned):** python-build-standalone
  runtime with NumPy, SciPy, SymPy, uncertainties, lmfit; selected permissively
  licensed libraries when wheels exist for all targets (RDKit, Cantera, Biopython
  candidates).
- **Tier 2 – Optional sidecars:** ngspice, GROMACS, LAMMPS, Psi4, DOLFINx,
  CalculiX, Xyce, Project Chrono, Gmsh, COPASI, Open Babel etc., installed on
  demand from the Library, launched as child processes.
- Protocol: JSON-RPC 2.0 over stdio; `solver.describe` handshake; sessions with
  fixed-step `session.step`; timeouts, cancellation, errors with codes.
- Registry gates every tool's status and licence.

## Consequences

- Base app stays small; scientific depth grows by installation.
- Two integration paths to maintain (TS modules and sidecars) with one message schema.
- Tier 1 runtime size/startup/memory unknown until M1-07.

## What would change it

M1-07 shows the Python sidecar is too heavy for the 8 GB target: move more models
to Tier 0 or make Tier 1 an on-demand install too.
