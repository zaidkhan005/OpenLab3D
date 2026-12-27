# Scientific Validation Policy

Status: proposed. Requirements: SR-01..SR-09, FR-40, FR-43.

## 1. What counts as validation

An experiment, instrument, or scientific model is **validated** only when a
validation record shows that its outputs agree with independent reference values
within declared tolerances, for declared cases, with the exact software and data
versions listed.

A reference value is independent when it is not produced by the same code or
assumptions being tested. Acceptable references:

1. Analytical (closed-form) solutions derived from the governing equations.
2. Published reference data (standards bodies, handbooks, peer-reviewed papers)
   with citation and units.
3. Results from an independent, established solver (for example ngspice for
   circuits, when our model is an independent Tier 0 implementation).
4. Physical measurements performed independently (documented apparatus and
   uncertainty).

Not acceptable: values copied from a demonstration, "looks right" observations,
or the same model comparing with itself.

## 2. Required contents of a validation plan

Every experiment ships a validation plan (see
[validation-plan-template.md](validation-plan-template.md)):

1. Governing equations and variables.
2. Assumptions and simplifications.
3. Units and constants (values and sources).
4. Initial conditions.
5. Boundary conditions.
6. Numerical methods (time step, integrator, tolerances).
7. Measurement models (calibration, resolution, noise, uncertainty budget).
8. Reference values / validation cases with expected results.
9. Acceptance tolerances, justified (numerical error, measurement uncertainty, or
   expected physics).
10. Observed results with software/package versions and date.
11. Known limitations.
12. References.

## 3. Validation cases

- **Case type A – numerical correctness:** deterministic model output vs
  analytical solution (for example: damped oscillator amplitude decay vs formula;
  projectile range without drag vs `v^2 sin(2θ)/g`; RC circuit transient vs
  exponential).
- **Case type B – measurement model:** instrument readings vs known true value
  including resolution, noise, and uncertainty statistics (for example: repeated
  readings of a fixed value match declared standard uncertainty within a
  statistical check).
- **Case type C – end-to-end experiment:** a scripted experiment run reproduces
  reference data points within tolerance (for example: titration curve points vs
  independent equilibrium computation with published pKa values).

Tolerances are stated per case and justified. Where uncertainty exists, results
are compared with appropriate statistical criteria (for example |z| < 2 for a
single comparison, or coverage of reference by the uncertainty interval), not by
absolute equality.

## 4. Fidelity claims

| Claim | Evidence needed |
| --- | --- |
| F1 visual | dimension checks against specifications + visual review |
| F2 physical | physics sandbox behaviour tests (mesh, joints, limits) + recorded evidence |
| F3 scientific | validation records for the model/instrument and the experiment end-to-end |

## 5. Status and regression rules

- Statuses: `experimental` (no complete validation record), `validated` (record
  complete for listed versions), `deprecated`.
- A validation record binds to: experiment version, solver/module versions, model
  parameters/data, and app version range.
- Changing any of these, or the model code, invalidates `validated` until the
  affected cases are re-run.
- It is acceptable to release an experiment marked `experimental` for preview, but
  the UI must show the status and reports must not label it validated.

## 6. Honest reporting

- Reports show measured, calculated, assumed, and simulated values separately.
- Known limitations are shown in the experiment overview and report.
- Statistical comparisons report sample size and the criterion used.

## 7. Testing categories (kept separate)

1. **Software correctness** – unit/integration tests of code.
2. **Performance** – measured frame rate, latency, memory, CPU/GPU, thermal.
3. **Scientific validation** – this policy.
4. **Usability** – interaction and accessibility tests with users, including
   seated and standing participants.

Results from one category never substitute for another. See
[docs/testing/test-strategy.md](../testing/test-strategy.md).

## 8. Current status

No validation has been performed. No experiment, instrument, or model is
validated.
