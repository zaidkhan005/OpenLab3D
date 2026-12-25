/**
 * Statistics, regression, and uncertainty propagation used by analysis steps.
 * All functions are pure and deterministic. Formulas are standard textbook
 * results (ordinary least squares; first-order propagation).
 */

export function mean(values: number[]): number {
  if (values.length === 0) throw new Error('mean: empty sample');
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Sample standard deviation (denominator n - 1). Returns NaN for n < 2. */
export function sampleStd(values: number[]): number {
  if (values.length < 2) return Number.NaN;
  const m = mean(values);
  const ss = values.reduce((sum, v) => sum + (v - m) * (v - m), 0);
  return Math.sqrt(ss / (values.length - 1));
}

/** Standard error of the mean (standard deviation / sqrt(n)). */
export function standardError(values: number[]): number {
  if (values.length < 2) return Number.NaN;
  return sampleStd(values) / Math.sqrt(values.length);
}

export interface LinearFit {
  slope: number;
  intercept: number;
  slopeStdError: number;
  interceptStdError: number;
  /** Covariance between slope and intercept estimates. */
  covariance: number;
  r2: number;
  n: number;
}

/** Ordinary least squares fit of y = slope * x + intercept. */
export function linearRegression(xs: number[], ys: number[]): LinearFit {
  const n = xs.length;
  if (n !== ys.length) throw new Error('linearRegression: x and y lengths differ');
  if (n < 3) throw new Error('linearRegression: need at least 3 points for uncertainty estimates');
  const xbar = mean(xs);
  const ybar = mean(ys);
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - xbar;
    const dy = ys[i] - ybar;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  if (sxx === 0) throw new Error('linearRegression: all x values are identical');
  const slope = sxy / sxx;
  const intercept = ybar - slope * xbar;
  let ssRes = 0;
  for (let i = 0; i < n; i++) {
    const r = ys[i] - (slope * xs[i] + intercept);
    ssRes += r * r;
  }
  const s2 = ssRes / (n - 2);
  const slopeStdError = Math.sqrt(s2 / sxx);
  const interceptStdError = Math.sqrt(s2 * (1 / n + (xbar * xbar) / sxx));
  const covariance = -(xbar * s2) / sxx;
  const r2 = syy === 0 ? (ssRes === 0 ? 1 : 0) : 1 - ssRes / syy;
  return { slope, intercept, slopeStdError, interceptStdError, covariance, r2, n };
}

/** Standard error of a mean interval computed from raw timestamps. */
export function meanInterval(times: number[]): { mean: number; std: number; standardError: number; n: number } {
  if (times.length < 2) throw new Error('meanInterval: need at least two timestamps');
  const intervals: number[] = [];
  for (let i = 1; i < times.length; i++) intervals.push(times[i] - times[i - 1]);
  return {
    mean: mean(intervals),
    std: sampleStd(intervals),
    standardError: standardError(intervals),
    n: intervals.length,
  };
}

/**
 * First-order propagation for a quantity q = c / p where c is a constant with
 * no uncertainty: sigma_q = (c / p^2) * sigma_p.
 */
export function uncertaintyOfReciprocal(p: number, sigmaP: number, c: number): { value: number; standardUncertainty: number } {
  if (p === 0) throw new Error('uncertaintyOfReciprocal: division by zero');
  return { value: c / p, standardUncertainty: (c / (p * p)) * Math.abs(sigmaP) };
}

/**
 * Spring constant from the slope of a T^2 versus m fit: T^2 = (4 pi^2 / k) m.
 * k = 4 pi^2 / slope;  sigma_k = (4 pi^2 / slope^2) sigma_slope.
 */
export function springConstantFromT2VsMass(fit: LinearFit): { value: number; standardUncertainty: number } {
  return uncertaintyOfReciprocal(fit.slope, fit.slopeStdError, 4 * Math.PI * Math.PI);
}

/** Focal length from the intercept of a 1/di versus 1/do fit: intercept = 1/f. */
export function focalLengthFromLensFit(fit: LinearFit): { value: number; standardUncertainty: number } {
  return uncertaintyOfReciprocal(fit.intercept, fit.interceptStdError, 1);
}

/**
 * Volume at the steepest point of a titration curve (largest |dpH/dV|) using
 * central differences on consecutive points. Returns the midpoint volume and
 * the slope in pH per mL.
 */
export function steepestPoint(volumes: number[], pHs: number[]): { volume: number; slope: number } {
  if (volumes.length < 3 || volumes.length !== pHs.length) {
    throw new Error('steepestPoint: need at least 3 matching points');
  }
  let best = { volume: Number.NaN, slope: 0 };
  for (let i = 1; i < volumes.length - 1; i++) {
    const dv = volumes[i + 1] - volumes[i - 1];
    if (dv <= 0) continue;
    const slope = Math.abs((pHs[i + 1] - pHs[i - 1]) / dv);
    if (!(slope <= best.slope)) {
      best = { volume: volumes[i], slope };
    }
  }
  return best;
}

/**
 * Estimate the equivalence volume by linear interpolation of the pH curve
 * between the steepest point and its neighbours. This is an estimate from
 * discrete points; the uncertainty comes from the step size, not from the
 * interpolation itself.
 */
export function estimateEquivalenceVolume(volumes: number[], pHs: number[]): { volume: number; step: number; atEdge: boolean } {
  const steep = steepestPoint(volumes, pHs);
  const idx = volumes.indexOf(steep.volume);
  const step = Math.min(
    volumes[idx] - volumes[idx - 1],
    volumes[idx + 1] - volumes[idx],
  );
  // A steepest point at the first or last interior point means the measured
  // range does not show the steepest part of the curve on both sides.
  const atEdge = idx <= 1 || idx >= volumes.length - 2;
  return { volume: steep.volume, step, atEdge };
}

/** Propagate independent relative uncertainties (fractional) to a product/quotient. */
export function combineRelative(fractional: number[]): number {
  return Math.sqrt(fractional.reduce((sum, f) => sum + f * f, 0));
}
