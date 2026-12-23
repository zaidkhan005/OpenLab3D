import type { Rng } from './rng';

/**
 * Measurement model (see docs/architecture/measurement-and-instruments.md).
 * A reading is produced from the simulated true value through calibration
 * gain/bias, random noise, and quantisation to the instrument resolution.
 * Every number here is an instrument-model parameter, never a display-only
 * constant.
 */

export interface UncertaintyComponent {
  name: string;
  type: 'A' | 'B';
  /** Standard uncertainty, in the instrument's unit. */
  standard: number;
  unit: string;
  source: string;
}

export interface InstrumentSpec {
  id: string;
  version: string;
  name: string;
  quantity: string;
  unit: string;
  /** Smallest displayed change, in `unit`. */
  resolution: number;
  range: { min: number; max: number };
  /** Scale error: reading = true * gain + bias + noise. */
  gain: number;
  bias: number;
  /** Standard deviation of the random read noise in `unit` (0 = none). */
  noiseSigma: number;
  uncertaintyBudget: UncertaintyComponent[];
  limitations: string[];
  /** Where the resolution/calibration values come from. */
  source: string;
}

export interface ReadingOk {
  ok: true;
  /** Quantised reading in `unit`. */
  value: number;
  /** Text as shown on the instrument display. */
  displayed: string;
  resolution: number;
  unit: string;
  /** Combined standard uncertainty (root-sum-square of budget + this draw's noise). */
  standardUncertainty: number;
}

export interface ReadingOverRange {
  ok: false;
  overRange: true;
  displayed: string;
}

export type Reading = ReadingOk | ReadingOverRange;

export interface MeasurementRecord {
  id: string;
  runId: string;
  simTime: number;
  instrumentId: string;
  instrumentVersion: string;
  quantity: string;
  unit: string;
  /** Raw reading as displayed by the instrument. Append-only. */
  rawValue: number | null;
  resolution: number;
  standardUncertainty: number;
  method: 'user-read' | 'auto';
  notes: string;
  /** Short label used to pair/group readings in analysis (e.g. "V", "I", "period"). */
  tag: string;
}

export function combineUncertainties(standardValues: number[]): number {
  return Math.sqrt(standardValues.reduce((sum, v) => sum + v * v, 0));
}

/** Number of decimal places to display for a resolution increment. */
export function decimalsForResolution(resolution: number): number {
  if (!(resolution > 0)) return 0;
  const d = Math.ceil(-Math.log10(resolution) - 1e-9);
  return Math.max(0, d);
}

/** Standard uncertainty of a rectangular (uniform) distribution of half-width `a`. */
export function rectangularStandard(halfWidth: number): number {
  return halfWidth / Math.sqrt(3);
}

/** Budget-only combined standard uncertainty. */
export function budgetUncertainty(spec: InstrumentSpec): number {
  return combineUncertainties(spec.uncertaintyBudget.map((c) => c.standard));
}

/**
 * Produce a reading from a true value.
 * Random noise uses the supplied RNG (owned by the orchestrator), so repeated
 * runs with the same seed give identical readings.
 */
export function takeReading(spec: InstrumentSpec, trueValue: number, rng: Rng): Reading {
  if (!Number.isFinite(trueValue)) {
    throw new Error(`takeReading: non-finite true value for ${spec.id}`);
  }
  if (trueValue < spec.range.min || trueValue > spec.range.max) {
    return { ok: false, overRange: true, displayed: 'over-range' };
  }
  const noise = spec.noiseSigma > 0 ? spec.noiseSigma * rng.normal() : 0;
  const raw = trueValue * spec.gain + spec.bias + noise;
  const steps = Math.round(raw / spec.resolution);
  const value = steps * spec.resolution;
  const decimals = decimalsForResolution(spec.resolution);
  // Avoid "-0.00" on displays.
  const displayed = (Math.abs(value) < spec.resolution / 2 ? 0 : value).toFixed(decimals);
  // This draw's noise is part of the random component of the total uncertainty.
  const noiseComponent = spec.noiseSigma > 0 ? noise : 0;
  const standardUncertainty = combineUncertainties([
    ...spec.uncertaintyBudget.map((c) => c.standard),
    noiseComponent,
  ]);
  return { ok: true, value, displayed, resolution: spec.resolution, unit: spec.unit, standardUncertainty };
}

/** Format a value with the combined standard uncertainty, rounded together. */
export function formatWithUncertainty(value: number, standardUncertainty: number): string {
  if (!Number.isFinite(value)) return 'n/a';
  if (!(standardUncertainty > 0) || !Number.isFinite(standardUncertainty)) {
    return value.toString();
  }
  const digits = Math.max(0, Math.min(6, Math.ceil(-Math.log10(standardUncertainty))));
  const factor = 10 ** digits;
  const v = Math.round(value * factor) / factor;
  const u = Math.round(standardUncertainty * factor) / factor;
  return `${v.toFixed(digits)} ± ${u.toFixed(digits)}`;
}
