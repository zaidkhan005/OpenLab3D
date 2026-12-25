/**
 * Common solver interface (Tier 0 modules, ADR-0007 / solver-interface spec).
 * A solver module is a pure, deterministic scientific model. It never reads
 * render timing: it receives the orchestrator's fixed dt and simulation time.
 */

export interface QuantityInfo {
  name: string;
  label: string;
  unit: string;
  description?: string;
}

export interface ParameterInfo extends QuantityInfo {
  min: number;
  max: number;
  step: number;
  default: number;
}

export interface InputInfo extends QuantityInfo {
  min: number;
  max: number;
  default: number;
}

export interface SolverSession {
  /** Advance by the orchestrator's fixed step dt at simulation time simTime. */
  step(dt: number, simTime: number, inputs: Record<string, number>): void;
  /** Change static parameters (validated by the orchestrator). */
  setParams(params: Record<string, number>): void;
  getOutputs(): Record<string, number>;
  /** Full serialisable internal state. */
  snapshot(): Record<string, unknown>;
  restore(state: Record<string, unknown>): void;
  /** Reset to the initial conditions given to create(). */
  reset(): void;
}

export interface SolverModule {
  id: string;
  version: string;
  name: string;
  description: string;
  parameters: ParameterInfo[];
  inputs: InputInfo[];
  outputs: QuantityInfo[];
  create(params: Record<string, number>): SolverSession;
}

export function defaultParams(module: SolverModule): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of module.parameters) out[p.name] = p.default;
  return out;
}

export function defaultInputs(module: SolverModule): Record<string, number> {
  const out: Record<string, number> = {};
  for (const i of module.inputs) out[i.name] = i.default;
  return out;
}

/** Validate/clamp a parameter value against the module declaration. */
export function clampParameter(module: SolverModule, name: string, value: number): number {
  const info = module.parameters.find((p) => p.name === name);
  if (!info) throw new Error(`Unknown parameter "${name}" for solver ${module.id}`);
  if (!Number.isFinite(value)) throw new Error(`Non-finite value for parameter "${name}"`);
  return Math.min(info.max, Math.max(info.min, value));
}

/** Validate/clamp an input value against the module declaration. */
export function clampInput(module: SolverModule, name: string, value: number): number {
  const info = module.inputs.find((i) => i.name === name);
  if (!info) throw new Error(`Unknown input "${name}" for solver ${module.id}`);
  if (!Number.isFinite(value)) throw new Error(`Non-finite value for input "${name}"`);
  return Math.min(info.max, Math.max(info.min, value));
}
