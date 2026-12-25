import type { SolverModule } from './types';

/**
 * Geometrical optics: thin converging lens imaging and Snell's law refraction.
 *
 * Thin lens (real-is-positive sign convention for distances):
 *     1/f = 1/do + 1/di
 *     m = -di / do,   hi = m ho
 * Snell: n1 sin(theta1) = n2 sin(theta2)
 * Critical angle (n1 > n2): thetaC = asin(n2 / n1)
 * Assumptions: paraxial rays, thin lens, small-angle approximation for the
 * lens image (not for Snell), medium is non-dispersive.
 */

export const DEG = Math.PI / 180;

export function snellRefractedAngleDeg(n1: number, n2: number, theta1Deg: number): number {
  const sin2 = (n1 / n2) * Math.sin(theta1Deg * DEG);
  if (Math.abs(sin2) > 1) return Number.NaN; // total internal reflection
  return Math.asin(sin2) / DEG;
}

export function criticalAngleDeg(n1: number, n2: number): number {
  if (n1 <= n2) return Number.NaN;
  return Math.asin(n2 / n1) / DEG;
}

export const opticsSolver: SolverModule = {
  id: 'org.openlab3d.solvers.thin-lens',
  version: '1.0.0',
  name: 'Thin lens and Snell refraction',
  description: 'Thin converging lens imaging equations plus Snell refraction and critical angle. Tier 0 core model.',
  parameters: [
    { name: 'objectDistance', label: 'Object distance do', unit: 'm', min: 0.05, max: 2, step: 0.005, default: 0.3, description: 'Object distance from the lens' },
    { name: 'focalLength', label: 'Focal length f', unit: 'm', min: 0.02, max: 0.5, step: 0.005, default: 0.1, description: 'Focal length of the converging lens' },
    { name: 'objectHeight', label: 'Object height ho', unit: 'm', min: 0.005, max: 0.2, step: 0.005, default: 0.04, description: 'Object height' },
    { name: 'n1', label: 'Refractive index n1', unit: '1', min: 1, max: 2.5, step: 0.01, default: 1.0, description: 'Index of the medium the ray starts in' },
    { name: 'n2', label: 'Refractive index n2', unit: '1', min: 1, max: 2.5, step: 0.01, default: 1.5, description: 'Index of the medium the ray enters' },
    { name: 'incidenceAngle', label: 'Angle of incidence', unit: 'deg', min: 0, max: 89, step: 1, default: 30, description: 'Angle from the normal' },
  ],
  inputs: [],
  outputs: [
    { name: 'imageDistance', label: 'Image distance di', unit: 'm' },
    { name: 'magnification', label: 'Magnification m', unit: '1' },
    { name: 'imageHeight', label: 'Image height hi', unit: 'm' },
    { name: 'imageReal', label: 'Real image (1 = yes, 0 = virtual)', unit: '1' },
    { name: 'lensPower', label: 'Lens power P = 1/f', unit: 'D' },
    { name: 'refractedAngle', label: 'Angle of refraction', unit: 'deg' },
    { name: 'criticalAngle', label: 'Critical angle', unit: 'deg' },
  ],
  create(params) {
    let p = { ...params };
    const calc = (): Record<string, number> => {
      const { objectDistance: dO, focalLength: f, objectHeight: hO, n1, n2, incidenceAngle } = p;
      const invDi = 1 / f - 1 / dO;
      const atFocus = Math.abs(invDi) < 1e-12;
      const dI = atFocus ? Number.POSITIVE_INFINITY : 1 / invDi;
      const m = atFocus ? Number.NEGATIVE_INFINITY : -dI / dO;
      return {
        imageDistance: dI,
        magnification: m,
        imageHeight: m * hO,
        imageReal: dI > 0 ? 1 : 0,
        lensPower: 1 / f,
        refractedAngle: snellRefractedAngleDeg(n1, n2, incidenceAngle),
        criticalAngle: criticalAngleDeg(n1, n2),
      };
    };
    let outputs = calc();
    return {
      step() {
        outputs = calc();
      },
      setParams(next) {
        p = { ...p, ...next };
        outputs = calc();
      },
      getOutputs() {
        return { ...outputs };
      },
      snapshot() {
        return { ...outputs };
      },
      restore(s) {
        outputs = { ...(s as Record<string, number>) };
      },
      reset() {
        outputs = calc();
      },
    };
  },
};
