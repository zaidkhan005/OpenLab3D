import { describe, expect, it } from 'vitest';
import { ExperimentRun } from '../src/core/orchestrator';
import { shmSolver } from '../src/solvers/shm';
import { titrationSolver } from '../src/solvers/titration';
import { circuitSolver } from '../src/solvers/circuit';
import { voltmeter } from '../src/instruments/catalog';

function makeRun(overrides: Partial<ConstructorParameters<typeof ExperimentRun>[0]> = {}) {
  return new ExperimentRun({
    experimentId: 'test.shm',
    solver: shmSolver,
    seed: 123,
    dt: 1 / 120,
    params: { mass: 0.5, stiffness: 20, damping: 0.05, x0: 0.08, v0: 0 },
    ...overrides,
  });
}

describe('ExperimentRun orchestrator', () => {
  it('advances only in whole fixed steps', () => {
    const run = makeRun();
    run.start();
    expect(run.advance(1 / 120)).toBe(1);
    expect(run.steps).toBe(1);
    expect(run.simTime).toBeCloseTo(1 / 120, 15);
    // A delta shorter than dt does not advance yet; it is kept in the accumulator.
    expect(run.advance(1 / 240)).toBe(0);
    expect(run.advance(1 / 240)).toBe(1);
  });

  it('is independent of the render frame rate', () => {
    const run30 = makeRun();
    const run144 = makeRun();
    run30.start();
    run144.start();
    // Advance both for 3 seconds of real time at 30 fps and 144 fps.
    for (let i = 0; i < 90; i++) run30.advance(1 / 30);
    for (let i = 0; i < 432; i++) run144.advance(1 / 144);
    expect(Math.abs(run30.steps - run144.steps)).toBeLessThanOrEqual(1);
    // Align to the same step count (leftover accumulator time is at most one step).
    const target = Math.max(run30.steps, run144.steps);
    while (run30.steps < target) run30.stepOnce();
    while (run144.steps < target) run144.stepOnce();
    expect(run30.getOutputs().x).toBe(run144.getOutputs().x);
    expect(run30.getOutputs().v).toBe(run144.getOutputs().v);
  });

  it('does not advance while paused or ready', () => {
    const run = makeRun();
    expect(run.advance(1)).toBe(0);
    run.start();
    run.advance(0.1);
    run.pause();
    const steps = run.steps;
    expect(run.advance(1)).toBe(0);
    expect(run.steps).toBe(steps);
    run.start();
    expect(run.advance(0.1)).toBeGreaterThan(0);
  });

  it('clamps parameter changes to declared ranges and logs them', () => {
    const run = makeRun();
    expect(run.setParam('mass', 100)).toBe(5);
    expect(run.getParams().mass).toBe(5);
    expect(run.setParam('mass', 0.2)).toBe(0.2);
    expect(run.getEvents().some((e) => e.type === 'param.changed' && e.data?.name === 'mass')).toBe(true);
    expect(() => run.setParam('nope', 1)).toThrow();
  });

  it('produces identical measurement records for the same seed', () => {
    const a = makeRun();
    const b = makeRun();
    a.start();
    b.start();
    const ra = a.measure(voltmeter, 5.0, 'auto');
    const rb = b.measure(voltmeter, 5.0, 'auto');
    expect(ra.ok && rb.ok && ra.value === rb.value).toBe(true);
    expect(a.getMeasurements()[0]).toEqual(b.getMeasurements()[0]);
    expect(a.getMeasurements()[0].rawValue).toBe(ra.ok ? ra.value : null);
  });

  it('does not create a record for an over-range measurement', () => {
    const run = makeRun();
    const r = run.measure(voltmeter, 99, 'auto');
    expect(r.ok).toBe(false);
    expect(run.getMeasurements().length).toBe(0);
    expect(run.getEvents().some((e) => e.type === 'measurement.overrange')).toBe(true);
  });

  it('snapshot/restore reproduces continuation and the noise sequence', () => {
    const run = makeRun();
    run.start();
    for (let i = 0; i < 10; i++) run.advance(0.05);
    const snapshot = JSON.parse(JSON.stringify(run.snapshot()));
    const first = run.measure(voltmeter, 5, 'auto');
    const x1 = run.getOutputs().x;
    run.restore(snapshot);
    expect(run.getOutputs().x).toBe(x1);
    expect(run.getMeasurements().length).toBe(0);
    const second = run.measure(voltmeter, 5, 'auto');
    expect(first.ok && second.ok && first.value === second.value).toBe(true);
  });

  it('reset restores initial state and clears records', () => {
    const run = makeRun();
    run.start();
    run.advance(0.5);
    run.measure(voltmeter, 5, 'auto');
    run.reset();
    expect(run.steps).toBe(0);
    expect(run.status).toBe('ready');
    expect(run.getMeasurements().length).toBe(0);
    expect(run.getOutputs().x).toBeCloseTo(0.08, 12);
  });

  it('caps steps per frame on a very large delta', () => {
    const run = makeRun({ maxStepsPerFrame: 10 });
    run.start();
    expect(run.advance(5)).toBe(10);
    expect(run.steps).toBe(10);
  });

  it('feeds dynamic inputs to the solver (titration stopcock)', () => {
    const run = new ExperimentRun({ experimentId: 'test.titration', solver: titrationSolver, seed: 5 });
    run.setInput('stopcock', 1);
    run.start();
    // advance() clamps one call to 0.25 s; feed 26 s as 520 frames of 0.05 s.
    // Defaults: 25 mL of 0.1 M acid needs 25 mL of 0.1 M base, so 26 mL is past equivalence.
    for (let i = 0; i < 520; i++) run.advance(0.05);
    expect(run.simTime).toBeCloseTo(26, 6);
    expect(run.getOutputs().addedVolume).toBeCloseTo(26, 4);
    expect(run.getOutputs().pH).toBeGreaterThan(10);
  });

  it('steady-state circuit responds to parameter changes at the next step', () => {
    const run = new ExperimentRun({ experimentId: 'test.circuit', solver: circuitSolver, seed: 1 });
    run.setParam('emf', 9);
    run.stepOnce();
    expect(run.getOutputs().currentTotal).toBeCloseTo(9 / 10.5, 12);
  });

  it('stops at maxSimSeconds with status finished', () => {
    const run = makeRun({ maxSimSeconds: 0.05 });
    run.start();
    run.advance(1);
    expect(run.status).toBe('finished');
    expect(run.simTime).toBeLessThanOrEqual(0.05 + 1e-12);
  });
});
