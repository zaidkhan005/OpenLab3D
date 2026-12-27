import type { SolverModule, SolverSession } from './types';

/**
 * Ohm's law and series/parallel DC resistor circuits with a real source
 * (electromotive force `emf` and internal resistance `internalResistance`).
 *
 * Series mode (parallel = 0): I = emf / (r1 + rInt), terminal voltage V = emf - I rInt.
 * Parallel mode (parallel = 1): R1 and R2 in parallel across the terminals:
 *     Reff = r1 r2 / (r1 + r2),  I = emf / (Reff + rInt),  I1 = V / r1, I2 = V / r2
 * Assumptions: lumped resistors, constant resistance (no temperature drift),
 * ideal wires, DC steady state (no inductance/capacitance transients).
 */

interface State {
  rEff: number;
  currentTotal: number;
  current1: number;
  current2: number;
  voltage: number;
  voltageR1: number;
  powerTotal: number;
  powerR1: number;
}

function solve(p: Record<string, number>): State {
  const parallel = p.parallel >= 0.5;
  const rEff = parallel ? (p.r1 * p.r2) / (p.r1 + p.r2) : p.r1;
  const currentTotal = p.emf / (rEff + p.internalResistance);
  const voltage = currentTotal * rEff; // terminal voltage
  const current1 = parallel ? voltage / p.r1 : currentTotal;
  const current2 = parallel ? voltage / p.r2 : 0;
  return {
    rEff,
    currentTotal,
    current1,
    current2,
    voltage,
    voltageR1: current1 * p.r1,
    powerTotal: p.emf * currentTotal,
    powerR1: current1 * current1 * p.r1,
  };
}

export const circuitSolver: SolverModule = {
  id: 'org.openlab3d.solvers.dc-circuits',
  version: '1.0.0',
  name: 'DC resistor circuits (Ohm\'s law)',
  description: 'Steady-state DC series/parallel resistor circuit with source internal resistance. Tier 0 core model.',
  parameters: [
    { name: 'emf', label: 'Source EMF', unit: 'V', min: 0, max: 12, step: 0.1, default: 6, description: 'Electromotive force of the source' },
    { name: 'internalResistance', label: 'Internal resistance r', unit: 'ohm', min: 0, max: 5, step: 0.1, default: 0.5, description: 'Internal resistance of the source' },
    { name: 'r1', label: 'Resistance R1', unit: 'ohm', min: 1, max: 100, step: 1, default: 10, description: 'Resistor R1' },
    { name: 'r2', label: 'Resistance R2', unit: 'ohm', min: 1, max: 100, step: 1, default: 10, description: 'Resistor R2 (used in parallel mode)' },
    { name: 'parallel', label: 'Parallel mode (0 = series, 1 = parallel)', unit: '1', min: 0, max: 1, step: 1, default: 0, description: '0: only R1 connected; 1: R1 and R2 in parallel' },
  ],
  inputs: [],
  outputs: [
    { name: 'rEff', label: 'Effective resistance', unit: 'ohm' },
    { name: 'currentTotal', label: 'Source current', unit: 'A' },
    { name: 'current1', label: 'Current in R1', unit: 'A' },
    { name: 'current2', label: 'Current in R2', unit: 'A' },
    { name: 'voltage', label: 'Terminal voltage', unit: 'V' },
    { name: 'voltageR1', label: 'Voltage across R1', unit: 'V' },
    { name: 'powerTotal', label: 'Total power delivered', unit: 'W' },
    { name: 'powerR1', label: 'Power in R1', unit: 'W' },
  ],
  create(params) {
    let p = { ...params };
    let state = solve(p);
    return {
      step() {
        // Steady-state model: outputs depend only on the current parameters.
        state = solve(p);
      },
      setParams(next) {
        p = { ...p, ...next };
        state = solve(p);
      },
      getOutputs() {
        return { ...state };
      },
      snapshot() {
        return { ...state };
      },
      restore(s) {
        state = { ...(s as unknown as State) };
      },
      reset() {
        state = solve(p);
      },
    } satisfies SolverSession;
  },
};
