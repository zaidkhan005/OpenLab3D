import { describe, expect, it } from 'vitest';
import { analyticUndamped, shmSolver } from '../src/solvers/shm';
import { circuitSolver } from '../src/solvers/circuit';
import { criticalAngleDeg, opticsSolver, snellRefractedAngleDeg } from '../src/solvers/optics';
import { titrationPH, titrationSolver } from '../src/solvers/titration';
import { defaultInputs, defaultParams } from '../src/solvers/types';

describe('SHM solver (mass-spring, RK4)', () => {
  it('matches the analytic undamped solution', () => {
    const session = shmSolver.create({ mass: 0.5, stiffness: 20, damping: 0, x0: 0.08, v0: 0 });
    const dt = 1 / 120;
    const checkpoints = [0.25, 0.5, 1, 1.5, 2];
    let t = 0;
    for (const target of checkpoints) {
      while (t < target - 1e-12) {
        session.step(dt, t, {});
        t += dt;
      }
      const expected = analyticUndamped(20, 0.5, 0.08, 0, t);
      expect(Math.abs(session.getOutputs().x - expected)).toBeLessThan(1e-6);
    }
  });

  it('conserves mechanical energy without damping', () => {
    const session = shmSolver.create({ mass: 0.5, stiffness: 20, damping: 0, x0: 0.08, v0: 0 });
    const e0 = 0.5 * 20 * 0.08 * 0.08;
    const dt = 1 / 120;
    for (let i = 0; i < 240; i++) session.step(dt, i * dt, {});
    const out = session.getOutputs();
    expect(Math.abs(out.totalEnergy - e0) / e0).toBeLessThan(1e-9);
  });

  it('reports omega0, period, damping ratio and damped period', () => {
    const session = shmSolver.create({ mass: 0.5, stiffness: 20, damping: 0.05, x0: 0.08, v0: 0 });
    const out = session.getOutputs();
    expect(out.omega0).toBeCloseTo(Math.sqrt(20 / 0.5), 12);
    expect(out.period).toBeCloseTo((2 * Math.PI) / Math.sqrt(40), 12);
    const zeta = 0.05 / (2 * Math.sqrt(20 * 0.5));
    expect(out.dampingRatio).toBeCloseTo(zeta, 12);
    expect(out.dampedPeriod).toBeCloseTo((2 * Math.PI) / (Math.sqrt(40) * Math.sqrt(1 - zeta * zeta)), 10);
  });

  it('snapshot/restore continues exactly', () => {
    const a = shmSolver.create({ ...defaultParams(shmSolver), damping: 0.1 });
    const b = shmSolver.create({ ...defaultParams(shmSolver), damping: 0.1 });
    for (let i = 0; i < 60; i++) a.step(1 / 120, i / 120, {});
    b.restore(a.snapshot());
    for (let i = 60; i < 180; i++) {
      a.step(1 / 120, i / 120, {});
      b.step(1 / 120, i / 120, {});
    }
    expect(b.getOutputs().x).toBeCloseTo(a.getOutputs().x, 12);
    expect(b.getOutputs().v).toBeCloseTo(a.getOutputs().v, 12);
  });

  it('reset returns to initial conditions', () => {
    const session = shmSolver.create(defaultParams(shmSolver));
    for (let i = 0; i < 120; i++) session.step(1 / 120, i / 120, {});
    session.reset();
    expect(session.getOutputs().x).toBeCloseTo(0.08, 12);
    expect(session.getOutputs().v).toBeCloseTo(0, 12);
  });
});

describe('DC circuit solver', () => {
  it('series circuit with internal resistance obeys Ohm\'s law', () => {
    const s = circuitSolver.create({ ...defaultParams(circuitSolver), emf: 6, internalResistance: 0.5, r1: 10, parallel: 0 });
    const out = s.getOutputs();
    expect(out.currentTotal).toBeCloseTo(6 / 10.5, 12);
    expect(out.voltage).toBeCloseTo((6 / 10.5) * 10, 12);
    expect(out.voltageR1).toBeCloseTo(out.voltage, 12);
    expect(out.powerTotal).toBeCloseTo(6 * (6 / 10.5), 12);
  });

  it('parallel resistors share the terminal voltage', () => {
    const s = circuitSolver.create({ ...defaultParams(circuitSolver), emf: 6, internalResistance: 0.5, r1: 10, r2: 10, parallel: 1 });
    const out = s.getOutputs();
    expect(out.rEff).toBeCloseTo(5, 12);
    expect(out.currentTotal).toBeCloseTo(6 / 5.5, 12);
    expect(out.voltage).toBeCloseTo((6 / 5.5) * 5, 12);
    expect(out.current1).toBeCloseTo(out.voltage / 10, 12);
    expect(out.current2).toBeCloseTo(out.voltage / 10, 12);
    expect(out.current1 + out.current2).toBeCloseTo(out.currentTotal, 12);
  });

  it('recomputes after a parameter change', () => {
    const s = circuitSolver.create(defaultParams(circuitSolver));
    s.setParams({ emf: 12 });
    expect(s.getOutputs().currentTotal).toBeCloseTo(12 / 10.5, 12);
  });
});

describe('Optics solver', () => {
  it('thin lens: real image outside the focal point', () => {
    const s = opticsSolver.create({ ...defaultParams(opticsSolver), objectDistance: 0.3, focalLength: 0.1, objectHeight: 0.04 });
    const out = s.getOutputs();
    expect(out.imageDistance).toBeCloseTo(0.15, 12);
    expect(out.magnification).toBeCloseTo(-0.5, 12);
    expect(out.imageHeight).toBeCloseTo(-0.02, 12);
    expect(out.imageReal).toBe(1);
    expect(out.lensPower).toBeCloseTo(10, 12);
  });

  it('thin lens: virtual image inside the focal point', () => {
    const s = opticsSolver.create({ ...defaultParams(opticsSolver), objectDistance: 0.05, focalLength: 0.1 });
    const out = s.getOutputs();
    expect(out.imageDistance).toBeCloseTo(-0.1, 12);
    expect(out.magnification).toBeCloseTo(2, 12);
    expect(out.imageReal).toBe(0);
  });

  it('Snell refraction and critical angle', () => {
    expect(snellRefractedAngleDeg(1, 1.5, 30)).toBeCloseTo(19.4712, 3);
    expect(criticalAngleDeg(1.5, 1)).toBeCloseTo(41.8103, 3);
    expect(snellRefractedAngleDeg(1.5, 1, 50)).toBeNaN();
    expect(criticalAngleDeg(1, 1.5)).toBeNaN();
    const s = opticsSolver.create(defaultParams(opticsSolver));
    expect(s.getOutputs().refractedAngle).toBeCloseTo(19.4712, 3);
  });
});

describe('Titration solver (charge balance)', () => {
  it('strong acid: pH before, near, at, and after equivalence', () => {
    const base = { acidConcentration: 0.1, acidVolume: 25, titrantConcentration: 0.1, pKa: -2 };
    expect(titrationPH({ ...base, addedVolume: 0 }).pH).toBeCloseTo(1.0, 2);
    expect(titrationPH({ ...base, addedVolume: 12.5 }).pH).toBeCloseTo(1.4771, 3);
    expect(titrationPH({ ...base, addedVolume: 25 }).pH).toBeCloseTo(7.0, 2);
    expect(titrationPH({ ...base, addedVolume: 35 }).pH).toBeCloseTo(12.2218, 3);
  });

  it('weak acid (pKa 4.76): initial pH, half-equivalence, equivalence', () => {
    const base = { acidConcentration: 0.1, acidVolume: 25, titrantConcentration: 0.1, pKa: 4.76 };
    expect(titrationPH({ ...base, addedVolume: 0 }).pH).toBeCloseTo(2.88, 2);
    expect(titrationPH({ ...base, addedVolume: 12.5 }).pH).toBeCloseTo(4.76, 2);
    // For the salt at equivalence: pH = 0.5 * (pKw + pKa + log10(Csalt)), Csalt = 0.05 M
    expect(titrationPH({ ...base, addedVolume: 25 }).pH).toBeCloseTo(8.73, 2);
  });

  it('pH rises monotonically with added base', () => {
    let prev = -Infinity;
    for (let v = 0; v <= 50; v += 1) {
      const pH = titrationPH({ acidConcentration: 0.1, acidVolume: 25, titrantConcentration: 0.1, pKa: -2, addedVolume: v }).pH;
      expect(pH).toBeGreaterThanOrEqual(prev - 1e-9);
      prev = pH;
    }
    expect(prev).toBeGreaterThan(12);
  });

  it('delivers titrant from stopcock input and holds it when closed', () => {
    const s = titrationSolver.create(defaultParams(titrationSolver));
    const inputs = defaultInputs(titrationSolver);
    for (let i = 0; i < 1200; i++) s.step(1 / 120, i / 120, { ...inputs, stopcock: 1 });
    expect(s.getOutputs().addedVolume).toBeCloseTo(10, 9);
    expect(s.getOutputs().pH).toBeLessThan(2); // 10 mL of 25 mL needed: still acidic
    s.step(1 / 120, 10, { ...inputs, stopcock: 0 });
    expect(s.getOutputs().addedVolume).toBeCloseTo(10, 9);
    // Deliver 16 mL more: 26 mL is 1 mL past the equivalence volume of 25 mL.
    for (let i = 0; i < 1920; i++) s.step(1 / 120, 10 + i / 120, { ...inputs, stopcock: 1 });
    expect(s.getOutputs().addedVolume).toBeCloseTo(26, 6);
    // Excess OH- = 0.1 mmol / 51 mL = 1.96e-3 M -> pOH 2.71 -> pH 11.29
    expect(s.getOutputs().pH).toBeCloseTo(11.29, 1);
  });
});
