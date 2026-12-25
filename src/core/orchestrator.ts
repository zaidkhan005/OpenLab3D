import { Rng } from './rng';
import {
  clampInput,
  clampParameter,
  defaultInputs,
  defaultParams,
  type SolverModule,
  type SolverSession,
} from '../solvers/types';
import { takeReading, type InstrumentSpec, type MeasurementRecord, type Reading } from './measurement';

/**
 * Simulation orchestrator (ADR-0008, docs/architecture/simulation-orchestrator.md).
 * Owns the fixed-step simulation clock, the solver session, the seeded RNG and
 * all raw measurement records. Render frames call advance(realDtSeconds); the
 * simulation always advances in whole fixed steps, so results do not depend on
 * the render frame rate.
 */

export type RunStatus = 'ready' | 'running' | 'paused' | 'error' | 'finished';

export interface RunEvent {
  simTime: number;
  type: string;
  source: 'user' | 'model' | 'solver' | 'instrument';
  message: string;
  data?: Record<string, unknown>;
}

export interface RunSnapshot {
  schemaVersion: 1;
  experimentId: string;
  solverId: string;
  solverVersion: string;
  seed: number;
  dt: number;
  stepCount: number;
  accumulator: number;
  status: RunStatus;
  params: Record<string, number>;
  inputs: Record<string, number>;
  solverState: Record<string, unknown>;
  rngState: number;
  readingCounter: number;
  measurements: MeasurementRecord[];
  events: RunEvent[];
}

export interface RunOptions {
  experimentId: string;
  solver: SolverModule;
  seed?: number;
  /** Fixed simulation step in seconds. Default 1/120 s. */
  dt?: number;
  /** Maximum simulation steps per advance() call (spiral-of-death guard). */
  maxStepsPerFrame?: number;
  /** Simulation stops (status finished) at this simulated time. */
  maxSimSeconds?: number;
  /** User overrides of declared parameter defaults. */
  params?: Record<string, number>;
}

export class ExperimentRun {
  readonly experimentId: string;
  readonly solver: SolverModule;
  readonly seed: number;
  readonly dt: number;
  readonly maxSimSeconds: number;

  private readonly maxStepsPerFrame: number;
  private readonly session: SolverSession;
  private params: Record<string, number>;
  private inputs: Record<string, number>;
  private rng: Rng;
  private readingCounter = 0;
  private accumulator = 0;
  private stepCount = 0;
  private _status: RunStatus = 'ready';
  private _measurements: MeasurementRecord[] = [];
  private _events: RunEvent[] = [];

  constructor(options: RunOptions) {
    const dt = options.dt ?? 1 / 120;
    if (!(dt > 0) || !Number.isFinite(dt)) throw new Error('RunOptions.dt must be positive');
    this.experimentId = options.experimentId;
    this.solver = options.solver;
    this.seed = options.seed ?? 1;
    this.dt = dt;
    this.maxStepsPerFrame = options.maxStepsPerFrame ?? 120;
    this.maxSimSeconds = options.maxSimSeconds ?? 3600;
    this.rng = new Rng(this.seed);
    this.params = defaultParams(options.solver);
    for (const [name, value] of Object.entries(options.params ?? {})) {
      this.params[name] = clampParameter(options.solver, name, value);
    }
    this.inputs = defaultInputs(options.solver);
    this.session = options.solver.create({ ...this.params });
  }

  get status(): RunStatus {
    return this._status;
  }

  get simTime(): number {
    return this.stepCount * this.dt;
  }

  get steps(): number {
    return this.stepCount;
  }

  getMeasurements(): readonly MeasurementRecord[] {
    return this._measurements;
  }

  getEvents(): readonly RunEvent[] {
    return this._events;
  }

  getParams(): Record<string, number> {
    return { ...this.params };
  }

  getInputs(): Record<string, number> {
    return { ...this.inputs };
  }

  getOutputs(): Record<string, number> {
    return this.session.getOutputs();
  }

  start(): void {
    if (this._status === 'ready' || this._status === 'paused') {
      this._status = 'running';
    }
  }

  pause(): void {
    if (this._status === 'running') this._status = 'paused';
  }

  reset(): void {
    this.session.reset();
    this.rng = new Rng(this.seed);
    this.readingCounter = 0;
    this.accumulator = 0;
    this.stepCount = 0;
    this._measurements = [];
    this._events = [];
    this._status = 'ready';
  }

  /** Set a declared parameter. Values are clamped to the declared range. */
  setParam(name: string, value: number): number {
    const clamped = clampParameter(this.solver, name, value);
    if (this.params[name] !== clamped) {
      this.params[name] = clamped;
      this.session.setParams({ ...this.params });
      this.log('param.changed', 'user', `${name} = ${clamped}`, { name, value: clamped });
    }
    return clamped;
  }

  /** Set a declared dynamic input (for example stopcock opening). */
  setInput(name: string, value: number): number {
    const clamped = clampInput(this.solver, name, value);
    if (this.inputs[name] !== clamped) {
      this.inputs[name] = clamped;
      this.log('input.changed', 'user', `${name} = ${clamped}`, { name, value: clamped });
    }
    return clamped;
  }

  log(type: string, source: RunEvent['source'], message: string, data?: Record<string, unknown>): void {
    this._events.push({ simTime: this.simTime, type, source, message, data });
  }

  /**
   * Advance the clock by a real-time delta (seconds). Runs whole fixed steps.
   * Returns the number of steps executed.
   */
  advance(realDtSeconds: number): number {
    if (this._status !== 'running') return 0;
    if (!Number.isFinite(realDtSeconds) || realDtSeconds <= 0) return 0;
    // Clamp huge frame gaps (tab switch, debugger pause) to keep real-time behaviour.
    this.accumulator += Math.min(realDtSeconds, 0.25);
    let steps = Math.floor(this.accumulator / this.dt + 1e-9);
    if (steps > this.maxStepsPerFrame) {
      steps = this.maxStepsPerFrame;
      // Drop the excess accumulated time instead of spiralling.
      this.accumulator = 0;
    } else {
      this.accumulator -= steps * this.dt;
    }
    let done = 0;
    for (let i = 0; i < steps; i++) {
      if (this._status !== 'running') break;
      this.stepOnce();
      done++;
    }
    return done;
  }

  /** Advance exactly one fixed step regardless of status (for step/debug/tests). */
  stepOnce(): void {
    if (this.simTime >= this.maxSimSeconds) {
      this._status = 'finished';
      return;
    }
    this.session.step(this.dt, this.simTime, this.inputs);
    this.stepCount += 1;
  }

  /**
   * Take a raw measurement from an instrument model at the current simulation
   * time. Returns the reading; an over-range reading creates no record.
   */
  measure(
    spec: InstrumentSpec,
    trueValue: number,
    method: MeasurementRecord['method'],
    notes = '',
    tag = '',
  ): Reading {
    const reading = takeReading(spec, trueValue, this.rng);
    if (reading.ok) {
      const record: MeasurementRecord = {
        id: `m-${++this.readingCounter}`,
        runId: '',
        simTime: this.simTime,
        instrumentId: spec.id,
        instrumentVersion: spec.version,
        quantity: spec.quantity,
        unit: spec.unit,
        rawValue: reading.value,
        resolution: reading.resolution,
        standardUncertainty: reading.standardUncertainty,
        method,
        notes,
        tag,
      };
      this._measurements.push(record);
      this.log('measurement.recorded', 'instrument', `${spec.name}: ${reading.displayed} ${spec.unit}`, {
        measurementId: record.id,
        instrumentId: spec.id,
      });
      return reading;
    }
    this.log('measurement.overrange', 'instrument', `${spec.name}: over-range`, {
      instrumentId: spec.id,
      trueValue,
    });
    return reading;
  }

  snapshot(): RunSnapshot {
    return {
      schemaVersion: 1,
      experimentId: this.experimentId,
      solverId: this.solver.id,
      solverVersion: this.solver.version,
      seed: this.seed,
      dt: this.dt,
      stepCount: this.stepCount,
      accumulator: this.accumulator,
      status: this._status,
      params: { ...this.params },
      inputs: { ...this.inputs },
      solverState: this.session.snapshot(),
      rngState: this.rng.getState(),
      readingCounter: this.readingCounter,
      measurements: this._measurements.map((m) => ({ ...m })),
      events: this._events.map((e) => ({ ...e })),
    };
  }

  /** Restore a snapshot taken from this same experiment/solver/seed/dt. */
  restore(snapshot: RunSnapshot): void {
    if (snapshot.experimentId !== this.experimentId || snapshot.solverId !== this.solver.id) {
      throw new Error('Snapshot does not belong to this experiment');
    }
    this.stepCount = snapshot.stepCount;
    this.accumulator = snapshot.accumulator;
    this._status = snapshot.status;
    this.params = { ...snapshot.params };
    this.inputs = { ...snapshot.inputs };
    this.session.setParams({ ...this.params });
    this.session.restore(snapshot.solverState);
    this.rng.setState(snapshot.rngState);
    this.readingCounter = snapshot.readingCounter;
    this._measurements = snapshot.measurements.map((m) => ({ ...m }));
    this._events = snapshot.events.map((e) => ({ ...e }));
  }
}
