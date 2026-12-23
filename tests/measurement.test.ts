import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import {
  budgetUncertainty,
  combineUncertainties,
  decimalsForResolution,
  formatWithUncertainty,
  rectangularStandard,
  takeReading,
} from '../src/core/measurement';
import { ammeter, burette, metreRuler, phMeter, photogate, voltmeter } from '../src/instruments/catalog';

describe('measurement primitives', () => {
  it('counts display decimals from the resolution', () => {
    expect(decimalsForResolution(0.01)).toBe(2);
    expect(decimalsForResolution(0.001)).toBe(3);
    expect(decimalsForResolution(0.5)).toBe(1);
    expect(decimalsForResolution(1)).toBe(0);
  });

  it('rectangular standard uncertainty is half-width / sqrt(3)', () => {
    expect(rectangularStandard(0.0005)).toBeCloseTo(0.000288675, 9);
  });

  it('combines independent components in quadrature', () => {
    expect(combineUncertainties([0.3, 0.4])).toBeCloseTo(0.5, 12);
  });

  it('formats a value and uncertainty with matching decimals', () => {
    // The uncertainty is rounded to one significant figure; the value uses the same decimals.
    expect(formatWithUncertainty(0.12347, 0.0003512)).toBe('0.1235 ± 0.0004');
    expect(formatWithUncertainty(10.52, 0.12)).toBe('10.5 ± 0.1');
  });
});

describe('instrument readings', () => {
  it('ruler reading is quantised to 1 mm and not rounded up', () => {
    const r = takeReading(metreRuler, 0.12347, new Rng(7));
    if (!r.ok) throw new Error('expected ok reading');
    expect(r.value).toBeCloseTo(0.123, 12);
    expect(r.displayed).toBe('0.123');
    expect(r.standardUncertainty).toBeCloseTo(budgetUncertainty(metreRuler), 12);
  });

  it('over-range values produce no numeric reading', () => {
    const r = takeReading(metreRuler, 1.2, new Rng(1));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.displayed).toBe('over-range');
  });

  it('noisy readings are reproducible for the same seed and differ across seeds', () => {
    const a = takeReading(voltmeter, 5.0, new Rng(42));
    const b = takeReading(voltmeter, 5.0, new Rng(42));
    const c = takeReading(voltmeter, 5.0, new Rng(43));
    if (!a.ok || !b.ok || !c.ok) throw new Error('expected ok readings');
    expect(a.value).toBe(b.value);
    expect(a.displayed).toBe(b.displayed);
    expect(a.value).not.toBe(c.value);
    expect(a.standardUncertainty).toBe(b.standardUncertainty);
  });

  it('reading uncertainty includes this draw\'s random noise on top of the budget', () => {
    const spec = { ...voltmeter, noiseSigma: 0.02 };
    const r1 = takeReading(spec, 5, new Rng(1));
    const r2 = takeReading(spec, 5, new Rng(2));
    if (!r1.ok || !r2.ok) throw new Error('expected ok readings');
    const base = budgetUncertainty(spec);
    expect(r1.standardUncertainty).toBeGreaterThanOrEqual(base - 1e-15);
    if (r1.standardUncertainty !== r2.standardUncertainty) {
      expect(Math.abs(r1.standardUncertainty - base)).toBeLessThan(0.03);
    }
  });

  it('catalogue instruments have consistent budgets and declared ranges', () => {
    for (const spec of [photogate, metreRuler, voltmeter, ammeter, phMeter, burette]) {
      expect(spec.resolution).toBeGreaterThan(0);
      expect(spec.range.max).toBeGreaterThan(spec.range.min);
      expect(spec.uncertaintyBudget.length).toBeGreaterThan(0);
      expect(spec.limitations.length).toBeGreaterThan(0);
      expect(spec.source.length).toBeGreaterThan(0);
      expect(budgetUncertainty(spec)).toBeGreaterThan(0);
    }
  });

  it('burette combined uncertainty matches the declared components', () => {
    const expected = Math.sqrt(rectangularStandard(0.01) ** 2 + rectangularStandard(0.05) ** 2);
    expect(budgetUncertainty(burette)).toBeCloseTo(expected, 12);
  });
});
