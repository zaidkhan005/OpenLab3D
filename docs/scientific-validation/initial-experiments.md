# Initial Experiment Candidates: Evaluation and Recommendation

Status: evaluation only. **No experiment is scheduled for implementation in the
foundation phase.** Ratings are engineering judgements (High / Medium / Low), not
measurements.

## 1. Evaluation criteria

Educational value; validation requirements (how hard to get independent
references); technical feasibility; asset complexity; solver requirements;
reusability of apparatus/instruments; interaction requirements; performance cost.

## 2. Candidates

| # | Experiment | Discipline | Educational value | Validation difficulty | Asset complexity | Solver needs | Interaction needs | Reusability | Assessment |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Acid–base titration | Chemistry | High | Medium (equilibrium model; published pKa/standards) | Medium–High (burette, stand, flask, indicator colour) | Tier 0 equilibrium + stoichiometry; optional pH model | Burette stopcock, liquid transfer, meniscus reading | High (glassware, balance) | **Recommended for first release** |
| 2 | Calorimetry | Chemistry/Physics | Medium–High | Medium (energy balance; specific heat data) | Medium (calorimeter, thermometer, stirrer) | Tier 0 energy balance | Pouring, temperature reading | Medium | Good later candidate |
| 3 | Reaction kinetics | Chemistry | High | Medium–High (rate laws, ODE, data fitting) | Medium | Tier 0/1 ODE + fitting | Mixing, timing, sampling | Medium | Advanced; later |
| 4 | Projectile motion | Physics | High | Low (analytical with/without drag) | Low | Tier 0 (analytic + numeric with drag) | Aiming/launching; mostly observation | Low | Good for solver tests; weak on apparatus |
| 5 | Collisions | Physics | High | Low–Medium (momentum/energy conservation; restitution) | Low | Tier 0 conservation vs physics engine data | Pushing/releasing carts or balls | Low | Useful to test physics vs science boundary |
| 6 | Simple harmonic motion (spring–mass) | Physics | High | Low (analytical period; known formulas) | Low (spring, mass, stand, ruler, stopwatch/photogate) | Tier 0 ODE + measurement | Grab, attach, release, timing | High (stand, masses, timers) | **Recommended pilot (M4)** |
| 7 | Refraction / thin lenses | Optics | High | Low–Medium (Snell's law, thin-lens equation) | Medium (ray box/optical bench, lenses, screen) | Tier 0 ray tracing | Align components, move lens/screen, read positions | High (optical bench) | **Recommended for first release** |
| 8 | Ohm's law; series/parallel circuits | Electricity | High | Low (analytical; MNA) | Low–Medium (components, wires, meters) | Tier 0 MNA; optional ngspice | Connecting wires/components, meter reading | High (circuit kit) | **Recommended for first release** |
| 9 | Microscope operation | Biology | High | Medium (optics model; biological image content is illustrative) | High (microscope model, slides) | Tier 0 optics model | Focusing, slide movement, objective change | Medium | High asset cost; later |
| 10 | Cell exploration | Biology | Medium–High | Low–Medium (content accuracy, not equations) | High | Minimal | Inspect, zoom | Medium | Later |
| 11 | 3D geometry visualisation | Mathematics | Medium–High | Low (analytic geometry) | Low | Tier 0 geometry | Grab/rotate solids | Low | Good low-asset secondary candidate |

## 3. Recommendation

**First release set (complete, validated):**

1. **Acid–base titration** – flagship chemistry experiment; exercises burette,
   liquid handling, two measurement models (volume, pH/indicator), equilibrium
   solver, titration-curve fit.
2. **Ohm's law and series/parallel circuits** – low asset cost, strong validation
   against analytical results and an independent circuit solver, exercises
   instrument models (meters).
3. **Refraction and thin lenses** – first optics experiment; validates ray tracing
   and optical alignment interactions.
4. **Simple harmonic motion** – the pilot (M4) because it has the lowest asset and
   solver cost and a closed-form reference, so it validates the whole pipeline
   (orchestrator, measurement, uncertainty, analysis, report) before the heavier
   experiments.

**Pilot experiment:** Simple Harmonic Motion (spring–mass). It is not the most
impressive experiment, but it is the fastest way to prove the foundation works
end to end.

## 4. Why not the others yet

- **Microscope** requires a credible optical model and substantial apparatus asset
  work; do it once the asset pipeline is proven.
- **Reaction kinetics / calorimetry** require more complex solvers and careful
  validation; suitable for the second wave.
- **Projectile motion / collisions** are cheap to compute but need almost no
  apparatus; they are better as solver/physics test cases than as first showcase
  experiments.
- **Cell exploration / 3D geometry** depend mostly on content or rendering;
  lower priority for proving the scientific pipeline.

## 5. Validation requirements per recommended experiment (outline)

| Experiment | Key reference values | Independent source type |
| --- | --- | --- |
| SHM | period `T = 2π√(m/k)`; damped envelope; ODE energy | analytical; numerical cross-check with independent integrator |
| Titration | pH vs added volume for a strong/weak acid–base pair | equilibrium calculation from published Ka/Kw/Ksp values; textbook reference curves |
| Ohm's law | I = V/R; series/parallel equivalents; divider voltages | analytical; independent circuit solver (e.g., ngspice) |
| Thin lens / refraction | `1/f = 1/u + 1/v`, Snell's law, critical angle | analytical ray geometry |

Equations and planned references are also listed in
[research/scientific-references/references.md](../../research/scientific-references/references.md).
