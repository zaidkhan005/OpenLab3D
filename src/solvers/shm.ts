import type { SolverModule, SolverSession } from './types';

/**
 * Simple harmonic motion: damped mass-spring oscillator.
 *
 * Equation of motion (displacement x measured from the equilibrium position):
 *     m x'' + c x' + k x = 0
 * Integrated with classical fourth-order Runge-Kutta at a fixed internal step
 * of 0.001 s. Assumptions: Hookean spring, viscous damping linear in velocity,
 * rigid mass, no air buoyancy, spring mass neglected.
 * Reference: standard second-order linear ODE; analytic solution for c = 0:
 *     x(t) = x0 cos(w t) + (v0 / w) sin(w t),  w = sqrt(k / m)
 */

const INTERNAL_STEP = 0.001;

interface State {
  x: number;
  v: number;
  pending: number;
}

export function analyticUndamped(k: number, m: number, x0: number, v0: number, t: number): number {
  const w = Math.sqrt(k / m);
  return x0 * Math.cos(w * t) + (v0 / w) * Math.sin(w * t);
}

export const shmSolver: SolverModule = {
  id: 'org.openlab3d.solvers.shm',
  version: '1.0.0',
  name: 'Mass-spring oscillator (RK4)',
  description: 'Damped mass-spring oscillator integrated with fixed-step RK4. Tier 0 core model.',
  parameters: [
    { name: 'mass', label: 'Mass m', unit: 'kg', min: 0.05, max: 5, step: 0.01, default: 0.5, description: 'Mass of the suspended load' },
    { name: 'stiffness', label: 'Spring constant k', unit: 'N/m', min: 1, max: 200, step: 1, default: 20, description: 'Spring stiffness' },
    { name: 'damping', label: 'Damping c', unit: 'N s/m', min: 0, max: 5, step: 0.01, default: 0.05, description: 'Viscous damping coefficient' },
    { name: 'x0', label: 'Initial displacement', unit: 'm', min: -0.3, max: 0.3, step: 0.005, default: 0.08, description: 'Displacement from equilibrium at t = 0' },
    { name: 'v0', label: 'Initial velocity', unit: 'm/s', min: -2, max: 2, step: 0.01, default: 0, description: 'Velocity at t = 0' },
  ],
  inputs: [],
  outputs: [
    { name: 'x', label: 'Displacement', unit: 'm' },
    { name: 'v', label: 'Velocity', unit: 'm/s' },
    { name: 'a', label: 'Acceleration', unit: 'm/s^2' },
    { name: 'kineticEnergy', label: 'Kinetic energy', unit: 'J' },
    { name: 'potentialEnergy', label: 'Potential energy', unit: 'J' },
    { name: 'totalEnergy', label: 'Total mechanical energy', unit: 'J' },
    { name: 'omega0', label: 'Undamped angular frequency', unit: 'rad/s' },
    { name: 'period', label: 'Undamped period', unit: 's' },
    { name: 'dampedPeriod', label: 'Damped period', unit: 's' },
    { name: 'dampingRatio', label: 'Damping ratio', unit: '1' },
  ],
  create(params) {
    let p = { ...params };
    let initial: State;

    const makeInitial = (): State => ({ x: p.x0, v: p.v0, pending: 0 });
    const deriv = (x: number, v: number): [number, number] => [
      v,
      -(p.stiffness / p.mass) * x - (p.damping / p.mass) * v,
    ];
    const integrate = (h: number, s: State): void => {
      const [k1x, k1v] = deriv(s.x, s.v);
      const [k2x, k2v] = deriv(s.x + (h / 2) * k1x, s.v + (h / 2) * k1v);
      const [k3x, k3v] = deriv(s.x + (h / 2) * k2x, s.v + (h / 2) * k2v);
      const [k4x, k4v] = deriv(s.x + h * k3x, s.v + h * k3v);
      s.x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      s.v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    };

    initial = makeInitial();
    let s: State = { ...initial };

    const session: SolverSession = {
      step(dt) {
        s.pending += dt;
        while (s.pending >= INTERNAL_STEP - 1e-12) {
          integrate(INTERNAL_STEP, s);
          s.pending -= INTERNAL_STEP;
        }
      },
      setParams(next) {
        p = { ...p, ...next };
      },
      getOutputs() {
        const omega0 = Math.sqrt(p.stiffness / p.mass);
        const zeta = p.damping / (2 * Math.sqrt(p.stiffness * p.mass));
        const omegaD = omega0 * Math.sqrt(Math.max(0, 1 - zeta * zeta));
        const a = -(p.stiffness / p.mass) * s.x - (p.damping / p.mass) * s.v;
        const ke = 0.5 * p.mass * s.v * s.v;
        const pe = 0.5 * p.stiffness * s.x * s.x;
        return {
          x: s.x,
          v: s.v,
          a,
          kineticEnergy: ke,
          potentialEnergy: pe,
          totalEnergy: ke + pe,
          omega0,
          period: (2 * Math.PI) / omega0,
          dampedPeriod: omegaD > 1e-9 ? (2 * Math.PI) / omegaD : Number.POSITIVE_INFINITY,
          dampingRatio: zeta,
        };
      },
      snapshot() {
        return { x: s.x, v: s.v, pending: s.pending };
      },
      restore(state) {
        const st = state as unknown as State;
        s = { x: st.x, v: st.v, pending: st.pending };
      },
      reset() {
        initial = makeInitial();
        s = { ...initial };
      },
    };
    return session;
  },
};
