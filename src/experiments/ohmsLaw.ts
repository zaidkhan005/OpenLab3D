import type { ExperimentPackage } from './types';
import { ammeter, voltmeter } from '../instruments/catalog';

const theoryMd = `# Ohm's Law and Series/Parallel Resistor Circuits

## The model

For a resistor of resistance R the current I through it and the voltage V across
it are related by Ohm's law:

    V = R I        R = V / I.

A real source is not ideal. It has an electromotive force E and an internal
resistance r. When it delivers a current I, its terminal voltage falls to

    V_terminal = E - I r.

In the series configuration only R1 is connected across the terminals:

    I = E / (R1 + r)        V_R1 = I R1.

In the parallel configuration R1 and R2 are both connected across the terminals:

    R_eff = R1 R2 / (R1 + R2)        I = E / (R_eff + r)        V_R1 = I R_eff.

Each resistor carries I1 = V_R1 / R1 and I2 = V_R1 / R2, and I1 + I2 = I.

## Measurement

A digital voltmeter reads the voltage across R1 and a digital ammeter reads the
current through R1. Both are instrument models with resolution, calibration
uncertainty and random display noise. To test Ohm's law you change the source
EMF, record a pair of readings (V, I) at each setting, and fit V against I.
The slope of the best-fit line is the resistance R1; the intercept should be
close to zero.

## Assumptions and limits

- Resistors are lumped, constant resistances (no heating drift).
- Wires are ideal; the meters are ideal (no loading or burden voltage).
- The circuit is in DC steady state: no transients, inductance or capacitance.
- The source is modelled as EMF in series with a fixed internal resistance.
`;

const procedureMd = `# Procedure

1. In **Apparatus**, set the circuit mode to **series** and choose R1 (start with 10 ohm). Keep the internal resistance r = 0.5 ohm.
2. Set the source EMF to 2.0 V. Select **Take V, I reading** to record the voltmeter and ammeter values as one pair.
3. Repeat at EMF = 4, 6, 8 and 10 V. Check the Data tab: the fit of V against I gives the resistance with its standard error and r^2.
4. Compare the fitted resistance with the declared R1. The intercept should be consistent with zero.
5. Switch the circuit to **parallel** (R2 = 10 ohm). Take new pairs. The fitted resistance of R1 stays the same, while the total current from the source increases because the effective external resistance is now R1 || R2.
6. Export the report.
`;

const packageOhm: ExperimentPackage = {
  manifest: {
    id: 'org.openlab3d.experiments.physics.ohms-law',
    version: '0.1.0',
    type: 'experiment',
    name: 'Ohm\'s Law and Series/Parallel Circuits',
    licence: 'CC-BY-SA-4.0',
    dependencies: [voltmeter.id, ammeter.id],
    builtIn: true,
    solverId: 'org.openlab3d.solvers.dc-circuits',
    instruments: [voltmeter.id, ammeter.id],
    scene: 'circuit',
  },
  definition: {
    schemaVersion: '0.1',
    id: 'org.openlab3d.experiments.physics.ohms-law',
    name: { en: 'Ohm\'s Law and Series/Parallel Circuits' },
    version: '0.1.0',
    discipline: ['physics'],
    category: 'common',
    academicLevels: ['high-school', 'undergraduate'],
    licence: 'CC-BY-SA-4.0',
    authors: ['OpenLab 3D contributors'],
    language: ['en'],
    estimatedDurationMinutes: 25,
    learningObjectives: [
      'State Ohm\'s law and use it to calculate current, voltage and resistance in DC circuits.',
      'Explain why the terminal voltage of a real source falls as the current increases.',
      'Determine a resistance from a V-I graph with a linear fit and compare it with the declared value.',
      'Calculate the effective resistance and current distribution for two resistors in parallel.',
    ],
    prerequisites: ['electric current and voltage', 'series and parallel connections', 'graph plotting'],
    theoryPath: 'theory.md',
    procedure: [
      {
        id: 'step-1',
        title: 'Set up the series circuit',
        text: 'Check the mode switch is in series, R1 = 10 ohm, internal resistance 0.5 ohm and source EMF 2.0 V.',
        requiredActions: ['set parameters'],
        expectedObservations: ['Ammeter and voltmeter show non-zero readings; the resistor warms only in a qualitative sense (not modelled).'],
      },
      {
        id: 'step-2',
        title: 'Record V-I pairs',
        text: 'Take a V, I reading at each source EMF: 2, 4, 6, 8 and 10 V.',
        requiredActions: ['take 5 reading pairs'],
        expectedObservations: ['Voltage grows in proportion to current.'],
      },
      {
        id: 'step-3',
        title: 'Fit V against I',
        text: 'Open Data. Read the slope (resistance) with its standard error, the intercept and r^2.',
        requiredActions: ['open Data tab'],
        expectedObservations: ['Slope close to R1 = 10 ohm; intercept consistent with 0 V; r^2 close to 1.'],
      },
      {
        id: 'step-4',
        title: 'Repeat in parallel mode',
        text: 'Switch to parallel mode with R2 = 10 ohm and take five more pairs at the same EMF values.',
        requiredActions: ['switch to parallel', 'take 5 reading pairs'],
        expectedObservations: ['Current through R1 is unchanged for a given EMF; total source current is larger.'],
      },
    ],
    apparatus: [
      'Bench power supply (EMF and internal resistance shown)',
      'Resistor board with R1 and R2 (parallel switch)',
      'Digital voltmeter across R1',
      'Digital ammeter in series with R1',
    ],
    instruments: [voltmeter.id, ammeter.id],
    solverDependencies: [{ id: 'org.openlab3d.solvers.dc-circuits', versionRange: '>=1.0.0 <2.0.0', tier: 'core' }],
    governingEquations: [
      {
        id: 'ohm',
        name: 'Ohm\'s law',
        expression: 'V = R I',
        variables: { V: 'voltage [V]', R: 'resistance [ohm]', I: 'current [A]' },
        assumptions: ['constant resistance', 'DC steady state'],
      },
      {
        id: 'source',
        name: 'Real source terminal voltage',
        expression: 'V_terminal = E - I r',
        variables: { E: 'electromotive force [V]', r: 'internal resistance [ohm]' },
        assumptions: ['fixed E and r'],
      },
      {
        id: 'parallel',
        name: 'Parallel resistors',
        expression: 'R_eff = R1 R2 / (R1 + R2)',
        variables: { R_eff: 'effective resistance [ohm]' },
        assumptions: ['two lumped resistors'],
      },
    ],
    assumptions: [
      'Resistors have constant resistance (no temperature coefficient modelled).',
      'Meters are ideal: the voltmeter has infinite resistance and the ammeter zero resistance.',
      'Wires and contacts have zero resistance.',
      'The source is an ideal EMF in series with a constant internal resistance.',
    ],
    limitations: [
      'No heating, fuse behaviour, or component tolerances.',
      'No AC, inductance or capacitance.',
      'Component bodies are simple visual models; the resistor colour code is illustrative only.',
    ],
    initialConditions: { emf: 'E = 6 V, r = 0.5 ohm, R1 = 10 ohm, R2 = 10 ohm, series mode' },
    parameters: {
      emf: 'Source EMF 0 to 12 V, default 6 V',
      internalResistance: 'Internal resistance 0 to 5 ohm, default 0.5 ohm',
      r1: 'Resistance R1 1 to 100 ohm, default 10 ohm',
      r2: 'Resistance R2 1 to 100 ohm, default 10 ohm',
      parallel: 'Circuit mode: 0 series (R1 only), 1 parallel (R1 || R2)',
    },
    measurementModel: 'Digital voltmeter (0.01 V resolution, noise, calibration uncertainty) and digital ammeter (0.001 A resolution, noise, calibration uncertainty).',
    analysisMethods: [
      'Ordinary least-squares fit of V against I: slope = R with standard error, intercept, r^2',
      'Comparison with declared R1 / R_eff (assumed, not independent)',
    ],
    simulation: { dtDefault: 1 / 120, maxSimSeconds: 60, seedPolicy: 'recorded' },
    compatibility: { appVersionRange: '>=0.1.0 <0.2.0', platforms: ['web-build', 'windows-x64*', 'macos-arm64*'] },
    validationRef: 'validation/validation-record.json',
    validationStatus: 'experimental',
    references: [
      { title: 'Halliday, Resnick, Walker, Fundamentals of Physics, 10th ed., Ch. 26-27 (Current, Circuits)', source: 'textbook' },
      { title: 'OpenStax University Physics Vol. 2, Ch. 9-10 (Current, Resistance, DC Circuits)', source: 'https://openstax.org/books/university-physics-volume-2/pages/9-introduction' },
      { title: 'BIPM SI Brochure, 9th ed. (definitions of the volt and ampere)', source: 'https://www.bipm.org/en/publications/si-brochure' },
    ],
  },
  theoryMd,
  procedureMd,
  assessment: [
    {
      id: 'q1',
      type: 'conceptual',
      question: 'A real battery has EMF 6.0 V and internal resistance 0.5 ohm. Why does the voltage across a 10 ohm resistor read less than 6.0 V?',
      answer: 'The current through the battery is I = E/(R + r) = 6/10.5 = 0.571 A. Inside the battery a voltage I r = 0.286 V is lost, so the terminal voltage is 6.0 - 0.286 = 5.71 V.',
      marks: 3,
    },
    {
      id: 'q2',
      type: 'calculation',
      question: 'Two 10 ohm resistors are connected in parallel across a 5.0 V source of negligible internal resistance. Find the effective resistance and the total current.',
      answer: 'R_eff = (10 x 10)/(10 + 10) = 5 ohm. Total current I = V/R_eff = 5/5 = 1.0 A, split equally: 0.5 A in each resistor.',
      marks: 3,
    },
    {
      id: 'q3',
      type: 'viva',
      question: 'In the V-I graph the intercept should be zero. Why might a real measurement show a small non-zero intercept?',
      answer: 'Voltage and current readings have calibration offsets and random display noise, so the fitted line does not pass exactly through the origin. A systematic offset in a meter (or a thermoelectric EMF in the circuit) would also shift the intercept. The size of the intercept should be compared with its standard error.',
      marks: 3,
    },
    {
      id: 'q4',
      type: 'practical',
      question: 'Why is it important to vary the source EMF over a wide range when fitting R from V and I?',
      answer: 'A wider range of current gives more leverage on the slope and reduces the relative effect of the fixed meter resolution and noise, so the standard error of the fitted resistance is smaller. It also makes curvature (non-ohmic behaviour, not modelled here) easier to detect.',
      marks: 2,
    },
  ],
  validation: {
    experimentId: 'org.openlab3d.experiments.physics.ohms-law',
    experimentVersion: '0.1.0',
    status: 'experimental',
    verifiedOn: '2026-12-23',
    verifiedBy: 'Automated validation tests (tests/validation.test.ts) on the Linux development container, Node 24',
    solverId: 'org.openlab3d.solvers.dc-circuits',
    solverVersion: '1.0.0',
    cases: [
      {
        id: 'VL-OHM-V1',
        description: 'Series circuit (E = 6 V, r = 0.5 ohm, R1 = 10 ohm): source current against 6/10.5 A.',
        reference: 'I = E / (R1 + r) = 0.5714286 A',
        tolerance: '1e-12 A',
        status: 'passed',
        evidence: '2026-12-23 automated test: absolute difference 0 A (exact double-precision arithmetic).',
      },
      {
        id: 'VL-OHM-V2',
        description: 'Parallel circuit (R1 = R2 = 10 ohm): R_eff = 5 ohm and I1 + I2 = I.',
        reference: 'R_eff = 5 ohm; Kirchhoff current sum',
        tolerance: '1e-12',
        status: 'passed',
        evidence: '2026-12-23 automated test: |I1 + I2 - I| = 0 A.',
      },
      {
        id: 'VL-OHM-V3',
        description: 'Meter-reading chain (EMF 2 to 10 V in 2 V steps) with regression of V against I, tested for five seeds (21-25).',
        reference: 'R1 = 10 ohm (declared)',
        tolerance: '0.15 ohm for every seed',
        status: 'passed',
        evidence: '2026-12-23 automated test: R_fit = 9.990, 9.974, 10.000, 9.984, 9.963 ohm for seeds 21-25; worst difference 3.67e-2 ohm. Seed 21 reported 9.990 ± 0.020 ohm (1 standard error).',
      },
      {
        id: 'VL-OHM-V4',
        description: 'Same chain in parallel mode (R1 = R2 = 10 ohm, current through R1), tested for three seeds (22-24).',
        reference: 'R1 = 10 ohm (declared)',
        tolerance: '0.15 ohm for every seed',
        status: 'passed',
        evidence: '2026-12-23 automated test: worst difference 3.85e-2 ohm over seeds 22-24.',
      },
    ],
    limitations: [
      'Only the numerical/reference cases above were executed. No physical meters, power supply or webcam were used.',
      'No temperature, tolerance or non-ohmic behaviour is modelled; a test against a real resistor would not test those effects because they are absent by design.',
      'No usability test with seated or standing users has been done.',
    ],
    remainingVerification: [
      'Run the experiment on Windows 10/11 and macOS arm64 (WebView) and record frame rate and memory.',
      'Usability check: complete the procedure with keyboard/mouse and, when available, with tracking.',
      'Independent review of the validation record by a subject teacher.',
    ],
  },
};

export default packageOhm;
