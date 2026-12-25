import type { ExperimentPackage } from './types';
import { validateExperimentPackage } from './types';
import packageShm from './shm';
import packageOhm from './ohmsLaw';
import packageTitration from './titration';
import packageOptics from './optics';
import type { SolverModule } from '../solvers/types';
import { shmSolver } from '../solvers/shm';
import { circuitSolver } from '../solvers/circuit';
import { titrationSolver } from '../solvers/titration';
import { opticsSolver } from '../solvers/optics';
import type { MeasurementRecord } from '../core/measurement';
import type { AnalysisResult } from '../storage/store';
import { analyzeLens, analyzeOhmsLaw, analyzeShm, analyzeTitration } from '../analysis/experimentAnalysis';

export const APP_VERSION = '0.1.0';

export const BUILT_IN_EXPERIMENTS: ExperimentPackage[] = [packageShm, packageOhm, packageTitration, packageOptics];

export const SOLVERS: Record<string, SolverModule> = {
  [shmSolver.id]: shmSolver,
  [circuitSolver.id]: circuitSolver,
  [titrationSolver.id]: titrationSolver,
  [opticsSolver.id]: opticsSolver,
};

export function getExperiment(id: string): ExperimentPackage | undefined {
  return BUILT_IN_EXPERIMENTS.find((p) => p.manifest.id === id);
}

export function solverFor(pkg: ExperimentPackage): SolverModule {
  const solver = SOLVERS[pkg.manifest.solverId];
  if (!solver) throw new Error(`Solver not available: ${pkg.manifest.solverId}`);
  return solver;
}

export function analyzeExperiment(experimentId: string, records: readonly MeasurementRecord[], params: Record<string, number>): AnalysisResult[] {
  switch (experimentId) {
    case packageShm.manifest.id:
      return analyzeShm(records, params);
    case packageOhm.manifest.id:
      return analyzeOhmsLaw(records, params);
    case packageTitration.manifest.id:
      return analyzeTitration(records, params);
    case packageOptics.manifest.id:
      return analyzeLens(records, params);
    default:
      throw new Error(`No analysis registered for experiment ${experimentId}`);
  }
}

export function packageToJson(pkg: ExperimentPackage): string {
  return JSON.stringify(pkg, null, 2);
}

export function parseExperimentPackage(json: string): ExperimentPackage {
  const parsed = JSON.parse(json) as ExperimentPackage;
  const errors = validateExperimentPackage(parsed);
  if (errors.length > 0) throw new Error(`Invalid experiment package: ${errors.join('; ')}`);
  if (!SOLVERS[parsed.manifest.solverId]) {
    throw new Error(`Package requires solver ${parsed.manifest.solverId}, which is not available in this build.`);
  }
  return parsed;
}

export { validateExperimentPackage };
export type { ExperimentPackage };
