import { rectangularStandard, type MeasurementRecord } from '../core/measurement';
import type { AnalysisResult } from '../storage/store';
import {
  estimateEquivalenceVolume,
  focalLengthFromLensFit,
  linearRegression,
  mean,
  meanInterval,
  standardError,
} from './stats';

/**
 * Experiment-specific analysis. Every result is derived from raw measurement
 * records; raw records are never modified. Formulas and uncertainty
 * propagation are stated on each result so the report can show them.
 *
 * "Measured" inputs carry instrument uncertainty. "Assumed" inputs (declared
 * parameters such as m or k) carry no uncertainty here; results that depend on
 * them are labelled as comparisons, not as measurements of those parameters.
 */

function byTag(records: readonly MeasurementRecord[], tag: string): MeasurementRecord[] {
  return records.filter((r) => r.tag === tag && r.rawValue !== null);
}

function values(records: MeasurementRecord[]): number[] {
  return records.map((r) => r.rawValue as number);
}

function paired(records: readonly MeasurementRecord[], tagA: string, tagB: string): { a: MeasurementRecord[]; b: MeasurementRecord[] } {
  const a = byTag(records, tagA);
  const b = byTag(records, tagB);
  const n = Math.min(a.length, b.length);
  return { a: a.slice(0, n), b: b.slice(0, n) };
}

export function analyzeShm(records: readonly MeasurementRecord[], params: Record<string, number>): AnalysisResult[] {
  const periods = byTag(records, 'period');
  if (periods.length === 0) {
    throw new Error('No period measurements. Run the simulation and record at least one period with the photogate.');
  }
  const ts = values(periods);
  const tMean = mean(ts);
  const tUnc = ts.length >= 2 ? standardError(ts) : periods[0].standardUncertainty;
  const results: AnalysisResult[] = [];

  results.push({
    id: 'shm.meanPeriod',
    label: 'Mean period T',
    value: tMean,
    unit: 's',
    standardUncertainty: tUnc,
    formula: 'T = mean(t_i)',
    method: ts.length >= 2 ? `mean and standard error of ${ts.length} photogate readings` : 'single photogate reading, instrument uncertainty',
    inputs: periods.map((p) => p.id),
    notes: ts.length >= 2 ? 'Type A standard error across repeated periods.' : 'One reading: uncertainty is the instrument combined uncertainty.',
  });

  if (params.stiffness > 0 && params.mass > 0) {
    const tTheory = 2 * Math.PI * Math.sqrt(params.mass / params.stiffness);
    results.push({
      id: 'shm.theoryPeriod',
      label: 'Undamped theoretical period (from assumed m, k)',
      value: tTheory,
      unit: 's',
      standardUncertainty: null,
      formula: 'T0 = 2 pi sqrt(m / k)',
      method: 'calculated from the declared parameters m and k (no parameter uncertainty included)',
      inputs: ['m', 'k'],
      notes: `Declared m = ${params.mass} kg, k = ${params.stiffness} N/m. Damping c = ${params.damping ?? 0} N s/m is not included in this reference value.`,
    });

    // Spring constant implied by the measured period: k = 4 pi^2 m / T^2
    const kExp = (4 * Math.PI * Math.PI * params.mass) / (tMean * tMean);
    const kUnc = (2 * kExp * tUnc) / tMean;
    results.push({
      id: 'shm.kFromPeriod',
      label: 'Spring constant from measured period (m assumed exact)',
      value: kExp,
      unit: 'N/m',
      standardUncertainty: kUnc,
      formula: 'k = 4 pi^2 m / T^2;  sigma_k = 2 k sigma_T / T',
      method: 'derived from the measured period; m is the declared (assumed) parameter, so sigma_k reflects only the timing uncertainty',
      inputs: [...periods.map((p) => p.id), 'm'],
      notes: `Uses T = ${tMean.toPrecision(5)} s and assumed m = ${params.mass} kg.`,
    });
  }
  return results;
}

export function analyzeOhmsLaw(records: readonly MeasurementRecord[], params: Record<string, number>): AnalysisResult[] {
  const { a: voltRecs, b: currRecs } = paired(records, 'V', 'I');
  if (voltRecs.length === 0) {
    throw new Error('No paired voltage/current readings. Take a reading (V, then I) at least three times with different source voltages.');
  }
  const vs = values(voltRecs);
  const is = values(currRecs);
  const results: AnalysisResult[] = [];
  const n = vs.length;

  if (n >= 3) {
    const fit = linearRegression(is, vs);
    results.push({
      id: 'ohms.resistance',
      label: `Resistance from V-I fit (${n} pairs)`,
      value: fit.slope,
      unit: 'ohm',
      standardUncertainty: fit.slopeStdError,
      formula: 'V = R I + b (ordinary least squares); R = slope',
      method: 'linear regression of terminal-pair voltage across R1 on current, standard error of the slope',
      inputs: [...voltRecs.map((r) => r.id), ...currRecs.map((r) => r.id)],
      notes: `Intercept b = ${fit.intercept.toPrecision(4)} ohm-equivalent (${fit.intercept.toPrecision(4)} V at I = 0) ± ${fit.interceptStdError.toPrecision(3)} V; r^2 = ${fit.r2.toFixed(5)}.`,
    });
    results.push({
      id: 'ohms.r2',
      label: 'Goodness of fit r^2',
      value: fit.r2,
      unit: '1',
      standardUncertainty: null,
      formula: 'r^2 = 1 - SS_res / SS_tot',
      method: 'ordinary least squares',
      inputs: [...voltRecs.map((r) => r.id), ...currRecs.map((r) => r.id)],
    });
  } else {
    // Fewer than three pairs: report mean of V/I with first-order propagation per pair.
    const ratios = vs.map((v, i) => v / is[i]);
    const uncs = vs.map((v, i) => {
      const vUnc = voltRecs[i].standardUncertainty;
      const iUnc = currRecs[i].standardUncertainty;
      return ratios[i] * Math.sqrt((vUnc / v) ** 2 + (iUnc / is[i]) ** 2);
    });
    const rMean = mean(ratios);
    results.push({
      id: 'ohms.resistance',
      label: 'Mean resistance from V / I ratios',
      value: rMean,
      unit: 'ohm',
      standardUncertainty: n >= 2 ? standardError(ratios) : uncs[0],
      formula: 'R_i = V_i / I_i;  sigma_Ri / R_i = sqrt((sigma_V/V)^2 + (sigma_I/I)^2)',
      method: n >= 2 ? 'mean and standard error of the ratios (n < 3, no regression)' : 'single pair, propagated instrument uncertainty',
      inputs: [...voltRecs.map((r) => r.id), ...currRecs.map((r) => r.id)],
      notes: 'Collect at least three pairs to get a regression result.',
    });
  }

  // Comparison with the declared circuit parameters (assumed values, not measured).
  const parallel = (params.parallel ?? 0) >= 0.5;
  const rNominal = parallel ? ((params.r1 ?? 0) * (params.r2 ?? 0)) / ((params.r1 ?? 0) + (params.r2 ?? 0)) : (params.r1 ?? 0);
  if (rNominal > 0) {
    results.push({
      id: 'ohms.nominal',
      label: 'Nominal resistance from declared R1/R2 (assumed)',
      value: rNominal,
      unit: 'ohm',
      standardUncertainty: null,
      formula: parallel ? 'R = R1 R2 / (R1 + R2)' : 'R = R1',
      method: 'calculated from declared parameters; not an independent measurement',
      inputs: parallel ? ['R1', 'R2'] : ['R1'],
      notes: parallel
        ? `Declared R1 = ${params.r1} ohm, R2 = ${params.r2} ohm (parallel mode).`
        : `Declared R1 = ${params.r1} ohm (series mode).`,
    });
  }
  return results;
}

export function analyzeTitration(records: readonly MeasurementRecord[], params: Record<string, number>): AnalysisResult[] {
  const { a: volRecs, b: phRecs } = paired(records, 'volume', 'pH');
  if (volRecs.length < 3) {
    throw new Error('Need at least three titrant volume and pH pairs. Deliver titrant in steps and take a burette reading and a pH reading at each point.');
  }
  const volumes = values(volRecs);
  const pHs = values(phRecs);
  const eq = estimateEquivalenceVolume(volumes, pHs);
  const results: AnalysisResult[] = [];

  results.push({
    id: 'titration.equivalence',
    label: 'Equivalence volume (steepest-point estimate)',
    value: eq.volume,
    unit: 'mL',
    standardUncertainty: rectangularStandard(eq.step / 2),
    formula: 'V_eq = volume at max |delta pH / delta V|',
    method: 'central differences on the measured points; uncertainty estimated from the titration step (rectangular, +/- step/2)',
    inputs: [...volRecs.map((r) => r.id), ...phRecs.map((r) => r.id)],
    notes: `Titration step = ${eq.step} mL. This estimate is limited by the measurement spacing, not by the burette resolution; smaller steps near the end point improve it.${
      eq.atEdge ? ' The steepest point lies at the edge of the measured range: record points on both sides of the pH jump before relying on this value.' : ''
    }`,
  });

  const ca = params.acidConcentration;
  const va = params.acidVolume;
  const cb = params.titrantConcentration;
  if (ca && va && cb) {
    const vTheory = (ca * va) / cb;
    results.push({
      id: 'titration.theory',
      label: 'Expected equivalence volume (from assumed Ca, Va, Cb)',
      value: vTheory,
      unit: 'mL',
      standardUncertainty: null,
      formula: 'V_eq = Ca Va / Cb',
      method: 'calculated from declared concentrations and volume (assumed; no uncertainty included)',
      inputs: ['Ca', 'Va', 'Cb'],
      notes: `Declared Ca = ${ca} mol/L, Va = ${va} mL, Cb = ${cb} mol/L.`,
    });
  }

  results.push({
    id: 'titration.initialPH',
    label: 'First measured pH',
    value: pHs[0],
    unit: '1',
    standardUncertainty: phRecs[0].standardUncertainty,
    formula: 'reading at V = ' + volumes[0] + ' mL',
    method: 'single pH meter reading',
    inputs: [phRecs[0].id],
    notes: 'For the initial pH before any titrant is added, stop the simulation and record at V = 0.',
  });
  return results;
}

export function analyzeLens(records: readonly MeasurementRecord[], params: Record<string, number>): AnalysisResult[] {
  const { a: doRecs, b: diRecs } = paired(records, 'do', 'di');
  if (doRecs.length < 3) {
    throw new Error('Need at least three object-distance / image-distance pairs. Take ruler readings of both distances at each lens position.');
  }
  const dos = values(doRecs);
  const dis = values(diRecs);
  const xs = dos.map((d) => 1 / d);
  const ys = dis.map((d) => 1 / d);
  const fit = linearRegression(xs, ys);
  const f = focalLengthFromLensFit(fit);
  const results: AnalysisResult[] = [];

  results.push({
    id: 'lens.focalLength',
    label: `Focal length from 1/di vs 1/do fit (${dos.length} pairs)`,
    value: f.value,
    unit: 'm',
    standardUncertainty: f.standardUncertainty,
    formula: '1/di = -1/do + 1/f  =>  intercept = 1/f;  sigma_f = sigma_intercept / intercept^2',
    method: 'ordinary least squares on reciprocals; standard error of the intercept propagated to f',
    inputs: [...doRecs.map((r) => r.id), ...diRecs.map((r) => r.id)],
    notes: `Slope = ${fit.slope.toFixed(4)} (thin-lens theory: -1) ± ${fit.slopeStdError.toFixed(4)}; r^2 = ${fit.r2.toFixed(5)}. Magnification and image height are not measured here.`,
  });

  results.push({
    id: 'lens.nominal',
    label: 'Nominal focal length (assumed)',
    value: params.focalLength,
    unit: 'm',
    standardUncertainty: null,
    formula: 'P = 1 / f',
    method: 'declared lens parameter; not an independent measurement',
    inputs: ['f'],
    notes: `Declared f = ${params.focalLength} m (power ${(1 / params.focalLength).toFixed(2)} D).`,
  });
  return results;
}

/** Exposed for tests. */
export const _internal = { byTag, paired, meanInterval };
