import type { ExperimentPackage } from './types';
import { metreRuler } from '../instruments/catalog';

const theoryMd = `# Refraction and Thin Lenses

## Refraction (Snell's law)

When a ray passes from a medium of refractive index n1 into a medium of index
n2, the angle to the normal changes according to

    n1 sin(theta1) = n2 sin(theta2).

If n1 > n2, there is a largest angle of incidence for which the ray can leave
the medium: the critical angle

    sin(theta_c) = n2 / n1.

Beyond it, total internal reflection occurs and no refracted ray exists.

## Thin converging lens

For a thin lens of focal length f, object distance do and image distance di
(real-is-positive convention for distances):

    1/f = 1/do + 1/di        =>        di = do f / (do - f).

The transverse magnification is m = -di / do, so the image height is hi = m ho.
A negative m means an inverted image. When do > f the image is real and
inverted (it can be shown on a screen). When do < f the image is virtual,
upright and magnified.

## Finding f from measurements

Dividing the lens equation by di gives

    1/di = -1/do + 1/f.

So a plot of 1/di against 1/do should be a straight line with slope -1 and
intercept 1/f. In this experiment you measure do and di with a metre ruler for
several lens positions, fit the line, and obtain f = 1/intercept with the
standard error of the intercept propagated to f.

## Assumptions and limits

- Paraxial (thin-lens) approximation; spherical aberration and lens thickness
  are neglected.
- The object is a small illuminated arrow; its brightness and the image
  brightness are not modelled.
- Virtual images (do < f) cannot be located on a screen; the ruler reading for
  a virtual image is not meaningful in this bench setup, so only real-image
  configurations are used for the fit.
- Snell's law is computed for a single interface; dispersion (n depends on
  wavelength) is not modelled.
`;

const procedureMd = `# Procedure

1. Keep paused. In **Apparatus**, set the focal length f = 0.10 m and object height 0.04 m. The lens is at 0.50 m on the optical bench; the object position is shown on the bench.
2. Set object distance do = 0.15 m. Select **Take do, di reading** to record both distances with the metre ruler.
3. Repeat for do = 0.20, 0.30, 0.40 and 0.60 m. The screen moves to the calculated image position on the bench; the virtual-image case (do < f) is shown but marked as not measurable on the screen.
4. Open **Data**: the fit of 1/di against 1/do gives slope (theory -1) and f = 1/intercept with the standard error. Compare with the declared f = 0.10 m.
5. In the Refraction section of the Apparatus panel, vary n1, n2 and the angle of incidence. Record the refracted angle and critical angle from the Snell model; check total internal reflection for n1 = 1.5, n2 = 1.0 and angle above 41.8 deg.
6. Export the report.
`;

const packageOptics: ExperimentPackage = {
  manifest: {
    id: 'org.openlab3d.experiments.physics.refraction-thin-lens',
    version: '0.1.0',
    type: 'experiment',
    name: 'Refraction and Thin Lenses',
    licence: 'CC-BY-SA-4.0',
    dependencies: [metreRuler.id],
    builtIn: true,
    solverId: 'org.openlab3d.solvers.thin-lens',
    instruments: [metreRuler.id],
    scene: 'optics',
  },
  definition: {
    schemaVersion: '0.1',
    id: 'org.openlab3d.experiments.physics.refraction-thin-lens',
    name: { en: 'Refraction and Thin Lenses' },
    version: '0.1.0',
    discipline: ['physics'],
    category: 'common',
    academicLevels: ['high-school', 'undergraduate'],
    licence: 'CC-BY-SA-4.0',
    authors: ['OpenLab 3D contributors'],
    language: ['en'],
    estimatedDurationMinutes: 30,
    learningObjectives: [
      'Apply Snell\'s law to find the angle of refraction and the critical angle.',
      'Use the thin-lens equation to calculate image distance, magnification and image type.',
      'Determine the focal length of a converging lens from measurements of do and di using a linear fit.',
      'Explain the physical difference between real and virtual images in this setup.',
    ],
    prerequisites: ['refraction and refractive index', 'rays and normals', 'straight-line graphs'],
    theoryPath: 'theory.md',
    procedure: [
      {
        id: 'step-1',
        title: 'Set the lens',
        text: 'Set f = 0.10 m and check the optical bench with the lens at 0.50 m.',
        requiredActions: ['check parameters'],
        expectedObservations: ['Object arrow stands upright on the bench; screen is placed at the image position.'],
      },
      {
        id: 'step-2',
        title: 'Measure image distances',
        text: 'For do = 0.15, 0.20, 0.30, 0.40 and 0.60 m take a do, di reading with the metre ruler.',
        requiredActions: ['take 5 reading pairs'],
        expectedObservations: ['Image is real, inverted and smaller than the object for do > 2f; the image moves further from the lens as do approaches f.'],
      },
      {
        id: 'step-3',
        title: 'Fit 1/di against 1/do',
        text: 'Open Data: read the slope, the fitted focal length with its standard error, and r^2.',
        requiredActions: ['open Data tab'],
        expectedObservations: ['Slope close to -1; f close to 0.10 m.'],
      },
      {
        id: 'step-4',
        title: 'Explore refraction',
        text: 'Vary n1, n2 and the angle of incidence in Apparatus. Find the critical angle when n1 > n2.',
        requiredActions: ['change n1, n2, incidence angle'],
        expectedObservations: ['Refracted angle follows Snell\'s law; total internal reflection (no refracted ray) above the critical angle.'],
      },
    ],
    apparatus: [
      'Optical bench with metre scale',
      'Converging thin lens (f = 0.10 m)',
      'Illuminated object arrow',
      'Translucent screen',
      'Ray diagram for the refraction sub-model',
    ],
    instruments: [metreRuler.id],
    solverDependencies: [{ id: 'org.openlab3d.solvers.thin-lens', versionRange: '>=1.0.0 <2.0.0', tier: 'core' }],
    governingEquations: [
      {
        id: 'thin-lens',
        name: 'Thin lens equation',
        expression: '1/f = 1/do + 1/di',
        variables: { f: 'focal length [m]', do: 'object distance [m]', di: 'image distance [m]' },
        assumptions: ['thin lens', 'paraxial rays'],
      },
      {
        id: 'magnification',
        name: 'Magnification',
        expression: 'm = -di / do,  hi = m ho',
        variables: { m: 'magnification [1]', hi: 'image height [m]', ho: 'object height [m]' },
        assumptions: ['same conventions as above'],
      },
      {
        id: 'snell',
        name: 'Snell\'s law',
        expression: 'n1 sin(theta1) = n2 sin(theta2)',
        variables: { n1: 'index of medium 1 [1]', n2: 'index of medium 2 [1]', theta1: 'angle of incidence [deg]', theta2: 'angle of refraction [deg]' },
        assumptions: ['flat interface', 'single wavelength (no dispersion)'],
      },
      {
        id: 'critical',
        name: 'Critical angle',
        expression: 'theta_c = asin(n2 / n1)  for n1 > n2',
        variables: { theta_c: 'critical angle [deg]' },
        assumptions: ['n1 > n2'],
      },
    ],
    assumptions: [
      'Lens is thin and aberration-free (paraxial optics).',
      'The metre ruler is read at the object and image positions; parallax is not simulated.',
      'The screen is placed exactly at the calculated image position for real images.',
      'The refraction sub-model uses a flat interface and monochromatic light.',
    ],
    limitations: [
      'Virtual images (do < f) are not measurable on this bench; the experiment reports them as virtual.',
      'Lens thickness, spherical and chromatic aberration are not modelled.',
      'Image brightness and diffraction are not modelled.',
    ],
    initialConditions: { objectDistance: 'do = 0.30 m', focalLength: 'f = 0.10 m', objectHeight: 'ho = 0.04 m', refraction: 'n1 = 1.0, n2 = 1.5, angle 30 deg' },
    parameters: {
      objectDistance: 'do 0.05 to 2 m, default 0.30 m',
      focalLength: 'f 0.02 to 0.5 m, default 0.10 m',
      objectHeight: 'ho 0.005 to 0.2 m, default 0.04 m',
      n1: 'Index of the starting medium, 1 to 2.5, default 1.0',
      n2: 'Index of the second medium, 1 to 2.5, default 1.5',
      incidenceAngle: 'Angle of incidence 0 to 89 deg, default 30 deg',
    },
    measurementModel: 'Metre ruler (1 mm increments, half-division reading uncertainty, zero-end calibration uncertainty) for do and di.',
    analysisMethods: [
      'Ordinary least-squares fit of 1/di on 1/do; slope check against -1; f = 1/intercept with propagated standard error',
      'Direct Snell and critical-angle calculation (not fitted to data)',
    ],
    simulation: { dtDefault: 1 / 120, maxSimSeconds: 60, seedPolicy: 'recorded' },
    compatibility: { appVersionRange: '>=0.1.0 <0.2.0', platforms: ['web-build', 'windows-x64*', 'macos-arm64*'] },
    validationRef: 'validation/validation-record.json',
    validationStatus: 'experimental',
    references: [
      { title: 'Halliday, Resnick, Walker, Fundamentals of Physics, 10th ed., Ch. 34-35 (Images, Interference)', source: 'textbook' },
      { title: 'OpenStax University Physics Vol. 3, Ch. 2 (Geometric Optics and Image Formation)', source: 'https://openstax.org/books/university-physics-volume-3/pages/2-introduction' },
      { title: 'Hecht, Optics, 5th ed., Ch. 5-6', source: 'textbook' },
    ],
  },
  theoryMd,
  procedureMd,
  assessment: [
    {
      id: 'q1',
      type: 'calculation',
      question: 'An object is 0.30 m from a converging lens of focal length 0.10 m. Find the image distance and magnification, and describe the image.',
      answer: '1/di = 1/0.10 - 1/0.30 = 10 - 3.333 = 6.667 m^-1, so di = 0.15 m. m = -di/do = -0.5: the image is real, inverted and half the object height.',
      marks: 3,
    },
    {
      id: 'q2',
      type: 'conceptual',
      question: 'Why is an image virtual when the object is closer to the lens than its focal length?',
      answer: 'The refracted rays diverge after the lens; they only appear to come from a point on the same side of the lens as the object. No real rays pass through that point, so the image cannot be projected on a screen. The lens equation gives di < 0 in this case.',
      marks: 2,
    },
    {
      id: 'q3',
      type: 'calculation',
      question: 'Light passes from glass (n = 1.5) to air (n = 1.0). Find the critical angle.',
      answer: 'sin(theta_c) = n2/n1 = 1.0/1.5 = 0.6667, so theta_c = 41.8 deg. For larger angles of incidence the light is totally internally reflected.',
      marks: 2,
    },
    {
      id: 'q4',
      type: 'viva',
      question: 'Why do we fit 1/di against 1/do instead of di against do?',
      answer: 'The thin-lens equation is linear in the reciprocals: 1/di = -1/do + 1/f. A straight-line fit then gives f directly from the intercept and gives a simple check that the slope is -1, with standard errors from ordinary least squares.',
      marks: 3,
    },
  ],
  validation: {
    experimentId: 'org.openlab3d.experiments.physics.refraction-thin-lens',
    experimentVersion: '0.1.0',
    status: 'experimental',
    verifiedOn: '2026-12-23',
    verifiedBy: 'Automated validation tests (tests/validation.test.ts) on the Linux development container, Node 24',
    solverId: 'org.openlab3d.solvers.thin-lens',
    solverVersion: '1.0.0',
    cases: [
      {
        id: 'VL-OPT-V1',
        description: 'Thin-lens image distance, magnification and image height for five (do, f) cases against the analytic formula.',
        reference: 'di = 1/(1/f - 1/do); m = -di/do',
        tolerance: '1e-12',
        status: 'passed',
        evidence: '2026-12-23 automated test: largest difference 0 (exact double-precision arithmetic).',
      },
      {
        id: 'VL-OPT-V2',
        description: 'Snell refraction at n1 = 1.0, n2 = 1.5, angle 30 deg and critical angle at n1 = 1.5, n2 = 1.0.',
        reference: 'theta2 = 19.4712 deg; theta_c = 41.8103 deg',
        tolerance: '0.001 deg',
        status: 'passed',
        evidence: '2026-12-23 automated test: largest difference 2.06e-5 deg.',
      },
      {
        id: 'VL-OPT-V3',
        description: 'Ruler-reading chain and 1/di vs 1/do fit (do = 0.15, 0.20, 0.30, 0.40, 0.60 m; f = 0.10 m).',
        reference: 'f = 0.10 m; theoretical slope -1',
        tolerance: '0.005 m',
        status: 'passed',
        evidence: '2026-12-23 automated test: f_fit = 0.09990 m ± 0.000095 m (1 standard error of the intercept), difference 9.7e-5 m.',
      },
    ],
    limitations: [
      'Only the numerical/reference cases above were executed. No physical lens, bench, ruler or webcam was used.',
      'The refraction and lens models are independent Tier 0 formulas; the ray diagram in the 3D view is a visual aid, not a measurement.',
      'No usability test with seated or standing users has been done.',
    ],
    remainingVerification: [
      'Run the experiment on Windows 10/11 and macOS arm64 (WebView) and record frame rate and memory.',
      'Usability check: complete the procedure with keyboard/mouse and, when available, with tracking.',
      'Independent review of the validation record by a physics teacher.',
    ],
  },
};

export default packageOptics;
