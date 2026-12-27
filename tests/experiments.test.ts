import { describe, expect, it } from 'vitest';
import { BUILT_IN_EXPERIMENTS, analyzeExperiment, getExperiment, packageToJson, parseExperimentPackage, solverFor, validateExperimentPackage } from '../src/experiments';
import { findInstrument } from '../src/instruments/catalog';
import type { MeasurementRecord } from '../src/core/measurement';
import { analyzeLens, analyzeOhmsLaw, analyzeShm, analyzeTitration } from '../src/analysis/experimentAnalysis';

function rec(partial: Partial<MeasurementRecord>): MeasurementRecord {
  return {
    id: 'm-1',
    runId: '',
    simTime: 0,
    instrumentId: 'org.openlab3d.instruments.photogate',
    instrumentVersion: '1.0.0',
    quantity: 'time',
    unit: 's',
    rawValue: 1,
    resolution: 0.001,
    standardUncertainty: 0.0005,
    method: 'auto',
    notes: '',
    tag: '',
    ...partial,
  };
}

describe('built-in experiment packages', () => {
  it('contains the four initial experiments and all pass validation', () => {
    expect(BUILT_IN_EXPERIMENTS.length).toBe(4);
    for (const pkg of BUILT_IN_EXPERIMENTS) {
      expect(validateExperimentPackage(pkg)).toEqual([]);
      expect(solverFor(pkg).id).toBe(pkg.manifest.solverId);
      expect(getExperiment(pkg.manifest.id)).toBe(pkg);
    }
  });

  it('each package declares real instruments, references, limitations and a consistent validation record', () => {
    for (const pkg of BUILT_IN_EXPERIMENTS) {
      for (const id of pkg.manifest.instruments) expect(() => findInstrument(id)).not.toThrow();
      expect(pkg.definition.references.length).toBeGreaterThan(0);
      expect(pkg.definition.limitations.length).toBeGreaterThan(0);
      expect(pkg.definition.learningObjectives.length).toBeGreaterThan(0);
      expect(pkg.assessment.length).toBeGreaterThanOrEqual(3);
      expect(pkg.theoryMd.length).toBeGreaterThan(500);
      const v = pkg.validation;
      expect(v.experimentId).toBe(pkg.manifest.id);
      expect(v.experimentVersion).toBe(pkg.manifest.version);
      expect(v.status).toBe('experimental');
      expect(v.cases.length).toBeGreaterThanOrEqual(3);
      for (const c of v.cases) {
        expect(c.status).toBe('passed');
        expect(c.evidence.length).toBeGreaterThan(10);
        expect(c.reference.length).toBeGreaterThan(0);
      }
      expect(v.remainingVerification.length).toBeGreaterThan(0);
      // No package claims validated status while its record is experimental.
      expect(pkg.definition.validationStatus).toBe('experimental');
    }
  });

  it('serialises to JSON and parses back', () => {
    for (const pkg of BUILT_IN_EXPERIMENTS) {
      const round = parseExperimentPackage(packageToJson(pkg));
      expect(round.manifest).toEqual(pkg.manifest);
      expect(round.assessment.length).toBe(pkg.assessment.length);
    }
  });

  it('rejects broken or unknown packages with clear errors', () => {
    const broken = JSON.parse(packageToJson(BUILT_IN_EXPERIMENTS[0]));
    broken.definition.assumptions = [];
    expect(() => parseExperimentPackage(JSON.stringify(broken))).toThrow(/assumptions/);
    const unknownSolver = JSON.parse(packageToJson(BUILT_IN_EXPERIMENTS[0]));
    unknownSolver.manifest.solverId = 'org.example.missing';
    expect(() => parseExperimentPackage(JSON.stringify(unknownSolver))).toThrow(/not available/);
    const invalid = JSON.parse(packageToJson(BUILT_IN_EXPERIMENTS[0]));
    invalid.definition.validationStatus = 'validated';
    expect(validateExperimentPackage(invalid).some((e) => e.includes('validation record'))).toBe(true);
  });
});

describe('analysis edge cases and dispatch', () => {
  it('SHM: one reading uses the instrument uncertainty; repeated readings use the standard error', () => {
    const one = analyzeShm([rec({ tag: 'period', rawValue: 0.99, standardUncertainty: 0.0004 })], { mass: 0.5, stiffness: 20 });
    expect(one.find((r) => r.id === 'shm.meanPeriod')?.standardUncertainty).toBeCloseTo(0.0004, 12);
    expect(one.some((r) => r.id === 'shm.kFromPeriod')).toBe(true);
    const three = analyzeShm(
      [0.99, 1.0, 1.01].map((v, i) => rec({ id: `m-${i}`, tag: 'period', rawValue: v })),
      { mass: 0.5, stiffness: 20 },
    );
    const meanPeriod = three.find((r) => r.id === 'shm.meanPeriod')!;
    expect(meanPeriod.value).toBeCloseTo(1.0, 12);
    expect(meanPeriod.standardUncertainty).toBeCloseTo(0.01 / Math.sqrt(3), 12);
    expect(() => analyzeShm([], {})).toThrow(/No period measurements/);
  });

  it('Ohm: with one pair reports the ratio and propagates instrument uncertainty', () => {
    const res = analyzeOhmsLaw(
      [
        rec({ id: 'v1', tag: 'V', quantity: 'voltage', unit: 'V', rawValue: 5.0, standardUncertainty: 0.05 }),
        rec({ id: 'i1', tag: 'I', quantity: 'current', unit: 'A', rawValue: 0.5, standardUncertainty: 0.001 }),
      ],
      { r1: 10, parallel: 0 },
    );
    const r = res.find((x) => x.id === 'ohms.resistance')!;
    expect(r.value).toBeCloseTo(10, 12);
    expect(r.standardUncertainty).toBeCloseTo(10 * Math.sqrt((0.05 / 5) ** 2 + (0.001 / 0.5) ** 2), 12);
    expect(r.method).toContain('single pair');
    expect(() => analyzeOhmsLaw([], {})).toThrow(/No paired/);
  });

  it('Ohm: ignores extra unpaired readings and uses regression from 3 pairs', () => {
    const records: MeasurementRecord[] = [];
    const data: Array<[number, number]> = [
      [0.2, 2.0],
      [0.5, 5.0],
      [1.0, 10.0],
    ];
    data.forEach(([i, v], k) => {
      records.push(rec({ id: `v${k}`, tag: 'V', quantity: 'voltage', unit: 'V', rawValue: v, standardUncertainty: 0.05 }));
      records.push(rec({ id: `i${k}`, tag: 'I', quantity: 'current', unit: 'A', rawValue: i, standardUncertainty: 0.001 }));
    });
    records.push(rec({ id: 'extra', tag: 'V', quantity: 'voltage', unit: 'V', rawValue: 6 }));
    const res = analyzeOhmsLaw(records, { r1: 10, parallel: 0 });
    const r = res.find((x) => x.id === 'ohms.resistance')!;
    expect(r.value).toBeCloseTo(10, 9);
    expect(res.some((x) => x.id === 'ohms.r2')).toBe(true);
  });

  it('Titration: needs at least three pairs', () => {
    const recs = [rec({ id: 'v1', tag: 'volume', quantity: 'volume', unit: 'mL', rawValue: 0 }), rec({ id: 'p1', tag: 'pH', quantity: 'pH', unit: '1', rawValue: 1 })];
    expect(() => analyzeTitration(recs, {})).toThrow(/at least three/);
  });

  it('Lens: needs at least three pairs and then produces a focal length and nominal comparison', () => {
    const pair = (i: number, dO: number, dI: number) => [
      rec({ id: `do${i}`, tag: 'do', quantity: 'length', unit: 'm', rawValue: dO }),
      rec({ id: `di${i}`, tag: 'di', quantity: 'length', unit: 'm', rawValue: dI }),
    ];
    expect(() => analyzeLens(pair(0, 0.3, 0.15), { focalLength: 0.1 })).toThrow(/at least three/);
    const recs = [...pair(0, 0.15, 0.3), ...pair(1, 0.2, 0.2), ...pair(2, 0.3, 0.15), ...pair(3, 0.6, 0.12)];
    const res = analyzeLens(recs, { focalLength: 0.1 });
    const f = res.find((r) => r.id === 'lens.focalLength')!;
    expect(f.value).toBeCloseTo(0.1, 6);
    expect(res.some((r) => r.id === 'lens.nominal' && r.value === 0.1)).toBe(true);
  });

  it('dispatches to the right analysis function', () => {
    expect(() => analyzeExperiment('unknown', [], {})).toThrow(/No analysis/);
    const res = analyzeExperiment(
      BUILT_IN_EXPERIMENTS[0].manifest.id,
      [rec({ tag: 'period', rawValue: 0.9935 })],
      { mass: 0.5, stiffness: 20, damping: 0.05 },
    );
    expect(res.some((r) => r.id === 'shm.meanPeriod')).toBe(true);
  });
});
