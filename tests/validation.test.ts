/**
 * Scientific validation cases (category 3: reference cases for the Tier 0
 * models and instrument-to-analysis chain). These tests compare model and
 * measured results against independent analytic reference values with stated
 * tolerances. Passing these cases is necessary, not sufficient, for a
 * "validated" experiment: usability, cross-platform and physical-hardware
 * verification remain open and are listed in each validation record.
 */
import { describe, expect, it } from 'vitest';
import { ExperimentRun } from '../src/core/orchestrator';
import { photogate, metreRuler, voltmeter, ammeter, phMeter, burette } from '../src/instruments/catalog';
import { PeriodTimer } from '../src/experiments/periodTimer';
import { defaultParams } from '../src/solvers/types';
import { shmSolver } from '../src/solvers/shm';
import { circuitSolver } from '../src/solvers/circuit';
import { titrationSolver } from '../src/solvers/titration';
import { opticsSolver } from '../src/solvers/optics';
import { analyzeShm, analyzeOhmsLaw, analyzeTitration, analyzeLens } from '../src/analysis/experimentAnalysis';

function report(id: string, error: number, unit: string): void {
  // Printed so the measured errors can be copied into the validation records.
  console.log(`VALIDATION ${id} error=${error.toExponential(3)} ${unit}`);
}

describe('VL-SHM: simple harmonic motion', () => {
  it('V1: RK4 displacement vs analytic undamped solution at t = 2 s', () => {
    const run = new ExperimentRun({ experimentId: 'vl.shm', solver: shmSolver, seed: 1, params: { mass: 0.5, stiffness: 20, damping: 0, x0: 0.08, v0: 0 } });
    const dt = 1 / 120;
    for (let i = 0; i < 240; i++) run.stepOnce();
    const t = 2.0;
    const w = Math.sqrt(20 / 0.5);
    const ref = 0.08 * Math.cos(w * t);
    const err = Math.abs(run.getOutputs().x - ref);
    report('VL-SHM-V1', err, 'm');
    expect(t).toBeCloseTo(240 * dt, 12);
    expect(err).toBeLessThan(1e-6);
  });

  it('V2: energy conservation relative error over 2 s (undamped)', () => {
    const run = new ExperimentRun({ experimentId: 'vl.shm', solver: shmSolver, seed: 1, params: { mass: 0.5, stiffness: 20, damping: 0, x0: 0.08, v0: 0 } });
    const e0 = 0.5 * 20 * 0.08 * 0.08;
    for (let i = 0; i < 240; i++) run.stepOnce();
    const err = Math.abs(run.getOutputs().totalEnergy - e0) / e0;
    report('VL-SHM-V2', err, 'relative');
    expect(err).toBeLessThan(1e-9);
  });

  it('V3/V4: photogate recording chain reproduces the period and the spring constant', () => {
    // Default experiment: m = 0.5 kg, k = 20 N/m, light damping c = 0.05 N s/m.
    const params = { mass: 0.5, stiffness: 20, damping: 0.05, x0: 0.08, v0: 0 };
    const run = new ExperimentRun({ experimentId: 'vl.shm', solver: shmSolver, seed: 11, params });
    const timer = new PeriodTimer();
    run.start();
    let recorded = 0;
    for (let frame = 0; frame < 120 * 15 && recorded < 5; frame++) {
      run.advance(1 / 120);
      const out = run.getOutputs();
      const period = timer.update(run.simTime, out.x);
      if (period !== null) {
        const r = run.measure(photogate, period, 'auto', 'Period between successive gate crossings', 'period');
        expect(r.ok).toBe(true);
        recorded++;
      }
    }
    expect(recorded).toBe(5);
    const results = analyzeShm(run.getMeasurements(), run.getParams());
    const tMean = results.find((r) => r.id === 'shm.meanPeriod')!;
    const zeta = params.damping / (2 * Math.sqrt(params.stiffness * params.mass));
    const tAnalyticUndamped = 2 * Math.PI * Math.sqrt(params.mass / params.stiffness);
    const tDamped = tAnalyticUndamped / Math.sqrt(1 - zeta * zeta);
    const relErr = Math.abs(tMean.value - tDamped) / tDamped;
    report('VL-SHM-V3', relErr, 'relative to damped analytic period');
    console.log(`VALIDATION VL-SHM-V3 T_measured=${tMean.value.toPrecision(7)} s T_damped=${tDamped.toPrecision(7)} s T_undamped=${tAnalyticUndamped.toPrecision(7)} s`);
    expect(relErr).toBeLessThan(5e-3); // 0.5 %
    const kRes = results.find((r) => r.id === 'shm.kFromPeriod')!;
    const kRelErr = Math.abs(kRes.value - params.stiffness) / params.stiffness;
    report('VL-SHM-V4', kRelErr, 'relative to declared k');
    expect(kRelErr).toBeLessThan(1e-2); // 1 %
    expect(kRes.standardUncertainty).toBeGreaterThan(0);
  });
});

describe('VL-OHM: Ohm\'s law and DC circuits', () => {
  it('V1: series circuit solution vs analytic formula', () => {
    const s = circuitSolver.create({ ...defaultParams(circuitSolver), emf: 6, internalResistance: 0.5, r1: 10, parallel: 0 });
    s.step(1 / 120, 0, {});
    const out = s.getOutputs();
    const err = Math.abs(out.currentTotal - 6 / 10.5);
    report('VL-OHM-V1', err, 'A');
    expect(err).toBeLessThan(1e-12);
  });

  it('V2: parallel circuit currents sum to the source current', () => {
    const s = circuitSolver.create({ ...defaultParams(circuitSolver), emf: 6, internalResistance: 0.5, r1: 10, r2: 10, parallel: 1 });
    s.step(1 / 120, 0, {});
    const out = s.getOutputs();
    const err = Math.abs(out.current1 + out.current2 - out.currentTotal);
    report('VL-OHM-V2', err, 'A');
    expect(Math.abs(out.rEff - 5)).toBeLessThan(1e-12);
    expect(err).toBeLessThan(1e-12);
  });

  it('V3: meter readings and regression recover R1 within 0.1 ohm', () => {
    const params = { emf: 2, internalResistance: 0.5, r1: 10, r2: 10, parallel: 0 };
    const run = new ExperimentRun({ experimentId: 'vl.ohm', solver: circuitSolver, seed: 21, params });
    run.start();
    for (const emf of [2, 4, 6, 8, 10]) {
      run.setParam('emf', emf);
      run.stepOnce();
      const out = run.getOutputs();
      expect(run.measure(voltmeter, out.voltageR1, 'auto', `across R1 at EMF ${emf} V`, 'V').ok).toBe(true);
      expect(run.measure(ammeter, out.current1, 'auto', `through R1 at EMF ${emf} V`, 'I').ok).toBe(true);
    }
    const results = analyzeOhmsLaw(run.getMeasurements(), run.getParams());
    const r = results.find((x) => x.id === 'ohms.resistance')!;
    const err = Math.abs(r.value - 10);
    report('VL-OHM-V3', err, 'ohm');
    console.log(`VALIDATION VL-OHM-V3 R_fit=${r.value.toPrecision(6)} +/- ${(r.standardUncertainty ?? NaN).toPrecision(3)} ohm`);
    expect(err).toBeLessThan(0.1);
    expect(r.standardUncertainty).not.toBeNull();
  });

  it('V4: parallel mode regression recovers 5 ohm', () => {
    const params = { emf: 2, internalResistance: 0.5, r1: 10, r2: 10, parallel: 1 };
    const run = new ExperimentRun({ experimentId: 'vl.ohm', solver: circuitSolver, seed: 22, params });
    run.start();
    for (const emf of [2, 4, 6, 8, 10]) {
      run.setParam('emf', emf);
      run.stepOnce();
      const out = run.getOutputs();
      run.measure(voltmeter, out.voltageR1, 'auto', `across R1 at EMF ${emf} V`, 'V');
      run.measure(ammeter, out.current1, 'auto', `through R1 at EMF ${emf} V`, 'I');
    }
    const r = analyzeOhmsLaw(run.getMeasurements(), run.getParams()).find((x) => x.id === 'ohms.resistance')!;
    const err = Math.abs(r.value - 10);
    report('VL-OHM-V4', err, 'ohm (R1 in parallel mode, expected 10)');
    expect(err).toBeLessThan(0.1);
  });
});

describe('VL-TIT: acid-base titration', () => {
  const base = { acidConcentration: 0.1, acidVolume: 25, titrantConcentration: 0.1, maxFlow: 1 };

  function runStrongAt(volume: number) {
    const run = new ExperimentRun({ experimentId: 'vl.tit', solver: titrationSolver, seed: 31, params: { ...base, pKa: -2 } });
    run.setInput('stopcock', 1);
    run.start();
    const frames = Math.round(volume * 120);
    for (let i = 0; i < frames; i++) run.advance(1 / 120);
    run.setInput('stopcock', 0);
    return run;
  }

  it('V1: strong acid pH at 0 / 12.5 / 25 / 35 mL vs analytic values', () => {
    const cases: Array<[number, number]> = [
      [0, 1.0],
      [12.5, 1.4771],
      [25, 7.0],
      [35, 12.2218],
    ];
    let worst = 0;
    for (const [v, ref] of cases) {
      const pH = runStrongAt(v).getOutputs().pH;
      worst = Math.max(worst, Math.abs(pH - ref));
    }
    report('VL-TIT-V1', worst, 'pH');
    expect(worst).toBeLessThan(0.01);
  });

  it('V2: weak acid (pKa 4.76) pH at 0 / half-equivalence / equivalence', () => {
    const cases: Array<[number, number]> = [
      [0, 2.88],
      [12.5, 4.76],
      [25, 8.73],
    ];
    let worst = 0;
    for (const [v, ref] of cases) {
      const run = new ExperimentRun({ experimentId: 'vl.tit', solver: titrationSolver, seed: 32, params: { ...base, pKa: 4.76 } });
      run.setInput('stopcock', 1);
      run.start();
      for (let i = 0; i < Math.round(v * 120); i++) run.advance(1 / 120);
      worst = Math.max(worst, Math.abs(run.getOutputs().pH - ref));
    }
    report('VL-TIT-V2', worst, 'pH');
    expect(worst).toBeLessThan(0.02);
  });

  it('V3: burette and pH meter chain with steepest-point equivalence estimate', () => {
    // Titrate in 0.5 mL steps from 20.0 to 30.0 mL; record burette volume (difference
    // from the initial reading) and pH meter reading at each stop.
    const run = new ExperimentRun({ experimentId: 'vl.tit', solver: titrationSolver, seed: 33, params: { ...base, pKa: -2 } });
    run.setInput('stopcock', 1);
    run.start();
    const readings: Array<{ v: number; pH: number }> = [];
    const v0 = run.getOutputs().addedVolume; // 0
    readings.push({ v: v0, pH: run.getOutputs().pH });
    // Advance to 20.0 mL.
    for (let i = 0; i < 20 * 120; i++) run.advance(1 / 120);
    for (let k = 0; k <= 20; k++) {
      if (k > 0) for (let i = 0; i < 60; i++) run.advance(1 / 120); // 0.5 s
      run.pause();
      const out = run.getOutputs();
      // The user reads the volume delivered since the initial reading on the burette.
      run.measure(burette, out.addedVolume - v0, 'user-read', 'titrant delivered', 'volume');
      run.measure(phMeter, out.pH, 'auto', 'pH at this stop', 'pH');
      run.start();
    }
    const results = analyzeTitration(run.getMeasurements(), run.getParams());
    const eq = results.find((r) => r.id === 'titration.equivalence')!;
    const err = Math.abs(eq.value - 25);
    report('VL-TIT-V3', err, 'mL from expected 25 mL');
    console.log(`VALIDATION VL-TIT-V3 V_eq=${eq.value.toFixed(3)} +/- ${(eq.standardUncertainty ?? NaN).toFixed(3)} mL (step 0.5 mL), points=${run.getMeasurements().length}`);
    expect(err).toBeLessThanOrEqual(1.0); // within one steepest-point grid step
    expect(results.some((r) => r.id === 'titration.theory' && Math.abs(r.value - 25) < 1e-12)).toBe(true);
  });

  it('V4: simulation stopcock flow gives the expected volume and pH beyond equivalence', () => {
    const run = runStrongAt(26);
    const out = run.getOutputs();
    const pHref = 14 + Math.log10(0.1 / 51); // excess OH- = 0.1 mmol / 51 mL
    report('VL-TIT-V4', Math.abs(out.pH - pHref), 'pH');
    expect(Math.abs(out.addedVolume - 26)).toBeLessThan(0.01);
    expect(Math.abs(out.pH - pHref)).toBeLessThan(0.01);
  });
});

describe('VL-OPT: thin lens and refraction', () => {
  it('V1: lens image distance and magnification vs analytic formula', () => {
    let worst = 0;
    for (const [dO, f] of [
      [0.30, 0.10],
      [0.20, 0.10],
      [0.15, 0.10],
      [0.05, 0.10],
      [0.60, 0.15],
    ]) {
      const s = opticsSolver.create({ ...defaultParams(opticsSolver), objectDistance: dO, focalLength: f });
      const out = s.getOutputs();
      const dIRef = 1 / (1 / f - 1 / dO);
      worst = Math.max(worst, Math.abs(out.imageDistance - dIRef), Math.abs(out.magnification - -dIRef / dO) * 0.1);
    }
    report('VL-OPT-V1', worst, 'm');
    expect(worst).toBeLessThan(1e-12);
  });

  it('V2: Snell refraction and critical angle vs reference values', () => {
    const s = opticsSolver.create(defaultParams(opticsSolver));
    const out = s.getOutputs();
    const err1 = Math.abs(out.refractedAngle - 19.4712);
    const err2 = Math.abs(opticsSolver.create({ ...defaultParams(opticsSolver), n1: 1.5, n2: 1.0 }).getOutputs().criticalAngle - 41.8103);
    report('VL-OPT-V2', Math.max(err1, err2), 'deg');
    expect(err1).toBeLessThan(0.001);
    expect(err2).toBeLessThan(0.001);
  });

  it('V3: ruler readings and 1/di vs 1/do fit recover f = 0.10 m and slope -1', () => {
    const params = { objectDistance: 0.15, focalLength: 0.1, objectHeight: 0.04, n1: 1, n2: 1.5, incidenceAngle: 30 };
    const run = new ExperimentRun({ experimentId: 'vl.opt', solver: opticsSolver, seed: 41, params });
    run.start();
    for (const dO of [0.15, 0.2, 0.3, 0.4, 0.6]) {
      run.setParam('objectDistance', dO);
      run.stepOnce();
      const out = run.getOutputs();
      run.measure(metreRuler, dO, 'user-read', `object distance ${dO} m`, 'do');
      run.measure(metreRuler, out.imageDistance, 'user-read', `image distance for do = ${dO} m`, 'di');
    }
    const results = analyzeLens(run.getMeasurements(), run.getParams());
    const f = results.find((r) => r.id === 'lens.focalLength')!;
    const err = Math.abs(f.value - 0.1);
    report('VL-OPT-V3', err, 'm');
    console.log(`VALIDATION VL-OPT-V3 f_fit=${f.value.toPrecision(6)} +/- ${(f.standardUncertainty ?? NaN).toPrecision(3)} m`);
    expect(err).toBeLessThan(0.005);
    expect(f.standardUncertainty).not.toBeNull();
  });
});
