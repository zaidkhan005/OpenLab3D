# Development Rules

These rules apply to every contributor and agent working on OpenLab 3D.

## 1. Honesty rules (mandatory)

1. **Never fabricate** research, citations, benchmarks, test results, scientific
   validation, compatibility, integration success, or completed functionality.
2. **Label evidence.** Use: *Verified* (official source checked), *Research finding*
   (reported by a cited source), *Assumption*, *Pending validation*.
3. **Targets are not results.** Write "target" or "goal" for unmeasured numbers.
   Only write a number as measured with the method, machine, and date attached.
4. **No silent placeholders.** If something is not done, say it is not done. Never
   present mock data as a simulation or an animation as a computation.
5. **A prototype is not a product.** Prototype results prove only what was tested,
   on the machines tested.

## 2. Scientific rules

1. Scientific behaviour uses explicit models, equations, units, and validation cases.
2. Units are stated everywhere a quantity crosses a boundary (UI, solver, record).
3. Measurement values come from an instrument model (calibration, resolution,
   noise, bias, uncertainty), never from a constant chosen for show.
4. Raw observations are append-only; processed data is derived and traceable to raw.
5. Every experiment and instrument has a validation record before it can be
   released. No validation record means status *experimental*.
6. Separate fidelity declarations: F1 visual, F2 physical, F3 scientific. Do not
   claim a higher category than the evidence supports.
7. Declare approximations (for example, simplified fluid visuals) and never let
   them change measured values silently.

## 3. Architecture rules

1. Respect the boundaries in ARCHITECTURE.md §4. Do not call solvers or file system
   directly from UI components.
2. Scientific simulation time is independent of render time. Fixed timestep, no
   `requestAnimationFrame` delta in solver math.
3. Domain interfaces are versioned. A breaking change bumps the version and the
   package compatibility range.
4. GPL/AGPL tools are not linked into the core. Optional solver sidecars stay
   separate processes, installed on demand, with source offers where required
   (docs/licensing/).
5. No CDN or remote resource at runtime. All runtime assets are bundled or
   installed as packages.
6. Third-party code with telemetry must be blocked or replaced. Verify with a
   network capture.
7. Dependencies are added only with a justified need, a licence entry, and a
   registry status. Do not install unnecessary dependencies.

## 4. Resource rules

1. The MacBook Air M2 with 8 GB RAM is the reference target. Test memory and
   latency there.
2. Do not add background processes, auto-start services, or heavy polling.
3. Measure before optimising, and report the measurement.

## 5. Version control and change rules

1. Inspect the workspace before changing it; never discard existing work silently.
2. Make focused commits; inspect the diff before committing.
3. Do not commit generated binaries, caches, or credentials.
4. Do not push, deploy, or rewrite history unless asked.
5. Record significant decisions as ADRs and update DECISIONS.md.
6. Update DEVELOPMENT_LOG.md with substantial work, blockers, and changes.
7. Add known shortcuts and gaps to TECHNICAL_DEBT.md; do not hide them.

## 6. Documentation rules

1. A new developer or agent must be able to understand the architecture, decisions,
   constraints, and progress from the repository alone.
2. Keep documents consistent with each other. When a decision changes, update the
   ADR, DECISIONS.md, ARCHITECTURE.md, and affected specs in the same change.
3. Cite sources with URLs for external facts. Prefer official docs, repositories,
   papers, and reproducible benchmarks over marketing claims.
4. Do not create empty files to satisfy a checklist.

## 7. Testing rules

1. Four categories are kept separate: software correctness, performance, scientific
   validation, usability.
2. Test on the M2 reference machine, a representative Windows machine, and a
   lower-end supported machine.
3. Performance targets live in REQUIREMENTS.md; measured results live in reports
   with method and date.
4. Fix the cause of a failure; do not weaken assertions or hide errors to pass.
5. Do not skip licence/notice checks for bundled components.

## 8. Definition of done for a feature

- Implemented within the defined boundaries, with types and error handling.
- Tests for software correctness (category 1) pass.
- Affects performance targets? Measured and reported.
- Affects scientific values? Validation record updated with references and tolerances.
- Affects interaction? Usability check with seated and standing users, plus
  fallback controls.
- Documentation, licence entry, and registry status updated.
