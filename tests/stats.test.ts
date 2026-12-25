import { describe, expect, it } from 'vitest';
import {
  combineRelative,
  estimateEquivalenceVolume,
  focalLengthFromLensFit,
  linearRegression,
  mean,
  meanInterval,
  sampleStd,
  springConstantFromT2VsMass,
  standardError,
  steepestPoint,
  uncertaintyOfReciprocal,
} from '../src/analysis/stats';

describe('descriptive statistics', () => {
  it('mean, sample standard deviation, standard error', () => {
    const v = [2, 4, 4, 4, 5, 5, 7, 9];
    expect(mean(v)).toBeCloseTo(5, 12);
    expect(sampleStd(v)).toBeCloseTo(Math.sqrt(32 / 7), 12);
    expect(standardError(v)).toBeCloseTo(Math.sqrt(32 / 7) / Math.sqrt(8), 12);
    expect(sampleStd([1])).toBeNaN();
  });

  it('mean interval from raw timestamps', () => {
    const r = meanInterval([0.5, 1.0, 1.5, 2.0]);
    expect(r.mean).toBeCloseTo(0.5, 12);
    expect(r.std).toBeCloseTo(0, 12);
    expect(r.n).toBe(3);
    // Intervals are 1.0, 1.1, 0.9 -> mean 1.0, sample std 0.1.
    const noisy = meanInterval([0, 1, 2.1, 3.0]);
    expect(noisy.mean).toBeCloseTo(1.0, 12);
    expect(noisy.std).toBeCloseTo(0.1, 12);
  });
});

describe('ordinary least squares', () => {
  it('recovers an exact line', () => {
    const fit = linearRegression([0, 1, 2, 3], [1, 3, 5, 7]);
    expect(fit.slope).toBeCloseTo(2, 12);
    expect(fit.intercept).toBeCloseTo(1, 12);
    expect(fit.r2).toBeCloseTo(1, 12);
    expect(fit.slopeStdError).toBeCloseTo(0, 12);
  });

  it('matches textbook values for a noisy data set', () => {
    const fit = linearRegression([0, 1, 2, 3], [1.1, 2.9, 5.2, 6.8]);
    expect(fit.slope).toBeCloseTo(1.94, 12);
    expect(fit.intercept).toBeCloseTo(1.09, 12);
    expect(fit.slopeStdError).toBeCloseTo(Math.sqrt(0.041 / 5), 12);
    expect(fit.interceptStdError).toBeCloseTo(Math.sqrt(0.041 * (0.25 + 2.25 / 5)), 12);
    expect(fit.covariance).toBeCloseTo((-1.5 * 0.041) / 5, 12);
    expect(fit.r2).toBeCloseTo(1 - 0.082 / 18.9, 12);
  });

  it('rejects degenerate input', () => {
    expect(() => linearRegression([0, 0, 0], [1, 2, 3])).toThrow();
    expect(() => linearRegression([0, 1], [1, 2])).toThrow();
    expect(() => linearRegression([0, 1, 2], [1, 2])).toThrow();
  });
});

describe('uncertainty propagation', () => {
  it('reciprocal: q = c / p', () => {
    const r = uncertaintyOfReciprocal(2, 0.1, 1);
    expect(r.value).toBeCloseTo(0.5, 12);
    expect(r.standardUncertainty).toBeCloseTo(0.025, 12);
  });

  it('spring constant from T^2 vs m fit', () => {
    const fit = { ...linearRegression([0, 1, 2, 3], [1, 1, 1, 1]) };
    fit.slope = 0.1;
    fit.slopeStdError = 0.002;
    const r = springConstantFromT2VsMass(fit);
    expect(r.value).toBeCloseTo((4 * Math.PI * Math.PI) / 0.1, 9);
    expect(r.standardUncertainty).toBeCloseTo(((4 * Math.PI * Math.PI) / 0.01) * 0.002, 9);
  });

  it('focal length from the intercept of 1/di vs 1/do', () => {
    const r = focalLengthFromLensFit({ slope: -1, intercept: 10, slopeStdError: 0, interceptStdError: 0.2, covariance: 0, r2: 1, n: 5 });
    expect(r.value).toBeCloseTo(0.1, 12);
    expect(r.standardUncertainty).toBeCloseTo(0.002, 12);
  });

  it('relative uncertainties of a product add in quadrature', () => {
    expect(combineRelative([0.03, 0.04])).toBeCloseTo(0.05, 12);
  });
});

describe('titration curve analysis', () => {
  it('finds the steepest point and its spacing', () => {
    const volumes = [20, 22, 24, 25, 26, 28, 30];
    const pHs = [3.0, 3.5, 4.9, 7.0, 9.0, 10.5, 11.0];
    // slopes: (4.9-3.5)/4=0.35, (7-3.5)/4? central at 24: (7.0-3.5)/(25-22)=1.1667, at 25: (9.0-4.9)/(26-24)=2.05, at 26: (10.5-7.0)/(28-25)=1.1667, at 28: 0.25
    const steep = steepestPoint(volumes, pHs);
    expect(steep.volume).toBe(25);
    expect(steep.slope).toBeCloseTo(2.05, 12);
    const eq = estimateEquivalenceVolume(volumes, pHs);
    expect(eq.volume).toBe(25);
    expect(eq.step).toBe(1);
    expect(eq.atEdge).toBe(false);
    // Steepest point at the end of the recorded range is flagged as an edge estimate.
    expect(estimateEquivalenceVolume([20, 22, 24, 26], [3, 3.5, 4, 4.5]).atEdge).toBe(true);
  });
});
