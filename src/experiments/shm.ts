import type { ExperimentPackage } from './types';
import { photogate, metreRuler } from '../instruments/catalog';

const theoryMd = `# Simple Harmonic Motion: Mass on a Spring

## The model

A load of mass m hangs from a Hookean spring of stiffness k. Displace the mass
from its equilibrium position by x and release it. The net restoring force is
proportional to the displacement and directed towards equilibrium:

    F = -k x        and        m a = -k x - c v

where c is a small viscous damping coefficient. Dividing by m gives the
equation of motion

    x'' + (c/m) x' + (k/m) x = 0.

Without damping (c = 0) the motion is simple harmonic with angular frequency
omega0 and period T0:

    omega0 = sqrt(k/m)        T0 = 2 pi sqrt(m/k).

The period does not depend on the amplitude. This is a property of the linear
(Hookean) restoring force, and it is the main prediction you will test.

## Energy

The total mechanical energy is E = 1/2 m v^2 + 1/2 k x^2. With c = 0 it stays
constant. With damping it slowly decreases as energy is removed.

## Damping

The damping ratio is zeta = c / (2 sqrt(k m)). For small damping (zeta << 1)
the motion oscillates with a slightly longer period:

    T_damped = T0 / sqrt(1 - zeta^2).

The difference is usually far smaller than a stopwatch can see. In this
experiment the damping is small but not zero, and the analysis compares the
measured period with T0 (without damping) and with the declared parameters.

## Measurement

A photogate at the equilibrium position times the moments when the mass passes
downwards through x = 0. The interval between two such crossings is one period.
Each interval is recorded with the photogate's resolution (0.001 s), trigger
jitter and timebase uncertainty.

## Assumptions and limits

- The spring obeys Hooke's law and its own mass is neglected.
- Damping is viscous (proportional to velocity).
- The mass is a rigid point load; the spring hangs vertically without swinging.
- The simulation integrates the equation of motion with fixed-step RK4 (0.001 s).
`;

const procedureMd = `# Procedure

1. Keep the experiment paused. In **Apparatus**, check the mass m, the spring constant k and the damping c. Start with m = 0.5 kg, k = 20 N/m, c = 0.05 N s/m and x0 = 0.08 m.
2. Select **Start**. The mass oscillates. Use the camera to look at the mass and the ruler.
3. Select **Record 5 periods**. The photogate records the interval between successive downward crossings of equilibrium.
4. Open the **Data** tab. The analysis gives the mean measured period T with its standard error, the theoretical period T0 from m and k, and the spring constant k = 4 pi^2 m / T^2 implied by the measurement.
5. Compare T with T0. Change the mass in **Apparatus**, reset and repeat to see how the period depends on m.
6. Open **Report** to export the measurements, the results and the graph.
`;

const packageShm: ExperimentPackage = {
  manifest: {
    id: 'org.openlab3d.experiments.physics.simple-harmonic-motion',
    version: '0.1.0',
    type: 'experiment',
    name: 'Simple Harmonic Motion: Mass on a Spring',
    licence: 'CC-BY-SA-4.0',
    dependencies: [photogate.id, metreRuler.id],
    builtIn: true,
    solverId: 'org.openlab3d.solvers.shm',
    instruments: [photogate.id, metreRuler.id],
    scene: 'shm',
  },
  definition: {
    schemaVersion: '0.1',
    id: 'org.openlab3d.experiments.physics.simple-harmonic-motion',
    name: { en: 'Simple Harmonic Motion: Mass on a Spring' },
    version: '0.1.0',
    discipline: ['physics'],
    category: 'common',
    academicLevels: ['high-school', 'undergraduate'],
    licence: 'CC-BY-SA-4.0',
    authors: ['OpenLab 3D contributors'],
    language: ['en'],
    estimatedDurationMinutes: 20,
    learningObjectives: [
      'State the conditions for simple harmonic motion and write the equation of motion of a mass-spring oscillator.',
      'Measure the period of oscillation with a photogate and compare it with the theoretical value T0 = 2 pi sqrt(m/k).',
      'Explain why the period of an ideal mass-spring oscillator is independent of amplitude.',
      'Calculate the spring constant from a measured period and state the uncertainty.',
    ],
    prerequisites: ['Hooke\'s law', 'Newton\'s second law', 'radians and angular frequency'],
    theoryPath: 'theory.md',
    procedure: [
      {
        id: 'step-1',
        title: 'Set the parameters',
        text: 'Keep the simulation paused and check m, k, c and the initial displacement x0 in the Apparatus panel.',
        requiredActions: ['check parameters'],
        expectedObservations: ['x starts at x0 = 0.08 m, v = 0.'],
      },
      {
        id: 'step-2',
        title: 'Start the oscillation',
        text: 'Start the simulation. Watch the mass move up and down about the equilibrium mark on the ruler.',
        requiredActions: ['start simulation'],
        expectedObservations: ['Amplitude slowly decreases because of damping.'],
      },
      {
        id: 'step-3',
        title: 'Record five periods',
        text: 'Select "Record 5 periods". Each period is timed by the photogate at the equilibrium crossing.',
        requiredActions: ['record 5 periods'],
        expectedObservations: ['Five photogate records with tag "period".'],
      },
      {
        id: 'step-4',
        title: 'Compare with theory',
        text: 'In the Data tab, compare the mean period T with T0 from m and k, and read the spring constant implied by the measurement.',
        requiredActions: ['open Data tab'],
        expectedObservations: ['T close to T0 within the stated uncertainty.'],
      },
    ],
    apparatus: [
      'Retort stand with a vertical spring (stiffness k)',
      'Hanging mass hanger with load (mass m)',
      'Metre ruler behind the mass to show displacement',
      'Photogate at the equilibrium position',
    ],
    instruments: [photogate.id, metreRuler.id],
    solverDependencies: [{ id: 'org.openlab3d.solvers.shm', versionRange: '>=1.0.0 <2.0.0', tier: 'core' }],
    governingEquations: [
      {
        id: 'shm-eom',
        name: 'Equation of motion',
        expression: 'm x\'\' + c x\' + k x = 0',
        variables: { m: 'mass [kg]', c: 'damping coefficient [N s/m]', k: 'spring constant [N/m]', x: 'displacement from equilibrium [m]' },
        assumptions: ['Hookean spring', 'viscous damping linear in velocity'],
      },
      {
        id: 'shm-period',
        name: 'Undamped period',
        expression: 'T0 = 2 pi sqrt(m / k)',
        variables: { T0: 'period [s]', m: 'mass [kg]', k: 'spring constant [N/m]' },
        assumptions: ['c = 0', 'spring mass neglected'],
      },
      {
        id: 'shm-damped-period',
        name: 'Damped period',
        expression: 'T_damped = T0 / sqrt(1 - zeta^2),  zeta = c / (2 sqrt(k m))',
        variables: { zeta: 'damping ratio [1]' },
        assumptions: ['underdamped, zeta < 1'],
      },
    ],
    assumptions: [
      'The spring obeys Hooke\'s law and its own mass is neglected.',
      'Damping force is proportional to velocity.',
      'The mass moves on a vertical line; pendulum swinging is not modelled.',
      'The photogate triggers at the equilibrium position; the crossing time is interpolated between simulation samples.',
    ],
    limitations: [
      'Damping is a simple viscous term; air drag quadratic in speed is not modelled.',
      'The spring and stand are visual models (primitive shapes), not CAD assets.',
      'Spring extension under gravity is not shown separately from the oscillation about equilibrium.',
    ],
    initialConditions: { x: 'x0 = 0.08 m (from equilibrium), v = 0 m/s' },
    parameters: {
      mass: 'Mass m, 0.05 to 5 kg, default 0.5 kg',
      stiffness: 'Spring constant k, 1 to 200 N/m, default 20 N/m',
      damping: 'Damping c, 0 to 5 N s/m, default 0.05 N s/m',
      x0: 'Initial displacement, -0.3 to 0.3 m, default 0.08 m',
    },
    measurementModel: 'Photogate timer (resolution 0.001 s, trigger jitter, quantization) for periods; metre ruler for displacement.',
    analysisMethods: [
      'Mean period and standard error of repeated photogate readings',
      'Theoretical period from the declared m and k',
      'Spring constant implied by the measured period: k = 4 pi^2 m / T^2 with propagated timing uncertainty',
    ],
    simulation: { dtDefault: 1 / 120, maxSimSeconds: 300, seedPolicy: 'recorded' },
    compatibility: { appVersionRange: '>=0.1.0 <0.2.0', platforms: ['web-build', 'windows-x64*', 'macos-arm64*'] },
    validationRef: 'validation/validation-record.json',
    validationStatus: 'experimental',
    references: [
      { title: 'Halliday, Resnick, Walker, Fundamentals of Physics, 10th ed., Ch. 15 (Oscillations)', source: 'textbook (standard SHM results)' },
      { title: 'Feynman Lectures on Physics, Vol. I, Ch. 21 (Harmonic oscillator)', source: 'https://www.feynmanlectures.caltech.edu/I_21.html' },
      { title: 'OpenStax University Physics Vol. 1, Ch. 15 (Oscillations)', source: 'https://openstax.org/books/university-physics-volume-1/pages/15-introduction' },
    ],
  },
  theoryMd,
  procedureMd,
  assessment: [
    {
      id: 'q1',
      type: 'conceptual',
      question: 'Why is the period of an ideal mass-spring oscillator independent of the amplitude?',
      answer: 'For a Hookean spring the restoring force is proportional to displacement, so the equation is linear. The amplitude cancels out of the period T0 = 2 pi sqrt(m/k).',
      marks: 2,
    },
    {
      id: 'q2',
      type: 'calculation',
      question: 'A mass of 0.5 kg hangs from a spring of stiffness 20 N/m. Calculate the undamped period T0.',
      answer: 'T0 = 2 pi sqrt(m/k) = 2 pi sqrt(0.5/20) = 2 pi sqrt(0.025) = 0.993 s.',
      marks: 3,
    },
    {
      id: 'q3',
      type: 'viva',
      question: 'You double the mass. What happens to the period and to the total energy if the initial displacement is kept the same?',
      answer: 'The period increases by a factor of sqrt(2). The initial potential energy 1/2 k x0^2 is unchanged, so the total energy (undamped) is unchanged; the mass moves more slowly with the same amplitude.',
      marks: 3,
    },
    {
      id: 'q4',
      type: 'practical',
      question: 'Give two reasons why the measured period may differ from T0 = 2 pi sqrt(m/k), and say which one is larger here.',
      answer: 'Damping slightly lengthens the period by the factor 1/sqrt(1 - zeta^2); with m = 0.5 kg, k = 20 N/m, c = 0.05 N s/m, zeta = 0.0079, so the shift is about 0.003 %. Random timing noise and the photogate uncertainty (about 0.02 % per reading here) and any error in the declared m or k are other reasons. In this model the damping shift is much smaller than the declared-parameter caveat; the analysis reports uncertainty from timing only because m is assumed exact.',
      marks: 4,
    },
  ],
  validation: {
    experimentId: 'org.openlab3d.experiments.physics.simple-harmonic-motion',
    experimentVersion: '0.1.0',
    status: 'experimental',
    verifiedOn: '2026-12-23',
    verifiedBy: 'Automated validation tests (tests/validation.test.ts) on the Linux development container, Node 24',
    solverId: 'org.openlab3d.solvers.shm',
    solverVersion: '1.0.0',
    cases: [
      {
        id: 'VL-SHM-V1',
        description: 'Undamped RK4 displacement against the analytic solution x = x0 cos(omega0 t) at t = 2 s (m = 0.5 kg, k = 20 N/m, x0 = 0.08 m).',
        reference: 'Analytic solution of the second-order linear ODE',
        tolerance: '1e-6 m',
        status: 'passed',
        evidence: '2026-12-23 automated test: |x_RK4 - x_analytic| = 1.04e-12 m.',
      },
      {
        id: 'VL-SHM-V2',
        description: 'Relative change of total mechanical energy over 2 s without damping.',
        reference: 'Energy conservation: E = 1/2 k x0^2 = 0.064 J',
        tolerance: '1e-9 relative',
        status: 'passed',
        evidence: '2026-12-23 automated test: |E(2 s) - E(0)| / E(0) = 1.78e-12.',
      },
      {
        id: 'VL-SHM-V3',
        description: 'Photogate period detection (5 recorded periods, declared damping c = 0.05 N s/m) against the damped analytic period.',
        reference: 'T_damped = T0 / sqrt(1 - zeta^2) = 0.9934899 s; T0 = 0.9934588 s',
        tolerance: '0.5 % relative',
        status: 'passed',
        evidence: '2026-12-23 automated test: mean measured T = 0.99340 s, relative difference 9.05e-5 (includes photogate noise and quantisation; run at 120 Hz render rate only).',
      },
      {
        id: 'VL-SHM-V4',
        description: 'Spring constant derived from the measured period k = 4 pi^2 m / T^2 against the declared k = 20 N/m (m assumed exact).',
        reference: 'k = 20 N/m (declared parameter)',
        tolerance: '1 % relative',
        status: 'passed',
        evidence: '2026-12-23 automated test: relative difference 1.18e-4; the reported uncertainty comes from timing only.',
      },
    ],
    limitations: [
      'Only the numerical/reference cases above were executed. No physical spring, photogate or webcam was used.',
      'Render-rate independence of the full experiment was tested at the orchestrator level (30 fps vs 144 fps), not in the 3D scene on target hardware.',
      'No usability test with seated or standing users has been done.',
    ],
    remainingVerification: [
      'Run the experiment on Windows 10/11 and macOS arm64 (WebView) and record frame rate and memory.',
      'Usability check: complete the procedure with keyboard/mouse and, when available, with tracking.',
      'Independent review of the validation record by a subject teacher.',
    ],
  },
};

export default packageShm;
