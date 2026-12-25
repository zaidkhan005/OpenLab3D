# Validation Status of the Built-in Experiments

Date: 2026-12-23. App version 0.1.0, Tier 0 solver version 1.0.0.
Policy: [validation-policy.md](validation-policy.md), ADR-0016.

**Summary: all four experiments are `experimental`.** Their numerical reference
cases pass in automated tests, but target-platform, usability and independent
review evidence does not exist yet. No experiment is claimed as validated.

## 1. What was tested, how, and where

- Command: `npx vitest run tests/validation.test.ts` (also part of `npm test`).
- Environment: Linux development container, 2 vCPU, 4 GB RAM, Node.js 24.22.1,
  vitest 5.1.2. This is **not** a target machine; it has no GPU, webcam, Windows
  or macOS.
- Method: each case drives the production orchestrator, solver, instrument
  models and analysis code (not re-implemented formulas) and compares the
  result with an independent analytic value or a declared tolerance. Measured
  errors are printed by the test and copied into the validation record of each
  experiment package (`src/experiments/*.ts`, also visible in the app under
  Theory → Validation record).

## 2. Results (observed 2026-12-23)

| Experiment | Case | Reference | Tolerance | Observed |
| --- | --- | --- | --- | --- |
| SHM (mass-spring) | VL-SHM-V1: RK4 displacement at t = 2 s | analytic x0 cos(ω0 t) | 1e-6 m | 1.04e-12 m |
| | VL-SHM-V2: energy drift over 2 s | E = ½ k x0² = 0.064 J | 1e-9 relative | 1.78e-12 relative |
| | VL-SHM-V3: 5 photogate periods, c = 0.05 N s/m | damped period 0.9934899 s | 0.5 % | T = 0.99340 s, 9.05e-5 relative |
| | VL-SHM-V4: k from measured period | declared k = 20 N/m | 1 % | 1.18e-4 relative |
| Ohm's law / DC circuits | VL-OHM-V1: series current | 6/10.5 A | 1e-12 A | 0 A (exact) |
| | VL-OHM-V2: parallel current sum | I1 + I2 = I | 1e-12 A | 0 A |
| | VL-OHM-V3: 5 V-I pairs, 5 seeds, series | R1 = 10 Ω | 0.15 Ω | worst 3.67e-2 Ω (fits 9.990, 9.974, 10.000, 9.984, 9.963 Ω) |
| | VL-OHM-V4: 5 pairs, 3 seeds, parallel | R1 = 10 Ω | 0.15 Ω | worst 3.85e-2 Ω |
| Titration | VL-TIT-V1: strong acid pH at 0/12.5/25/35 mL | 1.000 / 1.4771 / 7.000 / 12.2218 | 0.01 pH | 4.34e-4 pH |
| | VL-TIT-V2: weak acid pH at 0/12.5/25 mL | 2.88 / 4.76 / 8.73 | 0.02 pH | 2.86e-3 pH |
| | VL-TIT-V3: burette + pH meter chain, 0.5 mL steps, steepest point | V_eq = 25.0 mL | 1 grid step (0.5 mL) | 25.000 mL ± 0.144 mL |
| | VL-TIT-V4: pH 1 mL past equivalence | 14 + log10(0.1 mmol / 51 mL) = 11.292 | 0.01 pH | 1.1e-9 pH |
| Refraction / thin lens | VL-OPT-V1: di, m, hi for 5 (do, f) cases | analytic lens formula | 1e-12 | 0 (exact) |
| | VL-OPT-V2: Snell 30° (1.0→1.5), critical angle (1.5→1.0) | 19.4712° ; 41.8103° | 0.001° | 2.06e-5° |
| | VL-OPT-V3: ruler readings and 1/di vs 1/do fit | f = 0.10 m | 0.005 m | f = 0.09990 ± 0.000095 m (9.7e-5 m difference) |

All 14 cases passed on this run. If a solver changes, re-run the test before
reusing any number above.

## 3. What these results do not establish

- **Not a physical validation.** No real spring, meter, glassware, lens or
  instrument was used. Instrument behaviour (resolution, noise, calibration
  uncertainty, burette tolerance) comes from declared simulation assumptions
  in `src/instruments/catalog.ts`, not from manufacturer specifications.
- **Not a cross-platform result.** No test ran in WKWebView, WebView2, or on a
  MacBook Air M2 or Windows machine. Frame rate and memory were not measured on
  target hardware.
- **Not a usability result.** No seated or standing person completed the
  procedures. Alternative controls (keyboard and mouse) were exercised by
  scripted browser checks only (see `docs/testing/test-report.md`).
- **Method limits declared in the packages:** ideal-solution chemistry (no
  activities), thin-lens paraxial optics, no air drag on the oscillator, meter
  loading ignored. See each package's `limitations` list for the complete
  wording.
- **Steepest-point titration estimate:** accuracy is limited by the volume
  spacing chosen by the user. With 2.58 mL spacing in a scripted browser run the
  estimate was 12.3 ± 0.7 mL against a 10 mL equivalence volume; with 0.5 mL
  spacing around the jump it was 25.000 mL against 25.0 mL. The analysis flags
  an estimate at the edge of the measured range and the report states the
  spacing. Users must take small steps near the end point.

## 4. Evidence needed to change an experiment to "validated"

1. Re-run the reference cases in the released build (not copied from this page).
2. Complete the procedure end-to-end in the packaged desktop app on Windows
   10/11 and macOS arm64 (or a documented equivalent).
3. Usability check with keyboard/mouse only, at least one seated and one
   standing participant, notes kept locally.
4. Independent subject review of the validation record, assumptions and
   limitations.
