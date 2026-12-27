# Validation Plan Template

Copy this template for each experiment (file name:
`validation/validation-plan.md` inside the experiment package).

---

## 1. Identification

- Experiment id / version:
- Author(s):
- Date:
- Validation record version:

## 2. Scientific model

### 2.1 Governing equations

List each equation, its variables with units, and where it is used.

### 2.2 Assumptions

State every simplification and why it is acceptable for the declared academic
levels.

### 2.3 Constants and data

| Constant | Value | Unit | Source (reference id) |
| --- | --- | --- | --- |
| | | | |

### 2.4 Initial conditions

### 2.5 Boundary conditions

### 2.6 Numerical method

- Integrator/solver:
- Step size(s) and tolerance:
- Expected numerical error and its basis:

## 3. Measurement model

| Instrument | Observable | Resolution | Calibration | Noise model | Uncertainty components | Source of parameters |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

## 4. Validation cases

For each case:

### Case A1 – <name>

- Type: A (numerical) / B (measurement) / C (end-to-end)
- Input conditions:
- Reference source and value(s) (with units):
- Why the reference is independent:
- Acceptance tolerance and justification:
- Procedure to reproduce (commands/test ids):
- Observed result (version, date):
- Pass / fail:
- Notes:

## 5. Known limitations

## 6. References

1.

## 7. Sign-off

- Reviewer:
- Validation status: experimental | validated
- Scope of validity (versions, platforms):
