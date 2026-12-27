import type { ExperimentPackage } from './types';
import { burette, phMeter } from '../instruments/catalog';

const theoryMd = `# Acid-Base Titration (Strong and Weak Monoprotic Acids)

## The model

A monoprotic acid HA (concentration Ca, volume Va) is titrated with a strong
base NaOH (concentration Cb). After adding a volume Vb of titrant the total
volume is V = Va + Vb, and

    C_A = Ca Va / V        [Na+] = Cb Vb / V.

The acid dissociates with constant Ka = 10^(-pKa). The fraction dissociated is

    alpha = Ka / (Ka + [H+]).

Electroneutrality of the solution requires

    [Na+] + [H+] = [OH-] + alpha C_A,        [OH-] = Kw / [H+],  Kw = 1.0e-14 at 25 C.

This equation is solved for [H+] numerically (bisection on pH in [0, 14]), and
pH = -log10([H+]). For a strong acid (HCl), Ka is very large: the code models
this with pKa = -2, which gives alpha = 1 over the whole pH range.

## Features to check

- **Strong acid:** pH before equivalence follows the remaining excess acid;
  pH jumps sharply through 7 at the equivalence volume V_eq = Ca Va / Cb.
- **Weak acid:** before equivalence the solution is a buffer. At
  half-equivalence (Vb = V_eq / 2) pH = pKa. At equivalence the salt
  hydrolyses, so pH > 7: pH = 1/2 (pKw + pKa + log C_salt).
- **Indicator:** phenolphthalein is colourless below about pH 8.2 and pink
  above about 10. The model shows its basic fraction
  1 / (1 + 10^(9.1 - pH)), a two-state approximation.

## Measurement

Titrant is delivered from a burette while the stopcock is open (flow
proportional to the opening). At chosen points stop the flow, read the burette
(volume delivered) and the pH meter, and record both. The equivalence volume is
estimated from the steepest point of the measured pH curve.

## Assumptions and limits

- Ideal dilute solution: activities are replaced by concentrations; no
  activity coefficients. This matters most at high ionic strength and is a
  declared limitation of the model.
- Constant Kw at 25 C; no temperature effects or electrode dynamics.
- Only monoprotic acids; polyprotic systems (e.g. H3PO4) are not modelled.
- Stopcock flow is constant when open; drain time after closing is not modelled.
`;

const procedureMd = `# Procedure

1. Keep the experiment paused. In **Apparatus**, check Ca = 0.1 mol/L, Va = 25 mL, Cb = 0.1 mol/L and pKa = -2 (strong acid, HCl).
2. Record the first point at V = 0: select **Take volume + pH reading**.
3. Start the simulation and open the stopcock fully (trigger or the stopcock slider). Watch the burette: close the stopcock after roughly 5 mL have been delivered.
4. Stop and take a reading pair. Repeat in steps of about 5 mL until near 20 mL, then use smaller steps (about 1 mL, then 0.5 mL) between 20 and 30 mL.
5. Open **Data**. The analysis reports the equivalence volume from the steepest point of the pH curve, the expected equivalence volume Ca Va / Cb, and the first measured pH. Plot pH against added volume.
6. Change pKa to 4.76 (acetic acid), reset, and repeat a few points near the half-equivalence and equivalence volumes to see the buffer region and the higher equivalence pH.
7. Export the report.
`;

const packageTitration: ExperimentPackage = {
  manifest: {
    id: 'org.openlab3d.experiments.chemistry.acid-base-titration',
    version: '0.1.0',
    type: 'experiment',
    name: 'Acid-Base Titration',
    licence: 'CC-BY-SA-4.0',
    dependencies: [burette.id, phMeter.id],
    builtIn: true,
    solverId: 'org.openlab3d.solvers.acid-base-titration',
    instruments: [burette.id, phMeter.id],
    scene: 'titration',
  },
  definition: {
    schemaVersion: '0.1',
    id: 'org.openlab3d.experiments.chemistry.acid-base-titration',
    name: { en: 'Acid-Base Titration' },
    version: '0.1.0',
    discipline: ['chemistry'],
    category: 'common',
    academicLevels: ['high-school', 'undergraduate'],
    licence: 'CC-BY-SA-4.0',
    authors: ['OpenLab 3D contributors'],
    language: ['en'],
    estimatedDurationMinutes: 35,
    learningObjectives: [
      'Write the charge-balance equation for a monoprotic acid titrated by a strong base.',
      'Explain the shape of the pH curve for a strong acid and for a weak acid.',
      'Estimate the equivalence volume from a measured pH curve and compare it with Ca Va / Cb.',
      'Explain why phenolphthalein is suitable for a weak-acid/strong-base titration but methyl orange is not.',
    ],
    prerequisites: ['molar concentration', 'acid dissociation constant Ka and pKa', 'pH and Kw', 'moles = concentration x volume'],
    theoryPath: 'theory.md',
    procedure: [
      {
        id: 'step-1',
        title: 'Check the solutions',
        text: 'Keep paused. Confirm Ca, Va, Cb and pKa (strong acid: -2).',
        requiredActions: ['check parameters'],
        expectedObservations: ['Flask contains 25 mL of 0.1 mol/L acid; burette contains 0.1 mol/L NaOH.'],
      },
      {
        id: 'step-2',
        title: 'Record the initial point',
        text: 'Take a volume + pH reading before opening the stopcock.',
        requiredActions: ['take reading pair'],
        expectedObservations: ['pH meter reads about 1.00 for the strong acid.'],
      },
      {
        id: 'step-3',
        title: 'Deliver titrant in steps',
        text: 'Start, open the stopcock, and close it after a few millilitres. Stop the clock and take a reading pair. Use smaller steps near the end point.',
        requiredActions: ['open stopcock', 'close stopcock', 'pause', 'take reading pair'],
        expectedObservations: ['pH changes slowly at first, then jumps sharply near 25 mL, then levels off above pH 11.'],
      },
      {
        id: 'step-4',
        title: 'Analyse the curve',
        text: 'Open Data: read the equivalence estimate from the steepest point and compare it with Ca Va / Cb.',
        requiredActions: ['open Data tab'],
        expectedObservations: ['Steepest point near 25 mL; expected 25.0 mL.'],
      },
    ],
    apparatus: [
      '50 mL burette filled with NaOH solution',
      'Conical flask with 25 mL acid and phenolphthalein indicator',
      'Stopcock with continuous opening',
      'pH meter with electrode in the flask',
    ],
    instruments: [burette.id, phMeter.id],
    solverDependencies: [{ id: 'org.openlab3d.solvers.acid-base-titration', versionRange: '>=1.0.0 <2.0.0', tier: 'core' }],
    governingEquations: [
      {
        id: 'tit-charge',
        name: 'Charge balance',
        expression: '[Na+] + [H+] = Kw/[H+] + Ca Va / V * Ka / (Ka + [H+])',
        variables: {
          '[Na+]': 'Cb Vb / V [mol/L]',
          'V': 'Va + Vb [mL]',
          'Ka': '10^(-pKa) [mol/L]',
          'Kw': '1.0e-14 [mol^2/L^2] at 25 C',
        },
        assumptions: ['ideal solution, activities = concentrations', 'monoprotic acid', '25 C'],
      },
      {
        id: 'tit-eq',
        name: 'Equivalence volume',
        expression: 'V_eq = Ca Va / Cb',
        variables: { 'V_eq': 'equivalence volume of titrant [mL]' },
        assumptions: ['monoprotic acid and strong base, 1:1 stoichiometry'],
      },
      {
        id: 'tit-indicator',
        name: 'Indicator basic fraction (phenolphthalein, two-state approximation)',
        expression: 'f = 1 / (1 + 10^(9.1 - pH))',
        variables: { f: 'fraction in the pink form [1]' },
        assumptions: ['two-state indicator with pKa 9.1', 'colour is a visual aid, not a measured quantity'],
      },
    ],
    assumptions: [
      'Ideal dilute solution: activity coefficients are neglected (activities equal concentrations).',
      'Temperature is 25 C and Kw = 1.0e-14 throughout.',
      'Only the acid dissociation and water autoionisation equilibria are included.',
      'Stopcock flow is proportional to the opening; the delivered volume is integrated at the fixed simulation step.',
    ],
    limitations: [
      'Activity effects at higher ionic strength are not modelled, so absolute pH values are approximate beyond about 0.1 mol/L.',
      'Polyprotic acids, buffer preparation from salts, and carbonate absorption from air are not modelled.',
      'The burette reading is recorded directly (no meniscus/parallax procedure); drop-by-drop delivery below one simulation step is not modelled.',
      'Indicator colour is a two-state approximation.',
    ],
    initialConditions: { acid: 'Ca = 0.1 mol/L, Va = 25 mL, pKa = -2 (strong acid)', titrant: 'Cb = 0.1 mol/L NaOH, stopcock closed (V=0)' },
    parameters: {
      acidConcentration: 'Ca 0.01 to 1 mol/L, default 0.1',
      acidVolume: 'Va 5 to 100 mL, default 25',
      titrantConcentration: 'Cb 0.01 to 1 mol/L, default 0.1',
      pKa: 'Acid pKa -2 to 12, default -2 (strong acid; use 4.76 for acetic acid)',
      maxFlow: 'Flow with stopcock fully open, 0.1 to 5 mL/s, default 1',
    },
    measurementModel: 'Burette (resolution 0.01 mL, reading and tolerance uncertainty) for delivered volume; pH meter (resolution 0.01 pH, noise, calibration uncertainty).',
    analysisMethods: [
      'Equivalence volume from the steepest point of the measured pH curve (central differences)',
      'Expected equivalence volume Ca Va / Cb (assumed parameters)',
      'First measured pH at V = 0',
    ],
    simulation: { dtDefault: 1 / 120, maxSimSeconds: 3600, seedPolicy: 'recorded' },
    compatibility: { appVersionRange: '>=0.1.0 <0.2.0', platforms: ['web-build', 'windows-x64*', 'macos-arm64*'] },
    validationRef: 'validation/validation-record.json',
    validationStatus: 'experimental',
    references: [
      { title: 'Atkins, de Paula, Physical Chemistry, acid-base equilibria chapters', source: 'textbook (charge balance and titration curves)' },
      { title: 'Harris, Quantitative Chemical Analysis, Ch. 12 (Acid-Base Titrations)', source: 'textbook' },
      { title: 'IUPAC Recommendations: Measurement of pH (2002), Pure Appl. Chem. 74, 2169', source: 'https://doi.org/10.1351/pac200274112169' },
      { title: 'NIST Standard Reference Database 46 / standard buffer values (for pH calibration context)', source: 'https://www.nist.gov/srm' },
    ],
  },
  theoryMd,
  procedureMd,
  assessment: [
    {
      id: 'q1',
      type: 'calculation',
      question: '25.0 mL of 0.100 mol/L HCl is titrated with 0.100 mol/L NaOH. What volume of NaOH is needed to reach equivalence, and what is the pH at that point?',
      answer: 'Moles of acid = 0.0250 L x 0.100 mol/L = 2.50 mmol. NaOH is 1:1, so V = 2.50 mmol / 0.100 mol/L = 25.0 mL. At equivalence the solution is NaCl in water, so pH = 7.00 at 25 C.',
      marks: 3,
    },
    {
      id: 'q2',
      type: 'conceptual',
      question: 'Why does the titration curve of a weak acid rise more gradually before equivalence and reach a smaller jump at equivalence than that of a strong acid?',
      answer: 'Before equivalence the weak acid and its conjugate base form a buffer that resists pH change. At equivalence the conjugate base hydrolyses (A- + H2O <-> HA + OH-), so the solution is basic (pH > 7) and the pH jump is smaller and later.',
      marks: 3,
    },
    {
      id: 'q3',
      type: 'viva',
      question: 'At half-equivalence in the acetic acid titration (pKa 4.76), what is the pH, and why?',
      answer: 'pH = pKa = 4.76. At half-equivalence [HA] = [A-], and the Henderson-Hasselbalch relation gives pH = pKa + log([A-]/[HA]) = pKa. The simulation gives 4.76 within 0.01 pH.',
      marks: 3,
    },
    {
      id: 'q4',
      type: 'practical',
      question: 'Why is the steepest-point estimate of the equivalence volume uncertain by roughly half the titration step near the end point?',
      answer: 'The steepest point can only be placed on the volumes that were actually measured; if the end point lies between two stops, the curvature of d(pH)/dV spreads the maximum over neighbouring points. With 0.5 mL steps and points equally spaced around 25 mL, the estimate can be accurate to the grid spacing, and the rectangular uncertainty from a +/- step/2 interval is step/(2 sqrt(3)). Smaller steps near the end point reduce this uncertainty.',
      marks: 4,
    },
  ],
  validation: {
    experimentId: 'org.openlab3d.experiments.chemistry.acid-base-titration',
    experimentVersion: '0.1.0',
    status: 'experimental',
    verifiedOn: '2026-12-23',
    verifiedBy: 'Automated validation tests (tests/validation.test.ts) on the Linux development container, Node 24',
    solverId: 'org.openlab3d.solvers.acid-base-titration',
    solverVersion: '1.0.0',
    cases: [
      {
        id: 'VL-TIT-V1',
        description: 'Strong acid (Ca = Cb = 0.1 mol/L, Va = 25 mL): pH at 0, 12.5, 25 and 35 mL against analytic values 1.000, 1.4771, 7.000, 12.2218.',
        reference: 'Analytic charge-balance values: excess acid/base concentration, pH = 7 at equivalence',
        tolerance: '0.01 pH',
        status: 'passed',
        evidence: '2026-12-23 automated test: largest difference 4.34e-4 pH.',
      },
      {
        id: 'VL-TIT-V2',
        description: 'Weak acid (pKa 4.76): pH at 0, 12.5 (half-equivalence) and 25 mL (equivalence) against analytic values 2.88, 4.76, 8.73.',
        reference: 'Analytic: pH = 0.5(pKa - log Ca); pH = pKa at half-equivalence; pH = 0.5(pKw + pKa + log C_salt) at equivalence',
        tolerance: '0.02 pH',
        status: 'passed',
        evidence: '2026-12-23 automated test: largest difference 2.86e-3 pH.',
      },
      {
        id: 'VL-TIT-V3',
        description: 'Full burette + pH meter chain: 0.5 mL steps from 20.0 to 30.0 mL, steepest-point equivalence estimate against 25.0 mL.',
        reference: 'V_eq = Ca Va / Cb = 25.0 mL',
        tolerance: 'Within one 0.5 mL grid step',
        status: 'passed',
        evidence: '2026-12-23 automated test: V_eq = 25.000 mL ± 0.144 mL (rectangular uncertainty from the 0.5 mL step); grid alignment of the test places a measured point at 25.0 mL.',
      },
      {
        id: 'VL-TIT-V4',
        description: 'Stopcock flow integration and pH 1.0 mL beyond equivalence (26 mL).',
        reference: 'Delivered volume 26.0 mL; pH = 14 + log10(0.1 mmol / 51 mL) = 11.292',
        tolerance: '0.01 mL, 0.01 pH',
        status: 'passed',
        evidence: '2026-12-23 automated test: |pH - 11.292| = 1.1e-9; volume within 0.01 mL.',
      },
    ],
    limitations: [
      'Only the numerical/reference cases above were executed. No physical glassware, pH electrode or webcam was used.',
      'The validation checks the ideal-solution model; agreement with a real titration would be limited by activity effects that the model omits (declared limitation).',
      'No usability test with seated or standing users has been done.',
    ],
    remainingVerification: [
      'Run the experiment on Windows 10/11 and macOS arm64 (WebView) and record frame rate and memory.',
      'Usability check: complete the procedure with keyboard/mouse and, when available, with tracking.',
      'Independent review of the validation record by a chemistry teacher, including the declared ideal-solution limitation.',
    ],
  },
};

export default packageTitration;
